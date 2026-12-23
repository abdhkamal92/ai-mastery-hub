import { motion } from 'framer-motion';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS, chapterById, GLOSSARY } from '../content';
import { chapterProgress } from '../lib/plan';
import { moduleNo, RULES } from '../content/academy';
import { useAcademy } from '../lib/useAcademy';
import { estimateFinish, heatmap, overallMastery, todaysMission, weakest } from '../lib/learning';
import { useActivity, useReading, streak } from '../lib/progress';
import { useSettings } from '../lib/settings';
import { addDays, isDue, todayIso } from '../lib/srs';
import { videoCards } from '../lib/videos';
import { useActivityLog, useMastery, useMasteryHistory, useMistakes, useSrs } from '../lib/useLearning';
import { usePlan, useProgress } from '../lib/usePlan';
import { Ring } from './Fx';

const STEP_LINK = { cards: '/flashcards', mistakes: '/review' } as const;

/** The personal learning dashboard at the top of Home. */
export default function Dashboard() {
  const today = todayIso();
  const [s] = useSettings();
  const items = usePlan();
  const { evidence, overall: pct } = useProgress();
  const { list: mastery } = useMastery();
  const [mistakes] = useMistakes();
  const [srs] = useSrs();
  const [reading] = useReading();
  const [activity] = useActivity();
  const [log] = useActivityLog();
  const [history, setHistory] = useMasteryHistory();

  const mScore = overallMastery(mastery);
  // Keep one mastery snapshot per day for the weekly change.
  useEffect(() => {
    if (history[today] === mScore) return;
    setHistory((h) => {
      const next = { ...h, [today]: mScore };
      const keys = Object.keys(next).sort();
      for (const k of keys.slice(0, Math.max(0, keys.length - 120))) delete next[k];
      return next;
    });
  }, [today, mScore, history, setHistory]);
  const weekAgo = useMemo(() => {
    const cut = addDays(today, -7);
    const past = Object.keys(history).filter((d) => d <= cut).sort();
    return past.length ? history[past[past.length - 1]] : undefined;
  }, [history, today]);

  const touched = new Set(mastery.filter((m) => m.touched).map((m) => m.chapter));
  const dueCards = [...new Set([...GLOSSARY, ...videoCards()].map((g) => g.term))].filter((term) => srs[term] && isDue(srs[term], today)).length;
  const newCards = GLOSSARY.filter((g) => !srs[g.term] && touched.has(g.chapter)).length;
  const academy = useAcademy();
  const nxCh = academy.next ? chapterById(academy.next) : undefined;
  const nx = nxCh ? { chapter: nxCh } : undefined;
  const lastRead = Object.entries(reading).sort((a, b) => b[1].at.localeCompare(a[1].at))[0];
  const cont = lastRead && lastRead[1].max < 0.97 ? chapterById(lastRead[0]) : nx?.chapter;
  const mission = todaysMission({
    hoursPerWeek: s.hoursPerWeek,
    dueCards: dueCards + Math.min(newCards, 10),
    openMistakes: mistakes.length,
    next: nx ? { id: nx.chapter.id, title: nx.chapter.title, minutes: nx.chapter.minutes, read: reading[nx.chapter.id]?.max ?? 0 } : undefined,
  });
  const weak = weakest(mastery, 5);
  const grid = useMemo(() => heatmap(log, activity, today, 16), [log, activity, today]);
  const firstDay = [...activity].sort()[0];
  const eta = estimateFinish(CHAPTERS.map((c) => chapterProgress(evidence(c.id))), firstDay, today, items[items.length - 1].end);
  const days = streak(activity, today);
  const todayCount = log[today] ?? 0;

  return (
    <div className="space-y-4">
      {/* Today's mission */}
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#040b1f] via-[#0b2a7a] to-brand-600 p-5 text-white shadow-[0_24px_50px_-28px_rgba(16,53,184,.9)]">
        <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 animate-drift rounded-full bg-[radial-gradient(circle,rgba(56,189,248,.45),transparent_70%)]" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-200">Today's mission · about {mission.minutes} min</div>
            <h2 className="mt-0.5 text-lg font-bold">{todayCount ? `Nice: ${todayCount} study action${todayCount > 1 ? 's' : ''} today.` : 'Your plan for today'}</h2>
          </div>
          {days > 0 && <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">🔥 {days}-day streak</span>}
        </div>
        <ol className="relative mt-3 space-y-2">
          {mission.steps.map((st, i) => {
            const to = st.kind === 'read' || st.kind === 'quiz' ? `/learn/${nx?.chapter.id ?? 'a1'}` : STEP_LINK[st.kind];
            return (
              <motion.li key={st.kind} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
                <Link to={to} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10 transition active:bg-white/20 hover:bg-white/15">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-300 to-cyan-400 text-xs font-extrabold text-[#040b1f]">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-sm font-medium">{st.label}</span>
                  <span className="shrink-0 text-xs text-sky-200">{st.minutes} min</span>
                </Link>
              </motion.li>
            );
          })}
          {!mission.steps.length && <li className="text-sm text-sky-100">All caught up. Explore the <Link className="underline" to="/map">knowledge map</Link> or try a lab.</li>}
        </ol>
      </motion.section>

      {/* Stages */}
      <section className="card !p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">AI Academy</h2><Link to="/learn" className="text-xs font-semibold text-brand-600 dark:text-sky-300">All modules →</Link></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {academy.stages.map((st) => {
            const cur = st.stage.id === academy.current.stage.id && !st.passed;
            return (
              <Link key={st.stage.id} to={st.passed ? `/certificate/${st.stage.id}` : st.unlocked ? `/exam/${st.stage.id}` : `/learn/${st.missing[0]}`} className={`rounded-2xl p-3 ring-1 transition hover:-translate-y-0.5 ${cur ? 'bg-gradient-to-br from-[#040b1f] to-brand-700 text-white ring-transparent' : 'bg-slate-50 ring-slate-200 dark:bg-white/[.04] dark:ring-white/10'}`}>
                <div className={`text-[11px] font-semibold uppercase tracking-wider ${cur ? 'text-sky-300' : 'text-slate-500'}`}>Stage {st.stage.n}{cur ? ' · current' : ''}</div>
                <div className="font-semibold">{st.stage.name}</div>
                <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${cur ? 'bg-white/15' : 'bg-slate-200 dark:bg-white/10'}`}><div className="h-full bg-gradient-to-r from-sky-400 to-cyan-300" style={{ width: `${Math.round((st.complete / st.total) * 100)}%` }} /></div>
                <div className={`mt-1.5 text-xs ${cur ? 'text-blue-100' : 'text-slate-500'}`}>{st.passed ? `🏅 Passed · ${st.best}%` : st.unlocked ? '✎ Exam ready' : `${st.complete}/${st.total} modules · exam at ${RULES.moduleQuizPass * 100}% quizzes`}</div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link to="/progress" className="card card-hover flex items-center gap-3 !p-3">
          <div className="relative grid shrink-0 place-items-center"><Ring pct={pct} size={48} stroke={5} /><span className="absolute text-[11px] font-extrabold">{pct}%</span></div>
          <div className="min-w-0"><div className="text-xs text-slate-500">Progress</div><div className="truncate text-sm font-semibold">{academy.stages.filter((x) => x.passed).length}/3 certificates</div></div>
        </Link>
        <Link to="/map" className="card card-hover !p-3">
          <div className="text-xs text-slate-500">Weekly mastery</div>
          <div className="flex items-baseline gap-1.5"><span className="text-2xl font-extrabold">{mScore}%</span>{weekAgo !== undefined && <span className={`text-xs font-bold ${mScore >= weekAgo ? 'text-emerald-600' : 'text-rose-600'}`}>{mScore >= weekAgo ? '▲' : '▼'} {Math.abs(mScore - weekAgo)}</span>}</div>
          <div className="text-[11px] text-slate-500">{weekAgo === undefined ? 'change shows after a week' : 'vs 7 days ago'}</div>
        </Link>
        <Link to="/flashcards" className="card card-hover !p-3">
          <div className="text-xs text-slate-500">Due reviews</div>
          <div className="text-2xl font-extrabold">{dueCards}</div>
          <div className="text-[11px] text-slate-500">{newCards ? `+${newCards} new from your modules` : 'flashcards'}</div>
        </Link>
        <div className="card !p-3">
          <div className="text-xs text-slate-500">Estimated finish</div>
          <div className="text-lg font-extrabold">{new Date(eta.date + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          <div className="text-[11px] text-slate-500">{eta.basis === 'pace' ? `your pace: ${eta.perWeek ?? 0} modules/week` : `at ${s.hoursPerWeek} h/week`}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Continue */}
        {cont && (
          <Link to={`/learn/${cont.id}`} className="card card-hover flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Continue learning · Module {moduleNo(cont.id)}</div>
              <div className="truncate font-semibold">{cont.title}</div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full bg-gradient-to-r from-brand-600 to-sky-400" style={{ width: `${Math.round((reading[cont.id]?.max ?? 0) * 100)}%` }} /></div>
            </div>
            <span className="btn-primary shrink-0">Resume</span>
          </Link>
        )}
        {/* Weakest */}
        <section className="card">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Weakest concepts</h2><Link to="/review" className="text-xs font-semibold text-brand-600 dark:text-sky-300">Review →</Link></div>
          {weak.length ? (
            <ul className="space-y-2">
              {weak.map((w) => (
                <li key={w.chapter}>
                  <Link to={`/learn/${w.chapter}`} className="flex items-center gap-2 text-sm">
                    <span className="w-10 shrink-0 font-bold text-slate-500">M{moduleNo(w.chapter)}</span>
                    <span className="min-w-0 flex-1 truncate">{chapterById(w.chapter)?.title}</span>
                    <span className="w-16 shrink-0 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><span className="block h-1.5 bg-gradient-to-r from-amber-400 to-brand-500" style={{ width: `${Math.round(w.score * 100)}%` }} /></span>
                    <span className="w-8 shrink-0 text-right text-xs tabular-nums">{Math.round(w.score * 100)}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">Take a quiz or two and your weak spots show up here.</p>}
        </section>
      </div>

      {/* Heatmap */}
      <section className="card">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Study heatmap</h2><span className="text-xs text-slate-500">last 16 weeks</span></div>
        <div className="flex gap-[3px] overflow-x-auto pb-1" role="img" aria-label="Study activity per day over the last 16 weeks">
          {grid.map((col, w) => (
            <div key={w} className="flex flex-col gap-[3px]">
              {col.map((c) => (
                <span key={c.date} title={`${c.date}: ${c.n} action${c.n === 1 ? '' : 's'}`} className={`h-3.5 w-3.5 rounded-[3px] ${c.future ? 'opacity-0' : c.n === 0 ? 'bg-slate-100 dark:bg-white/5' : c.n < 3 ? 'bg-sky-200 dark:bg-sky-900' : c.n < 8 ? 'bg-sky-400 dark:bg-sky-600' : c.n < 15 ? 'bg-brand-600' : 'bg-[#0b2a7a] dark:bg-cyan-300'} ${c.date === today ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-[#050b1d]' : ''}`} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">less {['bg-slate-100 dark:bg-white/5', 'bg-sky-200 dark:bg-sky-900', 'bg-sky-400 dark:bg-sky-600', 'bg-brand-600', 'bg-[#0b2a7a] dark:bg-cyan-300'].map((c) => <span key={c} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />)} more</div>
      </section>
    </div>
  );
}
