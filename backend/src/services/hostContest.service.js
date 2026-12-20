import Contest from '../models/Contest.js';
import ContestParticipant from '../models/ContestParticipant.js';
import Room from '../models/Room.js';
import Problem from '../models/Problem.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import { judgeSubmission, runProblemSamples } from './judge.service.js';
import { createCustomProblem } from './problem.service.js';

async function generateUniqueInviteCode() {
  for (let i = 0; i < 10; i += 1) {
    const code = Contest.generateInviteCode();
     
    const exists = await Contest.exists({ inviteCode: code });
    if (!exists) return code;
  }
  return Contest.generateInviteCode();
}

/**
 * Validate that every problem attached to a contest exists, has no duplicates,
 * and passes strict sample + hidden test-case validation.
 */
async function validateContestProblems(problemEntries) {
  if (!Array.isArray(problemEntries) || problemEntries.length === 0) {
    throw new AppError('Contest must contain at least one coding question', 400, 'EMPTY_CONTEST');
  }

  const seen = new Set();
  for (const entry of problemEntries) {
    const id = String(entry.problemId || entry.problem || '');
    if (!id) throw new AppError('Invalid problem reference in contest', 400, 'INVALID_PROBLEM');
    if (seen.has(id)) {
      throw new AppError('Duplicate question detected in contest', 400, 'DUPLICATE_PROBLEM');
    }
    seen.add(id);
  }

  const ids = Array.from(seen);
  const docs = await Problem.find({ _id: { $in: ids } }).select('+hiddenTests');
  const byId = new Map(docs.map((d) => [d._id.toString(), d]));

  const invalidDetails = [];
  for (const id of ids) {
    const prob = byId.get(id);
    if (!prob) {
      invalidDetails.push(`Problem ${id} not found`);
      continue;
    }
    const check = validateProblemTestCases(prob, { minSamples: 1, minHidden: 1 });
    if (!check.valid) {
      invalidDetails.push(`"${prob.title}": ${check.errors.join(', ')}`);
    }
  }

  if (invalidDetails.length > 0) {
    throw new AppError(
      `Cannot publish contest — invalid question test cases: ${invalidDetails.join(' | ')}`,
      400,
      'INVALID_TEST_CASES'
    );
  }

  return byId;
}

/**
 * Assert caller owns the contest or is an admin.
 */
async function assertContestOwner(contestId, user) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  if (!contest.host.equals(user.id) && user.role !== 'admin') {
    throw new AppError('Only the contest host or admin can manage this contest', 403, 'FORBIDDEN');
  }
  return contest;
}

/**
 * Host creates a standalone contest (draft or directly published).
 */
export async function createHostContest(user, payload) {
  const problemsInput = payload.problems || [];
  let orderedProblems = [];
  if (problemsInput.length > 0) {
    const byId = await validateContestProblems(problemsInput);
    orderedProblems = problemsInput.map((item, idx) => {
      const prob = byId.get(String(item.problemId));
      return {
        problem: prob._id,
        order: item.order ?? idx + 1,
        points: Math.max(1, Number(item.points) || 100),
        negativeMarks: Math.max(0, Number(item.negativeMarks) || 0),
      };
    });
  }

  const publishNow = Boolean(payload.publish);
  if (publishNow && orderedProblems.length === 0) {
    throw new AppError('Add at least one valid question before publishing', 400, 'EMPTY_CONTEST');
  }

  const inviteCode = await generateUniqueInviteCode();

  const contest = await Contest.create({
    host: user.id,
    title: payload.title.trim(),
    description: payload.description || '',
    visibility: payload.visibility || 'private',
    inviteCode,
    startDate: payload.startDate ? new Date(payload.startDate) : null,
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    durationMinutes: payload.durationMinutes || 60,
    maxParticipants: payload.maxParticipants || 200,
    scoringConfig: {
      mode: payload.scoringConfig?.mode || 'points',
      wrongSubmissionPenalty: Math.max(0, Number(payload.scoringConfig?.wrongSubmissionPenalty) || 0),
      wrongPenaltySeconds: Math.max(0, Number(payload.scoringConfig?.wrongPenaltySeconds) || 20),
    },
    topics: payload.topics || [],
    difficulty: payload.difficulty || 'mixed',
    problems: orderedProblems,
    generationSource: 'custom',
    hostApproved: publishNow,
    status: publishNow ? 'published' : 'draft',
    publishedAt: publishNow ? new Date() : null,
  });

  return getHostContestDetail(contest._id, user);
}

