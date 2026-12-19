import type { NewsItem } from './trending';

/** Saved news keeps the whole item so it survives after it rotates out of the daily feed. */
export function toggleSaved(saved: NewsItem[], item: NewsItem): NewsItem[] {
  return saved.some((s) => s.link === item.link) ? saved.filter((s) => s.link !== item.link) : [item, ...saved];
}

/** Older versions stored links only; recover what we can from the current feed. */
export function migrateSaved(legacy: string[], items: NewsItem[], saved: NewsItem[]): NewsItem[] {
  const have = new Set(saved.map((s) => s.link));
  const byLink = new Map(items.map((i) => [i.link, i]));
  const out = [...saved];
  for (const link of legacy) {
    if (have.has(link)) continue;
    out.push(byLink.get(link) ?? { title: link, link, summary: '', source: 'Saved link', date: '', platform: '' });
  }
  return out;
}
