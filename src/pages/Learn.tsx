import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { CHAPTERS, chapterById } from '../content';
import { MODULE_ORDER, moduleNo, RULES, STAGES } from '../content/academy';
import { CRASH_MAP } from '../content/topics';
import { examSize, moduleComplete } from '../lib/academy';
import { useAcademy } from '../lib/useAcademy';
import { useLabs, useQuiz } from '../lib/progress';
import { useProgress } from '../lib/usePlan';
import { ChapterGlyph, PathArt, TrackArt } from '../components/Illustrations';
import LearningModeSwitch from '../components/LearningMode';
import { LESSONS, lessonsOf, casesOf, useLessonProgress } from '../lib/useLessons';
import type { Lesson } from '../lib/lessons';

const pctOf = (n: number, d: number) => Math.round((n / Math.max(1, d)) * 100);

export default function Learn() {
  const { stages, current, next, certs } = useAcademy();
  const { overall: pct } = useProgress();
  const [showMap, setShowMap] = useState(false);
  const nx = next ? chapterById(next) : undefined;
  const passed = stages.filter((s) => s.passed).length;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_100%,#000208_0%,#06123d_40%,#29439f_80%,#4e8fe0_100%)] p-5 text-white shadow-[0_30px_60px_-30px_rgba(16,53,184,.8)] sm:p-7">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_1.1fr]">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">Self-paced · {STAGES.length} stages · {MODULE_ORDER.length} modules</div>
            <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">AI Academy</motion.h1>
            <p className="mt-2 text-sm text-blue-100">Study in any order at your own speed. Each module has a short video lesson, a reading, interactives, a quiz and a lab on your own work. Pass a stage exam to earn its certificate of completion.</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <div><div className="text-3xl font-extrabold">{pct}%</div><div className="text-xs text-blue-200">of the path done</div></div>
              <div><div className="text-3xl font-extrabold">{passed}/{stages.length}</div><div className="text-xs text-blue-200">certificates</div></div>
            </div>
            <WatchNext />
            {!nx && !current.passed && <Link to={`/exam/${current.stage.id}`} className="btn shine mt-4 bg-white font-semibold text-brand-700 hover:bg-blue-50">Take the {current.stage.name} exam →</Link>}
            <div className="mt-4"><div className="mb-1 text-xs text-blue-200">How I want to learn</div><LearningModeSwitch dark /></div>
          </div>
          <div className="h-40 sm:h-48"><PathArt pct={pct} /></div>
        </div>
      </section>

      {stages.map((st) => {
        const s = st.stage;
        const cert = certs[s.id];
        return (
          <section key={s.id} aria-labelledby={`stage-${s.id}`}>
            <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#040b1f] via-[#0b1f5c] to-brand-700 text-white shadow-[0_20px_50px_-25px_rgba(16,53,184,.9)]">
              <div className="grid md:grid-cols-[1.1fr_1fr] xl:grid-cols-[1.7fr_1fr]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Stage {s.n} · Modules {moduleNo(s.modules[0])}–{moduleNo(s.modules[s.modules.length - 1])} · {st.complete}/{st.total} complete
                    {st.passed && <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-emerald-200">Passed</span>}
                  </div>
                  <h2 id={`stage-${s.id}`} className="mt-1 text-2xl font-bold">{s.name}</h2>
                  <p className="mt-1 text-sm text-blue-100">{s.blurb}</p>
                  <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-sky-300">You will learn</div>
                  <ul className="mt-1 space-y-1 text-sm text-blue-50">
                    {s.learn.map((l) => <li key={l} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" />{l}</li>)}
                  </ul>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><motion.div initial={{ width: 0 }} whileInView={{ width: `${pctOf(st.complete, st.total)}%` }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="h-full bg-gradient-to-r from-sky-300 to-cyan-300" /></div>
                </div>
                <div className="h-44 border-t border-white/10 bg-white/[.03] md:h-auto md:border-l md:border-t-0"><TrackArt track={s.art} /></div>
              </div>
            </motion.div>

            <div className="mt-3 grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {s.modules.map((id) => <ModuleCard key={id} id={id} />)}
            </div>

            {/* Stage exam */}
            <div className={`mt-3 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${st.passed ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10' : st.unlocked ? 'border-brand-300 bg-brand-50 dark:border-sky-500/30 dark:bg-sky-500/10' : 'border-slate-200 bg-white/60 dark:border-white/10 dark:bg-white/[.03]'}`}>
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1c3169] to-brand-500 text-lg text-white" aria-hidden>{st.passed ? '🏅' : st.unlocked ? '✎' : '🔒'}</div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">Stage {s.n} exam: {s.name}</div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  {st.passed
                    ? `Passed with ${st.best}%.`
                    : st.unlocked
                      ? `${examSize(s, CHAPTERS)} questions drawn from all ${s.modules.length} modules. Pass mark ${RULES.examPass * 100}%.`
                      : `Unlocks when every module quiz in this stage reaches ${RULES.moduleQuizPass * 100}%. ${st.missing.length} to go: ${st.missing.map((m) => `M${moduleNo(m)}`).join(', ')}.`}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {cert && <Link to={`/certificate/${s.id}`} className="btn-primary">View certificate</Link>}
                {st.unlocked && <Link to={`/exam/${s.id}`} className={cert ? 'btn-ghost' : 'btn-primary'}>{st.passed ? 'Retake' : 'Start exam'}</Link>}
                {!st.unlocked && <Link to={`/learn/${st.missing[0]}`} className="btn-ghost">Next: M{moduleNo(st.missing[0])}</Link>}
              </div>
            </div>
          </section>
        );
      })}

      <section className="card space-y-2">
        <h2 className="font-semibold">How the Academy works</h2>
        <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
          <li>• <strong>Self-paced.</strong> No deadlines. Turn on a weekly schedule in Settings if you want one.</li>
          <li>• <strong>Module complete</strong> when its quiz reaches {RULES.moduleQuizPass * 100}%. Quizzes draw new option orders every attempt.</li>
          <li>• <strong>Stage exam</strong>: {RULES.examPerModule} random questions per topic, untimed, unlimited retakes, pass mark {RULES.examPass * 100}%.</li>
          <li>• <strong>Certificate of completion</strong> with your name, score and an ID you can check in the app. It records self-paced study; it is not an accredited qualification.</li>
        </ul>
        <div className="flex flex-wrap gap-2 pt-1"><Link to="/progress" className="btn-ghost">My progress</Link><Link to="/verify" className="btn-ghost">Verify a certificate</Link><Link to="/map" className="btn-ghost">Knowledge map</Link></div>
      </section>

      <section className="card">
        <button className="text-sm font-semibold text-brand-700 dark:text-sky-300" onClick={() => setShowMap(!showMap)} aria-expanded={showMap}>{showMap ? '▾' : '▸'} Where your crash-course PDF is covered</button>
        {showMap && (
          <table className="mt-2 w-full text-sm">
            <tbody>
              {CRASH_MAP.map((m) => (
                <tr key={m.module} className="border-t border-slate-200/70 dark:border-white/10">
                  <td className="py-1.5 pr-2 font-mono text-xs text-brand-700 dark:text-sky-300">{m.module}</td>
                  <td className="py-1.5 pr-2">{m.title}</td>
                  <td className="py-1.5 text-right">{m.chapters.map((c) => <Link key={c} to={`/learn/${c}`} className="chip ml-1 hover:!bg-brand-600 hover:!text-white">M{moduleNo(c)}</Link>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}


/** The next two lessons, as on the Home page. */
function WatchNext() {
  const p = useLessonProgress();
  const i = LESSONS.findIndex((l) => l.id === p.next.id);
  const two = LESSONS.slice(i, i + 2);
  return (
    <div className="mt-4">
      <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">Watch next</div>
      <div className="grid gap-2 sm:grid-cols-2">
        {two.map((l) => (
          <Link key={l.id} to={`/lesson/${l.id}`} className="flex items-center gap-3 rounded-xl bg-white/10 p-2.5 ring-1 ring-white/15 transition hover:bg-white/20">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-sm text-brand-700">▶</span>
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{l.title}</span><span className="block text-xs text-blue-200">M{moduleNo(l.module)} · {l.minutes} min</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** One module: its slides, its lessons in order, its reading and its review. */
function ModuleCard({ id }: { id: string }) {
  const c = chapterById(id)!;
  const p = useLessonProgress();
  const [quiz] = useQuiz();
  const [labs] = useLabs();
  const ls = lessonsOf(id);
  const done = ls.filter(p.done).length;
  const q = quiz[id];
  const ok = moduleComplete(q);
  const row = 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-brand-50 dark:hover:bg-white/5';
  return (
    <section id={`m-${id}`} className="card flex scroll-mt-20 flex-col !p-4" aria-labelledby={`mh-${id}`}>
      <header className="mb-2 flex gap-3">
        <ChapterGlyph id={id} title={c.title} />
        <div className="min-w-0 flex-1">
          <h3 id={`mh-${id}`} className="font-bold leading-snug"><span className="text-brand-600 dark:text-sky-300">{moduleNo(id)}.</span> {c.title}</h3>
          <p className="mt-0.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{c.summary}</p>
          <div className="mt-1 text-xs text-slate-500">{done} of {ls.length} lesson{ls.length === 1 ? '' : 's'} finished{ok ? ' · module complete' : ''}</div>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-1.5">
        <Link to={`/slides/${id}`} className={`${row} border-2 border-brand-400/70 dark:border-sky-400/50`}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-sky-300" aria-hidden>▦</span>
          <span className="min-w-0 flex-1"><b className="block">Module slides</b><span className="text-xs text-slate-500">interactive slides, English and عربي</span></span>
        </Link>
        {ls.map((l) => <LessonRow key={l.id} l={l} done={p.done(l)} started={p.started(l)} />)}
        <Link to={`/learn/${id}`} className={row}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/10" aria-hidden>📖</span>
          <span className="min-w-0 flex-1"><b className="block">Read the module</b><span className="text-xs text-slate-500">{c.minutes} min · reading, interactives and the lab{labs[id]?.done ? ' · lab done' : ''}</span></span>
        </Link>
        <Link to={`/learn/${id}/review`} className={row}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/10" aria-hidden>☷</span>
          <span className="min-w-0 flex-1"><b className="block">Module review</b><span className="text-xs text-slate-500">{casesOf(id).length} problems with solutions, and {c.quiz.length} questions{q ? ` · best ${q.best}/${q.total}${ok ? '' : `, need ${Math.ceil(RULES.moduleQuizPass * q.total)}`}` : ''}</span></span>
        </Link>
      </div>
    </section>
  );
}

function LessonRow({ l, done, started }: { l: Lesson; done: boolean; started: boolean }) {
  return (
    <Link to={`/lesson/${l.id}`} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm transition hover:bg-brand-50 dark:bg-white/[.04] dark:hover:bg-white/10">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs text-white ${done ? 'bg-emerald-500' : 'bg-gradient-to-br from-brand-600 to-sky-400'}`}>{done ? '✓' : '▶'}</span>
      <span className="min-w-0 flex-1"><b className="block leading-snug">{l.title}</b><span className="text-xs text-slate-500">{l.minutes} min{started && !done ? ' · in progress' : ''}</span></span>
    </Link>
  );
}
