import { buildProblem } from './helper.js';

export const HEAPS_PROBLEMS = [
  buildProblem({
    title: 'Last Stone Weight Simulation',
    slug: 'last-stone-weight-heap',
    category: 'heaps',
    difficulty: 'beginner',
    subtopics: ['priority-queues', 'heaps'],
    statement:
      'You are given an array of positive integers `stones` representing stone weights. On each turn, choose the two heaviest stones `x <= y` and smash them together:\n- If `x == y`, both are destroyed.\n- If `x != y`, the stone of weight `x` is destroyed and the other now has weight `y - x`.\n\nReturn the weight of the last remaining stone (or `0` if none remain).',
    inputFormat: 'Line 1: JSON integer array stones',
    outputFormat: 'Single integer: last remaining weight or 0',
    constraints: '1 <= stones.length <= 1000\n1 <= stones[i] <= 10^4',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'lastStoneWeight',
      params: [{ name: 'stones', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[2,7,4,1,8,1]', expectedOutput: '1', explanation: '8 & 7 -> 1; 4 & 2 -> 2; 2 & 1 -> 1; 1 & 1 -> 0; remaining 1.' },
      { input: '[1]', expectedOutput: '1', explanation: 'Single stone remains with weight 1.' },
    ],
    hiddenTests: [
      { input: '[2,2]', expectedOutput: '0' },
      { input: '[10,4,2,10]', expectedOutput: '2' },
      { input: '[3,7,2]', expectedOutput: '2' },
      { input: '[9,3,2,10]', expectedOutput: '0' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var lastStoneWeight = function(stones) {\n  const h = [];\n  const push = (v) => {\n    h.push(v);\n    let i = h.length - 1;\n    while (i > 0) { const p = (i - 1) >> 1; if (h[p] >= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; }\n  };\n  const pop = () => {\n    const top = h[0], last = h.pop();\n    if (h.length) {\n      h[0] = last;\n      let i = 0;\n      while (true) {\n        let b = i, l = 2 * i + 1, r = 2 * i + 2;\n        if (l < h.length && h[l] > h[b]) b = l;\n        if (r < h.length && h[r] > h[b]) b = r;\n        if (b === i) break;\n        [h[i], h[b]] = [h[b], h[i]]; i = b;\n      }\n    }\n    return top;\n  };\n  for (const s of stones) push(s);\n  while (h.length > 1) {\n    const y = pop(), x = pop();\n    if (y !== x) push(y - x);\n  }\n  return h.length ? h[0] : 0;\n};',
    },
  }),

  buildProblem({
    title: 'K Closest Points to Origin',
    slug: 'k-closest-points-origin',
    category: 'heaps',
    difficulty: 'easy',
    subtopics: ['top-k', 'priority-queues'],
    statement:
      'Given an array of `points` where `points[i] = [x, y]` and an integer `k`, return the `k` closest points to the origin `(0, 0)` by Euclidean distance.\n\nYou may return the answer in any order; the `k` closest points are guaranteed to be unique.',
    inputFormat: 'Line 1: JSON 2D integer array points\nLine 2: integer k',
    outputFormat: 'JSON 2D integer array of k points',
    constraints: '1 <= k <= points.length <= 10^4\n-10^4 <= x, y <= 10^4',
    timeComplexity: 'O(n log k)',
    spaceComplexity: 'O(k)',
    functionSignature: {
      name: 'kClosestPoints',
      params: [{ name: 'points', type: 'int[][]' }, { name: 'k', type: 'int' }],
      returnType: 'int[][]',
      compareMode: 'unordered_2d_array',
    },
    sampleTests: [
      { input: '[[1,3],[-2,2]]\n1', expectedOutput: '[[-2,2]]', explanation: '(-2)^2+2^2=8 < 1^2+3^2=10.' },
      { input: '[[3,3],[5,-1],[-2,4]]\n2', expectedOutput: '[[3,3],[-2,4]]', explanation: 'Distances squared: 18, 26, 20.' },
    ],
    hiddenTests: [
      { input: '[[0,1],[1,0]]\n2', expectedOutput: '[[0,1],[1,0]]' },
      { input: '[[2,2],[1,1],[3,3]]\n1', expectedOutput: '[[1,1]]' },
      { input: '[[-5,4],[-6,-5],[4,6]]\n2', expectedOutput: '[[-5,4],[4,6]]' },
      { input: '[[1,2]]\n1', expectedOutput: '[[1,2]]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var kClosestPoints = function(points, k) {\n  return [...points].sort((a, b) => (a[0]*a[0]+a[1]*a[1]) - (b[0]*b[0]+b[1]*b[1])).slice(0, k);\n};',
    },
  }),

  buildProblem({
    title: 'Top K Frequent Elements',
    slug: 'top-k-frequent-elements',
    category: 'heaps',
    difficulty: 'medium',
    subtopics: ['top-k', 'priority-queues', 'frequency-counting'],
    statement:
      'Given an integer array `nums` and an integer `k`, return the `k` most frequent elements in any order.\n\nYour algorithm\'s time complexity must be better than `O(n log n)`.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'JSON integer array of k most frequent elements',
    constraints: '1 <= nums.length <= 10^5\n1 <= k <= number of unique elements',
    timeComplexity: 'O(n log k)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'topKFrequent',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'k', type: 'int' }],
      returnType: 'int[]',
      compareMode: 'unordered_array',
    },
    sampleTests: [
      { input: '[1,1,1,2,2,3]\n2', expectedOutput: '[1,2]', explanation: '1 appears 3 times, 2 appears 2 times.' },
      { input: '[1]\n1', expectedOutput: '[1]', explanation: 'Only element 1.' },
    ],
    hiddenTests: [
      { input: '[4,1,-1,2,-1,2,3]\n2', expectedOutput: '[-1,2]' },
      { input: '[5,5,5,5]\n1', expectedOutput: '[5]' },
      { input: '[1,2,3,1,2,1]\n1', expectedOutput: '[1]' },
      { input: '[10,20,30,10,20,10]\n3', expectedOutput: '[10,20,30]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var topKFrequent = function(nums, k) {\n  const freq = new Map();\n  for (const x of nums) freq.set(x, (freq.get(x) || 0) + 1);\n  const buckets = Array.from({ length: nums.length + 1 }, () => []);\n  for (const [val, cnt] of freq.entries()) buckets[cnt].push(val);\n  const out = [];\n  for (let c = buckets.length - 1; c >= 0 && out.length < k; c--) {\n    for (const val of buckets[c]) {\n      out.push(val);\n      if (out.length === k) break;\n    }\n  }\n  return out;\n};',
    },
  }),

  buildProblem({
    title: 'K-Way Merge of Sorted Arrays',
    slug: 'k-way-merge-sorted-arrays',
    category: 'heaps',
    difficulty: 'hard',
    subtopics: ['k-way-merge', 'priority-queues'],
    statement:
      'Given `k` sorted integer arrays `lists`, merge all of them into one single sorted integer array and return it.\n\nUse a min-heap of size `k` for `O(N log k)` complexity where `N` is the total number of elements.',
    inputFormat: 'Line 1: JSON 2D array of sorted integer lists',
    outputFormat: 'JSON sorted integer array',
    constraints: '0 <= lists.length <= 10^4\n0 <= total elements <= 10^5',
    timeComplexity: 'O(N log k)',
    spaceComplexity: 'O(k + N)',
    functionSignature: {
      name: 'mergeKSortedArrays',
      params: [{ name: 'lists', type: 'int[][]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[[1,4,5],[1,3,4],[2,6]]', expectedOutput: '[1,1,2,3,4,4,5,6]', explanation: 'All three sorted lists merged.' },
      { input: '[[],[1,2],[]]', expectedOutput: '[1,2]', explanation: 'Empty lists are skipped cleanly.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '[]' },
      { input: '[[-5,0,5],[-3,2,4]]', expectedOutput: '[-5,-3,0,2,4,5]' },
      { input: '[[1],[2],[3]]', expectedOutput: '[1,2,3]' },
      { input: '[[1,1,1],[1,1]]', expectedOutput: '[1,1,1,1,1]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var mergeKSortedArrays = function(lists) {\n  const h = [];\n  const push = (item) => {\n    h.push(item); let i = h.length - 1;\n    while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; }\n  };\n  const pop = () => {\n    const top = h[0], last = h.pop();\n    if (h.length) {\n      h[0] = last; let i = 0;\n      while (true) {\n        let s = i, l = 2*i+1, r = 2*i+2;\n        if (l < h.length && h[l][0] < h[s][0]) s = l;\n        if (r < h.length && h[r][0] < h[s][0]) s = r;\n        if (s === i) break; [h[i], h[s]] = [h[s], h[i]]; i = s;\n      }\n    }\n    return top;\n  };\n  for (let i = 0; i < lists.length; i++) {\n    if (lists[i].length > 0) push([lists[i][0], i, 0]);\n  }\n  const out = [];\n  while (h.length) {\n    const [val, li, idx] = pop();\n    out.push(val);\n    if (idx + 1 < lists[li].length) push([lists[li][idx + 1], li, idx + 1]);\n  }\n  return out;\n};',
    },
  }),

  buildProblem({
    title: 'Running Median of Integer Stream',
    slug: 'running-median-stream',
    category: 'heaps',
    difficulty: 'advanced',
    subtopics: ['median-data-stream', 'priority-queues'],
    statement:
      'Given an integer stream `nums`, compute the running median after each element `nums[i]` is inserted. Return an array of medians as floating-point numbers.\n\nIf the current count is even, the median is the average of the two middle values. Maintain two heaps (max-heap for lower half, min-heap for upper half) in `O(n log n)` total time.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON double array of running medians',
    constraints: '1 <= nums.length <= 5 * 10^4\n-10^5 <= nums[i] <= 10^5',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'runningMedians',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'double[]',
      compareMode: 'float_1e5',
    },
    sampleTests: [
      { input: '[5,15,1,3]', expectedOutput: '[5,10,5,4]', explanation: '[5]->5; [5,15]->10; [1,5,15]->5; [1,3,5,15]->4.' },
      { input: '[2,3,4]', expectedOutput: '[2,2.5,3]', explanation: 'Running medians of [2], [2,3], [2,3,4].' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[1]' },
      { input: '[1,2]', expectedOutput: '[1,1.5]' },
      { input: '[-1,-2,-3,-4]', expectedOutput: '[-1,-1.5,-2,-2.5]' },
      { input: '[10,20,30,40,50]', expectedOutput: '[10,15,20,25,30]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var runningMedians = function(nums) {\n  const lo = [], hi = [];\n  const pushHeap = (h, v, cmp) => {\n    h.push(v); let i = h.length - 1;\n    while (i > 0) { const p = (i - 1) >> 1; if (cmp(h[p], h[i]) <= 0) break; [h[p], h[i]] = [h[i], h[p]]; i = p; }\n  };\n  const popHeap = (h, cmp) => {\n    const top = h[0], last = h.pop();\n    if (h.length) {\n      h[0] = last; let i = 0;\n      while (true) {\n        let b = i, l = 2*i+1, r = 2*i+2;\n        if (l < h.length && cmp(h[l], h[b]) < 0) b = l;\n        if (r < h.length && cmp(h[r], h[b]) < 0) b = r;\n        if (b === i) break; [h[i], h[b]] = [h[b], h[i]]; i = b;\n      }\n    }\n    return top;\n  };\n  const maxCmp = (a, b) => b - a, minCmp = (a, b) => a - b;\n  const res = [];\n  for (const x of nums) {\n    pushHeap(lo, x, maxCmp);\n    pushHeap(hi, popHeap(lo, maxCmp), minCmp);\n    if (hi.length > lo.length) pushHeap(lo, popHeap(hi, minCmp), maxCmp);\n    res.push(lo.length > hi.length ? lo[0] : (lo[0] + hi[0]) / 2);\n  }\n  return res;\n};',
    },
  }),
];
