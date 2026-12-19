import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import type { InteractiveId } from '../content/types';

const L = (f: () => Promise<{ default: ComponentType }>) => lazy(f);
const pick = <M extends Record<string, unknown>>(p: Promise<M>, k: keyof M) => p.then((m) => ({ default: m[k] as ComponentType }));

export const INTERACTIVES: Record<InteractiveId, { name: string; type: number; C: LazyExoticComponent<ComponentType> }> = {
  'sampling-sim': { name: 'Sampling simulation', type: 2, C: L(() => import('./SamplingSim')) },
  'token-cost': { name: 'Token and cost counter', type: 3, C: L(() => pick(import('./calculators'), 'TokenCost')) },
  'cost-latency': { name: 'Cost and latency optimiser', type: 3, C: L(() => pick(import('./calculators'), 'CostLatency')) },
  'subscription-value': { name: 'Subscription value check', type: 3, C: L(() => pick(import('./calculators'), 'SubscriptionValue')) },
  'unit-economics': { name: 'AI unit economics', type: 3, C: L(() => pick(import('./calculators'), 'UnitEconomics')) },
  'request-lifecycle': { name: 'Anatomy of an LLM call', type: 6, C: L(() => pick(import('./walkthroughs'), 'RequestLifecycle')) },
  'tool-loop': { name: 'Tool-use loop', type: 6, C: L(() => pick(import('./walkthroughs'), 'ToolLoop')) },
  'rag-pipeline': { name: 'RAG pipeline', type: 6, C: L(() => pick(import('./walkthroughs'), 'RagPipeline')) },
  'mcp-handshake': { name: 'MCP session', type: 6, C: L(() => pick(import('./walkthroughs'), 'McpHandshake')) },
  'lost-in-middle': { name: 'Lost in the middle', type: 1, C: L(() => pick(import('./stories'), 'LostInMiddle')) },
  'agent-story': { name: 'Agent at work', type: 1, C: L(() => pick(import('./stories'), 'AgentStory')) },
  'schema-builder': { name: 'Schema builder', type: 7, C: L(() => pick(import('./builders'), 'SchemaBuilder')) },
  'workflow-builder': { name: 'Workflow builder', type: 7, C: L(() => pick(import('./builders'), 'WorkflowBuilder')) },
  'embedding-3d': { name: '3D embedding space', type: 4, C: L(() => pick(import('./three'), 'Embedding3D')) },
  'mcp-3d': { name: 'MCP exploded view', type: 4, C: L(() => pick(import('./three'), 'Mcp3D')) },
  'eval-playground': { name: 'Eval playground', type: 8, C: L(() => pick(import('./evals'), 'EvalPlayground')) },
  'judge-bias': { name: 'LLM-judge bias', type: 2, C: L(() => pick(import('./evals'), 'JudgeBias')) },
  'chunk-recall': { name: 'Chunk size vs recall', type: 2, C: L(() => pick(import('./evals'), 'ChunkRecall')) },
  'injection-sim': { name: 'Prompt injection sim', type: 5, C: L(() => import('./InjectionSim')) },
  'pattern-matrix': { name: 'Agent architecture matrix', type: 10, C: L(() => pick(import('./matrices'), 'PatternMatrix')) },
  'model-matrix': { name: 'Prompt vs RAG vs fine-tune', type: 10, C: L(() => pick(import('./matrices'), 'ModelMatrix')) },
  'platform-matrix': { name: 'Platform router matrix', type: 10, C: L(() => pick(import('./matrices'), 'PlatformMatrix')) },
  'prompt-sandbox': { name: 'Prompt sandbox', type: 9, C: L(() => import('./PromptSandbox')) },
};

export const TYPE_NAMES: Record<number, string> = {
  1: 'Animated scenario', 2: 'Parameter simulation', 3: 'Calculator', 4: '3D model', 5: 'Attack simulation',
  6: 'Walkthrough', 7: 'Drag-and-drop builder', 8: 'Data playground', 9: 'Sandbox', 10: 'Decision matrix',
};

export function Interactive({ id }: { id: InteractiveId }) {
  const entry = INTERACTIVES[id];
  if (!entry) return null;
  const C = entry.C;
  return (
    <Suspense fallback={<div className="my-6 h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />}>
      <C />
    </Suspense>
  );
}
