import { useMemo } from 'react';
import { useWidgetState } from './widgetState';
import { Frame, LineChart, Slider, Stat, rng } from './ui';
import { chunkRecall, judgeMeasured, mcnemarP, wilson } from '../lib/sim';

export function EvalPlayground() {
  const [n, setN] = useWidgetState('n', 30);
  const [pa, setPa] = useWidgetState('pa', 0.7);
  const [pb, setPb] = useWidgetState('pb', 0.8);
  const [corr, setCorr] = useWidgetState('corr', 0.6);
  const [seed, setSeed] = useWidgetState('seed', 3);
  const [csv, setCsv] = useWidgetState('csv', '');
  const results = useMemo(() => {
    if (csv.trim()) {
      return csv.trim().split(/\n/).slice(1).map((l) => l.split(',').map((x) => x.trim())).filter((r) => r.length >= 3).map((r) => ({ a: r[1] === '1', b: r[2] === '1' }));
    }
    const r = rng(seed * 31);
    // Correlated outcomes: some cases are hard for both versions.
    return Array.from({ length: n }, () => {
      const shared = r();
      const a = (r() < corr ? shared : r()) < pa;
      const b = (r() < corr ? shared : r()) < pb;
      return { a, b };
    });
  }, [csv, n, pa, pb, corr, seed]);
  const N = results.length;
  const A = results.filter((x) => x.a).length;
  const B = results.filter((x) => x.b).length;
  const b = results.filter((x) => x.a && !x.b).length;
  const c = results.filter((x) => !x.a && x.b).length;
  const p = mcnemarP(b, c);
  const [aLo, aHi] = wilson(A, N);
  const [bLo, bHi] = wilson(B, N);
  const ns = [10, 20, 30, 50, 75, 100, 150, 200, 300];
  return (
    <Frame title="Eval playground: is version B really better?" kind="Data analysis playground" note="McNemar's exact test compares paired results (same cases, two versions). Wilson intervals are 95%. Paste your own CSV with header: case,a_pass,b_pass (1/0).">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Test cases" value={n} min={5} max={300} onChange={setN} />
          <Slider label="True pass rate, version A" value={pa} min={0.1} max={0.99} step={0.01} onChange={setPa} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="True pass rate, version B" value={pb} min={0.1} max={0.99} step={0.01} onChange={setPb} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Case difficulty shared by A and B" value={corr} min={0} max={0.95} step={0.05} onChange={setCorr} fmt={(v) => v.toFixed(2)} />
          <button className="btn-ghost text-xs" onClick={() => setSeed(seed + 1)}>Re-run the eval (new random draw)</button>
          <details>
            <summary className="cursor-pointer text-xs font-medium">Use my own results (CSV)</summary>
            <textarea aria-label="CSV results" className="input mt-2 h-24 font-mono text-xs" placeholder={'case,a_pass,b_pass\n1,1,1\n2,0,1'} value={csv} onChange={(e) => setCsv(e.target.value)} />
          </details>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="A measured" value={`${N ? Math.round((A / N) * 100) : 0}%`} sub={`95% CI ${Math.round(aLo * 100)}-${Math.round(aHi * 100)}%`} />
            <Stat label="B measured" value={`${N ? Math.round((B / N) * 100) : 0}%`} sub={`95% CI ${Math.round(bLo * 100)}-${Math.round(bHi * 100)}%`} />
            <Stat label="Only A passed / only B" value={`${b} / ${c}`} sub="discordant pairs" />
            <Stat label="McNemar p-value" value={p.toFixed(3)} sub={p < 0.05 ? 'difference is significant' : 'could be noise'} />
          </div>
          <div className="flex h-6 overflow-hidden rounded" aria-label="Per-case results">
            {results.slice(0, 120).map((r, i) => (
              <div key={i} className={`flex-1 ${r.a && r.b ? 'bg-emerald-500' : r.a ? 'bg-sky-500' : r.b ? 'bg-brand-500' : 'bg-rose-500'}`} />
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-[11px]">
            <span><span className="mr-1 inline-block h-2 w-2 bg-emerald-500" />both pass</span>
            <span><span className="mr-1 inline-block h-2 w-2 bg-sky-500" />only A</span>
            <span><span className="mr-1 inline-block h-2 w-2 bg-brand-500" />only B</span>
            <span><span className="mr-1 inline-block h-2 w-2 bg-rose-500" />both fail</span>
          </div>
        </div>
      </div>
      <LineChart xs={ns} xLabel="number of test cases" yLabel="95% CI half-width (pp)" series={[{ name: 'CI width', color: '#e11d48', ys: ns.map((k) => { const [lo, hi] = wilson(Math.round(pb * k), k); return ((hi - lo) / 2) * 100; }) }]} marker={Math.min(300, N)} />
      <p className="text-xs text-slate-600 dark:text-slate-400">Lesson: with 30 cases, a 10-point difference is usually inside the noise. Grow the set to 100+ cases before trusting small improvements, and always compare versions on the same cases.</p>
    </Frame>
  );
}

export function JudgeBias() {
  const [q, setQ] = useWidgetState('q', 0.5);
  const [pos, setPos] = useWidgetState('pos', 0.1);
  const [verb, setVerb] = useWidgetState('verb', 0.08);
  const r = judgeMeasured(q, pos, verb, true);
  return (
    <Frame title="LLM-as-judge bias" kind="Parameter simulation" note="Simple additive bias model. Position and verbosity (length) preference in LLM judges are documented, for example in Zheng et al. 2023, “Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena”.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="True share of cases where A is better" value={q} min={0} max={1} step={0.01} onChange={setQ} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Position bias (prefers first slot)" value={pos} min={0} max={0.3} step={0.01} onChange={setPos} fmt={(v) => `+${Math.round(v * 100)} pp`} />
          <Slider label="Verbosity bias (prefers longer)" value={verb} min={0} max={0.3} step={0.01} onChange={setVerb} fmt={(v) => `+${Math.round(v * 100)} pp`} />
          <p className="text-xs text-slate-600 dark:text-slate-400">Scenario: answer A is always longer, and a naive harness always shows A first.</p>
        </div>
        <div className="grid grid-cols-1 gap-2">
          <Stat label="True A win rate" value={`${Math.round(q * 100)}%`} />
          <Stat label="Judge says (A always first)" value={`${Math.round(r.fixed * 100)}%`} sub={`error ${Math.round((r.fixed - q) * 100)} pp`} />
          <Stat label="Judge says (order swapped and averaged)" value={`${Math.round(r.swapped * 100)}%`} sub={`error ${Math.round((r.swapped - q) * 100)} pp: swapping fixes position, not length`} />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">Mitigations: randomise or swap order, ask for a rubric score before the verdict, cap or normalise length, and check the judge against 30-50 human labels before trusting it.</p>
    </Frame>
  );
}

export function ChunkRecall() {
  const [size, setSize] = useWidgetState('size', 800);
  const [overlap, setOverlap] = useWidgetState('overlap', 100);
  const [k, setK] = useWidgetState('k', 4);
  const facts = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 40 }, () => { const s = Math.floor(r() * 19000); return [s, s + 120 + Math.floor(r() * 380)] as [number, number]; });
  }, []);
  const sizes = [100, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000];
  const ov = Math.min(overlap, size - 50);
  const now = chunkRecall(20000, facts, size, ov, k);
  return (
    <Frame title="Chunk size versus retrieval recall" kind="Parameter simulation" note="Simplified model: a 20,000-character document with 40 facts of 120-500 characters. Retrieval ranks chunks by how densely they contain the fact. Use it for intuition, then measure on your own corpus.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Chunk size (characters)" value={size} min={100} max={3000} step={50} onChange={setSize} />
          <Slider label="Overlap (characters)" value={ov} min={0} max={Math.max(0, size - 50)} step={25} onChange={setOverlap} />
          <Slider label="Top-k chunks retrieved" value={k} min={1} max={10} onChange={setK} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Recall" value={`${Math.round(now.recall * 100)}%`} sub="facts retrieved whole" />
            <Stat label="Context sent" value={`~${Math.round(now.contextChars / 4).toLocaleString()} tok`} sub="cost per question" />
          </div>
        </div>
        <LineChart xs={sizes} xLabel="chunk size (characters)" yLabel="recall" yMax={1} marker={size}
          series={[
            { name: `overlap ${ov}`, color: '#4f46e5', ys: sizes.map((s) => chunkRecall(20000, facts, s, Math.min(ov, s - 50), k).recall) },
            { name: 'no overlap', color: '#94a3b8', ys: sizes.map((s) => chunkRecall(20000, facts, s, 0, k).recall) },
          ]} />
      </div>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">Notice the trade-off: tiny chunks cut facts in half, huge chunks retrieve whole facts but cost many tokens and dilute relevance. Overlap buys recall for a little extra storage.</p>
    </Frame>
  );
}
