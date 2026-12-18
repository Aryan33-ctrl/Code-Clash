import Contest from '../models/Contest.js';
import Problem from '../models/Problem.js';
import AppError from '../utils/AppError.js';
import { selectCuratedProblems } from './problem.service.js';
import { generateQuestionBatch } from './aiQuestionGenerator.service.js';
import { assertHost } from './room.service.js';
import { SCORING } from './scoring.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import logger from '../utils/logger.js';
import { categoryForTopic, normalizeTopics } from '../data/topicsCatalog.js';

/**
 * Build a draft contest for a room using selected questions, validated AI batch, or curated DSA bank.
 */
export async function generateContestForRoom(userId, roomId, { useAi = false, problemIds = [] } = {}) {
  const room = await assertHost(roomId, userId);
  if (room.status !== 'lobby') {
    throw new AppError('Room is not in lobby', 400, 'INVALID_ROOM_STATE');
  }

  const {
    topics: configuredTopics,
    difficulty,
    problemCount,
    durationMinutes,
    selectedProblemIds,
  } = room.contestConfig;
  const topics = normalizeTopics(configuredTopics);
  const explicitIds = problemIds.length > 0 ? problemIds : selectedProblemIds || [];
  let problems = [];
  let selectionTopics = topics;
  let source = 'curated';

  if (explicitIds.length > 0) {
    problems = await selectCuratedProblems({
      selectedProblemIds: explicitIds,
      count: explicitIds.length,
    });
    source = 'curated';
  } else if (useAi) {
    const categoryTopics = topics.filter((topic) => categoryForTopic(topic) === topic);
    const generationTopics = categoryTopics.length
      ? topics.filter((topic) => categoryTopics.includes(categoryForTopic(topic)))
      : topics;
    selectionTopics = generationTopics;
    const diffs = ['easy', 'medium', 'hard'];
    for (let i = 0; i < problemCount; i += 1) {
      const targetDiff = difficulty === 'mixed' ? diffs[i % diffs.length] : difficulty;
      const requestedTopic = generationTopics[i % Math.max(generationTopics.length, 1)] || null;
      const category = categoryForTopic(requestedTopic) || requestedTopic || 'arrays-and-strings';
      const categorySubtopics = generationTopics.filter(
        (topic) => categoryForTopic(topic) === category && topic !== category
      );
      const subtopic =
        requestedTopic && requestedTopic !== category
          ? requestedTopic
          : categorySubtopics[i % Math.max(categorySubtopics.length, 1)] || null;
      // eslint-disable-next-line no-await-in-loop
      const batch = await generateQuestionBatch({
        category,
        subtopic,
        difficulty: targetDiff,
        count: 1,
        executionMode: 'function',
        createdBy: userId,
      }).catch(() => []);

      const first = batch[0];
      if (first?.status === 'pending_review' && first.problem?.id) {
        // Load hidden tests and validate again before making a generated problem contest-eligible.
        const doc = await Problem.findById(first.problem.id).select('+hiddenTests');
        const tcCheck = doc
          ? validateProblemTestCases(doc, { minSamples: 1, minHidden: 1 })
          : { valid: false, errors: ['Generated problem was not found'] };
        if (doc && tcCheck.valid) {
          doc.reviewStatus = 'approved';
          doc.isActive = true;
          // eslint-disable-next-line no-await-in-loop
          await doc.save();
          problems.push(doc);
          source = source === 'curated' ? 'mixed' : 'ai';
          continue;
        }
        logger.warn(
          { problemId: first.problem.id, errors: tcCheck.errors },
          'Generated contest problem failed test-case verification; using curated fallback'
        );
      }
      // Fallback to verified curated problem
      // eslint-disable-next-line no-await-in-loop
      const [fallback] = await selectCuratedProblems({
        topics: selectionTopics,
        difficulty: targetDiff,
        count: 1,
      });
      if (fallback && !problems.some((p) => p._id.equals(fallback._id))) {
        problems.push(fallback);
      }
    }
  } else {
    problems = await selectCuratedProblems({ topics, difficulty, count: problemCount });
  }

  // Deduplicate and verify test cases
  const uniqueProblems = [];
  const seen = new Set();
  for (const p of problems) {
    if (!p || seen.has(p._id.toString())) continue;
    const tcCheck = validateProblemTestCases(p, { minSamples: 1, minHidden: 1 });
    if (tcCheck.valid) {
      seen.add(p._id.toString());
      uniqueProblems.push(p);
    }
  }

  if (uniqueProblems.length < problemCount) {
    const additionalProblems = await selectCuratedProblems({
      topics: selectionTopics,
      difficulty,
      count: problemCount - uniqueProblems.length,
      excludeProblemIds: uniqueProblems.map((problem) => problem._id.toString()),
    });

    for (const problem of additionalProblems) {
      if (uniqueProblems.length >= problemCount) break;
      if (!problem || seen.has(problem._id.toString())) continue;

      const tcCheck = validateProblemTestCases(problem, { minSamples: 1, minHidden: 1 });
      if (!tcCheck.valid) continue;

      seen.add(problem._id.toString());
      uniqueProblems.push(problem);
    }

    if (source !== 'curated') source = 'mixed';
  }

  if (uniqueProblems.length < problemCount && difficulty !== 'mixed') {
    const mixedDifficultyProblems = await selectCuratedProblems({
      topics: selectionTopics,
      difficulty: 'mixed',
      count: problemCount - uniqueProblems.length,
      excludeProblemIds: uniqueProblems.map((problem) => problem._id.toString()),
    });

    for (const problem of mixedDifficultyProblems) {
      if (uniqueProblems.length >= problemCount) break;
      if (!problem || seen.has(problem._id.toString())) continue;

      const tcCheck = validateProblemTestCases(problem, { minSamples: 1, minHidden: 1 });
      if (!tcCheck.valid) continue;

      seen.add(problem._id.toString());
      uniqueProblems.push(problem);
    }

    if (source !== 'curated') source = 'mixed';
  }

  if (uniqueProblems.length === 0) {
    throw new AppError('Could not prepare any valid problems with verified test cases', 503, 'NO_PROBLEMS');
  }
  if (uniqueProblems.length < problemCount) {
    throw new AppError(
      `Could only prepare ${uniqueProblems.length} of ${problemCount} requested problems`,
      503,
      'INSUFFICIENT_PROBLEMS'
    );
  }

  const pointsFor = (d) => SCORING.difficultyPoints[d] || 100;

  let contest = await Contest.findOne({ room: room._id, status: { $in: ['draft', 'ready'] } });
  if (contest) {
    contest.problems = uniqueProblems.map((p, idx) => ({
      problem: p._id,
      order: idx + 1,
      points: pointsFor(p.difficulty),
    }));
    contest.topics = topics;
    contest.difficulty = difficulty;
    contest.durationMinutes = durationMinutes;
    contest.generationSource = source;
    contest.hostApproved = false;
    contest.status = 'draft';
    await contest.save();
  } else {
    contest = await Contest.create({
      room: room._id,
      host: userId,
      title: `${room.name} Contest`,
      status: 'draft',
      problems: uniqueProblems.map((p, idx) => ({
        problem: p._id,
        order: idx + 1,
        points: pointsFor(p.difficulty),
      })),
      topics,
      difficulty,
      durationMinutes,
      generationSource: source,
      hostApproved: false,
    });
  }

  room.contest = contest._id;
  await room.save();

  return getContestForHost(contest._id);
}

