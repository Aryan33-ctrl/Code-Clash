import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { sendVerificationCode } from '../services/email.service.js';
vi.mock('../services/email.service.js', () => ({
  sendVerificationCode: vi.fn().mockResolvedValue(undefined),
}));
import createApp from '../app.js';
import User from '../models/User.js';
import Room from '../models/Room.js';
import Contest from '../models/Contest.js';
import Match from '../models/Match.js';
import Problem from '../models/Problem.js';
import Submission from '../models/Submission.js';
import { seedCuratedProblems } from '../services/problem.service.js';
import { transitionToRunning, finishMatch } from '../services/match.service.js';
import config from '../config/index.js';

const MONGO_URI = 'mongodb://localhost:27017/codeclash_match_flow_test';

let app;
let mongoAvailable = false;

beforeAll(async () => {
  // Force deterministic mock judge in automated integration tests
  config.onlineCompiler.apiKey = '';
  config.judge0.apiKey = '';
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
  if (!mongoAvailable) return;
  await Promise.all([
    User.deleteMany({}),
    Room.deleteMany({}),
    Contest.deleteMany({}),
    Match.deleteMany({}),
    Problem.deleteMany({}),
    Submission.deleteMany({}),
  ]);
  await seedCuratedProblems();
  sendVerificationCode.mockReset();
  sendVerificationCode.mockResolvedValue(undefined);
});

async function registerAndVerify(payload) {
  await request(app).post('/api/auth/register').send(payload);
  const sent = [...sendVerificationCode.mock.calls]
    .reverse()
    .map(([msg]) => msg)
    .find((msg) => msg.to === payload.email);
  return request(app).post('/api/auth/verify-email').send({
    email: payload.email,
    code: sent?.code,
  });
}

