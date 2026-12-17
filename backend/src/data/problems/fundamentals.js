import { buildProblem } from './helper.js';

export const FUNDAMENTALS_PROBLEMS = [
  buildProblem({
    title: 'Digital Root Reduction',
    slug: 'digital-root-reduction',
    category: 'programming-fundamentals',
    difficulty: 'beginner',
    subtopics: ['basic-programming', 'operators', 'loops'],
    statement:
      'Given a non-negative integer `n`, repeatedly add all its digits until the result has only one digit, and return it.\n\nFor example, starting from `38`: `3 + 8 = 11`, then `1 + 1 = 2`, which has one digit.',
    inputFormat: 'Single line: integer n',
    outputFormat: 'Single non-negative integer (0..9)',
    constraints: '0 <= n <= 2^31 - 1',
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'digitalRoot',
      params: [{ name: 'n', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '38', expectedOutput: '2', explanation: '3 + 8 = 11; 1 + 1 = 2.' },
      { input: '0', expectedOutput: '0', explanation: '0 already has a single digit.' },
    ],
    hiddenTests: [
      { input: '9', expectedOutput: '9' },
      { input: '18', expectedOutput: '9' },
      { input: '999999999', expectedOutput: '9' },
      { input: '123456', expectedOutput: '3' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var digitalRoot = function(n) {\n  if (n === 0) return 0;\n  return 1 + ((n - 1) % 9);\n};',
    },
  }),

  buildProblem({
    title: 'FizzBuzz Sequence Count',
    slug: 'fizzbuzz-sequence-count',
    category: 'programming-fundamentals',
    difficulty: 'easy',
    subtopics: ['conditions', 'loops', 'operators'],
    statement:
      'Given a positive integer `n`, inspect every integer `i` from `1` to `n` inclusive:\n- Count how many are divisible by both `3` and `5`.\n- Count how many are divisible by `3` only (not `5`).\n- Count how many are divisible by `5` only (not `3`).\n\nReturn an array `[both, only3, only5]`.',
    inputFormat: 'Single line: integer n',
    outputFormat: 'JSON array of 3 integers [both, only3, only5]',
    constraints: '1 <= n <= 10^9',
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'countFizzBuzz',
      params: [{ name: 'n', type: 'int' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '15', expectedOutput: '[1,4,2]', explanation: '15 is divisible by both; {3,6,9,12} by 3 only; {5,10} by 5 only.' },
      { input: '5', expectedOutput: '[0,1,1]', explanation: '3 is divisible by 3 only; 5 is divisible by 5 only.' },
    ],
    hiddenTests: [
      { input: '1', expectedOutput: '[0,0,0]' },
      { input: '30', expectedOutput: '[2,8,4]' },
      { input: '100', expectedOutput: '[6,27,14]' },
      { input: '1000000000', expectedOutput: '[66666666,266666667,133333334]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var countFizzBuzz = function(n) {\n  const both = Math.floor(n / 15);\n  const only3 = Math.floor(n / 3) - both;\n  const only5 = Math.floor(n / 5) - both;\n  return [both, only3, only5];\n};',
    },
  }),

  buildProblem({
    title: 'Spiral Matrix Sum on Diagonal',
    slug: 'spiral-diagonal-sum',
    category: 'programming-fundamentals',
    difficulty: 'medium',
    subtopics: ['loops', 'functions', 'complexity-analysis'],
    statement:
      'An `n x n` (where `n` is odd) number spiral starts with `1` at the center and spirals outward clockwise: `2` to the right, `3` down, `4` left, `5` left, `6` up, etc.\n\nCompute the sum of all numbers on both main diagonals of the `n x n` spiral modulo `10^9 + 7`.',
    inputFormat: 'Single line: odd integer n',
    outputFormat: 'Single integer: diagonal sum mod 1000000007',
    constraints: '1 <= n <= 10^6, n is odd',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'spiralDiagonalSum',
      params: [{ name: 'n', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '3', expectedOutput: '25', explanation: 'Corners of 3x3 ring are 3,5,7,9 plus center 1 = 25.' },
      { input: '5', expectedOutput: '101', explanation: '1 + (3+5+7+9) + (13+17+21+25) = 101.' },
    ],
    hiddenTests: [
      { input: '1', expectedOutput: '1' },
      { input: '7', expectedOutput: '261' },
      { input: '101', expectedOutput: '692101' },
      { input: '100001', expectedOutput: '662433164' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var spiralDiagonalSum = function(n) {\n  const MOD = 1000000007n;\n  let total = 1n;\n  for (let k = 3n; k <= BigInt(n); k += 2n) {\n    const ring = (4n * k * k - 6n * (k - 1n)) % MOD;\n    total = (total + ring) % MOD;\n  }\n  return Number(total);\n};',
    },
  }),

  buildProblem({
    title: 'Modular Matrix Exponentiation Fib',
    slug: 'modular-matrix-fib',
    category: 'programming-fundamentals',
    difficulty: 'hard',
    subtopics: ['functions', 'complexity-analysis', 'loops'],
    statement:
      'Compute the `n`-th Fibonacci number modulo `10^9 + 7`, where `F(0) = 0`, `F(1) = 1`, and `F(k) = F(k - 1) + F(k - 2)` for `k >= 2`.\n\nNotice `n` can be up to `10^15`, so an `O(n)` loop will time out — use fast doubling or `O(log n)` matrix exponentiation.',
    inputFormat: 'Single line: integer n',
    outputFormat: 'Single integer: F(n) mod 1000000007',
    constraints: '0 <= n <= 10^15',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(log n)',
    functionSignature: {
      name: 'fastFibonacci',
      params: [{ name: 'n', type: 'long' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '10', expectedOutput: '55', explanation: 'F(10) = 55.' },
      { input: '50', expectedOutput: '586268941', explanation: 'F(50) = 12586269025, mod 10^9+7 = 586268941.' },
    ],
    hiddenTests: [
      { input: '0', expectedOutput: '0' },
      { input: '1', expectedOutput: '1' },
      { input: '2', expectedOutput: '1' },
      { input: '1000000000000', expectedOutput: '730695249' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var fastFibonacci = function(n) {\n  const MOD = 1000000007n;\n  function fibPair(k) {\n    if (k === 0n) return [0n, 1n];\n    const [a, b] = fibPair(k >> 1n);\n    const c = (a * ((2n * b - a + MOD) % MOD)) % MOD;\n    const d = (a * a + b * b) % MOD;\n    if ((k & 1n) === 0n) return [c, d];\n    return [d, (c + d) % MOD];\n  }\n  return Number(fibPair(BigInt(n))[0]);\n};',
    },
  }),

  buildProblem({
    title: 'Josephus Survivor Position',
    slug: 'josephus-survivor-position',
    category: 'programming-fundamentals',
    difficulty: 'advanced',
    subtopics: ['functions', 'loops', 'complexity-analysis'],
    statement:
      'There are `n` players standing in a circle numbered `1` to `n`. Starting from player `1`, every `k`-th remaining player is eliminated clockwise until only one survivor remains.\n\nReturn the 1-indexed label of the surviving player. Your solution must handle `n` up to `10^7` in `O(min(n, k log n))` or `O(n)` time.',
    inputFormat: 'Line 1: integer n\nLine 2: integer k',
    outputFormat: '1-indexed integer label of the survivor',
    constraints: '1 <= n <= 10^6, 1 <= k <= 10^9',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'josephusSurvivor',
      params: [{ name: 'n', type: 'int' }, { name: 'k', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '5\n2', expectedOutput: '3', explanation: 'Elimination order: 2, 4, 1, 5. Survivor is 3.' },
      { input: '6\n5', expectedOutput: '1', explanation: 'Elimination order: 5, 4, 6, 2, 3. Survivor is 1.' },
    ],
    hiddenTests: [
      { input: '1\n1', expectedOutput: '1' },
      { input: '7\n3', expectedOutput: '4' },
      { input: '10\n1', expectedOutput: '10' },
      { input: '1000\n13', expectedOutput: '396' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var josephusSurvivor = function(n, k) {\n  let res = 0;\n  for (let i = 2; i <= n; i++) {\n    res = (res + k) % i;\n  }\n  return res + 1;\n};',
    },
  }),
];
