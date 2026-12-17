import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { sendVerificationCode } from '../services/email.service.js';
vi.mock('../services/email.service.js', () => ({
  sendVerificationCode: vi.fn().mockResolvedValue(undefined),
}));
import createApp from '../app.js';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import EmailVerification from '../models/EmailVerification.js';

/**
 * Auth route integration tests.
 * Requires MongoDB and always uses an isolated test database.
 * Skip gracefully when Mongo is unavailable so CI without infra still passes lint.
 */

const MONGO_URI = 'mongodb://localhost:27017/codeclash_auth_test';

let app;
let mongoAvailable = false;

beforeAll(async () => {
  try {
    await mongoose.connect(MONGO_URI);
    mongoAvailable = true;
    app = createApp();
  } catch {
    mongoAvailable = false;
  }
});

afterAll(async () => {
  if (mongoAvailable) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

beforeEach(async () => {
  sendVerificationCode.mockReset();
  sendVerificationCode.mockResolvedValue(undefined);
  if (!mongoAvailable) return;
  await User.deleteMany({});
  await RefreshToken.deleteMany({});
  await EmailVerification.deleteMany({});
});

function getSentCode(email) {
  const message = [...sendVerificationCode.mock.calls]
    .reverse()
    .map(([payload]) => payload)
    .find((payload) => payload.to === email);
  return message?.code;
}

async function registerAndVerify(user) {
  const registration = await request(app).post('/api/auth/register').send(user);
  const code = getSentCode(user.email);
  const verification = await request(app)
    .post('/api/auth/verify-email')
    .send({ email: user.email, code });
  return { registration, verification };
}

describe.skipIf(!process.env.RUN_INTEGRATION)('Auth API', () => {
  it('registers an unverified user and verifies the email before login', async () => {
    if (!mongoAvailable) return;

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'alice',
        email: 'alice@example.com',
        password: 'password123',
        displayName: 'Alice',
      });

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.data.verificationRequired).toBe(true);
    expect(res.body.data.email).toBe('alice@example.com');
    expect(res.body.data.accessToken).toBeUndefined();
    expect(res.body.data.code).toBeUndefined();
    expect(res.body.data.refreshToken).toBeUndefined();
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(sendVerificationCode).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'alice@example.com', code: expect.stringMatching(/^\d{6}$/) })
    );

    const login = await request(app).post('/api/auth/login').send({
      identifier: 'alice',
      password: 'password123',
    });
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe('EMAIL_NOT_VERIFIED');

    const invalidCode = await request(app).post('/api/auth/verify-email').send({
      email: 'alice@example.com',
      code: '000000',
    });
    expect(invalidCode.status).toBe(400);

    const verification = await request(app).post('/api/auth/verify-email').send({
      email: 'alice@example.com',
      code: getSentCode('alice@example.com'),
    });
    expect(verification.status).toBe(200);
    expect(verification.body.data.accessToken).toBeTruthy();
    expect(verification.headers['set-cookie'].some((cookie) => cookie.startsWith('cc_refresh=') && /httponly/i.test(cookie))).toBe(true);

    const reusedCode = await request(app).post('/api/auth/verify-email').send({
      email: 'alice@example.com',
      code: getSentCode('alice@example.com'),
    });
    expect(reusedCode.status).toBe(400);
  });

  it('rejects duplicate username', async () => {
    if (!mongoAvailable) return;

    await request(app).post('/api/auth/register').send({
      username: 'bob',
      email: 'bob1@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      username: 'bob',
      email: 'bob2@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USERNAME_TAKEN');
  });

  it('logs in with username and returns tokens', async () => {
    if (!mongoAvailable) return;

    await request(app).post('/api/auth/register').send({
      username: 'carol',
      email: 'carol@example.com',
      password: 'password123',
    });

    const blockedLogin = await request(app).post('/api/auth/login').send({
      identifier: 'carol',
      password: 'password123',
    });
    expect(blockedLogin.status).toBe(403);

    const code = getSentCode('carol@example.com');
    await request(app).post('/api/auth/verify-email').send({
      email: 'carol@example.com',
      code,
    });

    const res = await request(app).post('/api/auth/login').send({
      identifier: 'carol',
      password: 'password123',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user.username).toBe('carol');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeUndefined();
  });

  it('rejects invalid credentials', async () => {
    if (!mongoAvailable) return;

    await request(app).post('/api/auth/register').send({
      username: 'dave',
      email: 'dave@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      identifier: 'dave',
      password: 'wrongpassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns current user via /me', async () => {
    if (!mongoAvailable) return;

    const { verification } = await registerAndVerify({
      username: 'erin',
      email: 'erin@example.com',
      password: 'password123',
    });

    const token = verification.body.data.accessToken;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.username).toBe('erin');
  });

  it('refreshes tokens', async () => {
    if (!mongoAvailable) return;

    const { verification } = await registerAndVerify({
      username: 'frank',
      email: 'frank@example.com',
      password: 'password123',
    });

    const refreshCookie = verification.headers['set-cookie']
      .find((cookie) => cookie.startsWith('cc_refresh='))
      .split(';')[0];

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeUndefined();
    // Rotated — old refresh should no longer work
    const oldRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(oldRes.status).toBe(401);
    expect(oldRes.headers['set-cookie']).toBeUndefined();
  });

  it('rejects refresh tokens issued before session revocation', async () => {
    if (!mongoAvailable) return;

    await request(app).post('/api/auth/register').send({
      username: 'grace',
      email: 'grace@example.com',
      password: 'password123',
    });
    const code = getSentCode('grace@example.com');
    const verification = await request(app).post('/api/auth/verify-email').send({
      email: 'grace@example.com',
      code,
    });
    const refreshCookie = verification.headers['set-cookie']
      .find((cookie) => cookie.startsWith('cc_refresh='))
      .split(';')[0];

    await User.updateOne({ username: 'grace' }, { $inc: { tokenVersion: 1 } });
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookie);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_REFRESH');
  });
});
