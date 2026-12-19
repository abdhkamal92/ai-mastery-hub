/** Pick the handful of AI news items worth a glance today, and group the rest for the News tab. */
export interface NewsItem {
  title: string;
  link: string;
  summary: string;
  date: string;
  source: string;
  platform: string;
  topics?: string[];
  upvotes?: number;
}

export type NewsKind = 'paper' | 'release' | 'vendor' | 'article';

export function kindOf(i: NewsItem): NewsKind {
  if (i.topics?.includes('paper') || i.platform === 'research') return 'paper';
  if (i.topics?.includes('release')) return 'release';
  if (['openai', 'google', 'microsoft', 'anthropic', 'mcp'].includes(i.platform)) return 'vendor';
  return 'article';
}

const STOP = new Set('the a an and or of for to in on with by from at is are be as it its this that your you we our new how what why into via using use about over more than now can will just get make'.split(' '));
const HOT = /\b(launch|introduc|announc|releas|available|open[- ]?source|agent|agentic|mcp|reasoning|benchmark|state of the art|gpt-?\d|claude|gemini|copilot|codex|llama|qwen|deepseek|mistral|context window|price|pricing)\b/i;
const VERSION_ONLY = /^\s*(v|version\s*)?\d+\.\d+(\.\d+)?\b/i;

export function keywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9.\- ]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w)),
  );
}

/**
 * Score = freshness (half-life 3 days) x (1 + buzz), where buzz counts other sources covering
 * the same story in the last week, plus hot-topic and community-upvote bonuses.
 * Bare version-number release notes are pushed down: they are rarely what people talk about.
 */
const kwCache = new WeakMap<NewsItem, { title: Set<string>; body: Set<string>; t: number }>();
function feats(i: NewsItem) {
  let f = kwCache.get(i);
  if (!f) {
    f = { title: keywords(i.title), body: keywords(i.title + ' ' + i.summary.slice(0, 200)), t: Date.parse(i.date) };
    kwCache.set(i, f);
  }
  return f;
}

export function trendScore(item: NewsItem, all: NewsItem[], now = Date.now()): number {
  const me = feats(item);
  const ageDays = Math.max(0, (now - me.t) / 864e5);
  const fresh = Math.pow(0.5, ageDays / 3);
  const sources = new Set<string>();
  if (me.title.size >= 2) {
    for (const o of all) {
      if (o.source === item.source || o.link === item.link || sources.has(o.source)) continue;
      const of = feats(o);
      if (Math.abs(of.t - me.t) > 7 * 864e5) continue;
      let shared = 0;
      for (const w of me.title) if (of.body.has(w) && ++shared >= 2) break;
      if (shared >= 2) sources.add(o.source);
    }
  }
  const buzz = sources.size;
  const hot = HOT.test(item.title) ? 0.6 : HOT.test(item.summary) ? 0.2 : 0;
  const votes = item.upvotes ? Math.min(1.5, Math.log10(1 + item.upvotes) / 1.5) : 0;
  const penalty = VERSION_ONLY.test(item.title) ? 0.35 : 1;
  return fresh * (1 + buzz + hot + votes) * penalty;
}

/** All items sorted by trend score (keywords are computed once per item and cached). */
export function rankTrending(items: NewsItem[], now = Date.now()): NewsItem[] {
  return items.map((i) => ({ i, s: trendScore(i, items, now) })).sort((a, b) => b.s - a.s).map((x) => x.i);
}

/** Top `n` stories, at most one per source so a single busy feed can't fill the list. */
export function topTrending(items: NewsItem[], n = 4, now = Date.now()): NewsItem[] {
  const out: NewsItem[] = [];
  const used = new Set<string>();
  for (const i of rankTrending(items, now)) {
    if (used.has(i.source)) continue;
    used.add(i.source);
    out.push(i);
    if (out.length === n) break;
  }
  return out;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const m = Math.round((now - Date.parse(iso)) / 6e4);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString();
}
