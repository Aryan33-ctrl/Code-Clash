import { afterEach, describe, expect, it, vi } from 'vitest';
import Problem from '../models/Problem.js';
import { CURATED_PROBLEMS } from '../data/curatedProblems.js';
import { selectCuratedProblems } from './problem.service.js';

describe('selectCuratedProblems', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('restores the curated bank when the database has no valid problems', async () => {
    const restoredProblem = {
      ...CURATED_PROBLEMS[0],
      _id: { toString: () => 'curated-problem-id' },
    };
    let findCalls = 0;

    vi.spyOn(Problem, 'find').mockImplementation(() => {
      findCalls += 1;
      return {
        select: vi.fn().mockResolvedValue(findCalls < 3 ? [] : [restoredProblem]),
      };
    });
    vi.spyOn(Problem, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    vi.spyOn(Problem, 'create').mockResolvedValue({});
    vi.spyOn(Problem, 'countDocuments').mockResolvedValue(CURATED_PROBLEMS.length);

    const selected = await selectCuratedProblems({ count: 1 });

    expect(selected).toEqual([restoredProblem]);
    expect(findCalls).toBe(3);
    expect(Problem.create).toHaveBeenCalledTimes(CURATED_PROBLEMS.length);
  });

  it('excludes already selected problems when filling missing contest slots', async () => {
    const problems = [0, 1].map((index) => ({
      ...CURATED_PROBLEMS[index],
      _id: { toString: () => `problem-${index}` },
    }));
    const select = vi.fn().mockResolvedValue(problems);
    const find = vi.spyOn(Problem, 'find').mockReturnValue({ select });

    const selected = await selectCuratedProblems({
      topics: ['graphs'],
      difficulty: 'mixed',
      count: 2,
      excludeProblemIds: ['already-selected'],
    });

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ _id: { $nin: ['already-selected'] } })
    );
    expect(selected).toHaveLength(2);
    expect(selected.map((problem) => problem._id.toString())).not.toContain('already-selected');
  });
});
