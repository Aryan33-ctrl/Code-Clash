/**
 * Complete DSA Topic & Difficulty Catalog for CodeClash.
 * Used across Question Bank browsing, Contest creation, Room configuration, and Gemini generation.
 */

export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', points: 50, xp: 10 },
  { id: 'easy', label: 'Easy', points: 100, xp: 20 },
  { id: 'medium', label: 'Medium', points: 200, xp: 40 },
  { id: 'hard', label: 'Hard', points: 300, xp: 70 },
  { id: 'advanced', label: 'Advanced', points: 450, xp: 100 },
];

export const DSA_CATEGORIES = [
  {
    id: 'programming-fundamentals',
    label: 'Programming Fundamentals',
    subtopics: [
      'basic-programming',
      'operators',
      'conditions',
      'loops',
      'functions',
      'complexity-analysis',
    ],
  },
  {
    id: 'arrays-and-strings',
    label: 'Arrays and Strings',
    subtopics: [
      'arrays',
      'two-pointers',
      'sliding-window',
      'prefix-sum',
      'difference-arrays',
      'kadane',
      'matrix',
      'string-matching',
      'string-hashing',
      'strings',
    ],
  },
  {
    id: 'searching-and-sorting',
    label: 'Searching and Sorting',
    subtopics: [
      'binary-search',
      'binary-search-on-answer',
      'sorting',
      'custom-comparators',
      'quickselect',
    ],
  },
  {
    id: 'hashing',
    label: 'Hashing',
    subtopics: ['hashmap', 'hashset', 'frequency-counting', 'subarray-hashing'],
  },
  {
    id: 'linked-lists',
    label: 'Linked Lists',
    subtopics: [
      'linked-list',
      'reversal',
      'fast-slow-pointers',
      'cycle-detection',
      'merge-operations',
    ],
  },
  {
    id: 'stack-and-queue',
    label: 'Stack and Queue',
    subtopics: [
      'stack',
      'queue',
      'monotonic-stack',
      'monotonic-queue',
      'deque',
      'expression-evaluation',
      'next-greater-element',
    ],
  },
  {
    id: 'recursion-and-backtracking',
    label: 'Recursion and Backtracking',
    subtopics: [
      'recursion',
      'backtracking',
      'subsets',
      'permutations',
      'combinations',
      'n-queens',
      'sudoku',
      'rat-in-a-maze',
    ],
  },
  {
    id: 'trees',
    label: 'Trees',
    subtopics: [
      'binary-trees',
      'tree-traversals',
      'bst',
      'lca',
      'diameter',
      'balanced-trees',
      'tree-dp',
    ],
  },
  {
    id: 'heaps',
    label: 'Heaps',
    subtopics: ['priority-queues', 'top-k', 'k-way-merge', 'median-data-stream'],
  },
  {
    id: 'greedy-algorithms',
    label: 'Greedy Algorithms',
    subtopics: [
      'greedy',
      'activity-selection',
      'interval-scheduling',
      'job-sequencing',
      'huffman-coding',
    ],
  },
  {
    id: 'graphs',
    label: 'Graphs',
    subtopics: [
      'bfs',
      'dfs',
      'connected-components',
      'cycle-detection',
      'topological-sort',
      'dag',
      'shortest-paths',
      'dijkstra',
      'bellman-ford',
      'floyd-warshall',
      'mst',
      'dsu',
      'bipartite-graphs',
      'bridges-articulation',
      'scc',
      'network-flow',
    ],
  },
  {
    id: 'dynamic-programming',
    label: 'Dynamic Programming',
    subtopics: [
      '1d-dp',
      '2d-dp',
      'knapsack',
      'subsequence-dp',
      'string-dp',
      'lis',
      'lcs',
      'grid-dp',
      'interval-dp',
      'tree-dp',
      'bitmask-dp',
      'digit-dp',
    ],
  },
  {
    id: 'advanced-topics',
    label: 'Advanced Topics',
    subtopics: [
      'trie',
      'segment-tree',
      'fenwick-tree',
      'sparse-table',
      'dsu',
      'bit-manipulation',
      'number-theory',
      'combinatorics',
    ],
  },
];

const TOPIC_ALIASES = new Map([
  ['graph', 'graphs'],
  ['graph-algorithm', 'graphs'],
  ['graph-algorithms', 'graphs'],
  ['graph-problem', 'graphs'],
  ['graph-problems', 'graphs'],
  ['linkedlist', 'linked-lists'],
  ['linkedlists', 'linked-lists'],
  ['strings', 'string-section'],
]);

function topicSlug(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizeTopic(value) {
  const slug = topicSlug(value);
  const category = DSA_CATEGORIES.find(
    (item) => item.id === slug || topicSlug(item.label) === slug
  );
  return category?.id || TOPIC_ALIASES.get(slug) || slug;
}

export function normalizeTopics(topics) {
  if (!Array.isArray(topics)) return [];
  return Array.from(new Set(topics.map(normalizeTopic).filter(Boolean)));
}

export function categoryForTopic(value) {
  const topic = normalizeTopic(value);
  if (topic === 'string-section') return 'arrays-and-strings';
  return DSA_CATEGORIES.find(
    (category) => category.id === topic || category.subtopics.includes(topic)
  )?.id;
}

export const ALL_SUBTOPICS = Array.from(
  new Set(DSA_CATEGORIES.flatMap((c) => c.subtopics))
);
