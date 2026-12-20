import { AnimatePresence, motion } from 'framer-motion';
import { useWidgetState } from './widgetState';
import { useEffect, useState } from 'react';
import { Frame, LineChart, Slider } from './ui';

/** Illustrative U-shaped recall curve, shaped after Liu et al. 2023, "Lost in the Middle". */
function recallAt(pos: number, n: number, strength: number) {
  const x = n > 1 ? pos / (n - 1) : 0;
  const u = 4 * (x - 0.5) * (x - 0.5); // 1 at edges, 0 in middle
  return 0.95 - strength * (1 - u);
}

export function LostInMiddle() {
  const [n, setN] = useWidgetState('n', 20);
  const [pos, setPos] = useWidgetState('pos', 10);
  const [strength, setStrength] = useWidgetState('strength', 0.3);
  const [playing, setPlaying] = useState(false);
  const [scan, setScan] = useState(-1);
  useEffect(() => {
    if (!playing) return;
    if (scan >= n) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setScan((s) => s + 1), 120);
    return () => clearTimeout(t);
  }, [playing, scan, n]);
  const p = Math.max(0, Math.min(1, recallAt(Math.min(pos, n - 1), n, strength)));
  const xs = Array.from({ length: n }, (_, i) => i + 1);
  return (
    <Frame title="Lost in the middle" kind="Animated scenario" note="Shape follows Liu et al., 2023 (arXiv:2307.03172). Newer long-context models reduce but do not always remove the effect, so test your own model with a needle test.">
      <p className="mb-3 text-sm text-slate-700 dark:text-slate-300">You paste {n} design documents into one prompt. Only document #{Math.min(pos, n - 1) + 1} contains the answer: <em>“the CDR loop bandwidth was set to 8 MHz”</em>. Press play and watch the model read.</p>
      <div className="mb-3 grid grid-cols-10 gap-1 sm:grid-cols-20" style={{ gridTemplateColumns: `repeat(${Math.min(n, 20)}, minmax(0, 1fr))` }}>
        {Array.from({ length: n }, (_, i) => {
          const isNeedle = i === Math.min(pos, n - 1);
          const att = recallAt(i, n, strength);
          return (
            <motion.div
              key={i}
              title={`Doc ${i + 1}`}
              animate={{ opacity: scan === -1 ? 1 : i <= scan ? 0.35 + 0.65 * att : 0.25, scale: scan === i ? 1.15 : 1 }}
              className={`flex h-10 items-center justify-center rounded-md text-[10px] font-semibold ${isNeedle ? 'bg-amber-400 text-amber-950' : 'bg-brand-500/70 text-white'}`}
            >
              {isNeedle ? '★' : i + 1}
            </motion.div>
          );
        })}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Documents in context" value={n} min={5} max={40} onChange={(v) => { setN(v); setPos(Math.min(pos, v - 1)); }} />
          <Slider label="Position of the answer" value={Math.min(pos, n - 1)} min={0} max={n - 1} onChange={setPos} fmt={(v) => `#${v + 1}`} />
          <Slider label="Middle-loss strength (model dependent)" value={strength} min={0} max={0.5} step={0.05} onChange={setStrength} fmt={(v) => v.toFixed(2)} />
          <div className="flex items-center gap-3">
            <button className="btn-primary" onClick={() => { setScan(0); setPlaying(true); }}>Play the read</button>
            <AnimatePresence>
              {scan >= n && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`text-sm font-semibold ${p > 0.8 ? 'text-emerald-600' : p > 0.6 ? 'text-amber-600' : 'text-rose-600'}`}>
                  Finds it about {Math.round(p * 100)}% of the time
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
        <LineChart xs={xs} xLabel="position of the answer in the context" yLabel="recall" yMax={1} marker={Math.min(pos, n - 1) + 1} series={[{ name: 'recall', color: '#4f46e5', ys: xs.map((x) => Math.max(0, recallAt(x - 1, n, strength))) }]} />
      </div>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">Design rules: put the instructions and the question at the end, after long documents; retrieve fewer, better chunks instead of pasting everything; order chunks by relevance with the best near the edges.</p>
    </Frame>
  );
}

