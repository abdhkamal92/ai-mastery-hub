import { motion } from 'framer-motion';
import { useBackClose } from '../lib/useBackClose';
import { useWidgetState } from './widgetState';
import { useEffect, useId, useState, type ReactNode } from 'react';

export function Frame({ title, kind, children, note }: { title: string; kind: string; children: ReactNode; note?: string }) {
  const [full, setFull] = useState(false);
  useBackClose(full, () => setFull(false));
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [full]);
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.4, ease: 'easeOut' }}
      style={full ? { transform: 'none' } : undefined}
      className={`${full ? 'sim-full' : ''} relative my-6 overflow-hidden rounded-2xl border border-brand-200/70 bg-white/90 shadow-[0_18px_40px_-20px_rgba(37,99,235,.45)] dark:border-brand-500/25 dark:bg-[#0a1533]/85 ${full ? '!bg-white dark:!bg-[#050b1d]' : ''}`} aria-label={title}>
      <div className="absolute inset-x-0 top-0 h-[2px] animate-shimmer bg-gradient-to-r from-brand-600 via-cyan-400 to-violet-500 bg-[length:200%_auto]" />
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-100 bg-gradient-to-r from-brand-50 to-sky-50/40 px-4 py-2.5 dark:border-white/10 dark:from-brand-600/15 dark:to-transparent">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />{title}</h3>
        <div className="flex items-center gap-1.5">
          <span className="chip">{kind}</span>
          <button type="button" onClick={() => setFull(!full)} aria-pressed={full} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen (Esc)' : 'Full screen'} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-brand-100 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-white/10">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d={full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} />
            </svg>
          </button>
        </div>
      </header>
      <div className="p-4">{children}</div>
      {note && <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">{note}</p>}
    </motion.section>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, fmt }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
        <span className="font-mono text-xs text-slate-900 dark:text-slate-100">{fmt ? fmt(value) : value}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
    </div>
  );
}

export function NumField({ label, value, onChange, step = 'any', suffix }: { label: string; value: number; onChange: (v: number) => void; step?: string; suffix?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="flex items-center gap-1">
        <input id={id} type="number" step={step} className="input" value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value))} />
        {suffix && <span className="text-xs text-slate-500">{suffix}</span>}
      </div>
    </div>
  );
}

export function Stepper({ steps, render }: { steps: { title: string; body: string }[]; render?: (i: number) => ReactNode }) {
  const [raw, setI] = useWidgetState('i', 0);
  const i = Math.min(Math.max(0, raw), steps.length - 1);
  return (
    <div>
      <ol className="mb-4 flex flex-wrap gap-1.5" aria-label="Steps">
        {steps.map((s, k) => (
          <li key={k}>
            <button
              onClick={() => setI(k)}
              aria-current={k === i ? 'step' : undefined}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${k === i ? 'bg-brand-600 text-white' : k < i ? 'bg-brand-100 text-brand-700 dark:bg-brand-600/30 dark:text-brand-100' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
            >
              {k + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>
      <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <p className="mb-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{steps[i].body}</p>
        {render?.(i)}
      </motion.div>
      <div className="mt-4 flex gap-2">
        <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
        <button className="btn-primary" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Next step</button>
      </div>
    </div>
  );
}

export function Bars({ data, max, fmt = (v) => v.toFixed(2), highlight }: { data: { label: string; value: number }[]; max?: number; fmt?: (v: number) => string; highlight?: string }) {
  const m = max ?? Math.max(...data.map((d) => d.value), 1e-9);
  return (
    <div className="space-y-1.5">
      {data.map((d) => (
        <div key={d.label} className="grid grid-cols-[7rem_1fr_3.5rem] items-center gap-2 text-xs">
          <span className={`truncate ${d.label === highlight ? 'font-semibold text-brand-700 dark:text-brand-100' : 'text-slate-700 dark:text-slate-300'}`}>{d.label}</span>
          <div className="h-4 rounded bg-slate-100 dark:bg-slate-800">
            <motion.div className={`h-4 rounded ${d.label === highlight ? 'bg-brand-600' : 'bg-brand-500/70'}`} animate={{ width: `${Math.max(0, (d.value / m) * 100)}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
          </div>
          <span className="text-right font-mono text-slate-900 dark:text-slate-100">{fmt(d.value)}</span>
        </div>
      ))}
    </div>
  );
}

/** Small responsive line chart. Series values share one y-axis. */
export function LineChart({ xs, series, xLabel, yLabel, yMax, marker }: { xs: number[]; series: { name: string; ys: number[]; color: string }[]; xLabel: string; yLabel: string; yMax?: number; marker?: number }) {
  const W = 520, H = 220, L = 44, R = 12, T = 12, B = 36;
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const yTop = yMax ?? Math.max(...series.flatMap((s) => s.ys), 1e-9) * 1.1;
  const X = (x: number) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
  const Y = (y: number) => T + (1 - y / yTop) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yTop);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-2xl" role="img" aria-label={`${yLabel} versus ${xLabel}`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} className="stroke-slate-200 dark:stroke-slate-700" />
          <text x={L - 6} y={Y(t) + 4} textAnchor="end" className="fill-slate-500 text-[10px]">{t >= 100 ? Math.round(t) : t.toFixed(t < 1 ? 2 : 1)}</text>
        </g>
      ))}
      {[x0, (x0 + x1) / 2, x1].map((t) => (
        <text key={t} x={X(t)} y={H - B + 14} textAnchor="middle" className="fill-slate-500 text-[10px]">{Math.round(t)}</text>
      ))}
      <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className="fill-slate-600 text-[11px] dark:fill-slate-400">{xLabel}</text>
      <text x={10} y={T + (H - T - B) / 2} transform={`rotate(-90 10 ${T + (H - T - B) / 2})`} textAnchor="middle" className="fill-slate-600 text-[11px] dark:fill-slate-400">{yLabel}</text>
      {marker !== undefined && <line x1={X(marker)} x2={X(marker)} y1={T} y2={H - B} strokeDasharray="4 4" className="stroke-brand-500" />}
      {series.map((s) => (
        <path key={s.name} d={s.ys.map((y, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)} ${Y(y).toFixed(1)}`).join('')} fill="none" stroke={s.color} strokeWidth={2.2} />
      ))}
      {series.length > 1 && (
        <g>
          {series.map((s, i) => (
            <g key={s.name} transform={`translate(${L + 8 + i * 140} ${T + 4})`}>
              <rect width="10" height="10" rx="2" fill={s.color} />
              <text x="14" y="9" className="fill-slate-700 text-[10px] dark:fill-slate-300">{s.name}</text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-white">{value}</div>
      {sub && <div className="text-[11px] text-slate-500 dark:text-slate-400">{sub}</div>}
    </div>
  );
}

export function Code({ code }: { code: string }) {
  return <pre className="max-h-80 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11.5px] leading-5 text-slate-100">{code}</pre>;
}

/** Deterministic PRNG so simulations are reproducible. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
