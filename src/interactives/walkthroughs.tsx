import { motion } from 'framer-motion';
import { Code, Frame, Stepper } from './ui';

function Pipeline({ stages, active }: { stages: string[]; active: number }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5" aria-hidden>
      {stages.map((s, i) => (
        <div key={s} className="flex items-center gap-1.5">
          <motion.div
            animate={{ scale: i === active ? 1.06 : 1 }}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${i === active ? 'border-brand-600 bg-brand-600 text-white' : i < active ? 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-600/40 dark:bg-brand-600/20 dark:text-brand-100' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}
          >
            {s}
          </motion.div>
          {i < stages.length - 1 && <span className="text-slate-400">→</span>}
        </div>
      ))}
    </div>
  );
}

const LIFE = [
  { title: 'Assemble', body: 'Your app builds one request: system prompt, conversation history, retrieved documents, tool definitions and the new user message. Everything the model will "know" for this call must be in here. The model keeps no memory between calls.', code: `{\n  "model": "<model-id>",\n  "max_tokens": 1024,\n  "system": "You are a SerDes design reviewer...",\n  "messages": [\n    {"role": "user", "content": "Review this CTLE spec..."}\n  ]\n}` },
  { title: 'Tokenise', body: 'The text is split into tokens (sub-word pieces). Input tokens are what you pay for on the way in, and what fills the context window. Non-English text and code often use more tokens per word.', code: `"Review this CTLE spec"\n→ ["Review", " this", " CT", "LE", " spec"]   (illustrative split)` },
  { title: 'Prefill', body: 'The model processes all input tokens in parallel to build its internal state (the KV cache). This dominates time-to-first-token for long prompts. Prompt caching lets the provider reuse this work when the start of the prompt repeats.', code: `time_to_first_token ≈ f(input_tokens)  // grows with prompt length` },
  { title: 'Decode', body: 'The model now generates one token at a time. For each step it outputs a probability distribution, the sampler picks a token (temperature, top-p), and that token is appended to the input for the next step. Output tokens are slower and pricier than input tokens.', code: `loop:\n  p = model(context)          # distribution over vocabulary\n  tok = sample(p, temperature, top_p)\n  context += tok\n  if tok is stop or len == max_tokens: break` },
  { title: 'Stop', body: 'Generation ends for a reason, and your code should check it: natural end of turn, hitting max_tokens (truncated answer), a stop sequence, or a tool call request. Treat a truncated answer as a failure, not a result.', code: `"stop_reason": "end_turn" | "max_tokens" | "stop_sequence" | "tool_use"` },
  { title: 'Return usage', body: 'The response carries the text plus usage counts. Log them on every call: they are your cost, latency and capacity data, and the raw material for later optimisation.', code: `"usage": {\n  "input_tokens": 1830,\n  "output_tokens": 412,\n  "cache_read_input_tokens": 1500\n}` },
];

export function RequestLifecycle() {
  return (
    <Frame title="Anatomy of one LLM call" kind="Step-by-step walkthrough" note="Field names follow the Anthropic Messages API; OpenAI and Gemini use different names for the same ideas.">
      <Stepper steps={LIFE} render={(i) => (<><Pipeline stages={LIFE.map((s) => s.title)} active={i} /><Code code={LIFE[i].code} /></>)} />
    </Frame>
  );
}

const TOOL = [
  { title: 'Define tools', body: 'You describe each tool with a name, a plain-language description and a JSON Schema for its inputs. The description is a prompt: the model decides when to call the tool from it, so write it like documentation for a new engineer.', code: `tools: [{\n  "name": "get_eye_margin",\n  "description": "Return simulated eye height (mV) and width (UI) for a SerDes channel at a given data rate.",\n  "input_schema": {\n    "type": "object",\n    "properties": {\n      "channel_id": {"type": "string"},\n      "gbps": {"type": "number"}\n    },\n    "required": ["channel_id", "gbps"]\n  }\n}]` },
  { title: 'Model asks', body: 'The model does not run anything. It replies with a structured request to call a tool, and stops with stop_reason "tool_use".', code: `{"role": "assistant", "content": [\n  {"type": "text", "text": "I'll check channel C3 at 112 Gb/s."},\n  {"type": "tool_use", "id": "tu_01", "name": "get_eye_margin",\n   "input": {"channel_id": "C3", "gbps": 112}}\n], "stop_reason": "tool_use"}` },
  { title: 'Your code runs it', body: 'Your application validates the input, checks permissions, executes the tool and captures the result or the error. This is where security lives: the model only proposes, your code disposes.', code: `result = run_tool("get_eye_margin", {"channel_id": "C3", "gbps": 112})\n# validate args, enforce allowlist, time out, catch errors` },
  { title: 'Return result', body: 'You send the result back in a new user turn, linked by the tool_use id. Errors go back too, marked as errors, so the model can recover.', code: `{"role": "user", "content": [\n  {"type": "tool_result", "tool_use_id": "tu_01",\n   "content": "{\\"eye_height_mv\\": 18.5, \\"eye_width_ui\\": 0.21}"}\n]}` },
  { title: 'Model answers', body: 'The model reads the result and either calls another tool (the loop continues) or answers. An agent is this loop running until a stop condition, with the model choosing the next step.', code: `{"role": "assistant", "content": [{"type": "text",\n  "text": "C3 at 112 Gb/s has 18.5 mV eye height, below your 25 mV target..."}],\n "stop_reason": "end_turn"}` },
];

export function ToolLoop() {
  return (
    <Frame title="The tool-use loop" kind="Step-by-step walkthrough" note="Shape follows the Anthropic Messages API. OpenAI calls these function calls / tool_calls; Gemini calls them functionCall / functionResponse.">
      <Stepper steps={TOOL} render={(i) => (<><Pipeline stages={TOOL.map((s) => s.title)} active={i} /><Code code={TOOL[i].code} /></>)} />
    </Frame>
  );
}

