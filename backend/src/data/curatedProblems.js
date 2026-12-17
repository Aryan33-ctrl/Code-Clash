import { FUNDAMENTALS_PROBLEMS } from './problems/fundamentals.js';
import { ARRAYS_STRINGS_PROBLEMS } from './problems/arraysStrings.js';
import { SEARCHING_SORTING_PROBLEMS } from './problems/searchingSorting.js';
import { HASHING_PROBLEMS } from './problems/hashing.js';
import { LINKED_LISTS_PROBLEMS } from './problems/linkedLists.js';
import { STACK_QUEUE_PROBLEMS } from './problems/stackQueue.js';
import { RECURSION_BACKTRACKING_PROBLEMS } from './problems/recursionBacktracking.js';
import { TREES_PROBLEMS } from './problems/trees.js';
import { HEAPS_PROBLEMS } from './problems/heaps.js';
import { GREEDY_PROBLEMS } from './problems/greedy.js';
import { GRAPHS_PROBLEMS } from './problems/graphs.js';
import { DP_PROBLEMS } from './problems/dp.js';
import { ADVANCED_PROBLEMS } from './problems/advanced.js';

/**
 * Curated LeetCode-style DSA Question Bank across all 13 categories and 5 difficulty levels.
 * Every problem includes sample tests, hidden tests, starter code for 4 languages,
 * complexity metadata, and a verified reference solution.
 */
export const CURATED_PROBLEMS = [
  ...FUNDAMENTALS_PROBLEMS,
  ...ARRAYS_STRINGS_PROBLEMS,
  ...SEARCHING_SORTING_PROBLEMS,
  ...HASHING_PROBLEMS,
  ...LINKED_LISTS_PROBLEMS,
  ...STACK_QUEUE_PROBLEMS,
  ...RECURSION_BACKTRACKING_PROBLEMS,
  ...TREES_PROBLEMS,
  ...HEAPS_PROBLEMS,
  ...GREEDY_PROBLEMS,
  ...GRAPHS_PROBLEMS,
  ...DP_PROBLEMS,
  ...ADVANCED_PROBLEMS,
];
