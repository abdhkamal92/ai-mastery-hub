// Fetch AI news feeds, dedupe, tag and write public/news.json. Run daily by GitHub Actions.
import { readFile, writeFile } from 'node:fs/promises';
import { XMLParser } from 'fast-xml-parser';
import { filterItems, itemsFromHfPapers, itemsFromParsed, mergeItems } from './news-lib.mjs';

// The same 8 sources the Android app reads directly.
const feeds = JSON.parse(await readFile(new URL('../src/content/newsSources.json', import.meta.url), 'utf8'));
const names = new Set(feeds.map((f) => f.name));
const outPath = new URL('../public/news.json', import.meta.url);
let existing = [];
try { existing = (JSON.parse(await readFile(outPath, 'utf8')).items ?? []).filter((i) => names.has(i.source)); } catch { /* first run */ }

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
const status = [];
const incoming = [];
for (const feed of feeds) {
  try {
    const res = await fetch(feed.url, { headers: { 'User-Agent': 'ai-mastery-hub-news/1.0 (+github actions)' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = feed.format === 'hf-papers' ? itemsFromHfPapers(await res.json(), feed) : itemsFromParsed(parser.parse(await res.text()), feed);
    const items = filterItems(parsed, feed).slice(0, 40);
    incoming.push(...items);
    status.push({ source: feed.name, ok: true, count: items.length });
  } catch (e) {
    status.push({ source: feed.name, ok: false, error: String(e.message ?? e) });
  }
}
const items = mergeItems(existing, incoming);
await writeFile(outPath, JSON.stringify({ updatedAt: new Date().toISOString(), sources: status, items }, null, 1));
console.log(`news.json: ${items.length} items; ` + status.map((s) => `${s.source}: ${s.ok ? s.count : 'FAIL ' + s.error}`).join(' | '));
