import { describe, it, expect } from 'vitest';
import { execFileSync } from 'child_process';
import { CURATED_PROBLEMS } from './curatedProblems.js';
import { DSA_CATEGORIES, DIFFICULTIES } from './topicsCatalog.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';
import { wrapSourceForExecution } from '../services/driverWrapper.service.js';
import { compareOutputs } from '../services/judge.service.js';

describe('Curated DSA Question Bank Verification', () => {
  it('contains exactly the requested 150 problems at the specified difficulty levels', () => {
    expect(CURATED_PROBLEMS).toHaveLength(150);

    const categories = new Set(DSA_CATEGORIES.map((category) => category.id));
    const difficultyCounts = Object.fromEntries(DIFFICULTIES.map(({ id }) => [id, 0]));
    const sectionCounts = {
      'arrays-and-hashing': 0,
      'string-section': 0,
      'two-pointers-and-sliding-window': 0,
      'binary-search-and-sorting': 0,
      'linked-list': 0,
      'stack-and-queue': 0,
      'recursion-and-backtracking': 0,
      'binary-trees': 0,
      'binary-search-tree-and-heaps': 0,
      graphs: 0,
      'dynamic-programming-1d': 0,
      'dynamic-programming-2d-and-knapsack': 0,
      'greedy-and-intervals': 0,
      'bit-manipulation-and-mathematics': 0,
      'advanced-dsa-and-design': 0,
    };

    for (const problem of CURATED_PROBLEMS) {
      expect(categories.has(problem.category), `Unknown category: ${problem.category}`).toBe(true);
      expect(difficultyCounts).toHaveProperty(problem.difficulty);
      difficultyCounts[problem.difficulty] += 1;
      for (const section of Object.keys(sectionCounts)) {
        if (problem.topics.includes(section)) sectionCounts[section] += 1;
      }
    }

    expect(difficultyCounts).toEqual({
      beginner: 0,
      easy: 38,
      medium: 85,
      hard: 27,
      advanced: 0,
    });
    expect(sectionCounts).toEqual({
      'arrays-and-hashing': 15,
      'string-section': 10,
      'two-pointers-and-sliding-window': 10,
      'binary-search-and-sorting': 10,
      'linked-list': 10,
      'stack-and-queue': 10,
      'recursion-and-backtracking': 10,
      'binary-trees': 10,
      'binary-search-tree-and-heaps': 10,
      graphs: 15,
      'dynamic-programming-1d': 10,
      'dynamic-programming-2d-and-knapsack': 10,
      'greedy-and-intervals': 10,
      'bit-manipulation-and-mathematics': 5,
      'advanced-dsa-and-design': 5,
    });
  });

  it('validates test cases, starter code, and metadata on every problem', () => {
    const slugs = new Set();
    const titles = new Set();
    for (const p of CURATED_PROBLEMS) {
      expect(slugs.has(p.slug), `Duplicate slug: ${p.slug}`).toBe(false);
      slugs.add(p.slug);
      expect(titles.has(p.title), `Duplicate title: ${p.title}`).toBe(false);
      titles.add(p.title);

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
  }, 180000);
});
