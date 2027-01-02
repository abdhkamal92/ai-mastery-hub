import { AnimatePresence, motion } from 'framer-motion';
import { useWidgetState } from './widgetState';
import { useEffect, useMemo, useState } from 'react';
import { Code, Frame, LineChart, NumField, Slider, Stat, Stepper } from './ui';
import { APPROACH_LABEL, recommendApproach, type Approach, type TaskTraits } from '../lib/approach';
import { budget, cacheCost, type Part } from '../lib/context';
import { curvature, gdSteps, loraParams, weightMemoryGB } from '../lib/train';
import { FEATURES, simulateHarness, type Feature } from '../lib/harness';
import { PATH_INFO, recommendPath, type SystemTraits } from '../lib/integration';
import { BINS, ITEMS, score, type Bin } from '../lib/extensions';

const fmtK = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${Math.round(n)}`);
const usd = (v: number) => (v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(3)}`);

function Toggle({ on, label, desc, onClick }: { on: boolean; label: string; desc?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`w-full rounded-xl border p-2.5 text-left text-sm transition ${on ? 'border-brand-500 bg-brand-50 shadow-[0_0_0_3px_rgba(59,130,246,.15)] dark:bg-brand-600/20' : 'border-slate-200 hover:border-brand-300 dark:border-slate-700'}`}>
      <span className="flex items-center gap-2 font-medium">
        <span className={`grid h-4 w-4 place-items-center rounded ${on ? 'bg-brand-600 text-white' : 'border border-slate-300 dark:border-slate-600'}`}>{on && <svg viewBox="0 0 12 12" className="h-3 w-3"><path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>}</span>
        {label}
      </span>
      {desc && <span className="mt-1 block pl-6 text-xs text-slate-500 dark:text-slate-400">{desc}</span>}
    </button>
  );
}

