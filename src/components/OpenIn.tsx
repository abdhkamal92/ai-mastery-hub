import { useState } from 'react';
import { handOff, TARGETS, type Target } from '../lib/handoff';

export default function OpenIn({ prompt, targets = ['claude', 'chatgpt', 'gemini', 'copilot'] }: { prompt: string; targets?: Target[] }) {
  const [msg, setMsg] = useState('');
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {targets.map((t) => (
          <button
            key={t}
            className="btn-ghost"
            onClick={async () => {
              const r = await handOff(t, prompt);
              setMsg(r === 'copied' ? `Prompt copied. Paste it into ${TARGETS[t].label}.` : `Opened ${TARGETS[t].label} with the prompt filled in. Review it, then send.`);
            }}
          >
            Open in {TARGETS[t].label}
          </button>
        ))}
      </div>
      <p className="mt-2 min-h-5 text-xs text-slate-500 dark:text-slate-400" aria-live="polite">{msg}</p>
    </div>
  );
}
