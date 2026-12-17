import { buildProblem } from './helper.js';

export const GREEDY_PROBLEMS = [
  buildProblem({
    title: 'Assign Cookies Maximally',
    slug: 'assign-cookies-greedy',
    category: 'greedy-algorithms',
    difficulty: 'beginner',
    subtopics: ['greedy', 'sorting'],
    statement:
      'You are given greed factors `g` for children and cookie sizes `s`. Child `i` is content if assigned a cookie `j` with `s[j] >= g[i]`. Each child receives at most one cookie.\n\nMaximize the number of content children.',
    inputFormat: 'Line 1: JSON integer array g\nLine 2: JSON integer array s',
    outputFormat: 'Single integer: maximum content children',
    constraints: '1 <= g.length <= 3 * 10^4\n0 <= s.length <= 3 * 10^4',
    timeComplexity: 'O(n log n + m log m)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'findContentChildren',
      params: [{ name: 'g', type: 'int[]' }, { name: 's', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,2,3]\n[1,1]', expectedOutput: '1', explanation: 'Only the child with greed 1 can be satisfied.' },
      { input: '[1,2]\n[1,2,3]', expectedOutput: '2', explanation: 'Both children can be satisfied.' },
    ],
    hiddenTests: [
      { input: '[1,2,3]\n[]', expectedOutput: '0' },
      { input: '[10,9,8,7]\n[5,6,7,8]', expectedOutput: '2' },
      { input: '[1]\n[2]', expectedOutput: '1' },
      { input: '[5,5,5]\n[4,4,4]', expectedOutput: '0' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var findContentChildren = function(g, s) {\n  g.sort((a, b) => a - b); s.sort((a, b) => a - b);\n  let i = 0, j = 0;\n  while (i < g.length && j < s.length) {\n    if (s[j] >= g[i]) i++;\n    j++;\n  }\n  return i;\n};',
    },
  }),

  buildProblem({
    title: 'Activity Selection Maximum Non-Overlapping',
    slug: 'activity-selection-intervals',
    category: 'greedy-algorithms',
    difficulty: 'easy',
    subtopics: ['activity-selection', 'interval-scheduling', 'greedy'],
    statement:
      'Given an array of activities `intervals` where `intervals[i] = [start_i, end_i]`, find the maximum number of mutually non-overlapping activities you can attend. Two intervals `[a, b]` and `[c, d]` do not overlap if `b <= c`.',
    inputFormat: 'Line 1: JSON 2D integer array intervals',
    outputFormat: 'Single integer: maximum non-overlapping activities',
    constraints: '1 <= intervals.length <= 10^5\n0 <= start_i < end_i <= 10^9',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'maxActivities',
      params: [{ name: 'intervals', type: 'int[][]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[[1,2],[2,3],[3,4],[1,3]]', expectedOutput: '3', explanation: 'Select [1,2], [2,3], [3,4].' },
      { input: '[[1,2],[1,2],[1,2]]', expectedOutput: '1', explanation: 'All three overlap; pick one.' },
    ],
    hiddenTests: [
      { input: '[[1,5]]', expectedOutput: '1' },
      { input: '[[1,10],[2,3],[4,5],[6,7]]', expectedOutput: '3' },
      { input: '[[0,2],[1,4],[3,5],[5,7]]', expectedOutput: '3' },
      { input: '[[1,4],[2,5],[3,6]]', expectedOutput: '1' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var maxActivities = function(intervals) {\n  intervals.sort((a, b) => a[1] - b[1]);\n  let count = 0, end = -Infinity;\n  for (const [s, e] of intervals) {\n    if (s >= end) { count++; end = e; }\n  }\n  return count;\n};',
    },
  }),

  buildProblem({
    title: 'Merge Overlapping Intervals',
    slug: 'merge-overlapping-intervals',
    category: 'greedy-algorithms',
    difficulty: 'medium',
    subtopics: ['interval-scheduling', 'sorting', 'greedy'],
    statement:
      'Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals and return an array of the non-overlapping intervals sorted by start time.',
    inputFormat: 'Line 1: JSON 2D integer array intervals',
    outputFormat: 'JSON 2D integer array of merged intervals',
    constraints: '1 <= intervals.length <= 10^4\n0 <= start_i <= end_i <= 10^4',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'mergeIntervals',
      params: [{ name: 'intervals', type: 'int[][]' }],
      returnType: 'int[][]',
    },
    sampleTests: [
      { input: '[[1,3],[2,6],[8,10],[15,18]]', expectedOutput: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] merge into [1,6].' },
      { input: '[[1,4],[4,5]]', expectedOutput: '[[1,5]]', explanation: 'Touching intervals at 4 merge.' },
    ],
    hiddenTests: [
      { input: '[[1,1]]', expectedOutput: '[[1,1]]' },
      { input: '[[1,10],[2,3],[4,5]]', expectedOutput: '[[1,10]]' },
      { input: '[[5,7],[1,3]]', expectedOutput: '[[1,3],[5,7]]' },
      { input: '[[2,3],[4,5],[6,7],[1,10]]', expectedOutput: '[[1,10]]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var mergeIntervals = function(intervals) {\n  intervals.sort((a, b) => a[0] - b[0]);\n  const out = [intervals[0]];\n  for (let i = 1; i < intervals.length; i++) {\n    const last = out[out.length - 1];\n    if (intervals[i][0] <= last[1]) last[1] = Math.max(last[1], intervals[i][1]);\n    else out.push(intervals[i]);\n  }\n  return out;\n};',
    },
  }),

  buildProblem({
    title: 'Job Sequencing with Deadlines',
    slug: 'job-sequencing-deadlines',
    category: 'greedy-algorithms',
    difficulty: 'hard',
    subtopics: ['job-sequencing', 'greedy', 'dsu'],
    statement:
      'You are given `jobs` where `jobs[i] = [deadline, profit]`. Every job takes `1` unit of time, and only one job can run at a time. A job earns its `profit` if it completes on or before its `deadline` (integer slot in `[1, deadline]`).\n\nReturn the maximum total profit achievable.',
    inputFormat: 'Line 1: JSON 2D integer array jobs ([deadline, profit])',
    outputFormat: 'Single integer: maximum profit',
    constraints: '1 <= jobs.length <= 10^4\n1 <= deadline <= jobs.length\n1 <= profit <= 10^5',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'maxJobProfit',
      params: [{ name: 'jobs', type: 'int[][]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[[4,20],[1,10],[1,40],[1,30]]', expectedOutput: '60', explanation: 'Take [1,40] at slot 1 and [4,20] at slot 4 for profit 60.' },
      { input: '[[2,100],[1,19],[2,27],[1,25],[3,15]]', expectedOutput: '142', explanation: 'Take 100 (slot 2), 27 (slot 1), 15 (slot 3) = 142.' },
    ],
    hiddenTests: [
      { input: '[[1,50]]', expectedOutput: '50' },
      { input: '[[1,10],[1,20],[1,30]]', expectedOutput: '30' },
      { input: '[[2,50],[2,60],[2,70]]', expectedOutput: '130' },
      { input: '[[3,5],[3,10],[3,15],[3,20]]', expectedOutput: '45' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var maxJobProfit = function(jobs) {\n  jobs.sort((a, b) => b[1] - a[1]);\n  let maxD = 0;\n  for (const [d] of jobs) if (d > maxD) maxD = d;\n  const parent = Array.from({ length: maxD + 1 }, (_, i) => i);\n  const find = (x) => parent[x] === x ? x : (parent[x] = find(parent[x]));\n  let total = 0;\n  for (const [d, p] of jobs) {\n    const slot = find(Math.min(d, maxD));\n    if (slot > 0) {\n      total += p;\n      parent[slot] = find(slot - 1);\n    }\n  }\n  return total;\n};',
    },
  }),

  buildProblem({
    title: 'Minimum Cost to Merge Stones (Huffman Coding)',
    slug: 'huffman-total-encoding-cost',
    category: 'greedy-algorithms',
    difficulty: 'advanced',
    subtopics: ['huffman-coding', 'greedy', 'priority-queues'],
    statement:
      'Given an array `freqs` of symbol frequencies, build an optimal binary prefix-free Huffman code. The cost of encoding is the sum over all symbols of `freq[i] * code_length[i]` (equivalently, the sum of weights of all internal merges).\n\nReturn the minimum total encoding cost. (If there is only 1 symbol, its code length is `1`, so cost is `freqs[0]`.)',
    inputFormat: 'Line 1: JSON integer array freqs',
    outputFormat: 'Single long integer: minimum weighted path length',
    constraints: '1 <= freqs.length <= 5 * 10^4\n1 <= freqs[i] <= 10^5',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'minHuffmanCost',
      params: [{ name: 'freqs', type: 'int[]' }],
      returnType: 'long',
    },
    sampleTests: [
      { input: '[5,9,12,13,16,45]', expectedOutput: '224', explanation: 'Standard Huffman merge yields total weighted path length 224.' },
      { input: '[4,3,2,6]', expectedOutput: '29', explanation: 'Merge 2+3=5 (5), 4+5=9 (14), 6+9=15 (29).' },
    ],
    hiddenTests: [
      { input: '[10]', expectedOutput: '10' },
      { input: '[1,1]', expectedOutput: '2' },
      { input: '[1,2,3,4,5]', expectedOutput: '33' },
      { input: '[10,10,10,10]', expectedOutput: '80' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var minHuffmanCost = function(freqs) {\n  if (freqs.length === 1) return freqs[0];\n  const h = [];\n  const push = (v) => {\n    h.push(v); let i = h.length - 1;\n    while (i > 0) { const p = (i - 1) >> 1; if (h[p] <= h[i]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; }\n  };\n  const pop = () => {\n    const top = h[0], last = h.pop();\n    if (h.length) {\n      h[0] = last; let i = 0;\n      while (true) {\n        let s = i, l = 2*i+1, r = 2*i+2;\n        if (l < h.length && h[l] < h[s]) s = l;\n        if (r < h.length && h[r] < h[s]) s = r;\n        if (s === i) break; [h[i], h[s]] = [h[s], h[i]]; i = s;\n      }\n    }\n    return top;\n  };\n  for (const f of freqs) push(f);\n  let cost = 0;\n  while (h.length > 1) {\n    const sum = pop() + pop();\n    cost += sum;\n    push(sum);\n  }\n  return cost;\n};',
    },
  }),
];
