/** Retrieval helpers used by the document chat and the chunking simulation. */
export interface Chunk {
  id: string;
  docId: string;
  page: number;
  text: string;
}

/** Split text into overlapping chunks on sentence boundaries where possible. */
export function chunkText(text: string, size = 800, overlap = 150): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (overlap >= size) throw new Error('overlap must be smaller than size');
  const out: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(clean.length, start + size);
    if (end < clean.length) {
      const stop = clean.lastIndexOf('. ', end);
      if (stop > start + size * 0.5) end = stop + 1;
    }
    out.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return out;
}

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (a.length !== b.length) throw new Error('vector length mismatch');
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

export function topK<T>(query: ArrayLike<number>, items: { vec: ArrayLike<number>; item: T }[], k: number): { score: number; item: T }[] {
  return items
    .map((x) => ({ score: cosine(query, x.vec), item: x.item }))
    .sort((p, q) => q.score - p.score)
    .slice(0, k);
}

/** Keyword score (BM25-lite) for hybrid search when no embeddings are available. */
export function keywordScore(query: string, text: string): number {
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  if (!terms.length) return 0;
  const lower = text.toLowerCase();
  let score = 0;
  for (const t of new Set(terms)) {
    const hits = lower.split(t).length - 1;
    if (hits) score += 1 + Math.log(hits);
  }
  return score / terms.length;
}

/** Build a grounded prompt with numbered sources for citation. */
export function groundedPrompt(question: string, hits: { title: string; page: number; text: string }[]): string {
  const ctx = hits.map((h, i) => `[${i + 1}] (${h.title}, p.${h.page})\n${h.text}`).join('\n\n');
  return [
    'Answer the question using ONLY the sources below.',
    'Cite sources inline as [1], [2]. If the sources do not contain the answer, say so plainly.',
    '',
    'SOURCES:',
    ctx,
    '',
    `QUESTION: ${question}`,
  ].join('\n');
}

/**
 * Hybrid retrieval with reciprocal-rank fusion: chunks with embeddings are ranked by cosine similarity,
 * every chunk (indexed or not) is ranked by keywords, and the two rankings are fused. Documents that are
 * not indexed yet still show up through the keyword ranking.
 */
export function hybridRank<T extends { text: string; vec?: ArrayLike<number> }>(chunks: T[], query: string, qvec: ArrayLike<number> | null, k = 6, c = 60): { item: T; score: number }[] {
  const fused = new Map<T, number>();
  const kw = chunks.map((item) => ({ item, s: keywordScore(query, item.text) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  kw.forEach((x, r) => fused.set(x.item, (fused.get(x.item) ?? 0) + 1 / (c + r + 1)));
  if (qvec) {
    const vs = chunks.filter((x) => x.vec).map((item) => ({ item, s: cosine(qvec, item.vec!) })).sort((a, b) => b.s - a.s).slice(0, 50);
    vs.forEach((x, r) => fused.set(x.item, (fused.get(x.item) ?? 0) + 1 / (c + r + 1)));
  }
  return [...fused.entries()].map(([item, score]) => ({ item, score })).sort((a, b) => b.score - a.score).slice(0, k);
}
