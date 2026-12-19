import type { QuizQuestion } from '../content/types';

/** Small seeded PRNG (mulberry32) so a shuffle is stable during one attempt and differs between attempts. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ShuffledQuestion extends QuizQuestion {
  /** order[k] = index of the original option shown at position k */
  order: number[];
}

/** Shuffle the options of each question; the correct answer index follows its option. */
export function shuffleQuiz(questions: QuizQuestion[], seed: number): ShuffledQuestion[] {
  const r = rng(seed);
  return questions.map((q) => {
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer), order };
  });
}
