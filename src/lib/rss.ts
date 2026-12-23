import type { NewsSource } from '../content/newsSources';
import type { NewsItem } from './trending';

/** Parse RSS 2.0, RSS 1.0 (RDF) and Atom in the browser, and merge feeds the same way the daily job does. */

const TOPICS: [string, RegExp][] = [
  ['model', /\b(new model|models?\b.*\b(launch|release|available)|gpt-?\d|claude (opus|sonnet|haiku|fable)|gemini \d|flash-lite|llama \d|qwen|mistral)/i],
  ['pricing', /\b(pric(e|es|ing)|cost|free tier|rate limit|plan|subscription)\b/i],
  ['agents', /\b(agent|agentic|tool use|function calling|computer use|mcp|codex|claude code)\b/i],
  ['research', /\b(arxiv|paper|benchmark|study|we propose|evaluation)\b/i],
  ['security', /\b(security|injection|jailbreak|vulnerab|safety|privacy|cve)\b/i],
  ['deprecation', /\b(deprecat|sunset|retire|shut ?down|end of life)\b/i],
];

export const tagTopics = (text: string) => TOPICS.filter(([, re]) => re.test(text)).map(([t]) => t);
export const normTitle = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

export function stripHtml(s: string | null | undefined): string {
  return String(s ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

const first = (el: Element, ...names: string[]) => {
  for (const n of names) {
    const hit = el.getElementsByTagName(n)[0];
    if (hit?.textContent) return hit.textContent;
  }
  return '';
};

export function parseFeedXml(xml: string, src: NewsSource, now = new Date()): NewsItem[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Not a valid RSS or Atom feed');
  const entries = Array.from(doc.getElementsByTagName('item')).concat(Array.from(doc.getElementsByTagName('entry')));
  return entries
    .map((e): NewsItem => {
      let link = '';
      const links = Array.from(e.getElementsByTagName('link'));
      const alt = links.find((l) => l.getAttribute('href') && (!l.getAttribute('rel') || l.getAttribute('rel') === 'alternate'));
      link = alt?.getAttribute('href') ?? links[0]?.textContent?.trim() ?? '';
      const dateRaw = first(e, 'pubDate', 'published', 'updated', 'dc:date');
      const t = Date.parse(dateRaw);
      return {
        title: stripHtml(first(e, 'title')),
        link,
        summary: stripHtml(first(e, 'description', 'summary', 'content')).slice(0, 400),
        date: (Number.isNaN(t) ? now : new Date(t)).toISOString(),
        source: src.name,
        platform: src.platform,
      };
    })
    .filter((i) => i.title && /^https?:\/\//.test(i.link));
}

export function applyFilters(items: NewsItem[], src: NewsSource): NewsItem[] {
  let out = items;
  if (src.filter) {
    const re = new RegExp(src.filter, 'i');
    out = out.filter((i) => re.test(`${i.title} ${i.summary}`));
  }
  if (src.exclude) {
    const ex = new RegExp(src.exclude, 'i');
    out = out.filter((i) => !ex.test(i.title));
  }
  return out.slice(0, 40).map((i) => ({ ...i, topics: [...new Set([...(src.kind ? [src.kind] : []), ...tagTopics(`${i.title} ${i.summary}`)])] }));
}

/** Newest first, deduplicated by link and normalised title, within `days`, at most `max`. */
export function mergeNews(lists: NewsItem[][], { max = 300, days = 90, now = Date.now() } = {}): NewsItem[] {
  const seenL = new Set<string>();
  const seenT = new Set<string>();
  const out: NewsItem[] = [];
  for (const it of lists.flat().sort((a, b) => b.date.localeCompare(a.date))) {
    const nt = normTitle(it.title);
    if (seenL.has(it.link) || seenT.has(nt) || now - Date.parse(it.date) > days * 864e5) continue;
    seenL.add(it.link);
    seenT.add(nt);
    out.push(it);
  }
  return out.slice(0, max);
}
