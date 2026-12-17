import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import createApp from '../app.js';

describe('Stats routes', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it('GET /api/stats/overview returns structured overview payload', async () => {
    const res = await request(app).get('/api/stats/overview');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('available');
  });

  it('GET /api/stats/leaderboard returns structured leaderboard payload', async () => {
    const res = await request(app).get('/api/stats/leaderboard');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('available');
    expect(Array.isArray(res.body.data.players)).toBe(true);
  });
});
