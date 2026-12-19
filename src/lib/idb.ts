/** Tiny IndexedDB wrapper for the document library (files, chunks, vectors). */
const DB = 'aimh-library';
const VERSION = 1;

export interface LibDoc {
  id: string;
  title: string;
  kind: 'pdf' | 'text' | 'link';
  url?: string;
  category: string;
  tags: string[];
  status: 'to-read' | 'reading' | 'done';
  notes: string;
  addedAt: string;
  pages: number;
  indexed: boolean; // embeddings computed
  chars?: number; // non-space characters of extracted text; 0 means nothing to search
}

export interface StoredChunk {
  id: string;
  docId: string;
  page: number;
  text: string;
  vec?: number[];
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
      if (!db.objectStoreNames.contains('chunks')) {
        const s = db.createObjectStore('chunks', { keyPath: 'id' });
        s.createIndex('docId', 'docId');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const s = t.objectStore(store);
        const r = fn(s);
        t.oncomplete = () => resolve(r ? (r.result as T) : (undefined as T));
        t.onerror = () => reject(t.error);
      }),
  );
}

export const lib = {
  allDocs: () => tx<LibDoc[]>('docs', 'readonly', (s) => s.getAll()),
  putDoc: (d: LibDoc) => tx('docs', 'readwrite', (s) => s.put(d)),
  putFile: (id: string, blob: Blob) => tx('files', 'readwrite', (s) => s.put(blob, id)),
  getFile: (id: string) => tx<Blob | undefined>('files', 'readonly', (s) => s.get(id)),
  putChunks: async (chunks: StoredChunk[]) => {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('chunks', 'readwrite');
      chunks.forEach((c) => t.objectStore('chunks').put(c));
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  },
  allChunks: () => tx<StoredChunk[]>('chunks', 'readonly', (s) => s.getAll()),
  chunksFor: (docId: string) => tx<StoredChunk[]>('chunks', 'readonly', (s) => s.index('docId').getAll(docId)),
  deleteDoc: async (id: string) => {
    const chunks = await lib.chunksFor(id);
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(['docs', 'files', 'chunks'], 'readwrite');
      t.objectStore('docs').delete(id);
      t.objectStore('files').delete(id);
      chunks.forEach((c) => t.objectStore('chunks').delete(c.id));
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  },
};
