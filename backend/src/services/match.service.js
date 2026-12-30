import Match from '../models/Match.js';
import Room from '../models/Room.js';
import Contest from '../models/Contest.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import Problem from '../models/Problem.js';
import AppError from '../utils/AppError.js';
import { assertHost, canStartMatch } from './room.service.js';
import { getContestPublic } from './contest.service.js';
import { judgeSubmission, runProblemSamples } from './judge.service.js';
import {
  rankParticipants,
  computeRatingDeltas,
  computeXp,
  levelFromXp,
  SCORING,
} from './scoring.js';
import logger from '../utils/logger.js';

const COUNTDOWN_SECONDS = 5;

/**
 * Host starts the match: requires ready contest + ready players.
 */
export async function startMatch(userId, roomId) {
  const room = await assertHost(roomId, userId);
  const gate = canStartMatch(room);
  if (!gate.ok) throw new AppError(gate.reason, 400, 'CANNOT_START');

  if (!room.contest) {
    throw new AppError('Generate and approve a contest first', 400, 'NO_CONTEST');
  }

  // Atomically claim room ('lobby' -> 'starting') and contest ('ready' -> 'active')
  const claimedRoom = await Room.findOneAndUpdate(
    { _id: room._id, host: userId, status: 'lobby' },
    { $set: { status: 'starting' } },
    { new: true }
  );
  if (!claimedRoom) {
    throw new AppError('Match is already starting or room is not in lobby', 400, 'CANNOT_START');
  }

  const contest = await Contest.findOneAndUpdate(
    { _id: claimedRoom.contest, hostApproved: true, status: 'ready' },
    { $set: { status: 'active' } },
    { new: true }
  );
  if (!contest) {
    await Room.findByIdAndUpdate(claimedRoom._id, { status: 'lobby' });
    throw new AppError('Contest must be approved before start', 400, 'CONTEST_NOT_READY');
  }

  const startsAt = new Date(Date.now() + COUNTDOWN_SECONDS * 1000);
  const endsAt = new Date(startsAt.getTime() + contest.durationMinutes * 60 * 1000);

  const problemIds = contest.problems
    .sort((a, b) => a.order - b.order)
    .map((p) => p.problem);

  const pointsMap = new Map(
    contest.problems.map((p) => [p.problem.toString(), p.points])
  );

  const participants = claimedRoom.participants.map((p) => ({
    user: p.user,
    displayName: p.displayName,
    username: p.username,
    score: 0,
    problemsSolved: 0,
    penaltySeconds: 0,
    rank: null,
    problemResults: problemIds.map((pid) => ({
      problemId: pid,
      status: 'unsolved',
      attempts: 0,
      acceptedAtSeconds: null,
      points: pointsMap.get(pid.toString()) || 100,
    })),
    ratingDelta: 0,
    xpEarned: 0,
  }));

  let match;
  try {
    match = await Match.create({
      room: claimedRoom._id,
      contest: contest._id,
      mode: claimedRoom.mode,
      status: 'countdown',
      startsAt,
      endsAt,
      durationMinutes: contest.durationMinutes,
      participants,
      problemIds,
    });
    claimedRoom.match = match._id;
    await claimedRoom.save();
  } catch (err) {
    await Promise.all([
      Room.findByIdAndUpdate(claimedRoom._id, { status: 'lobby' }),
      Contest.findByIdAndUpdate(contest._id, { status: 'ready' }),
    ]);
    throw err;
  }

  // Schedule transition to running
  scheduleMatchTimers(match._id);

  // Notify all room participants immediately of countdown & match creation
  const { getIo } = await import('../socket/index.js').catch(() => ({ getIo: () => null }));
  const io = getIo?.();
  if (io) {
    io.to(`room:${claimedRoom._id}`).emit('lobby:update', claimedRoom.toLobbyState());
    io.to(`room:${claimedRoom._id}`).emit('match:state', match.toPublic());
  }

  return match.toPublic();
}

const scheduled = new Map();

