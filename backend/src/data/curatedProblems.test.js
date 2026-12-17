import { describe, it, expect } from 'vitest';
import { execFileSync } from 'child_process';
import { CURATED_PROBLEMS } from './curatedProblems.js';
import { DSA_CATEGORIES, DIFFICULTIES } from './topicsCatalog.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import { wrapSourceForExecution } from '../services/driverWrapper.service.js';
import { compareOutputs } from '../services/judge.service.js';

describe('Curated DSA Question Bank Verification', () => {
  it('covers every required category and difficulty level', () => {
    expect(CURATED_PROBLEMS.length).toBeGreaterThanOrEqual(65);
    const diffIds = DIFFICULTIES.map((d) => d.id);

    for (const cat of DSA_CATEGORIES) {
      for (const diff of diffIds) {
        const matches = CURATED_PROBLEMS.filter(
          (p) => p.category === cat.id && p.difficulty === diff
        );
        expect(
          matches.length,
          `Missing problem for category=${cat.id}, difficulty=${diff}`
        ).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('validates test cases, starter code, and metadata on every problem', () => {
    const slugs = new Set();
    for (const p of CURATED_PROBLEMS) {
      expect(slugs.has(p.slug), `Duplicate slug: ${p.slug}`).toBe(false);
      slugs.add(p.slug);

      expect(p.statement.length).toBeGreaterThanOrEqual(30);
      expect(p.timeComplexity).toBeTruthy();
      expect(p.spaceComplexity).toBeTruthy();
      expect(p.starterCode.python).toContain('class Solution');
      expect(p.starterCode.java).toContain('public class Solution');
      expect(p.starterCode.cpp).toContain('class Solution');
      expect(p.starterCode.javascript).toContain('var ');

      const validation = validateProblemTestCases(p, { minSamples: 2, minHidden: 4 });
      expect(validation.valid, `${p.slug}: ${validation.errors.join('; ')}`).toBe(true);
    }
  });

  it('executes every curated reference solution against all sample and hidden test cases', () => {
    for (const p of CURATED_PROBLEMS) {
      expect(p.referenceSolution?.code, `Missing reference solution for ${p.slug}`).toBeTruthy();
      const wrapped = wrapSourceForExecution({
        sourceCode: p.referenceSolution.code,
        language: 'javascript',
        problem: p,
      });
      const compareMode = p.functionSignature?.compareMode || 'exact';
      const allTests = [...p.sampleTests, ...p.hiddenTests];

      for (let idx = 0; idx < allTests.length; idx += 1) {
        const tc = allTests[idx];
        const stdout = execFileSync(process.execPath, ['-e', wrapped], {
          input: tc.input,
          encoding: 'utf8',
          timeout: 3000,
        });
        const ok = compareOutputs(stdout, tc.expectedOutput, compareMode);
        expect(
          ok,
          `Problem ${p.slug} test #${idx} failed! input=${JSON.stringify(tc.input)} expected=${JSON.stringify(tc.expectedOutput)} got=${JSON.stringify(stdout)}`
        ).toBe(true);
      }
    }
  }, 60000);
});
