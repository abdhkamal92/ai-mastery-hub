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
    const dated = Boolean(dateRaw) && !Number.isNaN(Date.parse(dateRaw));
    const date = dated ? new Date(dateRaw).toISOString() : new Date().toISOString();
    return { title, link, summary, date, ...(dated ? {} : { undated: true }), source: feed.name, platform: feed.platform };
  }).filter((i) => i.title && i.link);
}

/**
 * Hugging Face "Daily Papers" (community-upvoted papers): https://huggingface.co/api/daily_papers
 * Parsed defensively; upvotes are kept so the app can rank trending papers.
 */
export function itemsFromHfPapers(json, feed) {
  const arr = Array.isArray(json) ? json : [];
  return arr.map((e) => {
    const p = e?.paper ?? e ?? {};
    const id = p.id ?? e?.id;
    const title = stripHtml(p.title ?? e?.title ?? '');
    const dateRaw = e?.publishedAt ?? p.publishedAt;
    const dated = Boolean(dateRaw) && !Number.isNaN(Date.parse(dateRaw));
    return {
      title,
      link: id ? `https://huggingface.co/papers/${id}` : '',
      summary: stripHtml(p.summary ?? p.ai_summary ?? '').slice(0, 400),
      date: dated ? new Date(dateRaw).toISOString() : new Date().toISOString(),
      ...(dated ? {} : { undated: true }),
      source: feed.name,
      platform: feed.platform,
      upvotes: Number(p.upvotes ?? e?.upvotes ?? 0) || 0,
    };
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
  // A feed entry without a date gets "now"; keep the date we first saw it instead, so it doesn't look fresh every day.
  const firstSeen = new Map(existing.map((e) => [e.link, e.date]));
  incoming = incoming.map((i) => (i.undated && firstSeen.has(i.link) ? { ...i, date: firstSeen.get(i.link) } : i));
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
