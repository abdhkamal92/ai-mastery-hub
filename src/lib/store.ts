import { useCallback, useSyncExternalStore } from 'react';
import { merge3 } from './merge';

/** Tiny typed localStorage store with cross-component subscriptions. */
const listeners = new Map<string, Set<() => void>>();
const PREFIX = 'aimh:';

export function readKey<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeKey<T>(key: string, value: T): void {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
  changed(key);
}

export function removeKey(key: string): void {
  localStorage.removeItem(PREFIX + key);
  changed(key);
}

/** Every hub key on this device, without the prefix. */
export function listKeys(): string[] {
  const out: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
  }
  return out;
}

const writeHooks = new Set<(key: string) => void>();
/** Be told about every write (used by cloud sync). */
export function onWrite(fn: (key: string) => void): void {
  writeHooks.add(fn);
}

function changed(key: string) {
  listeners.get(key)?.forEach((l) => l());
  writeHooks.forEach((f) => f(key));
}

const cache = new Map<string, { raw: string | null; value: unknown }>();

export function useStored<T>(key: string, fallback: T): [T, (v: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key)!.add(cb);
      return () => listeners.get(key)!.delete(cb);
    },
    [key],
  );
  const getSnapshot = useCallback(() => {
    const raw = localStorage.getItem(PREFIX + key);
    const hit = cache.get(key);
    if (hit && hit.raw === raw) return hit.value as T;
    const value = raw == null ? fallback : (JSON.parse(raw) as T);
    cache.set(key, { raw, value });
    return value;
    // fallback is intentionally excluded: callers pass literals
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      const prev = readKey<T>(key, fallback);
      const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v;
      writeKey(key, next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, set];
}

/** Caches that are re-fetched, not user data. */
const NOT_BACKED_UP = new Set(['news-cache']);

/** Erase every hub key and the document library on this device. */
export async function eraseAll(): Promise<void> {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith(PREFIX)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
  cache.clear();
  await new Promise<void>((res) => {
    try {
      const r = indexedDB.deleteDatabase('aimh-library');
      r.onsuccess = r.onerror = r.onblocked = () => res();
    } catch {
      res();
    }
  });
}

/** Export every hub key as one JSON object (backup / move to another device). */
export function exportAll(): string {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith(PREFIX) && !NOT_BACKED_UP.has(k.slice(PREFIX.length))) out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)!);
  }
  // Secrets never leave the device: drop the API key (and anything that looks like one) from settings.
  if (out.settings && typeof out.settings === 'object') out.settings = stripSecrets(out.settings as Record<string, unknown>);
  return JSON.stringify({ app: 'ai-mastery-hub', version: 1, exportedAt: new Date().toISOString(), data: out }, null, 2);
}

/**
 * Restore a backup. `combine` merges it with what is already here instead of replacing it: with cloud sync on,
 * replacing would delete newer progress on every device.
 */
export function importAll(json: string, combine = false): number {
  const parsed = JSON.parse(json) as { app?: string; data?: Record<string, unknown> };
  if (parsed.app !== 'ai-mastery-hub' || !parsed.data) throw new Error('Not an AI Mastery Hub backup file');
  let n = 0;
  for (const [k, v] of Object.entries(parsed.data)) {
    if (k === 'settings') {
      // Keep this device's key; take the other preferences from the file.
      const cur = readKey<Record<string, unknown>>('settings', {});
      writeKey('settings', { ...cur, ...stripSecrets((v ?? {}) as Record<string, unknown>), geminiKey: cur.geminiKey ?? '' });
      n++;
      continue;
    }
    writeKey(k, combine ? merge3(undefined, readKey<unknown>(k, undefined), v, [k]) : v);
    n++;
  }
  return n;
}

export function stripSecrets(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !/key|token|secret|password/i.test(k)));
}