/**
 * List contests owned by this host (or all host-created contests for admin).
 */
export async function listHostContests(user) {
  const filter = {
    room: null,
    isDeleted: { $ne: true },
    ...(user.role === 'admin' ? {} : { host: user.id }),
  };
  const contests = await Contest.find(filter).sort({ createdAt: -1 });
  const ids = contests.map((c) => c._id);

  const [participantAgg, subAgg] = await Promise.all([
    ContestParticipant.aggregate([
      { $match: { contest: { $in: ids } } },
      { $group: { _id: '$contest', count: { $sum: 1 } } },
    ]),
    Submission.aggregate([
      { $match: { contest: { $in: ids } } },
      { $group: { _id: '$contest', count: { $sum: 1 } } },
    ]),
  ]);

  const pMap = new Map(participantAgg.map((r) => [r._id.toString(), r.count]));
  const sMap = new Map(subAgg.map((r) => [r._id.toString(), r.count]));

  return contests.map((c) => ({
    ...c.toPublic(false),
    participantCount: pMap.get(c._id.toString()) || 0,
    submissionCount: sMap.get(c._id.toString()) || 0,
  }));
}

/**
 * Get full contest detail for host review/editing.
 */
export async function getHostContestDetail(contestId, user) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } }).populate({
    path: 'problems.problem',
    select: '-hiddenTests -referenceSolution',
  });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  if (!contest.host.equals(user.id) && user.role !== 'admin') {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  const [participantCount, submissionCount] = await Promise.all([
    ContestParticipant.countDocuments({ contest: contest._id }),
    Submission.countDocuments({ contest: contest._id }),
  ]);

  return {
    ...contest.toPublic(true),
    participantCount,
    submissionCount,
  };
}

/**
 * Edit contest configuration and/or questions.
 */
export async function updateHostContest(contestId, user, payload) {
  const contest = await assertContestOwner(contestId, user);

  if (payload.title !== undefined) contest.title = payload.title.trim();
  if (payload.description !== undefined) contest.description = payload.description;
  if (payload.visibility !== undefined) contest.visibility = payload.visibility;
  if (payload.startDate !== undefined) contest.startDate = payload.startDate ? new Date(payload.startDate) : null;
  if (payload.endDate !== undefined) contest.endDate = payload.endDate ? new Date(payload.endDate) : null;
  if (payload.durationMinutes !== undefined) contest.durationMinutes = payload.durationMinutes;
  if (payload.maxParticipants !== undefined) contest.maxParticipants = payload.maxParticipants;
  if (payload.topics !== undefined) contest.topics = payload.topics;
  if (payload.difficulty !== undefined) contest.difficulty = payload.difficulty;
  if (payload.scoringConfig !== undefined) {
    contest.scoringConfig = {
      mode: payload.scoringConfig.mode || contest.scoringConfig?.mode || 'points',
      wrongSubmissionPenalty: Math.max(
        0,
        Number(payload.scoringConfig.wrongSubmissionPenalty ?? contest.scoringConfig?.wrongSubmissionPenalty ?? 0)
      ),
      wrongPenaltySeconds: Math.max(
        0,
        Number(payload.scoringConfig.wrongPenaltySeconds ?? contest.scoringConfig?.wrongPenaltySeconds ?? 20)
      ),
    };
  }

  if (payload.problems !== undefined) {
    if (payload.problems.length > 0) {
      const byId = await validateContestProblems(payload.problems);
      contest.problems = payload.problems.map((item, idx) => {
        const prob = byId.get(String(item.problemId));
        return {
          problem: prob._id,
          order: idx + 1,
          points: Math.max(1, Number(item.points) || 100),
          negativeMarks: Math.max(0, Number(item.negativeMarks) || 0),
        };
      });
    } else {
      if (contest.status === 'published' || contest.status === 'active') {
        throw new AppError('Published contest cannot have 0 questions', 400, 'EMPTY_CONTEST');
      }
      contest.problems = [];
    }
  }

  await contest.save();
  return getHostContestDetail(contest._id, user);
}

/**
 * Publish a draft contest after validating all questions and test cases.
 */
