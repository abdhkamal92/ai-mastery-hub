import { AnimatePresence, motion, Reorder, useDragControls } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { ablate, DEFAULT_PRICES, K, KIND_INFO, newStage, PRESETS, simulate, toolsetOf, trace, type Kind, type Prices, type SimResult, type Stage, type Tier, type TraceStep } from '../lib/archsim';
import { Frame, NumField } from './ui';
import { useWidgetState } from './widgetState';

const GROUPS: KindInfoGroup[] = ['Context', 'Model', 'Tools', 'Control', 'Ends'];
type KindInfoGroup = (typeof KIND_INFO)[Kind]['group'];
const KINDS = Object.keys(KIND_INFO) as Kind[];

const usd = (v: number) => (v >= 1 ? `$${v.toFixed(2)}` : v >= 0.01 ? `$${v.toFixed(3)}` : `$${v.toFixed(4)}`);
const secs = (v: number) => (v >= 60 ? `${(v / 60).toFixed(1)} min` : `${v.toFixed(1)} s`);
const tok = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));

const TONE: Record<KindInfoGroup, string> = {
  Context: 'from-sky-500/15 to-cyan-500/5 border-sky-300/60 dark:border-sky-400/30',
  Model: 'from-brand-600/20 to-violet-500/10 border-brand-400/60 dark:border-brand-400/40',
  Tools: 'from-emerald-500/15 to-teal-500/5 border-emerald-300/60 dark:border-emerald-400/30',
  Control: 'from-amber-500/15 to-orange-500/5 border-amber-300/70 dark:border-amber-400/30',
  Ends: 'from-slate-500/10 to-slate-400/5 border-slate-300 dark:border-white/15',
};

interface Saved { name: string; stages: Stage[] }

function Metric({ label, a, b, better, fmt }: { label: string; a: number; b: number; better: 'low' | 'high'; fmt: (v: number) => string }) {
  const win = a === b ? 0 : (better === 'low' ? a < b : a > b) ? -1 : 1;
  return (
    <tr className="border-t border-slate-100 dark:border-white/5">
      <td className="py-1 pr-2 text-slate-600 dark:text-slate-400">{label}</td>
      <td className={`py-1 pr-2 text-right font-mono ${win === -1 ? 'font-bold text-emerald-600 dark:text-emerald-300' : ''}`}>{fmt(a)}</td>
      <td className={`py-1 text-right font-mono ${win === 1 ? 'font-bold text-emerald-600 dark:text-emerald-300' : ''}`}>{fmt(b)}</td>
    </tr>
  );
}

