import config from '../config/index.js';
import logger from '../utils/logger.js';
import AppError from '../utils/AppError.js';
import { wrapSourceForExecution } from './driverWrapper.service.js';
import { validateProblemTestCases } from '../utils/testCaseValidator.js';

/** Judge0 language IDs (CE) */
export const LANGUAGE_IDS = {
  python: 71, // Python 3.8+
  javascript: 63, // Node.js
  cpp: 54, // C++17 GCC
  java: 62, // OpenJDK
};

/** OnlineCompiler.io compiler identifiers */
export const ONLINE_COMPILER_IDS = {
  python: 'python-3.14',
  javascript: 'nodejs-24',
  cpp: 'g++-15',
  java: 'openjdk-25',
};

/**
 * Normalize stdout for comparison.
 */
export function normalizeOutput(s) {
  if (s == null) return '';
  return String(s).replace(/\r\n/g, '\n').replace(/\s+$/g, '').trim();
}

/**
 * Compare actual stdout against expected output respecting problem compareMode.
 */
export function compareOutputs(actual, expected, compareMode = 'exact') {
  const normA = normalizeOutput(actual);
  const normE = normalizeOutput(expected);

  if (compareMode === 'exact' || !compareMode) {
    return normA === normE;
  }

  if (compareMode === 'boolean') {
    return normA.toLowerCase() === normE.toLowerCase();
  }

  try {
    const parsedA = JSON.parse(normA);
    const parsedE = JSON.parse(normE);

    if (compareMode === 'unordered_array' && Array.isArray(parsedA) && Array.isArray(parsedE)) {
      const sortA = [...parsedA].sort((x, y) => String(x).localeCompare(String(y)));
      const sortE = [...parsedE].sort((x, y) => String(x).localeCompare(String(y)));
      return JSON.stringify(sortA) === JSON.stringify(sortE);
    }

    if (compareMode === 'unordered_2d_array' && Array.isArray(parsedA) && Array.isArray(parsedE)) {
      const canonical = (arr) =>
        arr
          .map((row) => (Array.isArray(row) ? JSON.stringify(row) : String(row)))
          .sort();
      return JSON.stringify(canonical(parsedA)) === JSON.stringify(canonical(parsedE));
    }

    if (compareMode === 'float_1e5') {
      if (Array.isArray(parsedA) && Array.isArray(parsedE)) {
        if (parsedA.length !== parsedE.length) return false;
        return parsedA.every((v, idx) => Math.abs(Number(v) - Number(parsedE[idx])) <= 1e-5);
      }
      return Math.abs(Number(parsedA) - Number(parsedE)) <= 1e-5;
    }
  } catch {
    // Fall back to exact comparison if JSON parsing fails
  }

  return normA === normE;
}

/**
 * Submit a single test case to configured execution backend (OnlineCompiler.io -> Judge0 -> Dev Mock).
 */
export async function runTestCase({
  sourceCode,
  language,
  stdin,
  expectedOutput,
  timeLimitMs,
  memoryLimitMb,
  compareMode = 'exact',
  skipComparison = false,
}) {
  const languageId = LANGUAGE_IDS[language];
  const compilerId = ONLINE_COMPILER_IDS[language];
  if (!languageId || !compilerId) {
    throw new AppError(`Unsupported language: ${language}`, 400, 'UNSUPPORTED_LANGUAGE');
  }

  if (config.onlineCompiler?.apiKey) {
    return runWithOnlineCompiler({
      sourceCode,
      language,
      compilerId,
      stdin,
      expectedOutput,
      timeLimitMs,
      compareMode,
      skipComparison,
    });
  }

  if (config.judge0?.apiKey) {
    return runWithJudge0({
      sourceCode,
      languageId,
      stdin,
      expectedOutput,
      timeLimitMs,
      memoryLimitMb,
      compareMode,
      skipComparison,
    });
  }

  return mockJudge({ sourceCode, language, stdin, expectedOutput, compareMode, skipComparison });
}

