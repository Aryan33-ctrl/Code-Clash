import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ContributionHeatmap, { buildHeatmapData } from './ContributionHeatmap';

describe('ContributionHeatmap', () => {
  const fixedEnd = new Date(2026, 11, 26); // Dec 26, 2026

  it('builds a 365-day matrix split into two strips with accurate stats', () => {
    const history = [
      { matchId: '1', finishedAt: new Date(2026, 11, 26, 14, 0).toISOString(), problemsSolved: 2, rank: 1 },
      { matchId: '2', finishedAt: new Date(2026, 11, 26, 18, 0).toISOString(), problemsSolved: 1, rank: 2 },
      { matchId: '3', finishedAt: new Date(2026, 11, 25, 12, 0).toISOString(), problemsSolved: 3, rank: 1 },
      { matchId: '4', finishedAt: new Date(2025, 11, 20, 12, 0).toISOString(), problemsSolved: 1, rank: 1 }, // outside 365d
    ];

    const data = buildHeatmapData(history, fixedEnd);
    const allDays = data.strips.flat().flat().filter(Boolean);

    expect(data.strips).toHaveLength(2);
    expect(allDays).toHaveLength(365);
    expect(data.totalMatches).toBe(3);
    expect(data.activeDays).toBe(2);
    expect(data.maxWindowStreak).toBe(2);

    const dec26 = allDays.find((d) => d.key === '2026-12-26');
    expect(dec26?.count).toBe(2);
    expect(dec26?.level).toBe(2);
    expect(dec26?.solved).toBe(3);
  });

  it('renders HUD header, compact stats, 365 day buttons, and legend', () => {
    const history = [
      { matchId: '1', finishedAt: new Date(2026, 11, 26, 10, 0).toISOString(), problemsSolved: 1, rank: 1 },
    ];

    const markup = renderToStaticMarkup(
      createElement(ContributionHeatmap, {
        history,
        bestStreak: 4,
        endDate: fixedEnd,
      })
    );

    expect(markup).toContain('Activity Matrix');
    expect(markup).toContain('365 Days');
    expect(markup).toContain('Active Days');
    expect(markup).toContain('Best Streak');
    expect(markup).toContain('4d');
    expect(markup).toContain('Dec 26, 2026: 1 match');
    expect(markup).toContain('Less');
    expect(markup).toContain('More');

    const buttonMatches = markup.match(/<button /g) || [];
    expect(buttonMatches).toHaveLength(365);
  });

  it('renders skeleton state when loading and alert when error is set', () => {
    const loadingMarkup = renderToStaticMarkup(
      createElement(ContributionHeatmap, { loading: true, endDate: fixedEnd })
    );
    expect(loadingMarkup).toContain('skeleton');

    const errorMarkup = renderToStaticMarkup(
      createElement(ContributionHeatmap, { error: 'Could not load matches.', endDate: fixedEnd })
    );
    expect(errorMarkup).toContain('role="alert"');
    expect(errorMarkup).toContain('Could not load matches.');
  });
});
