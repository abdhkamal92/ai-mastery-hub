import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CHAPTERS, chapterById } from '../content';
import { moduleNo, RULES, stageById } from '../content/academy';
import { buildExam, gradeExam, issueCertificate, recordExam, stageState, type ExamResult } from '../lib/academy';
import { useCertificates, useExams } from '../lib/useAcademy';
import { useQuiz } from '../lib/progress';
import { useSettings } from '../lib/settings';
import { todayIso } from '../lib/srs';
import { useLogActivity } from '../lib/useLogActivity';

export default function Exam() {
  const { stage: sid = '' } = useParams();
  const stage = stageById(sid);
  const nav = useNavigate();
  const [quiz] = useQuiz();
  const [exams, setExams] = useExams();
  const [certs, setCerts] = useCertificates();
  const [s, setS] = useSettings();
  const log = useLogActivity();
  const [seed, setSeed] = useState(0); // 0 = not started
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [i, setI] = useState(0);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [name, setName] = useState(s.learnerName);
  const questions = useMemo(() => (stage && seed ? buildExam(stage, CHAPTERS, seed) : []), [stage, seed]);

  if (!stage) return <div className="card">Stage not found. <Link className="text-brand-600 underline" to="/learn">Back to the Academy</Link></div>;
  const st = stageState(stage, quiz, exams);
  const record = exams[stage.id];
  const nQ = stage.modules.length * RULES.examPerModule;

  const start = () => {
    const sd = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0 || 1;
    setSeed(sd);
    setAnswers(Array(nQ).fill(null));
    setI(0);
    setResult(null);
    window.scrollTo({ top: 0 });
  };
  const submit = () => {
    const unanswered = answers.filter((a) => a === null).length;
    if (unanswered && !window.confirm(`${unanswered} question${unanswered > 1 ? 's are' : ' is'} unanswered and will count as wrong. Submit anyway?`)) return;
    const r = gradeExam(questions, answers);
    const today = todayIso();
    setExams((e) => ({ ...e, [stage.id]: recordExam(e[stage.id], r, today) }));
    if (r.pass && s.learnerName.trim()) {
      const prev = certs[stage.id];
      if (!prev || r.pct > prev.score) setCerts((c) => ({ ...c, [stage.id]: issueCertificate(stage.id, s.learnerName, r.pct, today) }));
    }
    log(5);
    setResult(r);
    window.scrollTo({ top: 0 });
  };
  const issue = () => {
    const n = name.trim();
    if (n.length < 2 || !result) return;
    setS({ learnerName: n });
    setCerts((c) => ({ ...c, [stage.id]: issueCertificate(stage.id, n, result.pct, todayIso()) }));
    nav(`/certificate/${stage.id}`);
  };

  const header = (
    <header className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_100%,#06123d_0%,#1035b8_60%,#2f8cff_100%)] p-6 text-white shadow-[0_24px_50px_-28px_rgba(16,53,184,.9)]">
      <div className="text-xs font-semibold uppercase tracking-wider text-sky-200">Stage {stage.n} exam</div>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{stage.name}</h1>
      <p className="mt-1 text-sm text-blue-100">{stage.outcome}</p>
    </header>
  );

  // Locked
  if (!st.unlocked) {
    return (
      <div className="space-y-4">
        {header}
        <section className="card space-y-3">
          <h2 className="font-semibold">🔒 Not unlocked yet</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">The exam opens when every module quiz in this stage reaches {RULES.moduleQuizPass * 100}%. Still to go:</p>
          <ul className="space-y-1.5">
            {st.missing.map((m) => (
              <li key={m}><Link to={`/learn/${m}`} className="flex items-center gap-2 text-sm hover:underline"><span className="chip">M{moduleNo(m)}</span>{chapterById(m)?.title}<span className="ml-auto text-xs text-slate-500">{quiz[m] ? `best ${quiz[m].best}/${quiz[m].total}` : 'quiz not taken'}</span></Link></li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  // Result
  if (result) {
    const cert = certs[stage.id];
    return (
      <div className="space-y-4">
        {header}
        <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className={`card text-center ${result.pass ? '!border-emerald-300 dark:!border-emerald-500/40' : ''}`}>
          <div className="text-5xl" aria-hidden>{result.pass ? '🏅' : '📘'}</div>
          <div className="mt-2 text-4xl font-extrabold">{result.pct}%</div>
          <div className="text-sm text-slate-600 dark:text-slate-400">{result.correct} of {result.total} correct · pass mark {RULES.examPass * 100}%</div>
          <p className="mt-2 font-semibold">{result.pass ? `Passed. Stage ${stage.n} complete.` : 'Not passed this time. Review the modules below and try again: each attempt draws new questions.'}</p>
          {result.pass && !s.learnerName.trim() && (
            <div className="mx-auto mt-4 max-w-sm text-left">
              <label className="label" htmlFor="cert-name">Name to print on your certificate</label>
              <div className="flex gap-2"><input id="cert-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" /><button className="btn-primary" disabled={name.trim().length < 2} onClick={issue}>Issue</button></div>
            </div>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {result.pass && cert && <Link className="btn-primary" to={`/certificate/${stage.id}`}>View certificate</Link>}
            <button className="btn-ghost" onClick={start}>{result.pass ? 'Retake for a higher score' : 'Try again'}</button>
            <Link className="btn-ghost" to="/learn">Back to the Academy</Link>
          </div>
        </motion.section>

        <section className="card">
          <h2 className="mb-2 font-semibold">By module</h2>
          <ul className="space-y-2">
            {stage.modules.map((m) => {
              const b = result.byModule[m] ?? { correct: 0, total: 0 };
              const ok = b.correct === b.total;
              return (
                <li key={m}>
                  <Link to={`/learn/${m}`} className="flex items-center gap-2 text-sm">
                    <span className="w-10 shrink-0 font-bold text-slate-500">M{moduleNo(m)}</span>
                    <span className="min-w-0 flex-1 truncate">{chapterById(m)?.title}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${ok ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'}`}>{b.correct}/{b.total}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">Review your answers</h2>
          {questions.map((q, k) => {
            const a = answers[k];
            const ok = a === q.answer;
            return (
              <div key={k} className={`rounded-xl border p-3 text-sm ${ok ? 'border-emerald-200 dark:border-emerald-500/30' : 'border-rose-200 dark:border-rose-500/30'}`}>
                <div className="font-medium">{k + 1}. {q.q} <span className="text-xs text-slate-500">· M{moduleNo(q.module)}</span></div>
                <div className="mt-1">{ok ? '✓' : '✗'} Your answer: {a === null ? <em>none</em> : q.options[a]}</div>
                {!ok && <div className="text-emerald-700 dark:text-emerald-300">Correct: {q.options[q.answer]}</div>}
                <div className="mt-1 text-slate-600 dark:text-slate-400">{q.why}</div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // Intro
  if (!seed) {
    return (
      <div className="space-y-4">
        {header}
        <section className="card space-y-3">
          <h2 className="font-semibold">Before you start</h2>
          <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
            <li>• <strong>{nQ} questions</strong>, {RULES.examPerModule} drawn at random from each of the {stage.modules.length} modules. Options are shuffled.</li>
            <li>• <strong>Pass mark {RULES.examPass * 100}%</strong> ({Math.ceil(RULES.examPass * nQ)} of {nQ}). Unanswered questions count as wrong.</li>
            <li>• Untimed, no hints, unlimited retakes. Each attempt draws new questions.</li>
            <li>• Pass to earn the <strong>Stage {stage.n} certificate of completion</strong>, with your name, score and an ID.</li>
          </ul>
          {record && <p className="text-sm text-slate-600 dark:text-slate-400">Previous attempts: {record.attempts} · best {record.best}% · last {record.last}%{record.passedAt ? ` · passed ${record.passedAt}` : ''}</p>}
          <button className="btn-primary" onClick={start}>Start the exam</button>
        </section>
      </div>
    );
  }

  // In progress
  const q = questions[i];
  const answered = answers.filter((a) => a !== null).length;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">Stage {stage.n} exam · Question {i + 1} of {questions.length}</span>
        <span className="text-slate-500">{answered} answered</span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {questions.map((_, k) => <button key={k} tabIndex={-1} onClick={() => setI(k)} className={`h-1.5 flex-1 rounded-full ${k === i ? 'bg-brand-600' : answers[k] !== null ? 'bg-sky-300 dark:bg-sky-700' : 'bg-slate-200 dark:bg-white/10'}`} />)}
      </div>
      <AnimatePresence mode="wait">
        <motion.section key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }} className="card">
          <div className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Module {moduleNo(q.module)}</div>
          <h2 className="mt-1 text-lg font-semibold leading-snug">{q.q}</h2>
          <div className="mt-3 space-y-2" role="radiogroup" aria-label="Options">
            {q.options.map((o, k) => {
              const on = answers[i] === k;
              return (
                <button key={k} role="radio" aria-checked={on} onClick={() => setAnswers((a) => a.map((x, j) => (j === i ? k : x)))} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:bg-brand-600/20' : 'border-slate-200 hover:border-brand-300 dark:border-white/10'}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${on ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{String.fromCharCode(65 + k)}</span>
                  {o}
                </button>
              );
            })}
          </div>
        </motion.section>
      </AnimatePresence>
      <div className="flex items-center justify-between gap-2">
        <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
        {i < questions.length - 1 ? <button className="btn-primary" onClick={() => setI(i + 1)}>Next →</button> : <button className="btn-primary" onClick={submit}>Submit exam</button>}
      </div>
      {i < questions.length - 1 && answered === questions.length && <div className="text-center"><button className="text-sm font-semibold text-brand-700 underline dark:text-sky-300" onClick={submit}>All answered: submit now</button></div>}
    </div>
  );
}
