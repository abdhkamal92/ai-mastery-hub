import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import OpenIn from '../components/OpenIn';
import type { InteractiveId } from '../content/types';
import { Interactive, INTERACTIVES, TYPE_NAMES } from '../interactives/registry';
import { WIDGET_PREFIX } from '../interactives/widgetState';
import { generate } from '../lib/gemini';
import { addVersion, checkOutput, detectLang, diffLines, lintPromptAny, render, templateVars, toEvalCsv, type CheckResult, type PromptVersion, type TestCase } from '../lib/prompt';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/store';
import { estimateTokens } from '../lib/tokens';

type Slot = 'A' | 'B';
interface Template { id: string; name: string; tpl: string; fav?: boolean; builtin?: boolean }
type Results = Record<string, Partial<Record<Slot, { out: string; check: CheckResult; manual?: boolean }>>>;

const uid = () => Math.random().toString(36).slice(2, 9);

const STARTERS: Template[] = [
  { id: 's-review', builtin: true, name: 'Design review', tpl: `You are a senior {{domain}} reviewer writing for {{audience}}.

Review the document below and list the 5 most important issues.
For each issue give: the problem, why it matters, and a concrete fix.
Format: a numbered list, under 250 words in total.
Only use facts from the document. If something is unclear, say so instead of guessing.

<document>
{{document}}
</document>` },
  { id: 's-paper', builtin: true, name: 'Paper summary (PhD)', tpl: `You are a hardware-security researcher reviewing papers on {{topic}}.

Summarise the paper below as a table with rows: contribution, method, results (with the paper's numbers), limitations, relevance to my thesis.
Keep it under 200 words. Example row: "Results | 0.98 reliability at 85 °C, 1,000 chips".
Only use the paper. If a number is not reported, write "not reported" instead of guessing.

<paper>
{{paper}}
</paper>` },
  { id: 's-quiz', builtin: true, name: 'Lecture quiz builder', tpl: `You are a university lecturer in {{course}} writing for third-year students.

Write 5 multiple-choice questions on the lecture notes below. For each: the question, 4 options, the correct letter, and one sentence on why.
Format: a numbered list. Example: "1. Why does a common-centroid layout reduce mismatch? A) … Answer: B, because …"
Only test what the notes cover. If the notes are too thin for 5 good questions, say so.

<notes>
{{notes}}
</notes>` },
  { id: 's-ar', builtin: true, name: 'ملخص اجتماع الفريق (عربي)', tpl: `أنت قائد فريق تصميم {{domain}}.

لخّص ملاحظات الاجتماع التالية في جدول من ثلاثة أعمدة: القرار، المسؤول، الموعد.
بحد أقصى ١٢٠ كلمة. مثال: "اعتماد مخطط الـ CTLE | أحمد | الخميس".
يجب أن تستخدم الملاحظات فقط، وإذا كان شيء غير واضح قل ذلك بدل التخمين.

<notes>
{{notes}}
</notes>` },
];

const TABS = ['Compare A/B', 'Test cases', 'Versions', 'Templates'] as const;
type Tab = (typeof TABS)[number];

function Score({ tpl }: { tpl: string }) {
  const lint = lintPromptAny(tpl);
  const ok = lint.filter((l) => l.ok).length;
  const lang = detectLang(tpl);
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className={`rounded-full px-2 py-0.5 font-bold text-white ${ok >= 6 ? 'bg-emerald-500' : ok >= 4 ? 'bg-amber-500' : 'bg-rose-500'}`}>{ok}/{lint.length}</span>
        <span className="chip">{lang === 'ar' ? 'Arabic' : lang === 'mixed' ? 'Arabic + English' : 'English'}</span>
        <span className="chip">~{estimateTokens(tpl).toLocaleString()} tokens</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {lint.map((l) => (
          <span key={l.id} title={l.ok ? l.label : l.tip} className={`rounded-md px-1.5 py-0.5 text-[10px] ${l.ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-slate-100 text-slate-500 dark:bg-white/5'}`}>{l.ok ? '✓' : '○'} {l.label}</span>
        ))}
      </div>
    </div>
  );
}

