/** Analysis for the workflow builder. */
export type NodeKind = 'trigger' | 'llm' | 'tool' | 'router' | 'loop' | 'human' | 'eval' | 'action' | 'output';

export const NODE_INFO: Record<NodeKind, { label: string; cost: number; latency: number; desc: string }> = {
  trigger: { label: 'Trigger', cost: 0, latency: 0, desc: 'Email, schedule, form or user message starts the flow.' },
  llm: { label: 'LLM call', cost: 1, latency: 3, desc: 'One model call with a fixed prompt.' },
  tool: { label: 'Tool / API', cost: 0, latency: 1, desc: 'Deterministic code: search, database, calculation.' },
  router: { label: 'Router (LLM)', cost: 0.3, latency: 1, desc: 'A small model classifies and picks a branch.' },
  loop: { label: 'Agent loop', cost: 6, latency: 20, desc: 'Model chooses tools repeatedly until done (budget-capped).' },
  human: { label: 'Human review', cost: 0, latency: 600, desc: 'A person approves or edits before continuing.' },
  eval: { label: 'Eval / check', cost: 0.3, latency: 1, desc: 'Schema validation, rule check or LLM-judge gate.' },
  action: { label: 'External action', cost: 0, latency: 1, desc: 'Sends email, writes to a system, spends money. Hard to undo.' },
  output: { label: 'Output', cost: 0, latency: 0, desc: 'Result shown or stored.' },
};

export interface Analysis {
  llmCalls: number;
  relCost: number;
  autoLatency: number;
  kind: 'Deterministic pipeline' | 'LLM workflow' | 'Agent';
  warnings: string[];
}

export function analyse(nodes: NodeKind[]): Analysis {
  const warnings: string[] = [];
  const llmCalls = nodes.filter((n) => n === 'llm' || n === 'router').length + nodes.filter((n) => n === 'loop').length * 6;
  const relCost = nodes.reduce((a, n) => a + NODE_INFO[n].cost, 0);
  const autoLatency = nodes.filter((n) => n !== 'human').reduce((a, n) => a + NODE_INFO[n].latency, 0);
  const kind = nodes.includes('loop') ? 'Agent' : nodes.some((n) => n === 'llm' || n === 'router') ? 'LLM workflow' : 'Deterministic pipeline';
  if (nodes[0] !== 'trigger') warnings.push('Start with a trigger so the entry point is explicit.');
  nodes.forEach((n, i) => {
    if (n === 'action') {
      const before = nodes.slice(0, i);
      if (!before.includes('human') && !before.includes('eval')) warnings.push(`External action at step ${i + 1} has no human review or check before it.`);
    }
  });
  if (nodes.includes('loop') && !nodes.includes('eval')) warnings.push('Agent loop without an eval or check: how will you know it did the right thing?');
  if (kind === 'Agent' && nodes.filter((n) => n === 'loop').length > 1) warnings.push('Several agent loops: consider one orchestrator with sub-tasks; coordination costs multiply.');
  if (nodes.filter((n) => n === 'llm').length >= 4 && !nodes.includes('eval')) warnings.push('Long chain of LLM calls with no check: errors compound at every step.');
  if (nodes[nodes.length - 1] !== 'output' && nodes[nodes.length - 1] !== 'action') warnings.push('End with an output or action.');
  return { llmCalls, relCost: Number(relCost.toFixed(1)), autoLatency, kind, warnings };
}