const RAG = [
  { title: 'Ingest', body: 'Load documents and extract clean text with page numbers. Most RAG quality problems start here: scanned PDFs without OCR, tables flattened into nonsense, headers and footers repeated on every page.', fail: 'Garbage text in, confident garbage out.' },
  { title: 'Chunk', body: 'Split text into passages small enough to be specific but large enough to be self-contained. Overlap stops facts being cut in half. Structure-aware splitting (by heading or section) usually beats fixed sizes.', fail: 'Answer split across two chunks; neither retrieves.' },
  { title: 'Embed', body: 'Convert each chunk to a vector with an embedding model. Similar meaning lands close together. Use the same model for documents and queries, and re-embed everything if you change models.', fail: 'Mixing embedding models makes similarity meaningless.' },
  { title: 'Index', body: 'Store vectors with metadata (document, page, date, access rights) in a vector index. Metadata filters are how you enforce "only documents this user may see".', fail: 'No access metadata = data leaks between users.' },
  { title: 'Retrieve', body: 'Embed the question and fetch the top-k nearest chunks. Hybrid search adds keyword matching (BM25), which rescues exact part numbers, acronyms and names that embeddings blur.', fail: 'Part number "TX-112G-A3" missed by pure vector search.' },
  { title: 'Rerank', body: 'A reranker (cross-encoder or LLM) re-scores the top 20-50 candidates against the question and keeps the best 3-8. It costs latency but often gives the biggest quality jump per hour of work.', fail: 'Right chunk retrieved at rank 14, never shown to the model.' },
  { title: 'Generate', body: 'Put the chunks in the prompt with numbered sources and instruct the model to answer only from them and cite. Ask it to say "not in the sources" when that is true.', fail: 'Model fills gaps from its training data without saying so.' },
  { title: 'Evaluate', body: 'Measure retrieval (is the right chunk in the top-k?) separately from generation (is the answer faithful and complete?). Without this split you cannot tell which half to fix.', fail: 'Tuning prompts when retrieval was the real problem.' },
];

export function RagPipeline() {
  return (
    <Frame title="RAG pipeline, stage by stage" kind="Step-by-step walkthrough">
      <Stepper
        steps={RAG}
        render={(i) => (
          <>
            <Pipeline stages={RAG.map((s) => s.title)} active={i} />
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              <strong>Typical failure:</strong> {RAG[i].fail}
            </div>
          </>
        )}
      />
    </Frame>
  );
}

const META = `"_meta": {"io.modelcontextprotocol/protocolVersion": "2026-07-28",\n             "io.modelcontextprotocol/clientCapabilities": {}}`;
const MCP = [
  { title: 'server/discover', body: 'Optional first step. The client (inside a host app such as Claude Desktop or an IDE) asks what the server is and which versions it speaks. There is no session: every request carries its own protocol version and client capabilities in _meta. Messages are JSON-RPC 2.0.', code: `→ {"jsonrpc": "2.0", "id": 1, "method": "server/discover",\n   "params": {${META}}}` },
  { title: 'capabilities', body: 'The server answers with the versions it supports and what it offers: tools (actions), resources (readable data) and prompts (templates).', code: `← {"jsonrpc": "2.0", "id": 1, "result": {\n   "resultType": "complete",\n   "supportedVersions": ["2026-07-28"],\n   "capabilities": {"tools": {}, "resources": {}}}}` },
  { title: 'tools/list', body: 'The client discovers tools. Each tool has a name, description and JSON Schema, exactly like API tool use. The host passes these to the model.', code: `→ {"jsonrpc": "2.0", "id": 2, "method": "tools/list",\n   "params": {${META}}}\n← {"jsonrpc": "2.0", "id": 2, "result": {"resultType": "complete", "tools": [{\n    "name": "query_measurements",\n    "description": "Read bench measurements for a test chip by lot and wafer.",\n    "inputSchema": {"type": "object", "properties": {"lot": {"type": "string"}}}}]}}` },
  { title: 'tools/call', body: 'When the model decides to use a tool, the host asks the user (or a policy) for approval, then the client calls it. The server runs the action with its own credentials.', code: `→ {"jsonrpc": "2.0", "id": 3, "method": "tools/call",\n   "params": {"name": "query_measurements", "arguments": {"lot": "L42"},\n     ${META}}}\n← {"jsonrpc": "2.0", "id": 3, "result": {"resultType": "complete",\n   "content": [{"type": "text", "text": "12 rows..."}], "isError": false}}` },
  { title: 'older servers', body: 'Servers written for the 2025-11-25 specification and earlier expect an opening handshake instead: initialize, the server reply, then the initialized notification, which has no id because nobody answers it. The video for this module shows this older form.', code: `→ {"jsonrpc": "2.0", "id": 1, "method": "initialize",\n   "params": {"protocolVersion": "2025-11-25", "capabilities": {},\n     "clientInfo": {"name": "my-host", "version": "1.0"}}}\n← {"jsonrpc": "2.0", "id": 1, "result": {"protocolVersion": "2025-11-25", ...}}\n→ {"jsonrpc": "2.0", "method": "notifications/initialized"}` },
];

export function McpHandshake() {
  return (
    <Frame title="MCP session, message by message" kind="Step-by-step walkthrough" note="Messages follow the 2026-07-28 revision of the MCP specification, shortened for reading; check modelcontextprotocol.io for the current one.">
      <Stepper steps={MCP} render={(i) => (<><Pipeline stages={MCP.map((s) => s.title)} active={i} /><Code code={MCP[i].code} /></>)} />
    </Frame>
  );
}
