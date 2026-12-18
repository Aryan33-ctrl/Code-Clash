import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CURATED_PROBLEMS } from '../data/curatedProblems.js';

const mocks = vi.hoisted(() => ({
  contestFindOne: vi.fn(),
  contestCreate: vi.fn(),
  contestFindById: vi.fn(),
  problemFindById: vi.fn(),
  selectCuratedProblems: vi.fn(),
  generateQuestionBatch: vi.fn(),
  assertHost: vi.fn(),
  loggerWarn: vi.fn(),
}));

vi.mock('../models/Contest.js', () => ({
  default: {
    findOne: mocks.contestFindOne,
    create: mocks.contestCreate,
    findById: mocks.contestFindById,
  },
}));

vi.mock('../models/Problem.js', () => ({
  default: {
    findById: mocks.problemFindById,
  },
}));

vi.mock('./problem.service.js', () => ({
  selectCuratedProblems: mocks.selectCuratedProblems,
}));

vi.mock('./aiQuestionGenerator.service.js', () => ({
  generateQuestionBatch: mocks.generateQuestionBatch,
}));

vi.mock('./room.service.js', () => ({
  assertHost: mocks.assertHost,
}));

vi.mock('../utils/logger.js', () => ({
  default: { warn: mocks.loggerWarn },
}));

import { generateContestForRoom } from './contest.service.js';

describe('generateContestForRoom', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses a curated fallback when a generated problem has invalid test cases', async () => {
    const invalidGeneratedProblem = {
      sampleTests: [],
      hiddenTests: [],
      save: vi.fn(),
    };
    const curatedProblem = {
      ...CURATED_PROBLEMS.find((problem) => problem.category === 'graphs'),
      _id: { toString: () => 'curated-problem-id' },
    };
    const room = {
      _id: 'room-id',
      name: 'Test Room',
      status: 'lobby',
      contestConfig: {
        topics: ['arrays', 'graphs'],
        difficulty: 'mixed',
        problemCount: 1,
        durationMinutes: 30,
        selectedProblemIds: [],
      },
      save: vi.fn().mockResolvedValue(undefined),
    };
    const contest = {
      _id: 'contest-id',
      toPublic: vi.fn(() => ({ id: 'contest-id' })),
    };

    mocks.assertHost.mockResolvedValue(room);
    mocks.generateQuestionBatch.mockResolvedValue([
      { status: 'pending_review', problem: { id: 'generated-problem-id' } },
    ]);
    mocks.problemFindById.mockReturnValue({
      select: vi.fn().mockResolvedValue(invalidGeneratedProblem),
    });
    mocks.selectCuratedProblems.mockResolvedValue([curatedProblem]);
    mocks.contestFindOne.mockResolvedValue(null);
    mocks.contestCreate.mockResolvedValue(contest);
    mocks.contestFindById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(contest),
    });

    await generateContestForRoom('host-id', 'room-id', { useAi: true });

    expect(invalidGeneratedProblem.save).not.toHaveBeenCalled();
    expect(mocks.selectCuratedProblems).toHaveBeenCalledWith({
      topics: ['graphs'],
      difficulty: 'easy',
      count: 1,
    });
    expect(mocks.generateQuestionBatch).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'graphs', subtopic: null })
    );
    expect(mocks.contestCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        generationSource: 'curated',
        problems: [expect.objectContaining({ problem: curatedProblem._id })],
      })
    );
  });

  it('fills duplicate AI fallbacks so the requested number of unique problems is met', async () => {
    const makeId = (value) => ({
      toString: () => value,
      equals: (other) => value === other.toString(),
    });
    const makeCuratedProblem = (index) => ({
      ...CURATED_PROBLEMS[index],
      _id: makeId(`curated-${index}`),
    });
    const first = makeCuratedProblem(0);
    const second = makeCuratedProblem(1);
    const third = makeCuratedProblem(2);
    const fourth = makeCuratedProblem(3);
    const fifth = makeCuratedProblem(4);
    const fallbackSelections = [first, second, third, first, second];
    const room = {
      _id: 'room-id',
      name: 'Test Room',
      status: 'lobby',
      contestConfig: {
        topics: ['graphs'],
        difficulty: 'mixed',
        problemCount: 5,
        durationMinutes: 30,
        selectedProblemIds: [],
      },
      save: vi.fn().mockResolvedValue(undefined),
    };
    const contest = {
      _id: 'contest-id',
      toPublic: vi.fn(() => ({ id: 'contest-id' })),
    };

    mocks.assertHost.mockResolvedValue(room);
    mocks.generateQuestionBatch.mockResolvedValue([{ status: 'error', problem: null }]);
    mocks.selectCuratedProblems.mockImplementation(async ({ excludeProblemIds = [] }) => {
      if (excludeProblemIds.length > 0) return [fourth, fifth];
      return [fallbackSelections.shift()];
    });
    mocks.contestFindOne.mockResolvedValue(null);
    mocks.contestCreate.mockResolvedValue(contest);
    mocks.contestFindById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(contest),
    });

    await generateContestForRoom('host-id', 'room-id', { useAi: true });

    const createdContest = mocks.contestCreate.mock.calls[0][0];
    expect(createdContest.problems).toHaveLength(5);
    expect(new Set(createdContest.problems.map((entry) => entry.problem.toString())).size).toBe(5);
    expect(mocks.selectCuratedProblems).toHaveBeenLastCalledWith({
      topics: ['graphs'],
      difficulty: 'mixed',
      count: 2,
      excludeProblemIds: ['curated-0', 'curated-1', 'curated-2'],
    });
  });

  it('fills a single-difficulty contest from other difficulties when that topic has too few matches', async () => {
    const makeProblem = (index, difficulty) => ({
      ...CURATED_PROBLEMS[index],
      difficulty,
      _id: { toString: () => `linked-list-${index}` },
    });
    const easyProblem = makeProblem(0, 'easy');
    const mediumProblem = makeProblem(1, 'medium');
    const hardProblem = makeProblem(2, 'hard');
    const room = {
      _id: 'room-id',
      name: 'Test Room',
      status: 'lobby',
      contestConfig: {
        topics: ['linkedlist'],
        difficulty: 'easy',
        problemCount: 3,
        durationMinutes: 30,
        selectedProblemIds: [],
      },
      save: vi.fn().mockResolvedValue(undefined),
    };
    const contest = {
      _id: 'contest-id',
      toPublic: vi.fn(() => ({ id: 'contest-id' })),
    };

    mocks.assertHost.mockResolvedValue(room);
    mocks.selectCuratedProblems
      .mockResolvedValueOnce([easyProblem])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([mediumProblem, hardProblem]);
    mocks.contestFindOne.mockResolvedValue(null);
    mocks.contestCreate.mockResolvedValue(contest);
    mocks.contestFindById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(contest),
    });

    await generateContestForRoom('host-id', 'room-id');

    const createdContest = mocks.contestCreate.mock.calls[0][0];
    expect(createdContest.problems).toHaveLength(3);
    expect(mocks.selectCuratedProblems).toHaveBeenNthCalledWith(3, {
      topics: ['linked-lists'],
      difficulty: 'mixed',
      count: 2,
      excludeProblemIds: ['linked-list-0'],
    });
  });
});
