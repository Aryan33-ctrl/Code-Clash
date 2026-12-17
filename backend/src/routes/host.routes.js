import { Router } from 'express';
import { z } from 'zod';
import { wrapAsync } from '../middleware/errorHandler.js';
import { requireAuth, requireHost } from '../middleware/auth.js';
import { assertObjectId } from '../middleware/sanitize.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';
import * as hostContestService from '../services/hostContest.service.js';

const router = Router();

// Strict backend RBAC: only 'host' or 'admin' can access Host Panel endpoints
router.use(requireAuth, requireHost);

const contestProblemItemSchema = z.object({
  problemId: z.string().min(1),
  order: z.number().int().min(1).optional(),
  points: z.number().int().min(1).max(5000).default(100),
  negativeMarks: z.number().int().min(0).max(1000).default(0),
});

const contestPayloadSchema = z.object({
  title: z.string().trim().min(3, 'Contest title must be at least 3 characters').max(140),
  description: z.string().max(4000).optional(),
  visibility: z.enum(['public', 'private']).default('private'),
  startDate: z.string().datetime({ offset: true }).or(z.string().min(1)).optional().nullable(),
  endDate: z.string().datetime({ offset: true }).or(z.string().min(1)).optional().nullable(),
  durationMinutes: z.number().int().min(5).max(360).default(60),
  maxParticipants: z.number().int().min(2).max(5000).default(200),
  topics: z.array(z.string()).optional(),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced', 'mixed']).default('mixed'),
  scoringConfig: z
    .object({
      mode: z.enum(['points', 'icpc']).default('points'),
      wrongSubmissionPenalty: z.number().int().min(0).max(500).default(0),
      wrongPenaltySeconds: z.number().int().min(0).max(600).default(20),
    })
    .optional(),
  problems: z.array(contestProblemItemSchema).optional(),
  publish: z.boolean().optional(),
});

const customProblemSchema = z.object({
  title: z.string().trim().min(3).max(200),
  statement: z.string().min(20, 'Problem statement must be at least 20 characters'),
  inputFormat: z.string().optional(),
  outputFormat: z.string().optional(),
  constraints: z.string().optional(),
  timeComplexity: z.string().optional(),
  spaceComplexity: z.string().optional(),
  category: z.string().min(1).default('arrays-and-strings'),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']),
  topics: z.array(z.string()).optional(),
  subtopics: z.array(z.string()).optional(),
  executionMode: z.enum(['function', 'stdio']).default('stdio'),
  functionSignature: z
    .object({
      name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
      params: z.array(z.object({ name: z.string().min(1), type: z.string().min(1) })).min(1),
      returnType: z.string().min(1),
      compareMode: z.enum(['exact', 'unordered_array', 'unordered_2d_array', 'float_1e5', 'boolean']).optional(),
    })
    .optional(),
  starterCode: z
    .object({
      python: z.string().optional(),
      javascript: z.string().optional(),
      cpp: z.string().optional(),
      java: z.string().optional(),
    })
    .optional(),
  sampleTests: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        explanation: z.string().optional().nullable(),
        allowEmptyInput: z.boolean().optional(),
        allowEmptyOutput: z.boolean().optional(),
      })
    )
    .min(1, 'At least 1 visible sample test case is required'),
  hiddenTests: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        allowEmptyInput: z.boolean().optional(),
        allowEmptyOutput: z.boolean().optional(),
      })
    )
    .min(1, 'At least 1 hidden test case is required'),
  timeLimitMs: z.number().int().min(500).max(10000).optional(),
  memoryLimitMb: z.number().int().min(64).max(512).optional(),
});

router.get(
  '/contests',
  wrapAsync(async (req, res) => {
    const contests = await hostContestService.listHostContests(req.user);
    return sendSuccess(res, { contests });
  })
);

router.post(
  '/contests',
  wrapAsync(async (req, res) => {
    const parsed = contestPayloadSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    const contest = await hostContestService.createHostContest(req.user, parsed.data);
    return sendSuccess(res, { contest }, 201);
  })
);

router.get(
  '/contests/:contestId',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const contest = await hostContestService.getHostContestDetail(req.params.contestId, req.user);
    return sendSuccess(res, { contest });
  })
);

router.patch(
  '/contests/:contestId',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const parsed = contestPayloadSchema.partial().safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    const contest = await hostContestService.updateHostContest(req.params.contestId, req.user, parsed.data);
    return sendSuccess(res, { contest });
  })
);

router.delete(
  '/contests/:contestId',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const result = await hostContestService.deleteOrCancelHostContest(req.params.contestId, req.user);
    return sendSuccess(res, result);
  })
);

router.post(
  '/contests/:contestId/publish',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const contest = await hostContestService.publishHostContest(req.params.contestId, req.user);
    return sendSuccess(res, { contest });
  })
);

router.post(
  '/contests/:contestId/unpublish',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const contest = await hostContestService.unpublishHostContest(req.params.contestId, req.user);
    return sendSuccess(res, { contest });
  })
);

router.post(
  '/contests/:contestId/regenerate-code',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const result = await hostContestService.regenerateInviteCode(req.params.contestId, req.user);
    return sendSuccess(res, result);
  })
);

router.post(
  '/problems',
  wrapAsync(async (req, res) => {
    const parsed = customProblemSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }
    const problem = await hostContestService.createHostCustomQuestion(req.user, parsed.data);
    return sendSuccess(res, { problem }, 201);
  })
);

router.get(
  '/contests/:contestId/participants',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const participants = await hostContestService.getContestParticipantsAndLeaderboard(
      req.params.contestId,
      req.user
    );
    return sendSuccess(res, { participants });
  })
);

router.get(
  '/contests/:contestId/leaderboard',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const leaderboard = await hostContestService.getContestParticipantsAndLeaderboard(
      req.params.contestId,
      req.user
    );
    return sendSuccess(res, { leaderboard });
  })
);

router.get(
  '/contests/:contestId/submissions',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const submissions = await hostContestService.getHostContestSubmissions(
      req.params.contestId,
      req.user
    );
    return sendSuccess(res, { submissions });
  })
);

router.get(
  '/contests/:contestId/analytics',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const analytics = await hostContestService.getHostContestAnalytics(req.params.contestId, req.user);
    return sendSuccess(res, { analytics });
  })
);

router.get(
  '/contests/:contestId/export',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.contestId, 'contest ID');
    const csv = await hostContestService.exportHostContestCsv(req.params.contestId, req.user);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="contest-${req.params.contestId}-results.csv"`
    );
    return res.status(200).send(csv);
  })
);

export default router;