/**
 * Execute a test case using OnlineCompiler.io synchronous API.
 */
async function runWithOnlineCompiler({
  sourceCode,
  language,
  compilerId,
  stdin,
  expectedOutput,
  timeLimitMs,
  compareMode = 'exact',
  skipComparison = false,
}) {
  const base = (config.onlineCompiler.apiUrl || 'https://api.onlinecompiler.io').replace(/\/$/, '');
  const maxAttempts = 2;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetch(`${base}/api/run-code-sync/`, {
        method: 'POST',
        headers: {
          Authorization: config.onlineCompiler.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          compiler: compilerId,
          code: sourceCode,
          input: stdin ?? '',
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (res.ok) {
        const result = await res.json();
        return mapOnlineCompilerResult(result, {
          language,
          expectedOutput,
          timeLimitMs,
          compareMode,
          skipComparison,
        });
      }

      const text = await res.text().catch(() => '');
      const isTransient = res.status === 429 || res.status >= 500;
      logger.error({ status: res.status, text, attempt }, 'OnlineCompiler request failed');
      lastError = new AppError('Code execution service unavailable', 503, 'JUDGE_UNAVAILABLE');
      if (!isTransient || attempt === maxAttempts) {
        throw lastError;
      }
    } catch (err) {
      if (err instanceof AppError && err.code === 'JUDGE_UNAVAILABLE') {
        if (attempt === maxAttempts) throw err;
      } else {
        logger.error({ err: err?.message, attempt }, 'OnlineCompiler fetch error');
        lastError = new AppError('Code execution service unavailable', 503, 'JUDGE_UNAVAILABLE');
        if (attempt === maxAttempts) throw lastError;
      }
    }
    await sleep(500);
  }

  throw lastError || new AppError('Code execution service unavailable', 503, 'JUDGE_UNAVAILABLE');
}

export function mapOnlineCompilerResult(
  result,
  { language, expectedOutput, timeLimitMs, compareMode = 'exact', skipComparison = false } = {}
) {
  const rawTime = result?.time != null ? parseFloat(result.time) : null;
  const timeMs = Number.isFinite(rawTime) ? Math.round(rawTime * 1000) : null;
  const rawMem = result?.memory != null ? parseInt(result.memory, 10) : null;
  const memoryKb = Number.isFinite(rawMem) ? rawMem : null;
  const stdout = result?.output || '';
  const stderr = result?.error || '';
  const statusStr = String(result?.status || '').toLowerCase();
  const exitCode = result?.exit_code ?? 0;

  if (
    statusStr === 'timeout' ||
    result?.signal === 'SIGKILL' ||
    stderr.toLowerCase().includes('time limit') ||
    (timeMs != null && timeLimitMs && timeMs > timeLimitMs)
  ) {
    return { status: 'tle', timeMs, memoryKb, stdout, stderr: stderr || 'Time limit exceeded' };
  }

  if (statusStr !== 'success' || exitCode !== 0) {
    const isCompiled = language === 'cpp' || language === 'java';
    const zeroUsage = (timeMs === 0 || timeMs === null) && (memoryKb === 0 || memoryKb === null);
    if (isCompiled && zeroUsage) {
      return { status: 'compilation_error', timeMs, memoryKb, stdout, stderr };
    }
    return { status: 'runtime_error', timeMs, memoryKb, stdout, stderr };
  }

  if (skipComparison) {
    return { status: 'ran', timeMs, memoryKb, stdout, stderr };
  }

  const pass = compareOutputs(stdout, expectedOutput, compareMode);
  return {
    status: pass ? 'passed' : 'failed',
    timeMs,
    memoryKb,
    stdout,
    stderr,
  };
}

/**
 * Execute a test case using Judge0 CE (RapidAPI).
 */
async function runWithJudge0({
  sourceCode,
  languageId,
  stdin,
  expectedOutput,
  timeLimitMs,
  memoryLimitMb,
  compareMode = 'exact',
  skipComparison = false,
}) {
  const base = config.judge0.apiUrl.replace(/\/$/, '');
  const createRes = await fetch(
    `${base}/submissions?base64_encoded=false&wait=false`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Key': config.judge0.apiKey,
        'X-RapidAPI-Host': config.judge0.apiHost,
      },
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin,
        expected_output: expectedOutput,
        cpu_time_limit: Math.max(1, Math.ceil((timeLimitMs || 2000) / 1000)),
        memory_limit: Math.max(128000, (memoryLimitMb || 256) * 1000),
      }),
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!createRes.ok) {
    const text = await createRes.text();
    logger.error({ status: createRes.status, text }, 'Judge0 create failed');
    throw new AppError('Judge service unavailable', 503, 'JUDGE_UNAVAILABLE');
  }

  const { token } = await createRes.json();
  if (!token) throw new AppError('Judge did not return token', 503, 'JUDGE_UNAVAILABLE');

  const maxAttempts = 30;
  for (let i = 0; i < maxAttempts; i += 1) {
    await sleep(400);
    const statusRes = await fetch(
      `${base}/submissions/${token}?base64_encoded=false&fields=status_id,stdout,stderr,compile_output,time,memory,message`,
      {
        headers: {
          'X-RapidAPI-Key': config.judge0.apiKey,
          'X-RapidAPI-Host': config.judge0.apiHost,
        },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!statusRes.ok) continue;
    const result = await statusRes.json();
    const statusId = result.status_id;
    if (statusId === 1 || statusId === 2) continue;

    return mapJudge0Result(result, expectedOutput, compareMode, skipComparison);
  }

  return {
    status: 'tle',
    timeMs: null,
    memoryKb: null,
    stdout: '',
    stderr: 'Judging timed out',
  };
}

