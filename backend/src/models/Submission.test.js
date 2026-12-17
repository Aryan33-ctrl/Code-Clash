import { describe, expect, it } from 'vitest';
import Submission from './Submission.js';

describe('Submission public result details', () => {
  it('only includes per-test diagnostics when explicitly requested', () => {
    const submission = new Submission({
      match: '507f1f77bcf86cd799439011',
      problem: '507f1f77bcf86cd799439012',
      user: '507f1f77bcf86cd799439013',
      language: 'python',
      sourceCode: 'print(1 / 0)',
      status: 'runtime_error',
      testResults: [
        {
          index: 0,
          status: 'runtime_error',
          diagnostic: 'ZeroDivisionError: division by zero',
          isHidden: true,
        },
      ],
    });

    expect(submission.toPublic().testResults[0]).not.toHaveProperty('diagnostic');
    expect(submission.toPublic({ includeDiagnostics: true }).testResults[0]).toMatchObject({
      diagnostic: 'ZeroDivisionError: division by zero',
      isHidden: true,
    });
  });
});
