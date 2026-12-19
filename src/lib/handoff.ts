/**
 * Hand-off to the user's chat subscriptions. Consumer plans include no API access, so we open the
 * product with the prompt prefilled where supported, otherwise copy it to the clipboard first.
 * - Claude: officially documented `?q=` (support.claude.com article 14729294). Desktop: claude://claude.ai/new?q=
 * - ChatGPT: `?q=` is community-documented, not official; may change.
 * - Gemini, Copilot: no documented prefill, so copy then open.
 */
export type Target = 'claude' | 'chatgpt' | 'gemini' | 'copilot' | 'notebook';

/** Conservative prefill lengths: long URLs get rejected or cut by browsers and servers. */
export const PREFILL_LIMIT: Partial<Record<Target, number>> = { claude: 14000, chatgpt: 8000 };

export const TARGETS: Record<Target, { label: string; url: (q: string) => string; prefill: boolean }> = {
  claude: { label: 'Claude', url: (q) => `https://claude.ai/new?q=${encodeURIComponent(q.slice(0, PREFILL_LIMIT.claude))}`, prefill: true },
  chatgpt: { label: 'ChatGPT', url: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q.slice(0, PREFILL_LIMIT.chatgpt))}`, prefill: true },
  gemini: { label: 'Gemini', url: () => 'https://gemini.google.com/app', prefill: false },
  copilot: { label: 'M365 Copilot', url: () => 'https://m365.cloud.microsoft/chat', prefill: false },
  notebook: { label: 'Gemini Notebook', url: () => 'https://notebooklm.google.com/', prefill: false },
};

export type HandOffResult = { mode: 'opened' | 'copied' | 'truncated'; copied: boolean; length: number; limit?: number };

/** Pure: what will happen for this prompt and target. */
export function planHandOff(target: Target, prompt: string, copied: boolean): HandOffResult {
  const t = TARGETS[target];
  const limit = PREFILL_LIMIT[target];
  const length = prompt.length;
  if (t.prefill && limit && length > limit) return { mode: 'truncated', copied, length, limit };
  if (t.prefill) return { mode: 'opened', copied, length };
  return { mode: copied ? 'copied' : 'opened', copied, length };
}

export function handOffMessage(target: Target, r: HandOffResult): string {
  const label = TARGETS[target].label;
  if (r.mode === 'truncated') {
    return r.copied
      ? `This prompt is ${r.length.toLocaleString()} characters; ${label} prefill holds ${r.limit!.toLocaleString()}, so the opened prompt is cut. The full prompt is on your clipboard: select all in ${label} and paste to replace it.`
      : `This prompt is ${r.length.toLocaleString()} characters; ${label} prefill holds ${r.limit!.toLocaleString()}, so the opened prompt is cut, and the clipboard was blocked. Use "Copy prompt" and paste it instead.`;
  }
  if (r.mode === 'copied') return `Prompt copied. Paste it into ${label}.`;
  if (!TARGETS[target].prefill) return `Opened ${label}. The clipboard was blocked, so use "Copy prompt" and paste it.`;
  return `Opened ${label} with the prompt filled in. Review it, then send.`;
}

export async function handOff(target: Target, prompt: string): Promise<HandOffResult> {
  const t = TARGETS[target];
  let copied = false;
  try {
    await navigator.clipboard.writeText(prompt);
    copied = true;
  } catch {
    /* clipboard may be blocked; prefill targets still work */
  }
  window.open(t.url(prompt), '_blank', 'noopener,noreferrer');
  return planHandOff(target, prompt, copied);
}
