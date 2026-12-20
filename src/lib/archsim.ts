/**
 * Architecture lab simulator: estimate tokens, cost, latency, retries, reliability, quality and risk
 * for a pipeline of AI-system components. Every constant below is an ILLUSTRATIVE default for comparing
 * designs, not a measurement or a provider price. Prices and context windows are editable placeholders.
 */
export type Kind =
  | 'input' | 'memory' | 'rag' | 'skill' | 'guardrail' | 'llm' | 'agent'
  | 'subagent' | 'mcp' | 'tool' | 'hook' | 'eval' | 'human' | 'output';
export type Tier = 'small' | 'large';

export interface Stage {
  id: string;
  kind: Kind;
  label?: string;
  /** llm, agent, subagent */
  tier?: Tier;
  /** agent: model turns per run */
  turns?: number;
  /** tool, mcp: can change data */
  writes?: boolean;
  /** human: minutes waiting for approval */
  waitMin?: number;
}

export interface TierPrice { inPerM: number; outPerM: number; window: number }
export type Prices = Record<Tier, TierPrice>;
/** Placeholders only, the same ones the course calculators use. Set your provider's current numbers. */
export const DEFAULT_PRICES: Prices = {
  small: { inPerM: 0.25, outPerM: 1.25, window: 128_000 },
  large: { inPerM: 3, outPerM: 15, window: 200_000 },
};

/** Illustrative constants (tokens, seconds, probabilities). */
export const K = {
  system: 1500,
  input: 300,
  memory: 1500,
  rag: 2000,
  skill: 2500,
  llmOut: 700,
  agentOut: 300,
  ttft: { small: 0.4, large: 0.9 },
  tps: { small: 150, large: 60 },
  prefillPerSec: 40_000,
  tool: { result: 1500, latency: 0.4, p: 0.05 },
  mcp: { result: 1200, latency: 0.5, handshake: 0.3, p: 0.04 },
  sub: { turns: 4, ctx: 3000, growth: 1500, summary: 500, p: 0.03 },
  llmP: 0.02,
  hookLatency: 0.02,
  guard: { latency: 0.15, in: 2000, out: 20 },
  evalJudge: { in: 4000, out: 150, regen: 0.15 },
  ragLatency: 0.35,
  memoryLatency: 0.03,
  maxRetries: 2,
} as const;

export interface KindInfo { label: string; icon: string; desc: string; group: 'Context' | 'Model' | 'Tools' | 'Control' | 'Ends' }
export const KIND_INFO: Record<Kind, KindInfo> = {
  input: { label: 'User request', icon: '💬', desc: 'The task or trigger that starts a run.', group: 'Ends' },
  memory: { label: 'Memory', icon: '🧠', desc: 'Project rules, preferences and past decisions loaded into context.', group: 'Context' },
  rag: { label: 'RAG retrieval', icon: '📚', desc: 'Top chunks from your documents, added to context with citations.', group: 'Context' },
  skill: { label: 'Skill / plugin', icon: '🧩', desc: 'Packaged instructions and scripts, loaded only when the task needs them.', group: 'Context' },
  guardrail: { label: 'Guardrail', icon: '🛡️', desc: 'Screens input and retrieved text for injection and policy problems.', group: 'Control' },
  llm: { label: 'LLM call', icon: '✦', desc: 'One model call: reads the context, writes an answer.', group: 'Model' },
  agent: { label: 'Agent loop', icon: '🔁', desc: 'Model + tools in a loop. Uses the tool-type blocks placed right after it.', group: 'Model' },
  subagent: { label: 'Subagent', icon: '🪆', desc: 'Separate context for a side task; returns only a short summary.', group: 'Tools' },
  mcp: { label: 'MCP server', icon: '🔌', desc: 'Tools exposed over MCP: reusable by any host.', group: 'Tools' },
  tool: { label: 'Tool / API', icon: '🛠️', desc: 'A function the model can call: search, run, edit.', group: 'Tools' },
  hook: { label: 'Hook', icon: '🪝', desc: 'Deterministic code before or after a tool call: blocks what must never happen.', group: 'Control' },
  eval: { label: 'Evaluation', icon: '📏', desc: 'Checks the output against a rubric; failed runs are regenerated.', group: 'Control' },
  human: { label: 'Human approval', icon: '🙋', desc: 'A person approves before anything irreversible happens.', group: 'Control' },
  output: { label: 'Output', icon: '📤', desc: 'The answer, file or action that leaves the system.', group: 'Ends' },
};
export const TOOLSET: Kind[] = ['tool', 'mcp', 'subagent', 'hook'];

