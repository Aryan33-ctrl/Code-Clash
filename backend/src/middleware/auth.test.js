import { describe, it, expect } from 'vitest';
import {
  extractAccessToken,
  optionalAuth,
  requireAuth,
  requireRole,
} from './auth.js';

function runMiddleware(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (err) => resolve(err || null));
  });
}

describe('authentication middleware', () => {
  it('prefers a bearer token and accepts a case-insensitive scheme', () => {
    expect(
      extractAccessToken({
        headers: { authorization: 'bearer token-from-header' },
        cookies: { cc_access: 'token-from-cookie' },
      })
    ).toBe('token-from-header');
  });

  it('uses the access cookie when no bearer token is supplied', () => {
    expect(extractAccessToken({ headers: {}, cookies: { cc_access: 'cookie-token' } })).toBe(
      'cookie-token'
    );
  });

  it('rejects protected requests without a token', async () => {
    const error = await runMiddleware(requireAuth, { headers: {}, cookies: {} });

    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('AUTH_REQUIRED');
  });

  it('ignores invalid credentials for optional authentication', async () => {
    const req = {
      headers: { authorization: 'Bearer invalid-token' },
      cookies: {},
    };

    const error = await runMiddleware(optionalAuth, req);

    expect(error).toBeNull();
    expect(req.user).toBeUndefined();
  });

  it('requires an authenticated user with an allowed role', () => {
    const next = (err) => err;

    expect(requireRole('admin')({ user: { role: 'student' } }, {}, next).code).toBe('FORBIDDEN');
    expect(requireRole('admin')({}, {}, next).code).toBe('AUTH_REQUIRED');
  });
});
