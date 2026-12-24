import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAPTERS, chapterById } from '../content';
import { PREREQS } from '../content/prereqs';
import { moduleNo, STAGES, stageOf, type StageId } from '../content/academy';
import { isReady, layered } from '../lib/graph';
import { useMastery } from '../lib/useLearning';
import { useStatus } from '../lib/progress';

const W = 360;
const ROW = 86;
const R = 21;
const STAGE_COLOR: Record<number, string> = { 1: '#38bdf8', 2: '#2563eb', 3: '#8b5cf6', 4: '#06b6d4' };

function color(score: number, touched: boolean): string {
  if (!touched) return '#cbd5e1';
  if (score >= 0.85) return '#10b981';
  if (score >= 0.6) return '#0ea5e9';
  if (score >= 0.3) return '#2563eb';
  return '#f59e0b';
}

export default function KnowledgeMap() {
  const { byId } = useMastery();
  const [status] = useStatus();
  const ids = CHAPTERS.map((c) => c.id);
  const { layers } = useMemo(() => layered(PREREQS, ids), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { xy, H } = useMemo(() => {
    const out: Record<string, { x: number; y: number }> = {};
    const pad = 36;
    let y = 40;
    layers.forEach((layer) => {
      // a crowded layer zigzags over two half rows so its nodes never overlap
      const zig = layer.length > 7 ? 52 : 0;
      layer.forEach((id, i) => {
        out[id] = { x: layer.length === 1 ? W / 2 : pad + (i * (W - 2 * pad)) / (layer.length - 1), y: y + (i % 2 ? zig : 0) };
      });
      y += ROW + zig;
    });
    return { xy: out, H: y - ROW + 50 };
  }, [layers]);
  const mastered = (id: string) => (byId[id]?.score ?? 0) >= 0.5 || status[id] === 'done';
  const [sel, setSel] = useState<string>(() => ids.find((id) => !mastered(id) && isReady(id, PREREQS, mastered)) ?? 'a1');
  const [only, setOnly] = useState<StageId | 'all'>('all');
  const inView = (id: string) => only === 'all' || stageOf(id)?.id === only;
  const ch = chapterById(sel)!;
  const chStage = stageOf(sel);
  const m = byId[sel];
  const ready = isReady(sel, PREREQS, mastered);
  const pct = (x?: number) => (x === undefined ? '–' : `${Math.round(x * 100)}%`);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Knowledge map</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Each node is a module. Lines show what builds on what; the outer ring shows its stage. The arc is your measured mastery (quiz accuracy, reading, lab, flashcards). Tap a node.</p>
      </div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Show stage">
        {([['all', 'All stages', '#64748b'], ...STAGES.map((st) => [st.id, `Stage ${st.n}: ${st.name}`, STAGE_COLOR[st.n]])] as [StageId | 'all', string, string][]).map(([id, label, c]) => (
          <button key={id} role="radio" aria-checked={only === id} onClick={() => setOnly(id)} className={`chip !py-1.5 ${only === id ? '!bg-brand-600 !text-white' : ''}`}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: c }} />{label}</button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden !p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Knowledge map of the ${CHAPTERS.length} modules`}>
            <defs>
              <linearGradient id="km-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#2563eb" /></linearGradient>
            </defs>
            {ids.flatMap((id) =>
              (PREREQS[id] ?? []).map((p) => {
                const a = xy[p], b = xy[id];
                const hot = sel === id || sel === p;
                const dim = !inView(id) && !inView(p);
                const live = mastered(p) && !mastered(id);
                return (
                  <path
                    key={`${p}-${id}`}
                    d={`M${a.x} ${a.y + R} C${a.x} ${(a.y + b.y) / 2}, ${b.x} ${(a.y + b.y) / 2}, ${b.x} ${b.y - R}`}
                    fill="none"
                    stroke={hot ? 'url(#km-edge)' : live ? '#7dd3fc' : '#94a3b8'}
                    strokeOpacity={dim ? 0.08 : hot ? 1 : live ? 0.9 : 0.35}
                    strokeWidth={hot ? 2.4 : 1.3}
                    strokeDasharray={live ? '5 5' : undefined}
                    className={live ? 'km-flow' : undefined}
                  />
                );
              }),
            )}
            {ids.map((id) => {
              const { x, y } = xy[id];
              const mm = byId[id];
              const c = color(mm?.score ?? 0, !!mm?.touched);
              const rdy = !mastered(id) && isReady(id, PREREQS, mastered);
              return (
                <g key={id} transform={`translate(${x} ${y})`} onClick={() => setSel(id)} opacity={inView(id) ? 1 : 0.22} className="cursor-pointer" role="button" aria-label={`Module ${moduleNo(id)} ${chapterById(id)?.title}, mastery ${Math.round((mm?.score ?? 0) * 100)}%`}>
                  {rdy && <circle r={R + 6} fill="none" stroke="#38bdf8" strokeWidth={2}><animate attributeName="r" values={`${R + 3};${R + 9};${R + 3}`} dur="2.2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.9;0.2;0.9" dur="2.2s" repeatCount="indefinite" /></circle>}
                  <circle r={R} fill="#fff" stroke={sel === id ? '#1d4ed8' : STAGE_COLOR[stageOf(id)?.n ?? 1]} strokeWidth={sel === id ? 3.2 : 2} className="dark:fill-[#0a1533]" />
                  <circle r={R - 4} fill="none" stroke={c} strokeOpacity={0.25} strokeWidth={4} />
                  <circle r={R - 4} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * (R - 4) * (mm?.score ?? 0)} 999`} transform="rotate(-90)" />
                  <text textAnchor="middle" dy="4" fontSize="11" fontWeight={800} className="fill-slate-800 dark:fill-white">M{moduleNo(id)}</text>
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap gap-3 px-2 pb-1 text-[11px] text-slate-600 dark:text-slate-400">
            {[['#cbd5e1', 'not started'], ['#f59e0b', 'shaky'], ['#2563eb', 'building'], ['#0ea5e9', 'solid'], ['#10b981', 'mastered']].map(([c, l]) => <span key={l} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>)}
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full ring-2 ring-sky-400" />ready to learn</span>
          </div>
        </div>
        <motion.div key={sel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card self-start">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Module {moduleNo(ch.id)} · Stage {chStage?.n}: {chStage?.name}</div>
          <h2 className="mt-0.5 text-lg font-bold">{ch.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{ch.summary}</p>
          <div className="mt-3 text-3xl font-extrabold">{Math.round((m?.score ?? 0) * 100)}%<span className="ml-1 text-sm font-medium text-slate-500">mastery</span></div>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-slate-50 p-2 dark:bg-white/5"><dt className="text-xs text-slate-500">Quiz accuracy</dt><dd className="font-semibold">{pct(m?.quiz)}</dd></div>
            <div className="rounded-lg bg-slate-50 p-2 dark:bg-white/5"><dt className="text-xs text-slate-500">Read</dt><dd className="font-semibold">{pct(m?.reading)}</dd></div>
            <div className="rounded-lg bg-slate-50 p-2 dark:bg-white/5"><dt className="text-xs text-slate-500">Lab</dt><dd className="font-semibold">{m?.lab ? 'done' : 'not yet'}</dd></div>
            <div className="rounded-lg bg-slate-50 p-2 dark:bg-white/5"><dt className="text-xs text-slate-500">Flashcards known</dt><dd className="font-semibold">{pct(m?.cards)}</dd></div>
          </dl>
          <div className="mt-3 text-sm">
            <div className="label">Builds on</div>
            {(PREREQS[sel] ?? []).length ? (
              <div className="flex flex-wrap gap-1.5">{PREREQS[sel].map((p) => <button key={p} onClick={() => setSel(p)} className={`chip ${mastered(p) ? '!bg-emerald-100 !text-emerald-800 dark:!bg-emerald-500/15 dark:!text-emerald-200' : ''}`}>{mastered(p) ? '✓ ' : ''}M{moduleNo(p)}</button>)}</div>
            ) : <p className="text-slate-500">Nothing: a starting point.</p>}
            {!ready && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Get the modules above to 50% first for the smoothest path.</p>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/learn/${ch.id}`} className="btn-primary">Open module</Link>
            {m?.touched && <Link to="/review" className="btn-ghost">Review weak spots</Link>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
