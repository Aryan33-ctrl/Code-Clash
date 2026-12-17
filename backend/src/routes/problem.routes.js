import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { wrapAsync } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { assertObjectId } from '../middleware/sanitize.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';
import * as problemService from '../services/problem.service.js';

const router = Router();
const isTest = process.env.NODE_ENV === 'test';

const codeRunLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTest ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many code execution requests, slow down slightly.' },
  },
});

const runSchema = z.object({
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(100_000),
  customInput: z.string().max(50_000).optional().nullable(),
});

const submitSchema = z.object({
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(100_000),
});

router.get(
  '/catalog',
  wrapAsync(async (_req, res) => {
    return sendSuccess(res, problemService.getTopicsCatalog());
  })
);

router.get(
  '/',
  wrapAsync(async (req, res) => {
    const result = await problemService.listPublicProblems({
      category: req.query.category,
      topic: req.query.topic,
      difficulty: req.query.difficulty,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    });
    return sendSuccess(res, result);
  })
);

router.get(
  '/:idOrSlug',
  wrapAsync(async (req, res) => {
    const problem = await problemService.getPublicProblem(req.params.idOrSlug);
    return sendSuccess(res, { problem });
  })
);

router.post(
  '/:problemId/run',
  requireAuth,
  codeRunLimiter,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.problemId, 'problem ID');
    const parsed = runSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    const result = await problemService.runPracticeProblem(req.params.problemId, parsed.data);
    return sendSuccess(res, { result });
  })
);

router.post(
  '/:problemId/submit',
  requireAuth,
  codeRunLimiter,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.problemId, 'problem ID');
    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    const submission = await problemService.submitPracticeProblem(
      req.user.id,
      req.params.problemId,
      parsed.data
    );
    return sendSuccess(res, { submission });
  })
);

router.get(
  '/:problemId/submissions',
  requireAuth,
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.problemId, 'problem ID');
    const submissions = await problemService.getPracticeSubmissions(req.user.id, req.params.problemId);
    return sendSuccess(res, { submissions });
  })
);

export default router;