function mapJudge0Result(result, expectedOutput, compareMode = 'exact', skipComparison = false) {
  const statusId = result.status_id;
  const timeMs = result.time != null ? Math.round(parseFloat(result.time) * 1000) : null;
  const memoryKb = result.memory != null ? Number(result.memory) : null;
  const stdout = result.stdout || '';
  const stderr = result.stderr || result.compile_output || result.message || '';

  if (statusId === 3) {
    if (skipComparison) {
      return { status: 'ran', timeMs, memoryKb, stdout, stderr };
    }
    const pass = compareOutputs(stdout, expectedOutput, compareMode);
    return {
      status: pass ? 'passed' : 'failed',
      timeMs,
      memoryKb,
      stdout,
      stderr,
    };
  }
  if (statusId === 4) {
    if (skipComparison) {
      return { status: 'ran', timeMs, memoryKb, stdout, stderr };
    }
    const pass = compareOutputs(stdout, expectedOutput, compareMode);
    return { status: pass ? 'passed' : 'failed', timeMs, memoryKb, stdout, stderr };
  }
  if (statusId === 5) {
    return { status: 'tle', timeMs, memoryKb, stdout, stderr };
  }
  if (statusId === 6) {
    return { status: 'compilation_error', timeMs, memoryKb, stdout, stderr };
  }
  if (statusId >= 7 && statusId <= 12) {
    const runtimeErrorNames = {
      7: 'SIGSEGV (invalid memory access)',
      8: 'SIGXFSZ (file size limit exceeded)',
      9: 'SIGFPE (arithmetic exception)',
      10: 'SIGABRT (program aborted)',
      11: 'NZEC (non-zero exit code)',
      12: 'other runtime error',
    };
    return {
      status: 'runtime_error',
      timeMs,
      memoryKb,
      stdout,
      stderr: stderr || `Runtime error: ${runtimeErrorNames[statusId]}`,
    };
  }
  return { status: 'runtime_error', timeMs, memoryKb, stdout, stderr };
}

/**
 * Development mock judge when neither OnlineCompiler.io nor Judge0 is configured.
 */