export function scheduleMatchTimers(matchId) {
  // Clear existing
  const prev = scheduled.get(String(matchId));
  if (prev) {
    prev.forEach(clearTimeout);
  }
  const timers = [];

  Match.findById(matchId).then((match) => {
    if (!match) return;
    const toStart = Math.max(0, match.startsAt.getTime() - Date.now());
    const toEnd = Math.max(0, match.endsAt.getTime() - Date.now());

    timers.push(
      setTimeout(async () => {
        try {
          await transitionToRunning(matchId);
        } catch (err) {
          logger.error({ err }, 'transitionToRunning failed');
        }
      }, toStart)
    );

    timers.push(
      setTimeout(async () => {
        try {
          await finishMatch(matchId);
        } catch (err) {
          logger.error({ err }, 'finishMatch failed');
        }
      }, toEnd)
    );

    scheduled.set(String(matchId), timers);
  });
}

export async function transitionToRunning(matchId) {
  const match = await Match.findById(matchId);
  if (!match || match.status !== 'countdown') return null;

  match.status = 'running';
  await match.save();

  await Room.findByIdAndUpdate(match.room, { status: 'in_match' });

  // Notify via socket if available
  const { getIo } = await import('../socket/index.js').catch(() => ({ getIo: () => null }));
  const io = getIo?.();
  if (io) {
    io.to(`room:${match.room}`).emit('match:state', match.toPublic());
  }
  return match.toPublic();
}

/**
 * Run code against public sample tests or custom input (no penalty, no hidden tests).
 */
export async function runSampleTests(userId, matchId, { problemId, language, sourceCode, customInput = null }) {
  const match = await Match.findById(matchId);
  if (!match) throw new AppError('Match not found', 404, 'MATCH_NOT_FOUND');
  if (!['running', 'finished'].includes(match.status)) {
    throw new AppError('Match has not started yet', 400, 'MATCH_NOT_RUNNING');
  }

  const participant = match.participants.find((p) => p.user.equals(userId));
  if (!participant) throw new AppError('Not a participant', 403, 'NOT_PARTICIPANT');

  if (!match.problemIds.some((id) => id.equals(problemId))) {
    throw new AppError('Problem not in this match', 400, 'INVALID_PROBLEM');
  }

  const problem = await Problem.findById(problemId);
  if (!problem) throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');

  return runProblemSamples({ sourceCode, language, problem, customInput });
}

/**
 * Submit code for a problem in an active match.
 */