export default function Lab() {
  const [s] = useSettings();
  const [tab, setTab] = useStored<Tab>('pl-tab', 'Compare A/B');
  const [tplA, setA] = useStored('pl-a', STARTERS[0].tpl);
  const [tplB, setB] = useStored('pl-b', STARTERS[0].tpl.replace('list the 5 most important issues', 'list the 3 most important issues, ranked by risk to tape-out'));
  const [vars, setVars] = useStored<Record<string, string>>('pl-vars', { domain: 'SerDes', audience: 'a design review board', document: 'Paste a short spec or email here.' });
  const [outs, setOuts] = useStored<Partial<Record<Slot, string>>>('pl-outs', {});
  const [versions, setVersions] = useStored<PromptVersion[]>('prompt-versions', []);
  const [mine, setMine] = useStored<Template[]>('prompt-templates', []);
  const [cases, setCases] = useStored<TestCase[]>('pl-cases', []);
  const [results, setResults] = useStored<Results>('pl-results', {});
  const [busy, setBusy] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [pickV, setPickV] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  const [evalKey, setEvalKey] = useState(0);
  const evalRef = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<InteractiveId>('cost-latency');

  const names = useMemo(() => [...new Set([...templateVars(tplA), ...templateVars(tplB)])], [tplA, tplB]);
  const tplOf = (x: Slot) => (x === 'A' ? tplA : tplB);
  const setTpl = (x: Slot, v: string) => (x === 'A' ? setA(v) : setB(v));
  const snap = (x: Slot, label = x) => setVersions((l) => addVersion(l, { id: uid(), at: Date.now(), label, tpl: tplOf(x), score: lintPromptAny(tplOf(x)).filter((r) => r.ok).length }));

  const run1 = async (prompt: string, signal: AbortSignal) => generate(s.geminiKey, s.chatModel, [{ role: 'user', text: prompt }], { temperature: 0.2, signal });
  const runBoth = async () => {
    abort.current = new AbortController();
    setBusy('Running A and B…');
    snap('A');
    snap('B');
    try {
      for (const x of ['A', 'B'] as Slot[]) {
        setOuts((o) => ({ ...o, [x]: '…' }));
        try {
          const out = await run1(render(tplOf(x), vars), abort.current.signal);
          setOuts((o) => ({ ...o, [x]: out }));
        } catch (e) {
          setOuts((o) => ({ ...o, [x]: `⚠ ${(e as Error).message}` }));
        }
      }
    } finally {
      setBusy(null);
    }
  };
  const runCases = async () => {
    abort.current = new AbortController();
    snap('A');
    snap('B');
    const total = cases.length * 2;
    let done = 0;
    try {
      for (const c of cases) {
        for (const x of ['A', 'B'] as Slot[]) {
          if (abort.current.signal.aborted) return;
          setBusy(`Running ${++done}/${total}…`);
          let out: string;
          try {
            out = await run1(render(tplOf(x), { ...vars, ...c.vars }), abort.current.signal);
          } catch (e) {
            if (abort.current.signal.aborted) return;
            out = `⚠ ${(e as Error).message}`;
          }
          const check = out.startsWith('⚠') ? { pass: false, reasons: ['the call failed'] } : checkOutput(out, c);
          setResults((r) => ({ ...r, [c.id]: { ...r[c.id], [x]: { out, check } } }));
        }
      }
    } finally {
      setBusy(null);
    }
  };
  const passOf = (c: TestCase, x: Slot) => results[c.id]?.[x]?.check.pass;
  const toggle = (c: TestCase, x: Slot) => setResults((r) => {
    const cur = r[c.id]?.[x];
    const pass = !(cur?.check.pass ?? false);
    return { ...r, [c.id]: { ...r[c.id], [x]: { out: cur?.out ?? '', check: { pass, reasons: pass ? [] : ['marked as fail by you'] }, manual: true } } };
  });
  const scored = cases.filter((c) => passOf(c, 'A') !== undefined && passOf(c, 'B') !== undefined);
  const toEval = () => {
    localStorage.setItem(`${WIDGET_PREFIX}eval-playground:csv`, JSON.stringify(toEvalCsv(scored.map((c) => ({ id: c.id, a: !!passOf(c, 'A'), b: !!passOf(c, 'B') })))));
    setEvalKey((k) => k + 1);
    window.setTimeout(() => evalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  };
  const vSel = versions.find((v) => v.id === pickV);
  const templates = [...mine, ...STARTERS].sort((a, b) => Number(!!b.fav) - Number(!!a.fav));

  return (
    <div>
      <h1 className="text-2xl font-bold">Prompt lab</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Write two versions of a prompt, run them side by side, test them on cases, and let the Eval playground tell you whether B is really better. Scoring understands English and Arabic.</p>

      <div className="sticky top-14 z-10 my-4 flex gap-1 overflow-x-auto rounded-2xl bg-white/80 p-1 backdrop-blur dark:bg-[#071027]/80" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${tab === t ? 'text-white' : 'text-slate-600 dark:text-slate-300'}`}>
            {tab === t && <motion.span layoutId="pl-tab" className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500" />}
            <span className="relative">{t}{t === 'Test cases' && cases.length ? ` (${cases.length})` : ''}{t === 'Versions' && versions.length ? ` (${versions.length})` : ''}</span>
          </button>
        ))}
      </div>

      {names.length > 0 && (tab === 'Compare A/B' || tab === 'Test cases') && (
        <details className="card mb-4" open={tab === 'Compare A/B'}>
          <summary className="cursor-pointer text-sm font-semibold">Shared variables ({names.length})</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {names.map((n) => (
              <div key={n}>
                <label className="label" htmlFor={`pl-${n}`}>{n}</label>
                <textarea id={`pl-${n}`} className="input h-16 text-xs" value={vars[n] ?? ''} onChange={(e) => setVars({ ...vars, [n]: e.target.value })} />
              </div>
            ))}
          </div>
        </details>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          {tab === 'Compare A/B' && (
            <div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {(['A', 'B'] as Slot[]).map((x) => (
                  <div key={x} className="card min-w-0">
                    <div className="mb-2 flex items-center gap-2">
                      <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-black text-white ${x === 'A' ? 'bg-brand-600' : 'bg-violet-600'}`}>{x}</span>
                      <span className="font-semibold">Prompt {x}</span>
                      <button className="ml-auto text-xs text-slate-500 hover:underline" onClick={() => snap(x)}>Save version</button>
                      {x === 'A' && <button className="text-xs text-slate-500 hover:underline" onClick={() => { snap('B'); setB(tplA); }}>Copy to B</button>}
                    </div>
                    <textarea dir="auto" aria-label={`Prompt ${x}`} className="input h-56 font-mono text-xs" value={tplOf(x)} onChange={(e) => setTpl(x, e.target.value)} />
                    <div className="mt-2"><Score tpl={tplOf(x)} /></div>
                    {outs[x] && <div dir="auto" className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60" aria-live="polite">{outs[x]}</div>}
                    <div className="mt-2"><OpenIn prompt={render(tplOf(x), vars)} targets={['claude', 'chatgpt', 'gemini']} /></div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button className="btn-primary" disabled={!!busy || !s.geminiKey} onClick={runBoth}>{busy ?? `▶ Run A and B on Gemini (${s.chatModel})`}</button>
                {busy && <button className="btn-ghost" onClick={() => abort.current?.abort()}>Stop</button>}
                {!s.geminiKey && <span className="text-xs text-amber-700 dark:text-amber-300">Add a free Gemini key in Settings to run here, or use the Open in buttons on each prompt.</span>}
              </div>
            </div>
          )}

          {tab === 'Test cases' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">Each case sets its own values for the variables and says what a good answer must contain. Run A and B on every case, or mark pass/fail yourself, then send the results to the Eval playground.</p>
              {cases.map((c, i) => {
                const r = results[c.id];
                return (
                  <div key={c.id} className="card !p-3">
                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold">Case {i + 1}
                      {(['A', 'B'] as Slot[]).map((x) => (
                        <button key={x} onClick={() => toggle(c, x)} title={r?.[x]?.check.reasons.join(', ') || 'Tap to mark pass or fail'} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r?.[x] === undefined ? 'bg-slate-100 text-slate-500 dark:bg-white/5' : r[x]!.check.pass ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                          {x} {r?.[x] === undefined ? '–' : r[x]!.check.pass ? '✓' : '✗'}
                        </button>
                      ))}
                      <button className="ml-auto text-xs text-rose-600" onClick={() => setCases(cases.filter((y) => y.id !== c.id))}>Remove</button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {names.map((n) => (
                        <div key={n}>
                          <label className="label">{n}</label>
                          <textarea dir="auto" className="input h-14 text-xs" placeholder={vars[n]} value={c.vars[n] ?? ''} onChange={(e) => setCases(cases.map((y) => (y.id === c.id ? { ...y, vars: { ...y.vars, [n]: e.target.value } } : y)))} />
                        </div>
                      ))}
                      <div><label className="label">Must include (one per line)</label><textarea dir="auto" className="input h-14 text-xs" value={c.mustInclude} onChange={(e) => setCases(cases.map((y) => (y.id === c.id ? { ...y, mustInclude: e.target.value } : y)))} /></div>
                      <div><label className="label">Must not include (one per line)</label><textarea dir="auto" className="input h-14 text-xs" value={c.mustNot} onChange={(e) => setCases(cases.map((y) => (y.id === c.id ? { ...y, mustNot: e.target.value } : y)))} /></div>
                      <div><label className="label">Max words (0 = no limit)</label><input type="number" min={0} className="input" value={c.maxWords} onChange={(e) => setCases(cases.map((y) => (y.id === c.id ? { ...y, maxWords: Math.max(0, Number(e.target.value)) } : y)))} /></div>
                    </div>
                    {(r?.A?.out || r?.B?.out) && (
                      <details className="mt-2 text-xs"><summary className="cursor-pointer text-slate-500">Outputs</summary>
                        <div className="mt-1 grid gap-2 sm:grid-cols-2">{(['A', 'B'] as Slot[]).map((x) => <div key={x} dir="auto" className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60"><b>{x}:</b> {r?.[x]?.out}</div>)}</div>
                      </details>
                    )}
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn-ghost" onClick={() => setCases([...cases, { id: uid(), vars: {}, mustInclude: '', mustNot: 'As an AI', maxWords: 250 }])}>+ Add case</button>
                <button className="btn-primary" disabled={!!busy || !cases.length || !s.geminiKey} onClick={runCases}>{busy ?? `▶ Run ${cases.length * 2} calls on Gemini`}</button>
                {busy && <button className="btn-ghost" onClick={() => abort.current?.abort()}>Stop</button>}
                <button className="btn-ghost" disabled={scored.length < 2} onClick={toEval}>Analyse in Eval playground ({scored.length})</button>
              </div>
              {scored.length > 0 && <p className="text-sm">A passes <b>{scored.filter((c) => passOf(c, 'A')).length}/{scored.length}</b>, B passes <b>{scored.filter((c) => passOf(c, 'B')).length}/{scored.length}</b>. With few cases a difference can be luck: the Eval playground tells you how likely.</p>}
              <div ref={evalRef} className="scroll-mt-28">{evalKey > 0 && <Interactive key={evalKey} id="eval-playground" />}</div>
            </div>
          )}

          {tab === 'Versions' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.3fr]">
              <div className="card min-w-0 !p-2">
                {versions.length === 0 && <p className="p-2 text-sm text-slate-500">Versions are saved when you run, copy A to B, or press Save version.</p>}
                <ul className="max-h-[28rem] space-y-1 overflow-auto">
                  {versions.map((v) => (
                    <li key={v.id}>
                      <button onClick={() => setPickV(v.id)} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${pickV === v.id ? 'bg-brand-50 ring-1 ring-brand-300 dark:bg-brand-500/15' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}>
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-black text-white ${v.label === 'A' ? 'bg-brand-600' : 'bg-violet-600'}`}>{v.label}</span>
                        <span className="min-w-0 flex-1 truncate">{v.tpl.split('\n')[0]}</span>
                        <span className="shrink-0 text-slate-500">{v.score}/7 · {new Date(v.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card min-w-0">
                {vSel ? (
                  <>
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">Changes from this version to the current {vSel.label}</span>
                      <button className="btn-ghost ml-auto !py-1 text-xs" onClick={() => { snap('A'); setA(vSel.tpl); }}>Restore to A</button>
                      <button className="btn-ghost !py-1 text-xs" onClick={() => { snap('B'); setB(vSel.tpl); }}>Restore to B</button>
                      <button className="text-xs text-rose-600" onClick={() => { setVersions(versions.filter((v) => v.id !== vSel.id)); setPickV(null); }}>Delete</button>
                    </div>
                    <pre dir="auto" className="max-h-[26rem] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-2 text-[11px] leading-relaxed dark:bg-slate-900">
                      {diffLines(vSel.tpl, tplOf(vSel.label as Slot)).map((d, i) => (
                        <div key={i} className={d.type === 'add' ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200' : d.type === 'del' ? 'bg-rose-100 text-rose-900 line-through dark:bg-rose-500/15 dark:text-rose-200' : ''}>{d.type === 'add' ? '+ ' : d.type === 'del' ? '− ' : '  '}{d.text || ' '}</div>
                      ))}
                    </pre>
                  </>
                ) : <p className="text-sm text-slate-500">Pick a version to see what changed since then.</p>}
              </div>
            </div>
          )}

          {tab === 'Templates' && (
            <div className="space-y-3">
              <div className="card flex flex-wrap items-end gap-2 !p-3">
                <div className="min-w-0 flex-1"><label className="label" htmlFor="tpl-name">Save prompt A as a template</label><input id="tpl-name" className="input" placeholder="e.g. Weekly team update" value={tplName} onChange={(e) => setTplName(e.target.value)} /></div>
                <button className="btn-primary" disabled={!tplName.trim()} onClick={() => { setMine([{ id: uid(), name: tplName.trim(), tpl: tplA }, ...mine]); setTplName(''); }}>Save</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {templates.map((t) => (
                  <motion.div layout key={t.id} className="card !p-3">
                    <div className="mb-1 flex items-center gap-2">
                      <button aria-label={t.fav ? 'Remove from favourites' : 'Add to favourites'} className={`text-lg leading-none ${t.fav ? 'text-amber-400' : 'text-slate-300 hover:text-amber-400'}`} onClick={() => (t.builtin ? setMine([{ ...t, id: uid(), builtin: false, fav: true }, ...mine]) : setMine(mine.map((m) => (m.id === t.id ? { ...m, fav: !m.fav } : m))))}>★</button>
                      <span dir="auto" className="min-w-0 flex-1 truncate font-semibold">{t.name}</span>
                      {t.builtin ? <span className="chip">starter</span> : <button className="text-xs text-rose-600" onClick={() => setMine(mine.filter((m) => m.id !== t.id))}>Delete</button>}
                    </div>
                    <p dir="auto" className="line-clamp-3 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-400">{t.tpl}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button className="btn-ghost !py-1 text-xs" onClick={() => { snap('A'); setA(t.tpl); setTab('Compare A/B'); }}>Use as A</button>
                      <button className="btn-ghost !py-1 text-xs" onClick={() => { snap('B'); setB(t.tpl); setTab('Compare A/B'); }}>Use as B</button>
                      <span className="ml-auto text-[11px] text-slate-500">{lintPromptAny(t.tpl).filter((r) => r.ok).length}/7</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-10">
        <label htmlFor="tool" className="label">Open any other tool from the course</label>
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