/**
 * Host review view — includes public problem bodies, never hidden tests.
 */
export async function getContestForHost(contestId, userId = null) {
  const contest = await Contest.findById(contestId).populate({
    path: 'problems.problem',
    select: '-hiddenTests -referenceSolution',
  });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');

  if (userId && !contest.host.equals(userId)) {
    throw new AppError('Only the contest host can view this contest', 403, 'NOT_HOST');
  }

  return contest.toPublic(true);
}

/**
 * Host approves contest — validates every problem's test cases before locking as ready.
 */
export async function approveContest(userId, contestId) {
  const contest = await Contest.findById(contestId);
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  if (!contest.host.equals(userId)) throw new AppError('Only host can approve', 403, 'NOT_HOST');
  if (contest.problems.length === 0) {
    throw new AppError('Contest has no problems', 400, 'EMPTY_CONTEST');
  }

  const problemIds = contest.problems.map((p) => p.problem);
  const fullProblems = await Problem.find({ _id: { $in: problemIds } }).select('+hiddenTests');
  for (const prob of fullProblems) {
    const tcCheck = validateProblemTestCases(prob, { minSamples: 1, minHidden: 1 });
    if (!tcCheck.valid) {
      throw new AppError(
        `Problem "${prob.title}" has invalid test cases: ${tcCheck.errors.join('; ')}`,
        400,
        'INVALID_TEST_CASES'
      );
    }
  }

  contest.hostApproved = true;
  contest.status = 'ready';
  await contest.save();

  return getContestForHost(contestId);
}

/**
 * Get contest public summary for participants (after start, with problem bodies).
 */
export async function getContestPublic(contestId, { withProblems = false } = {}) {
  const contest = await Contest.findById(contestId).populate(
    withProblems
      ? { path: 'problems.problem', select: '-hiddenTests -referenceSolution' }
      : undefined
  );
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');

  return contest.toPublic(withProblems);
}
