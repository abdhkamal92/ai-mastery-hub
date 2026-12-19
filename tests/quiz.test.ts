import { describe, expect, it } from 'vitest';
import { shuffleQuiz } from '../src/lib/quiz';
import { CHAPTERS } from '../src/content';

describe('quiz shuffling', () => {
  const all = CHAPTERS.flatMap((c) => c.quiz);
  it('keeps the correct answer attached to its option', () => {
    for (const seed of [1, 2, 3, 99]) {
      const s = shuffleQuiz(all, seed);
      s.forEach((q, i) => expect(q.options[q.answer]).toBe(all[i].options[all[i].answer]));
    }
  });
  it('spreads correct answers across positions instead of always option B', () => {
    const counts = [0, 0, 0, 0, 0];
    for (let seed = 1; seed <= 20; seed++) shuffleQuiz(all, seed).forEach((q) => counts[q.answer]++);
    const total = counts.reduce((a, b) => a + b, 0);
    const max = Math.max(...counts) / total;
    expect(max).toBeLessThan(0.4);
  });
  it('is stable for a seed and differs between seeds', () => {
    expect(shuffleQuiz(all, 7).map((q) => q.answer)).toEqual(shuffleQuiz(all, 7).map((q) => q.answer));
    expect(shuffleQuiz(all, 7).map((q) => q.answer)).not.toEqual(shuffleQuiz(all, 8).map((q) => q.answer));
  });
});
