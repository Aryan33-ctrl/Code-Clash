import { describe, it, expect } from 'vitest';
import { getXpProgress, getLeague, computeMatchStats, computeAchievements } from './progression';

describe('progression', () => {
  it('computes XP progress consistently with backend level curve', () => {
    expect(getXpProgress(0, 1).percent).toBe(0);
    expect(getXpProgress(50, 1).percent).toBe(50);
    expect(getXpProgress(100, 2).floorXp).toBe(100);
    expect(getXpProgress(100, 2).nextXp).toBe(300);
  });

  it('maps competitive rating to leagues', () => {
    expect(getLeague(850).name).toBe('Iron');
    expect(getLeague(1000).name).toBe('Bronze');
    expect(getLeague(1500).name).toBe('Platinum');
    expect(getLeague(2200).name).toBe('Apex');
  });

  it('computes real match stats and unlocked achievements', () => {
    const history = [
      { matchId: '1', rank: 1, problemsSolved: 2, score: 300 },
      { matchId: '2', rank: 2, problemsSolved: 1, score: 100 },
    ];
    const stats = computeMatchStats(history);
    expect(stats.totalMatches).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.winRate).toBe(50);
    expect(stats.totalSolved).toBe(3);

    const achs = computeAchievements({ rating: 1200, bestStreak: 3 }, history);
    expect(achs.find((a) => a.id === 'first-match')?.unlocked).toBe(true);
    expect(achs.find((a) => a.id === 'first-win')?.unlocked).toBe(true);
    expect(achs.find((a) => a.id === 'streak-3')?.unlocked).toBe(true);
    expect(achs.find((a) => a.id === 'platinum-tier')?.unlocked).toBe(false);
  });
});
