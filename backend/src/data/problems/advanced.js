import { buildProblem } from './helper.js';

export const ADVANCED_PROBLEMS = [
  buildProblem({
    title: 'Single Non-Duplicate via XOR (Bit Manipulation)',
    slug: 'single-number-xor',
    category: 'advanced-topics',
    difficulty: 'beginner',
    subtopics: ['bit-manipulation'],
    statement:
      'Every element in a non-empty integer array `nums` appears twice except for one unique element that appears once.\n\nFind and return that single unique element in `O(n)` time and `O(1)` extra space.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: unique element',
    constraints: '1 <= nums.length <= 3 * 10^4\n-3 * 10^4 <= nums[i] <= 3 * 10^4',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'singleNumber',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[2,2,1]', expectedOutput: '1', explanation: '2 ^ 2 ^ 1 = 1.' },
      { input: '[4,1,2,1,2]', expectedOutput: '4', explanation: 'Pairs cancel via XOR leaving 4.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '1' },
      { input: '[-5,3,-5]', expectedOutput: '3' },
      { input: '[0,99,0]', expectedOutput: '99' },
      { input: '[7,8,9,8,7]', expectedOutput: '9' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var singleNumber = function(nums) {\n  let x = 0;\n  for (const v of nums) x ^= v;\n  return x;\n};',
    },
  }),

  buildProblem({
    title: 'Count Primes up to N (Sieve)',
    slug: 'count-primes-sieve',
    category: 'advanced-topics',
    difficulty: 'easy',
    subtopics: ['number-theory'],
    statement:
      'Given an integer `n`, return the number of prime numbers strictly less than `n` using the Sieve of Eratosthenes.',
    inputFormat: 'Line 1: integer n',
    outputFormat: 'Single integer: count of primes < n',
    constraints: '0 <= n <= 10^6',
    timeComplexity: 'O(n log log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'countPrimes',
      params: [{ name: 'n', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '10', expectedOutput: '4', explanation: 'Primes less than 10 are 2, 3, 5, 7.' },
      { input: '2', expectedOutput: '0', explanation: 'No primes strictly less than 2.' },
    ],
    hiddenTests: [
      { input: '0', expectedOutput: '0' },
      { input: '3', expectedOutput: '1' },
      { input: '100', expectedOutput: '25' },
      { input: '1000', expectedOutput: '168' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var countPrimes = function(n) {\n  if (n <= 2) return 0;\n  const prime = new Uint8Array(n).fill(1);\n  prime[0] = prime[1] = 0;\n  for (let i = 2; i * i < n; i++) {\n    if (prime[i]) for (let j = i * i; j < n; j += i) prime[j] = 0;\n  }\n  let cnt = 0;\n  for (let i = 2; i < n; i++) cnt += prime[i];\n  return cnt;\n};',
    },
  }),

  buildProblem({
    title: 'Trie Prefix Search Batch',
    slug: 'trie-prefix-search-batch',
    category: 'advanced-topics',
    difficulty: 'medium',
    subtopics: ['trie', 'strings'],
    statement:
      'Given a dictionary of `words` and a list of `queries`, where each query `[type, str]` is either `["search", w]` (returns `true` if `w` is an exact word in `words`) or `["prefix", p]` (returns `true` if any word in `words` starts with `p`), return a boolean array of results for all queries.',
    inputFormat: 'Line 1: JSON string array words\nLine 2: JSON 2D string array queries',
    outputFormat: 'JSON string array ("true"/"false") or boolean list — here return int[] 1/0 for exact/prefix match',
    constraints: '1 <= words.length, queries.length <= 10^4\nLowercase English letters only.',
    timeComplexity: 'O(total characters)',
    spaceComplexity: 'O(total characters)',
    functionSignature: {
      name: 'runTrieQueries',
      params: [{ name: 'words', type: 'string[]' }, { name: 'queries', type: 'string[][]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '["apple","app","band"]\n[["search","apple"],["search","ap"],["prefix","ap"],["prefix","bat"]]', expectedOutput: '[1,0,1,0]', explanation: '"apple" is a word (1), "ap" is not (0) but is a prefix (1), "bat" is neither (0).' },
      { input: '["code","coder"]\n[["prefix","code"],["search","coder"]]', expectedOutput: '[1,1]', explanation: 'Both queries match.' },
    ],
    hiddenTests: [
      { input: '["a"]\n[["search","a"],["prefix","a"],["search","b"]]', expectedOutput: '[1,1,0]' },
      { input: '["hello","world"]\n[["prefix","wor"],["search","wor"],["search","world"]]', expectedOutput: '[1,0,1]' },
      { input: '["test"]\n[["prefix","testing"]]', expectedOutput: '[0]' },
      { input: '["trie","tree","try"]\n[["prefix","tr"],["search","tr"],["search","try"]]', expectedOutput: '[1,0,1]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var runTrieQueries = function(words, queries) {\n  const root = { ch: {}, end: false };\n  for (const w of words) {\n    let cur = root;\n    for (const c of w) { if (!cur.ch[c]) cur.ch[c] = { ch: {}, end: false }; cur = cur.ch[c]; }\n    cur.end = true;\n  }\n  return queries.map(([op, s]) => {\n    let cur = root;\n    for (const c of s) { if (!cur.ch[c]) return 0; cur = cur.ch[c]; }\n    return op === "search" ? (cur.end ? 1 : 0) : 1;\n  });\n};',
    },
  }),

  buildProblem({
    title: 'Dynamic Range Sum Updates (Fenwick Tree)',
    slug: 'dynamic-range-sum-fenwick',
    category: 'advanced-topics',
    difficulty: 'hard',
    subtopics: ['fenwick-tree', 'segment-tree'],
    statement:
      'Given an initial integer array `nums` and a list of operations `ops` where each operation `[type, a, b]` is:\n- `[1, idx, newVal]`: update `nums[idx] = newVal`.\n- `[2, left, right]`: query the inclusive sum `nums[left] + ... + nums[right]`.\n\nReturn an array of results for all type-2 queries in order.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: JSON 2D integer array ops',
    outputFormat: 'JSON integer array of type-2 query answers',
    constraints: '1 <= nums.length <= 5 * 10^4\n1 <= ops.length <= 5 * 10^4',
    timeComplexity: 'O((n + q) log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'rangeSumFenwick',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'ops', type: 'int[][]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[1,3,5]\n[[2,0,2],[1,1,2],[2,0,2]]', expectedOutput: '[9,8]', explanation: 'Sum(0..2)=9; update nums[1]=2 -> [1,2,5]; Sum(0..2)=8.' },
      { input: '[2,4,6,8]\n[[2,1,3],[1,2,10],[2,1,3]]', expectedOutput: '[18,22]', explanation: '4+6+8=18; after update 4+10+8=22.' },
    ],
    hiddenTests: [
      { input: '[5]\n[[2,0,0],[1,0,10],[2,0,0]]', expectedOutput: '[5,10]' },
      { input: '[1,2,3,4,5]\n[[1,0,0],[1,4,0],[2,0,4]]', expectedOutput: '[9]' },
      { input: '[0,0,0]\n[[2,0,2],[1,1,7],[2,1,1]]', expectedOutput: '[0,7]' },
      { input: '[-1,-2,3]\n[[2,0,2],[1,0,5],[2,0,1]]', expectedOutput: '[0,3]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var rangeSumFenwick = function(nums, ops) {\n  const n = nums.length;\n  const bit = new Array(n + 1).fill(0);\n  const arr = [...nums];\n  const add = (i, delta) => { for (i++; i <= n; i += i & -i) bit[i] += delta; };\n  const pref = (i) => { let s = 0; for (i++; i > 0; i -= i & -i) s += bit[i]; return s; };\n  for (let i = 0; i < n; i++) add(i, arr[i]);\n  const out = [];\n  for (const [t, a, b] of ops) {\n    if (t === 1) { add(a, b - arr[a]); arr[a] = b; }\n    else out.push(pref(b) - (a > 0 ? pref(a - 1) : 0));\n  }\n  return out;\n};',
    },
  }),

  buildProblem({
    title: 'Modular Combinations nCr mod 10^9+7',
    slug: 'modular-combinations-ncr',
    category: 'advanced-topics',
    difficulty: 'advanced',
    subtopics: ['combinatorics', 'number-theory'],
    statement:
      'Given a list of queries `queries[i] = [n, r]`, compute the binomial coefficient `C(n, r) mod 10^9 + 7` for each query.\n\nIf `r < 0` or `r > n`, the result is `0`. Precompute factorials and modular inverses via Fermat\'s Little Theorem.',
    inputFormat: 'Line 1: JSON 2D integer array queries ([n, r])',
    outputFormat: 'JSON integer array of C(n, r) mod 1000000007',
    constraints: '1 <= queries.length <= 10^4\n0 <= n, r <= 10^5',
    timeComplexity: 'O(maxN + q)',
    spaceComplexity: 'O(maxN)',
    functionSignature: {
      name: 'batchCombinationsMod',
      params: [{ name: 'queries', type: 'int[][]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[[5,2],[10,3],[4,5]]', expectedOutput: '[10,120,0]', explanation: 'C(5,2)=10, C(10,3)=120, C(4,5)=0.' },
      { input: '[[0,0],[6,6],[6,0]]', expectedOutput: '[1,1,1]', explanation: 'Base binomial identities.' },
    ],
    hiddenTests: [
      { input: '[[20,10]]', expectedOutput: '[184756]' },
      { input: '[[100,50]]', expectedOutput: '[538992043]' },
      { input: '[[1000,500]]', expectedOutput: '[159835829]' },
      { input: '[[7,3],[7,4]]', expectedOutput: '[35,35]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var batchCombinationsMod = function(queries) {\n  const MOD = 1000000007n;\n  let maxN = 1;\n  for (const [n] of queries) if (n > maxN) maxN = n;\n  const fact = new Array(maxN + 1);\n  const inv = new Array(maxN + 1);\n  fact[0] = 1n;\n  for (let i = 1; i <= maxN; i++) fact[i] = (fact[i - 1] * BigInt(i)) % MOD;\n  function modPow(a, e) {\n    let r = 1n; a %= MOD;\n    while (e > 0n) { if (e & 1n) r = (r * a) % MOD; a = (a * a) % MOD; e >>= 1n; }\n    return r;\n  }\n  inv[maxN] = modPow(fact[maxN], MOD - 2n);\n  for (let i = maxN - 1; i >= 0; i--) inv[i] = (inv[i + 1] * BigInt(i + 1)) % MOD;\n  return queries.map(([n, r]) => {\n    if (r < 0 || r > n) return 0;\n    return Number((((fact[n] * inv[r]) % MOD) * inv[n - r]) % MOD);\n  });\n};',
    },
  }),
];
