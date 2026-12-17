import { buildProblem } from './helper.js';

export const STACK_QUEUE_PROBLEMS = [
  buildProblem({
    title: 'Valid Balanced Brackets',
    slug: 'valid-balanced-brackets',
    category: 'stack-and-queue',
    difficulty: 'beginner',
    subtopics: ['stack', 'strings'],
    statement:
      'Given a string `s` containing only `(`, `)`, `{`, `}`, `[`, `]`, return `true` if the brackets are properly closed and nested in the correct order, and `false` otherwise.',
    inputFormat: 'Line 1: string s',
    outputFormat: 'Boolean: true or false',
    constraints: '0 <= s.length <= 10^4',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'isValidBrackets',
      params: [{ name: 's', type: 'string' }],
      returnType: 'bool',
    },
    sampleTests: [
      { input: '()[]{}', expectedOutput: 'true', explanation: 'Every opening bracket matches its closing bracket.' },
      { input: '([)]', expectedOutput: 'false', explanation: 'Brackets are interleaved in invalid order.' },
    ],
    hiddenTests: [
      { input: '()', expectedOutput: 'true' },
      { input: '{[]}', expectedOutput: 'true' },
      { input: '((', expectedOutput: 'false' },
      { input: '', expectedOutput: 'true', allowEmptyInput: true },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var isValidBrackets = function(s) {\n  const st = [], map = { ")": "(", "]": "[", "}": "{" };\n  for (const ch of s) {\n    if (ch in map) {\n      if (st.pop() !== map[ch]) return false;\n    } else st.push(ch);\n  }\n  return st.length === 0;\n};',
    },
  }),

  buildProblem({
    title: 'Next Greater Element to the Right',
    slug: 'next-greater-element-right',
    category: 'stack-and-queue',
    difficulty: 'easy',
    subtopics: ['next-greater-element', 'monotonic-stack'],
    statement:
      'Given an integer array `nums`, for each index `i`, find the value of the first element strictly greater than `nums[i]` to its right (`j > i`). If no such element exists, set the answer for `i` to `-1`.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'JSON integer array of next greater elements',
    constraints: '1 <= nums.length <= 10^5\n-10^9 <= nums[i] <= 10^9',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'nextGreaterElements',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[2,1,2,4,3]', expectedOutput: '[4,2,4,-1,-1]', explanation: 'Next greater for 2->4, 1->2, 2->4, 4->-1, 3->-1.' },
      { input: '[4,3,2,1]', expectedOutput: '[-1,-1,-1,-1]', explanation: 'Strictly decreasing array has no next greater elements.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[-1]' },
      { input: '[1,2,3,4]', expectedOutput: '[2,3,4,-1]' },
      { input: '[5,5,5]', expectedOutput: '[-1,-1,-1]' },
      { input: '[1,3,2,4]', expectedOutput: '[3,4,4,-1]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var nextGreaterElements = function(nums) {\n  const res = new Array(nums.length).fill(-1);\n  const st = [];\n  for (let i = 0; i < nums.length; i++) {\n    while (st.length && nums[st[st.length - 1]] < nums[i]) {\n      res[st.pop()] = nums[i];\n    }\n    st.push(i);\n  }\n  return res;\n};',
    },
  }),

  buildProblem({
    title: 'Evaluate Reverse Polish Notation',
    slug: 'evaluate-rpn-expression',
    category: 'stack-and-queue',
    difficulty: 'medium',
    subtopics: ['expression-evaluation', 'stack'],
    statement:
      'You are given an array of strings `tokens` representing an arithmetic expression in Reverse Polish Notation (postfix).\n\nValid operators are `+`, `-`, `*`, and `/`. Division between two integers always truncates toward zero. Return the integer value of the expression.',
    inputFormat: 'Line 1: JSON string array tokens',
    outputFormat: 'Single integer result',
    constraints: '1 <= tokens.length <= 10^4\nExpression is always valid and intermediate values fit in 32-bit signed integers.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'evalRPN',
      params: [{ name: 'tokens', type: 'string[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '["2","1","+","3","*"]', expectedOutput: '9', explanation: '((2 + 1) * 3) = 9.' },
      { input: '["4","13","5","/","+"]', expectedOutput: '6', explanation: '(4 + (13 / 5)) = 4 + 2 = 6.' },
    ],
    hiddenTests: [
      { input: '["10","6","9","3","+","-11","*","/","*","17","+","5","+"]', expectedOutput: '22' },
      { input: '["42"]', expectedOutput: '42' },
      { input: '["-7","2","/"]', expectedOutput: '-3' },
      { input: '["5","3","-"]', expectedOutput: '2' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var evalRPN = function(tokens) {\n  const st = [];\n  for (const t of tokens) {\n    if (t === "+" || t === "-" || t === "*" || t === "/") {\n      const b = st.pop(), a = st.pop();\n      if (t === "+") st.push(a + b);\n      else if (t === "-") st.push(a - b);\n      else if (t === "*") st.push(a * b);\n      else st.push(Math.trunc(a / b));\n    } else st.push(Number(t));\n  }\n  return st[0];\n};',
    },
  }),

  buildProblem({
    title: 'Sliding Window Maximum (Monotonic Deque)',
    slug: 'sliding-window-maximum',
    category: 'stack-and-queue',
    difficulty: 'hard',
    subtopics: ['monotonic-queue', 'deque', 'sliding-window'],
    statement:
      'You are given an integer array `nums` and a sliding window of size `k` moving from left to right by one position at a time. Return an array containing the maximum element in each window.',
    inputFormat: 'Line 1: JSON integer array nums\nLine 2: integer k',
    outputFormat: 'JSON integer array of window maximums',
    constraints: '1 <= k <= nums.length <= 10^5\n-10^4 <= nums[i] <= 10^4',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)',
    functionSignature: {
      name: 'maxSlidingWindow',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'k', type: 'int' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '[1,3,-1,-3,5,3,6,7]\n3', expectedOutput: '[3,3,5,5,6,7]', explanation: 'Window maximums across positions.' },
      { input: '[1]\n1', expectedOutput: '[1]', explanation: 'Single window of size 1.' },
    ],
    hiddenTests: [
      { input: '[9,8,7,6,5]\n2', expectedOutput: '[9,8,7,6]' },
      { input: '[1,2,3,4,5]\n5', expectedOutput: '[5]' },
      { input: '[4,-2]\n2', expectedOutput: '[4]' },
      { input: '[7,2,4]\n2', expectedOutput: '[7,4]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var maxSlidingWindow = function(nums, k) {\n  const dq = [], out = [];\n  let head = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (head < dq.length && dq[head] <= i - k) head++;\n    while (dq.length > head && nums[dq[dq.length - 1]] <= nums[i]) dq.pop();\n    dq.push(i);\n    if (i >= k - 1) out.push(nums[dq[head]]);\n  }\n  return out;\n};',
    },
  }),

  buildProblem({
    title: 'Largest Rectangle in Histogram',
    slug: 'largest-rectangle-histogram',
    category: 'stack-and-queue',
    difficulty: 'advanced',
    subtopics: ['monotonic-stack', 'stack'],
    statement:
      'Given an array of integers `heights` representing the bar heights of a histogram where each bar has width `1`, return the area of the largest rectangle that can be formed within the histogram.',
    inputFormat: 'Line 1: JSON integer array heights',
    outputFormat: 'Single integer: maximum rectangular area',
    constraints: '1 <= heights.length <= 10^5\n0 <= heights[i] <= 10^4',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'largestRectangleArea',
      params: [{ name: 'heights', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[2,1,5,6,2,3]', expectedOutput: '10', explanation: 'Bars of height 5 and 6 form a 2x5 = 10 rectangle.' },
      { input: '[2,4]', expectedOutput: '4', explanation: 'Width 2 * height 2 = 4 (or bar 4 of width 1).' },
    ],
    hiddenTests: [
      { input: '[0]', expectedOutput: '0' },
      { input: '[5,5,5,5]', expectedOutput: '20' },
      { input: '[1,2,3,4,5]', expectedOutput: '9' },
      { input: '[6,2,5,4,5,1,6]', expectedOutput: '12' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var largestRectangleArea = function(heights) {\n  const st = [];\n  let best = 0;\n  for (let i = 0; i <= heights.length; i++) {\n    const h = i === heights.length ? 0 : heights[i];\n    while (st.length && heights[st[st.length - 1]] >= h) {\n      const height = heights[st.pop()];\n      const left = st.length ? st[st.length - 1] : -1;\n      best = Math.max(best, height * (i - left - 1));\n    }\n    st.push(i);\n  }\n  return best;\n};',
    },
  }),
];
