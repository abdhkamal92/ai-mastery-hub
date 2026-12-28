import type { InteractiveId } from './types';

/** One multiple-choice check. `answer` is the index of the correct option. */
export interface Check {
  q: string;
  options: string[];
  answer: number;
  why: string;
}
export interface Challenge {
  level: 'Easy' | 'Medium' | 'Hard';
  /** What to do in the interactive before answering. */
  task: string;
  check: Check;
}
export interface InteractiveLearning {
  /** Asked before you touch the interactive; revealed after you try it. */
  predict: Check;
  challenges: [Challenge, Challenge, Challenge];
}

const c = (q: string, options: string[], answer: number, why: string): Check => ({ q, options, answer, why });

/**
 * Predict-before-you-run questions and three graded challenges for every interactive.
 * Answers follow the interactive's own model (see src/lib/*), checked in tests/challenges.test.ts where they are numeric.
 */
export const LEARNING: Record<InteractiveId, InteractiveLearning> = {
  'sampling-sim': {
    predict: c('If you set temperature to 0, what will the 12 sampled completions look like?', ['All 12 identical: the top token every time', 'Evenly spread over all 8 tokens', 'Mostly the rare tokens', 'Random, but never the top token'], 0, 'Temperature 0 is greedy decoding: the highest-logit token gets probability 1, so every sample is "electromigration".'),
    challenges: [
      { level: 'Easy', task: 'Set top-k to 1, leave the rest.', check: c('How many tokens are still possible?', ['1', '3', '8', 'It depends on temperature'], 0, 'Top-k 1 keeps only the most likely token, whatever the temperature.') },
      { level: 'Medium', task: 'Temperature 1.5, top-p 1, top-k 8. Then drop top-p to 0.5.', check: c('What does top-p 0.5 do to "the coffee machine"?', ['Removes it: the nucleus keeps only the head of the distribution', 'Makes it more likely', 'Nothing: top-p only affects the top token', 'Doubles every probability'], 0, 'Top-p keeps the smallest set of tokens whose probabilities add up to p. The absurd tail falls outside it.') },
      { level: 'Hard', task: 'Watch the entropy stat while you move temperature from 0.5 to 2.', check: c('Which statement matches what you see?', ['Entropy rises with temperature: the distribution flattens', 'Entropy falls with temperature', 'Entropy stays fixed; only the samples change', 'Entropy jumps to 0 above 1.0'], 0, 'Dividing logits by a larger T shrinks their differences, so probabilities even out and entropy (variety) goes up.') },
    ],
  },
  'token-cost': {
    predict: c('You double the length of the pasted text and keep everything else. What happens to cost per month?', ['Roughly doubles', 'Stays the same', 'Goes up 4×', 'Halves'], 0, 'Input tokens scale with text length, and output is a fixed share of input here, so both double and cost doubles.'),
    challenges: [
      { level: 'Easy', task: 'Paste a 400-character paragraph.', check: c('About how many input tokens does the counter show?', ['About 100', 'About 400', 'About 1,600', 'About 10'], 0, 'The estimate uses about 4 characters per English token.') },
      { level: 'Medium', task: 'Set output share to 200%, then to 25%, with the default $3 in / $15 out.', check: c('Why does output share move the cost so much?', ['Output tokens cost 5× input tokens at these prices', 'Output tokens are counted twice', 'The model re-reads the input for every output token you pay for', 'Output is free; it is the input that grows'], 0, 'With $15 vs $3 per million, every output token costs five input tokens. Long answers dominate the bill.') },
      { level: 'Hard', task: 'Paste a real document of yours and set "times per day" to how often your team would run it.', check: c('Which lever cuts this bill most without changing the model?', ['Shorter outputs and caching the repeated part of the input', 'Running it more often in smaller batches', 'Adding a longer system prompt', 'Turning temperature down'], 0, 'Output is the expensive side, and a stable prefix can be cached. Temperature does not change token counts.') },
    ],
  },
  'cost-latency': {
    predict: c('You move the batch slider from 20% to 100%. What happens to average latency?', ['Nothing: batch saves money, not time', 'It halves', 'It doubles', 'It drops to zero'], 0, 'Batch work is asynchronous. The calculator applies the batch discount to cost only.'),
    challenges: [
      { level: 'Easy', task: 'Set routing to 0% and cache to 0%.', check: c('How do the optimised and baseline costs compare?', ['Almost the same: only the batch discount remains', 'Optimised is 10× cheaper', 'Optimised is more expensive', 'Both become zero'], 0, 'With no routing and no cache, only the batch share at its discount separates the two.') },
      { level: 'Medium', task: 'Raise routing to the small model from 0% to 80%.', check: c('What happens to average latency?', ['It falls: the small model starts faster and streams faster', 'It rises: small models think longer', 'It stays flat', 'It only changes cost'], 0, 'Assumed 350 ms and 160 tok/s for the small model against 900 ms and 60 tok/s for the large one.') },
      { level: 'Hard', task: 'Set input to 20,000 tokens and output to 200, then move the cache slider.', check: c('Why does caching matter so much here?', ['Input dominates the cost, and cached input is billed at a fraction', 'Caching shortens the output', 'Caching removes the need for a large model', 'Caching only helps latency, not cost'], 0, 'Long prompts with short answers are input-heavy; cached input here costs a tenth of the normal price.') },
    ],
  },
  'subscription-value': {
    predict: c('Two tools cost the same. One saves you 3 h a week, the other 1 h. Which one does the calculator call "weakest"?', ['The 1-hour one', 'The 3-hour one', 'Neither: same cost means same value', 'Whichever is listed first'], 0, 'Weakest = lowest hours saved per unit of cost among paid tools.'),
    challenges: [
      { level: 'Easy', task: 'Enter your real monthly costs.', check: c('What does a return of 5× mean?', ['The time saved is worth five times what the tool costs', 'You use it five times a day', 'It is five times faster than the others', 'It costs five times more than average'], 0, 'Return = monthly value of hours saved ÷ monthly cost.') },
      { level: 'Medium', task: 'Set your honest hourly value and the hours each tool really saves.', check: c('Which entry is most likely inflated?', ['Hours saved per week, unless you logged a week', 'Monthly cost', 'Currency', 'The tool name'], 0, 'People overestimate time saved. Log one week before trusting the number.') },
      { level: 'Hard', task: 'Find two tools that do the same job for you.', check: c('What does the calculator suggest doing?', ['Cancel the lower-return one for a month and see if you miss it', 'Keep both for redundancy', 'Upgrade both to the top tier', 'Cancel the more expensive one regardless'], 0, 'The decision rule under the table: if you do not miss it, the overlap was real.') },
    ],
  },
  'unit-economics': {
    predict: c('With the default numbers ($20 price, 300 requests, 4,000 in / 600 out, $3 / $15), is gross margin above or below a typical SaaS 70%?', ['Below: about 53%', 'Above: about 90%', 'Exactly 70%', 'Negative'], 0, 'AI cost is 300 × (4,000×3 + 600×15) / 1M = $6.30; plus $1.50 infra and 8% fees = $9.40 COGS on $20, so 53%.'),
    challenges: [
      { level: 'Easy', task: 'Halve the output tokens per request.', check: c('Margin moves which way?', ['Up', 'Down', 'No change', 'Becomes negative'], 0, 'Fewer output tokens means lower AI cost per user.') },
      { level: 'Medium', task: 'Read the break-even requests stat.', check: c('What does it mean?', ['Requests per user per month at which margin hits zero', 'Requests needed before the user pays', 'Daily request limit of the API', 'Requests per second the server can handle'], 0, 'Beyond that usage, each user costs more than they pay.') },
      { level: 'Hard', task: 'Set requests to your guess of a 90th-percentile heavy user.', check: c('Why run the model at the 90th percentile, not the average?', ['Heavy users dominate cost and can turn a plan unprofitable', 'Averages are always wrong', 'Providers bill by the 90th percentile', 'Light users cost more per request'], 0, 'Flat pricing plus usage-based cost: the tail decides whether you make money.') },
    ],
  },
  'request-lifecycle': {
    predict: c('Which step mostly decides time-to-first-token for a very long prompt?', ['Prefill', 'Decode', 'Stop', 'Return usage'], 0, 'Prefill processes every input token before the first output token appears.'),
    challenges: [
      { level: 'Easy', task: 'Step to "Stop".', check: c('A response stopped because it hit max_tokens. What should your code do?', ['Treat it as truncated: retry with more room or ask for less', 'Show it as a complete answer', 'Ignore the stop reason', 'Lower the temperature'], 0, 'max_tokens means the answer was cut off.') },
      { level: 'Medium', task: 'Step to "Prefill" and read about caching.', check: c('What does prompt caching save?', ['Re-processing an identical prefix on later calls', 'Output tokens', 'The need for a system prompt', 'Network latency only'], 0, 'A cached prefix skips most of its prefill work and is billed at a reduced rate.') },
      { level: 'Hard', task: 'Step to "Return usage".', check: c('Why log usage on every call?', ['It is your cost, latency and capacity data for later optimisation', 'Providers require it', 'It improves answer quality', 'It is only needed for debugging errors'], 0, 'Without per-call usage you cannot find what to cache, route or trim.') },
    ],
  },
  'tool-loop': {
    predict: c('When the model "calls a tool", who actually runs it?', ['Your application code', 'The model itself', 'The provider runs every tool', 'The user'], 0, 'The model only returns a structured request; your code validates and executes it.'),
    challenges: [
      { level: 'Easy', task: 'Step to "Model asks".', check: c('What stop reason signals a tool request?', ['tool_use', 'end_turn', 'max_tokens', 'stop_sequence'], 0, 'The model stops with stop_reason "tool_use" and a structured call.') },
      { level: 'Medium', task: 'Step to "Return result".', check: c('A tool fails. What should go back to the model?', ['The error, marked as an error, so it can recover', 'Nothing: retry silently forever', 'A fake success', 'The full stack trace of your server'], 0, 'Errors are results too; the model can try another approach.') },
      { level: 'Hard', task: 'Step to "Your code runs it".', check: c('Where does security for tool use live?', ['In your code: validation, permissions, approvals', 'In the tool description', 'In the system prompt', 'In the model weights'], 0, 'The model only proposes. Deterministic checks in your code decide.') },
    ],
  },
  'rag-pipeline': {
    predict: c('Answers are wrong but the right document is in the index. Which stage do you check first?', ['Retrieve: is the right chunk in the top-k?', 'Generate: change the model', 'Ingest: re-scan everything', 'Index: add more metadata'], 0, 'Measure retrieval separately. If the chunk never reaches the prompt, no model can use it.'),
    challenges: [
      { level: 'Easy', task: 'Step to "Retrieve".', check: c('What does hybrid search add?', ['Keyword matching that rescues exact part numbers and acronyms', 'A second embedding model', 'A larger context window', 'Automatic fine-tuning'], 0, 'Embeddings blur exact strings; BM25 keyword search catches them.') },
      { level: 'Medium', task: 'Step to "Rerank".', check: c('What does a reranker do?', ['Re-scores the top candidates against the question and keeps the best few', 'Re-embeds the whole corpus', 'Rewrites the question', 'Sorts chunks by date'], 0, 'It trades some latency for often the biggest quality jump.') },
      { level: 'Hard', task: 'Step to "Index".', check: c('How do you enforce "only documents this user may see"?', ['Metadata filters on access rights at query time', 'Telling the model not to reveal them', 'Separate prompts per user', 'Smaller chunks'], 0, 'Access control must be deterministic, in the retrieval filter.') },
    ],
  },
  'mcp-handshake': {
    predict: c('What does an MCP server tell a client that asks what it can do?', ['Its capabilities: tools, resources and prompts it offers', 'Its model weights', 'A price list', 'Nothing; tools are hard-coded in the host'], 0, 'server/discover returns the capabilities; tools/list then returns each tool.'),
    challenges: [
      { level: 'Easy', task: 'Step to "older servers".', check: c('Why does the initialized message carry no id?', ['It is a notification: no response is expected', 'Ids are optional everywhere', 'The server assigns it later', 'It is an error'], 0, 'JSON-RPC notifications have no id and get no reply.') },
      { level: 'Medium', task: 'Step to "tools/list".', check: c('How is an MCP tool described?', ['Name, description and JSON Schema, like API tool use', 'A Python file', 'A natural-language paragraph only', 'A screenshot'], 0, 'The host passes these definitions to the model.') },
      { level: 'Hard', task: 'Step to "tools/call".', check: c('Whose credentials does the server use to act?', ['Its own, scoped to that server', "The model provider's", "The user's browser cookies", 'None'], 0, 'Scope those credentials narrowly: the server can do whatever they allow.') },
    ],
  },
  'lost-in-middle': {
    predict: c('The answer sits in document #10 of 20. Compared with #1, will the model find it more or less often?', ['Less often', 'More often', 'Exactly the same', 'Never'], 0, 'The illustrative U-shaped curve: recall is highest at the edges and lowest in the middle.'),
    challenges: [
      { level: 'Easy', task: 'Move the answer to position #1, then #20.', check: c('What do both positions have in common?', ['High recall: edges are read best', 'Lowest recall', 'They make the prompt cheaper', 'Nothing'], 0, 'Start and end of a long context get the most reliable attention in this model.') },
      { level: 'Medium', task: 'Set middle-loss strength to 0.', check: c('What does that represent?', ['A model with no middle penalty: position stops mattering', 'An empty context', 'A model that ignores the first document', 'Temperature 0'], 0, 'Newer long-context models shrink this effect; test yours with a needle test.') },
      { level: 'Hard', task: 'Raise documents to 40 with the answer in the middle.', check: c('Best design fix?', ['Retrieve fewer, better chunks and put the most relevant at the start or end', 'Paste even more documents', 'Raise the temperature', 'Remove the system prompt'], 0, 'Less, better-ordered context beats a stuffed one.') },
    ],
  },
  'agent-story': {
    predict: c('What makes an agent different from a single LLM call?', ['It loops: act, observe the result, decide the next step', 'It uses a bigger model', 'It never needs tools', 'It is always multi-agent'], 0, 'An agent is the tool loop running until a stop condition, with the model choosing the steps.'),
    challenges: [
      { level: 'Easy', task: 'Play the story to the end.', check: c('Where does the agent get new information mid-task?', ['From tool results it observes', 'From retraining', 'From a larger context window', 'It guesses'], 0, 'Observation of tool output is what lets it correct course.') },
      { level: 'Medium', task: 'Replay and watch the stopping point.', check: c('Who should decide that the task is done?', ['A check on fresh evidence, not just the model saying so', 'The model, always', 'The user, after every step', 'A timer'], 0, 'Acceptance from evidence prevents false success.') },
      { level: 'Hard', task: 'Think of one of your own multi-step tasks.', check: c('When is an agent the wrong tool?', ['When a fixed sequence of steps would do', 'When the input is unstructured', 'When the task needs tools', 'When results need checking'], 0, 'If the path is known, a workflow is cheaper, faster and easier to test.') },
    ],
  },
  'schema-builder': {
    predict: c('The sample has "max_data_rate_gbps": "112" (in quotes). Will it validate against a number field?', ['No: it is a string, not a number', 'Yes: it looks like a number', 'Only if the field is optional', 'Only in strict mode'], 0, 'Types are exact. Structured outputs exist to stop this kind of drift.'),
    challenges: [
      { level: 'Easy', task: 'Remove the quotes around 112 in the sample.', check: c('What happens to the validation result?', ['That error disappears', 'A new error appears', 'Nothing changes', 'The schema changes'], 0, 'Now it is a JSON number.') },
      { level: 'Medium', task: 'Set package to "TSOP" in the sample.', check: c('Why does it fail?', ['TSOP is not one of the enum options', 'package is required', 'Strings are not allowed', 'The sample is not valid JSON'], 0, 'An enum restricts values to a fixed list.') },
      { level: 'Hard', task: 'Add a field description for max_data_rate_gbps.', check: c('Why do descriptions matter in a schema the model fills?', ['The model reads them as instructions for each field', 'They are ignored', 'They make validation stricter', 'They are only for humans'], 0, 'Field names and descriptions are part of the prompt.') },
    ],
  },
  'architecture-lab': {
    predict: c('Load "Plain chatbot", then "PhD Research Assistant". How does the research assistant\u2019s cost per run compare?', ['Roughly 10× more: an agent loop re-reads a growing context every turn', 'About the same', 'Cheaper, because retrieval replaces the model', 'Roughly 100× more'], 0, 'About $0.18 against $0.016 with the placeholder prices: five agent turns each re-read the whole context, plus a subagent and a judge.'),
    challenges: [
      { level: 'Easy', task: 'Load "AI Layout Automation Agent" and remove the Hook.', check: c('What happens to risk?', ['It rises (about 18 → 27): nothing in code stops a bad edit any more', 'It falls', 'Nothing: the human still approves', 'Cost rises instead'], 0, 'The hook halves the exposure from a tool that changes data. A person reviewing at the end catches less than code that blocks the call.') },
      { level: 'Medium', task: 'In the layout preset, change the agent from 8 to 16 turns.', check: c('How much does the agent\u2019s own cost grow?', ['About 3×: every turn re-reads a context that keeps growing', 'Exactly 2×', 'Not at all: turns are free', 'About 10×'], 0, 'Input tokens are T × base + growth × T(T−1)/2, so cost grows faster than the number of turns. This is why subagents and compaction exist.') },
      { level: 'Hard', task: 'Save "PhD Research Assistant" as A. Remove the Guardrail and save it as B.', check: c('What does the A vs B table show?', ['A is much safer (risk 14 vs 28) for almost the same cost', 'B is safer and cheaper', 'They are identical', 'A costs twice as much'], 0, 'A small-model screen costs a fraction of a cent but cuts the injection exposure from retrieved text by more than half.') },
    ],
  },
  'workflow-builder': {
    predict: c('The default flow has an "action" node. With no human or eval step before it, will the builder warn you?', ['Yes: external action without review', 'No: actions are always safe', 'Only if there are 4+ LLM nodes', 'Only if there is a loop'], 0, 'An external action needs a human review or a check before it.'),
    challenges: [
      { level: 'Easy', task: 'Add a "human" node before the action.', check: c('What happens to the warning?', ['It goes away', 'It gets worse', 'A cost warning appears', 'Nothing'], 0, 'Review before an external action satisfies the check.') },
      { level: 'Medium', task: 'Add a "loop" node.', check: c('How does the builder classify the flow now?', ['Agent', 'LLM workflow', 'Deterministic pipeline', 'Invalid'], 0, 'Any loop node makes it an agent; it then also asks for an eval.') },
      { level: 'Hard', task: 'Chain four LLM nodes with no eval.', check: c('Why does the builder object?', ['Errors compound at every unchecked step', 'Four is the API limit', 'LLM nodes cannot follow each other', 'It is too cheap'], 0, 'Each step can be wrong; checks stop errors propagating.') },
    ],
  },
  'embedding-3d': {
    predict: c('Pick the query word "jitter". Will its nearest neighbours be words with related meaning or words that start with the same letter?', ['Related meaning', 'Same first letter', 'Random', 'Longest words'], 0, 'Embeddings place similar meanings close together; nearness is cosine similarity.'),
    challenges: [
      { level: 'Easy', task: 'Rotate the space and pick two words you think are related.', check: c('How is similarity measured here?', ['Cosine of the angle between vectors', 'Alphabetical distance', 'Word length', 'Number of shared letters'], 0, 'Direction matters, not length.') },
      { level: 'Medium', task: 'Compare the neighbours of two queries from different topics.', check: c('Why does RAG embed the question too?', ['To find chunks whose vectors point the same way', 'To translate it', 'To shorten it', 'To encrypt it'], 0, 'Question and chunks must live in the same space, from the same model.') },
      { level: 'Hard', task: 'Think of a part number like "TX-112G-A3".', check: c('Why might pure embedding search miss it?', ['Exact strings blur in meaning space; keyword search catches them', 'Numbers cannot be embedded', 'It is too short to store', 'It always ranks first'], 0, 'That is why hybrid search adds BM25.') },
    ],
  },
  'mcp-3d': {
    predict: c('How many servers does one MCP client talk to?', ['Exactly one', 'All servers in the host', 'None; the host talks to servers directly', 'One per tool'], 0, 'A host runs one client per server connection.'),
    challenges: [
      { level: 'Easy', task: 'Tap the Transport layer.', check: c('Which transport fits a remote server?', ['Streamable HTTP', 'stdio', 'USB', 'Bluetooth'], 0, 'stdio is for local processes; Streamable HTTP for remote servers.') },
      { level: 'Medium', task: 'Tap Tools and Resources.', check: c('Who controls each?', ['Tools: the model invokes them. Resources: the application attaches them', 'Both are user-controlled', 'Both are model-controlled', 'Resources run actions'], 0, 'Tools act; resources are read-only context.') },
      { level: 'Hard', task: 'Tap the Host layer.', check: c('Where should approval of a risky tool call happen?', ['In the host, before the client sends tools/call', 'Inside the model', 'On the server after it acts', 'Nowhere; MCP is trusted'], 0, 'The host owns the user relationship and shows approvals.') },
    ],
  },
  'eval-playground': {
    predict: c('30 test cases, A at 70% and B at 80%. Will the difference usually be statistically significant?', ['Usually not: 30 cases is too few for 10 points', 'Always yes', 'Only if A passes more', 'Significance does not apply to evals'], 0, 'With 30 paired cases, a 10-point gap is usually inside the noise.'),
    challenges: [
      { level: 'Easy', task: 'Re-run the eval a few times at 30 cases.', check: c('What do you notice about the measured rates?', ['They jump around between runs', 'They never change', 'They always equal the true rates', 'B always wins'], 0, 'Small samples are noisy.') },
      { level: 'Medium', task: 'Raise test cases to 200.', check: c('What happens to the confidence intervals?', ['They narrow', 'They widen', 'They stay the same', 'They disappear'], 0, 'Interval width shrinks roughly with 1/√n.') },
      { level: 'Hard', task: 'Look at "Only A passed / only B".', check: c('Why does McNemar use only these discordant pairs?', ['Cases both pass or both fail say nothing about which version is better', 'They are easier to count', 'It ignores B', 'It needs unpaired data'], 0, 'Paired comparison on the same cases is far more sensitive than comparing two averages.') },
    ],
  },
  'judge-bias': {
    predict: c('Defaults: true A win rate 50%, position bias +10, verbosity +8, A always longer and always first. What will the judge report?', ['About 68%', 'About 50%', 'About 40%', 'About 90%'], 0, '50 + 10 (position) + 8 (length) = 68%.'),
    challenges: [
      { level: 'Easy', task: 'Set position bias to 0.', check: c('What error remains?', ['The verbosity error', 'None', 'A position error', 'A random error'], 0, 'Only the length preference is left.') },
      { level: 'Medium', task: 'Compare the "swapped and averaged" result with the defaults.', check: c('What does swapping fix?', ['Position bias, but not verbosity bias', 'Both biases', 'Verbosity only', 'Neither'], 0, 'Averaging both orders cancels position; A is still longer in both.') },
      { level: 'Hard', task: 'Set verbosity bias to 0.3.', check: c('Best mitigation for length bias?', ['Cap or normalise length and score a rubric before the verdict', 'Swap order more often', 'Use a bigger judge only', 'Remove the rubric'], 0, 'Order swapping cannot fix a bias tied to the answer itself.') },
    ],
  },
  'chunk-recall': {
    predict: c('Very small chunks (100 characters) with no overlap: will recall be high or low?', ['Low: facts get cut across chunks', 'High: more chunks means more hits', 'Exactly 100%', 'Chunk size does not matter'], 0, 'A fact counts only if it sits whole inside one retrieved chunk.'),
    challenges: [
      { level: 'Easy', task: 'Move chunk size from 100 to 1,500.', check: c('What happens to "context sent"?', ['It grows: you pay for bigger chunks', 'It shrinks', 'It stays fixed', 'It drops to zero'], 0, 'Context = top-k × chunk size.') },
      { level: 'Medium', task: 'Add overlap at a mid chunk size.', check: c('What does overlap buy?', ['Recall, for a little extra storage', 'Lower cost', 'Faster retrieval', 'Nothing'], 0, 'Overlap stops facts being split at boundaries.') },
      { level: 'Hard', task: 'Find the chunk size where recall stops improving.', check: c('Why not just use the biggest chunks?', ['They cost many tokens and dilute relevance', 'They are not allowed', 'They lower recall to zero', 'Embedding models reject them'], 0, 'This model scores by density, a stand-in for diluted similarity in large chunks.') },
    ],
  },
  'injection-sim': {
    predict: c('Attack: instructions hidden in an email. Defence: only a warning in the system prompt. Is the attack reliably stopped?', ['No: a prompt warning only lowers the odds', 'Yes, always', 'Only if the email is short', 'Prompt warnings are deterministic'], 0, 'Probabilistic defences reduce risk; deterministic ones stop it.'),
    challenges: [
      { level: 'Easy', task: 'Pick "Poisoned tool result" and enable the tool allowlist.', check: c('Why does it work?', ['The destructive tool is not available for this task', 'The model becomes smarter', 'It hides the web page', 'It lowers temperature'], 0, 'What the agent cannot call, it cannot misuse.') },
      { level: 'Medium', task: 'Pick "Data exfiltration via link".', check: c('Which defence stops it deterministically?', ['Blocking untrusted URLs in output', 'Marking untrusted content', 'A system-prompt warning', 'A longer prompt'], 0, 'The leak travels through a URL; filter it.') },
      { level: 'Hard', task: 'Pick "Direct jailbreak".', check: c('What actually protects you here?', ['Assume the system prompt can leak: keep secrets out of it', 'A stronger warning', 'Marking user input as untrusted', 'A tool allowlist'], 0, 'No listed control stops it reliably; design so a leak does no harm.') },
    ],
  },
  'pattern-matrix': {
    predict: c('If you raise the weight of "reliability" (or a similar control criterion), which kind of option tends to win?', ['The simpler, more constrained pattern', 'The most autonomous multi-agent pattern', 'Nothing changes', 'The cheapest pattern always'], 0, 'Constrained workflows score higher on predictability; autonomy trades it for flexibility.'),
    challenges: [
      { level: 'Easy', task: 'Find the current winner (★).', check: c('How is the score computed?', ['Sum of score × weight across criteria', 'The highest single score', 'Alphabetical order', 'Random'], 0, 'A weighted total per option.') },
      { level: 'Medium', task: 'Look at the "flips at" numbers.', check: c('What does a small flip number mean?', ['A small weight change would change the winner: the decision is fragile', 'The criterion is unimportant', 'The weight is at maximum', 'The matrix is broken'], 0, 'Fragile decisions deserve a closer look at that criterion.') },
      { level: 'Hard', task: 'Re-score the options for one of your real tasks.', check: c('What is the honest use of a decision matrix?', ['To make your priorities explicit and test how sensitive the choice is', 'To prove the answer you wanted', 'To replace measurement', 'To pick the most complex option'], 0, 'Weights are your priorities; flips show the risk.') },
    ],
  },
  'model-matrix': {
    predict: c('The model lacks recent company facts. Which lever usually fits first?', ['RAG: retrieve the facts at question time', 'Fine-tuning on the facts', 'Pre-training a new model', 'Raising temperature'], 0, 'Knowledge that changes belongs in retrieval; fine-tuning teaches behaviour and format.'),
    challenges: [
      { level: 'Easy', task: 'Find the winner with the default weights.', check: c('What does a ★ mark?', ['The highest weighted total', 'The cheapest option', 'The newest option', 'Your previous choice'], 0, 'It follows the weights you set.') },
      { level: 'Medium', task: 'Raise the weight of a cost or effort criterion.', check: c('Which lever do you try before training?', ['Prompting, then RAG or tools', 'Fine-tuning', 'Pre-training', 'A bigger GPU'], 0, 'Cheapest reversible lever first.') },
      { level: 'Hard', task: 'Change scores to match a task where format consistency matters most.', check: c('When does fine-tuning earn its place?', ['Stable behaviour or format at volume that prompting cannot hold', 'Facts that change weekly', 'A one-off analysis', 'When you have no examples'], 0, 'It needs good examples and pays off at scale.') },
    ],
  },
  'platform-matrix': {
    predict: c('Do the default scores make one platform win every task?', ['No: the winner depends on the task and your weights', 'Yes, always the same one', 'All platforms tie', 'The cheapest always wins'], 0, 'A router exists because strengths differ by task.'),
    challenges: [
      { level: 'Easy', task: 'Change the weights to your priorities.', check: c('What should the scores reflect?', ['Your own tests on your tasks', 'Marketing pages', 'Benchmarks only', 'Popularity'], 0, 'Platforms change monthly; re-score from your own trials.') },
      { level: 'Medium', task: 'Find a criterion with a small flip number.', check: c('What do you do with a fragile winner?', ['Run a head-to-head test on that criterion', 'Ignore it', 'Pick at random', 'Remove the criterion'], 0, 'Measure where the decision is sensitive.') },
      { level: 'Hard', task: 'Note the snapshot date of the chapter.', check: c('How often should you revisit this matrix?', ['When a vendor ships a major change, or every few months', 'Never', 'Daily', 'Only when prices drop'], 0, 'Platform facts are dated snapshots.') },
    ],
  },
  'memory-3d': {
    predict: c('Does chatting with a model change its weights?', ['No: weights change only with a new model or fine-tuning', 'Yes, a little each message', 'Only with thumbs-up feedback', 'Only on paid plans'], 0, 'Apps "remember" by storing text and putting it back into context.'),
    challenges: [
      { level: 'Easy', task: 'Tap "Context window".', check: c('How long does it last?', ['One call', 'One week', 'Forever', 'One session'], 0, 'It is the desk, cleared after the call.') },
      { level: 'Medium', task: 'Tap "Scratchpad / progress file".', check: c('Why does it survive compaction?', ['It is a file the harness reloads, not chat history', 'It is in the weights', 'It is encrypted', 'It is short'], 0, 'Compaction summarises history; files persist.') },
      { level: 'Hard', task: 'Tap "Persistent memory" and "Knowledge store".', check: c('A team-wide fact your agent must always obey goes where?', ['A rules file loaded every session (persistent memory)', 'The conversation', 'The weights', 'A random RAG chunk'], 0, 'Always-needed facts are pinned; large reference material is retrieved.') },
    ],
  },
  'approach-matrix': {
    predict: c('Preset "Auto-waive known false DRC errors" (rules known, must be exact). What will it recommend?', ['Rules: deterministic code', 'An agent', 'Generative AI', 'Machine learning'], 0, 'If you can write the rule, write the rule.'),
    challenges: [
      { level: 'Easy', task: 'Pick "Turn a messy LVS report into a triage note".', check: c('Which approach wins?', ['Generative AI', 'Rules', 'Machine learning', 'Agent'], 0, 'Unstructured input and an expert-corrected draft favour a language model.') },
      { level: 'Medium', task: 'Pick "Predict hours to fix a violation group".', check: c('Why does ML win?', ['There is labelled history to learn from', 'The input is unstructured', 'It needs many tool steps', 'The rules are known'], 0, 'Labelled history makes a trained predictor possible.') },
      { level: 'Hard', task: 'Pick "Fix antenna violations end to end".', check: c('What does the recommendation add to the agent?', ['A harness: narrow tools, budgets and a deterministic acceptance check', 'A bigger model', 'More autonomy', 'No checks, for speed'], 0, 'Multi-step work with tools needs a loop inside a harness.') },
    ],
  },
  'interfaces-walkthrough': {
    predict: c('Across GUI chat, CLI, IDE, raw API and SDK, does the model change?', ['No: same model, different software around it', 'Yes, each uses a different model', 'Only the API uses the real model', 'The GUI uses a smaller model'], 0, 'What changes is the harness and what it adds.'),
    challenges: [
      { level: 'Easy', task: 'Step to "Raw API".', check: c('What does the raw API add for you?', ['Nothing: no files, memory or tools unless you define them', 'Memory and file upload', 'A full agent harness', 'Automatic web browsing'], 0, 'You see exactly what the model saw.') },
      { level: 'Medium', task: 'Step to "AI CLI".', check: c('What makes a CLI agent useful in flows?', ['It can run headless and be scripted', 'It has a nicer UI', 'It uses a better model', 'It never needs permissions'], 0, 'Pipe input in, run it in a script, under the permissions you set.') },
      { level: 'Hard', task: 'Step to "SDK".', check: c('When do you reach for the SDK?', ['To build your own application or harness', 'For one-off exploration', 'To change model weights', 'To avoid an API key'], 0, 'Retries, types and streaming handled; the logic is yours.') },
    ],
  },
  'context-budget': {
    predict: c('Defaults: 10k stable prefix and 115k variable tokens over 40 calls. Will prompt caching save a lot (over 50%)?', ['No: only about 7%, because the variable part dominates', 'Yes, about 90%', 'Yes, about 60%', 'Caching costs more here'], 0, 'Only the stable prefix is cached; retrieved docs, tool results and history are re-sent at full price.'),
    challenges: [
      { level: 'Easy', task: 'Set conversation history to 300k.', check: c('What does the harness do when the context overflows?', ['Compacts history to make room', 'Raises the window', 'Drops the system prompt', 'Fails silently'], 0, 'Compaction summarises older turns, which is how constraints get lost.') },
      { level: 'Medium', task: 'Set retrieved documents and tool results to near 0.', check: c('What happens to the caching saving?', ['It rises: more of each call is the cached prefix', 'It falls', 'No change', 'It becomes negative'], 0, 'Savings depend on the stable share of every call.') },
      { level: 'Hard', task: 'Raise calls in one session to 200.', check: c('Why do agents make context cost so visible?', ['Every step re-sends the whole context', 'Agents use bigger windows', 'Agents disable caching', 'Output tokens are free'], 0, 'Trim tool results and move durable facts into a reloaded file.') },
    ],
  },
  'compaction-sim': {
    predict: c('The constraint "never move M1–M4" was said only in chat. After compaction, will the agent still respect it?', ['Probably not: compaction can drop it', 'Yes, always', 'Only if it is in capitals', 'Compaction never removes instructions'], 0, 'Older history gets summarised; details can vanish.'),
    challenges: [
      { level: 'Easy', task: 'Play with "Saved in the project rules file".', check: c('Why does it survive?', ['The rules file is reloaded at the top of every context', 'It is shorter', 'The model memorised it', 'Compaction skips it by luck'], 0, 'Files the harness reloads outlive history.') },
      { level: 'Medium', task: 'Play with "Rules file + pre-edit hook".', check: c('What does the hook add?', ['A deterministic block on edits to M1–M4, whatever the model intends', 'A friendlier reminder', 'Faster editing', 'A second model'], 0, 'Hooks enforce; prompts only ask.') },
      { level: 'Hard', task: 'Name one constraint from your own work.', check: c('Where should a "must never happen" rule live?', ['In deterministic code (a hook or check)', 'In the chat', 'In the model weights', 'In a comment'], 0, 'Anything that must never happen belongs in code.') },
    ],
  },
  'extension-sorter': {
    predict: c('Are "what the agent knows how to do" and "what it is allowed to do" the same design decision?', ['No: skills, permissions and executable tools are separate', 'Yes, one setting covers both', 'Only in MCP', 'Permissions follow automatically from skills'], 0, 'Design knowledge, permission and execution deliberately and separately.'),
    challenges: [
      { level: 'Easy', task: 'Place every card, then check.', check: c('A procedure written as SKILL.md teaches the agent…', ['How to do a task', 'What it is allowed to touch', 'Which system it can execute in', 'Nothing'], 0, 'Skills carry know-how, loaded when relevant.') },
      { level: 'Medium', task: 'Look at any red card and read why.', check: c('A hook that blocks deleting run directories is…', ['A control: deterministic enforcement', 'A skill', 'A memory', 'A model'], 0, 'Hooks run code at fixed points, whatever the model wants.') },
      { level: 'Hard', task: 'Get all cards right.', check: c('Why keep these layers separate?', ['So a wrong belief in the model cannot grant itself access', 'For tidiness only', 'To save tokens only', 'Because MCP requires it'], 0, 'Knowledge can be wrong; permissions must not depend on it.') },
    ],
  },
  'skill-disclosure': {
    predict: c('With three skills installed, how much of each sits in context at the start?', ['Only its short description', 'The full SKILL.md of all three', 'Nothing until you name it', 'Only the scripts'], 0, 'Progressive disclosure: descriptions always, full instructions on match.'),
    challenges: [
      { level: 'Easy', task: 'Step until a skill loads.', check: c('What triggers the full load?', ['The task matching that skill\u2019s description', 'Alphabetical order', 'The user typing its file name', 'Every session start'], 0, 'Write descriptions that say exactly when to use the skill.') },
      { level: 'Medium', task: 'Watch the token counter.', check: c('Why does this design matter?', ['Context stays lean until a skill is actually needed', 'It makes the model bigger', 'It removes the need for hooks', 'It disables tools'], 0, 'Dozens of skills cost only their descriptions.') },
      { level: 'Hard', task: 'Step to the blocked delete.', check: c('What stopped it?', ['A PreToolUse hook (deterministic)', 'The skill text', 'The model\u2019s judgement', 'A rate limit'], 0, 'A skill explains; a hook enforces.') },
    ],
  },
  'harness-sim': {
    predict: c('With no harness features on, what will the run end in?', ['Damage: the protected pair is moved and success is claimed', 'Verified', 'Escalated to a person', 'Nothing happens'], 0, 'Without rules reload or a hook the constraint is lost, and without exit-code checks the empty report looks clean.'),
    challenges: [
      { level: 'Easy', task: 'Turn on only "Acceptance from fresh evidence".', check: c('What is the outcome?', ['Escalated: no valid LVS run, so "done" is refused', 'Verified', 'False success', 'Damage hidden'], 0, 'Without exit-code checks there is no valid run to accept.') },
      { level: 'Medium', task: 'Turn on rules reload and exit-code checks, nothing else.', check: c('What is the outcome?', ['Verified, but "done" is still the model\u2019s claim', 'Damage', 'Escalated', 'False success'], 0, 'It worked this time; add acceptance from fresh evidence.') },
      { level: 'Hard', task: 'Find the smallest set that ends "Verified" with acceptance on.', check: c('Which set works?', ['Exit-code checks + acceptance + either rules reload or the hook', 'Loop detection + budget', 'Acceptance alone', 'Checkpointing alone'], 0, 'Acceptance needs a valid run (exit codes) and the constraint must hold (rules or hook).') },
    ],
  },
  'integration-ladder': {
    predict: c('A system has both an API and a web UI. Which path does the ladder prefer?', ['API', 'Browser use', 'Computer use', 'No integration'], 0, 'Structured paths (an MCP server, the API, a CLI) come before browser use and computer use: they are narrower, faster and more reliable.'),
    challenges: [
      { level: 'Easy', task: 'Tick only "It has a desktop GUI only".', check: c('What is left?', ['Computer use', 'API', 'MCP', 'CLI'], 0, 'Screen-driven control is the last resort.') },
      { level: 'Medium', task: 'Tick "The AI will change data in it".', check: c('What warning appears?', ['Require approval for writes and log every call', 'Use a bigger model', 'Disable logging', 'Nothing'], 0, 'Writes need approval and an audit trail.') },
      { level: 'Hard', task: 'Tick "It has an API" without an MCP server.', check: c('What does the ladder suggest?', ['Wrap the API as an MCP server so every host reuses the same narrow tools', 'Switch to browser use', 'Give the agent the admin key', 'Avoid the API'], 0, 'One narrow server, many hosts.') },
    ],
  },
  'gradient-descent': {
    predict: c('What happens if the learning rate is set above the stability limit (about 0.00214)?', ['It diverges', 'It converges faster and smoothly', 'Nothing changes', 'It stops at zero'], 0, 'Loop gain 1 − η·curvature passes −1: every step overshoots more.'),
    challenges: [
      { level: 'Easy', task: 'Keep η = 0.0005.', check: c('Which regime?', ['Converges smoothly', 'Oscillates but converges', 'Diverges', 'Stuck'], 0, 'Gain ≈ 0.53: between 0 and 1.') },
      { level: 'Medium', task: 'Set η = 0.0015.', check: c('Which regime?', ['Oscillates but converges', 'Converges smoothly', 'Diverges', 'Stuck'], 0, 'Gain ≈ −0.40: negative but inside the unit circle, so it rings and settles.') },
      { level: 'Hard', task: 'Set η = 0.0022.', check: c('Why does it blow up?', ['|loop gain| > 1: each step overshoots by more than the last', 'The data is wrong', 'Too few steps', 'The target moved'], 0, 'Gain ≈ −1.05, beyond the stability limit.') },
    ],
  },
  'lora-calc': {
    predict: c('d = 4,096 and rank r = 8. What share of the matrix\u2019s weights does LoRA train?', ['About 0.4%', 'About 10%', 'About 50%', '100%'], 0, 'LoRA trains r·(d + k) = 8 × 8,192 = 65,536 of 16.8M weights.'),
    challenges: [
      { level: 'Easy', task: 'Double the rank.', check: c('Trainable LoRA parameters…', ['Double', 'Stay the same', 'Quadruple', 'Halve'], 0, 'They scale linearly with r.') },
      { level: 'Medium', task: 'Set 70B parameters at 16-bit.', check: c('About how much memory do the weights alone need?', ['About 140 GB', 'About 35 GB', 'About 70 GB', 'About 14 GB'], 0, '70e9 × 16 / 8 bytes = 140 GB.') },
      { level: 'Hard', task: 'Switch the 70B model to 4-bit.', check: c('Does it fit one 24 GB consumer GPU?', ['No: about 35 GB, before the KV cache', 'Yes, easily', 'Yes, with room for a long context', 'Only at 8-bit'], 0, '70e9 × 4 / 8 = 35 GB.') },
    ],
  },
  'prompt-sandbox': {
    predict: c('Delete the line that says to flag uncertainty. What happens to the structure score?', ['It drops by one', 'It goes up', 'No change', 'It drops to zero'], 0, 'One check looks for permission to say "I don\u2019t know".'),
    challenges: [
      { level: 'Easy', task: 'Change the domain variable to your field.', check: c('What updates live?', ['The rendered prompt and token estimate', 'The model weights', 'Nothing until you run it', 'Only the title'], 0, 'Variables fill {{name}} placeholders as you type.') },
      { level: 'Medium', task: 'Add one short example of the output you want.', check: c('Why does one example help so much?', ['It shows format and level better than paragraphs of description', 'It makes the prompt shorter', 'It changes the model', 'It is required by the API'], 0, 'Few-shot examples are the strongest signal.') },
      { level: 'Hard', task: 'Get the score to the maximum, then hand it to one of your subscriptions.', check: c('Does a maximum structure score guarantee a good answer?', ['No: it checks structure, not whether your content and criteria are right', 'Yes, always', 'Yes, if temperature is 0', 'Only with Claude'], 0, 'Test the prompt on real cases; the score is a checklist.') },
    ],
  },
};
