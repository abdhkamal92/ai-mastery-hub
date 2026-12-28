import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { chapterById } from '../content';
import { MODULE_ORDER, moduleNo, RULES } from '../content/academy';
import Quiz from '../components/Quiz';
import { ChapterGlyph } from '../components/Illustrations';
import { moduleComplete } from '../lib/academy';
import { useQuiz } from '../lib/progress';
import { casesOf, lessonsOf } from '../lib/useLessons';
import { shuffleSeeded } from '../lib/lessons';

/** Module review: worked problems with their solutions, then the module's question set. */
export default function ModuleReview() {
  const { id = '' } = useParams();
  const ch = chapterById(id);
  const [quiz] = useQuiz();
  const [started, setStarted] = useState(false);
  if (!ch) return <div className="card">Module not found. <Link className="text-brand-600 underline" to="/learn">Back to the AI Academy</Link></div>;
  const cases = casesOf(id);
  const q = quiz[id];
  const ok = moduleComplete(q);
  const i = MODULE_ORDER.indexOf(id);
  const nextId = MODULE_ORDER[i + 1];
  const next = nextId ? chapterById(nextId) : undefined;
  const first = lessonsOf(id)[0];
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link to={`/learn#m-${id}`} className="text-sm text-slate-500 hover:text-brand-600">← AI Academy</Link>
      <header className="flex items-center gap-3">
        <ChapterGlyph id={id} title={ch.title} />
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Module {moduleNo(id)} review</div>
          <h1 className="text-2xl font-extrabold tracking-tight">{ch.title}</h1>
        </div>
      </header>

      <section aria-labelledby="ps">
        <h2 id="ps" className="mb-1 text-lg font-bold">Problems and solutions</h2>
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Real situations from this module's lessons. Choose what you would do, then read the reasoning.</p>
        {cases.length === 0 && <div className="card text-sm text-slate-500">This module has no worked problems yet.</div>}
        <div className="space-y-3">
          {cases.map((c, k) => <CaseCard key={c.ref} n={k + 1} c={c} />)}
        </div>
      </section>

      <section className="card" aria-labelledby="mq">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="mq" className="text-lg font-bold">Module questions</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {ch.quiz.length} questions, options in a new order every attempt. Pass mark {RULES.moduleQuizPass * 100}%.
              {q && <> Best so far {q.best}/{q.total}{ok ? ', module complete.' : '.'}</>}
            </p>
          </div>
          {!started && <button className="btn-primary" onClick={() => setStarted(true)}>Start, {ch.quiz.length} questions</button>}
        </div>
        {started && <div className="mt-4"><Quiz chapterId={id} chapterTitle={ch.title} questions={ch.quiz} /></div>}
      </section>

      <nav className="grid gap-3 sm:grid-cols-2" aria-label="Modules">
        {first ? <Link to={`/lesson/${first.id}`} className="card card-hover !p-3"><span className="block text-xs text-slate-500">← Back to the lessons</span><b>{first.title}</b></Link> : <span />}
        {next ? <Link to={`/learn#m-${nextId}`} className="card card-hover !p-3 text-right"><span className="block text-xs text-slate-500">Next module →</span><b>{moduleNo(nextId)}. {next.title}</b></Link> : <Link to="/learn" className="card card-hover !p-3 text-right"><span className="block text-xs text-slate-500">Last module</span><b>Back to the AI Academy and the exams</b></Link>}
      </nav>
    </div>
  );
}

type Case = ReturnType<typeof casesOf>[number];

function CaseCard({ n, c }: { n: number; c: Case }) {
  const order = useMemo(() => shuffleSeeded(c.options.map((_, k) => k), c.ref), [c]);
  const [pick, setPick] = useState<number | null>(null);
  const done = pick !== null;
  return (
    <article className="card !p-4">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-300">Problem {n}</div>
      <p className="font-semibold leading-snug">{c.q}</p>
      <div className="mt-3 grid gap-2">
        {order.map((k) => {
          const right = k === c.answer;
          const cls = !done ? 'border-slate-200 hover:border-brand-400 dark:border-white/10' : right ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : k === pick ? 'border-rose-400 bg-rose-50 dark:bg-rose-500/10' : 'border-slate-200 opacity-60 dark:border-white/10';
          return (
            <button key={k} disabled={done} onClick={() => setPick(k)} className={`rounded-xl border-2 px-3 py-2 text-left text-sm transition ${cls}`}>
              {done && right ? '✓ ' : done && k === pick ? '✗ ' : ''}{c.options[k]}
            </button>
          );
        })}
      </div>
      {done ? (
        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/5"><b>Solution. </b>{c.why}</div>
      ) : (
        <button className="mt-2 text-xs text-slate-500 underline" onClick={() => setPick(-1)}>Show the solution</button>
      )}
    </article>
  );
}
