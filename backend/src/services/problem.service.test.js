import { afterEach, describe, expect, it, vi } from 'vitest';
import Problem from '../models/Problem.js';
import { CURATED_PROBLEMS } from '../data/curatedProblems.js';
import { auditAndRepairProblems, selectCuratedProblems } from './problem.service.js';
import { categoryForTopic, normalizeTopic } from '../data/topicsCatalog.js';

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
        select: vi.fn().mockResolvedValue(findCalls === 1 ? [] : [restoredProblem]),
      };
    });
    vi.spyOn(Problem, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    vi.spyOn(Problem, 'create').mockResolvedValue({});
    vi.spyOn(Problem, 'countDocuments').mockResolvedValue(CURATED_PROBLEMS.length);

    const selected = await selectCuratedProblems({ count: 1 });

    expect(selected).toEqual([restoredProblem]);
    expect(findCalls).toBe(2);
    expect(Problem.create).toHaveBeenCalledTimes(CURATED_PROBLEMS.length);
  });

  it('matches graph and linked-list requests using normalized topic names', async () => {
    const graphProblem = {
      ...CURATED_PROBLEMS.find((problem) => problem.category === 'graphs'),
      _id: { toString: () => 'graph-problem-id' },
    };
    const find = vi.spyOn(Problem, 'find').mockReturnValue({
      select: vi.fn().mockResolvedValue([graphProblem]),
    });

    const selected = await selectCuratedProblems({
      topics: ['Graph Algorithms', 'linkedlist'],
      count: 1,
    });

    expect(normalizeTopic('graph problems')).toBe('graphs');
    expect(categoryForTopic('graphs')).toBe('graphs');
    expect(normalizeTopic('linkedlist')).toBe('linked-lists');
    expect(categoryForTopic('linkedlist')).toBe('linked-lists');
    expect(normalizeTopic('Strings')).toBe('string-section');
    expect(categoryForTopic('Strings')).toBe('arrays-and-strings');
    expect(categoryForTopic('arrays')).toBe('arrays-and-strings');
    expect(find).toHaveBeenCalledOnce();
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: [
          { topics: { $in: ['graphs', 'linked-lists'] } },
          { category: { $in: ['graphs', 'linked-lists'] } },
          { subtopics: { $in: ['graphs', 'linked-lists'] } },
        ],
      })
    );
    expect(selected).toEqual([graphProblem]);
  });

  it('restores the curated bank when a partial match cannot fill the requested count', async () => {
    const makeProblem = (index) => ({
      ...CURATED_PROBLEMS[index],
      _id: { toString: () => `problem-${index}` },
    });
    const firstSelection = [makeProblem(0)];
    const restoredSelection = [0, 1, 2, 3, 4].map(makeProblem);
    let findCalls = 0;

    vi.spyOn(Problem, 'find').mockImplementation(() => ({
      select: vi.fn().mockResolvedValue(
        findCalls++ === 0 ? firstSelection : restoredSelection
      ),
    }));
    vi.spyOn(Problem, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    vi.spyOn(Problem, 'create').mockResolvedValue({});
    vi.spyOn(Problem, 'countDocuments').mockResolvedValue(CURATED_PROBLEMS.length);

    const selected = await selectCuratedProblems({ topics: ['graphs'], count: 5 });

    expect(selected).toHaveLength(5);
    expect(findCalls).toBe(2);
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

describe('auditAndRepairProblems', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deactivates curated records removed from the current bank', async () => {
    const obsoleteCuratedProblem = {
      slug: 'obsolete-curated-problem',
      source: 'curated',
      isActive: true,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(Problem, 'find').mockReturnValue({
      select: vi.fn().mockResolvedValue([obsoleteCuratedProblem]),
    });

    await auditAndRepairProblems();

    expect(obsoleteCuratedProblem.isActive).toBe(false);
    expect(obsoleteCuratedProblem.save).toHaveBeenCalledOnce();
  });
});