export interface StageResult {
  id: string;
  kind: Kind;
  /** context tokens when this stage runs */
  ctx: number;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  latency: number;
  humanWait: number;
  calls: number;
  pFail: number;
  expRetries: number;
  /** stage belongs to the agent with this id */
  inAgent?: string;
  overflow?: boolean;
  note: string;
}

export interface Totals {
  tokens: number;
  cost: number;
  latency: number;
  humanWait: number;
  retries: number;
  peakCtx: number;
  peakWindow: number;
  reliability: number;
  quality: number;
  risk: number;
}
export interface SimResult { stages: StageResult[]; totals: Totals; warnings: string[] }

const llmCost = (p: Prices, t: Tier, tin: number, tout: number) => (tin * p[t].inPerM + tout * p[t].outPerM) / 1e6;
const llmLatency = (t: Tier, tin: number, tout: number) => K.ttft[t] + tin / K.prefillPerSec + tout / K.tps[t];
const retries = (p: number) => p + p * p; // expected extra attempts with up to 2 retries
const success = (p: number) => 1 - p ** (K.maxRetries + 1);
const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));

/** The tool-type stages directly after an agent form its toolset. */
export function toolsetOf(stages: Stage[], i: number): Stage[] {
  const out: Stage[] = [];
  for (let j = i + 1; j < stages.length && TOOLSET.includes(stages[j].kind); j++) out.push(stages[j]);
  return out;
}

