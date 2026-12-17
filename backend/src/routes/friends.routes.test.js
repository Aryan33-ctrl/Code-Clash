import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import createApp from '../app.js';
import config from '../config/index.js';
import Friendship from '../models/Friendship.js';
import User from '../models/User.js';

vi.mock('../services/auth.service.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    isAccessTokenRevoked: vi.fn().mockResolvedValue(false),
  };
});

const MONGO_URI = 'mongodb://localhost:27017/codeclash_friends_test';
const app = createApp();
let mongoAvailable = false;

beforeAll(async () => {
  try {
    await mongoose.connect(MONGO_URI);
    mongoAvailable = true;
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
  await Promise.all([User.deleteMany({}), Friendship.deleteMany({})]);
});

async function createPlayer(username, rating) {
  const user = await User.create({
    username,
    email: `${username}@example.com`,
    passwordHash: 'test-password-hash',
    displayName: username,
    rating,
  });
  const token = jwt.sign(
    { sub: user._id.toString(), tv: 0, jti: randomUUID() },
    config.jwt.accessSecret,
    { expiresIn: '15m' },
  );
  return { user, token };
}

describe('Friends routes', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/friends');
    expect(response.status).toBe(401);
  });

  it('supports sending, accepting, ranking, and removing friends', async () => {
    if (!mongoAvailable) return;

    const alice = await createPlayer('alice', 1050);
    const bob = await createPlayer('bob', 1200);

    const sent = await request(app)
      .post('/api/friends/requests')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ userId: bob.user._id.toString() });
    expect(sent.status).toBe(201);

    const incoming = await request(app)
      .get('/api/friends')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(incoming.body.data.incomingRequests[0].user.username).toBe('alice');

    const accepted = await request(app)
      .post(`/api/friends/requests/${sent.body.data.requestId}/accept`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(accepted.status).toBe(200);

    const leaderboard = await request(app)
      .get('/api/friends/leaderboard?sort=rating')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(
      leaderboard.body.data.players.map((player) => player.username),
    ).toEqual(['bob', 'alice']);

    const duplicate = await request(app)
      .post('/api/friends/requests')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ username: 'bob' });
    expect(duplicate.status).toBe(409);

    const removed = await request(app)
      .delete(`/api/friends/${bob.user._id}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(removed.status).toBe(200);
  });
});
