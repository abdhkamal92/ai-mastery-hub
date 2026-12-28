import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { openFile } from '../lib/saveFile';
import { lib, type LibDoc } from '../lib/idb';
import { addPdf, addText, indexDoc, MIN_CHARS } from '../lib/library';
import { useSettings } from '../lib/settings';
import { UndoToast, useUndo } from '../components/Undo';

const CATEGORIES = ['Paper', 'Article', 'Magazine', 'Thesis', 'Standard', 'Book chapter', 'Course material', 'Other'];

interface Job { label: string; done: number; total: number; ctrl: AbortController }

export default function Library() {
  const [s] = useSettings();
  const [docs, setDocs] = useState<LibDoc[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  // Home's "Add paper" and "Add book" open the Library with the category already chosen.
  const [cat, setCat] = useState(() => CATEGORIES.find((c) => c === params.get('add')) ?? 'Paper');
  const addRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (params.get('add')) addRef.current?.scrollIntoView({ block: 'start' });
  }, [params]);
  const [tags, setTags] = useState('');
  // Separate states: a running job, the last error (with what to retry), and a short info line.
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<{ msg: string; retry?: () => void } | null>(null);
  const [info, setInfo] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const { pending, schedule, undo } = useUndo();
  const refresh = useCallback(async () => setDocs((await lib.allDocs()).sort((a, b) => b.addedAt.localeCompare(a.addedAt))), []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const meta = { category: cat, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) };
  const update = async (d: LibDoc) => {
    await lib.putDoc(d);
    void refresh();
  };
  const list = docs.filter((d) => !hidden.has(d.id) && (d.title + d.tags.join(' ') + d.category + d.notes).toLowerCase().includes(q.toLowerCase()));
  const isCancel = (e: unknown) => (e as Error).name === 'AbortError';

  const upload = async (files: File[]) => {
    setError(null);
    let added = 0;
    const empty: string[] = [];
    for (const [i, f] of files.entries()) {
      const ctrl = new AbortController();
      setJob({ label: `Reading ${f.name} (${i + 1}/${files.length})`, done: 0, total: 1, ctrl });
      try {
        const d = await addPdf(f, meta, (done, total) => setJob((j) => (j ? { ...j, done, total } : j)), ctrl.signal);
        added++;
        if ((d.chars ?? 0) < MIN_CHARS) empty.push(d.title);
      } catch (err) {
        if (isCancel(err)) { setInfo('Upload cancelled.'); break; }
        setError({ msg: `Could not read ${f.name}: ${(err as Error).message}`, retry: () => void upload([f]) });
      }
    }
    setJob(null);
    if (added) setInfo(`${added} document${added > 1 ? 's' : ''} added.${empty.length ? ` No text found in ${empty.join(', ')} (scanned?).` : ''}`);
    void refresh();
  };

  const index = async (d: LibDoc) => {
    setError(null);
    const ctrl = new AbortController();
    setJob({ label: `Indexing ${d.title}`, done: 0, total: 1, ctrl });
    try {
      await indexDoc(d, s.geminiKey, s.embedModel, (done, total) => setJob((j) => (j ? { ...j, done, total } : j)), ctrl.signal);
      setInfo(`${d.title} is indexed for Document chat.`);
    } catch (err) {
      if (isCancel(err)) setInfo('Indexing cancelled. Finished parts are kept; press Index again to continue.');
      else setError({ msg: `Indexing ${d.title} failed: ${(err as Error).message}`, retry: () => void index(d) });
    } finally {
      setJob(null);
      void refresh();
    }
  };

  const remove = (d: LibDoc) => {
    setHidden((h) => new Set(h).add(d.id));
    schedule({
      label: `Deleted “${d.title}”`,
      commit: async () => {
        await lib.deleteDoc(d.id);
        void refresh();
      },
      undo: () => setHidden((h) => { const n = new Set(h); n.delete(d.id); return n; }),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Library</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Papers, articles, theses and standards, stored privately on this device. Every document is searchable in Document chat by keywords; index it to add meaning-based search.</p>
      </div>
      <section ref={addRef} className="card scroll-mt-20 space-y-3">
        <h2 className="font-semibold">Add</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="cat">Category</label><select id="cat" className="input" value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="tags">Tags (comma separated)</label><input id="tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="PUF, RAG, SerDes" /></div>
        </div>
        <label className={`btn-primary cursor-pointer ${job ? 'pointer-events-none opacity-60' : ''}`}>
          Upload PDFs
          <input ref={fileInput} type="file" accept="application/pdf" multiple className="sr-only" disabled={!!job} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void upload(files); }} />
        </label>
        <details>
          <summary className="cursor-pointer text-sm font-medium">Add a link or pasted text</summary>
          <div className="mt-2 grid gap-2">
            <input aria-label="Title" className="input" placeholder="Title" value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} />
            <input aria-label="URL" className="input" placeholder="https://… (optional)" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
            <textarea aria-label="Text" className="input h-24" placeholder="Paste the text or abstract so it can be searched (a link alone has nothing to search)" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
            <button className="btn-ghost" disabled={!linkTitle} onClick={async () => { await addText(linkTitle, linkText, meta, linkUrl || undefined); setLinkTitle(''); setLinkUrl(''); setLinkText(''); void refresh(); }}>Add</button>
          </div>
        </details>
        {job && (
          <div className="rounded-xl bg-brand-50 p-3 dark:bg-white/5" role="status">
            <div className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{job.label}: {job.done}/{job.total}</span><button className="btn-ghost !py-1 text-xs" onClick={() => job.ctrl.abort()}>Cancel</button></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-cyan-400 transition-[width]" style={{ width: `${Math.round((job.done / Math.max(1, job.total)) * 100)}%` }} /></div>
          </div>
        )}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-200" role="alert">
            <span>{error.msg}</span>
            <span className="flex gap-2">{error.retry && <button className="btn-ghost !py-1 text-xs" disabled={!!job} onClick={error.retry}>Retry</button>}<button className="text-xs underline" onClick={() => setError(null)}>Dismiss</button></span>
          </div>
        )}
        {info && !job && <p className="text-sm text-slate-600 dark:text-slate-400" role="status">{info}</p>}
        <p className="text-xs text-slate-500">Only add material you are allowed to store. Files stay private on your device and are never published by this app.</p>
      </section>

      <input aria-label="Search library" className="input" placeholder={`Search ${docs.length} documents…`} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="space-y-3">
        {list.map((d) => {
          const empty = (d.chars ?? MIN_CHARS) < MIN_CHARS;
          return (
            <article key={d.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{d.url ? <a className="underline" href={d.url} target="_blank" rel="noopener noreferrer">{d.title}</a> : d.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className="chip">{d.category}</span>{d.tags.map((t) => <span key={t} className="chip">#{t}</span>)}<span className="chip">{d.pages} page{d.pages > 1 ? 's' : ''}</span>
                    {empty ? <span className="chip !bg-amber-100 !text-amber-900 dark:!bg-amber-500/20 dark:!text-amber-100" title="Scanned PDF or link without text">No searchable text</span> : d.indexed ? <span className="chip !bg-emerald-100 !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">indexed</span> : <span className="chip">keyword search only</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label="Reading status" className="input !w-32 !py-1 text-xs" value={d.status} onChange={(e) => update({ ...d, status: e.target.value as LibDoc['status'] })}>
                    <option value="to-read">To read</option><option value="reading">Reading</option><option value="done">Done</option>
                  </select>
                  {d.kind === 'pdf' && <button className="btn-ghost !py-1 text-xs" onClick={async () => { const b = await lib.getFile(d.id); if (b) await openFile(d.title, b).catch((e: Error) => window.alert(`Could not open the file: ${e.message}`)); }}>Open</button>}
                  {!d.indexed && !empty && (
                    <button className="btn-ghost !py-1 text-xs" disabled={!s.geminiKey || !!job} title={s.geminiKey ? '' : 'Add a Gemini key in Settings'} onClick={() => void index(d)}>Index for chat</button>
                  )}
                  <button className="btn-ghost !py-1 text-xs !text-rose-600" onClick={() => remove(d)}>Delete</button>
                </div>
              </div>
              <textarea aria-label={`Notes on ${d.title}`} className="input mt-3 h-16 text-xs" placeholder="Notes" defaultValue={d.notes} onBlur={(e) => update({ ...d, notes: e.target.value })} />
            </article>
          );
        })}
        {!list.length && <div className="card text-sm text-slate-500">No documents yet.</div>}
      </div>
      <UndoToast pending={pending} undo={undo} />
    </div>
  );
}