type Actor = 'user' | 'agent' | 'tools' | 'guard';
const ACTORS: Record<Actor, { label: string; icon: string; x: number; color: string }> = {
  user: { label: 'You', icon: 'You', x: 9, color: 'bg-emerald-500' },
  agent: { label: 'Agent (LLM)', icon: 'AI', x: 36, color: 'bg-brand-600' },
  tools: { label: 'Tools', icon: '⚙', x: 64, color: 'bg-sky-500' },
  guard: { label: 'Guardrail / human', icon: '✋', x: 90, color: 'bg-amber-500' },
};
const SCRIPT: { from: Actor; to: Actor; msg: string; note: string }[] = [
  { from: 'user', to: 'agent', msg: 'Compare jitter results for lots L41 and L42 and email the summary to the team.', note: 'Goal arrives. The agent has tools: query_db, plot, send_email.' },
  { from: 'agent', to: 'agent', msg: 'Plan: 1) query both lots 2) compute RJ/DJ 3) plot 4) draft email 5) ask before sending', note: 'Planning step. Good agents write the plan down so it can be checked.' },
  { from: 'agent', to: 'tools', msg: 'query_db(lot="L41")', note: 'Tool call #1.' },
  { from: 'tools', to: 'agent', msg: '412 rows', note: 'Result enters the context window, and costs tokens.' },
  { from: 'agent', to: 'tools', msg: 'query_db(lot="L-42")', note: 'Tool call #2 with a typo.' },
  { from: 'tools', to: 'agent', msg: 'ERROR: lot "L-42" not found', note: 'Errors must be returned to the model, not swallowed.' },
  { from: 'agent', to: 'tools', msg: 'query_db(lot="L42")', note: 'Self-correction from the error message.' },
  { from: 'tools', to: 'agent', msg: '398 rows', note: 'Recovered.' },
  { from: 'agent', to: 'tools', msg: 'plot(rj_dj, lots=[L41, L42])', note: 'Tool call #4.' },
  { from: 'agent', to: 'guard', msg: 'send_email(to="serdes-team", body=…)', note: 'Irreversible, outward-facing action. Policy says: require approval.' },
  { from: 'guard', to: 'user', msg: 'Approve sending this email to 21 people?', note: 'Human in the loop at the point of no return, not at every step.' },
  { from: 'user', to: 'agent', msg: 'Approved.', note: 'Done in 7 tool calls. Stop condition: goal met. Budget cap: 15 calls.' },
];

export function AgentStory() {
  const [step, setStep] = useWidgetState('step', 0);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return;
    if (step >= SCRIPT.length - 1) { setAuto(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1600);
    return () => clearTimeout(t);
  }, [auto, step]);
  const s = SCRIPT[step];
  const fromX = ACTORS[s.from].x, toX = ACTORS[s.to].x;
  return (
    <Frame title="An agent at work: loop, error, recovery, approval" kind="Animated scenario">
      <div className="relative h-44 rounded-xl bg-slate-50 dark:bg-slate-800/50">
        {(Object.keys(ACTORS) as Actor[]).map((a) => (
          <div key={a} className="absolute top-3 -translate-x-1/2 text-center" style={{ left: `${ACTORS[a].x}%` }}>
            <motion.div animate={{ scale: s.from === a || s.to === a ? 1.12 : 1 }} className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full text-xs font-bold text-white shadow ${ACTORS[a].color}`}>
              {ACTORS[a].icon}
            </motion.div>
            <div className="mt-1 w-20 text-[10px] font-medium text-slate-600 dark:text-slate-300">{ACTORS[a].label}</div>
          </div>
        ))}
        <motion.div
          key={step}
          initial={{ left: `${fromX}%`, opacity: 0 }}
          animate={{ left: `${toX}%`, opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
          className="absolute top-24 max-w-[46%] -translate-x-1/2 rounded-lg bg-white px-2 py-1 font-mono text-[10.5px] text-slate-800 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700"
        >
          {s.msg}
        </motion.div>
      </div>
      <p className="mt-3 min-h-10 text-sm text-slate-700 dark:text-slate-300"><strong>Step {step + 1}/{SCRIPT.length}.</strong> {s.note}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        <button className="btn-primary" disabled={step === SCRIPT.length - 1} onClick={() => setStep(step + 1)}>Next</button>
        <button className="btn-ghost" onClick={() => { setStep(0); setAuto(true); }}>Play all</button>
      </div>
    </Frame>
  );
}
