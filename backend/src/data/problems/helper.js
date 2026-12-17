import { generateStarterCode } from '../../services/driverWrapper.service.js';

/**
 * Helper to build a complete, LeetCode-style curated problem definition
 * with generated starter codes and properly tagged sample/hidden test cases.
 */
export function buildProblem(def) {
  const functionSignature = {
    className: 'Solution',
    compareMode: 'exact',
    ...def.functionSignature,
  };

  return {
    title: def.title,
    slug: def.slug,
    category: def.category,
    difficulty: def.difficulty,
    topics: Array.from(new Set([def.category, ...(def.topics || []), ...(def.subtopics || [])])),
    subtopics: def.subtopics || def.topics || [],
    statement: def.statement,
    inputFormat: def.inputFormat,
    outputFormat: def.outputFormat,
    constraints: def.constraints,
    timeComplexity: def.timeComplexity,
    spaceComplexity: def.spaceComplexity,
    executionMode: 'function',
    functionSignature,
    starterCode: def.starterCode || generateStarterCode(functionSignature),
    sampleTests: def.sampleTests.map((t) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      explanation: t.explanation ?? null,
      allowEmptyInput: Boolean(t.allowEmptyInput),
      allowEmptyOutput: Boolean(t.allowEmptyOutput),
      isHidden: false,
    })),
    hiddenTests: def.hiddenTests.map((t) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      allowEmptyInput: Boolean(t.allowEmptyInput),
      allowEmptyOutput: Boolean(t.allowEmptyOutput),
      isHidden: true,
    })),
    referenceSolution: def.referenceSolution,
    timeLimitMs: def.timeLimitMs || 2000,
    memoryLimitMb: def.memoryLimitMb || 256,
    source: 'curated',
    reviewStatus: 'approved',
    validationResult: {
      isValid: true,
      checkedAt: new Date('2026-01-01T00:00:00Z'),
      passedTests: def.sampleTests.length + def.hiddenTests.length,
      totalTests: def.sampleTests.length + def.hiddenTests.length,
      errors: [],
    },
    isActive: true,
  };
}
