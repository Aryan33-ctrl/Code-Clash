import { buildProblem } from './helper.js';

export const RECURSION_BACKTRACKING_PROBLEMS = [
  buildProblem({
    title: 'Generate All Unique Subsets',
    slug: 'generate-unique-subsets',
    category: 'recursion-and-backtracking',
    difficulty: 'beginner',
    subtopics: ['recursion', 'subsets', 'backtracking'],
    statement:
      'Given an integer array `nums` of **unique** elements, return all possible subsets (the power set) in any order without duplicate subsets.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON 2D integer array of all subsets',
    constraints: '1 <= nums.length <= 10\n-10 <= nums[i] <= 10',
    timeComplexity: 'O(n * 2^n)',
    spaceComplexity: 'O(n * 2^n)',
    functionSignature: {
      name: 'allSubsets',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int[][]',
      compareMode: 'unordered_2d_array',
    },
    sampleTests: [
      { input: '[1,2]', expectedOutput: '[[],[1],[2],[1,2]]', explanation: 'Four subsets of [1,2].' },
      { input: '[0]', expectedOutput: '[[],[0]]', explanation: 'Empty subset and [0].' },
    ],
    hiddenTests: [
      { input: '[1,2,3]', expectedOutput: '[[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]' },
      { input: '[-1,5]', expectedOutput: '[[],[-1],[-1,5],[5]]' },
      { input: '[7]', expectedOutput: '[[],[7]]' },
      { input: '[4,9]', expectedOutput: '[[],[4],[4,9],[9]]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var allSubsets = function(nums) {\n  const res = [], cur = [];\n  function dfs(i) {\n    if (i === nums.length) { res.push([...cur]); return; }\n    dfs(i + 1);\n    cur.push(nums[i]);\n    dfs(i + 1);\n    cur.pop();\n  }\n  dfs(0);\n  return res;\n};',
    },
  }),

  buildProblem({
    title: 'All Combinations of Size K',
    slug: 'combinations-size-k',
    category: 'recursion-and-backtracking',
    difficulty: 'easy',
    subtopics: ['combinations', 'backtracking'],
    statement:
      'Given two integers `n` and `k`, return all possible combinations of `k` numbers chosen from the range `[1, n]` in any order.',
    inputFormat: 'Line 1: integer n\nLine 2: integer k',
    outputFormat: 'JSON 2D integer array of combinations',
    constraints: '1 <= k <= n <= 12',
    timeComplexity: 'O(k * C(n, k))',
    spaceComplexity: 'O(k)',
    functionSignature: {
      name: 'combineK',
      params: [{ name: 'n', type: 'int' }, { name: 'k', type: 'int' }],
      returnType: 'int[][]',
      compareMode: 'unordered_2d_array',
    },
    sampleTests: [
      { input: '4\n2', expectedOutput: '[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]', explanation: 'C(4,2) = 6 combinations.' },
      { input: '1\n1', expectedOutput: '[[1]]', explanation: 'Only [1].' },
    ],
    hiddenTests: [
      { input: '3\n3', expectedOutput: '[[1,2,3]]' },
      { input: '3\n1', expectedOutput: '[[1],[2],[3]]' },
      { input: '4\n3', expectedOutput: '[[1,2,3],[1,2,4],[1,3,4],[2,3,4]]' },
      { input: '2\n1', expectedOutput: '[[1],[2]]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var combineK = function(n, k) {\n  const res = [], cur = [];\n  function dfs(start) {\n    if (cur.length === k) { res.push([...cur]); return; }\n    for (let x = start; x <= n - (k - cur.length) + 1; x++) {\n      cur.push(x); dfs(x + 1); cur.pop();\n    }\n  }\n  dfs(1);\n  return res;\n};',
    },
  }),

  buildProblem({
    title: 'Generate All Permutations',
    slug: 'generate-all-permutations',
    category: 'recursion-and-backtracking',
    difficulty: 'medium',
    subtopics: ['permutations', 'backtracking'],
    statement:
      'Given an array `nums` of **distinct** integers, return all possible permutations in any order.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON 2D integer array of permutations',
    constraints: '1 <= nums.length <= 7\n-10 <= nums[i] <= 10',
    timeComplexity: 'O(n * n!)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'permuteDistinct',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int[][]',
      compareMode: 'unordered_2d_array',
    },
    sampleTests: [
      { input: '[1,2,3]', expectedOutput: '[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]', explanation: '3! = 6 permutations.' },
      { input: '[0,1]', expectedOutput: '[[0,1],[1,0]]', explanation: '2! = 2 permutations.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[[1]]' },
      { input: '[-1,1]', expectedOutput: '[[-1,1],[1,-1]]' },
      { input: '[5,2]', expectedOutput: '[[5,2],[2,5]]' },
      { input: '[1,2,4]', expectedOutput: '[[1,2,4],[1,4,2],[2,1,4],[2,4,1],[4,1,2],[4,2,1]]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var permuteDistinct = function(nums) {\n  const res = [], used = new Array(nums.length).fill(false), cur = [];\n  function dfs() {\n    if (cur.length === nums.length) { res.push([...cur]); return; }\n    for (let i = 0; i < nums.length; i++) {\n      if (used[i]) continue;\n      used[i] = true; cur.push(nums[i]); dfs(); cur.pop(); used[i] = false;\n    }\n  }\n  dfs();\n  return res;\n};',
    },
  }),

  buildProblem({
    title: 'Rat in a Maze Path Count',
    slug: 'rat-in-maze-paths',
    category: 'recursion-and-backtracking',
    difficulty: 'hard',
    subtopics: ['rat-in-a-maze', 'backtracking'],
    statement:
      'Consider a rat placed at `(0, 0)` in an `n x n` binary grid `maze` where `1` indicates an open cell and `0` indicates a blocked wall. The rat can move Up, Down, Left, or Right to adjacent open cells without revisiting any cell on the current path.\n\nReturn the total number of distinct simple paths from `(0, 0)` to `(n - 1, n - 1)`.',
    inputFormat: 'Line 1: JSON 2D integer grid maze',
    outputFormat: 'Single integer: number of valid paths',
    constraints: '1 <= n <= 6\nmaze[i][j] is 0 or 1',
    timeComplexity: 'O(4^(n^2))',
    spaceComplexity: 'O(n^2)',
    functionSignature: {
      name: 'countMazePaths',
      params: [{ name: 'maze', type: 'int[][]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[[1,0,0,0],[1,1,0,1],[1,1,0,0],[0,1,1,1]]', expectedOutput: '2', explanation: 'Paths DDRDRR and DRDDRR reach (3,3).' },
      { input: '[[1,0],[0,1]]', expectedOutput: '0', explanation: 'Destination is unreachable.' },
    ],
    hiddenTests: [
      { input: '[[1]]', expectedOutput: '1' },
      { input: '[[0,1],[1,1]]', expectedOutput: '0' },
      { input: '[[1,1],[1,1]]', expectedOutput: '2' },
      { input: '[[1,1,1],[1,1,1],[1,1,1]]', expectedOutput: '12' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var countMazePaths = function(maze) {\n  const n = maze.length;\n  if (!n || maze[0][0] === 0 || maze[n - 1][n - 1] === 0) return 0;\n  const vis = Array.from({ length: n }, () => new Array(n).fill(false));\n  let ans = 0;\n  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];\n  function dfs(r, c) {\n    if (r === n - 1 && c === n - 1) { ans++; return; }\n    vis[r][c] = true;\n    for (const [dr, dc] of dirs) {\n      const nr = r + dr, nc = c + dc;\n      if (nr >= 0 && nr < n && nc >= 0 && nc < n && maze[nr][nc] === 1 && !vis[nr][nc]) {\n        dfs(nr, nc);\n      }\n    }\n    vis[r][c] = false;\n  }\n  dfs(0, 0);\n  return ans;\n};',
    },
  }),

  buildProblem({
    title: 'N-Queens Distinct Solutions Count',
    slug: 'n-queens-solutions-count',
    category: 'recursion-and-backtracking',
    difficulty: 'advanced',
    subtopics: ['n-queens', 'backtracking'],
    statement:
      'The `n`-queens puzzle asks how many distinct ways `n` queens can be placed on an `n x n` chessboard so that no two queens attack each other (same row, column, or diagonal).\n\nGiven an integer `n`, return the number of distinct solutions.',
    inputFormat: 'Line 1: integer n',
    outputFormat: 'Single integer: number of valid N-Queens placements',
    constraints: '1 <= n <= 12',
    timeComplexity: 'O(n!)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'totalNQueens',
      params: [{ name: 'n', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '4', expectedOutput: '2', explanation: 'There are 2 distinct solutions for 4-queens.' },
      { input: '1', expectedOutput: '1', explanation: 'Trivial 1x1 board has 1 solution.' },
    ],
    hiddenTests: [
      { input: '2', expectedOutput: '0' },
      { input: '3', expectedOutput: '0' },
      { input: '8', expectedOutput: '92' },
      { input: '9', expectedOutput: '352' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var totalNQueens = function(n) {\n  let ans = 0;\n  const full = (1 << n) - 1;\n  function dfs(cols, d1, d2) {\n    if (cols === full) { ans++; return; }\n    let avail = full & ~(cols | d1 | d2);\n    while (avail) {\n      const bit = avail & -avail;\n      avail ^= bit;\n      dfs(cols | bit, (d1 | bit) << 1, (d2 | bit) >> 1);\n    }\n  }\n  dfs(0, 0, 0);\n  return ans;\n};',
    },
  }),
];