function StageCard({ s, inAgent, res, active, step, onChange, onRemove, onUp, onDown }: {
  s: Stage; inAgent: boolean; res?: SimResult['stages'][number]; active: boolean; step?: TraceStep;
  onChange: (s: Stage) => void; onRemove: () => void; onUp: () => void; onDown: () => void;
}) {
  const info = KIND_INFO[s.kind];
  const controls = useDragControls();
  return (
    <Reorder.Item value={s} dragListener={false} dragControls={controls} className={`list-none ${inAgent ? 'ml-6' : ''}`}>
      <motion.div
        layout
        animate={active ? { scale: [1, 1.025, 1] } : { scale: 1 }}
        transition={{ duration: 0.45 }}
        className={`relative rounded-xl border bg-gradient-to-r p-2 text-xs ${TONE[info.group]} ${active ? 'ring-2 ring-cyan-400 shadow-[0_0_24px_-4px_rgba(34,211,238,.8)]' : ''} ${step?.failed ? 'ring-2 ring-rose-500' : ''}`}
      >
        {inAgent && <span aria-hidden className="absolute -left-4 top-1/2 h-px w-4 bg-brand-400/60" />}
        <div className="flex items-center gap-2">
          <button aria-label={`Drag ${info.label}`} onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none px-1 text-slate-400">⋮⋮</button>
          <span className="text-base leading-none" aria-hidden>{info.icon}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-slate-900 dark:text-white">{s.label ?? info.label}</div>
            {s.label && <div className="truncate text-[10px] text-slate-500">{info.label}</div>}
          </div>
          <AnimatePresence>
            {active && step && step.attempts > 1 && !step.failed && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-amber-950">retry ×{step.attempts - 1}</motion.span>}
            {active && step?.failed && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">failed</motion.span>}
          </AnimatePresence>
          <button aria-label="Move up" onClick={onUp} className="px-1 text-slate-400 hover:text-brand-600">↑</button>
          <button aria-label="Move down" onClick={onDown} className="px-1 text-slate-400 hover:text-brand-600">↓</button>
          {s.kind !== 'input' && s.kind !== 'output' && <button aria-label={`Remove ${info.label}`} onClick={onRemove} className="px-1 text-rose-500">✕</button>}
        </div>
        {(s.kind === 'llm' || s.kind === 'agent' || s.kind === 'subagent' || s.kind === 'tool' || s.kind === 'mcp' || s.kind === 'human') && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-7 text-[11px]">
            {(s.kind === 'llm' || s.kind === 'agent' || s.kind === 'subagent') && (
              <select aria-label="Model size" className="rounded-md border border-slate-300 bg-white px-1 py-0.5 dark:border-white/15 dark:bg-[#0a1533]" value={s.tier ?? (s.kind === 'subagent' ? 'small' : 'large')} onChange={(e) => onChange({ ...s, tier: e.target.value as Tier })}>
                <option value="large">Large model</option>
                <option value="small">Small model</option>
              </select>
            )}
            {s.kind === 'agent' && (
              <label className="flex items-center gap-1">turns
                <input type="range" min={2} max={30} value={s.turns ?? 6} onChange={(e) => onChange({ ...s, turns: Number(e.target.value) })} className="w-24" aria-label="Agent turns" />
                <span className="w-5 font-mono">{s.turns ?? 6}</span>
              </label>
            )}
            {(s.kind === 'tool' || s.kind === 'mcp') && (
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!s.writes} onChange={(e) => onChange({ ...s, writes: e.target.checked })} /> can change data</label>
            )}
            {s.kind === 'human' && (
              <label className="flex items-center gap-1">wait
                <input type="number" min={1} className="w-14 rounded-md border border-slate-300 bg-white px-1 dark:border-white/15 dark:bg-[#0a1533]" value={s.waitMin ?? 30} onChange={(e) => onChange({ ...s, waitMin: Math.max(1, Number(e.target.value)) })} /> min
              </label>
            )}
          </div>
        )}
        {res && (
          <div className="mt-1 flex flex-wrap gap-x-3 pl-7 font-mono text-[10px] text-slate-600 dark:text-slate-400">
            <span title="Context when this block runs">ctx {tok(res.ctx)}</span>
            {res.cost > 0 && <span>+{usd(res.cost)}</span>}
            {res.latency > 0.05 && <span>+{secs(res.latency)}</span>}
            {res.humanWait > 0 && <span>+{Math.round(res.humanWait / 60)} min wait</span>}
          </div>
        )}
        <AnimatePresence>
          {active && (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-1 pl-7 text-[11px] text-slate-700 dark:text-slate-300">{res?.note}</motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </Reorder.Item>
  );
}

export default function ArchLab() {
  const [stages, setStages] = useWidgetState<Stage[]>('stages', () => PRESETS[0].stages());
  const [prices, setPrices] = useWidgetState<Prices>('prices', DEFAULT_PRICES);
  const [A, setA] = useWidgetState<Saved | null>('A', null);
  const [B, setB] = useWidgetState<Saved | null>('B', null);
  const [preset, setPreset] = useWidgetState('preset', PRESETS[0].name);
  const sim = useMemo(() => simulate(stages, prices), [stages, prices]);
  const impact = useMemo(() => ablate(stages, prices).sort((x, y) => Math.abs(y.dQuality) + Math.abs(y.dRisk) - (Math.abs(x.dQuality) + Math.abs(x.dRisk))), [stages, prices]);
  const byId = useMemo(() => new Map(sim.stages.map((r) => [r.id, r])), [sim]);
  const inAgent = useMemo(() => {
    const set = new Set<string>();
    stages.forEach((s, i) => { if (s.kind === 'agent') toolsetOf(stages, i).forEach((t) => set.add(t.id)); });
    return set;
  }, [stages]);

  // Run simulation: walk the pipeline in order, one block at a time.
  const [run, setRun] = useState<{ i: number; steps: TraceStep[] } | null>(null);
  const timer = useRef(0);
  useEffect(() => {
    if (!run) return;
    if (run.i >= stages.length) {
      timer.current = window.setTimeout(() => setRun(null), 1600);
    } else {
      const st = run.steps.find((x) => x.id === stages[run.i].id);
      const ms = st && (st.attempts > 1 || st.failed) ? 1100 : 650;
      timer.current = window.setTimeout(() => setRun(st?.failed ? { ...run, i: stages.length } : { ...run, i: run.i + 1 }), ms);
    }
    return () => {
      window.clearTimeout(timer.current);
    };
  }, [run, stages]);
  const start = () => setRun({ i: 0, steps: trace(sim, Math.floor(Math.random() * 1e9)) });
  const active = run && run.i < stages.length ? stages[run.i].id : null;
  const failed = run?.steps.find((x) => x.failed);
  const soFar = run ? sim.stages.filter((r) => !r.inAgent && stages.findIndex((s) => s.id === r.id) < Math.min(run.i + 1, stages.length)) : [];
  const runCost = soFar.reduce((a, r) => a + r.cost, 0);
  const runLat = soFar.reduce((a, r) => a + r.latency, 0);

  const add = (k: Kind) => {
    setRun(null);
    const s = newStage(k);
    const outAt = stages.findIndex((x) => x.kind === 'output');
    setStages(outAt >= 0 ? [...stages.slice(0, outAt), s, ...stages.slice(outAt)] : [...stages, s]);
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= stages.length) return;
    const next = [...stages];
    [next[i], next[j]] = [next[j], next[i]];
    setStages(next);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const k = e.dataTransfer.getData('text/plain') as Kind;
    if (KINDS.includes(k)) add(k);
  };
  const t = sim.totals;
  const fill = t.peakCtx / t.peakWindow;
  const simA = A ? simulate(A.stages, prices).totals : null;
  const simB = B ? simulate(B.stages, prices).totals : null;
  const label = (s: Stage) => s.label ?? KIND_INFO[s.kind].label;

  return (
    <Frame title="Architecture lab: build an agentic system and run it" kind="Drag-and-drop builder" note={`Illustrative model for comparing designs, not a benchmark. Defaults: ${K.system.toLocaleString()}-token system prompt, ${K.llmOut}-token answers, tool results of about ${K.tool.result.toLocaleString()} tokens, 2–5% call failures with up to ${K.maxRetries} retries. Prices and windows are placeholders: set your provider's current numbers under "Prices". Quality and risk are transparent heuristics.`}>
      {/* Presets */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {PRESETS.map((p) => (
          <button key={p.name} onClick={() => { setRun(null); setStages(p.stages()); setPreset(p.name); }} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${preset === p.name ? 'bg-gradient-to-r from-brand-600 to-sky-500 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300'}`}>{p.name}</button>
        ))}
      </div>
      {PRESETS.find((p) => p.name === preset) && <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">{PRESETS.find((p) => p.name === preset)!.desc}</p>}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          {/* Palette */}
          <div className="mb-2 space-y-1.5">
            {GROUPS.map((g) => (
              <div key={g} className="flex flex-wrap items-center gap-1">
                <span className="w-14 text-[10px] font-bold uppercase tracking-wider text-slate-500">{g}</span>
                {KINDS.filter((k) => KIND_INFO[k].group === g && k !== 'input' && k !== 'output').map((k) => (
                  <button key={k} title={KIND_INFO[k].desc} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', k)} onClick={() => add(k)}
                    className={`rounded-lg border bg-gradient-to-r px-2 py-1 text-[11px] font-medium text-slate-800 transition hover:-translate-y-0.5 dark:text-slate-100 ${TONE[g]}`}>
                    + {KIND_INFO[k].icon} {KIND_INFO[k].label}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <p className="mb-2 text-[11px] text-slate-500">Tap a block to add it, or drag it in. Blocks placed directly under an Agent loop become its tools. Drag ⋮⋮ or use ↑ ↓ to reorder.</p>
          {/* Canvas */}
          <div onDragOver={(e) => e.preventDefault()} onDrop={onDrop} className="relative rounded-2xl border-2 border-dashed border-brand-200 bg-[radial-gradient(circle_at_1px_1px,rgba(37,99,235,.12)_1px,transparent_0)] bg-[length:16px_16px] p-2 dark:border-white/10">
            <Reorder.Group axis="y" values={stages} onReorder={(v) => { setRun(null); setStages(v); }} className="space-y-1.5">
              {stages.map((s, i) => (
                <StageCard key={s.id} s={s} inAgent={inAgent.has(s.id)} res={byId.get(s.id)} active={active === s.id || (!!active && byId.get(s.id)?.inAgent === active)}
                  step={run?.steps.find((x) => x.id === s.id)}
                  onChange={(n) => setStages(stages.map((x) => (x.id === s.id ? n : x)))}
                  onRemove={() => { setRun(null); setStages(stages.filter((x) => x.id !== s.id)); }}
                  onUp={() => move(i, -1)} onDown={() => move(i, 1)} />
              ))}
            </Reorder.Group>
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-primary" onClick={start} disabled={!!run}>{run ? 'Running…' : '▶ Run simulation'}</button>
            <button className="btn-ghost !py-1.5 text-xs" onClick={() => setA({ name: preset + ' (A)', stages })}>Save as A</button>
            <button className="btn-ghost !py-1.5 text-xs" onClick={() => setB({ name: preset + ' (B)', stages })}>Save as B</button>
          </div>
          <AnimatePresence>
            {run && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-[#071027] p-3 font-mono text-xs text-sky-100" aria-live="polite">
                <div className="mb-1 flex items-center gap-2">
                  <motion.span className="h-2 w-2 rounded-full bg-cyan-400" animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
                  {run.i < stages.length ? `→ ${label(stages[run.i])}` : failed ? '✗ Run failed: a call kept failing after retries' : '✓ Run complete'}
                </div>
                <div className="flex gap-4"><span>cost {usd(runCost)}</span><span>time {secs(runLat)}</span><span>ctx {tok(run.i < stages.length ? byId.get(stages[run.i].id)?.ctx ?? 0 : t.peakCtx)}</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-gradient-to-r from-cyan-400 to-brand-500" animate={{ width: `${(Math.min(run.i, stages.length) / stages.length) * 100}%` }} /></div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Cost / run', usd(t.cost), `${usd(t.cost * 1000)} per 1,000`],
              ['Machine time', secs(t.latency), t.humanWait ? `+ ${Math.round(t.humanWait / 60)} min human` : 'no human wait'],
              ['Tokens / run', tok(t.tokens), `${t.retries.toFixed(2)} expected retries`],
              ['Peak context', `${Math.round(fill * 100)}%`, `${tok(t.peakCtx)} of ${tok(t.peakWindow)}`],
              ['Reliability', `${(t.reliability * 100).toFixed(1)}%`, 'run completes'],
              ['Quality', `${t.quality}/100`, 'heuristic'],
              ['Risk', `${t.risk}/100`, 'lower is safer'],
              ['Blocks', String(stages.length), `${sim.stages.filter((r) => r.calls > 0 && (r.kind === 'llm' || r.kind === 'agent')).length} model step(s)`],
            ].map(([l, v, sub]) => (
              <div key={l} className="rounded-xl border border-slate-200 bg-white/70 p-2 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="text-[10px] uppercase tracking-wide text-slate-500">{l}</div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">{v}</div>
                <div className="truncate text-[10px] text-slate-500">{sub}</div>
              </div>
            ))}
          </div>
          <div className="space-y-1" aria-live="polite">
            {sim.warnings.length ? sim.warnings.map((w) => <div key={w} className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">⚠ {w}</div>) : <div className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">✓ No structural warnings</div>}
          </div>
          <details open className="rounded-xl border border-slate-200 p-2 dark:border-white/10">
            <summary className="cursor-pointer text-xs font-semibold">What each block is worth (remove it and…)</summary>
            <table className="mt-1 w-full text-[11px]">
              <thead><tr className="text-left text-slate-500"><th className="font-medium">Block</th><th className="text-right font-medium">Cost</th><th className="text-right font-medium">Quality</th><th className="text-right font-medium">Risk</th></tr></thead>
              <tbody>
                {impact.map((m) => {
                  const s = stages.find((x) => x.id === m.id);
                  const c = (v: number, goodIfUp: boolean) => (Math.abs(v) < 1e-9 || Math.round(v) === 0 && Math.abs(v) < 0.5 ? 'text-slate-400' : (v > 0) === goodIfUp ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300');
                  const pc = t.cost ? (m.dCost / t.cost) * 100 : 0;
                  return (
                    <tr key={m.id} className="border-t border-slate-100 dark:border-white/5">
                      <td className="truncate py-0.5 pr-1">{KIND_INFO[m.kind].icon} {s ? label(s) : m.kind}</td>
                      <td className={`text-right font-mono ${c(pc, false)}`}>{pc > 0 ? '+' : ''}{pc.toFixed(0)}%</td>
                      <td className={`text-right font-mono ${c(m.dQuality, true)}`}>{m.dQuality > 0 ? '+' : ''}{m.dQuality}</td>
                      <td className={`text-right font-mono ${c(m.dRisk, false)}`}>{m.dRisk > 0 ? '+' : ''}{m.dRisk}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </details>
          {(A || B) && (
            <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-2 dark:border-brand-400/20 dark:bg-brand-500/5">
              <div className="mb-1 text-xs font-semibold">Architecture A vs B</div>
              {simA && simB ? (
                <table className="w-full text-[11px]">
                  <thead><tr className="text-left text-slate-500"><th /><th className="text-right"><button className="underline" onClick={() => setStages(A!.stages)}>{A!.name}</button></th><th className="text-right"><button className="underline" onClick={() => setStages(B!.stages)}>{B!.name}</button></th></tr></thead>
                  <tbody>
                    <Metric label="Cost / run" a={simA.cost} b={simB.cost} better="low" fmt={usd} />
                    <Metric label="Machine time" a={simA.latency} b={simB.latency} better="low" fmt={secs} />
                    <Metric label="Human wait" a={simA.humanWait / 60} b={simB.humanWait / 60} better="low" fmt={(v) => `${Math.round(v)} min`} />
                    <Metric label="Peak context" a={simA.peakCtx} b={simB.peakCtx} better="low" fmt={tok} />
                    <Metric label="Reliability" a={simA.reliability} b={simB.reliability} better="high" fmt={(v) => `${(v * 100).toFixed(1)}%`} />
                    <Metric label="Quality" a={simA.quality} b={simB.quality} better="high" fmt={String} />
                    <Metric label="Risk" a={simA.risk} b={simB.risk} better="low" fmt={String} />
                  </tbody>
                </table>
              ) : (
                <p className="text-[11px] text-slate-600 dark:text-slate-400">Saved {A ? 'A' : 'B'}. Change the design (or pick another preset) and save it as {A ? 'B' : 'A'} to compare.</p>
              )}
              <button className="mt-1 text-[11px] text-slate-500 hover:underline" onClick={() => { setA(null); setB(null); }}>Clear A and B</button>
            </div>
          )}
          <details className="rounded-xl border border-slate-200 p-2 dark:border-white/10">
            <summary className="cursor-pointer text-xs font-semibold">Prices and context windows (placeholders)</summary>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['large', 'small'] as Tier[]).map((tier) => (
                <div key={tier} className="contents">
                  <NumField label={`${tier} in $/M`} value={prices[tier].inPerM} onChange={(v) => setPrices({ ...prices, [tier]: { ...prices[tier], inPerM: v } })} />
                  <NumField label={`${tier} out $/M`} value={prices[tier].outPerM} onChange={(v) => setPrices({ ...prices, [tier]: { ...prices[tier], outPerM: v } })} />
                  <NumField label={`${tier} window`} value={prices[tier].window} onChange={(v) => setPrices({ ...prices, [tier]: { ...prices[tier], window: Math.max(1000, v) } })} />
                </div>
              ))}
            </div>
            <button className="mt-1 text-[11px] text-slate-500 hover:underline" onClick={() => setPrices(DEFAULT_PRICES)}>Reset prices</button>
          </details>
        </div>
      </div>
    </Frame>
  );
}