export async function publishHostContest(contestId, user) {
  const contest = await assertContestOwner(contestId, user);
  await validateContestProblems(contest.problems);

  if (!contest.inviteCode) {
    contest.inviteCode = await generateUniqueInviteCode();
  }
  contest.status = 'published';
  contest.hostApproved = true;
  contest.publishedAt = new Date();
  await contest.save();

  return getHostContestDetail(contest._id, user);
}

/**
 * Revert a published contest back to draft.
 */
export async function unpublishHostContest(contestId, user) {
  const contest = await assertContestOwner(contestId, user);
  contest.status = 'draft';
  contest.hostApproved = false;
  await contest.save();
  return getHostContestDetail(contest._id, user);
}

/**
 * Regenerate private invite code for a contest.
 */
export async function regenerateInviteCode(contestId, user) {
  const contest = await assertContestOwner(contestId, user);
  contest.inviteCode = await generateUniqueInviteCode();
  await contest.save();
  return { inviteCode: contest.inviteCode };
}

/**
 * Cancel or soft-delete a contest without ever destroying user submissions.
 */
export async function deleteOrCancelHostContest(contestId, user) {
  const contest = await assertContestOwner(contestId, user);
  const subCount = await Submission.countDocuments({ contest: contest._id });
  const partCount = await ContestParticipant.countDocuments({ contest: contest._id });

  if (subCount > 0 || partCount > 0 || contest.status === 'active' || contest.status === 'completed') {
    // Preserve historical submissions and participant records
    contest.status = 'cancelled';
    contest.isDeleted = true;
    await contest.save();
    return { action: 'cancelled', preservedSubmissions: subCount };
  }

  contest.status = 'cancelled';
  contest.isDeleted = true;
  await contest.save();
  return { action: 'deleted', preservedSubmissions: 0 };
}

/**
 * Host creates a custom question with strict validation.
 */
export async function createHostCustomQuestion(user, payload) {
  return createCustomProblem(user.id, payload, { autoApprove: true });
}

/**
 * Recompute ranks for ContestParticipants on the backend.
 */
function sortAndRankParticipants(list) {
  const sorted = [...list].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.problemsSolved !== a.problemsSolved) return b.problemsSolved - a.problemsSolved;
    if (a.penaltySeconds !== b.penaltySeconds) return a.penaltySeconds - b.penaltySeconds;
    return a.displayName.localeCompare(b.displayName);
  });
  return sorted.map((p, idx) => ({
    ...p,
    rank: idx + 1,
  }));
}

/**
 * Host view: participants & leaderboard.
 */
export async function getContestParticipantsAndLeaderboard(contestId, user) {
  await assertContestOwner(contestId, user);
  const participants = await ContestParticipant.find({ contest: contestId }).lean();
  const formatted = participants.map((p) => ({
    id: p._id.toString(),
    userId: p.user.toString(),
    displayName: p.displayName,
    username: p.username,
    score: p.score,
    problemsSolved: p.problemsSolved,
    penaltySeconds: p.penaltySeconds,
    negativeMarksTotal: p.negativeMarksTotal || 0,
    joinedAt: p.joinedAt,
    completedAt: p.completedAt,
    problemResults: (p.problemResults || []).map((pr) => ({
      problemId: pr.problemId.toString(),
      status: pr.status,
      attempts: pr.attempts,
      wrongAttempts: pr.wrongAttempts || 0,
      acceptedAtSeconds: pr.acceptedAtSeconds,
      pointsAwarded: pr.pointsAwarded,
      negativeMarksApplied: pr.negativeMarksApplied || 0,
    })),
  }));
  return sortAndRankParticipants(formatted);
}

/**
 * Host view: monitor all submissions in this contest.
 */
export async function getHostContestSubmissions(contestId, user) {
  await assertContestOwner(contestId, user);
  const subs = await Submission.find({ contest: contestId })
    .populate('user', 'username displayName')
    .populate('problem', 'title difficulty')
    .sort({ submittedAt: -1 })
    .limit(200);

  return subs.map((s) => ({
    ...s.toPublic({ includeSource: true, includeDiagnostics: true }),
    user: s.user
      ? { id: s.user._id.toString(), username: s.user.username, displayName: s.user.displayName }
      : null,
    problemTitle: s.problem?.title || 'Problem',
    problemDifficulty: s.problem?.difficulty || null,
  }));
}

