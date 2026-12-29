import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapterById } from '../content';
import { MODULE_ORDER, moduleNo, STAGES } from '../content/academy';
import { ChapterGlyph } from '../components/Illustrations';
import DailyCheck from '../components/home/DailyCheck';
import PaperTalk from '../components/home/PaperTalk';
import { addDays, todayIso } from '../lib/srs';
import { goalStatus, type Goal } from '../lib/lessons';
import { useNewsFeed } from '../lib/newsFeed';
import { streak, useActivity, useQuiz } from '../lib/progress';
import { useSettings } from '../lib/settings';
import { useAcademy } from '../lib/useAcademy';
import { LESSONS, lessonsOf, useGoal, useLessonProgress } from '../lib/useLessons';
import { useMistakes } from '../lib/useLearning';

const greet = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const show = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', o);

/** The day's page: the goal first, then a short check, a paper to discuss, the Academy, and a door to everything else. */
export default function Home() {
  const today = todayIso();
  const [activity] = useActivity();
  const days = new Set(activity);
  const row = streak(activity, today);
  const [s] = useSettings();
  const { feed } = useNewsFeed(s.newsEnabled !== false);
  const fresh = (feed?.items ?? []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const [quiz] = useQuiz();
  const [mistakes] = useMistakes();
  const quizzes = Object.values(quiz);
  const avg = quizzes.length ? Math.round((quizzes.reduce((a, r) => a + r.best / Math.max(1, r.total), 0) / quizzes.length) * 100) : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500">{show(today, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">{greet()}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            {Array.from({ length: 7 }, (_, k) => addDays(today, k - 6)).map((d) => (
              <span key={d} title={`${show(d, { weekday: 'short', day: 'numeric', month: 'short' })}${days.has(d) ? ': studied' : ''}`} className="text-center">
                <span className={`block h-3 w-3 rounded-full ${days.has(d) ? 'bg-emerald-500' : d === today ? 'border-2 border-brand-500' : 'bg-slate-200 dark:bg-white/10'}`} />
                <span className="text-[10px] text-slate-500">{show(d, { weekday: 'narrow' })}</span>
              </span>
            ))}
          </div>
          <span className="text-sm font-semibold">🔥 {row} day{row === 1 ? '' : 's'}</span>
        </div>
      </header>

      {/* Two columns on a laptop; one column on a phone in the order goal, check, paper, Academy. */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        <div className="contents lg:block lg:space-y-4">
          <div className="order-1"><GoalCard /></div>
          <div className="order-3"><PaperTalk /></div>
        </div>
        <div className="contents lg:block lg:space-y-4">
          <div className="order-2"><DailyCheck streak={row} /></div>
          <div className="order-4"><AcademyCard /></div>
        </div>
      </div>

      <section aria-label="Everything else" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { to: '/library', icon: '📚', label: 'Library', sub: 'papers and books' },
          { to: '/flashcards', icon: '🗂️', label: 'Flashcards', sub: 'spaced review' },
          { to: '/arch', icon: '🧩', label: 'Labs', sub: 'architecture and prompts' },
          { to: '/review', icon: '🎓', label: 'Quizzes', sub: avg === null ? 'none taken yet' : `average ${avg}%${mistakes.length ? ` · ${mistakes.length} to redo` : ''}` },
          { to: '/news', icon: '📰', label: 'News', sub: feed ? `${feed.items.length} items` : 'daily feed' },
          { to: '/chat', icon: '✦', label: 'AI tutor', sub: 'ask your documents' },
        ].map((a) => (
          <Link key={a.to} to={a.to} className="card card-hover flex items-center gap-3 !p-3">
            <span className="text-lg" aria-hidden>{a.icon}</span>
            <span className="min-w-0"><b className="block text-sm">{a.label}</b><span className="block truncate text-xs text-slate-500">{a.sub}</span></span>
          </Link>
        ))}
      </section>

      {s.newsEnabled !== false && fresh.length > 0 && (
        <section className="card !p-4">
          <div className="flex items-center justify-between"><h2 className="font-bold">Latest in AI</h2><Link to="/news" className="text-sm text-brand-600 dark:text-sky-300">All news →</Link></div>
          <div className="mt-1 divide-y divide-slate-200 dark:divide-white/10">
            {fresh.map((n) => (
              <a key={n.link} href={n.link} target="_blank" rel="noreferrer" className="block py-2.5 hover:text-brand-600">
                <span className="line-clamp-2 text-sm font-semibold">{n.title}</span>
                <span className="text-xs text-slate-500">{n.source} · {n.date.slice(0, 10)}</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** The main goal: lessons done against the time used, the next stage and its exam. */
function GoalCard() {
  const [goal, setGoal] = useGoal();
  const [edit, setEdit] = useState(false);
  const p = useLessonProgress();
  const { stages, certs } = useAcademy();
  const today = todayIso();
  const st = goalStatus(goal, p.count, p.total, today);
  const nextStage = stages.find((x) => !x.passed);
  return (
    <section className="card space-y-4" aria-label="My goal">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">My goal</h2>
        <button className="text-sm text-brand-600 dark:text-sky-300" onClick={() => setEdit(!edit)}>{edit ? 'Close' : 'Edit'}</button>
      </div>
      {edit ? <GoalForm goal={goal} onSave={(g) => { setGoal(g); setEdit(false); }} /> : (
        <>
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#040b1f] via-[#1c3169] to-brand-600 p-4 text-white">
            <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 animate-drift rounded-full bg-[radial-gradient(circle,rgba(56,189,248,.45),transparent_70%)]" />
            <div className="relative">
              <div className="text-xs text-sky-200">Target {show(goal.target, { day: 'numeric', month: 'long', year: 'numeric' })} · {st.daysLeft >= 0 ? `${st.daysLeft} days left` : `${-st.daysLeft} days past`}</div>
              <div className="mt-0.5 text-xl font-bold leading-snug">{goal.title}</div>
              <div className="mt-3 flex items-end justify-between text-sm"><span>{p.count} of {p.total} lessons</span><b className="text-2xl">{st.pct}%</b></div>
              <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-300 to-white transition-all" style={{ width: `${st.pct}%` }} />
                <div className="absolute inset-y-0 w-0.5 bg-amber-300" style={{ left: `${st.timePct}%` }} title={`${st.timePct}% of the time used`} />
              </div>
              <div className="mt-1.5 text-xs text-blue-100">{st.pct >= st.timePct ? 'On track: ahead of the time line (amber mark).' : `Behind the time line by ${st.timePct - st.pct} points. A lesson a day closes it.`}</div>
            </div>
          </div>
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Milestones</div>
            <ol className="space-y-1.5">
              {stages.map((x) => (
                <li key={x.stage.id} className="flex items-center gap-3 text-sm">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${x.passed ? 'bg-emerald-500 text-white' : x === nextStage ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{x.passed ? '✓' : x.stage.n}</span>
                  <span className="min-w-0 flex-1 truncate">{x.stage.name} <span className="text-slate-500">· {x.complete}/{x.total} modules</span></span>
                  {certs[x.stage.id] ? <Link className="text-xs text-emerald-600" to={`/certificate/${x.stage.id}`}>Certificate</Link> : x.unlocked ? <Link className="text-xs text-brand-600" to={`/exam/${x.stage.id}`}>Take the exam</Link> : null}
                </li>
              ))}
            </ol>
          </div>
          <Link to={`/lesson/${p.next.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:border-brand-400 dark:border-white/10">
            <span className="text-xs text-slate-500">Work on this today</span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.next.title}</span>
            <span className="text-brand-600">→</span>
          </Link>
        </>
      )}
    </section>
  );
}

function GoalForm({ goal, onSave }: { goal: Goal; onSave: (g: Goal) => void }) {
  const [g, setG] = useState(goal);
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (g.title.trim() && g.target > g.start) onSave({ ...g, title: g.title.trim() }); }}>
      <div><label className="label" htmlFor="goal-t">Main goal</label><input id="goal-t" className="input" value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} placeholder="e.g. Lead the AI design-assistant project at work" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="goal-s">Started</label><input id="goal-s" type="date" className="input" value={g.start} onChange={(e) => setG({ ...g, start: e.target.value })} /></div>
        <div><label className="label" htmlFor="goal-d">Target date</label><input id="goal-d" type="date" className="input" value={g.target} onChange={(e) => setG({ ...g, target: e.target.value })} /></div>
      </div>
      <p className="text-xs text-slate-500">Progress is the share of the {LESSONS.length} Academy lessons you finished. A lesson counts once you watched its video and read its module to the end.</p>
      <button className="btn-primary" disabled={!g.title.trim() || g.target <= g.start}>Save</button>
    </form>
  );
}

/** Lessons done, the next lesson, and every module as an animated icon. */
function AcademyCard() {
  const p = useLessonProgress();
  const ch = chapterById(p.next.module);
  const pct = Math.round((p.count / Math.max(1, p.total)) * 100);
  const byModule = useMemo(() => MODULE_ORDER.map((m) => ({ m, ls: lessonsOf(m) })), []);
  return (
    <section className="card flex flex-col gap-4" aria-label="Academy progress">
      <div className="flex items-center justify-between"><h2 className="font-bold">AI Academy</h2><Link to="/learn" className="text-sm text-brand-600 dark:text-sky-300">All lessons →</Link></div>
      <div>
        <div className="mb-1.5 flex justify-between text-sm"><span>{p.count} of {p.total} lessons finished</span><b>{pct}%</b></div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-sky-400" style={{ width: `${pct}%` }} /></div>
      </div>
      <Link to={`/lesson/${p.next.id}`} className="flex items-center gap-4 rounded-xl border border-slate-200 p-3 hover:border-brand-400 dark:border-white/10">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-sky-400 text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,.9)]">▶</span>
        <span className="min-w-0">
          <span className="block text-xs text-slate-500">{p.started(p.next) ? 'Continue' : 'Next lesson'} · {p.next.minutes} min · Module {moduleNo(p.next.module)}{ch ? `, ${ch.title}` : ''}</span>
          <span className="block font-bold leading-snug">{p.next.title}</span>
        </span>
      </Link>
      {STAGES.map((stg) => (
        <div key={stg.id}>
          <div className="mb-1.5 text-xs text-slate-500">Stage {stg.n}: {stg.name}</div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
            {byModule.filter((x) => stg.modules.includes(x.m)).map(({ m, ls }) => {
              const c = chapterById(m);
              const seen = ls.filter(p.done).length;
              return (
                <Link key={m} to={`/learn#m-${m}`} title={`Module ${moduleNo(m)}: ${c?.title}. ${seen} of ${ls.length} lessons`} aria-label={`Module ${moduleNo(m)}: ${c?.title}, ${seen} of ${ls.length} lessons`} className="group flex flex-col items-center gap-1">
                  <span className="scale-[.8] transition group-hover:scale-90"><ChapterGlyph id={m} /></span>
                  <span className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><span className="block h-full bg-emerald-500" style={{ width: `${(seen / Math.max(1, ls.length)) * 100}%` }} /></span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