export function simulate(stages: Stage[], prices: Prices = DEFAULT_PRICES): SimResult {
  const rows: StageResult[] = [];
  const warnings: string[] = [];
  let ctx: number = K.system;
  let peakCtx = ctx;
  let peakWindow = prices.large.window;
  let rel = 1;
  let lastGen: StageResult | null = null;
  const owned = new Map<string, string>(); // stage id -> agent id
  stages.forEach((s, i) => {
    if (s.kind === 'agent') toolsetOf(stages, i).forEach((t) => owned.set(t.id, s.id));
  });
  const kinds = new Set(stages.map((s) => s.kind));
  const row = (s: Stage, r: Partial<StageResult>): StageResult => {
    const x: StageResult = { id: s.id, kind: s.kind, ctx, tokensIn: 0, tokensOut: 0, cost: 0, latency: 0, humanWait: 0, calls: 0, pFail: 0, expRetries: 0, note: '', ...r };
    rows.push(x);
    return x;
  };
  const seeOverflow = (tier: Tier, tin: number) => {
    peakCtx = Math.max(peakCtx, tin);
    if (tin > prices[tier].window) return true;
    if (tin >= peakCtx) peakWindow = prices[tier].window;
    return false;
  };

  stages.forEach((s, i) => {
    if (owned.has(s.id)) return; // reported by its agent
    switch (s.kind) {
      case 'input':
        ctx += K.input;
        row(s, { note: `+${K.input} tokens of request` });
        break;
      case 'memory':
        ctx += K.memory;
        row(s, { latency: K.memoryLatency, note: `+${K.memory} tokens of rules and past decisions` });
        break;
      case 'rag':
        ctx += K.rag;
        row(s, { latency: K.ragLatency, note: `+${K.rag} tokens: 5 chunks of about 400` });
        break;
      case 'skill':
        ctx += K.skill;
        row(s, { note: `+${K.skill} tokens of instructions, loaded on demand` });
        break;
      case 'guardrail': {
        const tin = Math.min(ctx, K.guard.in);
        row(s, { tokensIn: tin, tokensOut: K.guard.out, cost: llmCost(prices, 'small', tin, K.guard.out), latency: K.guard.latency, calls: 1, note: 'Small-model screen of input and retrieved text' });
        break;
      }
      case 'llm': {
        const t = s.tier ?? 'large';
        const overflow = seeOverflow(t, ctx);
        const r = row(s, { tokensIn: ctx, tokensOut: K.llmOut, cost: llmCost(prices, t, ctx, K.llmOut), latency: llmLatency(t, ctx, K.llmOut), calls: 1, pFail: K.llmP, expRetries: retries(K.llmP), overflow, note: `${t} model, reads ${Math.round(ctx).toLocaleString()} tokens` });
        r.cost *= 1 + r.expRetries;
        r.latency *= 1 + r.expRetries;
        rel *= overflow ? 0 : success(K.llmP);
        if (overflow) warnings.push(`${KIND_INFO.llm.label}: the context (${Math.round(ctx).toLocaleString()} tokens) does not fit the ${t} model's window.`);
        ctx += K.llmOut;
        lastGen = r;
        break;
      }
      case 'agent': {
        const t = s.tier ?? 'large';
        const T = Math.max(1, Math.round(s.turns ?? 6));
        const tools = toolsetOf(stages, i);
        const callers = tools.filter((x) => x.kind !== 'hook');
        const hooks = tools.filter((x) => x.kind === 'hook');
        const toolCalls = T - 1;
        // Average result tokens and latency over the tools the agent calls, round-robin.
        const per = callers.map((c) => (c.kind === 'tool' ? { res: K.tool.result, lat: K.tool.latency, p: K.tool.p } : c.kind === 'mcp' ? { res: K.mcp.result, lat: K.mcp.latency, p: K.mcp.p } : { res: K.sub.summary, lat: 0, p: K.sub.p }));
        const avgRes = per.length ? per.reduce((a, x) => a + x.res, 0) / per.length : 0;
        const growth = K.agentOut + avgRes;
        const tinTotal = T * ctx + (growth * (T * (T - 1))) / 2;
        const peak = ctx + growth * (T - 1);
        const overflow = seeOverflow(t, peak);
        let cost = llmCost(prices, t, tinTotal, T * K.agentOut);
        let latency = 0;
        for (let k = 0; k < T; k++) latency += llmLatency(t, ctx + growth * k, K.agentOut);
        const r = row(s, { tokensIn: tinTotal, tokensOut: T * K.agentOut, calls: T, pFail: K.llmP, expRetries: T * retries(K.llmP), overflow, note: `${T} turns on the ${t} model; context grows ${Math.round(growth).toLocaleString()} tokens per turn to ${Math.round(peak).toLocaleString()}` });
        cost *= 1 + retries(K.llmP);
        latency *= 1 + retries(K.llmP);
        rel *= overflow ? 0 : success(K.llmP) ** T;
        if (overflow) warnings.push(`Agent loop: by turn ${T} the context (${Math.round(peak).toLocaleString()} tokens) overflows the ${t} model's window. Add a subagent, compaction or fewer turns.`);
        if (!callers.length) warnings.push('Agent loop with no tools after it: it is an expensive LLM call. Place Tool, MCP or Subagent blocks directly after it.');
        // Tool rows
        callers.forEach((c, k) => {
          const n = callers.length ? Math.floor(toolCalls / callers.length) + (k < toolCalls % callers.length ? 1 : 0) : 0;
          const x = per[k];
          let ccost = 0;
          let clat = n * x.lat;
          let note = '';
          if (c.kind === 'subagent') {
            const st = c.tier ?? 'small';
            const subIn = K.sub.turns * K.sub.ctx + (K.sub.growth * K.sub.turns * (K.sub.turns - 1)) / 2;
            ccost = n * llmCost(prices, st, subIn, K.sub.turns * K.agentOut);
            for (let q = 0; q < K.sub.turns; q++) clat += n * llmLatency(st, K.sub.ctx + K.sub.growth * q, K.agentOut);
            note = `${n}× side task in its own context; returns ${K.sub.summary} tokens instead of about ${(K.sub.ctx + K.sub.growth * (K.sub.turns - 1)).toLocaleString()}`;
          } else {
            if (c.kind === 'mcp' && n > 0) clat += K.mcp.handshake;
            note = `${n} call${n === 1 ? '' : 's'}, about ${x.res.toLocaleString()} result tokens each${c.writes ? ', can change data' : ''}`;
          }
          const exp = n * retries(x.p);
          clat *= 1 + retries(x.p);
          ccost *= 1 + retries(x.p);
          rel *= success(x.p) ** n;
          cost += ccost;
          latency += clat;
          rows.push({ id: c.id, kind: c.kind, ctx, tokensIn: 0, tokensOut: n * x.res, cost: ccost, latency: clat, humanWait: 0, calls: n, pFail: x.p, expRetries: exp, inAgent: s.id, note });
        });
        hooks.forEach((h) => {
          const hl = toolCalls * K.hookLatency;
          latency += hl;
          rows.push({ id: h.id, kind: 'hook', ctx, tokensIn: 0, tokensOut: 0, cost: 0, latency: hl, humanWait: 0, calls: toolCalls, pFail: 0, expRetries: 0, inAgent: s.id, note: `Checks each of ${toolCalls} tool calls in code` });
        });
        r.cost = cost;
        r.latency = latency;
        ctx = peak + K.agentOut;
        lastGen = r;
        break;
      }
      case 'subagent':
      case 'mcp':
      case 'tool': {
        // Outside an agent: called once by the pipeline.
        const x = s.kind === 'tool' ? K.tool : s.kind === 'mcp' ? K.mcp : null;
        if (x) {
          ctx += x.result;
          row(s, { tokensOut: x.result, latency: x.latency * (1 + retries(x.p)), calls: 1, pFail: x.p, expRetries: retries(x.p), note: `Called once by the pipeline: +${x.result} tokens` });
          rel *= success(x.p);
        } else {
          const st = s.tier ?? 'small';
          const subIn = K.sub.turns * K.sub.ctx + (K.sub.growth * K.sub.turns * (K.sub.turns - 1)) / 2;
          let lat = 0;
          for (let q = 0; q < K.sub.turns; q++) lat += llmLatency(st, K.sub.ctx + K.sub.growth * q, K.agentOut);
          ctx += K.sub.summary;
          row(s, { tokensIn: subIn, tokensOut: K.sub.summary, cost: llmCost(prices, st, subIn, K.sub.turns * K.agentOut), latency: lat, calls: K.sub.turns, pFail: K.sub.p, expRetries: retries(K.sub.p), note: `Side task in its own context, returns ${K.sub.summary} tokens` });
          rel *= success(K.sub.p);
        }
        break;
      }
      case 'hook':
        row(s, { latency: K.hookLatency, calls: 1, note: 'Deterministic check of the previous step' });
        break;
      case 'eval': {
        const tin = Math.min(ctx, K.evalJudge.in) + 400;
        const r = row(s, { tokensIn: tin, tokensOut: K.evalJudge.out, cost: llmCost(prices, 'small', tin, K.evalJudge.out), latency: llmLatency('small', tin, K.evalJudge.out), calls: 1, note: 'Rubric check by a small judge' });
        if (lastGen) {
          const g: StageResult = lastGen;
          r.cost += K.evalJudge.regen * g.cost;
          r.latency += K.evalJudge.regen * g.latency;
          r.expRetries = K.evalJudge.regen;
          r.note += `; about ${Math.round(K.evalJudge.regen * 100)}% of runs fail it and the generation step reruns`;
        } else warnings.push('Evaluation with nothing generated before it.');
        break;
      }
      case 'human':
        row(s, { humanWait: (s.waitMin ?? 30) * 60, note: `Waits about ${s.waitMin ?? 30} min for a person` });
        break;
      case 'output':
        row(s, { note: 'Leaves the system' });
        break;
    }
  });

  // Quality and risk: transparent heuristics, for comparing designs only.
  const has = (k: Kind) => kinds.has(k);
  const gens = stages.filter((s) => s.kind === 'llm' || s.kind === 'agent');
  const bestTier = gens.some((g) => (g.tier ?? 'large') === 'large') ? 'large' : 'small';
  let quality = gens.length ? (bestTier === 'large' ? 62 : 50) : 10;
  if (has('agent')) quality += 6;
  if (has('rag')) quality += 12;
  if (has('memory')) quality += 5;
  if (has('skill')) quality += 7;
  if (has('eval')) quality += 10;
  if (has('subagent')) quality += 4;
  if (has('hook')) quality += 3;
  if (has('human')) quality += 4;
  const fill = peakCtx / peakWindow;
  if (fill > 0.6) { quality -= 10; warnings.push(`Peak context is ${Math.round(fill * 100)}% of the window: facts in the middle get missed. Trim, compact or split the work.`); }
  quality = clamp(Math.round(quality * Math.min(1, rel / 0.9)), 0, 98);

  const agentIdx = stages.findIndex((s) => s.kind === 'agent');
  const writers = stages.filter((s) => (s.kind === 'tool' || s.kind === 'mcp') && s.writes);
  const hookGuardsWriters = stages.some((s, i) => s.kind === 'agent' && toolsetOf(stages, i).some((t) => t.kind === 'hook') && toolsetOf(stages, i).some((t) => t.writes));
  const humanAfterAgent = agentIdx >= 0 && stages.slice(agentIdx).some((s) => s.kind === 'human');
  // Risk = exposure x (1 - mitigation). Exposure: tools that change data, and untrusted text entering the prompt.
  let writerHaz = writers.length ? (has('agent') ? 50 : 20) : 0;
  let injHaz = (has('rag') ? 20 : 0) + (has('mcp') ? 5 : 0);
  if (hookGuardsWriters) writerHaz *= 0.5;
  if (humanAfterAgent || (has('human') && !has('agent'))) { writerHaz *= 0.4; injHaz *= 0.8; }
  if (has('guardrail')) injHaz *= 0.4;
  let risk = 5 + (writerHaz + injHaz) * (has('eval') ? 0.9 : 1);
  risk = clamp(Math.round(risk), 0, 100);
  if (writers.length && has('agent') && !hookGuardsWriters && !humanAfterAgent) warnings.push('An agent can change data with no hook and no human approval: one bad tool call becomes real damage.');
  if (has('rag') && !has('guardrail')) warnings.push('Retrieved text goes straight into the prompt: add a guardrail against indirect prompt injection.');
  if (gens.length && !has('eval')) warnings.push('No evaluation step: you cannot tell whether a change made it better or worse.');
  if (!stages.length || stages[0].kind !== 'input') warnings.push('Start with a User request block.');
  if (!stages.length || stages[stages.length - 1].kind !== 'output') warnings.push('End with an Output block.');
  if (stages.some((s, i) => s.kind === 'human' && i < agentIdx)) warnings.push('Human approval sits before the agent: it cannot approve what the agent is about to do.');

  const sum = (f: (r: StageResult) => number) => rows.reduce((a, r) => a + (r.inAgent ? 0 : f(r)), 0);
  const totals: Totals = {
    tokens: sum((r) => r.tokensIn + r.tokensOut),
    cost: sum((r) => r.cost),
    latency: sum((r) => r.latency),
    humanWait: sum((r) => r.humanWait),
    retries: rows.reduce((a, r) => a + r.expRetries, 0),
    peakCtx,
    peakWindow,
    reliability: rel,
    quality,
    risk,
  };
  return { stages: rows, totals, warnings };
}