/**
 * Host view: analytics for a contest.
 */
export async function getHostContestAnalytics(contestId, user) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } }).populate(
    'problems.problem',
    'title difficulty'
  );
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  if (!contest.host.equals(user.id) && user.role !== 'admin') {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  const [participants, submissions] = await Promise.all([
    ContestParticipant.find({ contest: contest._id }).lean(),
    Submission.find({ contest: contest._id }).lean(),
  ]);

  const totalSubmissions = submissions.length;
  const acceptedSubmissions = submissions.filter((s) => s.status === 'accepted').length;
  const acceptanceRate = totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 100) : 0;

  const languageBreakdown = {};
  const statusBreakdown = {};
  for (const s of submissions) {
    languageBreakdown[s.language] = (languageBreakdown[s.language] || 0) + 1;
    statusBreakdown[s.status] = (statusBreakdown[s.status] || 0) + 1;
  }

  const problemStats = contest.problems
    .sort((a, b) => a.order - b.order)
    .map((cp) => {
      const pid = cp.problem?._id?.toString() || cp.problem?.toString();
      const subsForProb = submissions.filter((s) => s.problem.toString() === pid);
      const acForProb = subsForProb.filter((s) => s.status === 'accepted').length;
      const solvedByUsers = new Set(
        subsForProb.filter((s) => s.status === 'accepted').map((s) => s.user.toString())
      ).size;

      return {
        order: cp.order,
        problemId: pid,
        title: cp.problem?.title || 'Problem',
        difficulty: cp.problem?.difficulty || 'medium',
        points: cp.points,
        submissions: subsForProb.length,
        accepted: acForProb,
        solvedByParticipants: solvedByUsers,
      };
    });

  const avgScore =
    participants.length > 0
      ? Number((participants.reduce((sum, p) => sum + p.score, 0) / participants.length).toFixed(1))
      : 0;

  return {
    participantCount: participants.length,
    totalSubmissions,
    acceptedSubmissions,
    acceptanceRate,
    averageScore: avgScore,
    languageBreakdown,
    statusBreakdown,
    problemStats,
  };
}

/**
 * Export contest results as CSV string.
 */
