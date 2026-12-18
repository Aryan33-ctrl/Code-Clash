import { buildProblem } from './helper.js';

const define = (p) => {
  const params = p.params.map(([name, type]) => ({ name, type }));
  const inputFormat = p.inputFormat || params.map((x, i) => `Line ${i + 1}: ${x.type} ${x.name}`).join('\n');
  const cases = p.cases.map(([input, expectedOutput], i) => ({
    input,
    expectedOutput,
    ...(i < 2 ? { explanation: `This case demonstrates ${p.topic}.` } : {}),
  }));
  return buildProblem({
    title: p.title,
    slug: p.slug,
    category: p.category,
    topics: [p.section || SECTION_TOPICS[p.category]],
    difficulty: p.difficulty,
    subtopics: p.subtopics,
    statement: p.statement,
    inputFormat,
    outputFormat: p.outputFormat || `Return the ${p.result || 'requested result'} as ${p.returnType}.`,
    constraints: p.constraints,
    timeComplexity: p.time,
    spaceComplexity: p.space,
    functionSignature: {
      name: p.name,
      params,
      returnType: p.returnType,
      ...(p.compareMode ? { compareMode: p.compareMode } : {}),
    },
    sampleTests: cases.slice(0, 2),
    hiddenTests: cases.slice(2),
    referenceSolution: { language: 'javascript', code: `${p.tree ? TREE_HELPERS : ''}${p.code}` },
  });
};

const S = 'stack-and-queue';
const R = 'recursion-and-backtracking';
const T = 'trees';
const G = 'graphs';
const B = 'trees';
const H = 'heaps';
const SECTION_TOPICS = {
  [S]: 'stack-and-queue',
  [R]: 'recursion-and-backtracking',
  [T]: 'binary-trees',
  [H]: 'binary-search-tree-and-heaps',
  [G]: 'graphs',
};
const TREE_HELPERS = `function _buildTree(a) {
  if (!a.length || a[0] == null) return null;
  const root = { val: a[0], left: null, right: null }, q = [root];
  let i = 1;
  for (let h = 0; h < q.length && i < a.length; h++) {
    const node = q[h];
    if (i < a.length && a[i] != null) { node.left = { val: a[i], left: null, right: null }; q.push(node.left); }
    i++;
    if (i < a.length && a[i] != null) { node.right = { val: a[i], left: null, right: null }; q.push(node.right); }
    i++;
  }
  return root;
}
function _treeArray(root) {
  if (!root) return [];
  const q = [root], out = [];
  for (let i = 0; i < q.length; i++) {
    const n = q[i];
    out.push(n ? n.val : null);
    if (n) q.push(n.left, n.right);
  }
  while (out.length && out[out.length - 1] == null) out.pop();
  return out;
}
`;

