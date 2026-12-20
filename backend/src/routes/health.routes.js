import { Router } from 'express';
import mongoose from 'mongoose';
import { getRedisClient } from '../config/redis.js';
import { wrapAsync } from '../middleware/errorHandler.js';

const router = Router();

/**
 * Liveness probe – is the process alive?
 * GET /api/health
 */
router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  });
});

/**
 * Readiness probe – are dependencies available?
 * GET /api/health/ready
 */
router.get('/ready', wrapAsync(async (_req, res) => {
  const checks = {
    mongodb: false,
    redis: false,
  };

  // MongoDB
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.admin().ping();
      checks.mongodb = true;
    }
  } catch {
    checks.mongodb = false;
  }

  // Redis (bounded timeout so readiness returns 503 promptly if Redis is offline)
  let timer;
  try {
    const redis = getRedisClient();
    const pong = await Promise.race([
      redis.ping(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Redis ping timeout')), 500);
      }),
    ]);
    checks.redis = pong === 'PONG';
  } catch {
    checks.redis = false;
  } finally {
    if (timer) clearTimeout(timer);
  }

  const ready = checks.mongodb && checks.redis;

  res.status(ready ? 200 : 503).json({
    success: ready,
    data: {
      status: ready ? 'ready' : 'not_ready',
      checks,
      timestamp: new Date().toISOString(),
    },
  });
}));

export default router;
