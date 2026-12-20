import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { QuizQuestion } from '../content/types';
import { useQuiz } from '../lib/progress';
import { shuffleQuiz } from '../lib/quiz';
import { recordAnswers } from '../lib/learning';
import { useMistakes, useQStats } from '../lib/useLearning';
import { useLogActivity } from '../lib/useLogActivity';
import { todayIso } from '../lib/srs';
import { askTutor, explainMistakePrompt } from '../lib/tutorBus';

export default function Quiz({ chapterId, chapterTitle = '', questions: source }: { chapterId: string; chapterTitle?: string; questions: QuizQuestion[] }) {
  const [stats, setStats] = useQStats();
  const [mistakes, setMistakes] = useMistakes();
  const log = useLogActivity();
  // New option order on every attempt, so the answer position never gives it away.
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const questions = useMemo(() => shuffleQuiz(source, seed), [source, seed]);
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const [records, setRecords] = useQuiz();
  const score = answers.filter((a, i) => a === questions[i].answer).length;
  const rec = records[chapterId];
  const submit = () => {
    setSubmitted(true);
    const prev = records[chapterId];
    setRecords({ ...records, [chapterId]: { best: Math.max(prev?.best ?? 0, score), last: score, attempts: (prev?.attempts ?? 0) + 1, total: questions.length } });
    const results = questions.map((q, i) => ({ index: i, correct: answers[i] === q.answer, chosen: q.options[answers[i] ?? 0] }));
    const today = todayIso();
    const r = recordAnswers(stats, mistakes, chapterId, results, today);
    setStats(r.stats);
    setMistakes(r.mistakes);
    log(questions.length);
  };
  return (
    <section className="card" aria-labelledby={`quiz-${chapterId}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 id={`quiz-${chapterId}`} className="text-lg font-semibold">Check yourself</h2>
        {rec && <span className="chip">Best {rec.best}/{rec.total} · {rec.attempts} attempt{rec.attempts > 1 ? 's' : ''}</span>}
      </div>
      <ol className="space-y-5">
        {questions.map((q, i) => (
          <li key={i}>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{i + 1}. {q.q}</legend>
              <div className="space-y-1.5">
                {q.options.map((o, j) => {
                  const chosen = answers[i] === j;
                  const correct = j === q.answer;
                  const state = submitted ? (correct ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : chosen ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10' : 'border-slate-200 dark:border-slate-700') : chosen ? 'border-brand-500 bg-brand-50 dark:bg-brand-600/20' : 'border-slate-200 dark:border-slate-700';
                  return (
                    <label key={j} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm ${state}`}>
                      <input type="radio" name={`q-${chapterId}-${i}`} disabled={submitted} checked={chosen} onChange={() => setAnswers(answers.map((a, k) => (k === i ? j : a)))} className="mt-1" />
                      <span>{o}</span>
                    </label>
                  );
                })}
              </div>
              {submitted && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                  {answers[i] === q.answer ? '✓ ' : '✕ '}{q.why}
                  {answers[i] !== q.answer && (
                    <button type="button" className="ml-2 font-semibold text-brand-600 underline underline-offset-2 dark:text-sky-300" onClick={() => askTutor({ text: explainMistakePrompt(q, q.options[answers[i] ?? 0], chapterTitle), label: `Explain my mistake on: “${q.q}”` })}>Explain my mistake</button>
                  )}
                </motion.p>
              )}
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex items-center gap-3">
        {!submitted ? (
          <button className="btn-primary" disabled={answers.some((a) => a === null)} onClick={submit}>Submit answers</button>
        ) : (
          <>
            <span className="text-sm font-semibold" role="status">Score: {score}/{questions.length}</span>
            <button className="btn-ghost" onClick={() => { setAnswers(questions.map(() => null)); setSubmitted(false); setSeed(Math.floor(Math.random() * 2 ** 31)); }}>Try again</button>
          </>
        )}
      </div>
    </section>
  );
}
