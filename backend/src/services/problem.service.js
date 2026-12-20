import Problem from '../models/Problem.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { CURATED_PROBLEMS } from '../data/curatedProblems.js';
import { DSA_CATEGORIES, DIFFICULTIES, normalizeTopics } from '../data/topicsCatalog.js';
import logger from '../utils/logger.js';
import AppError from '../utils/AppError.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import { judgeSubmission, runProblemSamples } from './judge.service.js';
import { generateStarterCode } from './driverWrapper.service.js';
import { levelFromXp, SCORING } from './scoring.js';

/**
 * Seed or upsert all curated DSA problems by slug so the question bank
 * stays complete, up-to-date, and non-destructive to AI/user problems.
 */
export async function seedCuratedProblems() {
  let upserted = 0;

  for (const p of CURATED_PROBLEMS) {
    const existing = await Problem.findOne({ slug: p.slug }).select('+hiddenTests +referenceSolution.code');
    if (!existing) {
      await Problem.create(p);
      upserted += 1;
    } else {
      // Upgrade older curated problems safely while preserving _id
      existing.title = p.title;
      existing.category = p.category;
      existing.difficulty = p.difficulty;
      existing.topics = p.topics;
      existing.subtopics = p.subtopics;
      existing.statement = p.statement;
      existing.inputFormat = p.inputFormat;
      existing.outputFormat = p.outputFormat;
      existing.constraints = p.constraints;
      existing.timeComplexity = p.timeComplexity;
      existing.spaceComplexity = p.spaceComplexity;
      existing.executionMode = p.executionMode;
      existing.functionSignature = p.functionSignature;
      existing.starterCode = p.starterCode;
      existing.sampleTests = p.sampleTests;
      existing.hiddenTests = p.hiddenTests;
      existing.referenceSolution = p.referenceSolution;
      existing.reviewStatus = 'approved';
      existing.validationResult = p.validationResult;
      existing.isActive = true;
      await existing.save();
    }
  }

  const totalCurated = await Problem.countDocuments({ source: 'curated', isActive: true });
  logger.info({ upserted, totalCurated }, 'Curated DSA problem bank synchronized');
  return totalCurated;
}

/**
 * Audit all stored problems for empty or malformed test cases.
 * Repairs only curated problems whose verified definition exists by slug;
 * flags any other invalid problems as `needs_review` and deactivates them from publishing.
 */
export async function auditAndRepairProblems() {
  const curatedBySlug = new Map(CURATED_PROBLEMS.map((p) => [p.slug, p]));
  const problems = await Problem.find().select('+hiddenTests +referenceSolution.code');

  const report = {
    total: problems.length,
    valid: 0,
    repaired: 0,
    flaggedForReview: [],
  };

  for (const prob of problems) {
    const verifiedCurated = prob.slug ? curatedBySlug.get(prob.slug) : null;
    if (prob.source === 'curated' && !verifiedCurated) {
      if (prob.isActive) {
        prob.isActive = false;
        await prob.save();
      }
      continue;
    }

    const check = validateProblemTestCases(prob, { minSamples: 1, minHidden: 1 });
    if (check.valid) {
      report.valid += 1;
      continue;
    }

    if (verifiedCurated && prob.source === 'curated') {
      prob.sampleTests = verifiedCurated.sampleTests;
      prob.hiddenTests = verifiedCurated.hiddenTests;
      prob.validationResult = {
        isValid: true,
        checkedAt: new Date(),
        passedTests: verifiedCurated.sampleTests.length + verifiedCurated.hiddenTests.length,
        totalTests: verifiedCurated.sampleTests.length + verifiedCurated.hiddenTests.length,
        errors: [],
      };
      prob.reviewStatus = 'approved';
      prob.isActive = true;
      await prob.save();
      report.repaired += 1;
    } else {
      prob.reviewStatus = 'needs_review';
      prob.isActive = false;
      prob.validationResult = {
        ...(prob.validationResult || {}),
        isValid: false,
        checkedAt: new Date(),
        errors: check.errors,
      };
      await prob.save();
      report.flaggedForReview.push({
        id: prob._id.toString(),
        title: prob.title,
        errors: check.errors,
      });
    }
  }

  return report;
}

/**
 * Browse approved, active problems with filters for Practice, Rooms, and Host Contest Builder.
 */
export async function listPublicProblems({
  category = null,
  topic = null,
  difficulty = null,
  search = null,
  page = 1,
  limit = 50,
} = {}) {
  const filter = { isActive: true, reviewStatus: 'approved' };

  if (typeof category === 'string' && category && category !== 'all') {
    filter.category = category.toLowerCase();
  }
  if (typeof topic === 'string' && topic && topic !== 'all') {
    filter.topics = topic.toLowerCase();
  }
  if (typeof difficulty === 'string' && difficulty && difficulty !== 'all' && difficulty !== 'mixed') {
    filter.difficulty = difficulty.toLowerCase();
  }
  if (typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { topics: { $regex: escaped, $options: 'i' } },
      { subtopics: { $regex: escaped, $options: 'i' } },
    ];
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    Problem.find(filter)
      .sort({ category: 1, difficulty: 1, title: 1 })
      .skip(skip)
      .limit(safeLimit),
    Problem.countDocuments(filter),
  ]);

  return {
    problems: items.map((p) => p.toPublic()),
    total,
    page: safePage,
    limit: safeLimit,
  };
}

