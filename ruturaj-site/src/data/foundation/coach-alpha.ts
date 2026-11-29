import type { Coach } from '@/engine/types';

/**
 * Coaching cards for the DSA track (Apna Alpha, Java). Same shape as the
 * course cards: the recommendation, the evidence stated apart from it, how to
 * go further, and the artefact that makes "done" checkable.
 */
export const ALPHA_COACH: Record<string, Coach> = {
  'al-basics': {
    doThis: 'Run these lectures at 1.5x–2x and type every example. Create one public alpha-java-dsa repo today and commit each chapter’s code into its own folder.',
    why: 'You already write C and Python, so the ideas are known; what is new is Java syntax. Speed through it and save the hours for the DSA chapters, where interviews are decided.',
    harder: 'Solve every practice question in the chapter without looking at the solution first. If one takes more than 20 minutes, mark it for Sunday.',
    proof: 'Repo created · chapter folder committed · questions solved',
  },
  'al-loops': {
    doThis: 'Do every pattern problem by hand on paper first — rows, columns, what prints at (i, j) — then code it.',
    why: 'Pattern problems are not asked in SDE interviews, but they train exactly the nested-loop index reasoning that matrix and DP problems need later.',
    harder: 'Write the butterfly and rhombus patterns with one function that takes n, no copy-paste between halves.',
    proof: 'All patterns committed · one function per pattern',
  },
  'al-arrays': {
    doThis: 'For every array problem, say the brute force first, then the better approach, then the time and space complexity — out loud, before coding.',
    why: 'Arrays, searching and sorting are the base of most SDE-1 coding rounds, and interviewers score the reasoning, not only the final code.',
    harder: 'Implement binary search from memory three ways: iterative, recursive, and lower-bound. Then solve LeetCode 704 and 35.',
    proof: 'Sorting algorithms written from memory · binary search variants committed',
  },
  'al-2d-strings': {
    doThis: 'Dry-run every 2D problem on a 3x3 grid on paper before coding — spiral order and boundary traversal especially.',
    why: 'Matrix traversal and string manipulation are where off-by-one errors cost the most time in a timed round.',
    harder: 'Learn why String is immutable and when StringBuilder matters; explain it in two sentences.',
    proof: 'Spiral matrix and string problems committed · StringBuilder note written',
  },
  'al-recursion': {
    doThis: 'Draw the recursion tree for every problem before writing code: base case, the work at each call, what returns.',
    why: 'Trees, backtracking, merge sort and DP are all recursion underneath; candidates who cannot draw the call tree usually stall later in the course.',
    harder: 'Write merge sort and quick sort from a blank file without notes, and state their time and space complexity.',
    proof: 'Recursion trees drawn · merge sort and quick sort from memory',
  },
  'al-techniques': {
    doThis: 'After every problem from here on, write its time and space complexity as a comment at the top of the file.',
    why: 'Complexity analysis is asked in almost every coding round; making it a habit now costs nothing later.',
    harder: 'For each greedy problem, write one sentence on why the greedy choice is safe, or find the counter-example that breaks it.',
    proof: 'Complexity comment on every file · greedy proofs written',
  },
  'al-oop': {
    doThis: 'Model one real thing from your work — a test runner, a job queue — as Java classes using inheritance and an interface.',
    why: 'OOP concepts come up in low-level design and Java interviews, and a model of something you know is easier to explain than a textbook Animal class.',
    harder: 'Explain the difference between an abstract class and an interface, and when you would choose each.',
    proof: 'One small class model committed · the two-sentence answer written',
  },
  'al-linear': {
    doThis: 'Implement each structure by hand first — your own linked list, stack and queue — and only then use the collections version.',
    why: 'Linked-list pointer problems and stack or queue design questions are common in SDE-1 loops, and they test whether you understand the structure, not the library.',
    harder: 'Reverse a linked list iteratively and recursively from memory; then do LeetCode 206, 21 and 141.',
    proof: 'Own LinkedList, Stack and Queue classes committed',
  },
  'al-trees': {
    doThis: 'Write every traversal recursively and iteratively, and solve each tree question by asking what the function returns for a single node.',
    why: 'Tree questions appear often in SDE interviews, and "what does this return for one node" is the reasoning that cracks most of them.',
    harder: 'Do LeetCode 104, 543 and 236 (height, diameter, LCA) after this chapter, timed at 25 minutes each.',
    proof: 'Traversals both ways · three LeetCode tree problems logged',
  },
  'al-advanced': {
    doThis: 'For every graph problem, first write down whether it is BFS, DFS, shortest path or MST, and why — before coding.',
    why: 'Hash maps show up inside a large share of interview solutions, and graph problems are where pattern recognition matters most.',
    harder: 'Implement Dijkstra with a PriorityQueue from memory and state its complexity. Then do LeetCode 200 and 207.',
    proof: 'HashMap, Trie and graph implementations committed · two graph problems logged',
  },
  'al-dp': {
    doThis: 'For each DP problem, write the recursive solution first, then add memoization, then convert to tabulation — three versions, one file.',
    why: 'Dynamic programming is the topic candidates fear most; the recursion → memo → table progression is the method that makes it repeatable.',
    harder: 'State the DP state and transition in one line before coding. Then do LeetCode 70, 198 and 1143.',
    proof: 'Three versions per DP problem committed · three LeetCode DP problems logged',
  },
};
