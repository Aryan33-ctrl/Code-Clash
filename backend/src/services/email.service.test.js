import { describe, it, expect, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createTransport: vi.fn(),
  sendMail: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock('nodemailer', () => ({
  default: { createTransport: mocks.createTransport },
}));

vi.mock('../config/index.js', () => ({
  default: {
    email: {
      smtpHost: 'smtp.example.com',
      smtpPort: 587,
      smtpSecure: false,
      smtpUser: 'mailer@example.com',
      smtpPass: 'test-password',
      smtpFrom: 'CodeClash <noreply@example.com>',
    },
  },
}));

vi.mock('../utils/logger.js', () => ({
  default: { error: mocks.loggerError },
}));

import { sendVerificationCode } from './email.service.js';

describe('email verification delivery', () => {
  it('sends the code through the configured SMTP transport', async () => {
    mocks.sendMail.mockResolvedValueOnce({ messageId: 'message-id' });
    mocks.createTransport.mockReturnValueOnce({ sendMail: mocks.sendMail });

    await sendVerificationCode({
      to: 'player@example.com',
      code: '123456',
      expiresInMinutes: 10,
    });

    expect(mocks.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.example.com',
        port: 587,
        secure: false,
        auth: { user: 'mailer@example.com', pass: 'test-password' },
      })
    );
    expect(mocks.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'CodeClash <noreply@example.com>',
        to: 'player@example.com',
        subject: 'Verify your CodeClash email',
        text: expect.stringContaining('123456'),
      })
    );
  });

  it('returns a specific invalid-email error when SMTP rejects the recipient', async () => {
    mocks.sendMail.mockRejectedValueOnce(new Error('550 5.1.1 User unknown'));

    await expect(
      sendVerificationCode({
        to: 'missing@example.com',
        code: '123456',
        expiresInMinutes: 10,
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_EMAIL_ADDRESS',
    });
  });
});