/**
 * Pick verified curated/approved problems matching topics/difficulty or explicit IDs.
 */
export async function selectCuratedProblems({
  topics = [],
  difficulty = 'mixed',
  count = 1,
  selectedProblemIds = [],
  excludeProblemIds = [],
} = {}) {
  const excludedIds = new Set(excludeProblemIds.map(String));

  if (Array.isArray(selectedProblemIds) && selectedProblemIds.length > 0) {
    const docs = await Problem.find({
      _id: { $in: selectedProblemIds },
      isActive: true,
      reviewStatus: 'approved',
    }).select('+hiddenTests');

    const byId = new Map(docs.map((d) => [d._id.toString(), d]));
    const ordered = selectedProblemIds
      .map((id) => byId.get(String(id)))
      .filter(Boolean)
      .filter((p) => !excludedIds.has(p._id.toString()))
      .filter((p) => validateProblemTestCases(p, { minSamples: 1, minHidden: 1 }).valid);
    if (ordered.length > 0) return ordered;
  }

  const filter = { isActive: true, reviewStatus: 'approved' };
  if (excludedIds.size > 0) {
    filter._id = { $nin: [...excludedIds] };
  }
  if (difficulty && difficulty !== 'mixed' && difficulty !== 'all') {
    filter.difficulty = difficulty;
  }
  const normalizedTopics = normalizeTopics(topics);
  if (normalizedTopics.length > 0) {
    const lowered = normalizedTopics;
    filter.$or = [{ topics: { $in: lowered } }, { category: { $in: lowered } }, { subtopics: { $in: lowered } }];
  }

  let problems = await Problem.find(filter).select('+hiddenTests');
  problems = problems.filter((p) => validateProblemTestCases(p, { minSamples: 1, minHidden: 1 }).valid);

  if (problems.length < count) {
    logger.warn(
      { available: problems.length, requested: count },
      'Not enough approved problems with valid test cases found; restoring curated problem bank'
    );
    await seedCuratedProblems();
    const restored = await Problem.find(filter).select('+hiddenTests');
    problems = restored.filter((p) =>
      validateProblemTestCases(p, { minSamples: 1, minHidden: 1 }).valid
    );
  }

  const shuffled = [...problems].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * Get public problem by id or slug (no hidden tests).
 */
export async function getPublicProblem(idOrSlug) {
  const isObjId = /^[a-f\d]{24}$/i.test(idOrSlug);
  const problem = await Problem.findOne(
    isObjId ? { _id: idOrSlug } : { slug: String(idOrSlug).toLowerCase() }
  );
  if (!problem || !problem.isActive || problem.reviewStatus !== 'approved') {
    throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');
  }
  return problem.toPublic();
}

/**
 * Get problem with hidden tests (server-side only).
 */
export async function getProblemForJudge(problemId) {
  const problem = await Problem.findById(problemId).select('+hiddenTests +referenceSolution.code');
  if (!problem) {
    throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');
  }
  return problem;
}

/**
 * Create a custom problem (used by Hosts and Admins) with strict test-case validation.
 */
export async function createCustomProblem(userId, payload, { autoApprove = false } = {}) {
  const tcCheck = validateProblemTestCases(payload, { minSamples: 1, minHidden: 1 });
  if (!tcCheck.valid) {
    throw new AppError(
      `Invalid test cases: ${tcCheck.errors.join('; ')}`,
      400,
      'INVALID_TEST_CASES'
    );
  }

  const execMode = payload.executionMode || 'stdio';
  const sig = execMode === 'function' ? payload.functionSignature : null;
  const generatedStarter = generateStarterCode(sig);
  const starterCode = {
    python: payload.starterCode?.python || generatedStarter.python,
    javascript: payload.starterCode?.javascript || generatedStarter.javascript,
    cpp: payload.starterCode?.cpp || generatedStarter.cpp,
    java: payload.starterCode?.java || generatedStarter.java,
  };

  const slugBase = payload.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);

  const doc = await Problem.create({
    title: payload.title.trim(),
    slug: `${slugBase}-${Date.now().toString(36).slice(-5)}`,
    category: (payload.category || 'arrays-and-strings').toLowerCase(),
    difficulty: payload.difficulty,
    topics: Array.from(new Set([payload.category || 'custom', ...(payload.topics || [])])).map((t) =>
      t.toLowerCase()
    ),
    subtopics: (payload.subtopics || []).map((t) => t.toLowerCase()),
    statement: payload.statement,
    inputFormat: payload.inputFormat || '',
    outputFormat: payload.outputFormat || '',
    constraints: payload.constraints || '',
    timeComplexity: payload.timeComplexity || '',
    spaceComplexity: payload.spaceComplexity || '',
    executionMode: execMode,
    functionSignature: sig || undefined,
    starterCode,
    sampleTests: payload.sampleTests.map((t) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      explanation: t.explanation ?? null,
      allowEmptyInput: Boolean(t.allowEmptyInput),
      allowEmptyOutput: Boolean(t.allowEmptyOutput),
      isHidden: false,
    })),
    hiddenTests: payload.hiddenTests.map((t) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      allowEmptyInput: Boolean(t.allowEmptyInput),
      allowEmptyOutput: Boolean(t.allowEmptyOutput),
      isHidden: true,
    })),
    referenceSolution: payload.referenceSolution || { language: null, code: null },
    timeLimitMs: payload.timeLimitMs || 2000,
    memoryLimitMb: payload.memoryLimitMb || 256,
    source: autoApprove ? 'host' : 'user',
    reviewStatus: 'approved',
    validationResult: {
      isValid: true,
      checkedAt: new Date(),
      passedTests: tcCheck.sampleCount + tcCheck.hiddenCount,
      totalTests: tcCheck.sampleCount + tcCheck.hiddenCount,
      errors: [],
    },
    isActive: true,
    createdBy: userId,
  });

  return doc.toPublic();
}

