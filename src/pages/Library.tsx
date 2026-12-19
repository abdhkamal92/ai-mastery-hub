import { useCallback, useEffect, useState } from 'react';
import { lib, type LibDoc } from '../lib/idb';
import { addPdf, addText, indexDoc } from '../lib/library';
import { useSettings } from '../lib/settings';

const CATEGORIES = ['Paper', 'Article', 'Magazine', 'Thesis', 'Standard', 'Book chapter', 'Course material', 'Other'];

export default function Library() {
  const [s] = useSettings();
  const [docs, setDocs] = useState<LibDoc[]>([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Paper');
  const [tags, setTags] = useState('');
  const [busy, setBusy] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const refresh = useCallback(async () => setDocs((await lib.allDocs()).sort((a, b) => b.addedAt.localeCompare(a.addedAt))), []);
  useEffect(() => { refresh(); }, [refresh]);
  const meta = { category: cat, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) };
  const update = async (d: LibDoc) => { await lib.putDoc(d); refresh(); };
  const list = docs.filter((d) => (d.title + d.tags.join(' ') + d.category + d.notes).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Library</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Papers, articles, theses and standards, stored privately on this device. Index a document to ask questions about it in Document chat.</p>
      </div>
      <section className="card space-y-3">
        <h2 className="font-semibold">Add</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="cat">Category</label><select id="cat" className="input" value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="tags">Tags (comma separated)</label><input id="tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="PUF, RAG, SerDes" /></div>
        </div>
        <label className="btn-primary cursor-pointer">
          Upload PDFs
          <input type="file" accept="application/pdf" multiple className="sr-only" onChange={async (e) => {
            const files = [...(e.target.files ?? [])];
            for (const [i, f] of files.entries()) {
              setBusy(`Reading ${f.name} (${i + 1}/${files.length})…`);
              try { await addPdf(f, meta); } catch (err) { setBusy(`Could not read ${f.name}: ${(err as Error).message}`); }
            }
            setBusy(''); refresh(); e.target.value = '';
          }} />
        </label>
        <details>
          <summary className="cursor-pointer text-sm font-medium">Add a link or pasted text</summary>
          <div className="mt-2 grid gap-2">
            <input aria-label="Title" className="input" placeholder="Title" value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} />
            <input aria-label="URL" className="input" placeholder="https://… (optional)" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
            <textarea aria-label="Text" className="input h-24" placeholder="Paste the text or abstract so it can be searched and indexed (optional)" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
            <button className="btn-ghost" disabled={!linkTitle} onClick={async () => { await addText(linkTitle, linkText, meta, linkUrl || undefined); setLinkTitle(''); setLinkUrl(''); setLinkText(''); refresh(); }}>Add</button>
          </div>
        </details>
        {busy && <p className="text-sm text-slate-600" role="status">{busy}</p>}
        <p className="text-xs text-slate-500">Only add material you are allowed to store. Copyrighted files stay private on your device and are never published by this app.</p>
      </section>

      <input aria-label="Search library" className="input" placeholder={`Search ${docs.length} documents…`} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="space-y-3">
        {list.map((d) => (
          <article key={d.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{d.url ? <a className="underline" href={d.url} target="_blank" rel="noopener noreferrer">{d.title}</a> : d.title}</h3>
                <div className="mt-1 flex flex-wrap gap-1"><span className="chip">{d.category}</span>{d.tags.map((t) => <span key={t} className="chip">#{t}</span>)}<span className="chip">{d.pages} page{d.pages > 1 ? 's' : ''}</span>{d.indexed && <span className="chip !bg-emerald-100 !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">indexed</span>}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select aria-label="Reading status" className="input !w-32 !py-1 text-xs" value={d.status} onChange={(e) => update({ ...d, status: e.target.value as LibDoc['status'] })}>
                  <option value="to-read">To read</option><option value="reading">Reading</option><option value="done">Done</option>
                </select>
                {d.kind === 'pdf' && <button className="btn-ghost !py-1 text-xs" onClick={async () => { const b = await lib.getFile(d.id); if (b) window.open(URL.createObjectURL(b), '_blank'); }}>Open</button>}
                {!d.indexed && (
                  <button className="btn-ghost !py-1 text-xs" disabled={!s.geminiKey || !!busy} title={s.geminiKey ? '' : 'Add a Gemini key in Settings'} onClick={async () => {
                    try { await indexDoc(d, s.geminiKey, s.embedModel, (n, t) => setBusy(`Indexing ${d.title}: ${n}/${t} chunks`)); } catch (err) { setBusy(`Indexing failed: ${(err as Error).message}`); return; }
                    setBusy(''); refresh();
                  }}>Index for chat</button>
                )}
                <button className="btn-ghost !py-1 text-xs !text-rose-600" onClick={async () => { await lib.deleteDoc(d.id); refresh(); }}>Delete</button>
              </div>
            </div>
            <textarea aria-label={`Notes on ${d.title}`} className="input mt-3 h-16 text-xs" placeholder="Notes" defaultValue={d.notes} onBlur={(e) => update({ ...d, notes: e.target.value })} />
          </article>
        ))}
        {!list.length && <div className="card text-sm text-slate-500">No documents yet.</div>}
      </div>
    </div>
  );
}
