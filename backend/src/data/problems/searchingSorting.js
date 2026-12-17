import { buildProblem } from './helper.js';

export const SEARCHING_SORTING_PROBLEMS = [
  buildProblem({
    title: 'Classic Binary Search',
    slug: 'classic-binary-search',
    category: 'searching-and-sorting',
    difficulty: 'beginner',
    subtopics: ['binary-search'],
    statement:
      'Given an array of integers `nums` sorted in ascending order and an integer `target`, return the 0-based index of `target` if it exists in `nums`, or `-1` otherwise.\n\nYour algorithm must run in `O(log n)` time.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'Integer index or -1',
    constraints: '1 <= nums.length <= 10^5\nAll integers in nums are unique.',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'binarySearch',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[-1,0,3,5,9,12]\n9', expectedOutput: '4', explanation: '9 is located at index 4.' },
      { input: '[-1,0,3,5,9,12]\n2', expectedOutput: '-1', explanation: '2 does not appear in nums.' },
    ],
    hiddenTests: [
      { input: '[5]\n5', expectedOutput: '0' },
      { input: '[5]\n-5', expectedOutput: '-1' },
      { input: '[1,2,3,4,5]\n1', expectedOutput: '0' },
      { input: '[1,2,3,4,5]\n5', expectedOutput: '4' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var binarySearch = function(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const mid = (l + r) >> 1;\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n};',
    },
  }),

  buildProblem({
    title: 'Search in Rotated Sorted Array',
    slug: 'search-rotated-sorted-array',
    category: 'searching-and-sorting',
    difficulty: 'easy',
    subtopics: ['binary-search'],
    statement:
      'An integer array `nums` of distinct values sorted in ascending order was rotated at an unknown pivot index. Given `nums` after rotation and an integer `target`, return the index of `target` in `nums`, or `-1` if it is not present.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer target',
    outputFormat: 'Integer index or -1',
    constraints: '1 <= nums.length <= 5000\nAll values in nums are unique.',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'searchRotated',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[4,5,6,7,0,1,2]\n0', expectedOutput: '4', explanation: '0 is at index 4.' },
      { input: '[4,5,6,7,0,1,2]\n3', expectedOutput: '-1', explanation: '3 is absent.' },
    ],
    hiddenTests: [
      { input: '[1]\n0', expectedOutput: '-1' },
      { input: '[1]\n1', expectedOutput: '0' },
      { input: '[3,1]\n1', expectedOutput: '1' },
      { input: '[6,7,1,2,3,4,5]\n7', expectedOutput: '1' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var searchRotated = function(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const m = (l + r) >> 1;\n    if (nums[m] === target) return m;\n    if (nums[l] <= nums[m]) {\n      if (target >= nums[l] && target < nums[m]) r = m - 1;\n      else l = m + 1;\n    } else {\n      if (target > nums[m] && target <= nums[r]) l = m + 1;\n      else r = m - 1;\n    }\n  }\n  return -1;\n};',
    },
  }),

  buildProblem({
    title: 'Minimum Shipping Capacity Within D Days',
    slug: 'ship-capacity-binary-search',
    category: 'searching-and-sorting',
    difficulty: 'medium',
    subtopics: ['binary-search-on-answer'],
    statement:
      'A conveyor belt has packages where `weights[i]` is the weight of the `i`-th package. Packages must be shipped in order within `days` days. Each day the ship carries a contiguous prefix of remaining packages whose total weight does not exceed the ship capacity.\n\nReturn the minimum ship capacity required to ship all packages within `days` days.',
    inputFormat: 'Line 1: JSON integer array weights\nLine 2: integer days',
    outputFormat: 'Single integer: minimum required capacity',
    constraints: '1 <= days <= weights.length <= 5 * 10^4\n1 <= weights[i] <= 500',
    timeComplexity: 'O(n log(sum(weights)))',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'shipWithinDays',
      params: [{ name: 'weights', type: 'int[]' }, { name: 'days', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,2,3,4,5,6,7,8,9,10]\n5', expectedOutput: '15', explanation: 'Capacity 15 ships [1..5], [6,7], [8], [9], [10] in 5 days.' },
      { input: '[3,2,2,4,1,4]\n3', expectedOutput: '6', explanation: 'Capacity 6 ships [3,2], [2,4], [1,4] in 3 days.' },
    ],
    hiddenTests: [
      { input: '[1,2,3,1,1]\n4', expectedOutput: '3' },
      { input: '[10]\n1', expectedOutput: '10' },
      { input: '[5,5,5,5]\n2', expectedOutput: '10' },
      { input: '[1,2,3,4,5]\n5', expectedOutput: '5' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var shipWithinDays = function(weights, days) {\n  let lo = Math.max(...weights), hi = weights.reduce((a, b) => a + b, 0);\n  while (lo < hi) {\n    const mid = (lo + hi) >> 1;\n    let need = 1, cur = 0;\n    for (const w of weights) {\n      if (cur + w > mid) { need++; cur = 0; }\n      cur += w;\n    }\n    if (need <= days) hi = mid; else lo = mid + 1;\n  }\n  return lo;\n};',
    },
  }),

  buildProblem({
    title: 'Kth Largest Element via Quickselect',
    slug: 'kth-largest-quickselect',
    category: 'searching-and-sorting',
    difficulty: 'hard',
    subtopics: ['quickselect', 'sorting'],
    statement:
      'Given an integer array `nums` and an integer `k`, return the `k`-th largest element in the array (note: it is the `k`-th largest in sorted order, not the `k`-th distinct element).',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'Single integer: kth largest value',
    constraints: '1 <= k <= nums.length <= 10^5\n-10^4 <= nums[i] <= 10^4',
    timeComplexity: 'O(n) average',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'findKthLargest',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'k', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[3,2,1,5,6,4]\n2', expectedOutput: '5', explanation: 'Sorted descending: [6,5,4,3,2,1], 2nd largest is 5.' },
      { input: '[3,2,3,1,2,4,5,5,6]\n4', expectedOutput: '4', explanation: 'Sorted descending: [6,5,5,4,...], 4th largest is 4.' },
    ],
    hiddenTests: [
      { input: '[1]\n1', expectedOutput: '1' },
      { input: '[-1,-2,-3]\n2', expectedOutput: '-2' },
      { input: '[7,7,7,7]\n3', expectedOutput: '7' },
      { input: '[10,4,2,8,6]\n5', expectedOutput: '2' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var findKthLargest = function(nums, k) {\n  const target = nums.length - k;\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const pivot = nums[(l + r) >> 1];\n    let i = l, lt = l, gt = r;\n    while (i <= gt) {\n      if (nums[i] < pivot) { [nums[lt], nums[i]] = [nums[i], nums[lt]]; lt++; i++; }\n      else if (nums[i] > pivot) { [nums[i], nums[gt]] = [nums[gt], nums[i]]; gt--; }\n      else i++;\n    }\n    if (target < lt) r = lt - 1;\n    else if (target > gt) l = gt + 1;\n    else return nums[target];\n  }\n  return nums[target];\n};',
    },
  }),

  buildProblem({
    title: 'Count Smaller Numbers After Self',
    slug: 'count-smaller-after-self',
    category: 'searching-and-sorting',
    difficulty: 'advanced',
    subtopics: ['sorting', 'custom-comparators'],
    statement:
      'Given an integer array `nums`, return an integer array `counts` where `counts[i]` is the number of smaller elements strictly to the right of `nums[i]`.\n\nUse merge sort inversion counting or a coordinate-compressed Fenwick tree.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON integer array counts',
    constraints: '1 <= nums.length <= 10^5\n-10^4 <= nums[i] <= 10^4',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'countSmallerAfterSelf',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[5,2,6,1]', expectedOutput: '[2,1,1,0]', explanation: 'To the right of 5 are 2 and 1; right of 2 is 1; right of 6 is 1; right of 1 is none.' },
      { input: '[-1,-1]', expectedOutput: '[0,0]', explanation: 'Neither element has a strictly smaller value to its right.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[0]' },
      { input: '[1,2,3,4]', expectedOutput: '[0,0,0,0]' },
      { input: '[4,3,2,1]', expectedOutput: '[3,2,1,0]' },
      { input: '[2,0,1]', expectedOutput: '[2,0,0]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var countSmallerAfterSelf = function(nums) {\n  const n = nums.length;\n  const counts = new Array(n).fill(0);\n  const idx = Array.from({ length: n }, (_, i) => i);\n  const tmp = new Array(n);\n  function sort(l, r) {\n    if (r - l <= 1) return;\n    const m = (l + r) >> 1;\n    sort(l, m); sort(m, r);\n    let i = l, j = m, k = l, rightSmall = 0;\n    while (i < m && j < r) {\n      if (nums[idx[j]] < nums[idx[i]]) {\n        rightSmall++;\n        tmp[k++] = idx[j++];\n      } else {\n        counts[idx[i]] += rightSmall;\n        tmp[k++] = idx[i++];\n      }\n    }\n    while (i < m) { counts[idx[i]] += rightSmall; tmp[k++] = idx[i++]; }\n    while (j < r) tmp[k++] = idx[j++];\n    for (let p = l; p < r; p++) idx[p] = tmp[p];\n  }\n  sort(0, n);\n  return counts;\n};',
    },
  }),
];
