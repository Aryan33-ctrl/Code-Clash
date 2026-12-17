import { buildProblem } from './helper.js';

export const ARRAYS_STRINGS_PROBLEMS = [
  buildProblem({
    title: 'Running Prefix Sum Queries',
    slug: 'running-prefix-sum',
    category: 'arrays-and-strings',
    difficulty: 'beginner',
    subtopics: ['arrays', 'prefix-sum'],
    statement:
      'Given an integer array `nums` and a list of inclusive index queries `queries[i] = [left, right]`, return an array containing the sum of elements `nums[left] + ... + nums[right]` for each query.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: JSON 2D integer array queries',
    outputFormat: 'JSON integer array of query sums',
    constraints: '1 <= nums.length <= 10^5\n1 <= queries.length <= 10^4\n0 <= left <= right < nums.length',
    timeComplexity: 'O(n + q)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'rangeSumQueries',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'queries', type: 'int[][]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[1,2,3,4,5]\n[[0,2],[1,3],[0,4]]', expectedOutput: '[6,9,15]', explanation: 'Subarray sums: [1+2+3=6, 2+3+4=9, 1+2+3+4+5=15].' },
      { input: '[-2,0,3,-5,2,-1]\n[[0,2],[2,5],[0,5]]', expectedOutput: '[1,-1,-3]', explanation: 'Prefix sums handle negative numbers accurately.' },
    ],
    hiddenTests: [
      { input: '[42]\n[[0,0]]', expectedOutput: '[42]' },
      { input: '[5,-5,5,-5]\n[[0,3],[1,2],[2,3]]', expectedOutput: '[0,0,0]' },
      { input: '[10,20,30]\n[[2,2],[0,0]]', expectedOutput: '[30,10]' },
      { input: '[-1,-2,-3,-4]\n[[0,1],[2,3]]', expectedOutput: '[-3,-7]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var rangeSumQueries = function(nums, queries) {\n  const pref = new Array(nums.length + 1).fill(0);\n  for (let i = 0; i < nums.length; i++) pref[i + 1] = pref[i] + nums[i];\n  return queries.map(([l, r]) => pref[r + 1] - pref[l]);\n};',
    },
  }),

  buildProblem({
    title: 'Two Sum in Sorted Array',
    slug: 'two-sum-sorted',
    category: 'arrays-and-strings',
    difficulty: 'easy',
    subtopics: ['arrays', 'two-pointers'],
    statement:
      'Given a 0-indexed array of integers `nums` sorted in non-decreasing order, find two distinct indices `i < j` such that `nums[i] + nums[j] == target`.\n\nReturn `[i, j]`. You must use `O(1)` extra space.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'JSON array [i, j]',
    constraints: '2 <= nums.length <= 10^5\n-10^9 <= nums[i], target <= 10^9\nExactly one valid solution exists.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'twoSumSorted',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { input: '[2,3,4]\n6', expectedOutput: '[0,2]', explanation: 'nums[0] + nums[2] = 2 + 4 = 6.' },
    ],
    hiddenTests: [
      { input: '[-1,0]\n-1', expectedOutput: '[0,1]' },
      { input: '[1,2,3,4,4,9]\n8', expectedOutput: '[3,4]' },
      { input: '[-10,-3,0,5,12]\n2', expectedOutput: '[0,4]' },
      { input: '[0,0,3,4]\n0', expectedOutput: '[0,1]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var twoSumSorted = function(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l < r) {\n    const s = nums[l] + nums[r];\n    if (s === target) return [l, r];\n    if (s < target) l++; else r--;\n  }\n  return [-1, -1];\n};',
    },
  }),

  buildProblem({
    title: 'Maximum Subarray Sum (Kadane)',
    slug: 'maximum-subarray-kadane',
    category: 'arrays-and-strings',
    difficulty: 'medium',
    subtopics: ['arrays', 'kadane', 'dynamic-programming'],
    statement:
      'Given an integer array `nums`, find the contiguous non-empty subarray with the largest sum and return its sum.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: maximum subarray sum',
    constraints: '1 <= nums.length <= 10^5\n-10^4 <= nums[i] <= 10^4',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'maxSubArray',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[-2,1,-3,4,-1,2,1,-5,4]', expectedOutput: '6', explanation: 'Subarray [4,-1,2,1] has sum 6.' },
      { input: '[5,4,-1,7,8]', expectedOutput: '23', explanation: 'Entire array yields 23.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '1' },
      { input: '[-5,-2,-9,-1]', expectedOutput: '-1' },
      { input: '[0,0,0]', expectedOutput: '0' },
      { input: '[8,-19,5,-4,20]', expectedOutput: '21' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var maxSubArray = function(nums) {\n  let best = nums[0], cur = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n};',
    },
  }),

  buildProblem({
    title: 'Longest Substring Without Repeating Characters',
    slug: 'longest-unique-substring',
    category: 'arrays-and-strings',
    difficulty: 'hard',
    subtopics: ['strings', 'sliding-window', 'hashmap'],
    statement:
      'Given a string `s`, find the length of the longest contiguous substring without duplicate characters.',
    inputFormat: 'Line 1: string s',
    outputFormat: 'Single integer: maximum unique substring length',
    constraints: '0 <= s.length <= 10^5\ns consists of ASCII characters.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(min(n, charset))',
    functionSignature: {
      name: 'lengthOfLongestSubstring',
      params: [{ name: 's', type: 'string' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: 'abcabcbb', expectedOutput: '3', explanation: 'The longest substring without repeating characters is "abc" with length 3.' },
      { input: 'pwwkew', expectedOutput: '3', explanation: '"wke" has length 3.' },
    ],
    hiddenTests: [
      { input: 'bbbbb', expectedOutput: '1' },
      { input: '', expectedOutput: '0', allowEmptyInput: true },
      { input: 'dvdf', expectedOutput: '3' },
      { input: 'anviaj', expectedOutput: '5' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var lengthOfLongestSubstring = function(s) {\n  const last = new Map();\n  let left = 0, best = 0;\n  for (let i = 0; i < s.length; i++) {\n    const ch = s[i];\n    if (last.has(ch) && last.get(ch) >= left) {\n      left = last.get(ch) + 1;\n    }\n    last.set(ch, i);\n    best = Math.max(best, i - left + 1);\n  }\n  return best;\n};',
    },
  }),

  buildProblem({
    title: 'Range Addition via Difference Array',
    slug: 'range-addition-difference-array',
    category: 'arrays-and-strings',
    difficulty: 'advanced',
    subtopics: ['arrays', 'difference-arrays', 'prefix-sum'],
    statement:
      'You are given an integer `length` (initializing an array of `length` zeros) and a list of updates `updates[i] = [startIdx, endIdx, inc]`, meaning add `inc` to every element in `arr[startIdx..endIdx]`.\n\nReturn the final array after applying all updates.',
    inputFormat: 'Line 1: integer length\nLine 2: JSON 2D integer array updates',
    outputFormat: 'JSON integer array of final values',
    constraints: '1 <= length <= 10^5\n0 <= updates.length <= 10^4\n0 <= startIdx <= endIdx < length',
    timeComplexity: 'O(length + updates.length)',
    spaceComplexity: 'O(length)',
    functionSignature: {
      name: 'applyRangeUpdates',
      params: [{ name: 'length', type: 'int' }, { name: 'updates', type: 'int[][]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '5\n[[1,3,2],[2,4,3],[0,2,-2]]', expectedOutput: '[-2,0,3,5,3]', explanation: 'Applying difference array updates yields [-2,0,3,5,3].' },
      { input: '4\n[[0,3,5]]', expectedOutput: '[5,5,5,5]', explanation: 'All 4 elements incremented by 5.' },
    ],
    hiddenTests: [
      { input: '3\n[]', expectedOutput: '[0,0,0]' },
      { input: '1\n[[0,0,10],[0,0,-4]]', expectedOutput: '[6]' },
      { input: '6\n[[0,5,1],[1,4,2],[2,3,3]]', expectedOutput: '[1,3,6,6,3,1]' },
      { input: '5\n[[4,4,9],[0,0,-3]]', expectedOutput: '[-3,0,0,0,9]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var applyRangeUpdates = function(length, updates) {\n  const diff = new Array(length + 1).fill(0);\n  for (const [l, r, v] of updates) {\n    diff[l] += v;\n    diff[r + 1] -= v;\n  }\n  const res = new Array(length);\n  let run = 0;\n  for (let i = 0; i < length; i++) {\n    run += diff[i];\n    res[i] = run;\n  }\n  return res;\n};',
    },
  }),
];
