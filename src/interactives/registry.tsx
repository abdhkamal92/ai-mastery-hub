import { lazy, Suspense, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { clearWidgetState, WidgetScope } from './widgetState';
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
  'architecture-lab': { name: 'Architecture lab', type: 7, C: L(() => import('./ArchLab')) },
  'embedding-3d': { name: '3D embedding space', type: 4, C: L(() => pick(import('./three'), 'Embedding3D')) },
  'mcp-3d': { name: 'MCP exploded view', type: 4, C: L(() => pick(import('./three'), 'Mcp3D')) },
  'eval-playground': { name: 'Eval playground', type: 8, C: L(() => pick(import('./evals'), 'EvalPlayground')) },
  'judge-bias': { name: 'LLM-judge bias', type: 2, C: L(() => pick(import('./evals'), 'JudgeBias')) },
  'chunk-recall': { name: 'Chunk size vs recall', type: 2, C: L(() => pick(import('./evals'), 'ChunkRecall')) },
  'injection-sim': { name: 'Prompt injection sim', type: 5, C: L(() => import('./InjectionSim')) },
  'pattern-matrix': { name: 'Agent architecture matrix', type: 10, C: L(() => pick(import('./matrices'), 'PatternMatrix')) },
  'model-matrix': { name: 'Prompt vs RAG vs fine-tune', type: 10, C: L(() => pick(import('./matrices'), 'ModelMatrix')) },
  'platform-matrix': { name: 'Platform router matrix', type: 10, C: L(() => pick(import('./matrices'), 'PlatformMatrix')) },
  'memory-3d': { name: 'Memory layers in 3D', type: 4, C: L(() => pick(import('./three'), 'Memory3D')) },
  'approach-matrix': { name: 'Automation, ML, GenAI or agent?', type: 10, C: L(() => pick(import('./stack'), 'ApproachMatrix')) },
  'interfaces-walkthrough': { name: 'One task, five interfaces', type: 6, C: L(() => pick(import('./stack'), 'InterfacesWalkthrough')) },
  'context-budget': { name: 'Context budget and caching', type: 2, C: L(() => pick(import('./stack'), 'ContextBudget')) },
  'compaction-sim': { name: 'Compaction drops a constraint', type: 5, C: L(() => pick(import('./stack'), 'CompactionSim')) },
  'extension-sorter': { name: 'Sort the agent toolbox', type: 7, C: L(() => pick(import('./stack'), 'ExtensionSorter')) },
  'skill-disclosure': { name: 'How skills load', type: 1, C: L(() => pick(import('./stack'), 'SkillDisclosure')) },
  'harness-sim': { name: 'Same model, different harness', type: 5, C: L(() => pick(import('./stack'), 'HarnessSim')) },
  'integration-ladder': { name: 'Integration ladder', type: 10, C: L(() => pick(import('./stack'), 'IntegrationLadder')) },
  'gradient-descent': { name: 'Training one weight', type: 2, C: L(() => pick(import('./stack'), 'GradientDescent')) },
  'lora-calc': { name: 'LoRA and VRAM calculator', type: 3, C: L(() => pick(import('./stack'), 'LoraCalc')) },
  'prompt-sandbox': { name: 'Prompt sandbox', type: 9, C: L(() => import('./PromptSandbox')) },
};

export const TYPE_NAMES: Record<number, string> = {
  1: 'Animated scenario', 2: 'Parameter simulation', 3: 'Calculator', 4: '3D model', 5: 'Attack simulation',
  6: 'Walkthrough', 7: 'Drag-and-drop builder', 8: 'Data playground', 9: 'Sandbox', 10: 'Decision matrix',
};

const PredictCard = lazy(() => import('./LearnLayer').then((m) => ({ default: m.PredictCard })));
const ChallengeCard = lazy(() => import('./LearnLayer').then((m) => ({ default: m.ChallengeCard })));

/** An interactive wrapped in its learning layer: predict first, the widget (state saved per id), then three challenges. */
export function Interactive({ id }: { id: InteractiveId }) {
  const [gen, setGen] = useState(0);
  const entry = INTERACTIVES[id];
  if (!entry) return null;
  const C = entry.C;
  return (
    <WidgetScope.Provider value={id}>
      <Suspense fallback={null}>
        <PredictCard key={'p' + id} id={id} />
      </Suspense>
      <Suspense fallback={<div className="my-6 h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />}>
        <C key={id + gen} />
      </Suspense>
      <Suspense fallback={null}>
        <ChallengeCard key={'c' + id + gen} id={id} onReset={() => { clearWidgetState(id); setGen((g) => g + 1); }} />
      </Suspense>
    </WidgetScope.Provider>
  );
}
