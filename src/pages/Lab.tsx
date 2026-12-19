import PromptSandbox from '../interactives/PromptSandbox';
import { INTERACTIVES, TYPE_NAMES } from '../interactives/registry';
import { Interactive } from '../interactives/registry';
import { useState } from 'react';
import type { InteractiveId } from '../content/types';

export default function Lab() {
  const [pick, setPick] = useState<InteractiveId>('cost-latency');
  return (
    <div>
      <h1 className="text-2xl font-bold">Prompt lab and tools</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Every interactive from the course in one place.</p>
      <PromptSandbox big />
      <div className="mt-8">
        <label htmlFor="tool" className="label">Open another tool</label>
        <select id="tool" className="input sm:w-96" value={pick} onChange={(e) => setPick(e.target.value as InteractiveId)}>
          {(Object.keys(INTERACTIVES) as InteractiveId[]).filter((k) => k !== 'prompt-sandbox').map((k) => (
            <option key={k} value={k}>{INTERACTIVES[k].name} ({TYPE_NAMES[INTERACTIVES[k].type]})</option>
          ))}
        </select>
        <Interactive id={pick} />
      </div>
    </div>
  );
}