describe.skipIf(!process.env.RUN_INTEGRATION)('Full Match Flow API', () => {
  it('completes room -> contest -> run samples -> submit -> finish -> stats flow', async () => {
    if (!mongoAvailable) return;

    const p1 = await registerAndVerify({
      username: 'alpha_host',
      email: 'alpha@example.com',
      password: 'password123',
      displayName: 'Alpha',
    });
    const p2 = await registerAndVerify({
      username: 'beta_guest',
      email: 'beta@example.com',
      password: 'password123',
      displayName: 'Beta',
    });

    const t1 = p1.body.data.accessToken;
    const t2 = p2.body.data.accessToken;

    // Host creates room
    const roomRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${t1}`)
      .send({ name: 'Cyber Arena', mode: 'duel', problemCount: 1, durationMinutes: 20 });
    expect(roomRes.status).toBe(201);
    const room = roomRes.body.data.room;

    // Guest joins by code
    const joinRes = await request(app)
      .post('/api/rooms/join')
      .set('Authorization', `Bearer ${t2}`)
      .send({ code: room.code });
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.room.participants.length).toBe(2);

    // Host generates contest (curated fallback)
    const genRes = await request(app)
      .post(`/api/contests/room/${room.id}/generate`)
      .set('Authorization', `Bearer ${t1}`)
      .send({ useAi: false });
    expect(genRes.status).toBe(201);
    const contest = genRes.body.data.contest;
    expect(contest.problems.length).toBe(1);
    // Ensure hidden tests & reference solutions are never leaked
    expect(contest.problems[0].problem.hiddenTests).toBeUndefined();
    expect(contest.problems[0].problem.referenceSolution).toBeUndefined();

    // Non-host fetching contest is denied access pre-match
    const peekRes = await request(app)
      .get(`/api/contests/${contest.id}`)
      .set('Authorization', `Bearer ${t2}`);
    expect(peekRes.status).toBe(403);
    expect(peekRes.body.error.code).toBe('NOT_HOST');

    // Host approves contest
    const appRes = await request(app)
      .post(`/api/contests/${contest.id}/approve`)
      .set('Authorization', `Bearer ${t1}`);
    expect(appRes.status).toBe(200);
    expect(appRes.body.data.contest.hostApproved).toBe(true);

    // Guest readies up
    const readyRes = await request(app)
      .post(`/api/rooms/${room.id}/ready`)
      .set('Authorization', `Bearer ${t2}`)
      .send({ ready: true });
    expect(readyRes.status).toBe(200);

    // Host starts match
    const startRes = await request(app)
      .post(`/api/contests/room/${room.id}/start`)
      .set('Authorization', `Bearer ${t1}`);
    expect(startRes.status).toBe(200);
    const matchId = startRes.body.data.match.id;

    // Force transition from countdown to running for test speed
    await transitionToRunning(matchId);

    const probId = contest.problems[0].problem.id;

    const earlyFinishRes = await request(app)
      .post(`/api/matches/${matchId}/complete`)
      .set('Authorization', `Bearer ${t1}`);
    expect(earlyFinishRes.status).toBe(400);
    expect(earlyFinishRes.body.error.code).toBe('PROBLEMS_REMAIN');

    // Run samples only
    const runRes = await request(app)
      .post(`/api/matches/${matchId}/run`)
      .set('Authorization', `Bearer ${t1}`)
      .send({ problemId: probId, language: 'python', sourceCode: '# CODECLASH_SOLVE' });
    expect(runRes.status).toBe(200);
    expect(runRes.body.data.result.status).toBe('accepted');
    expect(runRes.body.data.result.testResults.every((t) => t.isHidden === false)).toBe(true);

    // Submit full solution
    const subRes = await request(app)
      .post(`/api/matches/${matchId}/submit`)
      .set('Authorization', `Bearer ${t1}`)
      .send({ problemId: probId, language: 'python', sourceCode: '# CODECLASH_SOLVE' });
    expect(subRes.status).toBe(200);
    expect(subRes.body.data.submission.status).toBe('accepted');
    expect(subRes.body.data.submission.pointsAwarded).toBeGreaterThan(0);

    // Completing one participant preserves the live match for everyone else.
    const completeRes = await request(app)
      .post(`/api/matches/${matchId}/complete`)
      .set('Authorization', `Bearer ${t1}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.match.status).toBe('running');
    expect(completeRes.body.data.match.participants.find((p) => p.userId === p1.body.data.user.id).completedAt)
      .toBeTruthy();

    const blockedSubmitRes = await request(app)
      .post(`/api/matches/${matchId}/submit`)
      .set('Authorization', `Bearer ${t1}`)
      .send({ problemId: probId, language: 'python', sourceCode: '# CODECLASH_SOLVE' });
    expect(blockedSubmitRes.status).toBe(400);
    expect(blockedSubmitRes.body.error.code).toBe('ATTEMPT_COMPLETED');

    const historyRes = await request(app)
      .get(`/api/matches/${matchId}/submissions`)
      .set('Authorization', `Bearer ${t1}`);
    expect(historyRes.body.data.submissions).toHaveLength(1);
    expect(historyRes.body.data.submissions[0].status).toBe('accepted');

    // Finish match
    const finished = await finishMatch(matchId);
    expect(finished.status).toBe('finished');
    expect(finished.participants[0].userId).toBe(p1.body.data.user.id);
    expect(finished.participants[0].rank).toBe(1);

    // Overview & leaderboard reflect real DB counts
    const ovRes = await request(app).get('/api/stats/overview');
    expect(ovRes.status).toBe(200);
    expect(ovRes.body.data.available).toBe(true);
    expect(ovRes.body.data.playersCount).toBe(2);
    expect(ovRes.body.data.matchesCompleted).toBe(1);

    const lbRes = await request(app)
      .get('/api/stats/leaderboard')
      .set('Authorization', `Bearer ${t1}`);
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.data.players.length).toBe(2);
    expect(lbRes.body.data.myRank).toBe(1);
  });
});
