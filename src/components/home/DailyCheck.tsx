import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapterById } from '../../content';
import { pickDaily, type DailyQ } from '../../lib/lessons';
import { rng } from '../../lib/quiz';
import { todayIso } from '../../lib/srs';
import { askTutor, explainMistakePrompt } from '../../lib/tutorBus';
import { DAILY_CASES, DAILY_CONCEPTS, useDaily } from '../../lib/useLessons';
import { useLogActivity } from '../../lib/useLogActivity';
import { useReading } from '../../lib/progress';

/** One case and two concept questions a day. Wrong answers come back two days later. */
export default function DailyCheck({ streak }: { streak: number }) {
  const [day, setDay] = useState(todayIso);
  const [history, setHistory] = useDaily();
  const [reading] = useReading();
  const log = useLogActivity();
  // An app left open overnight gets the new day's questions.
  useEffect(() => {
    const f = () => {
      if (!document.hidden) setDay(todayIso());
    };
    document.addEventListener('visibilitychange', f);
    return () => {
      document.removeEventListener('visibilitychange', f);
    };
  }, []);
  const studied = useMemo(() => new Set(Object.entries(reading).filter(([, r]) => r.max > 0.1).map(([id]) => id)), [reading]);
  const qs = useMemo(() => pickDaily(day, DAILY_CASES, DAILY_CONCEPTS, history, studied), [day, history, studied]);
  // Save today's pick so it stays the same on every device.
  useEffect(() => {
    if (!qs.length || history[day]) return;
    setHistory((h) => {
      const keep = Object.keys(h).sort().slice(-60);
      return { ...Object.fromEntries(keep.map((k) => [k, h[k]])), [day]: { qs: qs.map((q) => q.ref), answers: {}, right: {} } };
    });
  }, [day, qs, history, setHistory]);
  const rec = history[day];
  const [at, setAt] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => {
    setAt(null);
    setSel(null);
  }, [day]);
  if (!qs.length) return null;
  const answered = (q: DailyQ) => rec?.answers[q.ref] !== undefined;
  const open = qs.findIndex((q) => !answered(q));
  const i = at ?? (open < 0 ? qs.length : open);
  const q = qs[i];
  const score = qs.filter((x) => rec?.right[x.ref]).length;
  const go = (n: number) => {
    setAt(n);
    setSel(null);
  };
  const dots = (
    <div className="flex gap-1.5">
      {qs.map((x, k) => {
        const a = answered(x), ok = rec?.right[x.ref];
        return (
          <button key={x.ref} onClick={() => go(k)} aria-label={`Question ${k + 1}${a ? (ok ? ', right' : ', wrong') : ''}`} aria-current={k === i} className={`grid h-7 w-7 place-items-center rounded-lg border text-xs font-bold ${a ? (ok ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'border-rose-400 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300') : 'border-slate-300 text-slate-500 dark:border-white/15'} ${k === i ? 'ring-2 ring-brand-400' : ''}`}>
            {a && ok ? '✓' : k + 1}
          </button>
        );
      })}
    </div>
  );
  if (!q) {
    return (
      <section className="card" aria-label="Today's check">
        <div className="flex items-center justify-between gap-3"><h2 className="font-bold">Today's check</h2>{dots}</div>
        <div className="py-8 text-center">
          <div className="text-4xl font-extrabold">{score} of {qs.length}</div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{score === qs.length ? 'All right. New questions tomorrow.' : 'What you missed comes back in two days. New questions tomorrow.'}</p>
          {streak > 0 && <p className="mt-3 text-sm font-semibold text-amber-600 dark:text-amber-300">🔥 {streak} day{streak === 1 ? '' : 's'} in a row</p>}
        </div>
        <Link to="/review" className="btn-ghost w-full">More questions</Link>
      </section>
    );
  }
  return <Question key={`${day}-${q.ref}`} q={q} day={day} mine={rec?.answers[q.ref]} again={!!history[day] && Object.keys(history).some((d) => d < day && history[d].qs.includes(q.ref) && history[d].right[q.ref] === false)} dots={dots} sel={sel} setSel={setSel}
    onCheck={(choice) => {
      setHistory((h) => {
        const r = h[day] ?? { qs: qs.map((x) => x.ref), answers: {}, right: {} };
        return { ...h, [day]: { ...r, answers: { ...r.answers, [q.ref]: choice }, right: { ...r.right, [q.ref]: choice === q.answer } } };
      });
      log(1);
      setAt(i);
    }}
    onNext={() => go(i + 1)}
  />;
}

function Question({ q, day, mine, again, dots, sel, setSel, onCheck, onNext }: { q: DailyQ; day: string; mine?: number; again: boolean; dots: React.ReactNode; sel: number | null; setSel: (n: number) => void; onCheck: (n: number) => void; onNext: () => void }) {
  // A new option order every day, fixed within the day.
  const order = useMemo(() => {
    const r = rng([...(day + q.ref)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
    const o = q.options.map((_, k) => k);
    for (let k = o.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1));
      [o[k], o[j]] = [o[j], o[k]];
    }
    return o;
  }, [day, q]);
  const done = mine !== undefined;
  const ch = chapterById(q.module);
  return (
    <section className="card" aria-label="Today's check">
      <div className="flex items-center justify-between gap-3"><h2 className="font-bold">{q.kind === 'case' ? 'What would you do?' : 'Quick concept check'}</h2>{dots}</div>
      {again && <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-300">↺ You missed this one before</p>}
      <p className="mt-3 font-semibold leading-snug">{q.q}</p>
      <div className="mt-3 space-y-2">
        {order.map((k) => {
          const picked = done ? mine === k : sel === k;
          const tone = done ? (k === q.answer ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' : mine === k ? 'border-rose-400 bg-rose-50 dark:bg-rose-500/10' : 'opacity-70') : picked ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'hover:border-brand-300';
          return (
            <button key={k} disabled={done} onClick={() => setSel(k)} className={`flex w-full items-start gap-3 rounded-xl border border-slate-200 p-3 text-left text-sm transition dark:border-white/10 ${tone}`}>
              <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${picked ? 'border-brand-600 bg-brand-600 text-[10px] text-white' : 'border-slate-400'}`}>{picked ? '✓' : ''}</span>
              <span>{q.options[k]}</span>
            </button>
          );
        })}
      </div>
      {!done ? (
        <button className="btn-primary mt-3 w-full" disabled={sel === null} onClick={() => sel !== null && onCheck(sel)}>Check my answer</button>
      ) : (
        <div className="mt-3 space-y-3">
          <p className={`rounded-xl p-3 text-sm ${mine === q.answer ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200'}`}><b>{mine === q.answer ? 'Right. ' : 'Not quite. '}</b>{q.why}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={onNext}>Next</button>
            {mine !== q.answer && ch && <button className="btn-ghost" onClick={() => askTutor({ text: explainMistakePrompt(q, q.options[mine!], ch.title), label: 'Explain my mistake' })}>Explain my mistake</button>}
            {ch && <Link className="btn-ghost" to={`/learn/${ch.id}`}>Module: {ch.title}</Link>}
          </div>
        </div>
      )}
    </section>
  );
}
