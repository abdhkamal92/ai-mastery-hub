import { parseInline } from './inline';

/** A highlight is anchored to one block (e.g. "b12" or "b12-3" for a list item) and a character offset in its visible text. */
export interface Anchor { text: string; block?: string; start?: number }
export interface Range { start: number; end: number }

export const plainText = (md: string) => parseInline(md).map((p) => p.value).join('');

/** Ranges to mark in one block. Falls back to the first occurrence in this block if the text moved; never marks other blocks. */
export function rangesFor(block: string, plain: string, anchors: Anchor[]): Range[] {
  const out: Range[] = [];
  for (const a of anchors) {
    if (a.block !== block || !a.text) continue;
    let s = a.start ?? -1;
    if (s < 0 || plain.slice(s, s + a.text.length) !== a.text) s = plain.indexOf(a.text);
    if (s >= 0) out.push({ start: s, end: s + a.text.length });
  }
  return out.sort((x, y) => x.start - y.start);
}

/** Give old text-only highlights a home: the first block whose visible text contains them. */
export function adoptLegacy(blocks: { key: string; plain: string }[], anchors: Anchor[]): Anchor[] {
  return anchors.map((a) => {
    if (a.block) return a;
    const b = blocks.find((x) => x.plain.includes(a.text));
    return b ? { ...a, block: b.key, start: b.plain.indexOf(a.text) } : a;
  });
}

/** Split [from, to) of the visible text into marked and unmarked pieces. */
export function segments(from: number, to: number, ranges: Range[]): { text: [number, number]; marked: boolean }[] {
  const out: { text: [number, number]; marked: boolean }[] = [];
  let cur = from;
  for (const r of ranges) {
    const s = Math.max(r.start, from);
    const e = Math.min(r.end, to);
    if (e <= s || e <= cur) continue;
    if (s > cur) out.push({ text: [cur, s], marked: false });
    out.push({ text: [Math.max(s, cur), e], marked: true });
    cur = e;
  }
  if (cur < to) out.push({ text: [cur, to], marked: false });
  return out;
}
