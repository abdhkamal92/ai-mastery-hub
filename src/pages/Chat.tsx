import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { lib, type LibDoc, type StoredChunk } from '../lib/idb';
import { cosine, groundedPrompt, keywordScore } from '../lib/rag';
import { embedBatch, generate } from '../lib/gemini';
import { useSettings } from '../lib/settings';
import OpenIn from '../components/OpenIn';
import { Inline } from '../lib/inline';

interface Hit { chunk: StoredChunk; doc: LibDoc; score: number }
interface Turn { q: string; a: string; hits: Hit[]; prompt: string; mode: 'gemini' | 'handoff' }

export default function Chat() {
  const [s] = useSettings();
  const [docs, setDocs] = useState<LibDoc[]>([]);
  const [chunks, setChunks] = useState<StoredChunk[]>([]);
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [k, setK] = useState(6);
  useEffect(() => { (async () => { setDocs(await lib.allDocs()); setChunks(await lib.allChunks()); })(); }, []);
  const byId = new Map(docs.map((d) => [d.id, d]));
  const vecCount = chunks.filter((c) => c.vec).length;

  const ask = async () => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      let scored: Hit[];
      const kw = chunks.map((c) => ({ c, kw: keywordScore(q, c.text) }));
      if (s.geminiKey && vecCount) {
        const [qv] = await embedBatch(s.geminiKey, s.embedModel, [q]);
        // Hybrid: cosine similarity plus a small keyword bonus for exact terms.
        scored = kw.filter((x) => x.c.vec).map((x) => ({ chunk: x.c, doc: byId.get(x.c.docId)!, score: cosine(qv, x.c.vec!) + 0.15 * Math.min(1, x.kw) }));
      } else {
        scored = kw.map((x) => ({ chunk: x.c, doc: byId.get(x.c.docId)!, score: x.kw }));
      }
      const hits = scored.filter((h) => h.doc && h.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
      const prompt = groundedPrompt(q, hits.map((h) => ({ title: h.doc.title, page: h.chunk.page, text: h.chunk.text })));
      if (s.geminiKey && hits.length) {
        const a = await generate(s.geminiKey, s.chatModel, [{ role: 'user', text: prompt }], { temperature: 0.2, system: 'You answer strictly from provided sources and cite them as [n].' });
        setTurns([{ q, a, hits, prompt, mode: 'gemini' }, ...turns]);
      } else {
        setTurns([{ q, a: hits.length ? 'No Gemini key set, so here are the best-matching passages. Use the buttons to ask Claude or ChatGPT with these sources.' : 'No matching passages. Add documents to the Library first.', hits, prompt, mode: 'handoff' }, ...turns]);
      }
      setQ('');
    } catch (e) {
      setTurns([{ q, a: `⚠ ${(e as Error).message}`, hits: [], prompt: '', mode: 'gemini' }, ...turns]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Document chat</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Retrieval over your <Link className="underline" to="/library">Library</Link>: {docs.length} documents, {chunks.length} passages, {vecCount} with embeddings. {s.geminiKey ? `Answers by ${s.chatModel} with citations.` : 'No Gemini key: keyword search plus hand-off to your subscriptions.'}</p>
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
