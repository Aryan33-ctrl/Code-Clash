import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { wrapAsync, parseSchema } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as matchService from '../services/match.service.js';

const router = Router();
const isTest = process.env.NODE_ENV === 'test';

const execLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTest ? 200 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many code runs/submissions, please slow down.' },
  },
});

const completionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTest ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many completion requests, please slow down.' },
  },
});

const runSchema = z.object({
  problemId: z.string().min(1),
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(100000),
  customInput: z.string().max(50000).optional().nullable(),
});

const submitSchema = z.object({
  problemId: z.string().min(1),
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(100000),
});

router.get(
  '/history',
  requireAuth,
  wrapAsync(async (req, res) => {
    const parsedLimit = parseInt(req.query.limit, 10);
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 500) : 20;
    const history = await matchService.getUserMatchHistory(req.user.id, { limit });
    return sendSuccess(res, { history });
  })
);

router.get(
  '/:matchId',
  requireAuth,
  wrapAsync(async (req, res) => {
    const match = await matchService.getMatchPublic(req.params.matchId, req.user.id);
    return sendSuccess(res, { match });
  })
);

router.get(
  '/:matchId/problems',
  requireAuth,
  wrapAsync(async (req, res) => {
    const contest = await matchService.getMatchProblems(req.params.matchId, req.user.id);
    return sendSuccess(res, { contest });
  })
);

router.post(
  '/:matchId/run',
  requireAuth,
  execLimiter,
  wrapAsync(async (req, res) => {
    const data = parseSchema(runSchema, req.body || {});
    const result = await matchService.runSampleTests(req.user.id, req.params.matchId, data);
    return sendSuccess(res, { result });
  })
);

router.post(
  '/:matchId/submit',
  requireAuth,
  execLimiter,
  wrapAsync(async (req, res) => {
    const data = parseSchema(submitSchema, req.body || {});
    const submission = await matchService.submitCode(req.user.id, req.params.matchId, data);
    return sendSuccess(res, { submission });
  })
);

router.post(
  '/:matchId/complete',
  requireAuth,
  completionLimiter,
  wrapAsync(async (req, res) => {
    const match = await matchService.completeParticipant(req.user.id, req.params.matchId);
    return sendSuccess(res, { match });
  })
);

router.get(
  '/:matchId/submissions',
  requireAuth,
  wrapAsync(async (req, res) => {
    const submissions = await matchService.getMySubmissions(req.user.id, req.params.matchId);
    return sendSuccess(res, { submissions });
  })
);

export default router;