export async function exportHostContestCsv(contestId, user) {
  const leaderboard = await getContestParticipantsAndLeaderboard(contestId, user);
  const header = ['Rank', 'Username', 'Display Name', 'Score', 'Problems Solved', 'Penalty (s)', 'Negative Marks', 'Joined At'];
  const escapeCsv = (val) => {
    const str = String(val ?? '');
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const rows = leaderboard.map((p) =>
    [
      p.rank,
      p.username,
      p.displayName,
      p.score,
      p.problemsSolved,
      p.penaltySeconds,
      p.negativeMarksTotal,
      p.joinedAt ? new Date(p.joinedAt).toISOString() : '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header.join(','), ...rows].join('\n');
}

/* ---------------- STUDENT CONTEST PARTICIPATION ---------------- */

/**
 * List published public contests for students to browse & join.
 */
export async function listPublicContests(userId = null) {
  const contests = await Contest.find({
    room: null,
    isDeleted: { $ne: true },
    visibility: 'public',
    status: { $in: ['published', 'active', 'completed'] },
  })
    .populate('host', 'username displayName')
    .sort({ startDate: 1, createdAt: -1 })
    .limit(50);

  const ids = contests.map((c) => c._id);
  const [counts, myEnrollments] = await Promise.all([
    ContestParticipant.aggregate([
      { $match: { contest: { $in: ids } } },
      { $group: { _id: '$contest', count: { $sum: 1 } } },
    ]),
    userId
      ? ContestParticipant.find({ contest: { $in: ids }, user: userId }).select('contest').lean()
      : Promise.resolve([]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  const joinedSet = new Set(myEnrollments.map((e) => e.contest.toString()));

  return contests.map((c) => ({
    ...c.toPublic(false),
    hostName: c.host?.displayName || c.host?.username || 'Host',
    participantCount: countMap.get(c._id.toString()) || 0,
    joined: joinedSet.has(c._id.toString()),
  }));
}

function assertContestWindowOpen(contest) {
  if (!['published', 'active'].includes(contest.status)) {
    throw new AppError('Contest is not open for participation', 400, 'CONTEST_NOT_OPEN');
  }
  const now = Date.now();
  if (contest.startDate && now < contest.startDate.getTime()) {
    throw new AppError('Contest has not started yet', 400, 'CONTEST_NOT_STARTED');
  }
  if (contest.endDate && now > contest.endDate.getTime()) {
    throw new AppError('Contest has already ended', 400, 'CONTEST_ENDED');
  }
}

/**
 * Join a contest by contestId or inviteCode (prevents duplicate enrollment).
 */
export async function joinContest(userId, { contestId = null, inviteCode = null }) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  const query = inviteCode
    ? { inviteCode: inviteCode.trim().toUpperCase(), isDeleted: { $ne: true } }
    : { _id: contestId, isDeleted: { $ne: true } };

  const contest = await Contest.findOne(query);
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  if (!['published', 'active', 'completed'].includes(contest.status)) {
    throw new AppError('Contest is not published', 400, 'CONTEST_NOT_PUBLISHED');
  }
  if (!inviteCode && contest.visibility === 'private') {
    // Allow re-entry if already joined, otherwise require invite code
    const existing = await ContestParticipant.findOne({ contest: contest._id, user: user._id });
    if (!existing) {
      throw new AppError('Private contest requires an invite code', 403, 'INVITE_REQUIRED');
    }
    return { contest: contest.toPublic(false), participant: existing.toPublic() };
  }

  let participant = await ContestParticipant.findOne({ contest: contest._id, user: user._id });
  if (!participant) {
    const count = await ContestParticipant.countDocuments({ contest: contest._id });
    if (count >= contest.maxParticipants) {
      throw new AppError('Contest participant limit reached', 400, 'CONTEST_FULL');
    }

    try {
      participant = await ContestParticipant.create({
        contest: contest._id,
        user: user._id,
        displayName: user.displayName,
        username: user.username,
        startedAt: new Date(),
        problemResults: contest.problems.map((cp) => ({
          problemId: cp.problem,
          status: 'unsolved',
          attempts: 0,
          wrongAttempts: 0,
          pointsAwarded: 0,
          negativeMarksApplied: 0,
        })),
      });
    } catch (err) {
      if (err.code === 11000) {
        participant = await ContestParticipant.findOne({ contest: contest._id, user: user._id });
      }
      if (!participant) throw err;
    }
  }

  return {
    contest: contest.toPublic(false),
    participant: participant.toPublic(),
  };
}

/**
 * Load contest arena for an enrolled participant (returns public problem bodies, never hidden tests).
 */
export async function getContestArenaForParticipant(contestId, userId) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } }).populate({
    path: 'problems.problem',
    select: '-hiddenTests -referenceSolution',
  });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');

  const participant = await ContestParticipant.findOne({ contest: contest._id, user: userId });
  if (!participant) {
    throw new AppError('Join the contest first to access problems', 403, 'NOT_PARTICIPANT');
  }

  if (contest.startDate && Date.now() < contest.startDate.getTime()) {
    return {
      contest: contest.toPublic(false),
      participant: participant.toPublic(),
      lockedUntilStart: true,
    };
  }

  return {
    contest: contest.toPublic(true),
    participant: participant.toPublic(),
    lockedUntilStart: false,
  };
}

export async function runContestSample(userId, contestId, { problemId, language, sourceCode, customInput = null }) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  assertContestWindowOpen(contest);

  const participant = await ContestParticipant.findOne({ contest: contest._id, user: userId });
  if (!participant) throw new AppError('Not enrolled in this contest', 403, 'NOT_PARTICIPANT');

  if (!contest.problems.some((cp) => cp.problem.equals(problemId))) {
    throw new AppError('Problem is not part of this contest', 400, 'INVALID_PROBLEM');
  }

  const problem = await Problem.findById(problemId);
  if (!problem) throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');

  return runProblemSamples({ sourceCode, language, problem, customInput });
}

/**
 * Submit solution in a standalone Host Contest.
 * Computes score, negative marking, and penalty purely on the backend.
 */
