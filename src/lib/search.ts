/** Small client-side search over chapters, sections, glossary terms and interactives (no dependency, ~1 ms per query). */
export type HitKind = 'chapter' | 'section' | 'term' | 'interactive';
export interface Doc {
  kind: HitKind;
  title: string;
  text: string;
  to: string;
  chapter?: string;
}
export interface Hit extends Doc {
  score: number;
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ');
const words = (s: string) => norm(s).split(/\s+/).filter(Boolean);
const KIND_WEIGHT: Record<HitKind, number> = { chapter: 1.3, interactive: 1.1, term: 1.05, section: 1 };

/**
 * Every query word must match (as a word prefix) in the title or text. Title matches count triple,
 * an exact title or phrase match gets a bonus. Results are capped per kind so one kind can't flood the list.
 */
/** Pre-tokenized fields, built once per doc and reused for every keystroke. */
const prepared = new WeakMap<Doc, { tw: string[]; xw: string[]; nt: string; nx: string }>();
function prep(d: Doc) {
  let p = prepared.get(d);
  if (!p) {
    p = { tw: [...new Set(words(d.title))], xw: [...new Set(words(d.text))], nt: norm(d.title).trim(), nx: norm(d.text) };
    prepared.set(d, p);
  }
  return p;
}

export function search(docs: Doc[], query: string, limit = 24): Hit[] {
  const q = words(query);
  if (!q.length) return [];
  const phrase = norm(query).trim();
  const hits: Hit[] = [];
  for (const d of docs) {
    const { tw, xw, nt, nx } = prep(d);
    let score = 0;
    let all = true;
    for (const w of q) {
      const inTitle = tw.some((t) => t.startsWith(w));
      const inText = !inTitle && xw.some((t) => t.startsWith(w));
      if (!inTitle && !inText) {
        all = false;
        break;
      }
      score += inTitle ? 3 : 1;
    }
    if (!all) continue;
    if (nt === phrase) score += 6;
    else if (nt.includes(phrase)) score += 3;
    else if (phrase.includes(' ') && nx.includes(phrase)) score += 2;
    hits.push({ ...d, score: score * KIND_WEIGHT[d.kind] });
  }
  hits.sort((a, b) => b.score - a.score || a.title.length - b.title.length);
  const perKind: Record<string, number> = {};
  return hits.filter((h) => (perKind[h.kind] = (perKind[h.kind] ?? 0) + 1) <= 8).slice(0, limit);
}

/** Short excerpt around the first query word. */
export function snippet(text: string, query: string, len = 140): string {
  const q = words(query)[0];
  const lower = text.toLowerCase();
  const at = q ? lower.search(new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)) : -1;
  const start = Math.max(0, at < 0 ? 0 : at - Math.min(40, Math.floor(len / 3)));
  const s = text.slice(start, start + len).replace(/\*\*|`/g, '');
  return (start > 0 ? '…' : '') + s + (start + len < text.length ? '…' : '');
}
