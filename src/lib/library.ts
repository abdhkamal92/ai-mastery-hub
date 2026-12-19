import { chunkText } from './rag';
import { embedBatch } from './gemini';
import { lib, type LibDoc, type StoredChunk } from './idb';
import { pdfPages } from './pdf';

/** A document counts as searchable only if it has real text (scanned PDFs and empty links do not). */
export function searchableChars(pages: string[]): number {
  return pages.reduce((a, p) => a + p.replace(/\s+/g, '').length, 0);
}
export const MIN_CHARS = 40;

export async function addPdf(file: File, meta: Pick<LibDoc, 'category' | 'tags'>, onPage?: (done: number, total: number) => void, signal?: AbortSignal): Promise<LibDoc> {
  const id = crypto.randomUUID();
  const pages = await pdfPages(file, onPage, signal);
  const chars = searchableChars(pages);
  const doc: LibDoc = { id, title: file.name.replace(/\.pdf$/i, ''), kind: 'pdf', category: meta.category, tags: meta.tags, status: 'to-read', notes: '', addedAt: new Date().toISOString(), pages: pages.length, indexed: false, chars };
  await lib.putDoc(doc);
  await lib.putFile(id, file);
  await lib.putChunks(pagesToChunks(id, pages));
  return doc;
}

export async function addText(title: string, text: string, meta: Pick<LibDoc, 'category' | 'tags'>, url?: string): Promise<LibDoc> {
  const id = crypto.randomUUID();
  const doc: LibDoc = { id, title, kind: url ? 'link' : 'text', url, category: meta.category, tags: meta.tags, status: 'to-read', notes: '', addedAt: new Date().toISOString(), pages: 1, indexed: false, chars: searchableChars([text]) };
  await lib.putDoc(doc);
  if (text.trim()) await lib.putChunks(pagesToChunks(id, [text]));
  return doc;
}

export function pagesToChunks(docId: string, pages: string[]): StoredChunk[] {
  const out: StoredChunk[] = [];
  pages.forEach((p, i) => chunkText(p, 900, 150).forEach((t, j) => out.push({ id: `${docId}:${i + 1}:${j}`, docId, page: i + 1, text: t })));
  return out;
}

/** Compute embeddings for a document's chunks with the user's Gemini key. */
export async function indexDoc(doc: LibDoc, key: string, model: string, onProgress?: (done: number, total: number) => void, signal?: AbortSignal): Promise<void> {
  const chunks = await lib.chunksFor(doc.id);
  if (!chunks.length || (doc.chars ?? MIN_CHARS) < MIN_CHARS) throw new Error('This document has no searchable text (a scanned PDF or an empty link). Paste its text, or run OCR first.');
  const todo = chunks.filter((c) => !c.vec);
  for (let i = 0; i < todo.length; i += 50) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const slice = todo.slice(i, i + 50);
    const vecs = await embedBatch(key, model, slice.map((c) => c.text));
    slice.forEach((c, k) => (c.vec = vecs[k]));
    await lib.putChunks(slice);
    onProgress?.(Math.min(todo.length, i + 50), todo.length);
  }
  await lib.putDoc({ ...doc, indexed: true });
}