export interface Impact { id: string; kind: Kind; dCost: number; dLatency: number; dQuality: number; dRisk: number; dReliability: number }

/** What removing each block would change (positive = goes up without it). */
export function ablate(stages: Stage[], prices: Prices = DEFAULT_PRICES): Impact[] {
  const base = simulate(stages, prices).totals;
  return stages
    .filter((s) => s.kind !== 'input' && s.kind !== 'output')
    .map((s) => {
      const t = simulate(stages.filter((x) => x.id !== s.id), prices).totals;
      return { id: s.id, kind: s.kind, dCost: t.cost - base.cost, dLatency: t.latency - base.latency, dQuality: t.quality - base.quality, dRisk: t.risk - base.risk, dReliability: t.reliability - base.reliability };
    });
}

/** One concrete run for the animation: which calls failed and were retried, from a seed. */
export interface TraceStep { id: string; attempts: number; failed: boolean }
export function trace(sim: SimResult, seed: number): TraceStep[] {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return sim.stages.map((s) => {
    if (s.overflow) return { id: s.id, attempts: 1, failed: true };
    let attempts = 1;
    const calls = Math.max(1, s.calls);
    for (let c = 0; c < calls && s.pFail > 0; c++) {
      let k = 0;
      while (k <= K.maxRetries && r() < s.pFail) k++;
      if (k > K.maxRetries) return { id: s.id, attempts: attempts + k - 1, failed: true };
      attempts += k;
    }
    return { id: s.id, attempts, failed: false };
  });
}

