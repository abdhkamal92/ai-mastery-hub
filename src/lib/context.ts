/** Context-window budget and prompt-caching arithmetic for the context and memory chapter. */
export interface Part { key: string; label: string; tokens: number; stable: boolean }

export interface Budget {
  used: number;
  free: number;
  overflow: number;
  /** tokens of history that compaction must remove to fit (0 if it fits) */
  compactBy: number;
  stablePrefix: number;
  variable: number;
}

/** window = total context; reserve = tokens kept free for the model's output. */
export function budget(parts: Part[], window: number, reserve: number): Budget {
  const used = parts.reduce((a, p) => a + p.tokens, 0);
  const cap = Math.max(0, window - reserve);
  const overflow = Math.max(0, used - cap);
  // the stable prefix is the run of stable parts from the start (caching needs an identical prefix)
  let stablePrefix = 0;
  for (const p of parts) { if (!p.stable) break; stablePrefix += p.tokens; }
  const history = parts.find((p) => p.key === 'history')?.tokens ?? 0;
  return { used, free: Math.max(0, cap - used), overflow, compactBy: Math.min(history, overflow), stablePrefix, variable: used - stablePrefix };
}

export interface CacheCost { withoutCache: number; withCache: number; savingPct: number }

/**
 * Input cost of `calls` requests that share a cached prefix.
 * The first call writes the cache (writeMult × base), later calls read it (readMult × base).
 * Prices per million tokens. Assumes the cache stays warm between calls.
 */
export function cacheCost(prefix: number, variable: number, calls: number, pricePerM: number, writeMult = 1.25, readMult = 0.1): CacheCost {
  const base = (t: number) => (t * pricePerM) / 1e6;
  const withoutCache = calls * base(prefix + variable);
  const withCache = calls <= 0 ? 0 : base(prefix) * writeMult + (calls - 1) * base(prefix) * readMult + calls * base(variable);
  const savingPct = withoutCache > 0 ? Math.round((1 - withCache / withoutCache) * 100) : 0;
  return { withoutCache, withCache, savingPct };
}
