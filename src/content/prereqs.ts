/**
 * Which modules build on which, by module id (its first chapter's id). Drives the knowledge map and "ready to learn" hints.
 * Every prerequisite comes earlier in the teaching order, so the Academy can be followed top to bottom.
 */
export const PREREQS: Record<string, string[]> = {
  a1: [],
  a2: ['a1'],
  b1: ['a2'],
  b3: ['b1'],
  a3: ['a1', 'a2'],
  a4: ['a2', 'a3'],
  a5: ['a3'],
  a6: ['a3', 'a5'],
  a7: ['a5', 'a6'],
  b5: ['a5', 'a6'],
  a8: ['a4', 'a5'],
  a9: ['a3', 'a5'],
  a10: ['a1', 'a4'],
  a11: ['a4', 'a8', 'a10'],
  c1: ['a8', 'b3'],
  c3: ['a10', 'a11'],
};