export async function submitCode(userId, matchId, { problemId, language, sourceCode }) {
  const match = await Match.findById(matchId);
  if (!match) throw new AppError('Match not found', 404, 'MATCH_NOT_FOUND');
  if (match.status !== 'running') {
    throw new AppError('Match is not accepting submissions', 400, 'MATCH_NOT_RUNNING');
  }
  if (new Date() > match.endsAt) {
    throw new AppError('Match time is over', 400, 'MATCH_ENDED');
  }

  const participant = match.participants.find((p) => p.user.equals(userId));
  if (!participant) throw new AppError('Not a participant', 403, 'NOT_PARTICIPANT');
  if (participant.completedAt) {
    throw new AppError('Contest attempt is already completed', 400, 'ATTEMPT_COMPLETED');
  }

  if (!match.problemIds.some((id) => id.equals(problemId))) {
    throw new AppError('Problem not in this match', 400, 'INVALID_PROBLEM');
  }

  const allowed = ['python', 'javascript', 'cpp', 'java'];
  if (!allowed.includes(language)) {
    throw new AppError('Unsupported language', 400, 'UNSUPPORTED_LANGUAGE');
  }

  if (!sourceCode || sourceCode.length > 100_000) {
    throw new AppError('Invalid source code', 400, 'INVALID_SOURCE');
  }

  // Already accepted? Still allow but no extra points
  const pr = participant.problemResults.find((r) => r.problemId.equals(problemId));
  if (!pr) throw new AppError('Problem result missing', 500, 'INTERNAL_ERROR');

  const problem = await Problem.findById(problemId).select('+hiddenTests');
  if (!problem) throw new AppError('Problem not found', 404, 'PROBLEM_NOT_FOUND');

  const submission = await Submission.create({
    match: match._id,
    problem: problemId,
    user: userId,
    language,
    sourceCode,
    status: 'running',
    submittedAt: new Date(),
  });

  let judgeResult;
  try {
    judgeResult = await judgeSubmission({ sourceCode, language, problem });
  } catch (err) {
    logger.error({ err }, 'Judge failed');
    submission.status = 'internal_error';
    submission.judgedAt = new Date();
    await submission.save();
    throw new AppError('Judging failed', 503, 'JUDGE_FAILED');
  }

  submission.status = judgeResult.status;
  submission.passedCount = judgeResult.passedCount;
  submission.totalCount = judgeResult.totalCount;
  submission.testResults = judgeResult.testResults;
  submission.judgedAt = new Date();

  // Atomically increment attempts for this participant+problem without touching other players
  let latestMatch = await Match.findOneAndUpdate(
    {
      _id: match._id,
      status: 'running',
      participants: {
        $elemMatch: {
          user: userId,
          completedAt: null,
          'problemResults.problemId': problem._id,
        },
      },
    },
    { $inc: { 'participants.$[p].problemResults.$[pr].attempts': 1 } },
    {
      new: true,
      arrayFilters: [
        { 'p.user': userId, 'p.completedAt': null },
        { 'pr.problemId': problem._id },
      ],
    }
  );

  if (!latestMatch) {
    await submission.save();
    throw new AppError('Match is no longer accepting submissions', 400, 'MATCH_NOT_RUNNING');
  }

  const updatedParticipant = latestMatch.participants.find((p) => p.user.equals(userId));
  const updatedPr = updatedParticipant?.problemResults.find((r) => r.problemId.equals(problemId));

  // Scoring: only first accept awards points (atomic guard prevents double scoring)
  if (judgeResult.status === 'accepted' && updatedPr && updatedPr.status !== 'accepted') {
    const secondsFromStart = Math.max(
      0,
      Math.floor((Date.now() - latestMatch.startsAt.getTime()) / 1000)
    );
    const penalty = Math.max(0, updatedPr.attempts - 1) * SCORING.wrongSubmissionPenaltySeconds;
    const scoredMatch = await Match.findOneAndUpdate(
      {
        _id: match._id,
        status: 'running',
        participants: {
          $elemMatch: {
            user: userId,
            completedAt: null,
            problemResults: {
              $elemMatch: { problemId: problem._id, status: { $ne: 'accepted' } },
            },
          },
        },
      },
      {
        $set: {
          'participants.$[p].problemResults.$[pr].status': 'accepted',
          'participants.$[p].problemResults.$[pr].acceptedAtSeconds': secondsFromStart,
        },
        $inc: {
          'participants.$[p].score': updatedPr.points,
          'participants.$[p].problemsSolved': 1,
          'participants.$[p].penaltySeconds': secondsFromStart + penalty,
        },
      },
      {
        new: true,
        arrayFilters: [
          { 'p.user': userId, 'p.completedAt': null },
          { 'pr.problemId': problem._id, 'pr.status': { $ne: 'accepted' } },
        ],
      }
    );
    if (scoredMatch) {
      latestMatch = scoredMatch;
      submission.pointsAwarded = updatedPr.points;
      submission.scored = true;
    }
  } else if (judgeResult.status !== 'accepted' && updatedPr?.status === 'unsolved') {
    const attemptedMatch = await Match.findOneAndUpdate(
      {
        _id: match._id,
        status: 'running',
        participants: {
          $elemMatch: {
            user: userId,
            completedAt: null,
            problemResults: {
              $elemMatch: { problemId: problem._id, status: 'unsolved' },
            },
          },
        },
      },
      { $set: { 'participants.$[p].problemResults.$[pr].status': 'attempted' } },
      {
        new: true,
        arrayFilters: [
          { 'p.user': userId, 'p.completedAt': null },
          { 'pr.problemId': problem._id, 'pr.status': 'unsolved' },
        ],
      }
    );
    if (attemptedMatch) latestMatch = attemptedMatch;
  }

  await submission.save();

  // Broadcast leaderboard
  const { getIo } = await import('../socket/index.js').catch(() => ({ getIo: () => null }));
  const io = getIo?.();
  if (io) {
    io.to(`room:${latestMatch.room}`).emit('match:state', latestMatch.toPublic());
    io.to(`room:${latestMatch.room}`).emit('submission:result', {
      userId: userId.toString(),
      submission: submission.toPublic({ includeSource: false }),
    });
  }

  return submission.toPublic({ includeSource: true, includeDiagnostics: true });
}

