import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content';

type Q = { q: string; options: string[]; answer: number };

/** Share of questions whose correct option is strictly the longest, plus the worst length ratio. */
function lengthBias(qs: Q[]) {
  let longest = 0;
  let worst = 0;
  for (const q of qs) {
    const lens = q.options.map((o) => o.length);
    const a = lens[q.answer];
    const max = Math.max(...lens);
    if (a === max && lens.filter((l) => l === max).length === 1) longest++;
    const others = lens.filter((_, i) => i !== q.answer);
    worst = Math.max(worst, a / (others.reduce((s, l) => s + l, 0) / others.length));
  }
  return { share: qs.length ? longest / qs.length : 0, worst };
}

describe('quiz options do not give the answer away by length', () => {
  it('module quizzes', () => {
    const qs = CHAPTERS.flatMap((c) => c.quiz as Q[]);
    const { share, worst } = lengthBias(qs);
    // Random placement would make the right answer the longest about 25% of the time.
    expect(share).toBeLessThanOrEqual(0.35);
    expect(worst).toBeLessThanOrEqual(1.3);
  });
});
