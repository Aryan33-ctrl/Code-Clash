import { describe, it, expect } from 'vitest';
import request from 'supertest';
import createApp, { skipGlobalApiRateLimit } from './app.js';

const app = createApp();

describe('request origin protection', () => {
  it('rejects state-changing requests from untrusted origins', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'https://attacker.example');

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('allows state-changing requests from configured origins', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'http://localhost:5173');

    expect(res.status).toBe(200);
    expect(res.body.data.loggedOut).toBe(true);
  });
});

describe('global API rate limiting', () => {
  it('does not spend the shared API quota on match completion requests', () => {
    expect(skipGlobalApiRateLimit({
      method: 'POST',
      path: '/matches/507f1f77bcf86cd799439011/complete',
    })).toBe(true);
    expect(skipGlobalApiRateLimit({
      method: 'POST',
      path: '/matches/507f1f77bcf86cd799439011/submit',
    })).toBe(false);
    expect(skipGlobalApiRateLimit({
      method: 'GET',
      path: '/matches/507f1f77bcf86cd799439011/complete',
    })).toBe(false);
  });
});
