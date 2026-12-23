import { Link } from 'react-router-dom';
import { moduleNo } from '../content/academy';
import { chapterById } from '../content';
import { useHighlights, useLabs } from '../lib/progress';
import DebouncedTextarea from '../components/DebouncedTextarea';
import { UndoToast, useUndo } from '../components/Undo';

function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Notes() {
  const [hls, setHls] = useHighlights();
  const [labs] = useLabs();
  const { pending, schedule, undo } = useUndo();
  const remove = (id: string) => {
    const idx = hls.findIndex((x) => x.id === id);
    const item = hls[idx];
    if (!item) return;
    setHls((all) => all.filter((x) => x.id !== id));
    schedule({
      label: 'Highlight removed',
      commit: () => {},
      undo: () => setHls((all) => (all.some((x) => x.id === id) ? all : [...all.slice(0, idx), item, ...all.slice(idx)])),
    });
  };
  const chapters = [...new Set([...hls.map((h) => h.chapter), ...Object.keys(labs).filter((k) => labs[k].notes)])];
  const toMd = () =>
    chapters.map((c) => {
      const ch = chapterById(c);
      const hs = hls.filter((h) => h.chapter === c).map((h) => `> ${h.text}${h.note ? `\n\n${h.note}` : ''}`).join('\n\n');
      return `## M${moduleNo(c)} ${ch?.title ?? ''}\n\n${hs}${labs[c]?.notes ? `\n\n### Lab notes\n\n${labs[c].notes}` : ''}`;
    }).join('\n\n');
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Notes and highlights</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Select text in any module to highlight it. Lab notes collect here too.</p>
        </div>
        <button className="btn-ghost" disabled={!chapters.length} onClick={() => download('ai-mastery-notes.md', `# AI Mastery Hub notes\n\n${toMd()}\n`)}>Export Markdown</button>
      </div>
      {!chapters.length && <div className="card mt-6 text-sm text-slate-500">No notes yet. Open a module and select a sentence.</div>}
      <div className="mt-6 space-y-6">
        {chapters.map((c) => (
          <section key={c} className="card">
            <h2 className="font-semibold"><Link className="hover:underline" to={`/learn/${c}`}>M{moduleNo(c)} {chapterById(c)?.title}</Link></h2>
            <ul className="mt-3 space-y-3">
              {hls.filter((h) => h.chapter === c).map((h) => (
                <li key={h.id} className="rounded-lg bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
                  <blockquote className="italic">“{h.text}”</blockquote>
                  <DebouncedTextarea aria-label="Note" className="input mt-2 h-14 text-xs" placeholder="Add a note" value={h.note} onSave={(v) => setHls((all) => all.map((x) => (x.id === h.id ? { ...x, note: v } : x)))} />
                  <button className="mt-1 text-xs text-rose-600" onClick={() => remove(h.id)}>Remove</button>
                </li>
              ))}
            </ul>
            {labs[c]?.notes && <div className="mt-3"><div className="label">Lab notes</div><p className="whitespace-pre-wrap text-sm">{labs[c].notes}</p></div>}
          </section>
        ))}
      </div>
      <UndoToast pending={pending} undo={undo} />
    </div>
  );
}
