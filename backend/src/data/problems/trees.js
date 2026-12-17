import { buildProblem } from './helper.js';

export const TREES_PROBLEMS = [
  buildProblem({
    title: 'Binary Tree Level Order Traversal',
    slug: 'binary-tree-level-order',
    category: 'trees',
    difficulty: 'beginner',
    subtopics: ['binary-trees', 'tree-traversals'],
    statement:
      'Given the `root` of a binary tree, return the level-order traversal of its nodes\' values (from left to right, level by level).',
    inputFormat: 'Line 1: JSON level-order array representing TreeNode root',
    outputFormat: 'JSON 2D integer array of levels',
    constraints: '0 <= nodes <= 2000\n-1000 <= Node.val <= 1000',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    functionSignature: {
      name: 'levelOrder',
      params: [{ name: 'root', type: 'TreeNode' }],
      returnType: 'int[][]',
    },
    sampleTests: [
      { input: '[3,9,20,null,null,15,7]', expectedOutput: '[[3],[9,20],[15,7]]', explanation: 'Three levels: [3], [9,20], [15,7].' },
      { input: '[1]', expectedOutput: '[[1]]', explanation: 'Single root node.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '[]' },
      { input: '[1,2,3,4,5]', expectedOutput: '[[1],[2,3],[4,5]]' },
      { input: '[1,null,2,null,3]', expectedOutput: '[[1],[2],[3]]' },
      { input: '[10,5,15,2,7,null,20]', expectedOutput: '[[10],[5,15],[2,7,20]]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var levelOrder = function(root) {\n  if (!root) return [];\n  const res = [], q = [root];\n  while (q.length) {\n    const sz = q.length, lvl = [];\n    for (let i = 0; i < sz; i++) {\n      const n = q.shift();\n      lvl.push(n.val);\n      if (n.left) q.push(n.left);\n      if (n.right) q.push(n.right);\n    }\n    res.push(lvl);\n  }\n  return res;\n};',
    },
  }),

  buildProblem({
    title: 'Diameter of Binary Tree',
    slug: 'diameter-of-binary-tree',
    category: 'trees',
    difficulty: 'easy',
    subtopics: ['diameter', 'binary-trees'],
    statement:
      'Given the `root` of a binary tree, return the length of the **diameter** of the tree.\n\nThe diameter is the length (number of edges) of the longest path between any two nodes in a tree. This path may or may not pass through the root.',
    inputFormat: 'Line 1: JSON level-order array representing TreeNode root',
    outputFormat: 'Single integer: diameter in edges',
    constraints: '1 <= nodes <= 10^4\n-100 <= Node.val <= 100',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    functionSignature: {
      name: 'diameterOfBinaryTree',
      params: [{ name: 'root', type: 'TreeNode' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,2,3,4,5]', expectedOutput: '3', explanation: 'Longest path is 4->2->1->3 or 5->2->1->3 (3 edges).' },
      { input: '[1,2]', expectedOutput: '1', explanation: 'Path 1->2 has 1 edge.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '0' },
      { input: '[1,2,null,3,null,4]', expectedOutput: '3' },
      { input: '[1,2,3,4,5,null,null,6,null,null,7]', expectedOutput: '4' },
      { input: '[1,2,3,4,5,6,7]', expectedOutput: '4' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var diameterOfBinaryTree = function(root) {\n  let best = 0;\n  function height(node) {\n    if (!node) return 0;\n    const l = height(node.left), r = height(node.right);\n    best = Math.max(best, l + r);\n    return 1 + Math.max(l, r);\n  }\n  height(root);\n  return best;\n};',
    },
  }),

  buildProblem({
    title: 'Validate Binary Search Tree',
    slug: 'validate-binary-search-tree',
    category: 'trees',
    difficulty: 'medium',
    subtopics: ['bst', 'tree-traversals'],
    statement:
      'Given the `root` of a binary tree, determine if it is a valid binary search tree (BST).\n\nA valid BST has every node in the left subtree strictly less than the node\'s key, every node in the right subtree strictly greater than the node\'s key, and both subtrees are also valid BSTs.',
    inputFormat: 'Line 1: JSON level-order array representing TreeNode root',
    outputFormat: 'Boolean: true or false',
    constraints: '1 <= nodes <= 10^4\n-2^31 <= Node.val <= 2^31 - 1',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    functionSignature: {
      name: 'isValidBST',
      params: [{ name: 'root', type: 'TreeNode' }],
      returnType: 'bool',
    },
    sampleTests: [
      { input: '[2,1,3]', expectedOutput: 'true', explanation: '1 < 2 < 3 satisfies BST property.' },
      { input: '[5,1,4,null,null,3,6]', expectedOutput: 'false', explanation: 'Root right child 4 is not greater than 5.' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: 'true' },
      { input: '[2,2,2]', expectedOutput: 'false' },
      { input: '[5,4,6,null,null,3,7]', expectedOutput: 'false' },
      { input: '[10,5,15,null,null,12,20]', expectedOutput: 'true' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var isValidBST = function(root) {\n  function ok(node, lo, hi) {\n    if (!node) return true;\n    if (node.val <= lo || node.val >= hi) return false;\n    return ok(node.left, lo, node.val) && ok(node.right, node.val, hi);\n  }\n  return ok(root, -Infinity, Infinity);\n};',
    },
  }),

  buildProblem({
    title: 'Lowest Common Ancestor in Binary Tree',
    slug: 'lca-binary-tree-values',
    category: 'trees',
    difficulty: 'hard',
    subtopics: ['lca', 'binary-trees'],
    statement:
      'Given the `root` of a binary tree with **unique** node values, and two distinct integer values `p` and `q` guaranteed to exist in the tree, return the value of their Lowest Common Ancestor (LCA).\n\nThe LCA is the deepest node that has both `p` and `q` as descendants (a node can be a descendant of itself).',
    inputFormat: 'Line 1: JSON level-order array representing TreeNode root\nLine 2: integer p\nLine 3: integer q',
    outputFormat: 'Single integer: LCA node value',
    constraints: '2 <= nodes <= 10^4\nAll node values are unique.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    functionSignature: {
      name: 'lowestCommonAncestorVal',
      params: [{ name: 'root', type: 'TreeNode' }, { name: 'p', type: 'int' }, { name: 'q', type: 'int' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[3,5,1,6,2,0,8,null,null,7,4]\n5\n1', expectedOutput: '3', explanation: 'LCA of 5 and 1 is 3.' },
      { input: '[3,5,1,6,2,0,8,null,null,7,4]\n5\n4', expectedOutput: '5', explanation: '5 is an ancestor of 4, so LCA is 5.' },
    ],
    hiddenTests: [
      { input: '[1,2]\n1\n2', expectedOutput: '1' },
      { input: '[3,5,1,6,2,0,8,null,null,7,4]\n7\n4', expectedOutput: '2' },
      { input: '[3,5,1,6,2,0,8]\n6\n0', expectedOutput: '3' },
      { input: '[10,20,30,40,50]\n40\n50', expectedOutput: '20' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var lowestCommonAncestorVal = function(root, p, q) {\n  function lca(node) {\n    if (!node || node.val === p || node.val === q) return node;\n    const l = lca(node.left), r = lca(node.right);\n    if (l && r) return node;\n    return l || r;\n  }\n  const ans = lca(root);\n  return ans ? ans.val : -1;\n};',
    },
  }),

  buildProblem({
    title: 'Binary Tree Maximum Path Sum (Tree DP)',
    slug: 'binary-tree-max-path-sum',
    category: 'trees',
    difficulty: 'advanced',
    subtopics: ['tree-dp', 'binary-trees'],
    statement:
      'A path in a binary tree is a sequence of nodes where each pair of adjacent nodes has an edge. A node can appear at most once in the path, and the path does not need to pass through the root.\n\nReturn the maximum sum of values along any non-empty path.',
    inputFormat: 'Line 1: JSON level-order array representing TreeNode root',
    outputFormat: 'Single integer: maximum path sum',
    constraints: '1 <= nodes <= 3 * 10^4\n-1000 <= Node.val <= 1000',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    functionSignature: {
      name: 'maxPathSum',
      params: [{ name: 'root', type: 'TreeNode' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,2,3]', expectedOutput: '6', explanation: 'Optimal path is 2 -> 1 -> 3 with sum 6.' },
      { input: '[-10,9,20,null,null,15,7]', expectedOutput: '42', explanation: 'Optimal path is 15 -> 20 -> 7 with sum 42.' },
    ],
    hiddenTests: [
      { input: '[-3]', expectedOutput: '-3' },
      { input: '[2,-1]', expectedOutput: '2' },
      { input: '[-2,-1,-3]', expectedOutput: '-1' },
      { input: '[5,4,8,11,null,13,4,7,2,null,null,null,1]', expectedOutput: '48' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var maxPathSum = function(root) {\n  let best = -Infinity;\n  function gain(node) {\n    if (!node) return 0;\n    const l = Math.max(0, gain(node.left));\n    const r = Math.max(0, gain(node.right));\n    best = Math.max(best, node.val + l + r);\n    return node.val + Math.max(l, r);\n  }\n  gain(root);\n  return best;\n};',
    },
  }),
];
