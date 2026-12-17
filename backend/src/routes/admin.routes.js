import { Router } from 'express';
import { z } from 'zod';
import { wrapAsync } from '../middleware/errorHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { assertObjectId } from '../middleware/sanitize.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';
import config from '../config/index.js';
import User from '../models/User.js';
import Problem from '../models/Problem.js';
import { revokeAllSessions } from '../services/auth.service.js';
import {
  generateQuestionBatch,
  validateGeneratedProblem,
  detectDuplicateProblem,
} from '../services/aiQuestionGenerator.service.js';
import { auditAndRepairProblems } from '../services/problem.service.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import { generateStarterCode } from '../services/driverWrapper.service.js';

const router = Router();

// Every admin route requires authenticated admin role
router.use(requireAuth, requireAdmin);

const updateRoleSchema = z.object({
  role: z.enum(['student', 'host', 'admin']).optional(),
  isActive: z.boolean().optional(),
});

const batchGenSchema = z.object({
  category: z.string().min(1).default('arrays-and-strings'),
  subtopic: z.string().optional().nullable(),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']).default('medium'),
  count: z.number().int().min(1).max(5).default(2),
  executionMode: z.enum(['function', 'stdio']).default('function'),
});

const updateQuestionSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  statement: z.string().min(20).optional(),
  inputFormat: z.string().optional(),
  outputFormat: z.string().optional(),
  constraints: z.string().optional(),
  timeComplexity: z.string().optional(),
  spaceComplexity: z.string().optional(),
  difficulty: z.enum(['beginner', 'easy', 'medium', 'hard', 'advanced']).optional(),
  category: z.string().optional(),
  topics: z.array(z.string()).optional(),
  subtopics: z.array(z.string()).optional(),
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
    .optional(),
  hiddenTests: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        allowEmptyInput: z.boolean().optional(),
        allowEmptyOutput: z.boolean().optional(),
      })
    )
    .optional(),
  referenceSolution: z
    .object({
      language: z.enum(['python', 'javascript', 'cpp', 'java']).nullable(),
      code: z.string().nullable(),
    })
    .optional(),
  reviewNotes: z.string().max(1000).optional(),
});

/**
 * GET /api/admin/users
 */
router.get(
  '/users',
  wrapAsync(async (req, res) => {
    const filter = {};
    if (req.query.role && ['student', 'host', 'admin'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.search && req.query.search.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { username: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { displayName: { $regex: escaped, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
    return sendSuccess(res, { users: users.map((u) => u.toAuthProfile()) });
  })
);

/**
 * PATCH /api/admin/users/:userId/role
 */
router.patch(
  '/users/:userId/role',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.userId, 'user ID');
    const parsed = updateRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }

    const user = await User.findById(req.params.userId);
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

    if (
      user._id.equals(req.user.id) &&
      ((parsed.data.role && parsed.data.role !== 'admin') || parsed.data.isActive === false)
    ) {
      throw new AppError('Admins cannot demote or deactivate their own account', 400, 'SELF_DEMOTION_BLOCKED');
    }

    if (parsed.data.role) user.role = parsed.data.role;
    if (typeof parsed.data.isActive === 'boolean') user.isActive = parsed.data.isActive;
    await user.save();

    // Force immediate permission/session refresh for modified user
    await revokeAllSessions(user._id);

    return sendSuccess(res, { user: user.toAuthProfile() });
  })
);

/**
 * GET /api/admin/questions
 */
router.get(
  '/questions',
  wrapAsync(async (req, res) => {
    const filter = {};
    if (req.query.reviewStatus && req.query.reviewStatus !== 'all') {
      filter.reviewStatus = req.query.reviewStatus;
    }
    if (req.query.source && req.query.source !== 'all') {
      filter.source = req.query.source;
    }
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }
    if (req.query.difficulty && req.query.difficulty !== 'all') {
      filter.difficulty = req.query.difficulty;
    }

    const problems = await Problem.find(filter)
      .select('+hiddenTests +referenceSolution.code')
      .sort({ createdAt: -1 })
      .limit(100);

    return sendSuccess(res, {
      questions: problems.map((p) => p.toAdminDetail()),
    });
  })
);

/**
 * GET /api/admin/questions/:id
 */
router.get(
  '/questions/:id',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.id, 'question ID');
    const problem = await Problem.findById(req.params.id).select('+hiddenTests +referenceSolution.code');
    if (!problem) throw new AppError('Question not found', 404, 'PROBLEM_NOT_FOUND');
    return sendSuccess(res, { question: problem.toAdminDetail() });
  })
);

/**
 * POST /api/admin/questions/generate-batch
 */
router.post(
  '/questions/generate-batch',
  wrapAsync(async (req, res) => {
    const parsed = batchGenSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }

    const results = await generateQuestionBatch({
      ...parsed.data,
      createdBy: req.user.id,
    });

    return sendSuccess(res, { results }, 201);
  })
);

/**
 * PATCH /api/admin/questions/:id
 */
