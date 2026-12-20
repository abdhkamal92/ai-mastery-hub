/** Open the AI tutor from anywhere with a prepared question. */
export interface TutorAsk {
  text: string;
  /** Short label shown on the question bubble instead of the full prompt. */
  label?: string;
}
const EVT = 'aimh:ask-tutor';

export function askTutor(ask: TutorAsk) {
  window.dispatchEvent(new CustomEvent<TutorAsk>(EVT, { detail: ask }));
}

export function onAskTutor(fn: (a: TutorAsk) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<TutorAsk>).detail);
  window.addEventListener(EVT, h);
  return () => {
    window.removeEventListener(EVT, h);
  };
}

/** Prompt for "Explain my mistake". */
export function explainMistakePrompt(q: { q: string; options: string[]; answer: number; why: string }, chosen: string, chapterTitle: string): string {
  return [
    `I'm studying "${chapterTitle}" and got this quiz question wrong.`,
    `Question: ${q.q}`,
    `Options: ${q.options.map((o, i) => `(${i + 1}) ${o}`).join(' ')}`,
    `I chose: "${chosen}"`,
    `Correct: "${q.options[q.answer]}"`,
    `Course explanation: ${q.why}`,
    '',
    'Explain the likely misconception behind my choice, why the correct answer holds, and name the one concept I should review. Keep it short, then give me one new question that tests the same concept (answer hidden at the end).',
  ].join('\n');
}