export async function submitContestCode(userId, contestId, { problemId, language, sourceCode }) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');
  assertContestWindowOpen(contest);

  const participant = await ContestParticipant.findOne({ contest: contest._id, user: userId });
  if (!participant) throw new AppError('Not enrolled in this contest', 403, 'NOT_PARTICIPANT');

  const cpEntry = contest.problems.find((cp) => cp.problem.equals(problemId));
  if (!cpEntry) throw new AppError('Problem is not part of this contest', 400, 'INVALID_PROBLEM');

  const problem = await Problem.findById(problemId).select('+hiddenTests');
  if (!problem) throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');

  let pr = participant.problemResults.find((r) => r.problemId.equals(problemId));
  if (!pr) {
    participant.problemResults.push({
      problemId: problem._id,
      status: 'unsolved',
      attempts: 0,
      wrongAttempts: 0,
      pointsAwarded: 0,
      negativeMarksApplied: 0,
    });
    pr = participant.problemResults[participant.problemResults.length - 1];
  }

  const submission = await Submission.create({
    mode: 'contest',
    contest: contest._id,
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

  pr.attempts += 1;

  const negPerWrong =
    (cpEntry.negativeMarks ?? 0) > 0
      ? cpEntry.negativeMarks
      : contest.scoringConfig?.wrongSubmissionPenalty || 0;
  const wrongSec = contest.scoringConfig?.wrongPenaltySeconds ?? 20;

  if (judgeResult.status === 'accepted') {
    if (pr.status !== 'accepted') {
      const startMs = (contest.startDate || participant.startedAt || contest.createdAt).getTime();
      const elapsedSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      const earned = Math.max(0, cpEntry.points - pr.negativeMarksApplied);
      pr.status = 'accepted';
      pr.acceptedAtSeconds = elapsedSec;
      pr.pointsAwarded = cpEntry.points;
      participant.problemsSolved += 1;
      participant.penaltySeconds += elapsedSec + pr.wrongAttempts * wrongSec;
      submission.pointsAwarded = earned;
      submission.scored = true;
    }
  } else {
    if (pr.status === 'unsolved') pr.status = 'attempted';
    // Apply wrong-submission penalty if not yet solved and not a compilation error
    if (pr.status !== 'accepted' && judgeResult.status !== 'compilation_error') {
      pr.wrongAttempts += 1;
      if (negPerWrong > 0) {
        pr.negativeMarksApplied += negPerWrong;
        participant.negativeMarksTotal += negPerWrong;
      }
    }
  }

  // Recompute total score from accepted problem points minus cumulative negative marks
  const totalEarned = participant.problemResults.reduce(
    (sum, r) => sum + (r.status === 'accepted' ? r.pointsAwarded || 0 : 0),
    0
  );
  const totalNegative = participant.problemResults.reduce(
    (sum, r) => sum + (r.negativeMarksApplied || 0),
    0
  );
  participant.score = Math.max(0, totalEarned - totalNegative);

  await Promise.all([submission.save(), participant.save()]);

  return {
    submission: submission.toPublic({ includeSource: true, includeDiagnostics: true }),
    participant: participant.toPublic(),
  };
}

export async function getMyContestSubmissions(contestId, userId) {
  const subs = await Submission.find({ contest: contestId, user: userId })
    .sort({ submittedAt: -1 })
    .limit(50);
  return subs.map((s) => s.toPublic({ includeSource: true, includeDiagnostics: true }));
}

export async function getPublicContestLeaderboard(contestId, userId) {
  const contest = await Contest.findOne({ _id: contestId, isDeleted: { $ne: true } });
  if (!contest) throw new AppError('Contest not found', 404, 'CONTEST_NOT_FOUND');

  if (contest.visibility !== 'public' && !contest.host.equals(userId)) {
    const [participant, roomParticipant] = await Promise.all([
      ContestParticipant.exists({ contest: contestId, user: userId }),
      contest.room
        ? Room.exists({ _id: contest.room, 'participants.user': userId })
        : Promise.resolve(false),
    ]);
    if (!participant && !roomParticipant) {
      throw new AppError('Join the contest first to view its leaderboard', 403, 'NOT_PARTICIPANT');
    }
  }

  const participants = await ContestParticipant.find({ contest: contestId }).lean();
  const formatted = participants.map((p) => ({
    userId: p.user.toString(),
    displayName: p.displayName,
    username: p.username,
    score: p.score,
    problemsSolved: p.problemsSolved,
    penaltySeconds: p.penaltySeconds,
    negativeMarksTotal: p.negativeMarksTotal || 0,
  }));
  return sortAndRankParticipants(formatted);
}