let n = 0;
const st = (kind: Kind, extra: Partial<Stage> = {}): Stage => ({ id: `${kind}-${(++n).toString(36)}${Math.random().toString(36).slice(2, 7)}`, kind, ...extra });

export interface Preset { name: string; desc: string; stages: () => Stage[] }
export const PRESETS: Preset[] = [
  {
    name: 'AI Layout Automation Agent',
    desc: 'Fix DRC/LVS on a block: the agent drives EDA tools over MCP, a hook protects matched devices, acceptance needs a fresh clean run, and a person approves the check-in.',
    stages: () => [
      st('input'), st('memory', { label: 'Project rules (CLAUDE.md)' }), st('skill', { label: 'DRC/LVS fixing skill' }),
      st('agent', { tier: 'large', turns: 8 }), st('mcp', { label: 'EDA MCP: run_drc, run_lvs', writes: false }), st('tool', { label: 'Layout edit API', writes: true }), st('hook', { label: 'Protect M1–M4' }),
      st('eval', { label: 'Fresh LVS = 0 errors' }), st('human', { label: 'Engineer approves check-in', waitMin: 20 }), st('output', { label: 'Clean GDS + report' }),
    ],
  },
  {
    name: 'PhD Research Assistant',
    desc: 'Answer research questions from your paper library: grounded retrieval, an injection guard on retrieved text, a literature subagent, and a citation check before anything reaches you.',
    stages: () => [
      st('input'), st('memory', { label: 'Thesis scope and preferences' }), st('rag', { label: 'Paper library (PUF, IoT)' }), st('guardrail', { label: 'Injection screen' }),
      st('agent', { tier: 'large', turns: 5 }), st('subagent', { label: 'Literature scan', tier: 'small' }), st('mcp', { label: 'Search MCP: arXiv, Zotero', writes: false }),
      st('eval', { label: 'Every claim has a citation' }), st('output', { label: 'Answer with citations' }),
    ],
  },
  {
    name: 'Plain chatbot',
    desc: 'The baseline: one model call. Cheap and fast, with no grounding and no checks.',
    stages: () => [st('input'), st('llm', { tier: 'large' }), st('output')],
  },
];

export function newStage(kind: Kind): Stage {
  const extra: Partial<Stage> =
    kind === 'llm' ? { tier: 'large' } : kind === 'agent' ? { tier: 'large', turns: 6 } : kind === 'subagent' ? { tier: 'small' } : kind === 'tool' ? { writes: true } : kind === 'mcp' ? { writes: false } : kind === 'human' ? { waitMin: 30 } : {};
  return st(kind, extra);
}