/**
 * Complete one participant's attempt without ending the match for others.
 */
export async function completeParticipant(userId, matchId) {
  let match = await Match.findById(matchId);
  if (!match) throw new AppError('Match not found', 404, 'MATCH_NOT_FOUND');
  if (match.status !== 'running') {
    throw new AppError('Match is not accepting completion requests', 400, 'MATCH_NOT_RUNNING');
  }
  if (new Date() > match.endsAt) {
    throw new AppError('Match time is over', 400, 'MATCH_ENDED');
  }

  const participantIndex = match.participants.findIndex((p) => p.user.equals(userId));
  const participant = match.participants[participantIndex];
  if (!participant) throw new AppError('Not a participant', 403, 'NOT_PARTICIPANT');
  if (!match.problemIds.every((problemId) =>
    participant.problemResults.some(
      (result) => result.problemId.equals(problemId) && result.status === 'accepted'
    )
  )) {
    throw new AppError('Submit an accepted solution for every problem before finishing', 400, 'PROBLEMS_REMAIN');
  }

  if (!participant.completedAt) {
    const completedPath = `participants.${participantIndex}.completedAt`;
    match = await Match.findOneAndUpdate(
      { _id: match._id, status: 'running', [completedPath]: null },
      { $set: { [completedPath]: new Date() } },
      { new: true }
    );
    if (!match) {
      match = await Match.findById(matchId);
      if (!match?.participants[participantIndex]?.completedAt) {
        throw new AppError('Match is no longer accepting completion requests', 400, 'MATCH_NOT_RUNNING');
      }
    }
  } else {
    match = await Match.findById(matchId);
  }

  if (!match) throw new AppError('Match not found', 404, 'MATCH_NOT_FOUND');
  const allParticipantsCompleted = match.participants.every((p) => p.completedAt);
  if (allParticipantsCompleted) {
    return finishMatch(matchId);
  }

  const { getIo } = await import('../socket/index.js').catch(() => ({ getIo: () => null }));
  const io = getIo?.();
  if (io) {
    io.to(`room:${match.room}`).emit('match:state', match.toPublic());
  }

  return match.toPublic();
}

/**
 * Finalize match: ranks, XP, rating.
 */
