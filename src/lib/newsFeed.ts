import { useEffect, useState, useSyncExternalStore } from 'react';
import type { NewsItem } from './trending';

export interface Feed {
  updatedAt: string | null;
  sources: { source: string; ok: boolean; count?: number; error?: string }[];
  items: NewsItem[];
}

/** The live feed on GitHub Pages is refreshed daily; GitHub Pages serves it with CORS open. */
const LIVE = 'https://abdhkamal92.github.io/ai-mastery-hub/news.json';
/** Re-check the feed when the app comes back to the foreground after this long. */
const STALE_MS = 30 * 60 * 1000;

async function load(): Promise<Feed> {
  // Inside the Android app (or a local build) the bundled copy is as old as the APK, so try the live feed first.
  if (location.hostname !== 'abdhkamal92.github.io') {
    try {
      const r = await fetch(`${LIVE}?t=${Date.now()}`, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
      if (r.ok) return (await r.json()) as Feed;
    } catch {
      /* offline or blocked: fall back to the bundled copy */
    }
  }
  const r = await fetch(`./news.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`News feed: HTTP ${r.status}`);
  return (await r.json()) as Feed;
}

interface State {
  feed: Feed | null;
  error: string;
  loading: boolean;
  fetchedAt: number;
}
let state: State = { feed: null, error: '', loading: false, fetchedAt: 0 };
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
    (e: unknown) => set({ error: String((e as Error).message ?? e), loading: false }),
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
    if (document.visibilityState === 'visible') void reloadNews(false);
  });
}

/** Shared feed for Home and News, with a manual refresh and a refresh on resume when stale. */
export function useNewsFeed(): { feed: Feed | null; error: string; loading: boolean; refresh: () => Promise<void> } {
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
    hookResume();
    void reloadNews(false);
  }, []);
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