/**
 * Practice mode: run samples or custom input for a standalone problem.
 */
export async function runPracticeProblem(problemId, { language, sourceCode, customInput = null }) {
  const problem = await Problem.findById(problemId);
  if (!problem || !problem.isActive) {
    throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');
  }
  return runProblemSamples({ sourceCode, language, problem, customInput });
}

/**
 * Practice mode: submit solution against sample + hidden tests.
 */
export async function submitPracticeProblem(userId, problemId, { language, sourceCode }) {
  const problem = await Problem.findById(problemId).select('+hiddenTests');
  if (!problem || !problem.isActive) {
    throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');
  }

  const submission = await Submission.create({
    mode: 'practice',
    problem: problem._id,
    user: userId,
    language,
    sourceCode,
    status: 'running',
    submittedAt: new Date(),
  });

  let judgeResult;
  try {
    judgeResult = await judgeSubmission({
      sourceCode,
      language,
      problem,
      requireFullSuite: true,
    });
  } catch (err) {
    submission.status = 'internal_error';
    submission.judgedAt = new Date();
    await submission.save();
    throw err;
  }

  submission.status = judgeResult.status;
  submission.passedCount = judgeResult.passedCount;
  submission.totalCount = judgeResult.totalCount;
  submission.testResults = judgeResult.testResults;
  submission.judgedAt = new Date();

  if (judgeResult.status === 'accepted') {
    const xpGain =
      {
        beginner: SCORING.xp.acceptedBeginner,
        easy: SCORING.xp.acceptedEasy,
        medium: SCORING.xp.acceptedMedium,
        hard: SCORING.xp.acceptedHard,
        advanced: SCORING.xp.acceptedAdvanced,
      }[problem.difficulty] || 20;

    // Atomically claim first-solve XP so concurrent practice accepts cannot double-award XP
    let user = await User.findOneAndUpdate(
      { _id: userId, solvedProblems: { $ne: problem._id } },
      { $addToSet: { solvedProblems: problem._id }, $inc: { xp: xpGain } },
      { new: true }
    );
    if (user) {
      user.level = levelFromXp(user.xp);
      submission.pointsAwarded = xpGain;
      submission.scored = true;
    } else {
      user = await User.findById(userId);
    }

    if (user) {
      const today = new Date().toISOString().slice(0, 10);
      const last = user.lastActivityDate ? user.lastActivityDate.toISOString().slice(0, 10) : null;
      let streakUpdated = false;
      if (last !== today) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        user.currentStreak = last === yesterday ? user.currentStreak + 1 : 1;
        user.bestStreak = Math.max(user.bestStreak, user.currentStreak);
        user.lastActivityDate = new Date();
        streakUpdated = true;
      }
      if (submission.scored || streakUpdated) {
        await user.save();
      }
    }
  }

  await submission.save();
  return submission.toPublic({ includeSource: true, includeDiagnostics: true });
}

export async function getPracticeSubmissions(userId, problemId) {
  const subs = await Submission.find({
    mode: 'practice',
    user: userId,
    problem: problemId,
  })
    .sort({ submittedAt: -1 })
    .limit(25);
  return subs.map((s) => s.toPublic({ includeSource: true, includeDiagnostics: true }));
}

export function getTopicsCatalog() {
  return {
    categories: DSA_CATEGORIES,
    difficulties: DIFFICULTIES,
  };
}
