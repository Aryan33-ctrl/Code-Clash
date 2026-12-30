import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  userFindOne: vi.fn(),
  userCreate: vi.fn(),
  userDeleteOne: vi.fn(),
  hashPassword: vi.fn(),
  emailFindOne: vi.fn(),
  emailCreate: vi.fn(),
  emailFindOneAndUpdate: vi.fn(),
  emailFindOneAndDelete: vi.fn(),
  emailDeleteOne: vi.fn(),
  refreshCreate: vi.fn(),
  sendVerificationCode: vi.fn(),
}));

vi.mock('../models/User.js', () => ({
  default: {
    findOne: mocks.userFindOne,
    create: mocks.userCreate,
    deleteOne: mocks.userDeleteOne,
    hashPassword: mocks.hashPassword,
  },
  normalizeRole: (role) => (!role || role === 'player' ? 'student' : role),
}));

vi.mock('../models/RefreshToken.js', () => ({
  default: { create: mocks.refreshCreate },
}));

vi.mock('../models/EmailVerification.js', () => ({
  default: {
    findOne: mocks.emailFindOne,
    create: mocks.emailCreate,
    findOneAndUpdate: mocks.emailFindOneAndUpdate,
    findOneAndDelete: mocks.emailFindOneAndDelete,
    deleteOne: mocks.emailDeleteOne,
  },
}));

vi.mock('../services/email.service.js', () => ({
  sendVerificationCode: mocks.sendVerificationCode,
}));

import config from '../config/index.js';
import { loginUser, registerUser, verifyEmailAddress } from './auth.service.js';
import crypto from 'crypto';

const TEST_USER_ID = '0123456789abcdef01234567';

function createUser(overrides = {}) {
  return {
    _id: TEST_USER_ID,
    username: 'test_user',
    email: 'test@example.com',
    displayName: 'Test User',
    role: 'student',
    emailVerified: false,
    isActive: true,
    tokenVersion: 0,
    lastLoginAt: null,
    save: vi.fn().mockResolvedValue(undefined),
    toAuthProfile: vi.fn(() => ({
      id: TEST_USER_ID,
      email: 'test@example.com',
      emailVerified: true,
    })),
    ...overrides,
  };
}

beforeEach(() => {
  Object.values(mocks).forEach((mock) => mock.mockReset());
});

