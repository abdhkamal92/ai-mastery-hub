import { useMemo } from 'react';
import { useWidgetState } from './widgetState';
import { motion, AnimatePresence } from 'framer-motion';
import { Bars, Frame, Slider, Stat, rng } from './ui';
import { entropyBits, sampleIndex, softmaxT, truncate } from '../lib/sim';

const TOKENS = ['electromigration', 'latch-up', 'ESD', 'IR drop', 'crosstalk', 'timing', 'a cosmic ray', 'the coffee machine'];
const LOGITS = [3.1, 2.6, 2.4, 2.0, 1.6, 1.3, 0.2, -1.2];

export default function SamplingSim() {
  const [t, setT] = useWidgetState('t', 1);
  const [p, setP] = useWidgetState('p', 0.95);
  const [k, setK] = useWidgetState('k', 8);
  const [seed, setSeed] = useWidgetState('seed', 1);
  const probs = useMemo(() => truncate(softmaxT(LOGITS, t), p, k), [t, p, k]);
  const samples = useMemo(() => {
    const r = rng(seed * 997);
    return Array.from({ length: 12 }, () => TOKENS[sampleIndex(probs, r())]);
  }, [probs, seed]);
  const kept = probs.filter((x) => x > 0).length;
  return (
    <Frame title="Sampling: temperature, top-p, top-k" kind="Parameter simulation" note="Toy logits for one next-token decision. Real models choose among ~100k-200k tokens, but the maths is the same.">
      <p className="mb-3 text-sm text-slate-700 dark:text-slate-300">Prompt: <em>“The test chip failed in the field because of …”</em></p>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-3">
          <Slider label="Temperature" value={t} min={0} max={2} step={0.05} onChange={setT} fmt={(v) => v.toFixed(2)} />
          <Slider label="Top-p (nucleus)" value={p} min={0.05} max={1} step={0.01} onChange={setP} fmt={(v) => v.toFixed(2)} />
          <Slider label="Top-k" value={k} min={1} max={8} onChange={setK} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Tokens still possible" value={`${kept} / ${TOKENS.length}`} />
            <Stat label="Entropy" value={`${entropyBits(probs).toFixed(2)} bits`} sub="higher = more varied" />
          </div>
        </div>
        <Bars data={TOKENS.map((tk, i) => ({ label: tk, value: probs[i] }))} max={1} fmt={(v) => `${(v * 100).toFixed(1)}%`} />
      </div>
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">12 sampled completions</span>
          <button className="btn-ghost !py-1 text-xs" onClick={() => setSeed((s) => s + 1)}>Resample</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <AnimatePresence mode="popLayout">
            {samples.map((s, i) => (
              <motion.span key={`${seed}-${i}`} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }} className="chip">{s}</motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">Try: temperature 0 gives the same answer every time (good for extraction). Temperature 1.5 with top-p 1 lets “the coffee machine” through. Top-p 0.5 keeps variety but cuts the absurd tail.</p>
    </Frame>
  );
}
