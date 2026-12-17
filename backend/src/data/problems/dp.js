import { buildProblem } from './helper.js';

export const DP_PROBLEMS = [
  buildProblem({
    title: 'Climbing Stairs Ways',
    slug: 'climbing-stairs-dp',
    category: 'dynamic-programming',
    difficulty: 'beginner',
    subtopics: ['1d-dp'],
    statement:
      'You are climbing a staircase with `n` steps. Each move you can climb either `1` or `2` steps.\n\nReturn the number of distinct ways to reach the top.',
    inputFormat: 'Line 1: integer n',
    outputFormat: 'Single integer: distinct ways',
    constraints: '1 <= n <= 45',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'climbStairs',
      params: [{ name: 'n', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '2', expectedOutput: '2', explanation: '1+1 or 2.' },
      { input: '3', expectedOutput: '3', explanation: '1+1+1, 1+2, or 2+1.' },
    ],
    hiddenTests: [
      { input: '1', expectedOutput: '1' },
      { input: '5', expectedOutput: '8' },
      { input: '10', expectedOutput: '89' },
      { input: '40', expectedOutput: '165580141' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var climbStairs = function(n) {\n  if (n <= 2) return n;\n  let a = 1, b = 2;\n  for (let i = 3; i <= n; i++) { [a, b] = [b, a + b]; }\n  return b;\n};',
    },
  }),

  buildProblem({
    title: 'Unique Grid Paths with Obstacles',
    slug: 'unique-paths-obstacles',
    category: 'dynamic-programming',
    difficulty: 'easy',
    subtopics: ['grid-dp', '2d-dp'],
    statement:
      'A robot starts at the top-left corner `(0, 0)` of an `m x n` grid and wants to reach `(m - 1, n - 1)`. The robot can only move **down** or **right**.\n\nCells with `1` are obstacles; cells with `0` are open. Return the number of unique obstacle-free paths.',
    inputFormat: 'Line 1: JSON 2D integer grid obstacleGrid',
    outputFormat: 'Single integer: number of unique paths',
    constraints: '1 <= m, n <= 100\nobstacleGrid[i][j] is 0 or 1',
    timeComplexity: 'O(m * n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'uniquePathsWithObstacles',
      params: [{ name: 'obstacleGrid', type: 'int[][]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[[0,0,0],[0,1,0],[0,0,0]]', expectedOutput: '2', explanation: 'Two paths avoid the center obstacle.' },
      { input: '[[0,1],[0,0]]', expectedOutput: '1', explanation: 'Go down then right.' },
    ],
    hiddenTests: [
      { input: '[[1]]', expectedOutput: '0' },
      { input: '[[0]]', expectedOutput: '1' },
      { input: '[[0,0],[1,1],[0,0]]', expectedOutput: '0' },
      { input: '[[0,0,0],[0,0,0],[0,0,0]]', expectedOutput: '6' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var uniquePathsWithObstacles = function(obstacleGrid) {\n  const m = obstacleGrid.length, n = obstacleGrid[0].length;\n  const dp = new Array(n).fill(0);\n  dp[0] = obstacleGrid[0][0] === 0 ? 1 : 0;\n  for (let r = 0; r < m; r++) {\n    for (let c = 0; c < n; c++) {\n      if (obstacleGrid[r][c] === 1) dp[c] = 0;\n      else if (c > 0) dp[c] += dp[c - 1];\n    }\n  }\n  return dp[n - 1];\n};',
    },
  }),

  buildProblem({
    title: '0/1 Knapsack Maximum Value',
    slug: 'zero-one-knapsack',
    category: 'dynamic-programming',
    difficulty: 'medium',
    subtopics: ['knapsack', '2d-dp'],
    statement:
      'Given `weights` and `values` of `n` items, and a knapsack with capacity `capacity`, determine the maximum total value you can carry if each item can be taken at most once.',
    inputFormat: 'Line 1: JSON integer array weights\nLine 2: JSON integer array values\nLine 3: integer capacity',
    outputFormat: 'Single integer: maximum value',
    constraints: '1 <= n <= 500\n0 <= capacity <= 5000\n0 <= weights[i], values[i] <= 10^4',
    timeComplexity: 'O(n * capacity)',
    spaceComplexity: 'O(capacity)',
    functionSignature: {
      name: 'knapsack01',
      params: [{ name: 'weights', type: 'int[]' }, { name: 'values', type: 'int[]' }, { name: 'capacity', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,3,4,5]\n[1,4,5,7]\n7', expectedOutput: '9', explanation: 'Take items with weights 3 and 4 -> value 4 + 5 = 9.' },
      { input: '[2,3,4]\n[4,5,6]\n5', expectedOutput: '9', explanation: 'Take weights 2 and 3 -> value 4 + 5 = 9.' },
    ],
    hiddenTests: [
      { input: '[10]\n[100]\n5', expectedOutput: '0' },
      { input: '[1,2,3]\n[10,15,40]\n6', expectedOutput: '65' },
      { input: '[5,4,6,3]\n[10,40,30,50]\n10', expectedOutput: '90' },
      { input: '[1,1,1]\n[5,10,15]\n0', expectedOutput: '0' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var knapsack01 = function(weights, values, capacity) {\n  const dp = new Array(capacity + 1).fill(0);\n  for (let i = 0; i < weights.length; i++) {\n    const w = weights[i], v = values[i];\n    for (let c = capacity; c >= w; c--) {\n      if (dp[c - w] + v > dp[c]) dp[c] = dp[c - w] + v;\n    }\n  }\n  return dp[capacity];\n};',
    },
  }),

  buildProblem({
    title: 'Longest Increasing Subsequence (O(n log n))',
    slug: 'longest-increasing-subsequence',
    category: 'dynamic-programming',
    difficulty: 'hard',
    subtopics: ['lis', 'subsequence-dp', 'binary-search'],
    statement:
      'Given an integer array `nums`, return the length of the longest **strictly** increasing subsequence.\n\nSolve in `O(n log n)` time using patience sorting / binary search.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: LIS length',
    constraints: '1 <= nums.length <= 10^5\n-10^9 <= nums[i] <= 10^9',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'lengthOfLIS',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[10,9,2,5,3,7,101,18]', expectedOutput: '4', explanation: 'LIS is [2,3,7,101] of length 4.' },
      { input: '[0,1,0,3,2,3]', expectedOutput: '4', explanation: 'LIS is [0,1,2,3] of length 4.' },
    ],
    hiddenTests: [
      { input: '[7,7,7,7,7]', expectedOutput: '1' },
      { input: '[1]', expectedOutput: '1' },
      { input: '[5,4,3,2,1]', expectedOutput: '1' },
      { input: '[1,2,3,4,5,6]', expectedOutput: '6' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var lengthOfLIS = function(nums) {\n  const tails = [];\n  for (const x of nums) {\n    let l = 0, r = tails.length;\n    while (l < r) {\n      const m = (l + r) >> 1;\n      if (tails[m] < x) l = m + 1; else r = m;\n    }\n    tails[l] = x;\n  }\n  return tails.length;\n};',
    },
  }),

  buildProblem({
    title: 'Edit Distance (Levenshtein String DP)',
    slug: 'edit-distance-string-dp',
    category: 'dynamic-programming',
    difficulty: 'advanced',
    subtopics: ['string-dp', '2d-dp', 'lcs'],
    statement:
      'Given two strings `word1` and `word2`, return the minimum number of single-character operations (insert, delete, or replace) required to convert `word1` into `word2`.',
    inputFormat: 'Line 1: string word1\nLine 2: string word2',
    outputFormat: 'Single integer: minimum edit distance',
    constraints: '0 <= word1.length, word2.length <= 500',
    timeComplexity: 'O(m * n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'editDistance',
      params: [{ name: 'word1', type: 'string' }, { name: 'word2', type: 'string' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: 'horse\nros', expectedOutput: '3', explanation: 'horse -> rorse -> rose -> ros.' },
      { input: 'intention\nexecution', expectedOutput: '5', explanation: '5 edits convert intention to execution.' },
    ],
    hiddenTests: [
      { input: '\nabc', expectedOutput: '3', allowEmptyInput: true },
      { input: 'abc\n', expectedOutput: '3', allowEmptyInput: true },
      { input: 'same\nsame', expectedOutput: '0' },
      { input: 'kitten\nsitting', expectedOutput: '3' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var editDistance = function(word1, word2) {\n  const m = word1.length, n = word2.length;\n  let prev = Array.from({ length: n + 1 }, (_, j) => j);\n  for (let i = 1; i <= m; i++) {\n    const cur = new Array(n + 1);\n    cur[0] = i;\n    for (let j = 1; j <= n; j++) {\n      if (word1[i - 1] === word2[j - 1]) cur[j] = prev[j - 1];\n      else cur[j] = 1 + Math.min(prev[j], cur[j - 1], prev[j - 1]);\n    }\n    prev = cur;\n  }\n  return prev[n];\n};',
    },
  }),
];
