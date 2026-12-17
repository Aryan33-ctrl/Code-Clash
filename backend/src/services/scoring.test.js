import { describe, it, expect } from 'vitest';
import { rankParticipants, computeXp, levelFromXp, SCORING } from './scoring.js';

describe('scoring', () => {
  it('ranks by score then penalty', () => {
    const people = [
      { displayName: 'A', score: 100, penaltySeconds: 50 },
      { displayName: 'B', score: 200, penaltySeconds: 10 },
      { displayName: 'C', score: 100, penaltySeconds: 20 },
    ];
    const ranked = rankParticipants(people);
    expect(ranked[0].displayName).toBe('B');
    expect(ranked[1].displayName).toBe('C');
    expect(ranked[2].displayName).toBe('A');
    expect(ranked[0].rank).toBe(1);
  });

  it('awards XP for solves and win', () => {
    const xp = computeXp({
      problemsSolved: 1,
      difficultyCounts: { easy: 1 },
      isWinner: true,
    });
    expect(xp).toBe(
      SCORING.xp.matchComplete + SCORING.xp.acceptedEasy + SCORING.xp.winBonus
    );
  });

  it('computes level from XP', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(100)).toBeGreaterThanOrEqual(1);
  });
});
