import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { wrapAsync } from '../middleware/errorHandler.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { assertObjectId } from '../middleware/sanitize.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';
import * as contestService from '../services/contest.service.js';
import * as hostContestService from '../services/hostContest.service.js';
import * as matchService from '../services/match.service.js';
import * as roomService from '../services/room.service.js';
import { emitToRoom } from '../socket/index.js';

const router = Router();
const isTest = process.env.NODE_ENV === 'test';

const execLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTest ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many code runs/submissions, please wait.' },
  },
});

const runSchema = z.object({
  problemId: z.string().min(1),
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(100_000),
  customInput: z.string().max(50_000).optional().nullable(),
});

const submitSchema = z.object({
  problemId: z.string().min(1),
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(100_000),
});

/* -------- Public & Student Contest Participation -------- */

router.get(
  '/public',
  optionalAuth,
  wrapAsync(async (req, res) => {
    const contests = await hostContestService.listPublicContests(req.user?.id || null);
    return sendSuccess(res, { contests });
  })
);

router.post(
  '/join',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { contestId, inviteCode } = req.body || {};
    if (!contestId && !inviteCode) {
      throw new AppError('contestId or inviteCode is required', 400, 'VALIDATION_ERROR');
    }
    if (contestId) assertObjectId(contestId, 'contest ID');
    const result = await hostContestService.joinContest(req.user.id, { contestId, inviteCode });
    return sendSuccess(res, result);
  })
);

/* -------- Room-linked Contest Routes (Existing Flow) -------- */

router.post(
  '/room/:roomId/generate',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.roomId, 'room ID');
    const useAi = req.body?.useAi === true;
    const problemIds = Array.isArray(req.body?.problemIds) ? req.body.problemIds : [];
    const contest = await contestService.generateContestForRoom(req.user.id, req.params.roomId, {
      useAi,
      problemIds,
    });
    const lobby = await roomService.getRoomLobby(req.params.roomId);
    emitToRoom(req.params.roomId, 'lobby:update', lobby);
    emitToRoom(req.params.roomId, 'contest:status', {
      contestId: contest.id,
      status: contest.status,
      hostApproved: contest.hostApproved,
      problemCount: contest.problems?.length || 0,
      generationSource: contest.generationSource,
    });
    return sendSuccess(res, { contest }, 201);
  })
);

router.post(
  '/room/:roomId/start',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.roomId, 'room ID');
    const match = await matchService.startMatch(req.user.id, req.params.roomId);
    return sendSuccess(res, { match });
  })
);

/* -------- Contest ID Specific Routes -------- */

router.get(
  '/:contestId',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const contest = await contestService.getContestForHost(req.params.contestId, req.user.id);
    return sendSuccess(res, { contest });
  })
);

router.post(
  '/:contestId/approve',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const contest = await contestService.approveContest(req.user.id, req.params.contestId);
    if (contest.roomId) {
      emitToRoom(contest.roomId, 'contest:status', {
        contestId: contest.id,
        status: contest.status,
        hostApproved: contest.hostApproved,
        problemCount: contest.problems?.length || 0,
        generationSource: contest.generationSource,
      });
    }
    return sendSuccess(res, { contest });
  })
);

router.get(
  '/:contestId/arena',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const arena = await hostContestService.getContestArenaForParticipant(req.params.contestId, req.user.id);
    return sendSuccess(res, arena);
  })
);

router.post(
  '/:contestId/run',
  requireAuth,
  execLimiter,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const parsed = runSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    assertObjectId(parsed.data.problemId, 'problem ID');
    const result = await hostContestService.runContestSample(req.user.id, req.params.contestId, parsed.data);
    return sendSuccess(res, { result });
  })
);

router.post(
  '/:contestId/submit',
  requireAuth,
  execLimiter,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const parsed = submitSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    assertObjectId(parsed.data.problemId, 'problem ID');
    const data = await hostContestService.submitContestCode(req.user.id, req.params.contestId, parsed.data);
    return sendSuccess(res, data);
  })
);

router.get(
  '/:contestId/submissions',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const submissions = await hostContestService.getMyContestSubmissions(req.params.contestId, req.user.id);
    return sendSuccess(res, { submissions });
  })
);

router.get(
  '/:contestId/leaderboard',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const leaderboard = await hostContestService.getPublicContestLeaderboard(
      req.params.contestId,
      req.user.id
    );
    return sendSuccess(res, { leaderboard });
  })
);

export default router;