export async function finishMatch(matchId) {
  const prevTimers = scheduled.get(String(matchId));
  if (prevTimers) {
    prevTimers.forEach(clearTimeout);
    scheduled.delete(String(matchId));
  }

  // Atomically claim transition so concurrent timer + completeParticipant cannot double-award XP/Elo
  const match = await Match.findOneAndUpdate(
    { _id: matchId, status: { $in: ['countdown', 'running'] } },
    { $set: { status: 'finished', finishedAt: new Date() } },
    { new: true }
  );
  if (!match) {
    const existing = await Match.findById(matchId);
    return existing?.toPublic?.() || null;
  }

  rankParticipants(match.participants);

  // Batch-load current ratings and problem difficulties (avoids N+1 queries)
  const userIds = match.participants.map((p) => p.user);
  const [users, problemDocs] = await Promise.all([
    User.find({ _id: { $in: userIds } }),
    Problem.find({ _id: { $in: match.problemIds } }).select('difficulty').lean(),
  ]);
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));
  const difficultyById = new Map(problemDocs.map((d) => [d._id.toString(), d.difficulty]));

  match.participants.forEach((p) => {
    const u = userMap.get(p.user.toString());
    p.currentRating = u?.rating ?? 1000;
  });

  const deltas = computeRatingDeltas(match.participants);
  const winnerRank = 1;

  for (let i = 0; i < match.participants.length; i += 1) {
    const p = match.participants[i];
    const user = userMap.get(p.user.toString());
    if (!user) continue;

    p.ratingDelta = deltas[i];
    const isWinner = p.rank === winnerRank;

    const difficultyCounts = { beginner: 0, easy: 0, medium: 0, hard: 0, advanced: 0 };
    for (const pr of p.problemResults) {
      if (pr.status === 'accepted') {
        const diff = difficultyById.get(pr.problemId.toString());
        if (diff) difficultyCounts[diff] = (difficultyCounts[diff] || 0) + 1;
      }
    }

    p.xpEarned = computeXp({
      problemsSolved: p.problemsSolved,
      difficultyCounts,
      isWinner,
    });

    user.xp += p.xpEarned;
    user.level = levelFromXp(user.xp);
    user.rating = Math.max(0, user.rating + p.ratingDelta);

    // Streaks
    const today = new Date().toISOString().slice(0, 10);
    const last = user.lastActivityDate
      ? user.lastActivityDate.toISOString().slice(0, 10)
      : null;
    if (last !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      if (last === yesterday) {
        user.currentStreak += 1;
      } else {
        user.currentStreak = 1;
      }
      user.bestStreak = Math.max(user.bestStreak, user.currentStreak);
      user.lastActivityDate = new Date();
    }

    await user.save();
  }

  await match.save();

  await Room.findByIdAndUpdate(match.room, {
    $set: { status: 'finished' },
    $unset: { activeHost: 1 },
  });
  await Contest.findByIdAndUpdate(match.contest, { status: 'completed' });

  const { getIo } = await import('../socket/index.js').catch(() => ({ getIo: () => null }));
  const io = getIo?.();
  if (io) {
    io.to(`room:${match.room}`).emit('match:finished', match.toPublic());
  }

  return match.toPublic();
}

export async function getMatchPublic(matchId, userId) {
  const match = await Match.findById(matchId);
  if (!match) throw new AppError('Match not found', 404, 'MATCH_NOT_FOUND');
  if (!match.participants.some((participant) => participant.user.equals(userId))) {
    throw new AppError('Not a participant', 403, 'NOT_PARTICIPANT');
  }
  return match.toPublic();
}

export async function getMatchProblems(matchId, userId) {
  const match = await Match.findById(matchId);
  if (!match) throw new AppError('Match not found', 404, 'MATCH_NOT_FOUND');
  if (!match.participants.some((p) => p.user.equals(userId))) {
    throw new AppError('Not a participant', 403, 'NOT_PARTICIPANT');
  }
  // Problems available during countdown and running
  if (!['countdown', 'running', 'finished'].includes(match.status)) {
    throw new AppError('Problems not available yet', 400, 'NOT_AVAILABLE');
  }
  return getContestPublic(match.contest, { withProblems: true });
}

export async function getUserMatchHistory(userId, { limit = 20 } = {}) {
  const matches = await Match.find({
    'participants.user': userId,
    status: 'finished',
  })
    .sort({ finishedAt: -1 })
    .limit(limit);

  return matches.map((m) => {
    const pub = m.toPublic();
    const me = pub.participants.find((p) => p.userId === userId.toString());
    return {
      matchId: pub.id,
      mode: pub.mode,
      finishedAt: m.finishedAt,
      rank: me?.rank,
      score: me?.score,
      problemsSolved: me?.problemsSolved,
      ratingDelta: me?.ratingDelta,
      xpEarned: me?.xpEarned,
      participantCount: pub.participants.length,
    };
  });
}

export async function getMySubmissions(userId, matchId) {
  const subs = await Submission.find({ match: matchId, user: userId }).sort({
    submittedAt: -1,
  });
  return subs.map((s) => s.toPublic({ includeSource: true, includeDiagnostics: true }));
}
