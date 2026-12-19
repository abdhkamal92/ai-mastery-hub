import { Link } from 'react-router-dom';
import { usePlan, useProgress } from '../lib/usePlan';
import { nextItem } from '../lib/plan';
import { useSettings } from '../lib/settings';
import { useStatus } from '../lib/progress';
import { todayIso } from '../lib/srs';
import { TRACKS } from '../content/types';

const MILESTONES = [
  { after: 'a4', label: 'RAG system built' },
  { after: 'a8', label: 'First eval suite' },
  { after: 'a12', label: 'Capstone reviewed' },
  { after: 'b6', label: 'Routing card done' },
  { after: 'c4', label: '90-day plan' },
];

export default function Progress() {
  const items = usePlan();
  const { overall: pct } = useProgress();
  const [s, setS] = useSettings();
  const [status, setStatus] = useStatus();
  const today = todayIso();
  const t0 = Date.parse(items[0].start), t1 = Date.parse(items[items.length - 1].end) + 864e5;
  const X = (iso: string) => ((Date.parse(iso) - t0) / (t1 - t0)) * 100;
  const nx = nextItem(items);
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
          <h1 className="text-2xl font-bold">Progress</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{pct}% complete. Next: {nx ? <Link className="text-brand-600 underline" to={`/learn/${nx.chapter.id}`}>{nx.chapter.title}</Link> : 'all done'}.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="start" className="label">Plan start date</label>
            <input id="start" type="date" className="input" value={s.startDate || today} onChange={(e) => setS({ startDate: e.target.value })} />
          </div>
          <div>
            <label htmlFor="hpw" className="label">Hours per week</label>
            <input id="hpw" type="number" min={1} max={40} className="input !w-24" value={s.hoursPerWeek} onChange={(e) => setS({ hoursPerWeek: Math.min(40, Math.max(1, Number(e.target.value) || 1)) })} />
          </div>
        </div>
        <p className="w-full text-sm text-slate-600 dark:text-slate-400">At {s.hoursPerWeek} h/week the plan runs {weeks} weeks and finishes on <strong>{finish}</strong>.</p>
      </div>

      <section className="card sm:hidden" aria-labelledby="weeks-h">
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
                    <Link className="truncate hover:underline" to={`/learn/${it.chapter.id}`}>{it.chapter.id.toUpperCase()} {it.chapter.title}</Link>
                  </li>
                ))}
                {MILESTONES.filter((m) => wk.items.some((it) => it.chapter.id === m.after && Date.parse(it.end) < Date.parse(wk.start) + 7 * 864e5)).map((m) => <li key={m.label} className="text-xs text-amber-600">◆ {m.label}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="card hidden overflow-x-auto sm:block">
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
                <Link to={`/learn/${it.chapter.id}`} className="w-42 shrink-0 truncate text-xs hover:underline" style={{ width: '10.5rem' }}>{it.chapter.id.toUpperCase()} {it.chapter.title}</Link>
                <div className="relative h-5 flex-1 rounded bg-slate-50 dark:bg-slate-800/50">
                  <div
                    title={`${it.start} to ${it.end}`}
                    className={`absolute h-5 rounded ${it.status === 'done' ? 'bg-emerald-500' : it.status === 'in-progress' ? 'bg-amber-400' : it.chapter.track === 'A' ? 'bg-brand-500/60' : it.chapter.track === 'B' ? 'bg-sky-500/60' : 'bg-violet-500/60'}`}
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
            {(['A', 'B', 'C'] as const).map((t) => <span key={t} className="flex items-center gap-1"><span className={`h-2.5 w-2.5 rounded ${t === 'A' ? 'bg-brand-500/60' : t === 'B' ? 'bg-sky-500/60' : 'bg-violet-500/60'}`} />Track {t}: {TRACKS[t].name}</span>)}
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-amber-400" />in progress</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500" />done</span>
            <span className="text-amber-600">◆ milestone</span>
          </div>
        </div>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-3 font-semibold">All items</h2>
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Chapter</th><th>Planned</th><th>Depends on</th><th>Status</th></tr></thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={it.chapter.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1.5"><Link className="hover:underline" to={`/learn/${it.chapter.id}`}>{it.chapter.id.toUpperCase()} {it.chapter.title}</Link></td>
                <td className="text-xs">{it.start} → {it.end}</td>
                <td className="text-xs text-slate-500">{i === 0 ? '-' : it.chapter.track === 'A' || items[i - 1].chapter.track === it.chapter.track ? items[i - 1].chapter.id.toUpperCase() : 'A12'}</td>
                <td>
                  <select aria-label={`Status of ${it.chapter.title}`} className="input !py-1 text-xs" value={it.status} onChange={(e) => setStatus({ ...status, [it.chapter.id]: e.target.value as typeof it.status })}>
                    <option value="not-started">Not started</option><option value="in-progress">In progress</option><option value="done">Done</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
