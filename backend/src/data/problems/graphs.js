import { buildProblem } from './helper.js';

export const GRAPHS_PROBLEMS = [
  buildProblem({
    title: 'Number of Connected Components',
    slug: 'number-connected-components',
    category: 'graphs',
    difficulty: 'beginner',
    subtopics: ['connected-components', 'bfs', 'dfs'],
    statement:
      'You have an undirected graph of `n` nodes labeled `0` to `n - 1` and an array `edges` where `edges[i] = [u, v]` connects `u` and `v`.\n\nReturn the number of connected components in the graph.',
    inputFormat: 'Line 1: integer n\nLine 2: JSON 2D integer array edges',
    outputFormat: 'Single integer: number of connected components',
    constraints: '1 <= n <= 2000\n0 <= edges.length <= 5000',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    functionSignature: {
      name: 'countComponents',
      params: [{ name: 'n', type: 'int' }, { name: 'edges', type: 'int[][]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '5\n[[0,1],[1,2],[3,4]]', expectedOutput: '2', explanation: '{0,1,2} and {3,4} form 2 components.' },
      { input: '5\n[[0,1],[1,2],[2,3],[3,4]]', expectedOutput: '1', explanation: 'All nodes are connected.' },
    ],
    hiddenTests: [
      { input: '4\n[]', expectedOutput: '4' },
      { input: '1\n[]', expectedOutput: '1' },
      { input: '6\n[[0,1],[2,3],[4,5]]', expectedOutput: '3' },
      { input: '3\n[[0,1],[1,2],[0,2]]', expectedOutput: '1' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var countComponents = function(n, edges) {\n  const p = Array.from({ length: n }, (_, i) => i);\n  const find = (x) => p[x] === x ? x : (p[x] = find(p[x]));\n  let comps = n;\n  for (const [u, v] of edges) {\n    const ru = find(u), rv = find(v);\n    if (ru !== rv) { p[ru] = rv; comps--; }\n  }\n  return comps;\n};',
    },
  }),

  buildProblem({
    title: 'Check Bipartite Graph (2-Coloring)',
    slug: 'check-bipartite-graph',
    category: 'graphs',
    difficulty: 'easy',
    subtopics: ['bipartite-graphs', 'bfs', 'dfs'],
    statement:
      'Given an undirected graph of `n` nodes (`0..n-1`) and edge list `edges`, return `true` if and only if the graph is **bipartite** (its vertices can be partitioned into two sets such that every edge connects vertices from different sets).',
    inputFormat: 'Line 1: integer n\nLine 2: JSON 2D integer array edges',
    outputFormat: 'Boolean: true or false',
    constraints: '1 <= n <= 2000\n0 <= edges.length <= 10^4',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    functionSignature: {
      name: 'isBipartiteGraph',
      params: [{ name: 'n', type: 'int' }, { name: 'edges', type: 'int[][]' }],
      returnType: 'bool',
    },
    sampleTests: [
      { input: '4\n[[0,1],[1,2],[2,3],[3,0]]', expectedOutput: 'true', explanation: 'Even cycle (4-cycle) is 2-colorable.' },
      { input: '3\n[[0,1],[1,2],[2,0]]', expectedOutput: 'false', explanation: 'Odd cycle (triangle) cannot be 2-colored.' },
    ],
    hiddenTests: [
      { input: '1\n[]', expectedOutput: 'true' },
      { input: '4\n[[0,1],[2,3]]', expectedOutput: 'true' },
      { input: '5\n[[0,1],[1,2],[2,3],[3,4],[4,0]]', expectedOutput: 'false' },
      { input: '4\n[[0,2],[0,3],[1,2],[1,3]]', expectedOutput: 'true' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var isBipartiteGraph = function(n, edges) {\n  const adj = Array.from({ length: n }, () => []);\n  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }\n  const col = new Array(n).fill(-1);\n  for (let i = 0; i < n; i++) {\n    if (col[i] !== -1) continue;\n    col[i] = 0; const q = [i];\n    while (q.length) {\n      const u = q.shift();\n      for (const v of adj[u]) {\n        if (col[v] === -1) { col[v] = col[u] ^ 1; q.push(v); }\n        else if (col[v] === col[u]) return false;\n      }\n    }\n  }\n  return true;\n};',
    },
  }),

  buildProblem({
    title: 'Course Schedule Feasibility (Topological Cycle Check)',
    slug: 'course-schedule-dag-check',
    category: 'graphs',
    difficulty: 'medium',
    subtopics: ['topological-sort', 'dag', 'cycle-detection'],
    statement:
      'There are `numCourses` courses labeled `0` to `numCourses - 1`. You are given `prerequisites` where `prerequisites[i] = [a, b]` means you must take course `b` before course `a`.\n\nReturn `true` if it is possible to finish all courses (i.e. the dependency graph is a DAG with no directed cycles), or `false` otherwise.',
    inputFormat: 'Line 1: integer numCourses\nLine 2: JSON 2D integer array prerequisites',
    outputFormat: 'Boolean: true or false',
    constraints: '1 <= numCourses <= 5000\n0 <= prerequisites.length <= 10^4',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    functionSignature: {
      name: 'canFinishCourses',
      params: [{ name: 'numCourses', type: 'int' }, { name: 'prerequisites', type: 'int[][]' }],
      returnType: 'bool',
    },
    sampleTests: [
      { input: '2\n[[1,0]]', expectedOutput: 'true', explanation: 'Take 0 then 1.' },
      { input: '2\n[[1,0],[0,1]]', expectedOutput: 'false', explanation: 'Directed cycle 0 <-> 1 makes completion impossible.' },
    ],
    hiddenTests: [
      { input: '4\n[[1,0],[2,1],[3,2]]', expectedOutput: 'true' },
      { input: '3\n[[0,1],[1,2],[2,0]]', expectedOutput: 'false' },
      { input: '1\n[]', expectedOutput: 'true' },
      { input: '5\n[[1,0],[2,0],[3,1],[3,2],[4,3]]', expectedOutput: 'true' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var canFinishCourses = function(numCourses, prerequisites) {\n  const adj = Array.from({ length: numCourses }, () => []);\n  const ind = new Array(numCourses).fill(0);\n  for (const [a, b] of prerequisites) { adj[b].push(a); ind[a]++; }\n  const q = [];\n  for (let i = 0; i < numCourses; i++) if (ind[i] === 0) q.push(i);\n  let vis = 0;\n  while (q.length) {\n    const u = q.shift(); vis++;\n    for (const v of adj[u]) if (--ind[v] === 0) q.push(v);\n  }\n  return vis === numCourses;\n};',
    },
  }),

  buildProblem({
    title: 'Shortest Paths in Weighted Graph (Dijkstra)',
    slug: 'dijkstra-shortest-paths',
    category: 'graphs',
    difficulty: 'hard',
    subtopics: ['dijkstra', 'shortest-paths', 'priority-queues'],
    statement:
      'Given a directed weighted graph with `n` vertices (`0..n-1`), edge list `edges[i] = [u, v, w]` (`w >= 0`), and a source vertex `src`, return an array `dist` of length `n` where `dist[i]` is the shortest distance from `src` to `i`, or `-1` if `i` is unreachable.',
    inputFormat: 'Line 1: integer n\nLine 2: JSON 2D integer array edges ([u, v, w])\nLine 3: integer src',
    outputFormat: 'JSON integer array of shortest distances',
    constraints: '1 <= n <= 10^4\n0 <= edges.length <= 5 * 10^4\n0 <= w <= 10^5',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V + E)',
    functionSignature: {
      name: 'shortestPathsDijkstra',
      params: [{ name: 'n', type: 'int' }, { name: 'edges', type: 'int[][]' }, { name: 'src', type: 'int' }],
      returnType: 'int[]',
    },
    sampleTests: [
      { input: '4\n[[0,1,4],[0,2,1],[2,1,2],[1,3,1],[2,3,5]]\n0', expectedOutput: '[0,3,1,4]', explanation: '0->2 (1) -> 1 (3) -> 3 (4).' },
      { input: '3\n[[0,1,5]]\n0', expectedOutput: '[0,5,-1]', explanation: 'Vertex 2 is unreachable.' },
    ],
    hiddenTests: [
      { input: '1\n[]\n0', expectedOutput: '[0]' },
      { input: '4\n[[0,1,2],[1,2,3],[0,2,10],[2,3,1]]\n0', expectedOutput: '[0,2,5,6]' },
      { input: '3\n[[1,2,4],[2,0,3]]\n1', expectedOutput: '[7,0,4]' },
      { input: '3\n[[0,1,0],[1,2,0]]\n0', expectedOutput: '[0,0,0]' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var shortestPathsDijkstra = function(n, edges, src) {\n  const adj = Array.from({ length: n }, () => []);\n  for (const [u, v, w] of edges) adj[u].push([v, w]);\n  const dist = new Array(n).fill(Infinity);\n  dist[src] = 0;\n  const h = [[0, src]];\n  const push = (it) => { h.push(it); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };\n  const pop = () => { const t = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; while (true) { let s = i, a = 2*i+1, b = 2*i+2; if (a < h.length && h[a][0] < h[s][0]) s = a; if (b < h.length && h[b][0] < h[s][0]) s = b; if (s === i) break; [h[i], h[s]] = [h[s], h[i]]; i = s; } } return t; };\n  while (h.length) {\n    const [d, u] = pop();\n    if (d !== dist[u]) continue;\n    for (const [v, w] of adj[u]) {\n      if (d + w < dist[v]) { dist[v] = d + w; push([dist[v], v]); }\n    }\n  }\n  return dist.map((d) => (d === Infinity ? -1 : d));\n};',
    },
  }),

  buildProblem({
    title: 'Critical Bridges in Network (Tarjan)',
    slug: 'critical-bridges-tarjan',
    category: 'graphs',
    difficulty: 'advanced',
    subtopics: ['bridges-articulation', 'dfs'],
    statement:
      'There are `n` servers numbered `0` to `n - 1` connected by undirected `connections[i] = [u, v]`. A **critical connection (bridge)** is an edge whose removal increases the number of connected components in the network.\n\nReturn the **number** of critical bridges in the network.',
    inputFormat: 'Line 1: integer n\nLine 2: JSON 2D integer array connections',
    outputFormat: 'Single integer: count of bridges',
    constraints: '2 <= n <= 10^4\nconnections.length <= 5 * 10^4\nNo duplicate edges or self-loops.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    functionSignature: {
      name: 'countCriticalBridges',
      params: [{ name: 'n', type: 'int' }, { name: 'connections', type: 'int[][]' }],
      returnType: 'int',
    },
    sampleTests: [
      { input: '4\n[[0,1],[1,2],[2,0],[1,3]]', expectedOutput: '1', explanation: 'Only edge [1,3] is a bridge.' },
      { input: '2\n[[0,1]]', expectedOutput: '1', explanation: 'Single edge [0,1] is a bridge.' },
    ],
    hiddenTests: [
      { input: '3\n[[0,1],[1,2],[2,0]]', expectedOutput: '0' },
      { input: '4\n[[0,1],[1,2],[2,3]]', expectedOutput: '3' },
      { input: '5\n[[0,1],[1,2],[2,0],[2,3],[3,4]]', expectedOutput: '2' },
      { input: '6\n[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[2,3]]', expectedOutput: '1' },
    ],
    referenceSolution: {
      language: 'javascript',
      code: 'var countCriticalBridges = function(n, connections) {\n  const adj = Array.from({ length: n }, () => []);\n  for (const [u, v] of connections) { adj[u].push(v); adj[v].push(u); }\n  const disc = new Array(n).fill(-1), low = new Array(n).fill(0);\n  let timer = 0, bridges = 0;\n  function dfs(u, p) {\n    disc[u] = low[u] = timer++;\n    for (const v of adj[u]) {\n      if (v === p) continue;\n      if (disc[v] === -1) {\n        dfs(v, u);\n        low[u] = Math.min(low[u], low[v]);\n        if (low[v] > disc[u]) bridges++;\n      } else {\n        low[u] = Math.min(low[u], disc[v]);\n      }\n    }\n  }\n  for (let i = 0; i < n; i++) if (disc[i] === -1) dfs(i, -1);\n  return bridges;\n};',
    },
  }),
];
