import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import createApp from '../app.js';

/**
 * Basic health endpoint tests.
 * These do not require a running MongoDB/Redis because the liveness probe is independent.
 */
describe('Health routes', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it('GET /api/health returns 200 and status ok', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data).toHaveProperty('timestamp');
    expect(res.body.data).toHaveProperty('uptime');
  });

  it('GET /api/health/ready returns a structured response', async () => {
    const res = await request(app).get('/api/health/ready');

    // Without live Mongo/Redis this may be 503, but the shape must be correct
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('success');
    expect(res.body.data).toHaveProperty('status');
    expect(res.body.data).toHaveProperty('checks');
    expect(res.body.data.checks).toHaveProperty('mongodb');
    expect(res.body.data.checks).toHaveProperty('redis');
  });
});
