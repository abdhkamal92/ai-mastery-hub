/** Extract text per page from a PDF in the browser (pdf.js). Scanned PDFs without a text layer return little text. */
export async function pdfPages(file: Blob, onPage?: (done: number, total: number) => void, signal?: AbortSignal): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const pages: string[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      pages.push(tc.items.map((it) => ('str' in it ? it.str : '')).join(' '));
      onPage?.(i, doc.numPages);
    }
  } finally {
    void task.destroy();
  }
  return pages;
}
