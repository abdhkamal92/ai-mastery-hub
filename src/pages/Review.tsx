import { AnimatePresence, motion } from 'framer-motion';
import { moduleNo } from '../content/academy';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS, chapterById } from '../content';
import type { QuizQuestion } from '../content/types';
import { parseQid, pickAdaptive, recordAnswers, RESOLVE_AFTER } from '../lib/learning';
import { shuffleQuiz } from '../lib/quiz';
import { todayIso } from '../lib/srs';
import { askTutor, explainMistakePrompt } from '../lib/tutorBus';
import { useMastery, useMistakes, useQStats } from '../lib/useLearning';
import { useLogActivity } from '../lib/useLogActivity';
import { quizRef } from '../lib/videos';
import { useStored } from '../lib/store';

type Item = { chapter: string; index: number; q: QuizQuestion; reason: string };

export default function Review() {
  const [tab, setTab] = useStored<'adaptive' | 'mistakes'>('review-tab', 'adaptive');
  const [mistakes] = useMistakes();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Review</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">An adaptive quiz built from your weak spots, and every question you have missed until you get it right twice in a row.</p>
      </div>
      <div className="flex w-max gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5" role="tablist">
        {([['adaptive', 'Adaptive quiz'], ['mistakes', `Mistakes notebook${mistakes.length ? ` (${mistakes.length})` : ''}`]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`relative isolate rounded-xl px-3 py-2 text-sm font-semibold ${tab === k ? 'text-white' : 'text-slate-600 dark:text-slate-300'}`}>
            {tab === k && <motion.span layoutId="review-tab" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-brand-700 to-sky-500" />}
            {l}
          </button>
        ))}
      </div>
      {tab === 'adaptive' ? <Adaptive /> : <Mistakes />}
    </div>
  );
}

function Adaptive() {
  const { byId } = useMastery();
  const [stats] = useQStats();
  const [mistakes] = useMistakes();
  const [round, setRound] = useState(0);
  // Pick once per round, not on every answer.
  const items = useMemo(() => pickAdaptive(CHAPTERS, byId, stats, mistakes, todayIso(), 8), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!items.length)
    return (
      <div className="card text-sm">
        Nothing to review yet. Read a chapter or take its quiz first, then come back: the review picks questions from the chapters you have reached, weakest first. <Link className="text-brand-600 underline" to="/learn">Open the Academy</Link>
      </div>
    );
  return <QuestionRun key={round} items={items} onAgain={() => setRound((r) => r + 1)} />;
}

function Mistakes() {
  const [mistakes] = useMistakes();
  const [retest, setRetest] = useState<Item[] | null>(null);
  const items: Item[] = mistakes.flatMap((m) => {
    const { chapter, index } = parseQid(m.qid);
    const r = quizRef(chapter, index, chapterById);
    return r ? [{ chapter, index, q: r.q, reason: `Missed on ${m.at}` }] : [];
  });
  if (retest) return <QuestionRun items={retest} onAgain={() => setRetest(null)} againLabel="Back to the notebook" />;
  if (!items.length) return <div className="card text-sm">No open mistakes. Questions you miss in any quiz land here automatically, and leave once you answer them right {RESOLVE_AFTER} times in a row.</div>;
  return (
    <div className="space-y-3">
      <button className="btn-primary" onClick={() => setRetest(items.slice(0, 10))}>Retest {Math.min(10, items.length)} now</button>
      <ul className="space-y-2">
        {mistakes.map((m) => {
          const { chapter, index } = parseQid(m.qid);
          const r = quizRef(chapter, index, chapterById);
          if (!r) return null;
          const q = r.q;
          const ch = { id: r.module, title: r.title };
          return (
            <li key={m.qid} className="card !p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">
                <Link to={`/learn/${ch.id}`} className="hover:underline">M{moduleNo(ch.id)} {ch.title}</Link> · {m.at} · {m.fixes}/{RESOLVE_AFTER} fixed
              </div>
              <p className="mt-1 font-medium">{q.q}</p>
              <p className="mt-2 text-sm"><span className="text-rose-600">✕ You chose:</span> {m.chosen}</p>
              <p className="text-sm"><span className="text-emerald-600">✓ Correct:</span> {q.options[q.answer]}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{q.why}</p>
              <button className="mt-2 text-xs font-semibold text-brand-600 underline dark:text-sky-300" onClick={() => askTutor({ text: explainMistakePrompt(q, m.chosen, ch.title), label: `Explain my mistake on: “${q.q}”` })}>Explain my mistake</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One question at a time, with instant feedback. Results feed the learning engine. */
function QuestionRun({ items, onAgain, againLabel = 'New adaptive round' }: { items: Item[]; onAgain: () => void; againLabel?: string }) {
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const shown = useMemo(() => shuffleQuiz(items.map((i) => i.q), seed), [items, seed]);
  const [k, setK] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [stats, setStats] = useQStats();
  const [mistakes, setMistakes] = useMistakes();
  const log = useLogActivity();
  if (k >= items.length)
    return (
      <div className="card text-center">
        <div className="text-4xl font-extrabold">{score}/{items.length}</div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Your mastery and mistakes notebook are updated.</p>
        <button className="btn-primary mt-4" onClick={onAgain}>{againLabel}</button>
      </div>
    );
  const it = items[k];
  const q = shown[k];
  const ref = quizRef(it.chapter, it.index, chapterById);
  const ch = ref ? { id: ref.module, title: ref.title } : undefined;
  const answer = (j: number) => {
    if (pick !== null) return;
    setPick(j);
    const correct = j === q.answer;
    if (correct) setScore((s) => s + 1);
    const r = recordAnswers(stats, mistakes, it.chapter, [{ index: it.index, correct, chosen: q.options[j] }], todayIso());
    setStats(r.stats);
    setMistakes(r.mistakes);
    log(1);
  };
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="chip">{it.reason}</span>
        <span className="tabular-nums text-slate-500">{k + 1} / {items.length}</span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full bg-gradient-to-r from-brand-600 to-sky-400 transition-all" style={{ width: `${(k / items.length) * 100}%` }} /></div>
      <AnimatePresence mode="wait">
        <motion.div key={k} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          <p className="font-medium">{q.q}</p>
          <div className="mt-3 space-y-1.5">
            {q.options.map((o, j) => {
              const st = pick === null ? 'border-slate-200 hover:border-brand-400 dark:border-slate-700' : j === q.answer ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : j === pick ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10' : 'border-slate-200 opacity-60 dark:border-slate-700';
              return <button key={j} disabled={pick !== null} onClick={() => answer(j)} className={`block w-full rounded-lg border p-2.5 text-left text-sm ${st}`}>{o}</button>;
            })}
          </div>
          {pick !== null && (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-slate-700 dark:text-slate-300">{pick === q.answer ? '✓ ' : '✕ '}{q.why}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn-primary" onClick={() => { setK(k + 1); setPick(null); }}>{k + 1 < items.length ? 'Next' : 'Finish'}</button>
                {pick !== q.answer && ch && <button className="btn-ghost" onClick={() => askTutor({ text: explainMistakePrompt(q, q.options[pick], ch.title), label: `Explain my mistake on: “${q.q}”` })}>Explain my mistake</button>}
                {ch && <Link className="text-xs text-brand-600 underline dark:text-sky-300" to={`/learn/${ch.id}`}>Open M{moduleNo(ch.id)}</Link>}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
