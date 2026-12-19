import type { GlossaryTerm } from './types';

export const GLOSSARY: GlossaryTerm[] = [
  {
    "term": "Token",
    "def": "A sub-word unit of text that models read and write; roughly 4 characters of English.",
    "chapter": "a1"
  },
  {
    "term": "Context window",
    "def": "Maximum tokens (input plus output) one model call can hold.",
    "chapter": "a1"
  },
  {
    "term": "Logits",
    "def": "Raw scores the model assigns to every possible next token before softmax.",
    "chapter": "a1"
  },
  {
    "term": "Softmax",
    "def": "Function turning logits into probabilities that sum to 1.",
    "chapter": "a1"
  },
  {
    "term": "Temperature",
    "def": "Sampling setting that sharpens (low) or flattens (high) the next-token distribution.",
    "chapter": "a1"
  },
  {
    "term": "Top-p (nucleus sampling)",
    "def": "Sample only from the smallest set of tokens whose probabilities sum to p.",
    "chapter": "a1"
  },
  {
    "term": "Top-k",
    "def": "Sample only from the k most likely tokens.",
    "chapter": "a1"
  },
  {
    "term": "Stop reason",
    "def": "Why generation ended: end of turn, max_tokens, stop sequence or tool use.",
    "chapter": "a1"
  },
  {
    "term": "Time to first token (TTFT)",
    "def": "Delay before the first output token arrives; grows with input length.",
    "chapter": "a1"
  },
  {
    "term": "Prefill",
    "def": "Parallel processing of all input tokens before generation starts.",
    "chapter": "a1"
  },
  {
    "term": "Decode",
    "def": "Token-by-token generation phase after prefill.",
    "chapter": "a1"
  },
  {
    "term": "KV cache",
    "def": "Stored internal state of processed tokens, reused during generation and by prompt caching.",
    "chapter": "a1"
  },
  {
    "term": "Context engineering",
    "def": "Designing everything the model sees: instructions, data, examples, tools and history.",
    "chapter": "a2"
  },
  {
    "term": "System prompt",
    "def": "Durable instructions that set role and rules for a conversation or product.",
    "chapter": "a2"
  },
  {
    "term": "Few-shot prompting",
    "def": "Including a few worked examples in the prompt to show the desired pattern.",
    "chapter": "a2"
  },
  {
    "term": "Delimiters",
    "def": "Markers such as XML tags that separate instructions from data in a prompt.",
    "chapter": "a2"
  },
  {
    "term": "Lost in the middle",
    "def": "Tendency of models to recall information at the start and end of long contexts better than the middle.",
    "chapter": "a2"
  },
  {
    "term": "Needle-in-a-haystack test",
    "def": "Placing a known fact at varying depths in long context to test recall.",
    "chapter": "a2"
  },
  {
    "term": "Chain of thought",
    "def": "Prompting a model to reason step by step before answering.",
    "chapter": "a2"
  },
  {
    "term": "Reasoning model",
    "def": "A model trained to think at length before answering; better for hard problems, slower and costlier.",
    "chapter": "a2"
  },
  {
    "term": "Structured outputs",
    "def": "API feature that constrains model output to a JSON Schema.",
    "chapter": "a3"
  },
  {
    "term": "JSON Schema",
    "def": "A standard vocabulary for describing the shape and types of JSON data.",
    "chapter": "a3"
  },
  {
    "term": "Tool use (function calling)",
    "def": "The model requests that your code run a named function with typed arguments.",
    "chapter": "a3"
  },
  {
    "term": "Tool result",
    "def": "The output of an executed tool, sent back to the model to continue.",
    "chapter": "a3"
  },
  {
    "term": "Enum",
    "def": "A field restricted to a fixed set of allowed values.",
    "chapter": "a3"
  },
  {
    "term": "RAG",
    "def": "Retrieval-augmented generation: fetch relevant passages and put them in the prompt.",
    "chapter": "a4"
  },
  {
    "term": "Embedding",
    "def": "A vector representing the meaning of text; similar meanings point in similar directions.",
    "chapter": "a4"
  },
  {
    "term": "Cosine similarity",
    "def": "Similarity measure equal to the cosine of the angle between two vectors.",
    "chapter": "a4"
  },
  {
    "term": "Chunking",
    "def": "Splitting documents into passages for indexing and retrieval.",
    "chapter": "a4"
  },
  {
    "term": "Chunk overlap",
    "def": "Shared characters between neighbouring chunks so facts are not cut in half.",
    "chapter": "a4"
  },
  {
    "term": "Vector index",
    "def": "A database structure for fast nearest-neighbour search over embeddings.",
    "chapter": "a4"
  },
  {
    "term": "BM25",
    "def": "A classic keyword-ranking algorithm; strong on exact terms and identifiers.",
    "chapter": "a4"
  },
  {
    "term": "Hybrid search",
    "def": "Combining vector similarity and keyword search rankings.",
    "chapter": "a4"
  },
  {
    "term": "Reranker",
    "def": "A model that re-scores retrieved candidates against the query to improve ordering.",
    "chapter": "a4"
  },
  {
    "term": "Top-k retrieval",
    "def": "Returning the k most similar chunks for a query.",
    "chapter": "a4"
  },
  {
    "term": "Grounding",
    "def": "Making answers depend on supplied sources rather than model memory.",
    "chapter": "a4"
  },
  {
    "term": "Citation faithfulness",
    "def": "Whether a cited source actually supports the claim it is attached to.",
    "chapter": "a4"
  },
  {
    "term": "pgvector",
    "def": "PostgreSQL extension for storing and searching vectors.",
    "chapter": "a4"
  },
  {
    "term": "Agent",
    "def": "An LLM using tools in a loop, choosing its next step from observations until a stop condition.",
    "chapter": "a5"
  },
  {
    "term": "Workflow",
    "def": "A predefined sequence of LLM calls and code with a fixed path.",
    "chapter": "a5"
  },
  {
    "term": "Prompt chaining",
    "def": "Feeding one LLM call's output into the next, with checks between.",
    "chapter": "a5"
  },
  {
    "term": "Routing",
    "def": "Classifying an input and sending it to a specialised prompt or model.",
    "chapter": "a5"
  },
  {
    "term": "Orchestrator-workers",
    "def": "A lead model splits a task into subtasks handled by worker calls.",
    "chapter": "a5"
  },
  {
    "term": "Evaluator-optimiser",
    "def": "One call drafts and another critiques, looping a bounded number of times.",
    "chapter": "a5"
  },
  {
    "term": "ReAct",
    "def": "Pattern interleaving reasoning steps with tool actions and observations.",
    "chapter": "a5"
  },
  {
    "term": "Stop condition",
    "def": "Rule that ends an agent loop: goal met, step or cost budget, time limit.",
    "chapter": "a5"
  },
  {
    "term": "Human in the loop",
    "def": "A person approves or edits at defined points, typically before irreversible actions.",
    "chapter": "a5"
  },
  {
    "term": "Agent memory",
    "def": "External storage an agent reads and writes, retrieved into context when relevant.",
    "chapter": "a5"
  },
  {
    "term": "MCP",
    "def": "Model Context Protocol: open standard connecting AI hosts to tools and data servers.",
    "chapter": "a6"
  },
  {
    "term": "MCP host",
    "def": "The application the user runs that contains MCP clients.",
    "chapter": "a6"
  },
  {
    "term": "MCP client",
    "def": "A connection inside a host speaking to exactly one MCP server.",
    "chapter": "a6"
  },
  {
    "term": "MCP server",
    "def": "A program exposing a system through tools, resources and prompts.",
    "chapter": "a6"
  },
  {
    "term": "MCP resource",
    "def": "Read-only data an MCP server offers for the app to attach as context.",
    "chapter": "a6"
  },
  {
    "term": "JSON-RPC 2.0",
    "def": "Lightweight remote procedure call protocol used for MCP messages.",
    "chapter": "a6"
  },
  {
    "term": "stdio transport",
    "def": "MCP transport where the host runs the server as a local process.",
    "chapter": "a6"
  },
  {
    "term": "Streamable HTTP",
    "def": "MCP transport for remote servers over HTTP.",
    "chapter": "a6"
  },
  {
    "term": "Tool poisoning",
    "def": "Hiding malicious instructions inside tool descriptions or metadata.",
    "chapter": "a6"
  },
  {
    "term": "Sampling (MCP)",
    "def": "Capability letting a server ask the host's model to generate text.",
    "chapter": "a6"
  },
  {
    "term": "Subagent",
    "def": "A separate model instance given a scoped subtask and its own context.",
    "chapter": "a7"
  },
  {
    "term": "Handoff",
    "def": "Passing a conversation from one agent to a more specialised one.",
    "chapter": "a7"
  },
  {
    "term": "Context isolation",
    "def": "Keeping each subagent's exploration in its own context window.",
    "chapter": "a7"
  },
  {
    "term": "Eval",
    "def": "A fixed test set, a definition of good output, and a grader.",
    "chapter": "a8"
  },
  {
    "term": "Golden set",
    "def": "A curated set of inputs with known-good outputs used for evaluation.",
    "chapter": "a8"
  },
  {
    "term": "LLM-as-judge",
    "def": "Using a model to grade outputs against a rubric.",
    "chapter": "a8"
  },
  {
    "term": "Position bias",
    "def": "Judge preference for the answer shown first.",
    "chapter": "a8"
  },
  {
    "term": "Verbosity bias",
    "def": "Judge preference for longer answers.",
    "chapter": "a8"
  },
  {
    "term": "Wilson interval",
    "def": "Confidence interval for a pass rate that behaves well for small samples.",
    "chapter": "a8"
  },
  {
    "term": "McNemar test",
    "def": "Paired test comparing two versions on the same cases using only disagreements.",
    "chapter": "a8"
  },
  {
    "term": "Regression test",
    "def": "A test added after a bug so it cannot silently return.",
    "chapter": "a8"
  },
  {
    "term": "Hallucination",
    "def": "Fluent output that is false or unsupported by the provided sources.",
    "chapter": "a9"
  },
  {
    "term": "Prompt injection",
    "def": "Instructions in input or processed content that hijack model behaviour.",
    "chapter": "a9"
  },
  {
    "term": "Indirect prompt injection",
    "def": "Injection hidden in documents, web pages or tool results the system reads.",
    "chapter": "a9"
  },
  {
    "term": "Jailbreak",
    "def": "Input crafted to bypass a model's safety behaviour.",
    "chapter": "a9"
  },
  {
    "term": "Data exfiltration",
    "def": "Leaking private data out of a system, e.g. via crafted URLs.",
    "chapter": "a9"
  },
  {
    "term": "Lethal trifecta",
    "def": "Private data + untrusted content + external communication in one agent: an exfiltration risk.",
    "chapter": "a9"
  },
  {
    "term": "Least privilege",
    "def": "Granting only the permissions a task needs.",
    "chapter": "a9"
  },
  {
    "term": "Excessive agency",
    "def": "Giving an LLM system more tools or permissions than its task requires.",
    "chapter": "a9"
  },
  {
    "term": "Prompt caching",
    "def": "Reusing processed identical prompt prefixes at a discount and lower latency.",
    "chapter": "a10"
  },
  {
    "term": "Batch API",
    "def": "Asynchronous bulk processing at a discount, results within hours.",
    "chapter": "a10"
  },
  {
    "term": "Model routing",
    "def": "Sending each request to the cheapest model that handles it well.",
    "chapter": "a10"
  },
  {
    "term": "Streaming",
    "def": "Sending tokens to the user as they are generated.",
    "chapter": "a10"
  },
  {
    "term": "Fine-tuning",
    "def": "Further training a model on examples to shape behaviour or format.",
    "chapter": "a11"
  },
  {
    "term": "Open-weight model",
    "def": "A model whose weights are published so you can run it yourself.",
    "chapter": "a11"
  },
  {
    "term": "Design decision record",
    "def": "Short document capturing context, options, decision and revisit triggers.",
    "chapter": "a11"
  },
  {
    "term": "Project (Claude/ChatGPT)",
    "def": "Workspace whose instructions and files apply to every chat inside it.",
    "chapter": "b1"
  },
  {
    "term": "Artifact",
    "def": "A standalone output in Claude shown beside the chat and iterated on.",
    "chapter": "b1"
  },
  {
    "term": "Skill",
    "def": "Packaged instructions (and optional scripts) loaded when a task needs them.",
    "chapter": "b1"
  },
  {
    "term": "Connector",
    "def": "An integration letting a chat assistant search or act in another service.",
    "chapter": "b1"
  },
  {
    "term": "Claude Code",
    "def": "Anthropic's agentic coding tool working directly in a repository.",
    "chapter": "b1"
  },
  {
    "term": "Custom GPT",
    "def": "A configured, shareable ChatGPT assistant with instructions and knowledge.",
    "chapter": "b2"
  },
  {
    "term": "Deep research",
    "def": "Multi-step web research mode producing a cited report.",
    "chapter": "b2"
  },
  {
    "term": "Agent mode",
    "def": "ChatGPT operating a browser and tools for multi-step tasks.",
    "chapter": "b2"
  },
  {
    "term": "Codex",
    "def": "OpenAI's coding agent for repository tasks.",
    "chapter": "b2"
  },
  {
    "term": "Gem",
    "def": "A reusable configured assistant in Gemini.",
    "chapter": "b3"
  },
  {
    "term": "Gemini Notebook",
    "def": "Google's source-grounded notebook product, formerly NotebookLM (renamed July 2026).",
    "chapter": "b3"
  },
  {
    "term": "Copilot Studio",
    "def": "Microsoft tool for building custom Copilot agents.",
    "chapter": "b4"
  },
  {
    "term": "Tenant",
    "def": "An organisation's isolated Microsoft 365 environment and data boundary.",
    "chapter": "b4"
  },
  {
    "term": "CLAUDE.md / AGENTS.md",
    "def": "Repository instruction files that give coding agents project context.",
    "chapter": "b5"
  },
  {
    "term": "Routing card",
    "def": "Personal one-page map of which AI tool to use for which job and data class.",
    "chapter": "b6"
  },
  {
    "term": "Vanity metric",
    "def": "A number that looks good but does not track value, e.g. prompts sent.",
    "chapter": "c1"
  },
  {
    "term": "Gross margin",
    "def": "(Revenue minus cost of goods sold) divided by revenue.",
    "chapter": "c3"
  },
  {
    "term": "Provider abstraction",
    "def": "Code layer that lets you switch model vendors without rewriting the app.",
    "chapter": "c3"
  },
  {
    "term": "EU AI Act",
    "def": "EU regulation (2024/1689) setting risk-based obligations for AI systems.",
    "chapter": "c3"
  },
  {
    "term": "Rule-based automation",
    "def": "Software whose rules engineers wrote by hand. Exact and auditable; only knows the rules someone wrote.",
    "chapter": "a1"
  },
  {
    "term": "Weights (parameters)",
    "def": "The learned numbers inside a model, frozen at run time. Training changes them; prompts never do.",
    "chapter": "a1"
  },
  {
    "term": "Agent harness",
    "def": "The runtime around an agent: loop, tools, context, state, sandbox, permissions, hooks, budgets and logging. Claude Code and Codex are harnesses.",
    "chapter": "a5"
  },
  {
    "term": "Headless agent",
    "def": "An agent started by a script or CI job that returns output and exits, e.g. claude -p or codex exec.",
    "chapter": "a5"
  },
  {
    "term": "Background agent",
    "def": "An agent running unattended in its own cloud environment that returns a diff or pull request.",
    "chapter": "a5"
  },
  {
    "term": "Compaction",
    "def": "Summarising older conversation history so a long task fits the context window. Keeps the gist, loses detail.",
    "chapter": "a2"
  },
  {
    "term": "Context pollution",
    "def": "Irrelevant, stale or contradictory material in the context that costs tokens and misleads the model.",
    "chapter": "a2"
  },
  {
    "term": "Instruction hierarchy",
    "def": "Intended priority of system over user instructions, and both over text inside documents or tool output.",
    "chapter": "a2"
  },
  {
    "term": "Scratchpad / progress file",
    "def": "Notes an agent writes to itself during a task, so progress survives compaction.",
    "chapter": "a2"
  },
  {
    "term": "Skill (SKILL.md)",
    "def": "A folder of packaged know-how (instructions, scripts, references) loaded when a task matches. Open spec at agentskills.io.",
    "chapter": "a6"
  },
  {
    "term": "Progressive disclosure",
    "def": "Keeping only short skill descriptions in context and loading full instructions when a task matches.",
    "chapter": "a6"
  },
  {
    "term": "Hook",
    "def": "Deterministic code a harness runs on lifecycle events; a pre-tool hook can block a call whatever the model intended.",
    "chapter": "a6"
  },
  {
    "term": "Plugin",
    "def": "An installable bundle of skills, commands, subagents, hooks and MCP server definitions.",
    "chapter": "a6"
  },
  {
    "term": "AGENTS.md",
    "def": "An open-format instructions file for coding agents, loaded every session; Claude Code uses CLAUDE.md for the same role.",
    "chapter": "a6"
  },
  {
    "term": "Computer use",
    "def": "An agent operating a GUI through screenshots and mouse/keyboard actions. Last resort; run in an isolated VM.",
    "chapter": "a7"
  },
  {
    "term": "Browser use",
    "def": "An agent operating web pages, often through page structure rather than pixels.",
    "chapter": "a7"
  },
  {
    "term": "Gradient descent",
    "def": "Moving every weight a small step against the gradient of the loss; the learning rate sets the step.",
    "chapter": "a11"
  },
  {
    "term": "Overfitting",
    "def": "Training loss keeps falling while validation loss rises: memorising samples instead of learning the pattern.",
    "chapter": "a11"
  },
  {
    "term": "QLoRA",
    "def": "LoRA training with the frozen base model stored in 4-bit, cutting GPU memory.",
    "chapter": "a11"
  },
  {
    "term": "DPO",
    "def": "Direct Preference Optimization: training on preferred/rejected answer pairs without a separate reward model.",
    "chapter": "a11"
  }
];
