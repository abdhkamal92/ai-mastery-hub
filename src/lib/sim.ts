/** Pure maths behind the simulations (unit-tested in tests/sim.test.ts). */

export function softmaxT(logits: number[], temperature: number): number[] {
  if (temperature <= 0.001) {
    const m = logits.indexOf(Math.max(...logits));
    return logits.map((_, i) => (i === m ? 1 : 0));
  }
  const scaled = logits.map((l) => l / temperature);
  const mx = Math.max(...scaled);
  const ex = scaled.map((s) => Math.exp(s - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((e) => e / sum);
}

/** Apply top-k then nucleus (top-p) truncation and renormalise. */
export function truncate(probs: number[], topP: number, topK: number): number[] {
  const order = probs.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p);
  const keep = new Set<number>();
  let cum = 0;
  for (let r = 0; r < order.length; r++) {
    if (r >= topK) break;
    keep.add(order[r].i);
    cum += order[r].p;
    if (cum >= topP) break;
  }
  const kept = probs.map((p, i) => (keep.has(i) ? p : 0));
  const s = kept.reduce((a, b) => a + b, 0);
  return kept.map((p) => (s ? p / s : 0));
}

export function sampleIndex(probs: number[], u: number): number {
  let c = 0;
  for (let i = 0; i < probs.length; i++) {
    c += probs[i];
    if (u < c) return i;
  }
  return probs.length - 1;
}

/** Shannon entropy in bits. */
export function entropyBits(probs: number[]): number {
  return -probs.reduce((a, p) => (p > 0 ? a + p * Math.log2(p) : a), 0);
}

/** Wilson score interval for a binomial proportion (z = 1.96 for 95%). */
export function wilson(passes: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 0];
  const p = passes / n;
  const den = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

/** Exact two-sided McNemar test on discordant pairs b (A pass, B fail) and c (A fail, B pass). */
export function mcnemarP(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let tail = 0;
  for (let i = 0; i <= k; i++) tail += binom(n, i) * Math.pow(0.5, n);
  return Math.min(1, 2 * tail);
}

function binom(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/**
 * LLM-as-judge bias model. True preference q = P(A better). The judge prefers whatever sits in
 * the first slot with extra probability `position`, and the longer answer with extra `verbosity`.
 * Returns the measured win-rate of A when A is always shown first and is the longer answer,
 * and when order is swapped and averaged (verbosity bias survives swapping).
 */
export function judgeMeasured(q: number, position: number, verbosity: number, aLonger: boolean): { fixed: number; swapped: number } {
  const v = aLonger ? verbosity : -verbosity;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const aFirst = clamp(q + position + v);
  const bFirst = clamp(q - position + v);
  return { fixed: aFirst, swapped: (aFirst + bFirst) / 2 };
}

/**
 * Chunking simulation. A document of `docLen` characters holds facts at given [start, end) spans.
 * Retrieval returns the top-k chunks ranked by "fact density" (covered fact chars / sqrt(chunk len)),
 * a crude stand-in for embedding similarity being diluted in large chunks.
 * A question is answered if its whole fact sits inside one retrieved chunk.
 */
export function chunkRecall(docLen: number, facts: [number, number][], size: number, overlap: number, k: number): { recall: number; contextChars: number } {
  const chunks: [number, number][] = [];
  const stride = Math.max(1, size - overlap);
  for (let s = 0; s < docLen; s += stride) {
    chunks.push([s, Math.min(docLen, s + size)]);
    if (s + size >= docLen) break;
  }
  let hit = 0;
  for (const [fs, fe] of facts) {
    const scored = chunks
      .map(([cs, ce]) => {
        const cover = Math.max(0, Math.min(ce, fe) - Math.max(cs, fs));
        return { cs, ce, score: cover / Math.sqrt(ce - cs), full: cs <= fs && ce >= fe };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
    if (scored.some((c) => c.full && c.score > 0)) hit++;
  }
  return { recall: facts.length ? hit / facts.length : 0, contextChars: Math.min(docLen, k * size) };
}
