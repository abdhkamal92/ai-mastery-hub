import { useMemo, useState } from 'react';
import { useWidgetState } from './widgetState';
import { Frame, Stat } from './ui';
import { lintPromptAny as lintPrompt, render, templateVars } from '../lib/prompt';
import { estimateTokens } from '../lib/tokens';
import { generate } from '../lib/gemini';
import { useSettings } from '../lib/settings';
import OpenIn from '../components/OpenIn';

const DEFAULT_TPL = `You are a senior {{domain}} reviewer writing for {{audience}}.

Review the document below and list the 5 most important issues.
For each issue give: the problem, why it matters, and a concrete fix.
Format: a numbered list, under 250 words in total.
Only use facts from the document. If something is unclear, say so instead of guessing.

<document>
{{document}}
</document>`;

export default function PromptSandbox({ big = false }: { big?: boolean }) {
  const [s] = useSettings();
  const [tpl, setTpl] = useWidgetState('tpl', DEFAULT_TPL);
  const [vars, setVars] = useWidgetState<Record<string, string>>('vars', { domain: 'SerDes', audience: 'a design review board', document: 'Paste a short spec or email here.' });
  const [temp, setTemp] = useWidgetState('temp', 0.3);
  const [out, setOut] = useWidgetState('out', '');
  const [busy, setBusy] = useState(false);
  const names = useMemo(() => templateVars(tpl), [tpl]);
  const rendered = render(tpl, vars);
  const lint = lintPrompt(rendered);
  const score = lint.filter((l) => l.ok).length;
  const run = async () => {
    setBusy(true);
    setOut('');
    try {
      setOut(await generate(s.geminiKey, s.chatModel, [{ role: 'user', text: rendered }], { temperature: temp }));
    } catch (e) {
      setOut(`⚠ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Frame title="Prompt sandbox" kind="Code / prompt sandbox with live output" note="Variables use {{name}}. Live output: the rendered prompt, a structure check and token estimate update as you type. Run it on your free Gemini key, or hand it to your subscriptions.">
      <div className={`grid gap-4 ${big ? 'xl:grid-cols-2' : 'lg:grid-cols-2'}`}>
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="ps-tpl">Template</label>
            <textarea id="ps-tpl" className={`input font-mono text-xs ${big ? 'h-72' : 'h-52'}`} value={tpl} onChange={(e) => setTpl(e.target.value)} />
          </div>
          {names.map((n) => (
            <div key={n}>
              <label className="label" htmlFor={`ps-${n}`}>{n}</label>
              <textarea id={`ps-${n}`} className="input h-16 text-xs" value={vars[n] ?? ''} onChange={(e) => setVars({ ...vars, [n]: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Tokens (est.)" value={estimateTokens(rendered).toLocaleString()} />
            <Stat label="Structure" value={`${score}/${lint.length}`} />
            <Stat label="Variables" value={String(names.length)} />
          </div>
          <ul className="space-y-1 text-xs" aria-label="Prompt structure check">
            {lint.map((l) => (
              <li key={l.id} className={l.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400'}>
                {l.ok ? '✓' : '○'} {l.label}{!l.ok && <span className="block pl-4 text-[11px] text-slate-500">{l.tip}</span>}
              </li>
            ))}
          </ul>
          <details>
            <summary className="cursor-pointer text-xs font-medium">Rendered prompt</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-100 p-2 text-[11px] dark:bg-slate-800">{rendered}</pre>
          </details>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-primary" onClick={run} disabled={busy}>{busy ? 'Running…' : `Run on Gemini (${s.chatModel})`}</button>
            <label className="flex items-center gap-1 text-xs">temp <input type="number" step="0.1" min="0" max="2" className="input !w-16 !py-1" value={temp} onChange={(e) => setTemp(Number(e.target.value))} /></label>
          </div>
          {!s.geminiKey && <p className="text-xs text-amber-700 dark:text-amber-300">No Gemini key yet. Add one in Settings, or use the buttons below.</p>}
          {out && <div className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60" aria-live="polite">{out}</div>}
          <OpenIn prompt={rendered} />
        </div>
      </div>
    </Frame>
  );
}