router.patch(
  '/questions/:id',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.id, 'question ID');
    const parsed = updateQuestionSchema.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('. '), 400, 'VALIDATION_ERROR');
    }

    const problem = await Problem.findById(req.params.id).select('+hiddenTests +referenceSolution.code');
    if (!problem) throw new AppError('Question not found', 404, 'PROBLEM_NOT_FOUND');

    const d = parsed.data;
    if (d.title !== undefined) problem.title = d.title;
    if (d.statement !== undefined) problem.statement = d.statement;
    if (d.inputFormat !== undefined) problem.inputFormat = d.inputFormat;
    if (d.outputFormat !== undefined) problem.outputFormat = d.outputFormat;
    if (d.constraints !== undefined) problem.constraints = d.constraints;
    if (d.timeComplexity !== undefined) problem.timeComplexity = d.timeComplexity;
    if (d.spaceComplexity !== undefined) problem.spaceComplexity = d.spaceComplexity;
    if (d.difficulty !== undefined) problem.difficulty = d.difficulty;
    if (d.category !== undefined) problem.category = d.category.toLowerCase();
    if (d.topics !== undefined) problem.topics = d.topics.map((t) => t.toLowerCase());
    if (d.subtopics !== undefined) problem.subtopics = d.subtopics.map((t) => t.toLowerCase());
    if (d.starterCode !== undefined) {
      problem.starterCode = { ...(problem.starterCode || {}), ...d.starterCode };
    }
    if (d.sampleTests !== undefined) {
      problem.sampleTests = d.sampleTests.map((t) => ({ ...t, isHidden: false }));
    }
    if (d.hiddenTests !== undefined) {
      problem.hiddenTests = d.hiddenTests.map((t) => ({ ...t, isHidden: true }));
    }
    if (d.referenceSolution !== undefined) {
      problem.referenceSolution = d.referenceSolution;
    }
    if (d.reviewNotes !== undefined) problem.reviewNotes = d.reviewNotes;

    if (problem.executionMode === 'function' && problem.functionSignature?.name && !d.starterCode) {
      problem.starterCode = generateStarterCode(problem.functionSignature);
    }

    const tcCheck = validateProblemTestCases(problem, { minSamples: 1, minHidden: 1 });
    problem.validationResult = {
      ...(problem.validationResult || {}),
      isValid: tcCheck.valid,
      checkedAt: new Date(),
      errors: tcCheck.errors,
    };

    await problem.save();
    return sendSuccess(res, { question: problem.toAdminDetail() });
  })
);

/**
 * POST /api/admin/questions/:id/validate
 */
router.post(
  '/questions/:id/validate',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.id, 'question ID');
    const problem = await Problem.findById(req.params.id).select('+hiddenTests +referenceSolution.code');
    if (!problem) throw new AppError('Question not found', 404, 'PROBLEM_NOT_FOUND');

    const hasExecutionEngine = Boolean(config.onlineCompiler?.apiKey || config.judge0?.apiKey);
    const val = await validateGeneratedProblem(problem, { hasExecutionEngine });
    const dup = await detectDuplicateProblem(problem.title, problem.statement, problem._id);
    if (dup.isDuplicate) {
      val.isValid = false;
      val.errors.push(`Similar to existing question (score ${dup.similarityScore})`);
    }

    problem.validationResult = {
      ...val,
      duplicateOf: dup.duplicateOf,
      similarityScore: dup.similarityScore,
    };
    await problem.save();

    return sendSuccess(res, {
      question: problem.toAdminDetail(),
      validationResult: problem.validationResult,
    });
  })
);

/**
 * POST /api/admin/questions/:id/approve
 */
router.post(
  '/questions/:id/approve',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.id, 'question ID');
    const problem = await Problem.findById(req.params.id).select('+hiddenTests +referenceSolution.code');
    if (!problem) throw new AppError('Question not found', 404, 'PROBLEM_NOT_FOUND');

    const tcCheck = validateProblemTestCases(problem, { minSamples: 1, minHidden: 1 });
    if (!tcCheck.valid) {
      throw new AppError(
        `Cannot approve question with invalid test cases: ${tcCheck.errors.join('; ')}`,
        400,
        'INVALID_TEST_CASES'
      );
    }

    problem.reviewStatus = 'approved';
    problem.isActive = true;
    problem.validationResult = {
      ...(problem.validationResult || {}),
      isValid: true,
      checkedAt: new Date(),
      errors: [],
    };
    await problem.save();

    return sendSuccess(res, { question: problem.toAdminDetail() });
  })
);

/**
 * POST /api/admin/questions/:id/reject
 */
router.post(
  '/questions/:id/reject',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.id, 'question ID');
    const problem = await Problem.findById(req.params.id).select('+hiddenTests +referenceSolution.code');
    if (!problem) throw new AppError('Question not found', 404, 'PROBLEM_NOT_FOUND');

    problem.reviewStatus = 'rejected';
    problem.isActive = false;
    if (req.body?.reason) {
      problem.reviewNotes = String(req.body.reason).slice(0, 1000);
    }
    await problem.save();

    return sendSuccess(res, { question: problem.toAdminDetail() });
  })
);

/**
 * POST /api/admin/questions/:id/regenerate
 */
router.post(
  '/questions/:id/regenerate',
  wrapAsync(async (req, res) => {
    assertObjectId(req.params.id, 'question ID');
    const existing = await Problem.findById(req.params.id);
    if (!existing) throw new AppError('Question not found', 404, 'PROBLEM_NOT_FOUND');

    const results = await generateQuestionBatch({
      category: existing.category || 'arrays-and-strings',
      subtopic: existing.subtopics?.[0] || null,
      difficulty: existing.difficulty || 'medium',
      count: 1,
      executionMode: existing.executionMode || 'function',
      createdBy: req.user.id,
    });

    return sendSuccess(res, { regenerated: results[0] }, 201);
  })
);

/**
 * POST /api/admin/questions/audit
 */
router.post(
  '/questions/audit',
  wrapAsync(async (_req, res) => {
    const report = await auditAndRepairProblems();
    return sendSuccess(res, { report });
  })
);

export default router;
