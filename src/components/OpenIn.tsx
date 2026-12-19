import { useState } from 'react';
import { handOff, handOffMessage, PREFILL_LIMIT, TARGETS, type Target } from '../lib/handoff';

export default function OpenIn({ prompt, targets = ['claude', 'chatgpt', 'gemini', 'copilot'] }: { prompt: string; targets?: Target[] }) {
  const [msg, setMsg] = useState('');
  const [warn, setWarn] = useState(false);
  const over = targets.filter((t) => (PREFILL_LIMIT[t] ?? Infinity) < prompt.length);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {targets.map((t) => (
          <button
            key={t}
            className="btn-ghost"
            onClick={async () => {
              const r = await handOff(t, prompt);
              setWarn(r.mode === 'truncated' || !r.copied);
              setMsg(handOffMessage(t, r));
            }}
          >
            Open in {TARGETS[t].label}
            {over.includes(t) && <span className="ml-1 text-amber-600 dark:text-amber-400" title="Prompt is longer than this app's prefill limit">⚠</span>}
          </button>
        ))}
        <button
          className="btn-ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              setWarn(false);
              setMsg(`Copied ${prompt.length.toLocaleString()} characters.`);
            } catch {
              setWarn(true);
              setMsg('Clipboard is blocked in this browser.');
            }
          }}
        >
          Copy prompt
        </button>
      </div>
      <p className={`mt-2 min-h-5 text-xs ${warn ? 'text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}`} aria-live="polite">
        {msg}
      </p>
    </div>
  );
}
