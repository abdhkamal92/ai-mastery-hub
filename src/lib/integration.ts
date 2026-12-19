/** Pick how an AI system should reach another system: the API → CLI → MCP → browser → computer-use ladder. */
export interface SystemTraits { api: boolean; cli: boolean; mcp: boolean; web: boolean; desktopOnly: boolean; writes: boolean; confidential: boolean }
export type Path = 'api' | 'cli' | 'mcp' | 'browser' | 'computer' | 'none';

export const PATH_INFO: Record<Path, { label: string; speed: number; robustness: number; risk: number; note: string }> = {
  mcp: { label: 'MCP server', speed: 4, robustness: 5, risk: 2, note: 'Reusable by every MCP host (Claude, ChatGPT apps, IDE agents). Narrow tools with schemas.' },
  api: { label: 'Direct API / SDK', speed: 5, robustness: 5, risk: 2, note: 'Fastest and most exact. Wrap it as a tool (or an MCP server) so agents can use it safely.' },
  cli: { label: 'CLI through an agent harness', speed: 4, robustness: 4, risk: 3, note: 'Great in a sandbox with allow/deny rules. A raw shell is an all-powerful tool with no schema.' },
  browser: { label: 'Browser use', speed: 2, robustness: 2, risk: 4, note: 'Works on web-only portals. Isolated profile, allow-listed sites, approve before submit.' },
  computer: { label: 'Computer use (screen + mouse)', speed: 1, robustness: 1, risk: 5, note: 'Last resort for GUI-only tools. Run in a dedicated VM; every screen is untrusted input.' },
  none: { label: 'Export / import files', speed: 2, robustness: 3, risk: 1, note: 'No programmatic access: move data by export and keep a person in the loop.' },
};

export function recommendPath(s: SystemTraits): { best: Path; ladder: Path[]; warnings: string[] } {
  const ladder: Path[] = [];
  if (s.mcp) ladder.push('mcp');
  if (s.api) ladder.push('api');
  if (s.cli) ladder.push('cli');
  if (s.web) ladder.push('browser');
  if (s.desktopOnly) ladder.push('computer');
  if (!ladder.length) ladder.push('none');
  const warnings: string[] = [];
  if (s.writes) warnings.push('It changes data: require approval for writes and log every call.');
  if (s.confidential) warnings.push('Confidential data: check which providers and regions are approved before anything leaves your network.');
  if (ladder[0] === 'api' && !s.mcp) warnings.push('Consider wrapping the API as an MCP server so every host and agent reuses the same narrow tools.');
  if (ladder[0] === 'browser' || ladder[0] === 'computer') warnings.push('Screen-driven agents act with whatever account is logged in. Use a separate profile or VM.');
  return { best: ladder[0], ladder, warnings };
}
