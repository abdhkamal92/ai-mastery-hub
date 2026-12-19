import { useEffect, useState } from 'react';
import type { NewsItem } from './trending';

export interface Feed {
  updatedAt: string | null;
  sources: { source: string; ok: boolean; count?: number; error?: string }[];
  items: NewsItem[];
}

/** The live feed on GitHub Pages is refreshed daily; GitHub Pages serves it with CORS open. */
const LIVE = 'https://abdhkamal92.github.io/ai-mastery-hub/news.json';
let pending: Promise<Feed> | null = null;

async function load(): Promise<Feed> {
  // Inside the Android app (or a local build) the bundled copy is as old as the APK, so try the live feed first.
  if (location.hostname !== 'abdhkamal92.github.io') {
    try {
      const r = await fetch(`${LIVE}?t=${Date.now()}`, { signal: AbortSignal.timeout(6000) });
      if (r.ok) return (await r.json()) as Feed;
    } catch {
      /* offline or blocked: fall back to the bundled copy */
    }
  }
  const r = await fetch(`./news.json?t=${Date.now()}`);
  if (!r.ok) throw new Error(`News feed: HTTP ${r.status}`);
  return (await r.json()) as Feed;
}

/** One fetch per app session, shared by Home and News. */
export function useNewsFeed(): { feed: Feed | null; error: string } {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    pending ??= load();
    pending.then(
      (f) => {
        if (alive) setFeed(f);
      },
      (e: unknown) => {
        pending = null;
        if (alive) setError(String((e as Error).message ?? e));
      },
    );
    return () => {
      alive = false;
    };
  }, []);
  return { feed, error };
}
