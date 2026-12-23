import { useEffect, useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import type { NewsItem } from './trending';
import { NEWS_SOURCES } from '../content/newsSources';
import { applyFilters, mergeNews, parseFeedXml } from './rss';
import { readKey, writeKey } from './store';

export interface Feed {
  updatedAt: string | null;
  sources: { source: string; ok: boolean; count?: number; error?: string }[];
  items: NewsItem[];
}

/** The daily snapshot on GitHub Pages (served with CORS open). */
const LIVE = 'https://abdhkamal92.github.io/ai-mastery-hub/news.json';
/** Re-check the feed when the app comes back to the foreground after this long. */
const STALE_MS = 30 * 60 * 1000;
const CACHE_KEY = 'news-cache';
const SOURCE_NAMES = new Set(NEWS_SOURCES.map((s) => s.name));

const onlyOurSources = (f: Feed): Feed => ({ ...f, items: f.items.filter((i) => SOURCE_NAMES.has(i.source)), sources: f.sources.filter((s) => SOURCE_NAMES.has(s.source)) });

/** Android app: read the 8 RSS/Atom feeds directly with native HTTP (no CORS), merged with the last update. */
async function loadDirect(prev: NewsItem[]): Promise<Feed> {
  const { CapacitorHttp } = await import('@capacitor/core');
  const results = await Promise.allSettled(
    NEWS_SOURCES.map(async (src) => {
      const r = await CapacitorHttp.get({ url: src.url, responseType: 'text', connectTimeout: 10000, readTimeout: 15000, headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } });
      if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
      return applyFilters(parseFeedXml(String(r.data), src), src);
    }),
  );
  const sources = results.map((r, i) => (r.status === 'fulfilled' ? { source: NEWS_SOURCES[i].name, ok: true, count: r.value.length } : { source: NEWS_SOURCES[i].name, ok: false, error: String((r.reason as Error)?.message ?? r.reason) }));
  const fresh = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  if (!fresh.length) throw new Error('No feed could be reached');
  // Keep the first-seen date of stories we already had, so undated entries don't look new every time.
  const seen = new Map(prev.map((p) => [p.link, p.date]));
  const items = mergeNews([fresh.map((i) => (seen.has(i.link) && i.date > seen.get(i.link)! && Date.now() - Date.parse(i.date) < 60_000 ? { ...i, date: seen.get(i.link)! } : i)), prev]);
  return { updatedAt: new Date().toISOString(), sources, items };
}

async function loadSnapshot(): Promise<Feed> {
  // Outside GitHub Pages the bundled copy is as old as the build, so try the live snapshot first.
  if (location.hostname !== 'abdhkamal92.github.io') {
    try {
      const r = await fetch(`${LIVE}?t=${Date.now()}`, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
      if (r.ok) return onlyOurSources((await r.json()) as Feed);
    } catch {
      /* offline or blocked: fall back to the bundled copy */
    }
  }
  const r = await fetch(`./news.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`News feed: HTTP ${r.status}`);
  return onlyOurSources((await r.json()) as Feed);
}

async function load(): Promise<Feed> {
  const prev = readKey<Feed | null>(CACHE_KEY, null);
  let feed: Feed;
  if (Capacitor.isNativePlatform()) {
    try {
      feed = await loadDirect(prev?.items ?? []);
    } catch {
      feed = await loadSnapshot();
    }
  } else feed = await loadSnapshot();
  writeKey(CACHE_KEY, feed);
  return feed;
}

interface State {
  feed: Feed | null;
  error: string;
  loading: boolean;
  fetchedAt: number;
}
// Start from the last saved update so news shows instantly, and offline.
let state: State = { feed: typeof localStorage === 'undefined' ? null : readKey<Feed | null>(CACHE_KEY, null), error: '', loading: false, fetchedAt: 0 };
let pending: Promise<void> | null = null;
const subs = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};

/** Fetch the feed (shared across components). `force` bypasses the per-session cache. */
export function reloadNews(force = true): Promise<void> {
  if (pending) return pending;
  if (!force && state.feed && Date.now() - state.fetchedAt < STALE_MS) return Promise.resolve();
  set({ loading: true });
  pending = load().then(
    (feed) => set({ feed, error: '', loading: false, fetchedAt: Date.now() }),
    (e: unknown) => set({ error: state.feed ? `Couldn't refresh, showing the last update. (${String((e as Error).message ?? e)})` : String((e as Error).message ?? e), loading: false }),
  ).finally(() => {
    pending = null;
  });
  return pending;
}

let resumeHooked = false;
function hookResume() {
  if (resumeHooked || typeof document === 'undefined') return;
  resumeHooked = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && readKey<{ newsEnabled?: boolean }>('settings', {}).newsEnabled !== false) void reloadNews(false);
  });
}

/** Shared feed for Home and News, with a manual refresh and a refresh on resume when stale. */
export function useNewsFeed(enabled = true): { feed: Feed | null; error: string; loading: boolean; refresh: () => Promise<void> } {
  const s = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => {
        subs.delete(cb);
      };
    },
    () => state,
    () => state,
  );
  useEffect(() => {
    if (!enabled) return;
    hookResume();
    void reloadNews(false);
  }, [enabled]);
  return { feed: s.feed, error: s.error, loading: s.loading, refresh: () => reloadNews(true) };
}

/** Pull-to-refresh for touch screens: pull down from the top of the page. Returns the pull distance (0..1). */
export function usePullToRefresh(onRefresh: () => Promise<void>, threshold = 80): number {
  const [pull, setPull] = useState(0);
  useEffect(() => {
    let startY = -1;
    let dist = 0;
    const down = (e: TouchEvent) => {
      startY = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : -1;
      dist = 0;
    };
    const move = (e: TouchEvent) => {
      if (startY < 0) return;
      dist = Math.max(0, e.touches[0].clientY - startY);
      if (window.scrollY > 0) dist = 0;
      setPull(Math.min(1, dist / threshold));
    };
    const up = () => {
      if (startY >= 0 && dist >= threshold) void onRefresh().finally(() => setPull(0));
      else setPull(0);
      startY = -1;
      dist = 0;
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    window.addEventListener('touchcancel', up);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
    };
  }, [onRefresh, threshold]);
  return pull;
}
