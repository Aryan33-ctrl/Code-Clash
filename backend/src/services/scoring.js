/**
 * Centralized scoring configuration and helpers.
 * ICPC-style: points per problem + time penalty on accepts.
 */

export const SCORING = {
  // Base points by difficulty (also stored on contest problem)
  difficultyPoints: {
    beginner: 50,
    easy: 100,
    medium: 200,
    hard: 300,
    advanced: 450,
  },
  // Penalty seconds added per wrong submission before accept
  wrongSubmissionPenaltySeconds: 20,
  // XP awards
  xp: {
    matchComplete: 10,
    acceptedBeginner: 10,
    acceptedEasy: 20,
    acceptedMedium: 40,
    acceptedHard: 70,
    acceptedAdvanced: 100,
    winBonus: 25,
  },
  // Rating (simple Elo-like for 1v1; multiplayer uses average opponent)
  rating: {
    kFactor: 32,
    defaultRating: 1000,
  },
};

/**
 * Compute rank order: higher score first, then lower penalty, then earlier accept sum.
 * Mutates participants with rank.
 */
export function rankParticipants(participants) {
  const sorted = [...participants].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.penaltySeconds !== b.penaltySeconds) return a.penaltySeconds - b.penaltySeconds;
    return a.displayName.localeCompare(b.displayName);
  });
  sorted.forEach((p, i) => {
    p.rank = i + 1;
  });
  return sorted;
}

/**
 * Simple multiplayer rating deltas.
 * Winner(s) gain rating; others lose proportionally.
 */
export function computeRatingDeltas(participants) {
  const n = participants.length;
  if (n < 2) return participants.map(() => 0);

  const avgRating =
    participants.reduce((s, p) => s + (p.currentRating || SCORING.rating.defaultRating), 0) / n;

  return participants.map((p) => {
    const rating = p.currentRating || SCORING.rating.defaultRating;
    const expected = 1 / (1 + 10 ** ((avgRating - rating) / 400));
    // Performance: 1 for rank 1, down to 0 for last
    const performance = n === 1 ? 1 : (n - p.rank) / (n - 1);
    const delta = Math.round(SCORING.rating.kFactor * (performance - expected));
    return delta;
  });
}

/**
 * XP for a finished participant.
 */
export function computeXp({ problemsSolved: _problemsSolved, difficultyCounts = {}, isWinner }) {
  let xp = SCORING.xp.matchComplete;
  xp += (difficultyCounts.beginner || 0) * SCORING.xp.acceptedBeginner;
  xp += (difficultyCounts.easy || 0) * SCORING.xp.acceptedEasy;
  xp += (difficultyCounts.medium || 0) * SCORING.xp.acceptedMedium;
  xp += (difficultyCounts.hard || 0) * SCORING.xp.acceptedHard;
  xp += (difficultyCounts.advanced || 0) * SCORING.xp.acceptedAdvanced;
  if (isWinner) xp += SCORING.xp.winBonus;
  return xp;
}

/**
 * Level from total XP (simple curve).
 */
export function levelFromXp(xp) {
  // Level N requires ~100 * N total XP cumulative
  // level = floor(( -1 + sqrt(1 + 8*xp/100) ) / 2) + 1
  const level = Math.floor((-1 + Math.sqrt(1 + (8 * xp) / 100)) / 2) + 1;
  return Math.max(1, level);
}
