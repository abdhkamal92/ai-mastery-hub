// Pure helpers for the news fetcher (unit-tested in tests/news.test.ts).
export const TOPICS = [
  ['model', /\b(new model|models?\b.*\b(launch|release|available)|gpt-?\d|claude (opus|sonnet|haiku|fable)|gemini \d|flash-lite|llama \d|qwen|mistral)/i],
  ['pricing', /\b(pric(e|es|ing)|cost|free tier|rate limit|plan|subscription)\b/i],
  ['agents', /\b(agent|agentic|tool use|function calling|computer use|mcp|codex|claude code)\b/i],
  ['research', /\b(arxiv|paper|benchmark|study|we propose|evaluation)\b/i],
  ['security', /\b(security|injection|jailbreak|vulnerab|safety|privacy|cve)\b/i],
  ['deprecation', /\b(deprecat|sunset|retire|shut ?down|end of life)\b/i],
];

export function tagTopics(text) {
  return TOPICS.filter(([, re]) => re.test(text)).map(([t]) => t);
}

export function normTitle(t) {
  return String(t).toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
}

export function stripHtml(s) {
  return String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
}

function text(v) {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return text(v[0]);
  return v['#text'] ?? v['@_href'] ?? '';
}

/** Normalise a parsed RSS 2.0 / Atom / RDF object into items. */
export function itemsFromParsed(parsed, feed) {
  const rss = parsed?.rss?.channel?.item ?? parsed?.['rdf:RDF']?.item;
  const atom = parsed?.feed?.entry;
  const raw = [].concat(rss ?? atom ?? []);
  return raw.map((e) => {
    let link = text(e.link);
    if (Array.isArray(e.link)) {
      const alt = e.link.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate');
      link = alt?.['@_href'] ?? text(e.link);
    } else if (e.link && typeof e.link === 'object') link = e.link['@_href'] ?? text(e.link);
    const title = stripHtml(text(e.title));
    const summary = stripHtml(text(e.description ?? e.summary ?? e.content)).slice(0, 400);
    const dateRaw = text(e.pubDate ?? e.published ?? e.updated ?? e['dc:date']);
    const date = dateRaw && !Number.isNaN(Date.parse(dateRaw)) ? new Date(dateRaw).toISOString() : new Date().toISOString();
    return { title, link, summary, date, source: feed.name, platform: feed.platform };
  }).filter((i) => i.title && i.link);
}

export function filterItems(items, feed) {
  let out = items;
  if (feed.filter) {
    const re = new RegExp(feed.filter, 'i');
    out = out.filter((i) => re.test(i.title + ' ' + i.summary));
  }
  if (feed.exclude) {
    const ex = new RegExp(feed.exclude, 'i');
    out = out.filter((i) => !ex.test(i.title));
  }
  if (feed.kind) out = out.map((i) => ({ ...i, topics: [...new Set([feed.kind, ...tagTopics(i.title + ' ' + i.summary)])] }));
  return out;
}

/** Merge new items into existing ones, dedupe by link and normalised title, keep newest `max` within `days`. */
export function mergeItems(existing, incoming, { max = 400, days = 90, now = Date.now() } = {}) {
  const seenLink = new Set();
  const seenTitle = new Set();
  const out = [];
  for (const it of [...incoming, ...existing].sort((a, b) => b.date.localeCompare(a.date))) {
    const nt = normTitle(it.title);
    if (seenLink.has(it.link) || seenTitle.has(nt)) continue;
    if (now - Date.parse(it.date) > days * 864e5) continue;
    seenLink.add(it.link);
    seenTitle.add(nt);
    out.push({ ...it, topics: it.topics ?? tagTopics(it.title + ' ' + it.summary) });
  }
  return out.slice(0, max);
}
