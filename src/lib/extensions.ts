/** Sorting game for the extension ecosystem: what the agent knows, may do, can execute, and how it is packaged. */
export type Bin = 'knows' | 'allowed' | 'executes' | 'packaging';
export const BINS: Record<Bin, { label: string; hint: string }> = {
  knows: { label: 'Knows how', hint: 'instructions and know-how' },
  allowed: { label: 'Allowed to', hint: 'permissions and enforcement' },
  executes: { label: 'Can execute', hint: 'real capabilities' },
  packaging: { label: 'Packaging and reach', hint: 'how it is shipped or carried' },
};
export const ITEMS: { id: string; label: string; bin: Bin; why: string }[] = [
  { id: 'skill', label: 'Skill (SKILL.md)', bin: 'knows', why: 'Packaged know-how: instructions, scripts and references loaded when a task matches.' },
  { id: 'rules', label: 'CLAUDE.md / AGENTS.md', bin: 'knows', why: 'Standing project instructions loaded every session.' },
  { id: 'cmd', label: 'Slash command', bin: 'knows', why: 'A person starts a known procedure; in Claude Code custom commands are skills.' },
  { id: 'perm', label: 'allow / ask / deny rules', bin: 'allowed', why: 'What the harness lets the agent do without asking, with approval, or never.' },
  { id: 'hook', label: 'PreToolUse hook', bin: 'allowed', why: 'Deterministic code that can block a tool call the model wanted.' },
  { id: 'sandbox', label: 'Sandbox / container', bin: 'allowed', why: 'Limits which files, commands and network the agent can touch.' },
  { id: 'tool', label: 'Tool (run_lvs)', bin: 'executes', why: 'One executable capability with a schema.' },
  { id: 'mcp', label: 'MCP server', bin: 'executes', why: 'Exposes tools, resources and prompts over a standard protocol.' },
  { id: 'sub', label: 'Subagent', bin: 'executes', why: 'A delegated agent with its own context and tools that returns a summary.' },
  { id: 'plugin', label: 'Plugin', bin: 'packaging', why: 'One installable bundle of skills, commands, subagents, hooks and MCP definitions.' },
  { id: 'connector', label: 'Connector / app', bin: 'packaging', why: 'A product name for a connected service, usually an MCP server underneath.' },
  { id: 'ext', label: 'IDE / browser extension', bin: 'packaging', why: 'Carries the agent into another host application.' },
];
export function score(placed: Record<string, Bin | undefined>): { correct: number; total: number } {
  const total = ITEMS.length;
  const correct = ITEMS.filter((i) => placed[i.id] === i.bin).length;
  return { correct, total };
}
