import type { TrackId } from './types';
import { moduleOf } from './modules';

/** The self-paced AI Academy: 16 modules (each one or more source chapters) grouped into 4 stages in teaching order. The videos never say a module number aloud, so modules can be reordered freely. */
export type StageId = 'foundations' | 'applied' | 'operations' | 'leadership';

export interface Stage {
  id: StageId;
  n: 1 | 2 | 3 | 4;
  code: 'F' | 'A' | 'O' | 'L';
  name: string;
  blurb: string;
  outcome: string;
  learn: string[];
  /** module ids in teaching order (see ./modules.ts for the chapters inside each) */
  modules: string[];
  /** illustration to reuse */
  art: TrackId;
}

export const STAGES: Stage[] = [
  {
    id: 'foundations', n: 1, code: 'F', name: 'Foundations & expert use',
    blurb: 'How a model call works, inside and out, how to feed it context, and how to drive each major assistant at expert level.',
    outcome: 'You can explain tokens, context, sampling and attention, and pick and drive the right assistant for a task.',
    learn: ['What an LLM call is, and what happens inside the model', 'Prompting, context budgets, memory and reasoning models', 'Claude, ChatGPT, Gemini, Copilot and multimodal, with one routing card', 'Structured outputs and tool calls: the bridge to building'],
    modules: ['a1', 'a2', 'b1', 'b3', 'a3'],
    art: 'B',
  },
  {
    id: 'applied', n: 2, code: 'A', name: 'Building AI systems',
    blurb: 'Build working AI systems: retrieval, agents and their harness, MCP and skills, workflows and frameworks, and coding agents.',
    outcome: 'You can build an AI system that retrieves, acts and integrates, and keep a coding agent under control.',
    learn: ['Retrieval, from basic to agentic RAG', 'Agents and harness engineering', 'MCP, skills, plugins and hooks', 'Workflows, multi-agent, frameworks and coding agents'],
    modules: ['a4', 'a5', 'a6', 'a7', 'b5'],
    art: 'A',
  },
  {
    id: 'operations', n: 3, code: 'O', name: 'Quality, safety & operations',
    blurb: 'Prove a system works, keep it safe and governed, and run it at a cost and speed you can defend.',
    outcome: 'You can measure, secure, monitor and cost an AI system after launch.',
    learn: ['Evals, graders and LLMOps', 'Hallucination, prompt injection, governance and red teaming', 'Caching, routing, latency and local models'],
    modules: ['a8', 'a9', 'a10'],
    art: 'D',
  },
  {
    id: 'leadership', n: 4, code: 'L', name: 'Architecture & leadership',
    blurb: 'Choose the right lever, defend an architecture, and multiply AI across a team, a classroom and a startup.',
    outcome: 'You can lead AI adoption: design decisions, a reviewed capstone, a team playbook and a personal operating system.',
    learn: ['Prompt, RAG, tools or training: choosing the lever', 'Capstone architecture review', 'AI for a team and for teaching', 'AI in a startup and your AI operating system'],
    modules: ['a11', 'c1', 'c3'],
    art: 'C',
  },
];

export const MODULE_ORDER: string[] = STAGES.flatMap((s) => s.modules);
export const moduleNo = (id: string): number => MODULE_ORDER.indexOf(moduleOf(id)) + 1;
export const stageOf = (id: string): Stage | undefined => STAGES.find((s) => s.modules.includes(moduleOf(id)));
export const stageById = (id: string): Stage | undefined => STAGES.find((s) => s.id === id);

/** Assessment rules, shown to the learner word for word. */
export const RULES = {
  /** a module counts as complete when its best quiz score reaches this share */
  moduleQuizPass: 0.7,
  /** questions drawn from each module's quiz bank for the stage exam */
  examPerModule: 2,
  /** stage exam pass mark */
  examPass: 0.8,
} as const;
