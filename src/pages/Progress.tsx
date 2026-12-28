import { Link } from 'react-router-dom';
import { chapterById } from '../content';
import { MODULE_ORDER, moduleNo, RULES, STAGES, stageOf } from '../content/academy';
import { usePlan, useProgress } from '../lib/usePlan';
import { useSettings } from '../lib/settings';
import { todayIso } from '../lib/srs';
import { moduleComplete } from '../lib/academy';
import { useAcademy } from '../lib/useAcademy';
import { useLabs, useReading } from '../lib/progress';
import { useMastery } from '../lib/useLearning';
import { useWatched } from '../components/VideoLesson';
import { overallMastery } from '../lib/learning';
import Dashboard from '../components/Dashboard';

const STAGE_BAR: Record<number, string> = { 1: 'bg-sky-500/60', 2: 'bg-brand-500/60', 3: 'bg-violet-500/60', 4: 'bg-cyan-500/60' };

const MILESTONES = [
  { after: 'a3', label: 'Stage 1 exam' },
  { after: 'a10', label: 'Stage 2 exam' },
  { after: 'c4', label: 'Stage 3 exam' },
  { after: 'd9', label: 'Stage 4 exam' },
];

const pct = (x: number) => `${Math.round(x * 100)}%`;
const Dot = ({ on, label }: { on: boolean; label: string }) => <span aria-label={label} className={on ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600'}>{on ? '✓' : '○'}</span>;

export default function Progress() {
  const [s] = useSettings();
  const { overall } = useProgress();
  const { stages, certs, exams, quiz } = useAcademy();
  const [labs] = useLabs();
  const [reading] = useReading();
  const [watched] = useWatched();
  const { list, byId } = useMastery();
  const done = stages.reduce((a, st) => a + st.complete, 0);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Progress</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Self-paced. A module is complete when its quiz reaches {RULES.moduleQuizPass * 100}%; each stage ends with an exam and a certificate.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card !p-3"><div className="text-xs text-slate-500">Overall</div><div className="text-2xl font-extrabold">{overall}%</div><div className="text-[11px] text-slate-500">reading, quizzes, labs</div></div>
        <div className="card !p-3"><div className="text-xs text-slate-500">Modules complete</div><div className="text-2xl font-extrabold">{done}/{MODULE_ORDER.length}</div></div>
        <div className="card !p-3"><div className="text-xs text-slate-500">Mastery</div><div className="text-2xl font-extrabold">{overallMastery(list)}%</div><div className="text-[11px] text-slate-500">quizzes, reading, labs, cards</div></div>
        <div className="card !p-3"><div className="text-xs text-slate-500">Certificates</div><div className="text-2xl font-extrabold">{stages.filter((x) => x.passed).length}/{stages.length}</div></div>
      </div>

      <Dashboard />

      {stages.map((st) => {
        const ex = exams[st.stage.id];
        const cert = certs[st.stage.id];
        return (
          <section key={st.stage.id} className="card !p-0 overflow-hidden" aria-labelledby={`p-${st.stage.id}`}>
            <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-[#040b1f] via-[#0b1f5c] to-brand-700 px-4 py-3 text-white">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">Stage {st.stage.n} · {st.complete}/{st.total} modules complete</div>
                <h2 id={`p-${st.stage.id}`} className="font-bold">{st.stage.name}</h2>
              </div>
              {cert ? <Link to={`/certificate/${st.stage.id}`} className="btn shrink-0 bg-white text-brand-700">🏅 Certificate</Link> : st.unlocked ? <Link to={`/exam/${st.stage.id}`} className="btn shrink-0 bg-white text-brand-700">Take the exam</Link> : null}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              <div className="hidden grid-cols-[1fr_4rem_3rem_4.5rem_3rem_5rem] gap-2 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:grid"><span>Module</span><span>Read</span><span>Video</span><span>Quiz</span><span>Lab</span><span>Mastery</span></div>
              {st.stage.modules.map((m) => {
                const q = quiz[m];
                const ok = moduleComplete(q);
                const ms = byId[m]?.score ?? 0;
                return (
                  <Link key={m} to={`/learn/${m}`} className="grid grid-cols-1 items-center gap-x-2 gap-y-1 px-4 py-2.5 text-sm hover:bg-slate-50 sm:grid-cols-[1fr_4rem_3rem_4.5rem_3rem_5rem] dark:hover:bg-white/[.03]">
                    <span className="min-w-0 truncate"><span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : q || (reading[m]?.max ?? 0) > 0.05 ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600'}`} /><strong className="mr-1 text-slate-500">M{moduleNo(m)}</strong>{chapterById(m)?.title}</span>
                    <span className="flex gap-3 text-xs text-slate-600 sm:contents dark:text-slate-300">
                      <span className="tabular-nums"><span className="sm:hidden">Read </span>{pct(reading[m]?.max ?? 0)}</span>
                      <span><span className="sm:hidden">Video </span><Dot on={!!watched[m]} label={watched[m] ? 'watched' : 'not watched'} /></span>
                      <span className={`tabular-nums ${q ? (ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300') : ''}`}><span className="sm:hidden">Quiz </span>{q ? `${q.best}/${q.total}` : '–'}</span>
                      <span><span className="sm:hidden">Lab </span><Dot on={!!labs[m]?.done} label={labs[m]?.done ? 'lab done' : 'lab not done'} /></span>
                      <span className="flex items-center gap-1.5"><span className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-white/10"><span className="block h-full bg-gradient-to-r from-brand-600 to-sky-400" style={{ width: pct(ms) }} /></span><span className="tabular-nums">{pct(ms)}</span></span>
                    </span>
                  </Link>
                );
              })}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-slate-50/70 px-4 py-2.5 text-sm dark:bg-white/[.02]">
                <strong>Stage exam</strong>
                {ex ? (
                  <>
                    <span>Attempts {ex.attempts}</span><span>Best {ex.best}%</span><span>Last {ex.last}%</span>
                    <span className={ex.passedAt ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}>{ex.passedAt ? `Passed ${ex.passedAt}` : `Pass mark ${RULES.examPass * 100}%`}</span>
                  </>
                ) : <span className="text-slate-500">{st.unlocked ? 'Ready to take' : `Locked: ${st.missing.length} module${st.missing.length === 1 ? '' : 's'} below ${RULES.moduleQuizPass * 100}%`}</span>}
                {cert && <span className="font-mono text-xs text-slate-500">{cert.id}</span>}
              </div>
            </div>
          </section>
        );
      })}

      {s.studyPlan ? <PlanView /> : (
        <p className="text-sm text-slate-500">Want dates? Turn on the optional study schedule in <Link className="underline" to="/settings">Settings</Link>.</p>
      )}
    </div>
  );
}

function PlanView() {
  const items = usePlan();
  const [s] = useSettings();
  const today = todayIso();
  const t0 = Date.parse(items[0].start), t1 = Date.parse(items[items.length - 1].end) + 864e5;
  const X = (iso: string) => ((Date.parse(iso) - t0) / (t1 - t0)) * 100;
  const todayPct = X(today);
  const weeks = Math.max(1, Math.ceil((t1 - t0) / (7 * 864e5)));
  const byWeek = Array.from({ length: weeks }, (_, w) => {
    const ws = t0 + w * 7 * 864e5, we = ws + 7 * 864e5;
    return { w, start: new Date(ws).toISOString().slice(0, 10), items: items.filter((it) => Date.parse(it.start) < we && Date.parse(it.end) + 864e5 > ws) };
  });
  const thisWeek = Math.floor((Date.parse(today) - t0) / (7 * 864e5));
  const finish = items[items.length - 1].end;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Study schedule</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">At {s.hoursPerWeek} h/week from {s.startDate || today}, the schedule runs {weeks} weeks and ends on <strong>{finish}</strong>. Change it in <Link className="underline" to="/settings">Settings</Link>.</p>
        </div>
      </div>
      <section className="card md:hidden" aria-labelledby="weeks-h">
        <h2 id="weeks-h" className="mb-3 font-semibold">Week by week</h2>
        <ol className="space-y-2">
          {byWeek.map((wk) => (
            <li key={wk.w} className={`rounded-xl border p-3 ${wk.w === thisWeek ? 'border-brand-500 bg-brand-50 dark:bg-brand-600/15' : 'border-slate-200 dark:border-white/10'}`}>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                <span>Week {wk.w + 1}{wk.w === thisWeek ? ' · this week' : ''}</span>
                <span className="text-slate-500">{wk.start}</span>
              </div>
              <ul className="space-y-1">
                {wk.items.map((it) => (
                  <li key={it.chapter.id} className="flex items-center gap-2 text-sm">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${it.status === 'done' ? 'bg-emerald-500' : it.status === 'in-progress' ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600'}`} />
                    <Link className="truncate hover:underline" to={`/learn/${it.chapter.id}`}>M{moduleNo(it.chapter.id)} {it.chapter.title}</Link>
                  </li>
                ))}
                {MILESTONES.filter((m) => wk.items.some((it) => it.chapter.id === m.after && Date.parse(it.end) < Date.parse(wk.start) + 7 * 864e5)).map((m) => <li key={m.label} className="text-xs text-amber-600">◆ {m.label}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="card hidden overflow-x-auto md:block">
        <h2 className="mb-3 font-semibold">Timeline</h2>
        <div className="min-w-[640px]">
          <div className="relative ml-44 h-6 text-[10px] text-slate-500">
            {Array.from({ length: weeks }, (_, w) => (
              <span key={w} className="absolute" style={{ left: `${((w * 7 * 864e5) / (t1 - t0)) * 100}%` }}>{weeks > 16 && w % 2 ? '' : `W${w + 1}`}</span>
            ))}
          </div>
          <div className="relative">
            {todayPct >= 0 && todayPct <= 100 && (
              <div className="pointer-events-none absolute bottom-0 top-0 z-10 ml-44 w-[calc(100%-11rem)]">
                <div className="absolute bottom-0 top-0 border-l-2 border-dashed border-rose-500" style={{ left: `${todayPct}%` }}><span className="absolute -top-4 -translate-x-1/2 text-[10px] font-semibold text-rose-600">today</span></div>
              </div>
            )}
            {items.map((it) => (
              <div key={it.chapter.id} className="flex items-center gap-2 py-0.5">
                <Link to={`/learn/${it.chapter.id}`} className="w-42 shrink-0 truncate text-xs hover:underline" style={{ width: '10.5rem' }}>M{moduleNo(it.chapter.id)} {it.chapter.title}</Link>
                <div className="relative h-5 flex-1 rounded bg-slate-50 dark:bg-slate-800/50">
                  <div
                    title={`${it.start} to ${it.end}`}
                    className={`absolute h-5 rounded ${it.status === 'done' ? 'bg-emerald-500' : it.status === 'in-progress' ? 'bg-amber-400' : STAGE_BAR[stageOf(it.chapter.id)?.n ?? 1]}`}
                    style={{ left: `${X(it.start)}%`, width: `${Math.max(1.5, X(it.end) - X(it.start) + 100 / ((t1 - t0) / 864e5))}%` }}
                  />
                  {MILESTONES.filter((m) => m.after === it.chapter.id).map((m) => (
                    <span key={m.label} className="absolute -top-0.5 text-amber-600" style={{ left: `calc(${X(it.end) + 100 / ((t1 - t0) / 864e5)}% + 4px)` }} title={m.label}>◆ <span className="text-[10px] text-slate-600 dark:text-slate-300">{m.label}</span></span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-[11px]">
            {STAGES.map((st) => <span key={st.id} className="flex items-center gap-1"><span className={`h-2.5 w-2.5 rounded ${STAGE_BAR[st.n]}`} />Stage {st.n}: {st.name}</span>)}
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-amber-400" />in progress</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500" />done</span>
            <span className="text-amber-600">◆ milestone</span>
          </div>
        </div>
      </section>

    </div>
  );
}
