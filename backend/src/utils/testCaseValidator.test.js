import { describe, expect, it } from 'vitest';
import Problem from '../models/Problem.js';
import { validateProblemTestCases } from './testCaseValidator.js';

describe('validateProblemTestCases', () => {
  it('validates test-case fields on Mongoose subdocuments', () => {
    const problem = new Problem({
      title: 'Test problem',
      statement: 'A problem used to verify persisted test cases.',
      difficulty: 'easy',
      sampleTests: [{ input: '1', expectedOutput: '2', isHidden: false }],
      hiddenTests: [{ input: '3', expectedOutput: '4', isHidden: true }],
    });

    const result = validateProblemTestCases(problem);

    expect(result.valid, result.errors.join('; ')).toBe(true);
    expect(result.sampleCount).toBe(1);
    expect(result.hiddenCount).toBe(1);
  });
});
