import type { TrackId } from './types';

/** The self-paced AI Academy: every chapter is one module, grouped into stages in teaching order. New modules go at the end, because the recorded videos say module numbers aloud. */
export type StageId = 'foundations' | 'applied' | 'leadership' | 'specialist';

export interface Stage {
  id: StageId;
  n: 1 | 2 | 3 | 4;
  code: 'F' | 'A' | 'L' | 'S';
  name: string;
  blurb: string;
  outcome: string;
  learn: string[];
  /** chapter ids in teaching order */
  modules: string[];
  /** illustration to reuse */
  art: TrackId;
}

export const STAGES: Stage[] = [
  {
    id: 'foundations', n: 1, code: 'F', name: 'Foundations',
    blurb: 'How a model call really works, how to feed it context, and how to use each major assistant at expert level.',
    outcome: 'You can explain tokens, context and sampling, and pick and drive the right assistant for a task.',
    learn: ['What an LLM call is: tokens, context window, sampling, stop reasons', 'Context engineering, memory and token budgets', 'Claude, ChatGPT, Gemini and Notebook, Microsoft 365 Copilot', 'Structured outputs and tool calls: the bridge to building'],
    modules: ['a1', 'a2', 'b1', 'b2', 'b3', 'b4', 'a3'],
    art: 'B',
  },
  {
    id: 'applied', n: 2, code: 'A', name: 'Applied Systems',
    blurb: 'Build working AI systems: retrieval, agents and their harness, MCP and skills, coding agents, evals, security, cost.',
    outcome: 'You can build, measure, secure and cost an AI system that does real work.',
    learn: ['RAG, agents and harness engineering', 'MCP, skills, plugins, hooks and coding agents', 'Workflows and multi-agent patterns', 'Evals, failure modes, security, cost and latency'],
    modules: ['a4', 'a5', 'a6', 'b5', 'a7', 'a8', 'a9', 'a10'],
    art: 'A',
  },
  {
    id: 'leadership', n: 3, code: 'L', name: 'Architecture & Leadership',
    blurb: 'Choose the right lever, defend an architecture, and multiply AI across a team, a classroom and a startup.',
    outcome: 'You can lead AI adoption: design decisions, a reviewed capstone, a team playbook and a personal operating system.',
    learn: ['A routing card for your platforms', 'Prompt, RAG, tools or training: choosing the lever', 'Capstone architecture review', 'AI for a team, for teaching and for a startup'],
    modules: ['b6', 'a11', 'a12', 'c1', 'c2', 'c3', 'c4'],
    art: 'C',
  },
  {
    id: 'specialist', n: 4, code: 'S', name: 'Specialist Topics',
    blurb: 'Go deeper: what is inside a model, advanced retrieval, frameworks, operations, governance, and full control of an AI tool.',
    outcome: 'You can explain how models work inside, run and operate AI systems responsibly, and teach and control a tool such as Claude.',
    learn: ['Transformers, reasoning models, multimodal and voice', 'Local models, vector databases, GraphRAG and agentic RAG', 'LangChain, LangGraph, agent frameworks and A2A', 'LLMOps, responsible AI, and controlling Claude and its environments'],
    modules: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9'],
    art: 'D',
  },
];

export const MODULE_ORDER: string[] = STAGES.flatMap((s) => s.modules);
export const moduleNo = (id: string): number => MODULE_ORDER.indexOf(id) + 1;
export const stageOf = (id: string): Stage | undefined => STAGES.find((s) => s.modules.includes(id));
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
