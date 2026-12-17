/**
 * Strict test-case validation utilities.
 * Distinguishes intentionally valid empty strings (when allowed or paired with valid output)
 * from missing/undefined/null values or completely empty/malformed test cases.
 */

/**
 * Validate a single test case object.
 * @param {unknown} tc
 * @param {number} index
 * @param {'sample' | 'hidden'} kind
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSingleTestCase(tc, index, kind) {
  const prefix = `${kind === 'sample' ? 'sampleTests' : 'hiddenTests'}[${index}]`;
  const errors = [];

  if (!tc || typeof tc !== 'object') {
    return { valid: false, errors: [`${prefix}: test case must be an object`] };
  }

  if (typeof tc.input !== 'string') {
    errors.push(`${prefix}: input is missing or not a string`);
  }
  if (typeof tc.expectedOutput !== 'string') {
    errors.push(`${prefix}: expectedOutput is missing or not a string`);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const inputTrimmed = tc.input.trim();
  const outputTrimmed = tc.expectedOutput.trim();

  if (inputTrimmed.length === 0 && !tc.allowEmptyInput && outputTrimmed.length === 0 && !tc.allowEmptyOutput) {
    errors.push(`${prefix}: both input and expectedOutput are empty`);
  }

  // Distinguish missing expected output vs explicitly allowed empty output
  if (outputTrimmed.length === 0 && !tc.allowEmptyOutput && inputTrimmed.length > 0) {
    // Some string problems legitimately return "" (e.g. Longest Common Prefix with no common prefix).
    // Only treat empty expectedOutput as valid if explicitly marked OR input is non-empty and expectedOutput is exact "".
    // Wait: if someone accidentally left expectedOutput blank in the UI form, we SHOULD catch it unless allowEmptyOutput is checked!
    if (tc.allowEmptyOutput === false) {
      errors.push(`${prefix}: expectedOutput is empty (enable allowEmptyOutput if "" is intentional)`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function normalizeTestCase(tc, requireExplicitEmptyFlag) {
  if (requireExplicitEmptyFlag) return tc;

  const input = tc?.input;
  const expectedOutput = tc?.expectedOutput;
  return {
    input,
    expectedOutput,
    allowEmptyInput:
      tc?.allowEmptyInput ??
      (typeof input === 'string' &&
        input === '' &&
        typeof expectedOutput === 'string' &&
        expectedOutput.trim().length > 0),
    allowEmptyOutput:
      tc?.allowEmptyOutput ??
      (typeof expectedOutput === 'string' &&
        expectedOutput === '' &&
        typeof input === 'string' &&
        input.trim().length > 0),
  };
}

/**
 * Validate all sample and hidden test cases for a problem.
 * @param {object} problem
 * @param {{ minSamples?: number, minHidden?: number, requireExplicitEmptyFlag?: boolean }} [options]
 * @returns {{ valid: boolean, errors: string[], sampleCount: number, hiddenCount: number }}
 */
export function validateProblemTestCases(problem, options = {}) {
  const minSamples = options.minSamples ?? 1;
  const minHidden = options.minHidden ?? 1;
  const requireExplicitEmptyFlag = options.requireExplicitEmptyFlag ?? false;

  const errors = [];
  const sampleTests = Array.isArray(problem?.sampleTests) ? problem.sampleTests : null;
  const hiddenTests = Array.isArray(problem?.hiddenTests) ? problem.hiddenTests : null;

  if (!sampleTests) {
    errors.push('sampleTests must be an array');
  } else if (sampleTests.length < minSamples) {
    errors.push(`At least ${minSamples} valid sample test case${minSamples > 1 ? 's are' : ' is'} required (found ${sampleTests.length})`);
  }

  if (!hiddenTests) {
    errors.push('hiddenTests must be an array');
  } else if (hiddenTests.length < minHidden) {
    errors.push(`At least ${minHidden} valid hidden test case${minHidden > 1 ? 's are' : ' is'} required (found ${hiddenTests.length})`);
  }

  if (sampleTests) {
    sampleTests.forEach((tc, idx) => {
      const normalized = normalizeTestCase(tc, requireExplicitEmptyFlag);
      const res = validateSingleTestCase(normalized, idx, 'sample');
      errors.push(...res.errors);
    });
  }

  if (hiddenTests) {
    hiddenTests.forEach((tc, idx) => {
      const normalized = normalizeTestCase(tc, requireExplicitEmptyFlag);
      const res = validateSingleTestCase(normalized, idx, 'hidden');
      errors.push(...res.errors);
    });
  }

  // Check duplicate test cases within the same problem
  const seenInputs = new Set();
  [...(sampleTests || []), ...(hiddenTests || [])].forEach((tc, idx) => {
    if (tc && typeof tc.input === 'string') {
      const key = tc.input;
      if (seenInputs.has(key)) {
        errors.push(`Duplicate test case input detected at combined index ${idx}`);
      }
      seenInputs.add(key);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    sampleCount: sampleTests ? sampleTests.length : 0,
    hiddenCount: hiddenTests ? hiddenTests.length : 0,
  };
}