describe('email verification service', () => {
  it('creates pending accounts and only sends a code, not an auth session', async () => {
    const user = createUser();
    mocks.userFindOne.mockReturnValue({ lean: () => Promise.resolve(null) });
    mocks.hashPassword.mockResolvedValue('hashed-password');
    mocks.userCreate.mockResolvedValue(user);
    mocks.emailFindOne.mockReturnValue({
      select: () => Promise.resolve(null),
    });
    mocks.emailCreate.mockResolvedValue({});
    mocks.sendVerificationCode.mockResolvedValue(undefined);

    const result = await registerUser({
      username: user.username,
      email: user.email,
      password: 'password123',
    });

    expect(result).toEqual({ email: user.email });
    expect(mocks.userCreate).toHaveBeenCalledWith(
      expect.objectContaining({ emailVerified: false, role: 'student' })
    );
    expect(mocks.emailCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        user: TEST_USER_ID,
        codeHash: expect.any(String),
        expiresAt: expect.any(Date),
      })
    );
    expect(mocks.sendVerificationCode).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        code: expect.stringMatching(/^\d{6}$/),
      })
    );
    expect(result.accessToken).toBeUndefined();
  });

  it('verifies a valid code once and then issues a session', async () => {
    const code = '123456';
    const user = createUser();
    const codeHash = crypto
      .createHmac('sha256', config.auth.emailOtpSecret)
      .update(`${TEST_USER_ID}:${code}`)
      .digest('hex');
    const verification = {
      _id: 'verification-id',
      codeHash,
      attempts: 0,
    };

    mocks.userFindOne.mockResolvedValue(user);
    mocks.emailFindOne.mockResolvedValue(verification);
    mocks.emailFindOneAndUpdate.mockResolvedValue({ ...verification, attempts: 1 });
    mocks.emailFindOneAndDelete.mockResolvedValue(verification);
    mocks.refreshCreate.mockResolvedValue({});

    const result = await verifyEmailAddress({ email: user.email, code });

    expect(user.emailVerified).toBe(true);
    expect(user.save).toHaveBeenCalledOnce();
    expect(mocks.emailFindOneAndDelete).toHaveBeenCalledOnce();
    expect(mocks.refreshCreate).toHaveBeenCalledOnce();
    expect(result.user.emailVerified).toBe(true);
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
  });

  it('blocks password login until the email has been verified', async () => {
    const user = createUser({
      failedLoginAttempts: 0,
      lockUntil: null,
      verifyPassword: vi.fn().mockResolvedValue(true),
    });
    mocks.userFindOne.mockReturnValue({
      select: () => Promise.resolve(user),
    });

    await expect(
      loginUser({ identifier: user.username, password: 'password123' })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'EMAIL_NOT_VERIFIED',
    });
    expect(user.save).toHaveBeenCalledOnce();
    expect(mocks.refreshCreate).not.toHaveBeenCalled();
  });

  it('registers and authenticates immediately when email verification is disabled', async () => {
    const prev = config.auth.requireEmailVerification;
    config.auth.requireEmailVerification = false;
    try {
      const user = createUser({ emailVerified: true });
      mocks.userFindOne.mockReturnValue({ lean: () => Promise.resolve(null) });
      mocks.hashPassword.mockResolvedValue('hashed-password');
      mocks.userCreate.mockResolvedValue(user);
      mocks.refreshCreate.mockResolvedValue({});

      const result = await registerUser({
        username: user.username,
        email: user.email,
        password: 'password123',
      });

      expect(mocks.userCreate).toHaveBeenCalledWith(
        expect.objectContaining({ emailVerified: true, role: 'student' })
      );
      expect(mocks.sendVerificationCode).not.toHaveBeenCalled();
      expect(result.verificationRequired).toBe(false);
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
    } finally {
      config.auth.requireEmailVerification = prev;
    }
  });

  it('cleans up the created user if verification email delivery fails', async () => {
    const user = createUser();
    mocks.userFindOne.mockReturnValue({ lean: () => Promise.resolve(null) });
    mocks.hashPassword.mockResolvedValue('hashed-password');
    mocks.userCreate.mockResolvedValue(user);
    mocks.userDeleteOne.mockResolvedValue({ deletedCount: 1 });
    mocks.emailFindOne.mockReturnValue({
      select: () => Promise.resolve(null),
    });
    mocks.emailCreate.mockResolvedValue({});
    mocks.emailDeleteOne.mockResolvedValue({ deletedCount: 1 });
    mocks.sendVerificationCode.mockRejectedValue(new Error('SMTP timeout'));

    await expect(
      registerUser({
        username: user.username,
        email: user.email,
        password: 'password123',
      })
    ).rejects.toThrow('SMTP timeout');

    expect(mocks.userDeleteOne).toHaveBeenCalledWith({ _id: TEST_USER_ID });
  });

  it('rejects an email address the mail provider reports as invalid', async () => {
    const user = createUser();
    mocks.userFindOne.mockReturnValue({ lean: () => Promise.resolve(null) });
    mocks.hashPassword.mockResolvedValue('hashed-password');
    mocks.userCreate.mockResolvedValue(user);
    mocks.emailFindOne.mockReturnValue({
      select: () => Promise.resolve(null),
    });
    mocks.emailCreate.mockResolvedValue({});
    mocks.sendVerificationCode.mockRejectedValue(
      Object.assign(new Error('Email address is invalid or does not exist'), {
        statusCode: 400,
        code: 'INVALID_EMAIL_ADDRESS',
      })
    );
    mocks.userDeleteOne.mockResolvedValue({ deletedCount: 1 });
    mocks.emailDeleteOne.mockResolvedValue({ deletedCount: 1 });

    await expect(
      registerUser({
        username: user.username,
        email: user.email,
        password: 'password123',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_EMAIL_ADDRESS',
    });

    expect(mocks.userDeleteOne).toHaveBeenCalledWith({ _id: TEST_USER_ID });
    expect(mocks.sendVerificationCode).toHaveBeenCalledOnce();
  });
});
