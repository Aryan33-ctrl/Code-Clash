import { buildProblem } from './helper.js';

export const LINKED_LISTS_PROBLEMS = [
  buildProblem({
    title: 'Reverse Singly Linked List',
    slug: 'reverse-linked-list',
    category: 'linked-lists',
    difficulty: 'beginner',
    subtopics: ['linked-list', 'reversal'],
    statement:
      'Given the `head` of a singly linked list, reverse the list, and return the reversed list.',
    inputFormat: 'Line 1: JSON array representing linked list node values',
    outputFormat: 'JSON array of reversed linked list values',
    constraints: '0 <= nodes <= 5000\n-5000 <= Node.val <= 5000',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'reverseList',
      params: [{ name: 'head', type: 'ListNode' }],
      returnType: 'ListNode',
    },
    sampleTests: [
      { input: '[1,2,3,4,5]', expectedOutput: '[5,4,3,2,1]', explanation: 'Reversing 1->2->3->4->5 produces 5->4->3->2->1.' },
      { input: '[1,2]', expectedOutput: '[2,1]', explanation: 'Reversing 1->2 produces 2->1.' },
    ],
    hiddenTests: [
      { input: '[]', expectedOutput: '[]' },
      { input: '[42]', expectedOutput: '[42]' },
      { input: '[-1,0,1]', expectedOutput: '[1,0,-1]' },
      { input: '[9,8,7,6,5,4]', expectedOutput: '[4,5,6,7,8,9]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var reverseList = function(head) {\n  let prev = null, cur = head;\n  while (cur) {\n    const nxt = cur.next;\n    cur.next = prev;\n    prev = cur;\n    cur = nxt;\n  }\n  return prev;\n};',
    },
  }),

  buildProblem({
    title: 'Middle of the Linked List',
    slug: 'middle-of-linked-list',
    category: 'linked-lists',
    difficulty: 'easy',
    subtopics: ['linked-list', 'fast-slow-pointers'],
    statement:
      'Given the `head` of a singly linked list, return the middle node of the linked list.\n\nIf there are two middle nodes (even length), return the **second** middle node.',
    inputFormat: 'Line 1: JSON array representing linked list node values',
    outputFormat: 'JSON array from the middle node to the end',
    constraints: '1 <= nodes <= 100\n1 <= Node.val <= 100',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'middleNode',
      params: [{ name: 'head', type: 'ListNode' }],
      returnType: 'ListNode',
    },
    sampleTests: [
      { input: '[1,2,3,4,5]', expectedOutput: '[3,4,5]', explanation: 'The middle node is 3.' },
      { input: '[1,2,3,4,5,6]', expectedOutput: '[4,5,6]', explanation: 'With two middles (3 and 4), return the second middle node (4).' },
    ],
    hiddenTests: [
      { input: '[1]', expectedOutput: '[1]' },
      { input: '[1,2]', expectedOutput: '[2]' },
      { input: '[10,20,30]', expectedOutput: '[20,30]' },
      { input: '[7,8,9,10]', expectedOutput: '[9,10]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var middleNode = function(head) {\n  let slow = head, fast = head;\n  while (fast && fast.next) {\n    slow = slow.next;\n    fast = fast.next.next;\n  }\n  return slow;\n};',
    },
  }),

  buildProblem({
    title: 'Merge Two Sorted Linked Lists',
    slug: 'merge-two-sorted-lists',
    category: 'linked-lists',
    difficulty: 'medium',
    subtopics: ['linked-list', 'merge-operations'],
    statement:
      'You are given the heads of two sorted singly linked lists `list1` and `list2`.\n\nMerge the two lists into one sorted list by splicing together the nodes of the first two lists, and return the head of the merged linked list.',
    inputFormat: 'Line 1: JSON array for list1\nLine 2: JSON array for list2',
    outputFormat: 'JSON array of merged sorted linked list',
    constraints: '0 <= list1.length, list2.length <= 500\n-100 <= Node.val <= 100',
    timeComplexity: 'O(n + m)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'mergeTwoLists',
      params: [{ name: 'list1', type: 'ListNode' }, { name: 'list2', type: 'ListNode' }],
      returnType: 'ListNode',
    },
    sampleTests: [
      { input: '[1,2,4]\n[1,3,4]', expectedOutput: '[1,1,2,3,4,4]', explanation: 'Merged in non-decreasing order.' },
      { input: '[]\n[0]', expectedOutput: '[0]', explanation: 'Merging an empty list with [0] gives [0].' },
    ],
    hiddenTests: [
      { input: '[]\n[]', expectedOutput: '[]' },
      { input: '[1,5,9]\n[2,3,6]', expectedOutput: '[1,2,3,5,6,9]' },
      { input: '[-10,-5]\n[-7,-3]', expectedOutput: '[-10,-7,-5,-3]' },
      { input: '[1,2,3]\n[]', expectedOutput: '[1,2,3]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var mergeTwoLists = function(list1, list2) {\n  const dummy = new ListNode(0);\n  let tail = dummy;\n  while (list1 && list2) {\n    if (list1.val <= list2.val) { tail.next = list1; list1 = list1.next; }\n    else { tail.next = list2; list2 = list2.next; }\n    tail = tail.next;\n  }\n  tail.next = list1 || list2;\n  return dummy.next;\n};',
    },
  }),

  buildProblem({
    title: 'Find Cycle Entry in Functional List',
    slug: 'find-duplicate-floyd-cycle',
    category: 'linked-lists',
    difficulty: 'hard',
    subtopics: ['cycle-detection', 'fast-slow-pointers'],
    statement:
      'Given an array `nums` of `n + 1` integers where each integer is in the range `[1, n]` inclusive, there is at least one repeated number.\n\nTreating `i -> nums[i]` as a linked list with a cycle, use Floyd\'s tortoise-and-hare cycle detection algorithm to find the duplicate number in `O(1)` extra space without modifying `nums`.',
    inputFormat: 'Line 1: JSON integer array nums',
    outputFormat: 'Single integer: the duplicate number',
    constraints: '1 <= n <= 10^5\nnums.length == n + 1\n1 <= nums[i] <= n',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'findDuplicateCycle',
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '[1,3,4,2,2]', expectedOutput: '2', explanation: '2 is the repeated number.' },
      { input: '[3,1,3,4,2]', expectedOutput: '3', explanation: '3 is the repeated number.' },
    ],
    hiddenTests: [
      { input: '[1,1]', expectedOutput: '1' },
      { input: '[2,2,2,2,2]', expectedOutput: '2' },
      { input: '[1,4,4,2,3]', expectedOutput: '4' },
      { input: '[5,4,3,2,1,5]', expectedOutput: '5' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var findDuplicateCycle = function(nums) {\n  let slow = nums[0], fast = nums[0];\n  do {\n    slow = nums[slow];\n    fast = nums[nums[fast]];\n  } while (slow !== fast);\n  slow = nums[0];\n  while (slow !== fast) {\n    slow = nums[slow];\n    fast = nums[fast];\n  }\n  return slow;\n};',
    },
  }),

  buildProblem({
    title: 'Reverse Nodes in k-Group',
    slug: 'reverse-nodes-k-group',
    category: 'linked-lists',
    difficulty: 'advanced',
    subtopics: ['linked-list', 'reversal'],
    statement:
      'Given the `head` of a linked list, reverse the nodes of the list `k` at a time, and return the modified list.\n\nIf the number of remaining nodes is not a multiple of `k`, leave the remaining nodes at the end in their original order.',
    inputFormat: 'Line 1: JSON array representing linked list\nLine 2: integer k',
    outputFormat: 'JSON array of modified linked list',
    constraints: '1 <= nodes <= 5000\n1 <= k <= nodes',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    functionSignature: {
      name: 'reverseKGroup',
      params: [{ name: 'head', type: 'ListNode' }, { name: 'k', type: 'int' }],
      returnType: 'ListNode',
    },
    sampleTests: [
      { input: '[1,2,3,4,5]\n2', expectedOutput: '[2,1,4,3,5]', explanation: 'Groups of 2 reversed: [2,1], [4,3], remaining [5].' },
      { input: '[1,2,3,4,5]\n3', expectedOutput: '[3,2,1,4,5]', explanation: 'First group [1,2,3] reversed to [3,2,1]; remaining [4,5] unchanged.' },
    ],
    hiddenTests: [
      { input: '[1]\n1', expectedOutput: '[1]' },
      { input: '[1,2,3,4]\n4', expectedOutput: '[4,3,2,1]' },
      { input: '[1,2,3,4,5,6]\n2', expectedOutput: '[2,1,4,3,6,5]' },
      { input: '[1,2,3]\n1', expectedOutput: '[1,2,3]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var reverseKGroup = function(head, k) {\n  if (k <= 1 || !head) return head;\n  const dummy = new ListNode(0, head);\n  let groupPrev = dummy;\n  while (true) {\n    let kth = groupPrev;\n    for (let i = 0; i < k && kth; i++) kth = kth.next;\n    if (!kth) break;\n    const groupNext = kth.next;\n    let prev = groupNext, cur = groupPrev.next;\n    while (cur !== groupNext) {\n      const nxt = cur.next;\n      cur.next = prev;\n      prev = cur;\n      cur = nxt;\n    }\n    const tmp = groupPrev.next;\n    groupPrev.next = kth;\n    groupPrev = tmp;\n  }\n  return dummy.next;\n};',
    },
  }),
];
