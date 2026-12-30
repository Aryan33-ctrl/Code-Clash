import { Router } from 'express';
import mongoose from 'mongoose';
import { wrapAsync } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';
import User from '../models/User.js';
import Match from '../models/Match.js';
import Room from '../models/Room.js';
import Problem from '../models/Problem.js';

const router = Router();

const STATS_CACHE_TTL_MS = 30_000;
let overviewCache = { data: null, expiresAt: 0 };
const leaderboardCache = new Map();

/**
 * GET /api/stats/overview
 * Public arena statistics from live database counts (never fabricated).
 */
router.get(
  '/overview',
  wrapAsync(async (_req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return sendSuccess(res, {
        available: false,
        playersCount: null,
        matchesCompleted: null,
        activeRooms: null,
        problemsCount: null,
      });
    }

    const now = Date.now();
    if (overviewCache.data && overviewCache.expiresAt > now) {
      return sendSuccess(res, overviewCache.data);
    }

    const [playersCount, matchesCompleted, activeRooms, problemsCount] = await Promise.all([
      User.countDocuments({ isActive: true, emailVerified: true }),
      Match.countDocuments({ status: 'finished' }),
      Room.countDocuments({ status: { $in: ['lobby', 'starting', 'in_match'] } }),
      Problem.countDocuments({ isActive: true }),
    ]);

    const payload = {
      available: true,
      playersCount,
      matchesCompleted,
      activeRooms,
      problemsCount,
    };
    overviewCache = { data: payload, expiresAt: now + STATS_CACHE_TTL_MS };

    return sendSuccess(res, payload);
  })
);

/**
 * GET /api/stats/leaderboard
 * Global competitive leaderboard sorted by rating, then XP.
 */
router.get(
  '/leaderboard',
  optionalAuth,
  wrapAsync(async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
      return sendSuccess(res, {
        available: false,
        players: [],
        myRank: null,
      });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const sortKey = req.query.sort === 'xp' ? 'xp' : 'rating';
    const sortBy = sortKey === 'xp' ? { xp: -1, rating: -1 } : { rating: -1, xp: -1 };
    const cacheKey = `${sortKey}:${limit}`;
    const now = Date.now();

    let players;
    const cached = leaderboardCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      players = cached.players;
    } else {
      const users = await User.find({ isActive: true, emailVerified: true })
        .sort(sortBy)
        .limit(limit);

      players = users.map((u, idx) => ({
        rank: idx + 1,
        ...u.toPublicProfile(),
      }));
      leaderboardCache.set(cacheKey, { players, expiresAt: now + STATS_CACHE_TTL_MS });
    }

    const currentUserId = req.user?.id || null;
    let myRank = null;
    if (currentUserId) {
      const idx = players.findIndex((p) => p.id === currentUserId);
      if (idx !== -1) {
        myRank = idx + 1;
      } else {
        const me = await User.findById(currentUserId);
        if (me && me.isActive && me.emailVerified) {
          const higherCount = await User.countDocuments({
            isActive: true,
            emailVerified: true,
            ...(req.query.sort === 'xp'
              ? { xp: { $gt: me.xp } }
              : { rating: { $gt: me.rating } }),
          });
          myRank = higherCount + 1;
        }
      }
    }

    return sendSuccess(res, {
      available: true,
      players,
      myRank,
    });
  })
);

export default router;
