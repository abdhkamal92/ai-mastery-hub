import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePlan } from '../lib/usePlan';
import { nextItem, percentDone, scheduleSlip } from '../lib/plan';
import { useActivity, useLabs, useQuiz, streak } from '../lib/progress';
import { todayIso } from '../lib/srs';
import { useSettings } from '../lib/settings';
import { CHAPTERS } from '../content';

export default function Home() {
  const items = usePlan();
  const [s, setS] = useSettings();
  const [activity] = useActivity();
  const [quiz] = useQuiz();
  const [labs] = useLabs();
  const today = todayIso();
  const nx = nextItem(items);
  const pct = percentDone(items);
  const slip = scheduleSlip(items, today);
  const quizAvg = Object.values(quiz).length ? Math.round((Object.values(quiz).reduce((a, q) => a + q.best / q.total, 0) / Object.values(quiz).length) * 100) : null;
  return (
    <div className="space-y-6">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-900 p-6 text-white shadow-lg">
        <p className="text-sm text-brand-100">AI Mastery Hub</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Design AI systems. Use every platform like an expert.</h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-100">Three tracks over 12 weeks: Architect, Operator, Multiplier. Every chapter ends with a lab on your real work.</p>
        {!s.startDate && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm">Start the 12-week plan:</span>
            <button className="btn bg-white text-brand-700 hover:bg-brand-50" onClick={() => setS({ startDate: today })}>Start today</button>
          </div>
        )}
      </motion.section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card"><div className="text-xs text-slate-500">Overall progress</div><div className="mt-1 text-2xl font-bold">{pct}%</div><div className="mt-2 h-2 rounded bg-slate-100 dark:bg-slate-800"><div className="h-2 rounded bg-brand-600" style={{ width: `${pct}%` }} /></div></div>
        <div className="card"><div className="text-xs text-slate-500">Study streak</div><div className="mt-1 text-2xl font-bold">{streak(activity, today)} day{streak(activity, today) === 1 ? '' : 's'}</div></div>
        <div className="card"><div className="text-xs text-slate-500">Quiz average (best)</div><div className="mt-1 text-2xl font-bold">{quizAvg === null ? '-' : `${quizAvg}%`}</div></div>
        <div className="card"><div className="text-xs text-slate-500">Labs completed</div><div className="mt-1 text-2xl font-bold">{Object.values(labs).filter((l) => l.done).length} / {CHAPTERS.length}</div></div>
      </div>

      {nx && (
        <section className="card flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-brand-600">Next up</div>
            <h2 className="mt-1 text-lg font-semibold">{nx.chapter.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Planned {nx.start} to {nx.end}. {slip > 0 && s.startDate ? <span className="font-medium text-amber-700 dark:text-amber-300">{slip} day{slip > 1 ? 's' : ''} behind plan.</span> : 'On schedule.'}</p>
          </div>
          <Link to={`/learn/${nx.chapter.id}`} className="btn-primary">Continue</Link>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { to: '/lab', t: 'Prompt lab', d: 'Template, lint, run on Gemini or hand off to your subscriptions.' },
          { to: '/flashcards', t: 'Flashcards', d: '100+ terms with spaced repetition.' },
          { to: '/chat', t: 'Document chat', d: 'Ask questions over your library, with citations.' },
          { to: '/news', t: 'News', d: 'New models and platform changes, refreshed daily.' },
          { to: '/library', t: 'Library', d: 'Papers, articles and standards with reading status.' },
          { to: '/progress', t: 'Progress', d: 'Gantt timeline, milestones and what is next.' },
        ].map((c) => (
          <Link key={c.to} to={c.to} className="card transition hover:border-brand-500">
            <h3 className="font-semibold">{c.t}</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{c.d}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
