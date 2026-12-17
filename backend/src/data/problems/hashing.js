import { buildProblem } from './helper.js';

export const HASHING_PROBLEMS = [
  buildProblem({
    title: 'Contains Duplicate Element',
    slug: 'contains-duplicate-hashset',
    category: 'hashing',
    difficulty: 'beginner',
    subtopics: ['hashset'],
    statement:
      'Given an integer array `nums`, return `true` if any value appears at least twice in the array, and `false` if every element is distinct.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Boolean: true or false',
    constraints: '1 <= nums.length <= 10^5\n-10^9 <= nums[i] <= 10^9',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'containsDuplicate',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'bool',
    },
    sampleTests: [
      { input: '[1,2,3,1]', expectedOutput: 'true', explanation: '1 appears twice.' },
      { input: '[1,2,3,4]', expectedOutput: 'false', explanation: 'All elements are distinct.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: 'false' },
      { input: '[0,0]', expectedOutput: 'true' },
      { input: '[-1,-2,-3,-1]', expectedOutput: 'true' },
      { input: '[10,20,30,40,50]', expectedOutput: 'false' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var containsDuplicate = function(nums) {\n  return new Set(nums).size !== nums.length;\n};',
    },
  }),

  buildProblem({
    title: 'Two Sum via HashMap',
    slug: 'two-sum-hashmap',
    category: 'hashing',
    difficulty: 'easy',
    subtopics: ['hashmap', 'arrays'],
    statement:
      'Given an array of integers `nums` and an integer `target`, return indices of the two distinct numbers such that they add up to `target`.\n\nEach input has exactly one solution, and you may not use the same element twice.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'JSON array of two indices',
    constraints: '2 <= nums.length <= 10^4\n-10^9 <= nums[i], target <= 10^9',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'twoSum',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }],
      returnType: 'int[]',
      compareMode: 'unordered_array',
    },
    sampleTests: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { input: '[3,2,4]\n6', expectedOutput: '[1,2]', explanation: 'nums[1] + nums[2] = 2 + 4 = 6.' },
    ],
    hiddenTests: [
      { input: '[3,3]\n6', expectedOutput: '[0,1]' },
      { input: '[1,5,3,7,2]\n9', expectedOutput: '[3,4]' },
      { input: '[0,4,3,0]\n0', expectedOutput: '[0,3]' },
      { input: '[-3,4,3,90]\n0', expectedOutput: '[0,2]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var twoSum = function(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n};',
    },
  }),

  buildProblem({
    title: 'Subarray Sum Equals K',
    slug: 'subarray-sum-equals-k',
    category: 'hashing',
    difficulty: 'medium',
    subtopics: ['subarray-hashing', 'hashmap', 'prefix-sum'],
    statement:
      'Given an array of integers `nums` (which may contain negative numbers and zeros) and an integer `k`, return the total number of contiguous subarrays whose sum equals `k`.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'Single integer: count of subarrays',
    constraints: '1 <= nums.length <= 2 * 10^4\n-1000 <= nums[i] <= 1000\n-10^7 <= k <= 10^7',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'subarraySumEqualsK',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'k', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,1,1]\n2', expectedOutput: '2', explanation: 'Subarrays [1,1] at indices (0,1) and (1,2) sum to 2.' },
      { input: '[1,2,3]\n3', expectedOutput: '2', explanation: '[1,2] and [3] both sum to 3.' },
    ],
    hiddenTests: [
      { input: '[1,-1,0]\n0', expectedOutput: '3' },
      { input: '[3,4,7,2,-3,1,4,2]\n7', expectedOutput: '4' },
      { input: '[0,0,0]\n0', expectedOutput: '6' },
      { input: '[5]\n5', expectedOutput: '1' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var subarraySumEqualsK = function(nums, k) {\n  const freq = new Map([[0, 1]]);\n  let sum = 0, ans = 0;\n  for (const x of nums) {\n    sum += x;\n    ans += freq.get(sum - k) || 0;\n    freq.set(sum, (freq.get(sum) || 0) + 1);\n  }\n  return ans;\n};',
    },
  }),

  buildProblem({
    title: 'Longest Consecutive Sequence',
    slug: 'longest-consecutive-sequence',
    category: 'hashing',
    difficulty: 'hard',
    subtopics: ['hashset', 'arrays'],
    statement:
      'Given an unsorted array of integers `nums`, return the length of the longest consecutive integers sequence.\n\nYou must write an algorithm that runs in `O(n)` average time.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: longest consecutive length',
    constraints: '0 <= nums.length <= 10^5\n-10^9 <= nums[i] <= 10^9',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'longestConsecutive',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[100,4,200,1,3,2]', expectedOutput: '4', explanation: 'The consecutive sequence is [1,2,3,4], length 4.' },
      { input: '[0,3,7,2,5,8,4,6,0,1]', expectedOutput: '9', explanation: '0..8 has length 9.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '0' },
      { input: '[42]', expectedOutput: '1' },
      { input: '[1,2,0,1]', expectedOutput: '3' },
      { input: '[-2,-1,0,1,5,6]', expectedOutput: '4' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var longestConsecutive = function(nums) {\n  const set = new Set(nums);\n  let best = 0;\n  for (const x of set) {\n    if (!set.has(x - 1)) {\n      let cur = x, len = 1;\n      while (set.has(cur + 1)) { cur++; len++; }\n      if (len > best) best = len;\n    }\n  }\n  return best;\n};',
    },
  }),

  buildProblem({
    title: 'Count Subarrays with K Distinct Integers',
    slug: 'subarrays-k-distinct',
    category: 'hashing',
    difficulty: 'advanced',
    subtopics: ['frequency-counting', 'sliding-window', 'hashmap'],
    statement:
      'Given an integer array `nums` and a positive integer `k`, return the number of contiguous subarrays that contain **exact** `k` distinct integers.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'Single integer: number of good subarrays',
    constraints: '1 <= nums.length <= 2 * 10^4\n1 <= nums[i], k <= nums.length',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)',
    functionSignature: {
      name: 'subarraysWithKDistinct',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'k', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,2,1,2,3]\n2', expectedOutput: '7', explanation: '[1,2], [2,1], [1,2], [2,3], [1,2,1], [2,1,2], [1,2,1,2].' },
      { input: '[1,2,1,3,4]\n3', expectedOutput: '3', explanation: '[1,2,1,3], [2,1,3], [1,3,4].' },
    ],
    hiddenTests: [
      { input: '[1,1,1,1]\n1', expectedOutput: '10' },
      { input: '[1,1,1,1]\n2', expectedOutput: '0' },
      { input: '[1]\n1', expectedOutput: '1' },
      { input: '[2,1,1,1,2]\n1', expectedOutput: '8' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var subarraysWithKDistinct = function(nums, k) {\n  function atMost(limit) {\n    if (limit <= 0) return 0;\n    const cnt = new Map();\n    let l = 0, ans = 0;\n    for (let r = 0; r < nums.length; r++) {\n      cnt.set(nums[r], (cnt.get(nums[r]) || 0) + 1);\n      while (cnt.size > limit) {\n        const v = cnt.get(nums[l]) - 1;\n        if (v === 0) cnt.delete(nums[l]); else cnt.set(nums[l], v);\n        l++;\n      }\n      ans += r - l + 1;\n    }\n    return ans;\n  }\n  return atMost(k) - atMost(k - 1);\n};',
    },
  }),
];
