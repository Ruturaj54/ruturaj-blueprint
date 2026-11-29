import type { FoundationSubject } from '@/engine/types';

/**
 * The DSA track — Apna College "Alpha Placement Course" (Java), from the
 * curriculum PDF Ruturaj supplied on 29 Nov 2026: complete Java, then complete
 * DSA, 400+ videos and 300+ solved questions.
 *
 * Every milestone is a chapter, or a part of a chapter split along the
 * sub-topics the PDF itself lists, in the PDF's own order. Each one means the
 * lectures and that chapter's questions, typed in Java, not just watched.
 * Minutes are our estimate at about 1.25x speed with the questions included;
 * the PDF gives no per-chapter durations.
 *
 * If the course player orders a chapter differently, follow the player and
 * tick the matching part here; the plan picks up the first unticked part.
 */

const part = (n: number, title: string, minutes: number, proof: 'watch' | 'implement' | 'exercise' | 'notes' = 'exercise', mandatory = true) => ({
  id: `al-${String(n).padStart(2, '0')}`,
  title,
  proof,
  mandatory,
  estMinutes: minutes,
});

export const ALPHA_SUBJECTS: readonly FoundationSubject[] = [
  {
    id: 'al-basics',
    tier: 0,
    name: 'Java · Basics of Programming',
    source: 'Apna Alpha · Java',
    track: 'java',
    blurb: 'You already program in C and Python, so this is about Java syntax and speed, not new ideas.',
    milestones: [
      part(1, 'Flowcharts & pseudocode — decision making, examples', 45, 'watch'),
      part(2, 'Variables & data types — first Java program, input/output, how Java code runs', 60, 'implement'),
      part(3, 'Conditional statements — if/else, else-if, nested, switch', 60),
      part(4, 'Operators — arithmetic, relational, logical, assignment', 45),
    ],
  },
  {
    id: 'al-loops',
    tier: 0,
    name: 'Java · Loops & Functions',
    source: 'Apna Alpha · Java',
    track: 'java',
    blurb: 'Loops, the pattern problems that train nested-loop thinking, and functions.',
    milestones: [
      part(5, 'Loops — for, while, do-while, break & continue', 60),
      part(6, 'Patterns — nested loops, basic patterns', 60),
      part(7, 'Advanced patterns — butterfly, Floyd’s triangle, rhombus', 75),
      part(8, 'Functions — calling, pass by value, scope', 60),
    ],
  },
  {
    id: 'al-arrays',
    tier: 0,
    name: 'Java · Arrays',
    source: 'Apna Alpha · Java',
    track: 'dsa',
    blurb: 'Where interview DSA starts: arrays in memory, then searching and sorting.',
    milestones: [
      part(9, 'Arrays — arrays in memory, passing arrays to functions', 60),
      part(10, 'Arrays — interview problems', 90),
      part(11, 'Searching — linear search, binary search', 75),
      part(12, 'Sorting — selection, bubble, insertion, counting sort', 90),
    ],
  },
  {
    id: 'al-2d-strings',
    tier: 0,
    name: 'Java · 2D Arrays & Strings',
    source: 'Apna Alpha · Java',
    track: 'dsa',
    blurb: 'Matrix problems and strings — the two places off-by-one bugs live.',
    milestones: [
      part(13, '2D arrays — arrays in memory, examples', 90),
      part(14, 'Strings & StringBuilder — storage, inbuilt functions', 90),
    ],
  },
  {
    id: 'al-recursion',
    tier: 0,
    name: 'DSA · Recursion, Backtracking, Divide & Conquer',
    source: 'Apna Alpha · DSA',
    track: 'dsa',
    blurb: 'The chapter the rest of DSA leans on — trees, graphs and DP are all recursion underneath.',
    milestones: [
      part(15, 'Recursion basics — mathematical induction, factorial, Fibonacci', 90),
      part(16, 'Recursion on arrays, strings and 2D arrays', 105),
      part(17, 'Divide & conquer — merge sort, quick sort', 105),
      part(18, 'Backtracking', 105),
    ],
  },
  {
    id: 'al-techniques',
    tier: 0,
    name: 'DSA · Bits, Complexity & Greedy',
    source: 'Apna Alpha · DSA',
    track: 'dsa',
    blurb: 'Bit tricks, the complexity analysis every interviewer asks for, and greedy problems.',
    milestones: [
      part(19, 'Bit manipulation — binary, bitwise operators, fast exponentiation', 90),
      part(20, 'Time & space complexity — order analysis, recursive algorithms, merge sort space', 90),
      part(21, 'Greedy algorithms — the approach and classical problems', 105),
    ],
  },
  {
    id: 'al-oop',
    tier: 0,
    name: 'DSA · Object-Oriented Programming',
    source: 'Apna Alpha · DSA',
    track: 'java',
    blurb: 'Basic to advanced OOP in Java — the language of low-level design rounds.',
    milestones: [
      part(22, 'Classes & objects — getters/setters, constructors, static members', 90),
      part(23, 'Overloading, abstraction, encapsulation, inheritance, polymorphism', 90),
      part(24, 'Abstract classes & interfaces', 75),
    ],
  },
  {
    id: 'al-linear',
    tier: 0,
    name: 'DSA · Linear Data Structures',
    source: 'Apna Alpha · DSA',
    track: 'dsa',
    blurb: 'ArrayLists, linked lists, stacks and queues — implemented by hand, then with the collections.',
    milestones: [
      part(25, 'ArrayLists — the collections framework, solved questions', 90),
      part(26, 'Linked list — insert, delete, midpoint', 90),
      part(27, 'Linked list — merge two sorted lists, merge sort, reverse', 105),
      part(28, 'Stacks — array, dynamic, linked-list and inbuilt stacks', 90),
      part(29, 'Queues — array and dynamic queues, circular queue', 90),
    ],
  },
  {
    id: 'al-trees',
    tier: 0,
    name: 'DSA · Binary Trees & BST',
    source: 'Apna Alpha · DSA',
    track: 'dsa',
    blurb: 'Tree recursion until it is automatic: traversals, height, diameter, LCA, then BSTs.',
    milestones: [
      part(30, 'Binary trees — construction, traversals', 90),
      part(31, 'Binary trees — height, diameter, LCA', 105),
      part(32, 'BST — search, insert, delete, the BST class', 105),
      part(33, 'Types of balanced BSTs', 60, 'notes'),
    ],
  },
  {
    id: 'al-advanced',
    tier: 0,
    name: 'DSA · Advanced Data Structures',
    source: 'Apna Alpha · DSA',
    track: 'dsa',
    blurb: 'Heaps, hashing, tries, graphs and segment trees. Graphs get four parts because the PDF lists the most under them.',
    milestones: [
      part(34, 'Heaps — complete binary trees, min/max heap, insert/delete, heap sort', 105),
      part(35, 'Priority queues — implementing one, the inbuilt PriorityQueue', 75),
      part(36, 'Hashing — HashMap and HashSet, inbuilt versions, examples', 90),
      part(37, 'Hashing — hash functions, implementing insert and delete', 90),
      part(38, 'Tries — node class, insert, search, remove, questions', 105),
      part(39, 'Graphs — terminology, implementation, BFS and DFS', 105),
      part(40, 'Graphs — weighted and directed graphs, cycle detection', 105),
      part(41, 'Graphs — Dijkstra and Bellman-Ford', 105),
      part(42, 'Graphs — minimum spanning trees, Prim and Kruskal', 105),
      // Kept optional on our judgement: segment trees are rarely the focus of
      // an SDE-1 loop. Tick it if you do it; it never holds the gate shut.
      part(43, 'Segment trees — creation, range queries, mutable and immutable', 90, 'exercise', false),
    ],
  },
  {
    id: 'al-dp',
    tier: 0,
    name: 'DSA · Dynamic Programming',
    source: 'Apna Alpha · DSA',
    track: 'dsa',
    blurb: 'Memoization, then tabulation, then the classic families the PDF names.',
    milestones: [
      part(44, 'DP fundamentals — memoization vs tabulation, factorial, Fibonacci', 90),
      part(45, 'Knapsack', 105),
      part(46, 'LCS and edit distance', 105),
      part(47, 'Catalan numbers and matrix chain multiplication', 105),
    ],
  },
] as const;
