/**
 * Client-side progression helpers matching backend scoring.js.
 * All stats and achievements are computed strictly from real user & match data.
 */

export function xpForLevel(level) {
  if (level <= 1) return 0;
  return 50 * (level - 1) * level;
}

export function getXpProgress(xp = 0, level = 1) {
  const currentLevel = Math.max(1, level);
  const floorXp = xpForLevel(currentLevel);
  const nextXp = xpForLevel(currentLevel + 1);
  const span = Math.max(100, nextXp - floorXp);
  const gainedInLevel = Math.max(0, xp - floorXp);
  const percent = Math.min(100, Math.round((gainedInLevel / span) * 100));

  return {
    level: currentLevel,
    xp,
    floorXp,
    nextXp,
    gainedInLevel,
    remaining: Math.max(0, nextXp - xp),
    percent,
  };
}

export const LEAGUES = [
  { name: 'Iron', min: 0, color: '#94a3b8', badgeClass: 'border-slate-500/40 bg-slate-500/10 text-slate-300' },
  { name: 'Bronze', min: 900, color: '#d97706', badgeClass: 'border-amber-600/40 bg-amber-600/10 text-amber-400' },
  { name: 'Silver', min: 1050, color: '#cbd5e1', badgeClass: 'border-slate-300/40 bg-slate-300/10 text-slate-200' },
  { name: 'Gold', min: 1250, color: '#fbbf24', badgeClass: 'border-accent/50 bg-accent/15 text-accent-soft' },
  { name: 'Platinum', min: 1500, color: '#22d3ee', badgeClass: 'border-cyan/50 bg-cyan/15 text-cyan' },
  { name: 'Diamond', min: 1800, color: '#38bdf8', badgeClass: 'border-sky-400/60 bg-sky-400/15 text-sky-300' },
  { name: 'Apex', min: 2100, color: '#ff3355', badgeClass: 'border-danger/60 bg-danger/15 text-danger-soft' },
];

export function getLeague(rating = 1000) {
  let current = LEAGUES[0];
  for (const tier of LEAGUES) {
    if (rating >= tier.min) current = tier;
  }
  const idx = LEAGUES.indexOf(current);
  const next = LEAGUES[idx + 1] || null;
  return {
    ...current,
    next,
    pointsToNext: next ? Math.max(0, next.min - rating) : 0,
  };
}

/**
 * Compute real match statistics from `/api/matches/history`.
 */
export function computeMatchStats(history = []) {
  const totalMatches = history.length;
  const wins = history.filter((m) => m.rank === 1).length;
  const totalSolved = history.reduce((sum, m) => sum + (m.problemsSolved || 0), 0);
  const totalScore = history.reduce((sum, m) => sum + (m.score || 0), 0);
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  return {
    totalMatches,
    wins,
    winRate,
    totalSolved,
    totalScore,
  };
}

/**
 * Achievements unlocked strictly from verified player progression and match history.
 */
export function computeAchievements(user, history = []) {
  if (!user) return [];
  const stats = computeMatchStats(history);

  return [
    {
      id: 'first-match',
      title: 'Arena Initiate',
      description: 'Complete your first competitive match.',
      unlocked: stats.totalMatches >= 1,
      progress: `${Math.min(stats.totalMatches, 1)}/1`,
      tier: 'common',
    },
    {
      id: 'first-win',
      title: 'First Blood',
      description: 'Claim 1st place in any CodeClash match.',
      unlocked: stats.wins >= 1,
      progress: `${Math.min(stats.wins, 1)}/1`,
      tier: 'rare',
    },
    {
      id: 'solver-5',
      title: 'Algorithm Striker',
      description: 'Solve 5 problems across competitive matches.',
      unlocked: stats.totalSolved >= 5,
      progress: `${Math.min(stats.totalSolved, 5)}/5`,
      tier: 'rare',
    },
    {
      id: 'streak-3',
      title: 'Hot Circuit',
      description: 'Maintain a 3-day competitive streak.',
      unlocked: (user.bestStreak || 0) >= 3,
      progress: `${Math.min(user.bestStreak || 0, 3)}/3`,
      tier: 'epic',
    },
    {
      id: 'platinum-tier',
      title: 'Cyber Elite',
      description: 'Reach 1500+ competitive rating (Platinum League).',
      unlocked: (user.rating || 1000) >= 1500,
      progress: `${Math.min(user.rating || 1000, 1500)}/1500`,
      tier: 'epic',
    },
    {
      id: 'veteran-10',
      title: 'Grid Veteran',
      description: 'Complete 10 ranked or private matches.',
      unlocked: stats.totalMatches >= 10,
      progress: `${Math.min(stats.totalMatches, 10)}/10`,
      tier: 'legendary',
    },
  ];
}
