/**
 * Hand-off to the user's chat subscriptions. Consumer plans include no API access, so we open the
 * product with the prompt prefilled where supported, otherwise copy it to the clipboard first.
 * - Claude: officially documented `?q=` (support.claude.com article 14729294). Desktop: claude://claude.ai/new?q=
 * - ChatGPT: `?q=` is community-documented, not official; may change.
 * - Gemini, Copilot: no documented prefill, so copy then open.
 */
export type Target = 'claude' | 'chatgpt' | 'gemini' | 'copilot' | 'notebook';

export const TARGETS: Record<Target, { label: string; url: (q: string) => string; prefill: boolean }> = {
  claude: { label: 'Claude', url: (q) => `https://claude.ai/new?q=${encodeURIComponent(q.slice(0, 14000))}`, prefill: true },
  chatgpt: { label: 'ChatGPT', url: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q.slice(0, 8000))}`, prefill: true },
  gemini: { label: 'Gemini', url: () => 'https://gemini.google.com/app', prefill: false },
  copilot: { label: 'M365 Copilot', url: () => 'https://m365.cloud.microsoft/chat', prefill: false },
  notebook: { label: 'Gemini Notebook', url: () => 'https://notebooklm.google.com/', prefill: false },
};

export async function handOff(target: Target, prompt: string): Promise<'opened' | 'copied'> {
  const t = TARGETS[target];
  let copied = false;
  try {
    await navigator.clipboard.writeText(prompt);
    copied = true;
  } catch {
    /* clipboard may be blocked; prefill targets still work */
  }
  window.open(t.url(prompt), '_blank', 'noopener,noreferrer');
  return t.prefill ? 'opened' : copied ? 'copied' : 'opened';
}
