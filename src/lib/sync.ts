import { merge3, same } from './merge';
import { listKeys, readKey, removeKey, stripSecrets, writeKey } from './store';

/** Sync engine: compares local storage with the last agreed state, merges what changed on both sides, and pushes the rest. */
export interface RemoteRow { key: string; value: unknown; deleted: boolean; rev: number }
export interface PushItem { key: string; value: unknown; deleted: boolean; base_rev: number }
export interface Remote {
  /** Rows changed after `rev`, oldest first. */
  pull(rev: number): Promise<RemoteRow[]>;
  /** ok is false when someone else changed the row since base_rev. */
  push(items: PushItem[]): Promise<{ key: string; rev: number; ok: boolean }[]>;
}
export interface Base { rev: number; items: Record<string, { rev: number; value?: unknown }> }

/** Caches, and which tab is open: these belong to the device. */
const LOCAL_ONLY = new Set(['news-cache', 'focus-mode', 'news-tab', 'pl-tab', 'review-tab']);
/** Settings that depend on the screen in front of you. */
const DEVICE_SETTINGS = ['theme', 'fontScale', 'lineHeight'];

export const synced = (key: string) => !LOCAL_ONLY.has(key);

/** The part of a local value that may leave the device. The Gemini key never does. */
function outgoing(key: string): unknown {
  const v = readKey<unknown>(key, undefined);
  if (key !== 'settings' || typeof v !== 'object' || v === null) return v;
  return Object.fromEntries(Object.entries(stripSecrets(v as Record<string, unknown>)).filter(([k]) => !DEVICE_SETTINGS.includes(k)));
}

function applyLocal(key: string, value: unknown) {
  if (key === 'settings') {
    const cur = readKey<Record<string, unknown>>('settings', {});
    const keep = Object.fromEntries(Object.entries(cur).filter(([k]) => DEVICE_SETTINGS.includes(k) || !(k in stripSecrets(cur))));
    if (value === undefined) {
      if (Object.keys(keep).length) writeKey(key, keep);
      else removeKey(key);
    } else writeKey(key, { ...stripSecrets(value as Record<string, unknown>), ...keep });
  } else if (value === undefined) removeKey(key);
  else writeKey(key, value);
}

export async function runSync(remote: Remote, base: Base, save: (b: Base) => Promise<void>): Promise<void> {
  for (let round = 0; round < 5; round++) {
    const rows = await remote.pull(base.rev);
    // No awaits from here to the end of the loop: the app cannot write in between.
    for (const row of rows) {
      const theirs = row.deleted ? undefined : row.value;
      if (synced(row.key)) {
        const mine = outgoing(row.key);
        const b = base.items[row.key];
        // First sync of a device: its settings are mostly untouched defaults, so the account's win.
        const merged = row.key === 'settings' && !b && theirs ? { ...(mine as object), ...theirs } : merge3(b?.value, mine, theirs, [row.key]);
        if (!same(merged, mine)) applyLocal(row.key, merged);
      }
      base.items[row.key] = { rev: row.rev, value: theirs };
      base.rev = Math.max(base.rev, row.rev);
    }
    if (rows.length) await save(base);

    const items: PushItem[] = [];
    for (const key of new Set([...listKeys(), ...Object.keys(base.items)])) {
      if (!synced(key)) continue;
      const mine = outgoing(key);
      const b = base.items[key];
      if (same(mine, b?.value)) continue;
      items.push({ key, value: mine ?? null, deleted: mine === undefined, base_rev: b?.rev ?? 0 });
    }
    if (!items.length) return;

    let clash = false;
    for (let i = 0; i < items.length; i += 100) {
      const part = items.slice(i, i + 100);
      const sent = new Map(part.map((p) => [p.key, p]));
      for (const r of await remote.push(part)) {
        const p = sent.get(r.key);
        if (!p) continue;
        if (r.ok) base.items[r.key] = { rev: r.rev, value: p.deleted ? undefined : p.value };
        else clash = true;
      }
      // base.rev stays put: another device's row may sit between our last pull and these revisions.
      await save(base);
    }
    if (!clash) return;
  }
  throw new Error('Another device keeps changing the same data. Will try again shortly.');
}