function mockJudge({ sourceCode, expectedOutput, skipComparison }) {
  const marker = /CODECLASH_SOLVE/;
  if (marker.test(sourceCode)) {
    return {
      status: skipComparison ? 'ran' : 'passed',
      timeMs: 10,
      memoryKb: 1024,
      stdout: expectedOutput ?? '',
      stderr: '',
    };
  }

  return {
    status: skipComparison ? 'ran' : 'failed',
    timeMs: 5,
    memoryKb: 512,
    stdout: '',
    stderr: 'Mock judge: solution incorrect or execution API key not configured',
  };
}

/**
 * Run public sample tests or custom input for a problem (shared by Match, Contest, Practice).
 */
export async function runProblemSamples({ sourceCode, language, problem, customInput = null }) {
  const wrappedCode = wrapSourceForExecution({ sourceCode, language, problem });
  const compareMode = problem.functionSignature?.compareMode || 'exact';

  if (customInput !== null && customInput !== undefined) {
    const r = await runTestCase({
      sourceCode: wrappedCode,
      language,
      stdin: String(customInput),
      expectedOutput: '',
      timeLimitMs: problem.timeLimitMs,
      memoryLimitMb: problem.memoryLimitMb,
      compareMode,
      skipComparison: true,
    });
    return {
      status: r.status === 'ran' ? 'ran' : r.status === 'tle' ? 'time_limit' : r.status,
      isCustomInput: true,
      passedCount: r.status === 'ran' ? 1 : 0,
      totalCount: 1,
      testResults: [
        {
          index: 0,
          status: r.status,
          timeMs: r.timeMs,
          memoryKb: r.memoryKb,
          stdout: r.stdout,
          stderr: r.stderr,
          input: String(customInput),
          expectedOutput: null,
          isHidden: false,
        },
      ],
    };
  }

  const samples = problem.sampleTests || [];
  if (samples.length === 0) {
    throw new AppError(
      'This problem has no sample test cases configured',
      422,
      'EMPTY_TEST_CASES'
    );
  }

  for (let i = 0; i < samples.length; i += 1) {
    const test = samples[i];
    if (typeof test.input !== 'string' || typeof test.expectedOutput !== 'string') {
      throw new AppError(
        `Sample test #${i + 1} is malformed or missing input/output`,
        422,
        'INVALID_TEST_CASES'
      );
    }
  }

  const rawResults = await runTestsWithConcurrency(samples, (test) =>
    runTestCase({
      sourceCode: wrappedCode,
      language,
      stdin: test.input,
      expectedOutput: test.expectedOutput,
      timeLimitMs: problem.timeLimitMs,
      memoryLimitMb: problem.memoryLimitMb,
      compareMode,
    })
  );

  const testResults = [];
  let passedCount = 0;
  let overall = 'accepted';

  for (let i = 0; i < rawResults.length; i += 1) {
    const test = samples[i];
    const r = rawResults[i];

    if (r.status === 'passed') passedCount += 1;
    else if (r.status === 'compilation_error') overall = 'compilation_error';
    else if (r.status === 'tle' && overall === 'accepted') overall = 'time_limit';
    else if (r.status === 'runtime_error' && overall === 'accepted') overall = 'runtime_error';
    else if (overall === 'accepted') overall = 'wrong_answer';

    testResults.push({
      index: i,
      status: r.status,
      timeMs: r.timeMs,
      memoryKb: r.memoryKb,
      stdout: r.stdout,
      stderr: r.stderr,
      input: test.input,
      expectedOutput: test.expectedOutput,
      isHidden: false,
    });
  }

  if (samples.length > 0 && passedCount === samples.length) overall = 'accepted';

  return {
    status: overall,
    isCustomInput: false,
    passedCount,
    totalCount: samples.length,
    testResults,
  };
}

