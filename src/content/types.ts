export type InteractiveId =
  | 'sampling-sim'
  | 'token-cost'
  | 'request-lifecycle'
  | 'lost-in-middle'
  | 'prompt-sandbox'
  | 'tool-loop'
  | 'schema-builder'
  | 'chunk-recall'
  | 'embedding-3d'
  | 'rag-pipeline'
  | 'agent-story'
  | 'workflow-builder'
  | 'architecture-lab'
  | 'mcp-3d'
  | 'mcp-handshake'
  | 'pattern-matrix'
  | 'eval-playground'
  | 'judge-bias'
  | 'injection-sim'
  | 'cost-latency'
  | 'model-matrix'
  | 'platform-matrix'
  | 'subscription-value'
  | 'unit-economics'
  | 'memory-3d'
  | 'approach-matrix'
  | 'interfaces-walkthrough'
  | 'context-budget'
  | 'compaction-sim'
  | 'extension-sorter'
  | 'skill-disclosure'
  | 'harness-sim'
  | 'integration-ladder'
  | 'gradient-descent'
  | 'lora-calc';

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'eq'; tex: string; caption?: string }
  | { type: 'callout'; kind: 'tip' | 'warn' | 'fact'; text: string }
  | { type: 'example'; title: string; steps: string[] }
  | { type: 'interactive'; id: InteractiveId }
  | { type: 'code'; lang: string; code: string };

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Lab {
  title: string;
  goal: string;
  steps: string[];
  /** Prompt handed to Claude / ChatGPT / Gemini / Copilot via the "Open in" buttons. */
  prompt: string;
  deliverable: string;
}

export type TrackId = 'A' | 'B' | 'C' | 'D';

export interface Chapter {
  id: string; // e.g. "a1"
  track: TrackId;
  week: number;
  title: string;
  summary: string;
  minutes: number;
  objectives: string[];
  blocks: Block[];
  quiz: QuizQuestion[];
  lab: Lab;
  sources: { label: string; url: string }[];
  /** Platform facts change fast: chapters with dated facts carry an as-of date. */
  asOf?: string;
  /**
   * Set on a module built from several source chapters: each part's id and title, the index of its
   * first block and first quiz question, and its lab (the first part's lab is \`lab\`).
   */
  parts?: ChapterPart[];
}

export interface ChapterPart {
  id: string;
  title: string;
  blockStart: number;
  quizStart: number;
  lab: Lab;
}

export interface GlossaryTerm {
  term: string;
  def: string;
  chapter: string;
}

export const TRACKS: Record<TrackId, { name: string; blurb: string; weeks: string }> = {
  A: { name: 'Architect', blurb: 'How LLM systems are built, chosen, measured and paid for.', weeks: 'Weeks 1 to 6' },
  B: { name: 'Operator', blurb: 'Expert use of each platform you pay for, and which one fits which job.', weeks: 'Weeks 7 to 10' },
  C: { name: 'Multiplier', blurb: 'Turn skill into team playbooks, teaching and startup assets.', weeks: 'Weeks 11 to 12' },
  D: { name: 'Specialist', blurb: 'Inside the models, advanced retrieval, frameworks, operations, governance and control of AI tools.', weeks: 'Weeks 13 to 17' },
};
