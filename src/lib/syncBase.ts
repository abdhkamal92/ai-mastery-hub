import type { Base } from './sync';

/** What this device and the cloud last agreed on, per account. Kept in IndexedDB so it does not use up localStorage. */
const DB = 'aimh-sync';

function store<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => { open.result.createObjectStore('base'); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const t = db.transaction('base', mode);
      const r = fn(t.objectStore('base'));
      t.oncomplete = () => { db.close(); resolve(r.result); };
      t.onerror = t.onabort = () => { db.close(); reject(t.error); };
    };
  });
}

export const loadBase = async (uid: string): Promise<Base> => ((await store<Base | undefined>('readonly', (s) => s.get(uid) as IDBRequest<Base | undefined>)) ?? { rev: 0, items: {} });
export const saveBase = async (uid: string, b: Base): Promise<void> => { await store('readwrite', (s) => s.put(b, uid)); };
export const clearBase = async (): Promise<void> => { await store('readwrite', (s) => s.clear()); };