/**
 * Run all tests for a problem (samples + hidden). Sequential to avoid rate limits.
 * Refuses to mark empty test suites as accepted.
 */
export async function judgeSubmission({ sourceCode, language, problem, requireFullSuite = false }) {
  const samples = problem.sampleTests || [];
  const hidden = problem.hiddenTests || [];

  if (requireFullSuite) {
    const check = validateProblemTestCases(problem, { minSamples: 1, minHidden: 1 });
    if (!check.valid) {
      throw new AppError(
        `Cannot judge problem with invalid test cases: ${check.errors.join('; ')}`,
        422,
        'INVALID_TEST_CASES'
      );
    }
  }

  const all = [
    ...samples.map((t, i) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      isHidden: false,
      index: i,
    })),
    ...hidden.map((t, i) => ({
      input: t.input,
      expectedOutput: t.expectedOutput,
      isHidden: true,
      index: samples.length + i,
    })),
  ];

  if (all.length === 0) {
    throw new AppError('Cannot judge submission: problem has 0 test cases', 422, 'EMPTY_TEST_CASES');
  }

  const wrappedCode = wrapSourceForExecution({ sourceCode, language, problem });
  const compareMode = problem.functionSignature?.compareMode || 'exact';

  const rawResults = await runTestsWithConcurrency(all, (test) =>
    runTestCase({
      sourceCode: wrappedCode,
      language,
      stdin: test.input,
      expectedOutput: test.expectedOutput,
      timeLimitMs: problem.timeLimitMs,
      memoryLimitMb: problem.memoryLimitMb,
      compareMode,
    })
  );

  const results = [];
  let passed = 0;
  let overall = 'accepted';

  for (let i = 0; i < rawResults.length; i += 1) {
    const test = all[i];
    const r = rawResults[i];

    if (r.status === 'passed') {
      passed += 1;
      results.push({
        index: test.index,
        status: 'passed',
        timeMs: r.timeMs,
        memoryKb: r.memoryKb,
        isHidden: test.isHidden,
      });
    } else {
      if (r.status === 'compilation_error') overall = 'compilation_error';
      else if (r.status === 'tle') overall = overall === 'accepted' ? 'time_limit' : overall;
      else if (r.status === 'runtime_error') overall = overall === 'accepted' ? 'runtime_error' : overall;
      else if (overall === 'accepted') overall = 'wrong_answer';

      results.push({
        index: test.index,
        status: r.status === 'failed' ? 'failed' : r.status,
        timeMs: r.timeMs,
        memoryKb: r.memoryKb,
        isHidden: test.isHidden,
        ...(r.status === 'runtime_error' ||
        r.status === 'compilation_error' ||
        r.status === 'tle'
          ? {
              diagnostic:
                (
                  r.stderr ||
                  (r.status === 'runtime_error'
                    ? 'Program terminated with a runtime error; the judge provided no further details.'
                    : r.status === 'compilation_error'
                      ? 'Compilation failed; the judge provided no further details.'
                      : 'Time limit exceeded.')
                ).slice(0, 4000),
            }
          : {}),
      });
    }
  }

  if (passed === all.length) overall = 'accepted';
  else if (overall === 'accepted') overall = 'wrong_answer';

  return {
    status: overall,
    passedCount: passed,
    totalCount: all.length,
    testResults: results,
  };
}

/**
 * Run the first test case to catch compilation errors fast, then batch remaining tests
 * with bounded concurrency so multi-test submissions finish well within HTTP timeouts.
 */
async function runTestsWithConcurrency(tests, runOne, concurrency = 3) {
  if (!tests.length) return [];
  const first = await runOne(tests[0]);
  const results = [first];
  if (first.status === 'compilation_error') {
    return results;
  }

  for (let i = 1; i < tests.length; i += concurrency) {
    const batch = tests.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map((t) => runOne(t)));
    results.push(...batchResults);
    if (batchResults.some((r) => r.status === 'compilation_error')) {
      break;
    }
  }

  return results;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