/* ---------------- S1: AI vs automation ---------------- */
const TRAIT_Q: { k: keyof TaskTraits; label: string; desc: string }[] = [
  { k: 'rulesKnown', label: 'Someone can write the rules down', desc: 'e.g. group DRC violations by rule name' },
  { k: 'exactness', label: 'It must be exact and auditable', desc: 'an auditor will ask "why?"' },
  { k: 'unstructured', label: 'Inputs are unstructured', desc: 'free text, reports, e-mail, images' },
  { k: 'labelledHistory', label: 'You have labelled history', desc: 'past cases with known answers to learn from' },
  { k: 'multiStep', label: 'It needs several actions with feedback', desc: 'open, edit, re-run, check, retry' },
  { k: 'firstDraftOk', label: 'An expert-corrected first draft is valuable', desc: 'a 70% draft saves real time' },
];
const PRESETS: { name: string; t: TaskTraits }[] = [
  { name: 'Auto-waive known false DRC errors', t: { rulesKnown: true, exactness: true, unstructured: false, labelledHistory: false, multiStep: false, firstDraftOk: false } },
  { name: 'Predict hours to fix a violation group', t: { rulesKnown: false, exactness: false, unstructured: false, labelledHistory: true, multiStep: false, firstDraftOk: false } },
  { name: 'Turn a messy LVS report into a triage note', t: { rulesKnown: false, exactness: false, unstructured: true, labelledHistory: false, multiStep: false, firstDraftOk: true } },
  { name: 'Fix antenna violations end to end', t: { rulesKnown: false, exactness: true, unstructured: true, labelledHistory: false, multiStep: true, firstDraftOk: true } },
];
export function ApproachMatrix() {
  const [t, setT] = useWidgetState<TaskTraits>('t', PRESETS[2].t);
  const r = recommendApproach(t);
  const max = Math.max(...Object.values(r.scores), 1);
  return (
    <Frame title="Automation, ML, generative AI or agent?" kind="Decision matrix" note="Logic follows the crash course's rule: if you can write the rule, write the rule. AI earns its place on unstructured input, fuzzy rules, or where an expert-corrected draft is valuable.">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => <button key={p.name} className="chip hover:!bg-brand-100" onClick={() => setT(p.t)}>{p.name}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-2">{TRAIT_Q.map((q) => <Toggle key={q.k} on={t[q.k]} label={q.label} desc={q.desc} onClick={() => setT({ ...t, [q.k]: !t[q.k] })} />)}</div>
        <div>
          <div className="space-y-2">
            {(Object.keys(APPROACH_LABEL) as Approach[]).map((a) => (
              <div key={a}>
                <div className="flex justify-between text-xs"><span className={a === r.primary ? 'font-bold text-brand-700 dark:text-brand-100' : ''}>{APPROACH_LABEL[a]}</span><span className="font-mono">{r.scores[a]}</span></div>
                <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800"><motion.div className={`h-3 rounded-full ${a === r.primary ? 'bg-gradient-to-r from-brand-600 to-sky-400' : 'bg-slate-300 dark:bg-slate-600'}`} animate={{ width: `${Math.max(4, (Math.max(0, r.scores[a]) / max) * 100)}%` }} transition={{ type: 'spring', stiffness: 140, damping: 18 }} /></div>
              </div>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={r.primary + r.hybrid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-xl bg-gradient-to-br from-brand-600 to-sky-500 p-4 text-white shadow-lg">
              <div className="text-xs uppercase tracking-wider opacity-80">Recommendation</div>
              <div className="text-lg font-bold">{APPROACH_LABEL[r.primary]}</div>
              <p className="mt-1 text-sm opacity-95">{r.hybrid}</p>
            </motion.div>
          </AnimatePresence>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600 dark:text-slate-400">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S2: interfaces ---------------- */
const IFACES = [
  { title: 'GUI chat app', body: 'A complete application wraps the model: file upload, memory, often tools and connectors. You control little beyond your wording and attachments. Best for exploration and one-off analysis.', layers: ['You', 'Chat app (memory, files, tools)', 'Model API', 'Model'], code: '(browser) Paste or upload the LVS report, then ask:\n"List the 3 most likely root causes of these LVS mismatches."' },
  { title: 'AI CLI', body: 'A full agent harness in the terminal: it can read files and run commands, under permissions you set. Pipe input in, script it, run it headless in a flow.', layers: ['You / script', 'Agent harness (loop, tools, permissions)', 'Model API', 'Model'], code: 'cat lvs_rx_ctle.rep | claude -p "List the 3 most likely root causes of these LVS mismatches."\ncodex exec "Read reports/lvs_rx_ctle.rep and list the 3 most likely LVS root causes."' },
  { title: 'IDE agent', body: 'The same kind of harness inside the editor, with diffs to approve. Best for editing scripts, runsets and flows where you want to review every change.', layers: ['You in the editor', 'IDE extension = harness', 'Model API', 'Model'], code: '(VS Code / JetBrains) Open the repo, select the parser file, ask the agent\nto add a test for merged-net reports. Approve or reject each diff.' },
  { title: 'Raw API', body: 'The model alone: JSON in, tokens out. Nothing is added for you: no files, no memory, no tools unless you define them. You see exactly what the model saw.', layers: ['Your code', 'HTTPS + API key', 'Model'], code: 'curl https://api.anthropic.com/v1/messages \\\n  -H "x-api-key: $ANTHROPIC_API_KEY" -H "content-type: application/json" \\\n  -H "anthropic-version: <version>" \\\n  -d \'{"model":"<model-id>","max_tokens":1000,\n       "messages":[{"role":"user","content":"List the 3 most likely root causes: <report>"}]}\'' },
  { title: 'SDK', body: 'The same API as a library: retries, types and streaming handled for you. This is how you build your own application or harness.', layers: ['Your app', 'SDK library', 'Model API', 'Model'], code: 'import anthropic\nclient = anthropic.Anthropic()          # reads ANTHROPIC_API_KEY\nreport = open("lvs_rx_ctle.rep").read()\nmsg = client.messages.create(model="<model-id>", max_tokens=1000,\n    messages=[{"role": "user", "content": "List the 3 most likely LVS root causes:\\n" + report}])\nprint(msg.content[0].text)' },
];
export function InterfacesWalkthrough() {
  return (
    <Frame title="One task, five interfaces" kind="Walkthrough" note="Same model, same weights in all five. What changes is the software around it. Model IDs and API version headers change: copy current ones from the provider docs.">
      <Stepper steps={IFACES.map((s) => ({ title: s.title, body: s.body }))} render={(i) => (
        <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
          <div className="space-y-1.5">
            {IFACES[i].layers.map((l, k) => (
              <motion.div key={l} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.08 }}
                className={`rounded-lg px-3 py-2 text-center text-xs font-semibold ${k === IFACES[i].layers.length - 1 ? 'bg-gradient-to-r from-brand-700 to-sky-500 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{l}</motion.div>
            ))}
            <p className="pt-1 text-center text-[11px] text-slate-500">{IFACES[i].layers.length - 1} layer{IFACES[i].layers.length > 2 ? 's' : ''} between you and the weights</p>
          </div>
          <Code code={IFACES[i].code} />
        </div>
      )} />
    </Frame>
  );
}

/* ---------------- S3: context budget ---------------- */
const PART_COLORS: Record<string, string> = { sys: '#1e40af', rules: '#2563eb', skills: '#0ea5e9', docs: '#14b8a6', tools: '#f59e0b', history: '#a855f7' };
export function ContextBudget() {
  const [win, setWin] = useWidgetState('win', 200000);
  const [reserve, setReserve] = useWidgetState('reserve', 8000);
  const [parts, setParts] = useWidgetState<Part[]>('parts', [
    { key: 'sys', label: 'System instructions', tokens: 2500, stable: true },
    { key: 'rules', label: 'Project rules file', tokens: 4000, stable: true },
    { key: 'skills', label: 'Skill descriptions (+1 loaded)', tokens: 3500, stable: true },
    { key: 'docs', label: 'Retrieved documents', tokens: 30000, stable: false },
    { key: 'tools', label: 'Tool results', tokens: 25000, stable: false },
    { key: 'history', label: 'Conversation history', tokens: 60000, stable: false },
  ]);
  const [calls, setCalls] = useWidgetState('calls', 40);
  const [price, setPrice] = useWidgetState('price', 3);
  const b = budget(parts, win, reserve);
  const c = cacheCost(b.stablePrefix, b.variable, calls, price);
  const set = (k: string, v: number) => setParts(parts.map((p) => (p.key === k ? { ...p, tokens: v } : p)));
  const cap = win - reserve;
  return (
    <Frame title="Context budget: what fits in one call" kind="Parameter simulation" note="Cache multipliers default to Anthropic's 5-minute cache (write 1.25×, read 0.1× base input; some newer models read cheaper). Prices are placeholders: check the provider pricing page. Caching needs an identical prefix, so stable parts must come first.">
      <div className="relative mb-1 h-10 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800" role="img" aria-label={`${b.used} of ${cap} tokens used`}>
        <div className="flex h-full">
          {parts.map((p) => (
            <motion.div key={p.key} title={`${p.label}: ${p.tokens}`} className="h-full" style={{ background: PART_COLORS[p.key] }} animate={{ width: `${(Math.min(p.tokens, cap) / Math.max(cap, b.used)) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
          ))}
        </div>
        <div className="absolute inset-y-0 border-l-2 border-dashed border-rose-500" style={{ left: `${(cap / Math.max(cap, b.used)) * 100}%` }} />
        <motion.div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent" animate={{ x: ['-100%', '100%'] }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} />
      </div>
      <div className="mb-4 flex flex-wrap justify-between gap-2 text-xs">
        <span>{fmtK(b.used)} / {fmtK(cap)} tokens usable ({fmtK(reserve)} kept for the answer)</span>
        <AnimatePresence>{b.overflow > 0 && <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">Over by {fmtK(b.overflow)}: harness compacts {fmtK(b.compactBy)} of history{b.overflow > b.compactBy ? ' and still does not fit' : ''}</motion.span>}</AnimatePresence>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2.5">
          <Slider label="Context window" value={win} min={32000} max={1000000} step={8000} onChange={setWin} fmt={fmtK} />
          {parts.map((p) => (
            <div key={p.key} className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded" style={{ background: PART_COLORS[p.key] }} />
              <div className="flex-1"><Slider label={`${p.label}${p.stable ? ' · stable' : ''}`} value={p.tokens} min={0} max={p.key === 'history' ? 400000 : 120000} step={500} onChange={(v) => set(p.key, v)} fmt={fmtK} /></div>
            </div>
          ))}
          <Slider label="Reserved for output" value={reserve} min={1000} max={64000} step={1000} onChange={setReserve} fmt={fmtK} />
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Stable prefix" value={fmtK(b.stablePrefix)} sub="cacheable across calls" />
            <Stat label="Variable part" value={fmtK(b.variable)} sub="re-sent each call" />
            <Stat label={`${calls} calls, no cache`} value={usd(c.withoutCache)} sub="input tokens only" />
            <Stat label="With prompt caching" value={usd(c.withCache)} sub={`${c.savingPct}% saved`} />
          </div>
          <Slider label="Calls in one session (agent steps)" value={calls} min={1} max={200} onChange={setCalls} />
          <NumField label="Input price per million tokens (placeholder)" value={price} onChange={setPrice} suffix="$" />
          <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">An agent makes many calls per task, and each one re-sends the whole context. Cache the stable prefix, trim tool results to what the next step needs, and move durable facts out of history into a file the harness reloads.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S3: compaction failure ---------------- */
type Where = 'chat' | 'rules' | 'hook';
export function CompactionSim() {
  const [where, setWhere] = useWidgetState<Where>('where', 'chat');
  const [step, setStep] = useWidgetState('step', 0);
  const [play, setPlay] = useState(false);
  const total = 7;
  useEffect(() => {
    if (!play) return;
    if (step >= total) { setPlay(false); return; }
    const id = setTimeout(() => setStep((s) => s + 1), 900);
    return () => clearTimeout(id);
  }, [play, step]);
  const fill = Math.min(100, step * 18);
  const compacted = step >= 4;
  const keepsRule = where !== 'chat';
  const outcome = !compacted ? null : where === 'chat' ? 'bad' : where === 'rules' ? 'good' : 'best';
  const msgs = [
    { who: 'You', text: 'The CTLE input pair M1–M4 is common-centroid. Never move it.', pin: true },
    { who: 'Agent', text: 'Understood. Running DRC on rx_ctle.' },
    { who: 'Tool', text: 'DRC: 14 spacing errors on M2/M3 near the input pair.' },
    { who: 'Agent', text: 'Fixing errors 1–9 by rerouting M2.' },
  ];
  return (
    <Frame title="Why the agent forgot your constraint" kind="Attack simulation" note="Based on the crash course's Discussion 4. Compaction is how harnesses survive long tasks: older history is summarised to make room. Anything that must survive belongs in a file the harness reloads, and anything that must never happen belongs in deterministic code.">
      <div className="mb-3 flex flex-wrap gap-2">
        {([['chat', 'Constraint said only in chat'], ['rules', 'Saved in the project rules file'], ['hook', 'Rules file + pre-edit hook']] as [Where, string][]).map(([k, l]) => (
          <button key={k} onClick={() => { setWhere(k); setStep(0); }} className={`chip ${where === k ? '!bg-brand-600 !text-white' : ''}`}>{l}</button>
        ))}
        <button className="btn-primary ml-auto" onClick={() => { setStep(0); setPlay(true); }}>Play the session</button>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div>
          <div className="mb-1 flex justify-between text-xs"><span>Context used</span><span className="font-mono">{fill}%</span></div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><motion.div className={`h-3 ${fill >= 70 ? 'bg-rose-500' : 'bg-gradient-to-r from-brand-600 to-sky-400'}`} animate={{ width: `${compacted ? 35 : fill}%` }} /></div>
          {keepsRule && <div className="mt-3 rounded-lg border border-emerald-400/60 bg-emerald-50 p-2 text-xs dark:bg-emerald-500/10">📌 CLAUDE.md / AGENTS.md: "M1–M4 are common-centroid; never move them." Reloaded at the top of every context.</div>}
          {where === 'hook' && <div className="mt-2 rounded-lg border border-sky-400/60 bg-sky-50 p-2 text-xs dark:bg-sky-500/10">🛡 PreToolUse hook: rejects any edit that touches M1–M4, whatever the model intended.</div>}
        </div>
        <div className="min-h-56 space-y-1.5 rounded-xl bg-slate-950 p-3 font-mono text-[11.5px] text-slate-200">
          <AnimatePresence initial={false}>
            {!compacted && msgs.slice(0, Math.min(step, 4)).map((m) => (
              <motion.div key={m.text} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30, filter: 'blur(4px)' }}><span className="text-sky-300">{m.who}:</span> {m.text}</motion.div>
            ))}
            {compacted && (
              <motion.div key="sum" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="rounded border border-amber-400/50 bg-amber-400/10 p-2">
                <span className="text-amber-300">[compaction summary]</span> Working on rx_ctle DRC: 14 spacing errors on M2/M3, 9 fixed by rerouting M2. {keepsRule ? '' : <span className="text-rose-300">(the M1–M4 constraint was not kept)</span>}
              </motion.div>
            )}
            {step >= 5 && <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><span className="text-sky-300">Agent:</span> {keepsRule ? 'Remaining errors 10–14: reroute M3 around the input pair, leave M1–M4 untouched.' : 'Remaining errors: move M3 left by 0.2 µm to clear spacing.'}</motion.div>}
            {step >= 6 && where === 'hook' && <motion.div key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-emerald-300">hook: edit allowed (does not touch M1–M4)</motion.div>}
            {step >= 6 && where === 'chat' && <motion.div key="x" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-rose-300">tool: M3 moved. Common-centroid symmetry broken.</motion.div>}
          </AnimatePresence>
          {step >= total && outcome && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`mt-2 rounded p-2 font-sans text-xs ${outcome === 'bad' ? 'bg-rose-500/20 text-rose-100' : 'bg-emerald-500/20 text-emerald-100'}`}>
              {outcome === 'bad' ? 'The constraint lived in the most perishable place: chat. Compaction dropped it.' : outcome === 'good' ? 'The rules file survived compaction. Still guidance only: a model can ignore an instruction.' : 'Guidance plus enforcement: the rule is reloaded every session and a hook makes violation impossible.'}
            </motion.div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S4: extension sorter ---------------- */
export function ExtensionSorter() {
  const [placed, setPlaced] = useWidgetState<Record<string, Bin | undefined>>('placed', {});
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const s = score(placed);
  const place = (id: string, bin: Bin) => { setPlaced({ ...placed, [id]: bin }); setSel(null); setChecked(false); };
  const unplaced = ITEMS.filter((i) => !placed[i.id]);
  return (
    <Frame title="Sort the agent toolbox" kind="Drag-and-drop builder" note="Crash course rule: what the agent knows how to do ≠ what it is allowed to do ≠ what the system can execute. Design all three deliberately. Drag a card into a bin, or tap a card and then a bin.">
      <div className="mb-3 flex min-h-12 flex-wrap gap-1.5 rounded-xl border border-dashed border-slate-300 p-2 dark:border-slate-700">
        {unplaced.length === 0 && <span className="text-xs text-slate-500">All placed. Check your answers.</span>}
        {unplaced.map((i) => (
          <motion.button layout key={i.id} draggable onDragStart={(e) => (e as unknown as DragEvent).dataTransfer?.setData('text/plain', i.id)}
            onClick={() => setSel(sel === i.id ? null : i.id)}
            className={`cursor-grab rounded-lg px-2.5 py-1.5 text-xs font-medium shadow-sm transition ${sel === i.id ? 'bg-brand-600 text-white ring-4 ring-brand-500/30' : 'bg-white ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700'}`}>{i.label}</motion.button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(BINS) as Bin[]).map((b) => (
          <div key={b} role="button" tabIndex={0} onClick={() => sel && place(sel, b)} onKeyDown={(e) => e.key === 'Enter' && sel && place(sel, b)}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) place(id, b); }}
            className={`min-h-32 rounded-xl border-2 p-2 transition ${sel ? 'border-brand-400 bg-brand-50/60 dark:bg-brand-600/10' : 'border-slate-200 dark:border-slate-700'}`}>
            <div className="text-sm font-semibold">{BINS[b].label}</div>
            <div className="mb-2 text-[11px] text-slate-500">{BINS[b].hint}</div>
            <div className="flex flex-wrap gap-1">
              {ITEMS.filter((i) => placed[i.id] === b).map((i) => {
                const ok = i.bin === b;
                return (
                  <motion.button layout key={i.id} onClick={(e) => { e.stopPropagation(); setPlaced({ ...placed, [i.id]: undefined }); setChecked(false); }} title={checked ? i.why : 'Tap to take back'}
                    className={`rounded-md px-2 py-1 text-[11px] ${checked ? (ok ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white') : 'bg-slate-100 dark:bg-slate-800'}`}>{i.label}</motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={() => setChecked(true)} disabled={unplaced.length > 0}>Check</button>
        <button className="btn-ghost" onClick={() => { setPlaced({}); setChecked(false); }}>Reset</button>
        {checked && <span className="text-sm font-semibold" role="status">{s.correct}/{s.total} correct{s.correct === s.total ? ' — you can design an agent toolbox.' : '. Tap a red card to see why.'}</span>}
      </div>
      {checked && <ul className="mt-3 grid gap-1 text-xs text-slate-600 sm:grid-cols-2 dark:text-slate-400">{ITEMS.filter((i) => placed[i.id] !== i.bin).map((i) => <li key={i.id}><b>{i.label}</b> → {BINS[i.bin].label}: {i.why}</li>)}</ul>}
    </Frame>
  );
}

/* ---------------- S4: skill progressive disclosure ---------------- */
const SKILLS = [
  { name: 'lvs-triage', desc: 'Triage an LVS report into cause, evidence, location, next check.' },
  { name: 'drc-density', desc: 'Fix density violations with dummy fill rules for PDK rev C.' },
  { name: 'tapeout-checklist', desc: 'Run the 40-item pre-tapeout checklist and report gaps.' },
];
const DISCLOSE = [
  'Session starts. Only the short description of each skill sits in context: a few dozen tokens each.',
  'Task arrives: "Why is LVS failing on rx_ctle?" The model matches it to one description.',
  'The harness loads that skill\'s full SKILL.md, plus any script it references. The others stay unloaded.',
  'The skill says to run run_lvs on a scratch copy. A PreToolUse hook checks the call first.',
  'The model also tries to delete an old run directory. The hook blocks it (exit code 2), whatever the model intended.',
  'Result: lean context, a repeatable procedure, and a hard rule the model cannot override.',
];
export function SkillDisclosure() {
  const [step, setStep] = useWidgetState('step', 0);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return;
    if (step >= DISCLOSE.length - 1) { setAuto(false); return; }
    const id = setTimeout(() => setStep((s) => s + 1), 1800);
    return () => clearTimeout(id);
  }, [auto, step]);
  const tokens = step >= 2 ? 3 * 40 + 1800 : 3 * 40;
  return (
    <Frame title="How skills load: progressive disclosure" kind="Animated scenario" note="Mechanism per the Agent Skills specification (agentskills.io) and Claude Code docs: descriptions always in context, full instructions loaded on match. Hooks are deterministic code the harness runs on lifecycle events; in Claude Code a PreToolUse hook can block a call.">
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="space-y-2">
          {SKILLS.map((s, i) => {
            const active = i === 0 && step >= 1;
            const loaded = i === 0 && step >= 2;
            return (
              <motion.div key={s.name} layout animate={{ scale: active ? 1.02 : 1, opacity: step >= 1 && i !== 0 ? 0.5 : 1 }}
                className={`overflow-hidden rounded-xl border p-3 ${active ? 'border-brand-500 bg-brand-50 shadow-[0_0_24px_rgba(59,130,246,.25)] dark:bg-brand-600/20' : 'border-slate-200 dark:border-slate-700'}`}>
                <div className="flex items-center justify-between text-sm"><code className="font-semibold">{s.name}</code><span className="chip !text-[10px]">{loaded ? 'full SKILL.md loaded' : 'description only'}</span></div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{s.desc}</p>
                <AnimatePresence>{loaded && (
                  <motion.pre initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mt-2 overflow-hidden rounded-lg bg-slate-950 p-2 text-[10.5px] leading-4 text-slate-200">{`---\nname: lvs-triage\ndescription: Triage an LVS report...\n---\n1. Run run_lvs on a scratch copy of the cell.\n2. Group mismatches: shorts, opens, device params.\n3. For each: cause, evidence (file:line), location,\n   next check. Say "not found" if evidence is missing.\n4. Never edit protected cells; propose only.`}</motion.pre>
                )}</AnimatePresence>
              </motion.div>
            );
          })}
        </div>
        <div className="space-y-3">
          <div className="rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-slate-200">
            <div className="text-sky-300">context</div>
            <div>skills in context: ~{tokens} tokens</div>
            <AnimatePresence>
              {step >= 3 && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-emerald-300">hook ✓ run_lvs(cell="rx_ctle", copy="scratch")</motion.div>}
              {step >= 4 && <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: [0, -4, 4, -2, 0] }} className="text-rose-300">hook ✗ rm -rf runs/old → blocked (exit 2)</motion.div>}
            </AnimatePresence>
          </div>
          <motion.p key={step} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-sm leading-6">{DISCLOSE[step]}</motion.p>
          <div className="flex gap-2">
            <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
            <button className="btn-primary" disabled={step === DISCLOSE.length - 1} onClick={() => setStep(step + 1)}>Next</button>
            <button className="btn-ghost" onClick={() => { setStep(0); setAuto(true); }}>Play</button>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S5: harness simulator ---------------- */
export function HarnessSim() {
  const [on, setOn] = useState<Set<Feature>>(new Set());
  const [shown, setShown] = useState(0);
  const res = useMemo(() => simulateHarness(on), [on]);
  useEffect(() => { setShown(0); }, [res]);
  useEffect(() => {
    if (shown >= res.events.length) return;
    const id = setTimeout(() => setShown((s) => s + 1), 260);
    return () => clearTimeout(id);
  }, [shown, res]);
  const toggle = (f: Feature) => { const n = new Set(on); if (n.has(f)) n.delete(f); else n.add(f); setOn(n); };
  const tone = { verified: 'from-emerald-500 to-teal-500', escalated: 'from-amber-500 to-orange-500', 'false-success': 'from-rose-600 to-pink-600', damage: 'from-rose-700 to-red-600' }[res.outcome];
  const label = { verified: 'Verified', escalated: 'Escalated to a person', 'false-success': 'False success', damage: 'Damage done' }[res.outcome];
  const whoColor = { model: 'text-sky-300', harness: 'text-violet-300', tool: 'text-amber-300', human: 'text-emerald-300' };
  return (
    <Frame title="Same model, different harness" kind="Attack simulation" note="Scenario from the crash course's Discussions 4 and 8: compaction drops a constraint, and a licence failure returns an empty report with exit code 137. The model is identical in every run; only the harness changes the outcome.">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-2">
          <div className="flex gap-2">
            <button className="chip" onClick={() => setOn(new Set())}>No harness</button>
            <button className="chip" onClick={() => setOn(new Set(Object.keys(FEATURES) as Feature[]))}>Full harness</button>
          </div>
          {(Object.keys(FEATURES) as Feature[]).map((f) => <Toggle key={f} on={on.has(f)} label={`${FEATURES[f].group}: ${FEATURES[f].label}`} desc={FEATURES[f].desc} onClick={() => toggle(f)} />)}
        </div>
        <div>
          <div className="h-80 space-y-1 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11.5px] leading-5 text-slate-200" aria-live="polite">
            {res.events.slice(0, shown).map((e) => (
              <motion.div key={e.t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={e.kind === 'bad' ? 'text-rose-300' : e.kind === 'ok' ? 'text-emerald-300' : e.kind === 'stop' ? 'text-amber-300' : ''}>
                <span className={whoColor[e.who]}>{e.who.padEnd(7)}</span> {e.text}
              </motion.div>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {shown >= res.events.length && (
              <motion.div key={res.outcome + res.summary} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`mt-3 rounded-xl bg-gradient-to-r ${tone} p-3 text-white shadow-lg`}>
                <div className="text-xs uppercase tracking-wider opacity-80">Outcome</div>
                <div className="font-bold">{label}</div>
                <p className="text-sm opacity-95">{res.summary}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S6: integration ladder ---------------- */
const SYS_Q: { k: keyof SystemTraits; label: string }[] = [
  { k: 'mcp', label: 'An MCP server already exists for it' },
  { k: 'api', label: 'It has an API' },
  { k: 'cli', label: 'It has a command-line tool' },
  { k: 'web', label: 'It has a web interface' },
  { k: 'desktopOnly', label: 'It has a desktop GUI only' },
  { k: 'writes', label: 'The AI will change data in it' },
  { k: 'confidential', label: 'The data is confidential' },
];
export function IntegrationLadder() {
  const [s, setS] = useWidgetState<SystemTraits>('s', { api: true, cli: false, mcp: false, web: true, desktopOnly: false, writes: true, confidential: false });
  const r = recommendPath(s);
  const order: (keyof typeof PATH_INFO)[] = ['mcp', 'api', 'cli', 'browser', 'computer'];
  return (
    <Frame title="How should the AI reach this system?" kind="Decision matrix" note="Ladder from the crash course: when you build the connection, prefer API → CLI → MCP server → browser use → computer use. If an MCP server already exists, start with it: someone has already wrapped the system as narrow, typed tools. Screens are slow, brittle and act with whatever account is logged in.">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid gap-2">{SYS_Q.map((q) => <Toggle key={q.k} on={s[q.k]} label={q.label} onClick={() => setS({ ...s, [q.k]: !s[q.k] })} />)}</div>
        <div>
          <div className="space-y-1.5">
            {order.map((p, i) => {
              const avail = r.ladder.includes(p);
              const best = r.best === p;
              const info = PATH_INFO[p];
              return (
                <motion.div key={p} layout animate={{ opacity: avail ? 1 : 0.35, scale: best ? 1.02 : 1 }} className={`rounded-xl border p-2.5 ${best ? 'border-transparent bg-gradient-to-r from-brand-600 to-sky-500 text-white shadow-lg' : 'border-slate-200 dark:border-slate-700'}`}>
                  <div className="flex items-center justify-between text-sm font-semibold"><span>{i + 1}. {info.label}</span>{best && <span className="rounded-full bg-white/20 px-2 text-[11px]">use this</span>}</div>
                  <div className="mt-1 grid grid-cols-3 gap-2 text-[10px]">
                    {(['speed', 'robustness', 'risk'] as const).map((m) => (
                      <div key={m}><span className="opacity-75">{m}</span><div className={`h-1.5 rounded-full ${best ? 'bg-white/25' : 'bg-slate-100 dark:bg-slate-800'}`}><div className={`h-1.5 rounded-full ${m === 'risk' ? 'bg-rose-400' : best ? 'bg-white' : 'bg-brand-500'}`} style={{ width: `${info[m] * 20}%` }} /></div></div>
                    ))}
                  </div>
                  {best && <p className="mt-1 text-xs opacity-95">{info.note}</p>}
                </motion.div>
              );
            })}
            {r.best === 'none' && <div className="rounded-xl border border-amber-400 p-2.5 text-sm">{PATH_INFO.none.label}: {PATH_INFO.none.note}</div>}
          </div>
          {r.warnings.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-amber-700 dark:text-amber-300">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S7: gradient descent ---------------- */
export function GradientDescent() {
  const [eta, setEta] = useWidgetState('eta', 0.0005);
  const [n, setN] = useWidgetState('n', 20);
  const steps = gdSteps(eta, n);
  const crit = 2 / curvature();
  const factor = 1 - eta * curvature();
  const regime = Math.abs(factor) >= 1 ? 'diverges' : factor < 0 ? 'oscillates but converges' : 'converges smoothly';
  const xs = steps.map((s) => s.step);
  const clampW = steps.map((s) => Math.max(-0.2, Math.min(0.6, s.w)));
  return (
    <Frame title="Training one weight: the learning-rate loop" kind="Parameter simulation" note="Worked example from the crash course: learn capacitance per micron from L = 10, 20, 30 µm and C = 2, 4, 6 fF with C = w·L and mean squared error. The error shrinks by (1 − η·933.3) per step, a first-order loop that goes unstable when η > 2/933.3 ≈ 0.0021.">
      <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
        <div className="space-y-3">
          <Slider label="Learning rate η" value={eta} min={0.0001} max={0.0026} step={0.0001} onChange={setEta} fmt={(v) => v.toFixed(4)} />
          <Slider label="Steps" value={n} min={3} max={60} onChange={setN} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Loop gain per step" value={factor.toFixed(3)} sub={`|gain| < 1 is stable`} />
            <Stat label="Stability limit" value={crit.toFixed(5)} sub="η = 2 / curvature" />
            <Stat label="Final w" value={Number.isFinite(steps[steps.length - 1].w) ? steps[steps.length - 1].w.toFixed(4) : '∞'} sub="target 0.2000 fF/µm" />
            <Stat label="Regime" value={regime} />
          </div>
          <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">An analog engineer already knows this loop: too much gain and it rings, past the limit it oscillates out. Real networks have billions of coupled weights, which is why learning-rate schedules matter so much.</p>
        </div>
        <div>
          <LineChart xs={xs} series={[{ name: 'w (fF/µm)', ys: clampW.map((w) => w + 0.2), color: '#2563eb' }, { name: 'target', ys: xs.map(() => 0.4), color: '#10b981' }]} xLabel="step" yLabel="w + 0.2 (offset for display)" yMax={0.8} />
          <table className="mt-2 w-full text-xs">
            <thead><tr className="text-left text-slate-500"><th>step</th><th>w</th><th>loss (fF²)</th><th>gradient</th></tr></thead>
            <tbody>{steps.slice(0, 5).map((s) => <tr key={s.step} className="font-mono"><td>{s.step}</td><td>{s.w.toFixed(4)}</td><td>{s.loss.toFixed(2)}</td><td>{s.grad.toFixed(1)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </Frame>
  );
}

/* ---------------- S7: LoRA + memory calculator ---------------- */
export function LoraCalc() {
  const [d, setD] = useWidgetState('d', 4096);
  const [r, setR] = useWidgetState('r', 8);
  const [mats, setMats] = useWidgetState('mats', 64);
  const [params, setParams] = useWidgetState('params', 8);
  const [bits, setBits] = useWidgetState('bits', 16);
  const l = loraParams(d, d, r, mats);
  const mem = weightMemoryGB(params * 1e9, bits);
  return (
    <Frame title="LoRA and VRAM calculator" kind="Calculator" note="LoRA (Hu et al., 2021) trains B (d×r) and A (r×k) instead of the full d×k matrix. Weight memory ≈ parameters × bits / 8; the KV cache and activations come on top, and grow with context length and batch size.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Trainable weights with LoRA</h4>
          <Slider label="Matrix size d (square d×d)" value={d} min={512} max={16384} step={512} onChange={setD} />
          <Slider label="Rank r" value={r} min={1} max={128} onChange={setR} />
          <Slider label="Adapted matrices" value={mats} min={1} max={512} onChange={setMats} />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Full" value={`${(l.full / 1e6).toFixed(1)}M`} />
            <Stat label="LoRA" value={`${(l.lora / 1e6).toFixed(2)}M`} />
            <Stat label="Share" value={`${l.pct.toFixed(2)}%`} />
          </div>
        </div>
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Memory to hold the weights</h4>
          <Slider label="Parameters (billions)" value={params} min={1} max={405} onChange={setParams} />
          <div className="flex gap-1.5">{[32, 16, 8, 4].map((b) => <button key={b} onClick={() => setBits(b)} className={`chip ${bits === b ? '!bg-brand-600 !text-white' : ''}`}>{b}-bit</button>)}</div>
          <motion.div key={mem} initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="rounded-xl bg-gradient-to-br from-brand-700 to-sky-500 p-4 text-white">
            <div className="text-xs uppercase tracking-wider opacity-80">Weights alone</div>
            <div className="text-3xl font-bold">{mem.toFixed(mem < 10 ? 1 : 0)} GB</div>
            <div className="text-xs opacity-90">{mem <= 24 ? 'Fits one 24 GB consumer GPU (before KV cache).' : mem <= 80 ? 'Needs one 80 GB data-centre GPU.' : `Needs about ${Math.ceil(mem / 80)} × 80 GB GPUs.`}</div>
          </motion.div>
        </div>
      </div>
    </Frame>
  );
}
