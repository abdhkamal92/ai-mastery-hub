import { useSyncExternalStore } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { CLOUD_KEY, CLOUD_URL, cloudEnabled, setTokenCookie } from './cloudConfig';
import { eraseAll, onWrite } from './store';
import { runSync, type Remote, type RemoteRow } from './sync';
import { clearBase, loadBase, saveBase } from './syncBase';

/** Browser side of the hosted version: keeps the sign-in fresh and syncs local data with Supabase. */
export interface CloudState { email: string; status: 'syncing' | 'synced' | 'offline' | 'error'; error: string; at: number }

let state: CloudState = { email: '', status: 'syncing', error: '', at: 0 };
const subs = new Set<() => void>();
const set = (p: Partial<CloudState>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};
export function useCloud(): CloudState {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => state);
}

let client: SupabaseClient | null = null;
let userId = '';
let stopped = false;

const toLogin = () => location.replace(`/login/${location.hash}`);

function remoteFor(c: SupabaseClient): Remote {
  return {
    async pull(after) {
      const rows: RemoteRow[] = [];
      for (;;) {
        const { data, error } = await c.from('sync_items').select('key,value,deleted,rev').gt('rev', rows.at(-1)?.rev ?? after).order('rev').limit(200);
        if (error) throw new Error(error.message);
        rows.push(...(data as RemoteRow[]));
        if (data.length < 200) return rows;
      }
    },
    async push(items) {
      const { data, error } = await c.rpc('sync_push', { items });
      if (error) throw new Error(error.message);
      return data as { key: string; rev: number; ok: boolean }[];
    },
  };
}

let running: Promise<void> | null = null;
let again = false;

/** Sync now. Calls made while one is running fold into a single follow-up. */
export function syncNow(): Promise<void> {
  if (!client || !userId || stopped) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  const c = client;
  const uid = userId;
  const cycle = async () => {
    if (stopped) return;
    await runSync(remoteFor(c), await loadBase(uid), (b) => saveBase(uid, b));
  };
  running = (async () => {
    set({ status: 'syncing' });
    try {
      do {
        again = false;
        // One tab at a time: tabs share localStorage and the saved base.
        await (navigator.locks ? navigator.locks.request('aimh-sync', cycle) : cycle());
      } while (again);
      set({ status: 'synced', error: '', at: Date.now() });
    } catch (e) {
      set(navigator.onLine ? { status: 'error', error: (e as Error).message } : { status: 'offline', error: '' });
    } finally {
      running = null;
    }
  })();
  return running;
}

function adopt(s: Session | null) {
  if (!s) return;
  userId = s.user.id;
  setTokenCookie(s.access_token, s.expires_at);
  set({ email: s.user.email ?? '' });
}

/** Called before the first render. Waits for the first sync (briefly) so a new device opens with your progress already there. */
export async function startCloud(): Promise<void> {
  if (!cloudEnabled) return;
  const { createClient } = await import('@supabase/supabase-js');
  client = createClient(CLOUD_URL, CLOUD_KEY);
  const { data } = await client.auth.getSession();
  if (!data.session) {
    // Offline with an expired session still opens the app; online, sign in again.
    if (navigator.onLine) {
      toLogin();
      await new Promise(() => undefined);
    }
    set({ status: 'offline' });
  }
  adopt(data.session);
  client.auth.onAuthStateChange((event, s) => {
    if (event === 'SIGNED_OUT' && !stopped) {
      setTokenCookie(null);
      toLogin();
    } else adopt(s);
  });

  let soon = 0;
  onWrite(() => {
    window.clearTimeout(soon);
    soon = window.setTimeout(() => void syncNow(), 2000);
  });
  // Lab controls are saved without onWrite, so also look for changes on a slow timer.
  window.setInterval(() => { if (document.visibilityState === 'visible') void syncNow(); }, 60_000);
  document.addEventListener('visibilitychange', () => void syncNow());
  window.addEventListener('online', () => void syncNow());
  await Promise.race([syncNow(), new Promise((r) => setTimeout(r, 5000))]);
}

/** Sign out here and remove this device's copy. Unsynced changes are sent first; if that fails, nothing is removed. */
export async function signOutAndWipe(): Promise<void> {
  if (!client) return;
  await syncNow();
  if (state.status !== 'synced') throw new Error('Your latest changes are not saved to the cloud yet. Connect to the internet and try again.');
  stopped = true;
  await client.auth.signOut({ scope: 'local' });
  setTokenCookie(null);
  await clearBase();
  await eraseAll();
  toLogin();
}

/** Delete the synced data everywhere: the cloud copy now, and each device the next time it syncs. */
export async function eraseEverywhere(): Promise<void> {
  if (!client) return;
  await eraseAll();
  await syncNow();
  if (state.status !== 'synced') throw new Error(`Erased here, but not in the cloud yet: ${state.error || 'no connection'}. It will finish when you are online.`);
  location.reload();
}
