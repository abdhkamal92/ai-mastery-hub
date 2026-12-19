import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { lib, type LibDoc, type StoredChunk } from '../lib/idb';
import { groundedPrompt, hybridRank } from '../lib/rag';
import { embedBatch, generateStream } from '../lib/gemini';
import { useSettings } from '../lib/settings';
import OpenIn from '../components/OpenIn';
import { Inline } from '../lib/inline';

interface Hit { chunk: StoredChunk; doc: LibDoc; score: number }
interface Turn { q: string; a: string; hits: Hit[]; prompt: string; mode: 'gemini' | 'handoff' }

export default function Chat() {
  const [s] = useSettings();
  const [docs, setDocs] = useState<LibDoc[]>([]);
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [k, setK] = useState(6);
  // Chunks (and their embeddings) are loaded on the first question, not when the page opens.
  const chunksRef = useRef<StoredChunk[] | null>(null);
  useEffect(() => {
    void lib.allDocs().then(setDocs);
  }, []);
  const byId = new Map(docs.map((d) => [d.id, d]));
  const indexedDocs = docs.filter((d) => d.indexed).length;

  const ask = async () => {
    const question = q.trim();
    if (!question) return;
    setBusy(true);
    try {
      chunksRef.current ??= await lib.allChunks();
      const chunks = chunksRef.current;
      const hasVec = chunks.some((c) => c.vec);
      const qv = s.geminiKey && hasVec ? (await embedBatch(s.geminiKey, s.embedModel, [question]))[0] : null;
      // Hybrid: meaning-based ranking for indexed chunks fused with keyword ranking for every chunk.
      const hits: Hit[] = hybridRank(chunks, question, qv, k).map((h) => ({ chunk: h.item, doc: byId.get(h.item.docId)!, score: h.score })).filter((h) => h.doc);
      const prompt = groundedPrompt(question, hits.map((h) => ({ title: h.doc.title, page: h.chunk.page, text: h.chunk.text })));
      setQ('');
      if (s.geminiKey && hits.length) {
        const base: Turn = { q: question, a: '', hits, prompt, mode: 'gemini' };
        setTurns((t) => [base, ...t]);
        await generateStream(s.geminiKey, s.chatModel, [{ role: 'user', text: prompt }], (soFar) => setTurns((t) => [{ ...base, a: soFar }, ...t.slice(1)]), { temperature: 0.2, system: 'You answer strictly from provided sources and cite them as [n].' });
      } else {
        setTurns((t) => [{ q: question, a: hits.length ? 'No Gemini key set, so here are the best-matching passages. Use the buttons to ask Claude or ChatGPT with these sources.' : 'No matching passages. Add documents to the Library first.', hits, prompt, mode: 'handoff' }, ...t]);
      }
    } catch (e) {
      setTurns((t) => [{ q: question, a: `⚠ ${(e as Error).message}`, hits: [], prompt: '', mode: 'gemini' }, ...t]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Document chat</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Retrieval over your <Link className="underline" to="/library">Library</Link>: {docs.length} documents, {indexedDocs} indexed for meaning-based search, all searchable by keywords. {s.geminiKey ? `Answers by ${s.chatModel} with citations.` : 'No Gemini key: keyword search plus hand-off to your subscriptions.'}</p>
      </div>
      <div className="card">
        <label htmlFor="q" className="label">Question</label>
        <textarea id="q" className="input h-20" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ask(); }} placeholder="e.g. Which papers report PUF reliability under temperature variation, and what values?" />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={busy || !q.trim()} onClick={ask}>{busy ? 'Searching…' : 'Ask'}</button>
          <label className="flex items-center gap-1 text-xs">passages <input type="number" min={1} max={15} className="input !w-16 !py-1" value={k} onChange={(e) => setK(Number(e.target.value))} /></label>
          <span className="text-xs text-slate-500">Ctrl+Enter to send</span>
        </div>
      </div>
      {turns.map((t, i) => (
        <article key={i} className="card space-y-3">
          <div className="text-sm font-semibold">{t.q}</div>
          <div className="whitespace-pre-wrap text-sm leading-6"><Inline text={t.a} /></div>
          {t.hits.length > 0 && (
            <details open={t.mode === 'handoff'}>
              <summary className="cursor-pointer text-xs font-medium">Sources ({t.hits.length})</summary>
              <ol className="mt-2 space-y-2">
                {t.hits.map((h, j) => (
                  <li key={h.chunk.id} className="rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800/60">
                    <div className="font-semibold">[{j + 1}] {h.doc.title}, p.{h.chunk.page} <span className="font-normal text-slate-500">score {h.score.toFixed(3)}</span></div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">{h.chunk.text.slice(0, 400)}{h.chunk.text.length > 400 ? '…' : ''}</p>
                  </li>
                ))}
              </ol>
            </details>
          )}
          {t.prompt && <OpenIn prompt={t.prompt} targets={['claude', 'chatgpt', 'gemini']} />}
        </article>
      ))}
    </div>
  );
}
