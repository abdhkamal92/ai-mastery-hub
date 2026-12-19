import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePlan } from '../lib/usePlan';
import { nextItem, percentDone, scheduleSlip } from '../lib/plan';
import { useActivity, useLabs, useQuiz, streak } from '../lib/progress';
import { todayIso } from '../lib/srs';
import { useSettings } from '../lib/settings';
import { CHAPTERS } from '../content';
import { TOPICS } from '../content/topics';
import NeuralField from '../components/NeuralField';
import { CountUp, Ring, Stagger, item } from '../components/Fx';

const TILES = [
  { to: '/learn', t: 'Curriculum', d: '22 interactive chapters across three tracks.', i: '◆', g: 'from-brand-600 to-sky-500' },
  { to: '/lab', t: 'Prompt lab', d: 'Template, lint, run on Gemini or hand off to your subscriptions.', i: '⌘', g: 'from-sky-500 to-cyan-400' },
  { to: '/flashcards', t: 'Flashcards', d: '120+ terms with spaced repetition.', i: '❖', g: 'from-violet-500 to-brand-500' },
  { to: '/chat', t: 'Document chat', d: 'Ask questions over your library, with citations.', i: '✦', g: 'from-brand-500 to-violet-500' },
  { to: '/news', t: 'News', d: 'New models and platform changes, refreshed daily.', i: '◉', g: 'from-cyan-500 to-brand-600' },
  { to: '/progress', t: 'Progress', d: 'Gantt timeline, milestones and what is next.', i: '▲', g: 'from-indigo-500 to-sky-500' },
];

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
  const st = streak(activity, today);
  const quizAvg = Object.values(quiz).length ? Math.round((Object.values(quiz).reduce((a, q) => a + q.best / q.total, 0) / Object.values(quiz).length) * 100) : null;
  const labsDone = Object.values(labs).filter((l) => l.done).length;
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_120%_at_0%_100%,#000208_0%,#06123d_35%,#1035b8_70%,#2f8cff_100%)] p-6 text-white shadow-[0_30px_60px_-30px_rgba(16,53,184,.8)] sm:p-8">
        <NeuralField className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,.45),transparent_68%)]" />
        <div className="relative">
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium ring-1 ring-white/20 backdrop-blur">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-300 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-sky-300" /></span>
            AI Mastery Hub
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Design AI systems.{' '}
            <span className="animate-shimmer bg-gradient-to-r from-sky-200 via-white to-cyan-200 bg-[length:200%_auto] bg-clip-text text-transparent">Use every platform like an expert.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-3 max-w-xl text-sm text-blue-100 sm:text-base">From tokens and context to memory, harnesses, skills and MCP. 22 chapters, 34 interactives, 3D models, and a lab on your real work in every chapter.</motion.p>
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-5 flex flex-wrap items-center gap-2">
            {nx ? <Link to={`/learn/${nx.chapter.id}`} className="btn shine animate-glow bg-white font-semibold text-brand-700 hover:bg-blue-50">Continue: {nx.chapter.id.toUpperCase()} →</Link> : null}
            {!s.startDate && <button className="btn border border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20" onClick={() => setS({ startDate: today })}>Start the 12-week plan today</button>}
            <Link to="/learn" className="btn border border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20">Browse topics</Link>
          </motion.div>
        </div>
      </section>

      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div variants={item} className="card flex items-center gap-3 !p-4">
          <div className="relative grid place-items-center"><Ring pct={pct} /><span className="absolute text-xs font-bold">{pct}%</span></div>
          <div><div className="text-xs text-slate-500 dark:text-slate-400">Overall</div><div className="text-sm font-semibold">progress</div></div>
        </motion.div>
        <motion.div variants={item} className="card !p-4"><div className="text-xs text-slate-500 dark:text-slate-400">Study streak</div><div className="mt-1 text-2xl font-bold text-gradient"><CountUp to={st} /> <span className="text-base">day{st === 1 ? '' : 's'}</span></div></motion.div>
        <motion.div variants={item} className="card !p-4"><div className="text-xs text-slate-500 dark:text-slate-400">Quiz average</div><div className="mt-1 text-2xl font-bold text-gradient">{quizAvg === null ? '–' : <CountUp to={quizAvg} suffix="%" />}</div></motion.div>
        <motion.div variants={item} className="card !p-4"><div className="text-xs text-slate-500 dark:text-slate-400">Labs done</div><div className="mt-1 text-2xl font-bold text-gradient"><CountUp to={labsDone} /> <span className="text-base text-slate-400">/ {CHAPTERS.length}</span></div></motion.div>
      </Stagger>

      {nx && (
        <motion.section initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="card relative flex flex-wrap items-center justify-between gap-4 overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand-600 to-cyan-400" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Next up · {nx.chapter.id.toUpperCase()}</div>
            <h2 className="mt-1 text-lg font-semibold">{nx.chapter.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{s.startDate ? <>Planned {nx.start} to {nx.end}. {slip > 0 ? <span className="font-medium text-amber-700 dark:text-amber-300">{slip} day{slip > 1 ? 's' : ''} behind plan.</span> : 'On schedule.'}</> : nx.chapter.summary}</p>
          </div>
          <Link to={`/learn/${nx.chapter.id}`} className="btn-primary shine">Continue</Link>
        </motion.section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Jump to a topic</h2>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.slice(0, 18).map((t) => (
            <Link key={t.topic} to={`/learn/${t.chapters[0]}`} className="chip transition hover:-translate-y-0.5 hover:!bg-brand-600 hover:!text-white">{t.topic}</Link>
          ))}
          <Link to="/learn" className="chip !bg-brand-600 !text-white">All topics →</Link>
        </div>
      </section>

      <Stagger className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {TILES.map((c) => (
          <motion.div key={c.to} variants={item}>
            <Link to={c.to} className="card card-hover shine group flex h-full gap-3">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${c.g} text-lg text-white shadow-lg transition group-hover:scale-110 group-hover:rotate-6`}>{c.i}</span>
              <span>
                <span className="block font-semibold">{c.t}</span>
                <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-400">{c.d}</span>
              </span>
            </Link>
          </motion.div>
        ))}
      </Stagger>
    </div>
  );
}