export const REQUESTED_BATCH_TWO = [
  define({
    title: 'Valid Parentheses', slug: 'requested-valid-parentheses', category: S, difficulty: 'easy',
    topic: 'matching delimiters', subtopics: ['stack', 'strings'],
    statement: 'Given a string containing only the bracket characters `()[]{}`, decide whether every opening bracket is closed by the same kind of bracket and the pairs are properly nested. The empty string is valid.',
    name: 'isValidParentheses', params: [['s', 'string']], returnType: 'bool',
    constraints: '0 <= s.length <= 100000; s contains only ()[]{}.',
    time: 'O(n)', space: 'O(n)',
    cases: [['()[]{}', 'true'], ['([{}])', 'true'], ['(]', 'false'], ['([)]', 'false'], ['{[]}', 'true'], ['', 'true']],
    code: `var isValidParentheses = function(s) {
  const st = [], match = { ')': '(', ']': '[', '}': '{' };
  for (const ch of s) {
    if (match[ch]) { if (st.pop() !== match[ch]) return false; }
    else st.push(ch);
  }
  return st.length === 0;
};`,
  }),
  define({
    title: 'Implement Queue Using Stacks', slug: 'requested-queue-using-stacks', category: S, difficulty: 'easy',
    topic: 'queue simulation', subtopics: ['stack', 'queue', 'amortized-analysis'],
    statement: 'Implement a first-in-first-out queue using two stacks. The input is a sequence of operations: `push` with a value, `pop`, `peek`, or `empty`. Return the outputs of `pop`, `peek`, and `empty` operations in order; an empty queue is never popped or peeked.',
    name: 'queueUsingStacks', params: [['operations', 'string[][]']], returnType: 'string[]',
    constraints: '1 <= operations.length <= 10000; values are integers; operations are valid.',
    time: 'O(1) amortized per operation', space: 'O(n)',
    cases: [
      ['[["push",1],["push",2],["peek"],["pop"],["empty"]]', '["1","1","false"]'],
      ['[["push",4],["pop"],["empty"]]', '["4","true"]'],
      ['[["push",-2],["push",9],["pop"],["peek"]]', '["-2","9"]'],
      ['[["push",3],["push",3],["pop"],["pop"]]', '["3","3"]'],
      ['[["push",8],["empty"],["peek"]]', '["false","8"]'],
      ['[["push",5],["push",6],["pop"],["push",7],["peek"]]', '["5","6"]'],
    ],
    code: `var queueUsingStacks = function(operations) {
  const input = [], output = [], answer = [];
  const move = () => { if (!output.length) while (input.length) output.push(input.pop()); };
  for (const [op, value] of operations) {
    if (op === 'push') input.push(value);
    else if (op === 'pop') { move(); answer.push(String(output.pop())); }
    else if (op === 'peek') { move(); answer.push(String(output[output.length - 1])); }
    else answer.push(String(input.length === 0 && output.length === 0));
  }
  return answer;
};`,
  }),
  define({
    title: 'Implement Stack Using Queues', slug: 'requested-stack-using-queues', category: S, difficulty: 'easy',
    topic: 'stack simulation', subtopics: ['queue', 'stack'],
    statement: 'Implement a last-in-first-out stack using queue operations. Process `push` (with an integer), `pop`, `top`, and `empty` commands and return the results of all commands except `push`, in order. Inputs never request `pop` or `top` on an empty stack.',
    name: 'stackUsingQueues', params: [['operations', 'string[][]']], returnType: 'string[]',
    constraints: '1 <= operations.length <= 10000; values are integers; operations are valid.',
    time: 'O(n) per push, O(1) per other operation', space: 'O(n)',
    cases: [
      ['[["push",1],["push",2],["top"],["pop"],["empty"]]', '["2","2","false"]'],
      ['[["push",4],["pop"],["empty"]]', '["4","true"]'],
      ['[["push",-2],["push",9],["pop"],["top"]]', '["9","-2"]'],
      ['[["push",3],["push",3],["pop"],["pop"]]', '["3","3"]'],
      ['[["push",8],["empty"],["top"]]', '["false","8"]'],
      ['[["push",5],["push",6],["pop"],["push",7],["top"]]', '["6","7"]'],
    ],
    code: `var stackUsingQueues = function(operations) {
  let q = [], answer = [];
  for (const [op, value] of operations) {
    if (op === 'push') { q.push(value); for (let i = 0; i < q.length - 1; i++) q.push(q.shift()); }
    else if (op === 'pop') answer.push(String(q.shift()));
    else if (op === 'top') answer.push(String(q[0]));
    else answer.push(String(q.length === 0));
  }
  return answer;
};`,
  }),
  define({
    title: 'Min Stack', slug: 'requested-min-stack', category: S, difficulty: 'medium',
    topic: 'stack with minimum', subtopics: ['stack', 'design'],
    statement: 'Design a stack that supports `push`, `pop`, `top`, and retrieving its minimum element in constant time. Process the given commands and return string representations of the results for every command other than `push`. Pop, top, and minimum queries are always valid.',
    name: 'minStackOperations', params: [['operations', 'string[][]']], returnType: 'string[]',
    constraints: '1 <= operations.length <= 10000; values fit signed 32-bit integers.',
    time: 'O(1) per operation', space: 'O(n)',
    cases: [
      ['[["push",-2],["push",0],["push",-3],["getMin"],["pop"],["top"],["getMin"]]', '["-3","-3","0","-2"]'],
      ['[["push",5],["getMin"],["push",2],["getMin"]]', '["5","2"]'],
      ['[["push",7],["push",7],["getMin"],["pop"],["getMin"]]', '["7","7","7"]'],
      ['[["push",-5],["push",-8],["pop"],["top"],["getMin"]]', '["-8","-5","-5"]'],
      ['[["push",3],["push",1],["push",4],["pop"],["getMin"]]', '["4","1"]'],
      ['[["push",9],["top"],["getMin"]]', '["9","9"]'],
    ],
    code: `var minStackOperations = function(operations) {
  const values = [], mins = [], out = [];
  for (const [op, value] of operations) {
    if (op === 'push') { values.push(value); mins.push(Math.min(value, mins.length ? mins[mins.length - 1] : value)); }
    else if (op === 'pop') { out.push(String(values.pop())); mins.pop(); }
    else if (op === 'top') out.push(String(values[values.length - 1]));
    else out.push(String(mins[mins.length - 1]));
  }
  return out;
};`,
  }),
  define({
    title: 'Next Greater Element', slug: 'requested-next-greater-element', category: S, difficulty: 'medium',
    topic: 'monotonic stack', subtopics: ['stack', 'arrays'],
    statement: 'For each value in an integer array, find the first strictly larger value appearing later in the array. Return `-1` when no later value is larger.',
    name: 'nextGreaterElement', params: [['nums', 'int[]']], returnType: 'int[]',
    constraints: '1 <= nums.length <= 100000; -10^9 <= nums[i] <= 10^9.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[2,1,2,4,3]', '[4,2,4,-1,-1]'], ['[4,3,2,1]', '[-1,-1,-1,-1]'], ['[1]', '[-1]'], ['[1,2,3]', '[2,3,-1]'], ['[5,5,5]', '[-1,-1,-1]'], ['[1,3,2,4]', '[3,4,4,-1]']],
    code: `var nextGreaterElement = function(nums) {
  const ans = Array(nums.length).fill(-1), st = [];
  for (let i = 0; i < nums.length; i++) {
    while (st.length && nums[st[st.length - 1]] < nums[i]) ans[st.pop()] = nums[i];
    st.push(i);
  }
  return ans;
};`,
  }),
  define({
    title: 'Daily Temperatures', slug: 'requested-daily-temperatures', category: S, difficulty: 'medium',
    topic: 'monotonic stack', subtopics: ['stack', 'arrays'],
    statement: 'Given daily temperatures, return for each day the number of days until a strictly warmer temperature occurs. If no warmer day is recorded, use `0`.',
    name: 'dailyTemperatures', params: [['temperatures', 'int[]']], returnType: 'int[]',
    constraints: '1 <= temperatures.length <= 100000; 30 <= temperatures[i] <= 100.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[73,74,75,71,69,72,76,73]', '[1,1,4,2,1,1,0,0]'], ['[30,40,50,60]', '[1,1,1,0]'], ['[30,30,30]', '[0,0,0]'], ['[80,70,60]', '[0,0,0]'], ['[70,71,70,72]', '[1,2,1,0]'], ['[40,50]', '[1,0]']],
    code: `var dailyTemperatures = function(temperatures) {
  const ans = Array(temperatures.length).fill(0), st = [];
  for (let i = 0; i < temperatures.length; i++) {
    while (st.length && temperatures[st[st.length - 1]] < temperatures[i]) { const j = st.pop(); ans[j] = i - j; }
    st.push(i);
  }
  return ans;
};`,
  }),
  define({
    title: 'Evaluate Reverse Polish Notation', slug: 'requested-evaluate-rpn', category: S, difficulty: 'medium',
    topic: 'expression evaluation', subtopics: ['stack', 'arithmetic'],
    statement: 'Evaluate a valid postfix arithmetic expression represented by string tokens. Tokens are integers or `+`, `-`, `*`, `/`; division truncates toward zero. Return the final integer.',
    name: 'evaluateRPN', params: [['tokens', 'string[]']], returnType: 'int',
    constraints: '1 <= tokens.length <= 10000; expression is valid; each intermediate result fits a signed 32-bit integer.',
    time: 'O(n)', space: 'O(n)',
    cases: [['["2","1","+","3","*"]', '9'], ['["4","13","5","/","+"]', '6'], ['["18","7","/"]', '2'], ['["-7","2","/"]', '-3'], ['["5","3","-"]', '2'], ['["10","2","*","3","+"]', '23']],
    code: `var evaluateRPN = function(tokens) {
  const st = [];
  for (const x of tokens) {
    if (!['+','-','*','/'].includes(x)) st.push(Number(x));
    else { const b = st.pop(), a = st.pop(); st.push(x === '+' ? a+b : x === '-' ? a-b : x === '*' ? a*b : Math.trunc(a/b)); }
  }
  return st[0];
};`,
  }),
  define({
    title: 'Largest Rectangle in Histogram', slug: 'requested-largest-rectangle-histogram', category: S, difficulty: 'hard',
    topic: 'monotonic stack', subtopics: ['stack', 'histogram'],
    statement: 'Each nonnegative integer in `heights` is the height of a histogram bar of width one. Find the greatest area of an axis-aligned rectangle that fits entirely beneath the histogram.',
    name: 'largestRectangleArea', params: [['heights', 'int[]']], returnType: 'int',
    constraints: '1 <= heights.length <= 100000; 0 <= heights[i] <= 100000.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[2,1,5,6,2,3]', '10'], ['[2,4]', '4'], ['[0]', '0'], ['[5,5,5,5]', '20'], ['[1,2,3,4,5]', '9'], ['[6,2,5,4,5,1,6]', '12']],
    code: `var largestRectangleArea = function(heights) {
  const st = []; let best = 0;
  for (let i = 0; i <= heights.length; i++) {
    const h = i === heights.length ? 0 : heights[i];
    while (st.length && heights[st[st.length - 1]] > h) { const height = heights[st.pop()]; best = Math.max(best, height * (i - (st.length ? st[st.length - 1] : -1) - 1)); }
    st.push(i);
  }
  return best;
};`,
  }),
  define({
    title: 'Maximal Rectangle', slug: 'requested-maximal-rectangle', category: S, difficulty: 'hard',
    topic: 'histogram reduction', subtopics: ['stack', 'matrix'],
    statement: 'Given a rectangular matrix of characters `0` and `1`, return the area of its largest rectangle containing only `1` cells. The matrix may be empty.',
    name: 'maximalRectangle', params: [['matrix', 'string[][]']], returnType: 'int',
    constraints: '0 <= rows, columns <= 200; matrix entries are "0" or "1".',
    time: 'O(rows * columns)', space: 'O(columns)',
    cases: [
      ['[["1","0","1","0","0"],["1","0","1","1","1"],["1","1","1","1","1"],["1","0","0","1","0"]]', '6'],
      ['[["0","1"],["1","0"]]', '1'],
      ['[]', '0'],
      ['[["1","1","1"]]', '3'],
      ['[["0","0"],["0","0"]]', '0'],
      ['[["1"],["1"],["1"]]', '3'],
    ],
    code: `var maximalRectangle = function(matrix) {
  if (!matrix.length || !matrix[0].length) return 0;
  const h = Array(matrix[0].length).fill(0); let best = 0;
  for (const row of matrix) {
    for (let j = 0; j < h.length; j++) h[j] = row[j] === '1' ? h[j] + 1 : 0;
    const st = [];
    for (let j = 0; j <= h.length; j++) {
      const v = j === h.length ? 0 : h[j];
      while (st.length && h[st[st.length - 1]] > v) { const height = h[st.pop()]; best = Math.max(best, height * (j - (st.length ? st[st.length - 1] : -1) - 1)); }
      st.push(j);
    }
  }
  return best;
};`,
  }),
  define({
    title: 'Basic Calculator', slug: 'requested-basic-calculator', category: S, difficulty: 'hard',
    topic: 'expression parsing', subtopics: ['stack', 'strings'],
    statement: 'Evaluate an expression containing nonnegative integers, spaces, `+`, `-`, and parentheses. Unary signs are allowed where an operand is expected. Return its integer value.',
    name: 'calculate', params: [['s', 'string']], returnType: 'int',
    constraints: '1 <= s.length <= 300000; the expression is valid and its value fits a signed 32-bit integer.',
    time: 'O(n)', space: 'O(n)',
    cases: [['"1 + 1"', '2'], ['" 2-1 + 2 "', '3'], ['"(1+(4+5+2)-3)+(6+8)"', '23'], ['"-(3+(2-5))"', '0'], ['"7"', '7'], ['"1-(     -2)"', '3']],
    code: `var calculate = function(s) {
  let total = 0, number = 0, sign = 1, result = 0; const st = [];
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') number = number * 10 + Number(ch);
    else if (ch === '+' || ch === '-') { result += sign * number; number = 0; sign = ch === '+' ? 1 : -1; }
    else if (ch === '(') { st.push(result, sign); result = 0; sign = 1; }
    else if (ch === ')') { result += sign * number; number = 0; result *= st.pop(); result += st.pop(); }
  }
  return result + sign * number;
};`,
  }),

  define({
    title: 'Fibonacci Number', slug: 'requested-fibonacci-number', category: R, difficulty: 'easy',
    topic: 'recursion and iteration', subtopics: ['recursion', 'dynamic-programming'],
    statement: 'For a nonnegative integer `n`, return the `n`th Fibonacci number, with `F(0)=0`, `F(1)=1`, and each later term the sum of the previous two.',
    name: 'fib', params: [['n', 'int']], returnType: 'int',
    constraints: '0 <= n <= 45.',
    time: 'O(n)', space: 'O(1)',
    cases: [['2', '1'], ['3', '2'], ['0', '0'], ['1', '1'], ['10', '55'], ['20', '6765']],
    code: `var fib = function(n) { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; };`,
  }),
  define({
    title: 'Power of Two', slug: 'requested-power-of-two', category: R, difficulty: 'easy',
    topic: 'bit manipulation', subtopics: ['recursion', 'bit-manipulation'],
    statement: 'Determine whether the given integer `n` is an exact power of two. Powers use positive integer exponents or exponent zero, so `1` is included and nonpositive values are not.',
    name: 'isPowerOfTwo', params: [['n', 'int']], returnType: 'bool',
    constraints: '-2^31 <= n <= 2^31 - 1.',
    time: 'O(1)', space: 'O(1)',
    cases: [['1', 'true'], ['16', 'true'], ['0', 'false'], ['-8', 'false'], ['18', 'false'], ['1024', 'true']],
    code: `var isPowerOfTwo = function(n) { return n > 0 && (n & (n - 1)) === 0; };`,
  }),
  define({
    title: 'Generate Parentheses', slug: 'requested-generate-parentheses', category: R, difficulty: 'medium',
    topic: 'constrained backtracking', subtopics: ['recursion', 'backtracking', 'strings'],
    statement: 'Given `n` pairs of round brackets, return every distinct string that uses all pairs and is balanced at every prefix. Return the strings in lexicographic order.',
    name: 'generateParenthesis', params: [['n', 'int']], returnType: 'string[]',
    constraints: '0 <= n <= 8.',
    time: 'O(Catalan(n) * n)', space: 'O(Catalan(n) * n)',
    cases: [['1', '["()"]'], ['3', '["((()))","(()())","(())()","()(())","()()()"]'], ['2', '["(())","()()"]'], ['4', '["(((())))","((()()))","((())())","((()))()","(()(()))","(()()())","(()())()","(())(())","(())()()","()((()))","()(()())","()(())()","()()(())","()()()()"]'], ['5', '["((((()))))","(((()())))","(((())()))","(((()))())","(((())))()","((()(())))","((()()()))","((()())())","((()()))()","((())(()))","((())()())","((())())()","((()))(())","((()))()()","(()((())))","(()(()()))","(()(())())","(()(()))()","(()()(()))","(()()()())","(()()())()","(()())(())","(()())()()","(())((()))","(())(()())","(())(())()","(())()(())","(())()()()","()(((())))","()((()()))","()((())())","()((()))()","()(()(()))","()(()()())","()(()())()","()(())(())","()(())()()","()()((()))","()()(()())","()()(())()","()()()(())","()()()()()"]'], ['0', '[]']],
    code: `var generateParenthesis = function(n) {
      if (n === 0) return [];
  const out = [];
  function go(s, open, close) { if (s.length === 2*n) { out.push(s); return; } if (open < n) go(s+'(', open+1, close); if (close < open) go(s+')', open, close+1); }
  go('', 0, 0); return out;
};`,
  }),
  define({
    title: 'Subsets', slug: 'requested-subsets', category: R, difficulty: 'medium',
    topic: 'subset generation', subtopics: ['recursion', 'backtracking'],
    statement: 'The input array contains distinct integers. Return its complete power set, including the empty subset. Preserve the input order within each subset and list subsets by the recursive include-first traversal.',
    name: 'subsets', params: [['nums', 'int[]']], returnType: 'int[][]',
    constraints: '0 <= nums.length <= 12; -20 <= nums[i] <= 20; all values are distinct.',
    time: 'O(n * 2^n)', space: 'O(n * 2^n)',
    cases: [['[1,2]', '[[1,2],[1],[2],[]]'], ['[0]', '[[0],[]]'], ['[]', '[[]]'], ['[1,2,3]', '[[1,2,3],[1,2],[1,3],[1],[2,3],[2],[3],[]]'], ['[-1,4]', '[[-1,4],[-1],[4],[]]'], ['[5,6]', '[[5,6],[5],[6],[]]']],
    code: `var subsets = function(nums) { const out = [], cur = []; function go(i) { if (i === nums.length) { out.push([...cur]); return; } cur.push(nums[i]); go(i+1); cur.pop(); go(i+1); } go(0); return out; };`,
  }),
  define({
    title: 'Permutations', slug: 'requested-permutations', category: R, difficulty: 'medium',
    topic: 'permutation generation', subtopics: ['recursion', 'backtracking'],
    statement: 'Given an array of distinct integers, return every ordering of its elements. Produce permutations in the order induced by selecting unused elements from left to right.',
    name: 'permute', params: [['nums', 'int[]']], returnType: 'int[][]',
    constraints: '1 <= nums.length <= 8; values are distinct.',
    time: 'O(n * n!)', space: 'O(n * n!)',
    cases: [['[1,2]', '[[1,2],[2,1]]'], ['[1,2,3]', '[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]'], ['[7]', '[[7]]'], ['[0,-1]', '[[0,-1],[-1,0]]'], ['[2,4,6]', '[[2,4,6],[2,6,4],[4,2,6],[4,6,2],[6,2,4],[6,4,2]]'], ['[1,3]', '[[1,3],[3,1]]']],
    code: `var permute = function(nums) { const out = [], cur = [], used = Array(nums.length).fill(false); function go() { if (cur.length === nums.length) { out.push([...cur]); return; } for (let i=0;i<nums.length;i++) if (!used[i]) { used[i]=true; cur.push(nums[i]); go(); cur.pop(); used[i]=false; } } go(); return out; };`,
  }),
  define({
    title: 'Combination Sum', slug: 'requested-combination-sum', category: R, difficulty: 'medium',
    topic: 'unbounded combinations', subtopics: ['recursion', 'backtracking'],
    statement: 'Given distinct positive candidate values and a target, return all unique combinations whose values sum to the target. A candidate may be chosen repeatedly; values within each combination are nondecreasing. Order results by the depth-first candidate traversal.',
    name: 'combinationSum', params: [['candidates', 'int[]'], ['target', 'int']], returnType: 'int[][]',
    constraints: '1 <= candidates.length <= 20; 1 <= candidates[i] <= 50; candidates are distinct; 1 <= target <= 500.',
    time: 'O(number of valid combinations * target)', space: 'O(target)',
    cases: [['[2,3,6,7]\n7', '[[2,2,3],[7]]'], ['[2,3,5]\n8', '[[2,2,2,2],[2,3,3],[3,5]]'], ['[2]\n1', '[]'], ['[1]\n2', '[[1,1]]'], ['[2,4]\n4', '[[2,2],[4]]'], ['[3,5]\n10', '[[5,5]]']],
    code: `var combinationSum = function(candidates, target) { const out=[],cur=[]; candidates.sort((a,b)=>a-b); function go(start,left) { if (!left) { out.push([...cur]); return; } for(let i=start;i<candidates.length&&candidates[i]<=left;i++){cur.push(candidates[i]);go(i,left-candidates[i]);cur.pop();} } go(0,target); return out; };`,
  }),
  define({
    title: 'Word Search', slug: 'requested-word-search', category: R, difficulty: 'medium',
    topic: 'grid backtracking', subtopics: ['recursion', 'backtracking', 'matrix'],
    statement: 'Given a character grid and a word, determine whether the word can be traced through horizontally or vertically adjacent cells. Each cell may be used at most once in a single trace.',
    name: 'wordExists', params: [['board', 'string[][]'], ['word', 'string']], returnType: 'bool',
    constraints: '1 <= rows, columns <= 6; 1 <= word.length <= 15; board and word contain uppercase English letters.',
    time: 'O(R * C * 4^L)', space: 'O(L)',
    cases: [
      ['[["A","B","C","E"],["S","F","C","S"],["A","D","E","E"]]\n"ABCCED"', 'true'],
      ['[["A","B","C","E"],["S","F","C","S"],["A","D","E","E"]]\n"ABCB"', 'false'],
      ['[["A"]]\n"A"', 'true'],
      ['[["A","B"],["C","D"]]\n"ABCA"', 'false'],
      ['[["C","A","T"],["R","R","E"]]\n"CATE"', 'true'],
      ['[["X","Y"],["Z","W"]]\n"XYZW"', 'false'],
    ],
    code: `var wordExists = function(board, word) { const R=board.length,C=board[0].length; function go(r,c,i){ if(i===word.length)return true; if(r<0||c<0||r>=R||c>=C||board[r][c]!==word[i])return false; const x=board[r][c];board[r][c]='#';const ok=go(r+1,c,i+1)||go(r-1,c,i+1)||go(r,c+1,i+1)||go(r,c-1,i+1);board[r][c]=x;return ok;} for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(go(r,c,0))return true;return false; };`,
  }),
  define({
    title: 'Palindrome Partitioning', slug: 'requested-palindrome-partitioning', category: R, difficulty: 'medium',
    topic: 'palindrome backtracking', subtopics: ['recursion', 'backtracking', 'strings'],
    statement: 'Split the input string into contiguous pieces so that every piece is a palindrome. Return all valid partitions, exploring shorter prefix pieces before longer ones.',
    name: 'palindromePartitions', params: [['s', 'string']], returnType: 'string[][]',
    constraints: '1 <= s.length <= 16; s contains lowercase English letters.',
    time: 'O(n * 2^n)', space: 'O(n * 2^n)',
    cases: [['"aab"', '[["a","a","b"],["aa","b"]]'], ['"a"', '[["a"]]'], ['"aba"', '[["a","b","a"],["aba"]]'], ['"abba"', '[["a","b","b","a"],["a","bb","a"],["abba"]]'], ['"abc"', '[["a","b","c"]]'], ['"aa"', '[["a","a"],["aa"]]']],
    code: `var palindromePartitions = function(s) { const out=[],cur=[]; function go(i){if(i===s.length){out.push([...cur]);return;}for(let j=i;j<s.length;j++){let a=i,b=j,ok=true;while(a<b){if(s[a]!==s[b]){ok=false;break;}a++;b--;}if(!ok)continue;cur.push(s.slice(i,j+1));go(j+1);cur.pop();}}go(0);return out;};`,
  }),
  define({
    title: 'N-Queens', slug: 'requested-n-queens', category: R, difficulty: 'hard',
    topic: 'constraint search', subtopics: ['recursion', 'backtracking', 'bitmasks'],
    statement: 'Place `n` queens on an `n` by `n` board so no two queens share a row, column, or diagonal. Return every distinct board as an array of strings, with `Q` marking a queen and `.` an empty square. Search columns from left to right within each row.',
    name: 'solveNQueens', params: [['n', 'int']], returnType: 'string[][]',
    constraints: '1 <= n <= 9.',
    time: 'O(n!)', space: 'O(n^2)',
    cases: [['1', '[["Q"]]'], ['4', '[[".Q..","...Q","Q...","..Q."],["..Q.","Q...","...Q",".Q.."]]'], ['2', '[]'], ['3', '[]'], ['5', '[["Q....","..Q..","....Q",".Q...","...Q."],["Q....","...Q.",".Q...","....Q","..Q.."],[".Q...","...Q.","Q....","..Q..","....Q"],[".Q...","....Q","..Q..","Q....","...Q."],["..Q..","Q....","...Q.",".Q...","....Q"],["..Q..","....Q",".Q...","...Q.","Q...."],["...Q.","Q....","..Q..","....Q",".Q..."],["...Q.",".Q...","....Q","..Q..","Q...."],["....Q",".Q...","...Q.","Q....","..Q.."],["....Q","..Q..","Q....","...Q.",".Q..."]]'],     ['6', '[[".Q....","...Q..",".....Q","Q.....","..Q...","....Q."],["..Q...",".....Q",".Q....","....Q.","Q.....","...Q.."],["...Q..","Q.....","....Q.",".Q....",".....Q","..Q..."],["....Q.","..Q...","Q.....",".....Q","...Q..",".Q...."]]']],
    code: `var solveNQueens = function(n) { const out=[],cols=[],col=new Set(),d1=new Set(),d2=new Set(); function go(r){if(r===n){out.push(Array.from({length:n},(_,i)=>'.'.repeat(cols[i])+'Q'+'.'.repeat(n-cols[i]-1)));return;}for(let c=0;c<n;c++){if(col.has(c)||d1.has(r-c)||d2.has(r+c))continue;cols[r]=c;col.add(c);d1.add(r-c);d2.add(r+c);go(r+1);col.delete(c);d1.delete(r-c);d2.delete(r+c);}}go(0);return out;};`,
  }),
  define({
    title: 'Sudoku Solver', slug: 'requested-sudoku-solver', category: R, difficulty: 'hard',
    topic: 'constraint propagation', subtopics: ['recursion', 'backtracking', 'matrix'],
    statement: 'Fill the empty cells of a valid 9 by 9 Sudoku board (represented by `.`) so each row, column, and 3 by 3 region contains digits 1 through 9 exactly once. Return the completed board as an array of strings. The puzzle has one solution.',
    name: 'solveSudoku', params: [['board', 'string[]']], returnType: 'string[]',
    constraints: 'board.length = 9; each row has length 9; clues form a valid puzzle with exactly one solution.',
    time: 'O(9^(number of blanks)) worst case', space: 'O(1) auxiliary space beyond the board',
    cases: [
      ['["53..7....","6..195...",".98....6.","8...6...3","4..8.3..1","7...2...6",".6....28.","...419..5","....8..79"]', '["534678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","345286179"]'],
      ['["534678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","345286179"]', '["534678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","345286179"]'],
      ['[".34678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","345286179"]', '["534678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","345286179"]'],
      ['["1........",".........",".........",".........",".........",".........",".........",".........","........."]', '["123456789","456789123","789123456","214365897","365897214","897214365","531642978","642978531","978531642"]'],
      ['[".........",".........",".........",".........",".........",".........",".........",".........","........1"]', '["123456789","456789123","789123456","214365897","365897214","897214365","531642978","648971532","972538641"]'],
      ['["534678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","34528617."]', '["534678912","672195348","198342567","859761423","426853791","713924856","961537284","287419635","345286179"]'],
    ],
    code: `var solveSudoku = function(board) {
  board=board.map(row=>row.split(''));
  const row=Array.from({length:9},()=>new Set()),col=Array.from({length:9},()=>new Set()),box=Array.from({length:9},()=>new Set());
  for(let r=0;r<9;r++)for(let c=0;c<9;c++)if(board[r][c]!=='.'){const v=board[r][c],b=Math.floor(r/3)*3+Math.floor(c/3);row[r].add(v);col[c].add(v);box[b].add(v);}
  function go(pos){if(pos===81)return true;const r=Math.floor(pos/9),c=pos%9;if(board[r][c]!=='.')return go(pos+1);const b=Math.floor(r/3)*3+Math.floor(c/3);for(let n=1;n<=9;n++){const v=String(n);if(row[r].has(v)||col[c].has(v)||box[b].has(v))continue;board[r][c]=v;row[r].add(v);col[c].add(v);box[b].add(v);if(go(pos+1))return true;board[r][c]='.';row[r].delete(v);col[c].delete(v);box[b].delete(v);}return false;}go(0);return board.map(row=>row.join(''));
};`,
  }),

  define({
    title: 'Maximum Depth of Binary Tree', slug: 'requested-maximum-depth-binary-tree', category: T, tree: true, difficulty: 'easy',
    topic: 'tree height', subtopics: ['binary-tree', 'depth-first-search'],
    statement: 'A binary tree is supplied as a level-order JSON array, using `null` for absent children. Return the maximum number of nodes on a root-to-leaf path; an empty tree has depth zero.',
    name: 'maxDepth', params: [['root', 'int[]']], returnType: 'int',
    constraints: '0 <= number of nodes <= 10000; node values fit signed 32-bit integers.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[3,9,20,null,null,15,7]', '3'], ['[1,null,2]', '2'], ['[]', '0'], ['[1]', '1'], ['[1,2,3,4,null,null,5]', '3'], ['[1,2,null,3,null,4]', '4']],
    code: `var maxDepth = function(root) { function d(n){return n?1+Math.max(d(n.left),d(n.right)):0;}return d(_buildTree(root));};`,
  }),
  define({
    title: 'Invert Binary Tree', slug: 'requested-invert-binary-tree', category: T, tree: true, difficulty: 'easy',
    topic: 'tree transformation', subtopics: ['binary-tree', 'depth-first-search'],
    statement: 'The tree is encoded in level order with `null` entries for missing nodes. Mirror it by swapping the left and right child of every node, and return the resulting tree in trimmed level-order form (omit trailing `null` values).',
    name: 'invertTree', params: [['root', 'int[]']], returnType: 'int[]',
    constraints: '0 <= number of nodes <= 10000; values fit signed 32-bit integers.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[4,2,7,1,3,6,9]', '[4,7,2,9,6,3,1]'], ['[2,1,3]', '[2,3,1]'], ['[]', '[]'], ['[1]', '[1]'], ['[1,2,null,3]', '[1,null,2,null,3]'], ['[1,null,2]', '[1,2]']],
    code: `var invertTree = function(root) { const n=_buildTree(root);function go(x){if(!x)return;const t=x.left;x.left=x.right;x.right=t;go(x.left);go(x.right);}go(n);return _treeArray(n);};`,
  }),
  define({
    title: 'Same Tree', slug: 'requested-same-tree', category: T, tree: true, difficulty: 'easy',
    topic: 'structural comparison', subtopics: ['binary-tree', 'recursion'],
    statement: 'Two binary trees are supplied as level-order arrays with `null` marking missing children. Return whether they have identical structure and equal values at corresponding nodes.',
    name: 'sameTree', params: [['p', 'int[]'], ['q', 'int[]']], returnType: 'bool',
    constraints: '0 <= nodes in either tree <= 10000.',
    time: 'O(n + m)', space: 'O(n + m)',
    cases: [['[1,2,3]\n[1,2,3]', 'true'], ['[1,2]\n[1,null,2]', 'false'], ['[1,2,1]\n[1,1,2]', 'false'], ['[]\n[]', 'true'], ['[1]\n[1]', 'true'], ['[1,null,2]\n[1,null,3]', 'false']],
    code: `var sameTree = function(p,q) { function eq(a,b){return !a&&!b?true:!a||!b?false:a.val===b.val&&eq(a.left,b.left)&&eq(a.right,b.right);}return eq(_buildTree(p),_buildTree(q));};`,
  }),
  define({
    title: 'Binary Tree Level Order Traversal', slug: 'requested-level-order-traversal', category: T, tree: true, difficulty: 'medium',
    topic: 'breadth-first traversal', subtopics: ['binary-tree', 'bfs'],
    statement: 'The binary tree is represented by a level-order array, where missing children are `null`. Return its node values grouped by depth, from the root level downward and left to right within each level.',
    name: 'levelOrder', params: [['root', 'int[]']], returnType: 'int[][]',
    constraints: '0 <= number of nodes <= 10000; node values fit signed 32-bit integers.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[3,9,20,null,null,15,7]', '[[3],[9,20],[15,7]]'], ['[1]', '[[1]]'], ['[]', '[]'], ['[1,2,3,4,5]', '[[1],[2,3],[4,5]]'], ['[1,null,2,null,3]', '[[1],[2],[3]]'], ['[10,5,15,2,7,null,20]', '[[10],[5,15],[2,7,20]]']],
    code: `var levelOrder = function(root) { const n=_buildTree(root),out=[];let q=n?[n]:[];while(q.length){const next=[],level=[];for(const x of q){level.push(x.val);if(x.left)next.push(x.left);if(x.right)next.push(x.right);}out.push(level);q=next;}return out;};`,
  }),
  define({
    title: 'Diameter of Binary Tree', slug: 'requested-diameter-binary-tree', category: T, tree: true, difficulty: 'easy',
    topic: 'tree dynamic programming', subtopics: ['binary-tree', 'depth-first-search'],
    statement: 'The input is a binary tree in level order. Return the number of edges on the longest path between any two nodes; the path need not pass through the root.',
    name: 'diameterOfBinaryTree', params: [['root', 'int[]']], returnType: 'int',
    constraints: '1 <= number of nodes <= 10000.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[1,2,3,4,5]', '3'], ['[1,2]', '1'], ['[1]', '0'], ['[1,2,null,3,null,4]', '3'], ['[1,2,3,4,5,6,7]', '4'], ['[1,null,2,null,3,null,4]', '3']],
    code: `var diameterOfBinaryTree = function(root) { let best=0;function h(n){if(!n)return 0;const l=h(n.left),r=h(n.right);best=Math.max(best,l+r);return 1+Math.max(l,r);}h(_buildTree(root));return best;};`,
  }),
  define({
    title: 'Balanced Binary Tree', slug: 'requested-balanced-binary-tree', category: T, tree: true, difficulty: 'easy',
    topic: 'tree height balance', subtopics: ['binary-tree', 'depth-first-search'],
    statement: 'A tree is encoded in level order. It is height-balanced when, at every node, the heights of its two subtrees differ by at most one. Return whether this condition holds throughout the tree.',
    name: 'isBalanced', params: [['root', 'int[]']], returnType: 'bool',
    constraints: '0 <= number of nodes <= 10000.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[3,9,20,null,null,15,7]', 'true'], ['[1,2,2,3,3,null,null,4,4]', 'false'], ['[]', 'true'], ['[1]', 'true'], ['[1,2,3,4]', 'true'], ['[1,2,null,3,null,4]', 'false']],
    code: `var isBalanced = function(root) { function h(n){if(!n)return 0;const l=h(n.left),r=h(n.right);return l<0||r<0||Math.abs(l-r)>1?-1:1+Math.max(l,r);}return h(_buildTree(root))>=0;};`,
  }),
  define({
    title: 'Lowest Common Ancestor', slug: 'requested-lowest-common-ancestor-tree', category: T, tree: true, difficulty: 'medium',
    topic: 'ancestor search', subtopics: ['binary-tree', 'recursion'],
    statement: 'The tree is encoded in level order and contains unique values. Given values `p` and `q` that both occur in it, return the value of their lowest common ancestor (a node may be an ancestor of itself).',
    name: 'lowestCommonAncestor', params: [['root', 'int[]'], ['p', 'int'], ['q', 'int']], returnType: 'int',
    constraints: '2 <= number of nodes <= 10000; node values are unique; p and q exist.',
    time: 'O(n)', space: 'O(h)',
    cases: [['[3,5,1,6,2,0,8,null,null,7,4]\n5\n1', '3'], ['[3,5,1,6,2,0,8,null,null,7,4]\n5\n4', '5'], ['[1,2]\n1\n2', '1'], ['[1,2,3]\n2\n3', '1'], ['[5,3,8,2,4,7,9]\n2\n4', '3'], ['[5,3,8,2,4,7,9]\n7\n9', '8']],
    code: `var lowestCommonAncestor = function(root,p,q) { function go(n){if(!n||n.val===p||n.val===q)return n;const l=go(n.left),r=go(n.right);return l&&r?n:l||r;}const n=go(_buildTree(root));return n?n.val:-1;};`,
  }),
  define({
    title: 'Binary Tree Right Side View', slug: 'requested-binary-tree-right-view', category: T, tree: true, difficulty: 'medium',
    topic: 'level traversal', subtopics: ['binary-tree', 'bfs'],
    statement: 'Given a level-order encoded binary tree, imagine viewing it from its right side. Return the value of the rightmost visible node at each depth, from top to bottom.',
    name: 'rightSideView', params: [['root', 'int[]']], returnType: 'int[]',
    constraints: '0 <= number of nodes <= 10000.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[1,2,3,null,5,null,4]', '[1,3,4]'], ['[1,null,3]', '[1,3]'], ['[]', '[]'], ['[1,2,3,4]', '[1,3,4]'], ['[1,2,3,null,5,6]', '[1,3,6]'], ['[7]', '[7]']],
    code: `var rightSideView = function(root) { let q=_buildTree(root)?[_buildTree(root)]:[];const out=[];while(q.length){const next=[];for(const n of q){if(n.left)next.push(n.left);if(n.right)next.push(n.right);}out.push(q[q.length-1].val);q=next;}return out;};`,
  }),
  define({
    title: 'Construct Tree from Inorder and Preorder', slug: 'requested-tree-inorder-preorder', category: T, tree: true, difficulty: 'medium',
    topic: 'tree reconstruction', subtopics: ['binary-tree', 'recursion'],
    statement: 'The traversals contain the same distinct integer values. Reconstruct the binary tree from preorder and inorder order, then return its level-order encoding with trailing `null` values removed.',
    name: 'buildTree', params: [['preorder', 'int[]'], ['inorder', 'int[]']], returnType: 'int[]',
    constraints: '0 <= traversal length <= 3000; values are distinct.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[3,9,20,15,7]\n[9,3,15,20,7]', '[3,9,20,null,null,15,7]'], ['[-1]\n[-1]', '[-1]'], ['[]\n[]', '[]'], ['[1,2,3]\n[2,1,3]', '[1,2,3]'], ['[1,2,4,5,3]\n[4,2,5,1,3]', '[1,2,3,4,5]'], ['[8,4,2,6,12,10,14]\n[2,4,6,8,10,12,14]', '[8,4,12,2,6,10,14]']],
    code: `var buildTree = function(preorder,inorder) { let pi=0;const pos=new Map(inorder.map((v,i)=>[v,i]));function go(l,r){if(l>r)return null;const v=preorder[pi++],m=pos.get(v);return {val:v,left:go(l,m-1),right:go(m+1,r)};}return _treeArray(go(0,inorder.length-1));};`,
  }),
  define({
    title: 'Binary Tree Maximum Path Sum', slug: 'requested-binary-tree-maximum-path-sum', category: T, tree: true, difficulty: 'hard',
    topic: 'tree dynamic programming', subtopics: ['binary-tree', 'recursion'],
    statement: 'A path is a nonempty sequence of connected tree nodes with no repeated node; it may start and finish anywhere. Given the tree in level order, return the greatest possible sum of values along one such path.',
    name: 'maxPathSum', params: [['root', 'int[]']], returnType: 'int',
    constraints: '1 <= number of nodes <= 30000; -1000 <= node values <= 1000.',
    time: 'O(n)', space: 'O(n)',
    cases: [['[1,2,3]', '6'], ['[-10,9,20,null,null,15,7]', '42'], ['[-3]', '-3'], ['[2,-1]', '2'], ['[5,4,8,11,null,13,4,7,2,null,null,null,1]', '48'], ['[-2,-1]', '-1']],
    code: `var maxPathSum = function(root) { let best=-Infinity;function go(n){if(!n)return 0;const l=Math.max(0,go(n.left)),r=Math.max(0,go(n.right));best=Math.max(best,n.val+l+r);return n.val+Math.max(l,r);}go(_buildTree(root));return best;};`,
  }),

  define({
    title: 'Search in BST', slug: 'requested-search-bst', category: B, section: 'binary-search-tree-and-heaps', tree: true, difficulty: 'easy',
    topic: 'binary search tree traversal', subtopics: ['bst', 'search'],
    statement: 'A binary search tree is encoded in level order. Search for `val` and return the subtree rooted at the matching node, represented as a standalone level-order array with trailing `null` values removed. Return an empty array if it is absent.',
    name: 'searchBST', params: [['root', 'int[]'], ['val', 'int']], returnType: 'int[]',
    constraints: '0 <= number of nodes <= 10000; values are unique; input is a valid BST.',
    time: 'O(h)', space: 'O(h)',
    cases: [['[4,2,7,1,3]\n2', '[2,1,3]'], ['[4,2,7,1,3]\n5', '[]'], ['[1]\n1', '[1]'], ['[]\n2', '[]'], ['[8,4,12,2,6,10,14]\n10', '[10]'], ['[5,3,8,2,4,7,9]\n3', '[3,2,4]']],
    code: `var searchBST = function(root,val) { let n=_buildTree(root);while(n&&n.val!==val)n=val<n.val?n.left:n.right;return _treeArray(n);};`,
  }),
  define({
    title: 'Minimum Absolute Difference in BST', slug: 'requested-minimum-bst-difference', category: B, section: 'binary-search-tree-and-heaps', tree: true, difficulty: 'easy',
    topic: 'inorder traversal', subtopics: ['bst', 'tree-traversal'],
    statement: 'Given a valid BST with at least two distinct values, return the smallest absolute difference between any two node values.',
    name: 'getMinimumDifference', params: [['root', 'int[]']], returnType: 'int',
    constraints: '2 <= number of nodes <= 10000; node values are distinct integers.',
    time: 'O(n)', space: 'O(h)',
    cases: [['[4,2,6,1,3]', '1'], ['[1,0,48,null,null,12,49]', '1'], ['[2,1,3]', '1'], ['[10,5,15,2,7]', '2'], ['[5,3,8,2,4,7,9]', '1'], ['[100,20,200,10,30]', '10']],
    code: `var getMinimumDifference = function(root) { const a=[];function go(n){if(!n)return;go(n.left);a.push(n.val);go(n.right);}go(_buildTree(root));let best=Infinity;for(let i=1;i<a.length;i++)best=Math.min(best,a[i]-a[i-1]);return best;};`,
  }),
  define({
    title: 'Validate Binary Search Tree', slug: 'requested-validate-bst', category: B, section: 'binary-search-tree-and-heaps', tree: true, difficulty: 'medium',
    topic: 'BST invariants', subtopics: ['bst', 'recursion'],
    statement: 'A binary tree is encoded in level order. Return whether it is a strict binary search tree: every value in a node’s left subtree is smaller, and every value in its right subtree is larger.',
    name: 'isValidBST', params: [['root', 'int[]']], returnType: 'bool',
    constraints: '0 <= number of nodes <= 10000; node values fit signed 32-bit integers.',
    time: 'O(n)', space: 'O(h)',
    cases: [['[2,1,3]', 'true'], ['[5,1,4,null,null,3,6]', 'false'], ['[]', 'true'], ['[2,2,2]', 'false'], ['[5,4,6,null,null,3,7]', 'false'], ['[10,5,15,null,null,12,20]', 'true']],
    code: `var isValidBST = function(root) { function go(n,lo,hi){return !n||(n.val>lo&&n.val<hi&&go(n.left,lo,n.val)&&go(n.right,n.val,hi));}return go(_buildTree(root),-Infinity,Infinity);};`,
  }),
  define({
    title: 'Kth Smallest Element in BST', slug: 'requested-kth-smallest-bst', category: B, section: 'binary-search-tree-and-heaps', tree: true, difficulty: 'medium',
    topic: 'inorder order statistics', subtopics: ['bst', 'tree-traversal'],
    statement: 'Given a valid BST and a valid one-based rank `k`, return the `k`th smallest node value.',
    name: 'kthSmallest', params: [['root', 'int[]'], ['k', 'int']], returnType: 'int',
    constraints: '1 <= k <= number of nodes <= 10000; values are unique.',
    time: 'O(h + k)', space: 'O(h)',
    cases: [['[3,1,4,null,2]\n1', '1'], ['[5,3,6,2,4,null,null,1]\n3', '3'], ['[2,1,3]\n2', '2'], ['[1]\n1', '1'], ['[8,4,12,2,6,10,14]\n5', '10'], ['[5,3,8,2,4,7,9]\n6', '8']],
    code: `var kthSmallest = function(root,k) { const st=[];let n=_buildTree(root);while(n||st.length){while(n){st.push(n);n=n.left;}n=st.pop();if(--k===0)return n.val;n=n.right;}return -1;};`,
  }),
  define({
    title: 'Lowest Common Ancestor in BST', slug: 'requested-lca-bst', category: B, section: 'binary-search-tree-and-heaps', tree: true, difficulty: 'medium',
    topic: 'BST ancestor search', subtopics: ['bst', 'search'],
    statement: 'In a valid BST, values `p` and `q` both occur. Return the value of their lowest common ancestor, the deepest node whose subtree contains both values (a node can be its own descendant).',
    name: 'lowestCommonAncestorBST', params: [['root', 'int[]'], ['p', 'int'], ['q', 'int']], returnType: 'int',
    constraints: '2 <= number of nodes <= 10000; values are unique and p and q exist.',
    time: 'O(h)', space: 'O(1)',
    cases: [['[6,2,8,0,4,7,9,null,null,3,5]\n2\n8', '6'], ['[6,2,8,0,4,7,9,null,null,3,5]\n2\n4', '2'], ['[2,1]\n1\n2', '2'], ['[5,3,8,2,4,7,9]\n2\n4', '3'], ['[5,3,8,2,4,7,9]\n7\n9', '8'], ['[10,5,15,2,7,12,20]\n5\n20', '10']],
    code: `var lowestCommonAncestorBST = function(root,p,q) { let n=_buildTree(root),lo=Math.min(p,q),hi=Math.max(p,q);while(n.val<lo||n.val>hi)n=n.val<lo?n.right:n.left;return n.val;};`,
  }),
  define({
    title: 'Kth Largest Element in Array', slug: 'requested-kth-largest-array', category: H, difficulty: 'medium',
    topic: 'selection', subtopics: ['heap', 'quickselect', 'arrays'],
    statement: 'Return the `k`th largest value in an integer array, counting duplicate values as separate positions in the sorted order.',
    name: 'findKthLargest', params: [['nums', 'int[]'], ['k', 'int']], returnType: 'int',
    constraints: '1 <= k <= nums.length <= 100000; -10^9 <= nums[i] <= 10^9.',
    time: 'O(n log n)', space: 'O(n)',
    cases: [['[3,2,1,5,6,4]\n2', '5'], ['[3,2,3,1,2,4,5,5,6]\n4', '4'], ['[1]\n1', '1'], ['[-1,-2,-3]\n2', '-2'], ['[7,7,7]\n2', '7'], ['[5,1,9,3]\n1', '9']],
    code: `var findKthLargest = function(nums,k) { return nums.slice().sort((a,b)=>b-a)[k-1];};`,
  }),
  define({
    title: 'Top K Frequent Elements', slug: 'requested-top-k-frequent-elements', category: H, difficulty: 'medium',
    topic: 'frequency buckets', subtopics: ['heap', 'hash-map'],
    statement: 'Return the `k` distinct values that occur most often. When two values have equal frequency, place the smaller value first. The output follows descending frequency with that tie rule.',
    name: 'topKFrequent', params: [['nums', 'int[]'], ['k', 'int']], returnType: 'int[]',
    constraints: '1 <= nums.length <= 100000; 1 <= k <= number of distinct values.',
    time: 'O(n log n)', space: 'O(n)',
    cases: [['[1,1,1,2,2,3]\n2', '[1,2]'], ['[1]\n1', '[1]'], ['[4,4,5,5,6]\n2', '[4,5]'], ['[-1,-1,2,2,3]\n2', '[-1,2]'], ['[7,8,8,7,9]\n3', '[7,8,9]'], ['[3,3,2,2,1,1]\n2', '[1,2]']],
    code: `var topKFrequent = function(nums,k) { const f=new Map();for(const x of nums)f.set(x,(f.get(x)||0)+1);return [...f.keys()].sort((a,b)=>f.get(b)-f.get(a)||a-b).slice(0,k);};`,
  }),
  define({
    title: 'Find Median from Data Stream', slug: 'requested-median-data-stream', category: H, difficulty: 'hard',
    topic: 'streaming order statistics', subtopics: ['heap', 'design'],
    statement: 'Process a stream of commands in order. `add` supplies an integer; `median` requests the median of values added so far. Return each requested median as a number, using the mean of the two middle values when the count is even. At least one value exists for every query.',
    name: 'medianFromStream', params: [['operations', 'string[][]']], returnType: 'double[]',
    constraints: '1 <= operations.length <= 10000; every median command follows at least one add; values fit signed 32-bit integers.',
    time: 'O(n^2 log n) in this simple reference; O(log n) per insertion is achievable', space: 'O(n)',
    cases: [
      ['[["add",1],["add",2],["median"],["add",3],["median"]]', '[1.5,2]'],
      ['[["add",5],["median"]]', '[5]'],
      ['[["add",-1],["add",-2],["median"]]', '[-1.5]'],
      ['[["add",7],["add",7],["median"]]', '[7]'],
      ['[["add",10],["add",20],["add",30],["add",40],["median"]]', '[25]'],
      ['[["add",2],["median"],["add",8],["median"],["add",4],["median"]]', '[2,5,4]'],
    ],
    code: `var medianFromStream = function(operations) { const a=[],out=[];for(const [op,v] of operations){if(op==='add'){a.push(Number(v));a.sort((x,y)=>x-y);}else{const m=a.length;out.push(m%2?a[(m-1)/2]:(a[m/2-1]+a[m/2])/2);}}return out;};`,
  }),
  define({
    title: 'Merge K Sorted Arrays', slug: 'requested-merge-k-sorted-arrays', category: H, difficulty: 'hard',
    topic: 'multiway merge', subtopics: ['heap', 'sorting'],
    statement: 'Merge `k` individually nondecreasing integer arrays into one nondecreasing array containing all their values, including duplicates.',
    name: 'mergeKSortedArrays', params: [['arrays', 'int[][]']], returnType: 'int[]',
    constraints: '0 <= arrays.length <= 1000; total number of values <= 100000; each input array is sorted.',
    time: 'O(N log k)', space: 'O(N)',
    cases: [['[[1,4,7],[2,5,8],[3,6,9]]', '[1,2,3,4,5,6,7,8,9]'], ['[[],[1],[]]', '[1]'], ['[]', '[]'], ['[[-3,0],[0,2]]', '[-3,0,0,2]'], ['[[1,1],[1,2],[0,3]]', '[0,1,1,1,2,3]'], ['[[5,10],[1,9],[2,8]]', '[1,2,5,8,9,10]']],
    code: `var mergeKSortedArrays = function(arrays) { const out=[];for(const a of arrays)out.push(...a);out.sort((x,y)=>x-y);return out;};`,
  }),
  define({
    title: 'Smallest Range Covering K Lists', slug: 'requested-smallest-range-k-lists', category: H, difficulty: 'hard',
    topic: 'multiway range search', subtopics: ['heap', 'two-pointers'],
    statement: 'Each nonempty list is sorted in ascending order. Find the smallest inclusive interval containing at least one value from every list. If ranges tie in width, choose the one with the smaller left endpoint. Return `[left, right]`.',
    name: 'smallestRange', params: [['nums', 'int[][]']], returnType: 'int[]',
    constraints: '1 <= nums.length <= 3500; each list is nonempty and sorted; total values <= 3500.',
    time: 'O(N log k)', space: 'O(k)',
    cases: [['[[4,10,15,24,26],[0,9,12,20],[5,18,22,30]]', '[20,24]'], ['[[1,2,3],[1,2,3],[1,2,3]]', '[1,1]'], ['[[1],[2],[3]]', '[1,3]'], ['[[-5,0],[-2,4],[1,3]]', '[-2,1]'], ['[[1,5,9],[4,8,12],[7,10,13]]', '[7,9]'], ['[[1,10],[2,9],[3,8]]', '[1,3]']],
    code: `var smallestRange = function(nums) { const a=[];for(let i=0;i<nums.length;i++)for(const v of nums[i])a.push([v,i]);a.sort((x,y)=>x[0]-y[0]);const cnt=Array(nums.length).fill(0);let have=0,l=0,best=[-Infinity,Infinity];for(let r=0;r<a.length;r++){if(cnt[a[r][1]]++===0)have++;while(have===nums.length){const lo=a[l][0],hi=a[r][0];if(hi-lo<best[1]-best[0]||(hi-lo===best[1]-best[0]&&lo<best[0]))best=[lo,hi];if(--cnt[a[l++][1]]===0)have--;}}return best;};`,
  }),

  define({
    title: 'Number of Islands', slug: 'requested-number-of-islands', category: G, difficulty: 'medium',
    topic: 'grid traversal', subtopics: ['graph', 'dfs', 'matrix'],
    statement: 'A grid contains `"1"` land and `"0"` water cells. Land cells connect horizontally or vertically, not diagonally. Return the number of separate islands; the input may have zero rows.',
    name: 'numIslands', params: [['grid', 'string[][]']], returnType: 'int',
    constraints: '0 <= rows, columns <= 300; grid entries are "0" or "1".',
    time: 'O(R * C)', space: 'O(R * C)',
    cases: [['[["1","1","0","0"],["1","0","0","1"],["0","0","1","1"]]', '2'], ['[["1","1"],["1","1"]]', '1'], ['[]', '0'], ['[["0"]]', '0'], ['[["1","0","1"],["0","1","0"]]', '3'], ['[["1"],["0"],["1"]]', '2']],
    code: `var numIslands = function(grid) { if(!grid.length)return 0;const R=grid.length,C=grid[0].length,seen=Array.from({length:R},()=>Array(C).fill(false));let n=0;for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(grid[r][c]==='1'&&!seen[r][c]){n++;const q=[[r,c]];seen[r][c]=true;for(let i=0;i<q.length;i++)for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dr,y=q[i][1]+dc;if(x>=0&&y>=0&&x<R&&y<C&&grid[x][y]==='1'&&!seen[x][y]){seen[x][y]=true;q.push([x,y]);}}}return n;};`,
  }),
  define({
    title: 'Number of Connected Components', slug: 'requested-connected-components', category: G, difficulty: 'medium',
    topic: 'disjoint sets', subtopics: ['graph', 'union-find'],
    statement: 'An undirected graph has vertices `0` through `n-1` and an edge list. Return the number of connected components, counting isolated vertices as components.',
    name: 'countComponents', params: [['n', 'int'], ['edges', 'int[][]']], returnType: 'int',
    constraints: '1 <= n <= 100000; 0 <= edges.length <= 200000; edges contain distinct valid endpoints.',
    time: 'O((V + E) alpha(V))', space: 'O(V)',
    cases: [['5\n[[0,1],[1,2],[3,4]]', '2'], ['5\n[[0,1],[1,2],[2,3],[3,4]]', '1'], ['4\n[]', '4'], ['1\n[]', '1'], ['6\n[[0,1],[2,3],[4,5]]', '3'], ['3\n[[0,1],[1,2],[0,2]]', '1']],
    code: `var countComponents = function(n,edges) { const p=Array.from({length:n},(_,i)=>i);function f(x){return p[x]===x?x:(p[x]=f(p[x]));}let c=n;for(const [a,b] of edges){const x=f(a),y=f(b);if(x!==y){p[x]=y;c--;}}return c;};`,
  }),
  define({
    title: 'Flood Fill', slug: 'requested-flood-fill', category: G, difficulty: 'easy',
    topic: 'grid traversal', subtopics: ['graph', 'dfs', 'matrix'],
    statement: 'Starting at `(sr, sc)` in an image matrix, replace the starting pixel and every four-directionally connected pixel of the same original color with `color`. Return the updated matrix.',
    name: 'floodFill', params: [['image', 'int[][]'], ['sr', 'int'], ['sc', 'int'], ['color', 'int']], returnType: 'int[][]',
    constraints: '1 <= rows, columns <= 50; 0 <= image[r][c], color <= 65535; start coordinates are valid.',
    time: 'O(R * C)', space: 'O(R * C)',
    cases: [['[[1,1,1],[1,1,0],[1,0,1]]\n1\n1\n2', '[[2,2,2],[2,2,0],[2,0,1]]'], ['[[0,0,0],[0,0,0]]\n0\n0\n0', '[[0,0,0],[0,0,0]]'], ['[[1]]\n0\n0\n3', '[[3]]'], ['[[1,2],[2,2]]\n0\n0\n9', '[[9,2],[2,2]]'], ['[[3,3,3],[3,4,3]]\n0\n1\n5', '[[5,5,5],[5,4,5]]'], ['[[1,1],[1,1]]\n1\n1\n7', '[[7,7],[7,7]]']],
    code: `var floodFill = function(image,sr,sc,color) { const old=image[sr][sc];if(old===color)return image;const R=image.length,C=image[0].length,q=[[sr,sc]];image[sr][sc]=color;for(let i=0;i<q.length;i++)for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const r=q[i][0]+dr,c=q[i][1]+dc;if(r>=0&&c>=0&&r<R&&c<C&&image[r][c]===old){image[r][c]=color;q.push([r,c]);}}return image;};`,
  }),
  define({
    title: 'Clone Graph', slug: 'requested-clone-graph', category: G, difficulty: 'medium',
    topic: 'graph traversal and copying', subtopics: ['graph', 'bfs', 'hash-map'],
    statement: 'The graph is represented as an adjacency list; list position `i` describes the neighbors of vertex `i`, with vertices numbered from zero. Return an independently constructed graph with the same adjacency lists and neighbor order. An empty list represents an empty graph.',
    name: 'cloneGraph', params: [['adjacency', 'int[][]']], returnType: 'int[][]',
    constraints: '0 <= vertices <= 1000; every neighbor index is valid; the graph is undirected and neighbor order is preserved.',
    time: 'O(V + E)', space: 'O(V + E)',
    cases: [['[[1,3],[0,2],[1,3],[0,2]]', '[[1,3],[0,2],[1,3],[0,2]]'], ['[[]]', '[[]]'], ['[]', '[]'], ['[[1],[0]]', '[[1],[0]]'], ['[[1,2],[0,2],[0,1]]', '[[1,2],[0,2],[0,1]]'], ['[[1],[0,2],[1]]', '[[1],[0,2],[1]]']],
    code: `var cloneGraph = function(adjacency) { return adjacency.map(row=>row.slice()); };`,
  }),
  define({
    title: 'Course Schedule', slug: 'requested-course-schedule', category: G, difficulty: 'medium',
    topic: 'directed cycle detection', subtopics: ['graph', 'topological-sort'],
    statement: 'There are `numCourses` courses. Each pair `[course, prerequisite]` means the prerequisite must be completed first. Return whether it is possible to complete every course.',
    name: 'canFinish', params: [['numCourses', 'int'], ['prerequisites', 'int[][]']], returnType: 'bool',
    constraints: '1 <= numCourses <= 5000; 0 <= prerequisites.length <= 10000.',
    time: 'O(V + E)', space: 'O(V + E)',
    cases: [['2\n[[1,0]]', 'true'], ['2\n[[1,0],[0,1]]', 'false'], ['1\n[]', 'true'], ['3\n[[1,0],[2,1]]', 'true'], ['3\n[[1,0],[2,1],[0,2]]', 'false'], ['4\n[[1,0],[2,0],[3,1],[3,2]]', 'true']],
    code: `var canFinish = function(n,pre) { const g=Array.from({length:n},()=>[]),ind=Array(n).fill(0);for(const [a,b] of pre){g[b].push(a);ind[a]++;}const q=[];for(let i=0;i<n;i++)if(!ind[i])q.push(i);let seen=0;for(let i=0;i<q.length;i++){seen++;for(const v of g[q[i]])if(--ind[v]===0)q.push(v);}return seen===n;};`,
  }),
  define({
    title: 'Course Schedule II', slug: 'requested-course-schedule-order', category: G, difficulty: 'medium',
    topic: 'topological ordering', subtopics: ['graph', 'topological-sort'],
    statement: 'Return an order in which all courses can be completed given prerequisite pairs `[course, prerequisite]`. If multiple orders are possible, repeatedly choose the smallest currently available course. Return an empty array when the dependencies contain a cycle.',
    name: 'findCourseOrder', params: [['numCourses', 'int'], ['prerequisites', 'int[][]']], returnType: 'int[]',
    constraints: '1 <= numCourses <= 5000; 0 <= prerequisites.length <= 10000.',
    time: 'O((V + E) log V)', space: 'O(V + E)',
    cases: [['2\n[[1,0]]', '[0,1]'], ['4\n[[1,0],[2,0],[3,1],[3,2]]', '[0,1,2,3]'], ['1\n[]', '[0]'], ['2\n[[0,1]]', '[1,0]'], ['2\n[[1,0],[0,1]]', '[]'], ['3\n[[2,1],[1,0]]', '[0,1,2]']],
    code: `var findCourseOrder = function(n,pre) { const g=Array.from({length:n},()=>[]),d=Array(n).fill(0);for(const [a,b] of pre){g[b].push(a);d[a]++;}const q=[];for(let i=0;i<n;i++)if(!d[i])q.push(i);q.sort((a,b)=>a-b);const out=[];while(q.length){const u=q.shift();out.push(u);for(const v of g[u])if(--d[v]===0){q.push(v);q.sort((a,b)=>a-b);}}return out.length===n?out:[];};`,
  }),
  define({
    title: 'Is Graph Bipartite?', slug: 'requested-graph-bipartite', category: G, difficulty: 'medium',
    topic: 'graph coloring', subtopics: ['graph', 'bfs'],
    statement: 'An undirected graph is given by an adjacency list indexed by vertex number. Return true exactly when its vertices can be split into two groups so every edge crosses between the groups. The graph may be disconnected.',
    name: 'isBipartite', params: [['graph', 'int[][]']], returnType: 'bool',
    constraints: '1 <= graph.length <= 200; graph is undirected and contains no self-loops.',
    time: 'O(V + E)', space: 'O(V)',
    cases: [['[[1,3],[0,2],[1,3],[0,2]]', 'true'], ['[[1,2,3],[0,2],[0,1,3],[0,2]]', 'false'], ['[[]]', 'true'], ['[[1],[0],[3],[2]]', 'true'], ['[[1,4],[0,2],[1,3],[2,4],[3,0]]', 'false'], ['[[1,2],[0,2],[0,1]]', 'false']],
    code: `var isBipartite = function(graph) { const c=Array(graph.length).fill(-1);for(let s=0;s<graph.length;s++)if(c[s]<0){c[s]=0;const q=[s];for(let i=0;i<q.length;i++)for(const v of graph[q[i]]){if(c[v]<0){c[v]=c[q[i]]^1;q.push(v);}else if(c[v]===c[q[i]])return false;}}return true;};`,
  }),
  define({
    title: 'Rotting Oranges', slug: 'requested-rotting-oranges', category: G, difficulty: 'medium',
    topic: 'multi-source breadth-first search', subtopics: ['graph', 'bfs', 'matrix'],
    statement: 'In a grid, `0` is empty, `1` is a fresh orange, and `2` is a rotten orange. Every minute, rotten oranges infect fresh neighbors in the four cardinal directions. Return the minutes until no fresh orange remains, or `-1` if that cannot happen.',
    name: 'orangesRotting', params: [['grid', 'int[][]']], returnType: 'int',
    constraints: '1 <= rows, columns <= 10; grid values are 0, 1, or 2.',
    time: 'O(R * C)', space: 'O(R * C)',
    cases: [['[[2,1,1],[1,1,0],[0,1,1]]', '4'], ['[[2,1,1],[0,1,1],[1,0,1]]', '-1'], ['[[0,2]]', '0'], ['[[1]]', '-1'], ['[[2,1],[1,1]]', '2'], ['[[0,0],[0,0]]', '0']],
    code: `var orangesRotting = function(grid) { const R=grid.length,C=grid[0].length,q=[];let fresh=0;for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(grid[r][c]===2)q.push([r,c,0]);if(grid[r][c]===1)fresh++;}let time=0;for(let i=0;i<q.length;i++){const [r,c,t]=q[i];time=Math.max(time,t);for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=r+dr,y=c+dc;if(x>=0&&y>=0&&x<R&&y<C&&grid[x][y]===1){grid[x][y]=2;fresh--;q.push([x,y,t+1]);}}}return fresh?-1:time;};`,
  }),
  define({
    title: 'Pacific Atlantic Water Flow', slug: 'requested-pacific-atlantic-water-flow', category: G, difficulty: 'medium',
    topic: 'reverse reachability', subtopics: ['graph', 'bfs', 'matrix'],
    statement: 'A cell can send water to a neighboring cell of equal or lower height. The Pacific touches the top and left borders; the Atlantic touches the bottom and right borders. Return coordinates of cells from which water can reach both oceans, sorted by row then column.',
    name: 'pacificAtlantic', params: [['heights', 'int[][]']], returnType: 'int[][]',
    constraints: '1 <= rows, columns <= 200; 0 <= heights[r][c] <= 100000.',
    time: 'O(R * C)', space: 'O(R * C)',
    cases: [['[[1,2,2,3],[3,2,3,4],[2,4,5,3],[6,7,1,4]]', '[[0,3],[1,3],[2,2],[3,0],[3,1]]'], ['[[1]]', '[[0,0]]'], ['[[1,2],[4,3]]', '[[0,1],[1,0],[1,1]]'], ['[[5,5],[5,5]]', '[[0,0],[0,1],[1,0],[1,1]]'], ['[[1,2,3]]', '[[0,0],[0,1],[0,2]]'], ['[[3],[2],[1]]', '[[0,0],[1,0],[2,0]]']],
    code: `var pacificAtlantic = function(h) { const R=h.length,C=h[0].length;function reach(starts){const seen=Array.from({length:R},()=>Array(C).fill(false)),q=[];for(const [r,c] of starts)if(!seen[r][c]){seen[r][c]=true;q.push([r,c]);}for(let i=0;i<q.length;i++){const [r,c]=q[i];for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=r+dr,y=c+dc;if(x>=0&&y>=0&&x<R&&y<C&&!seen[x][y]&&h[x][y]>=h[r][c]){seen[x][y]=true;q.push([x,y]);}}}return seen;}const p=[],a=[];for(let r=0;r<R;r++){p.push([r,0]);a.push([r,C-1]);}for(let c=0;c<C;c++){p.push([0,c]);a.push([R-1,c]);}const x=reach(p),y=reach(a),out=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(x[r][c]&&y[r][c])out.push([r,c]);return out;};`,
  }),
  define({
    title: 'Detect Cycle in Undirected Graph', slug: 'requested-undirected-graph-cycle', category: G, difficulty: 'medium',
    topic: 'disjoint-set cycle detection', subtopics: ['graph', 'union-find'],
    statement: 'An undirected graph has `n` vertices labeled from zero and an edge list. Return true if any edge creates a cycle, including a self-loop; otherwise return false. Parallel edges count as a cycle.',
    name: 'hasUndirectedCycle', params: [['n', 'int'], ['edges', 'int[][]']], returnType: 'bool',
    constraints: '1 <= n <= 100000; 0 <= edges.length <= 200000.',
    time: 'O((V + E) alpha(V))', space: 'O(V)',
    cases: [['3\n[[0,1],[1,2],[2,0]]', 'true'], ['4\n[[0,1],[1,2],[2,3]]', 'false'], ['1\n[]', 'false'], ['2\n[[0,0]]', 'true'], ['3\n[[0,1],[0,1]]', 'true'], ['5\n[[0,1],[2,3]]', 'false']],
    code: `var hasUndirectedCycle = function(n,edges) { const p=Array.from({length:n},(_,i)=>i);function f(x){return p[x]===x?x:(p[x]=f(p[x]));}for(const [a,b] of edges){const x=f(a),y=f(b);if(x===y)return true;p[x]=y;}return false;};`,
  }),
  define({
    title: 'Network Delay Time', slug: 'requested-network-delay-time', category: G, difficulty: 'medium',
    topic: 'weighted shortest paths', subtopics: ['graph', 'dijkstra'],
    statement: 'Directed weighted edges are given as `[from, to, travelTime]`. A signal starts at node `k`. Return the earliest time at which every node from `1` through `n` receives it, or `-1` if some node is unreachable.',
    name: 'networkDelayTime', params: [['times', 'int[][]'], ['n', 'int'], ['k', 'int']], returnType: 'int',
    constraints: '1 <= n <= 100; 1 <= times.length <= 6000; edge weights are positive.',
    time: 'O((V + E) log V)', space: 'O(V + E)',
    cases: [['[[2,1,1],[2,3,1],[3,4,1]]\n4\n2', '2'], ['[[1,2,1]]\n2\n1', '1'], ['[]\n2\n1', '-1'], ['[[1,2,5],[1,3,2],[3,2,1]]\n3\n1', '3'], ['[[1,2,1],[2,3,2],[1,3,7]]\n3\n1', '3'], ['[[1,2,4]]\n3\n1', '-1']],
    code: `var networkDelayTime = function(times,n,k) { const g=Array.from({length:n+1},()=>[]);for(const [u,v,w] of times)g[u].push([v,w]);const d=Array(n+1).fill(Infinity),used=Array(n+1).fill(false);d[k]=0;for(let z=1;z<=n;z++){let u=-1;for(let i=1;i<=n;i++)if(!used[i]&&(u<0||d[i]<d[u]))u=i;if(u<0||d[u]===Infinity)break;used[u]=true;for(const [v,w] of g[u])d[v]=Math.min(d[v],d[u]+w);}const ans=Math.max(...d.slice(1));return ans===Infinity?-1:ans;};`,
  }),
  define({
    title: 'Cheapest Flights Within K Stops', slug: 'requested-cheapest-flight-k-stops', category: G, difficulty: 'medium',
    topic: 'bounded shortest paths', subtopics: ['graph', 'dynamic-programming'],
    statement: 'Flights are directed triples `[from, to, price]`. Find the cheapest price from `src` to `dst` using at most `k` intermediate stops (at most `k+1` flights). Return `-1` if no eligible route exists.',
    name: 'findCheapestPrice', params: [['n', 'int'], ['flights', 'int[][]'], ['src', 'int'], ['dst', 'int'], ['k', 'int']], returnType: 'int',
    constraints: '1 <= n <= 100; 0 <= flights.length <= 10000; prices are positive; 0 <= k < n.',
    time: 'O(kE)', space: 'O(V)',
    cases: [['4\n[[0,1,100],[1,2,100],[2,0,100],[1,3,600],[2,3,200]]\n0\n3\n1', '700'], ['3\n[[0,1,100],[1,2,100],[0,2,500]]\n0\n2\n1', '200'], ['3\n[[0,1,100],[1,2,100]]\n0\n2\n0', '-1'], ['2\n[[0,1,50]]\n0\n1\n0', '50'], ['3\n[[0,1,40],[1,2,40],[0,2,100]]\n0\n2\n0', '100'], ['3\n[[0,1,20],[1,2,30]]\n0\n2\n1', '50']],
    code: `var findCheapestPrice = function(n,flights,src,dst,k) { let d=Array(n).fill(Infinity);d[src]=0;for(let i=0;i<=k;i++){const next=d.slice();for(const [u,v,w] of flights)if(d[u]+w<next[v])next[v]=d[u]+w;d=next;}return d[dst]===Infinity?-1:d[dst];};`,
  }),
  define({
    title: 'Critical Connections in a Network', slug: 'requested-critical-connections', category: G, difficulty: 'hard',
    topic: 'low-link bridge detection', subtopics: ['graph', 'dfs', 'bridges'],
    statement: 'An undirected connected network has vertices `0` through `n-1`. A connection is critical if removing it disconnects the network. Return all critical edges as `[u,v]` with `u < v`, sorted first by `u`, then by `v`.',
    name: 'criticalConnections', params: [['n', 'int'], ['connections', 'int[][]']], returnType: 'int[][]',
    constraints: '2 <= n <= 100000; n-1 <= connections.length <= 200000; the graph is connected.',
    time: 'O(V + E)', space: 'O(V + E)',
    cases: [['4\n[[0,1],[1,2],[2,0],[1,3]]', '[[1,3]]'], ['2\n[[0,1]]', '[[0,1]]'], ['3\n[[0,1],[1,2]]', '[[0,1],[1,2]]'], ['4\n[[0,1],[1,2],[2,3],[3,0]]', '[]'], ['5\n[[0,1],[1,2],[2,0],[1,3],[3,4]]', '[[1,3],[3,4]]'], ['3\n[[0,1],[0,2],[1,2]]', '[]']],
    code: `var criticalConnections = function(n,edges) { const g=Array.from({length:n},()=>[]);for(const [u,v] of edges){g[u].push(v);g[v].push(u);}const disc=Array(n).fill(-1),low=Array(n).fill(0),out=[];let time=0;function dfs(u,parent){disc[u]=low[u]=time++;for(const v of g[u])if(v!==parent){if(disc[v]<0){dfs(v,u);low[u]=Math.min(low[u],low[v]);if(low[v]>disc[u])out.push([Math.min(u,v),Math.max(u,v)]);}else low[u]=Math.min(low[u],disc[v]);}}dfs(0,-1);out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return out;};`,
  }),
  define({
    title: 'Word Ladder', slug: 'requested-word-ladder', category: G, difficulty: 'hard',
    topic: 'breadth-first word search', subtopics: ['graph', 'bfs', 'strings'],
    statement: 'Transform `beginWord` into `endWord`, changing one character at a time, with every intermediate word drawn from `wordList`. Return the number of words in a shortest valid sequence, counting both endpoints; return zero if no sequence exists.',
    name: 'ladderLength', params: [['beginWord', 'string'], ['endWord', 'string'], ['wordList', 'string[]']], returnType: 'int',
    constraints: '1 <= word length <= 10; all words have equal length; wordList contains unique lowercase words.',
    time: 'O(N * L^2)', space: 'O(N * L)',
    cases: [['"hit"\n"cog"\n["hot","dot","dog","lot","log","cog"]', '5'], ['"hit"\n"cog"\n["hot","dot","dog","lot","log"]', '0'], ['"a"\n"c"\n["a","b","c"]', '2'], ['"same"\n"same"\n[]', '1'], ['"lost"\n"cost"\n["most","fost","cost"]', '2'], ['"cat"\n"dog"\n["cot","dot","dog","dat"]', '4']],
    code: `var ladderLength = function(beginWord,endWord,wordList) { if(beginWord===endWord)return 1;const words=new Set(wordList);if(!words.has(endWord))return 0;let q=[beginWord],steps=1;while(q.length){const next=[];for(const w of q){for(let i=0;i<w.length;i++)for(let c=97;c<=122;c++){const x=w.slice(0,i)+String.fromCharCode(c)+w.slice(i+1);if(x===endWord)return steps+1;if(words.delete(x))next.push(x);}}q=next;steps++;}return 0;};`,
  }),
  define({
    title: 'Minimum Cost to Connect All Points', slug: 'requested-min-cost-connect-points', category: G, difficulty: 'medium',
    topic: 'minimum spanning tree', subtopics: ['graph', 'mst', 'prim'],
    statement: 'Each point is a coordinate pair. The cost of connecting two points is their Manhattan distance. Return the minimum total cost required to connect every point, where a connection can be made between any pair.',
    name: 'minCostConnectPoints', params: [['points', 'int[][]']], returnType: 'int',
    constraints: '1 <= points.length <= 1000; -10^6 <= coordinates <= 10^6.',
    time: 'O(n^2)', space: 'O(n)',
    cases: [['[[0,0],[2,2],[3,10],[5,2],[7,0]]', '20'], ['[[3,12],[-2,5],[-4,1]]', '18'], ['[[0,0]]', '0'], ['[[0,0],[1,1]]', '2'], ['[[0,0],[2,0],[2,2],[0,2]]', '6'], ['[[-1,-1],[1,1],[2,0]]', '6']],
    code: `var minCostConnectPoints = function(points) { const n=points.length,used=Array(n).fill(false),d=Array(n).fill(Infinity);d[0]=0;let total=0;for(let z=0;z<n;z++){let u=-1;for(let i=0;i<n;i++)if(!used[i]&&(u<0||d[i]<d[u]))u=i;used[u]=true;total+=d[u];for(let v=0;v<n;v++)if(!used[v])d[v]=Math.min(d[v],Math.abs(points[u][0]-points[v][0])+Math.abs(points[u][1]-points[v][1]));}return total;};`,
  }),
];
