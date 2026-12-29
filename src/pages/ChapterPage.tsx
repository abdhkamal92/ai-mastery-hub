import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CHAPTERS, chapterById, moduleLabs } from '../content';
import { moduleNo, stageOf } from '../content/academy';
import ChapterBlocks from '../components/ChapterBlocks';
import Quiz from '../components/Quiz';
import OpenIn from '../components/OpenIn';
import DebouncedTextarea from '../components/DebouncedTextarea';
import { ChapterToolbar, ReadingBar } from '../components/ChapterTools';
import { useHighlights, useLabs, useReading, useStatus } from '../lib/progress';
import type { ItemStatus } from '../lib/plan';
import { useLogActivity } from '../lib/useLogActivity';
import { askTutor } from '../lib/tutorBus';
import { useSettings } from '../lib/settings';
import { useArabicChapter } from '../lib/arabic';
import { Inline } from '../lib/inline';
import ModuleSlides from '../components/ModuleSlides';
import LessonLanguageSwitch from '../components/LessonLanguage';
import { slugify } from '../lib/search';
import { hasMotionVideo } from '../lib/videos';

const VideoLesson = lazy(() => import('../components/VideoLesson'));
const ModuleVideos = lazy(() => import('../components/ModuleVideos'));

/** Select & Ask AI actions on selected chapter text. */
const ASK: { label: string; prompt: (t: string, ch: string) => string }[] = [
  { label: 'Explain', prompt: (t, ch) => `From the module "${ch}", explain this passage clearly, with the reasoning behind it:\n\n"${t}"` },
  { label: 'Simplify', prompt: (t, ch) => `From the module "${ch}", rewrite this passage in plain words a student could follow, in at most 4 sentences:\n\n"${t}"` },
  { label: 'Example', prompt: (t, ch) => `From the module "${ch}", give one concrete worked example of this idea:\n\n"${t}"` },
  { label: 'Quiz me', prompt: (t, ch) => `From the module "${ch}", ask me one multiple-choice question (4 options) that tests whether I understood this passage. Wait for my answer before revealing the correct one:\n\n"${t}"` },
];

export default function ChapterPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const target = params.get('s');
  // Deep link from search: scroll to a section or interactive once the page (and lazy widgets) have laid out.
  useEffect(() => {
    if (!target) return;
    const t = window.setTimeout(() => {
      document.getElementById(`s-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 350);
    return () => window.clearTimeout(t);
  }, [target, id]);
  const ch = chapterById(id);
  const [status, setStatus] = useStatus();
  const [labs, setLabs] = useLabs();
  const [hls, setHls] = useHighlights();
  const log = useLogActivity();
  const [sel, setSel] = useState<{ text: string; x: number; y: number; block?: string; start?: number } | null>(null);
  const [reading, setReading] = useReading();
  const [resumeAt] = useState(() => (target ? 0 : (reading[id]?.pos ?? 0)));
  const [showResume, setShowResume] = useState(resumeAt > 600);
  const body = useRef<HTMLDivElement>(null);
  const [settings] = useSettings();
  const arText = useArabicChapter(id, settings.lessonLang === 'ar');
  const [showText, setShowText] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    if (!ch) return;
    log(1);
    setStatus((s) => (s[ch.id] ? s : { ...s, [ch.id]: 'in-progress' }));
  }, [ch, log, setStatus]);

  // Honest progress: remember the furthest point read in the chapter body, and where you were (for resume).
  useEffect(() => {
    if (!ch) return;
    let best = 0;
    let pos = 0;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = body.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const frac = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / Math.max(1, rect.height)));
      best = Math.max(best, frac);
      pos = window.scrollY;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const save = () => {
      if (!best && !pos) return;
      setReading((r) => ({ ...r, [ch.id]: { max: Math.max(r[ch.id]?.max ?? 0, Math.round(best * 100) / 100), pos, at: new Date().toISOString() } }));
    };
    const iv = window.setInterval(save, 5000);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    return () => {
      window.clearInterval(iv);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
      if (raf) cancelAnimationFrame(raf);
      save();
    };
  }, [ch, setReading]);

  useEffect(() => {
    const onUp = () => {
      const s = window.getSelection();
      const text = s?.toString().trim() ?? '';
      if (!s || !text || text.length < 3 || text.length > 400 || !body.current?.contains(s.anchorNode)) { setSel(null); return; }
      const range = s.getRangeAt(0);
      const r = range.getBoundingClientRect();
      // Anchor to the block and the character offset where the selection starts.
      const el = (range.startContainer.nodeType === 1 ? (range.startContainer as Element) : range.startContainer.parentElement)?.closest('[data-hl]');
      let block: string | undefined;
      let start: number | undefined;
      if (el) {
        const pre = document.createRange();
        pre.setStart(el, 0);
        pre.setEnd(range.startContainer, range.startOffset);
        block = el.getAttribute('data-hl') ?? undefined;
        start = pre.toString().length;
        const raw = range.toString();
        start += raw.length - raw.trimStart().length;
      }
      setSel({ text, x: r.left + r.width / 2, y: r.top + window.scrollY - 44, block, start });
    };
    // Android: dragging the native selection handles fires no touchend, so also follow selectionchange (debounced).
    let t = 0;
    const onChange = () => {
      window.clearTimeout(t);
      t = window.setTimeout(onUp, 450);
    };
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchend', onUp);
    document.addEventListener('selectionchange', onChange);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchend', onUp);
      document.removeEventListener('selectionchange', onChange);
    };
  }, []);

  if (!ch) return <div className="card">Module not found. <Link className="text-brand-600 underline" to="/learn">Back to the AI Academy</Link></div>;
  const idx = CHAPTERS.findIndex((c) => c.id === ch.id);
  const stage = stageOf(ch.id);
  const mod = moduleNo(ch.id);
  const lastOfStage = stage && stage.modules[stage.modules.length - 1] === ch.id;
  const mode = settings.learningMode;
  const onWatched = () => {
    log(2);
    setReading((r) => ({ ...r, [ch.id]: { max: Math.max(r[ch.id]?.max ?? 0, 0.5), pos: r[ch.id]?.pos ?? 0, at: new Date().toISOString() } }));
  };
  const prev = CHAPTERS[idx - 1], next = CHAPTERS[idx + 1];
  const text = arText ?? ch;
  const rtl = arText ? 'rtl' : undefined;
  const sectionIds = ch.blocks.map((b) => (b.type === 'h' ? `s-${slugify(b.text)}` : ''));
  const marks = hls.filter((h) => h.chapter === ch.id);
  const addHighlight = (note: string) => {
    if (!sel) return;
    setHls([...hls, { id: crypto.randomUUID(), chapter: ch.id, text: sel.text, note, createdAt: new Date().toISOString(), block: sel.block, start: sel.start }]);
    setSel(null);
    window.getSelection()?.removeAllRanges();
  };

  return (
    // Reading and video stay at a comfortable width even though the shell now spans the screen.
    <article className="mx-auto max-w-6xl">
      <nav className="mb-3 text-xs text-slate-500" aria-label="Breadcrumb"><Link to="/learn" className="hover:underline">AI Academy</Link> / Stage {stage?.n}: {stage?.name} / Module {mod}</nav>
      <header className="relative mb-6 overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_100%,#06123d_0%,#29439f_60%,#4e8fe0_100%)] p-6 text-white shadow-[0_24px_50px_-28px_rgba(16,53,184,.9)]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 animate-drift rounded-full bg-[radial-gradient(circle,rgba(125,211,252,.45),transparent_68%)]" />
        <div className="relative mb-2 flex flex-wrap items-center gap-2 [&_.chip]:!bg-white/15 [&_.chip]:!text-white [&_.chip]:!ring-white/25">
          <span className="chip">Module {mod} of {CHAPTERS.length}</span>
          <span className="chip">Stage {stage?.n} · {stage?.name}</span>
          <span className="chip">~{ch.minutes} min</span>
          {ch.asOf && <span className="chip !bg-sky-100 !text-sky-800 dark:!bg-sky-500/20 dark:!text-sky-200">Snapshot {ch.asOf}</span>}
        </div>
        <h1 className="relative text-2xl font-extrabold tracking-tight sm:text-3xl" dir={rtl}>{text.title}</h1>
        <p className="relative mt-2 text-blue-100" dir={rtl}>{text.summary}</p>
        <div className="relative mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor="ch-status" className="text-xs font-medium">Status</label>
          <select id="ch-status" className="input !w-40 !border-white/30 !bg-white/15 !py-1 !text-white [&>option]:text-slate-900" value={status[ch.id] ?? 'not-started'} onChange={(e) => setStatus({ ...status, [ch.id]: e.target.value as ItemStatus })}>
            <option value="not-started">Not started</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
          <LessonLanguageSwitch />
        </div>
      </header>

      <section className="card mb-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500" dir={rtl}>{arText ? 'بعد الـ module ده هتقدر' : 'You will be able to'}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm" dir={rtl}>{text.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        <p className="mt-3 text-xs text-slate-500">Tip: select any text to highlight it or attach a note. Highlights appear in Notes.</p>
      </section>

      <ReadingBar target={body} />
      <ChapterToolbar ch={ch} blocks={text.blocks} />
      {showResume && (
        <div className="fixed inset-x-3 bottom-[calc(var(--sab)+5.5rem)] z-30 mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-[#071027] p-2 pl-4 text-sm text-white shadow-xl lg:bottom-6">
          <span className="flex-1">Continue where you stopped?</span>
          <button className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => { window.scrollTo({ top: resumeAt, behavior: 'smooth' }); setShowResume(false); }}>Resume</button>
          <button className="rounded-lg px-2 py-1.5 text-xs text-blue-200" onClick={() => setShowResume(false)}>Dismiss</button>
        </div>
      )}
      {(mode !== 'text' || showVideo) ? (
        <Suspense fallback={<div className="mb-6 aspect-video w-full animate-pulse rounded-2xl bg-[#030a1f]" />}>
          {hasMotionVideo(ch.id) ? <ModuleVideos key={ch.id} moduleId={ch.id} onAllWatched={onWatched} /> : <VideoLesson id={ch.id} title={ch.title} onWatched={onWatched} />}
        </Suspense>
      ) : (
        <button className="card card-hover mb-6 flex w-full items-center gap-3 !p-3 text-left" onClick={() => setShowVideo(true)}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#1c3169] to-brand-500 text-white">▶</span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Watch the video lesson</span><span className="block text-xs text-slate-500">A short animated summary with narration and captions. Works offline.</span></span>
        </button>
      )}
      <ModuleSlides id={ch.id} />
      {mode === 'video' && !showText ? (
        <div className="card mb-6 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">Video mode: the full reading and the interactives are folded away. The quiz and the lab are below.</p>
          <button className="btn-primary mt-3" onClick={() => setShowText(true)}>Read the full lesson</button>
        </div>
      ) : (
        <div ref={body}><ChapterBlocks key={arText ? 'ar' : 'en'} blocks={text.blocks} marks={marks} ar={!!arText} sectionIds={sectionIds} /></div>
      )}

      {sel && (
        <div className="absolute z-30 w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-xl bg-slate-900 p-1 shadow-lg" style={{ left: Math.min(Math.max(sel.x, 170), window.innerWidth - 170), top: sel.y - 34 }}>
          <div className="flex flex-wrap justify-center gap-1">
            {ASK.map((a) => (
              <button key={a.label} className="rounded-lg bg-gradient-to-r from-brand-600 to-sky-500 px-2 py-1 text-xs font-semibold text-white" onMouseDown={(e) => e.preventDefault()} onClick={() => { askTutor({ text: a.prompt(sel.text, ch.title), label: `${a.label}: “${sel.text.length > 90 ? sel.text.slice(0, 90) + '…' : sel.text}”` }); setSel(null); window.getSelection()?.removeAllRanges(); }}>{a.label}</button>
            ))}
          </div>
          <div className="mt-1 flex justify-center gap-1">
            <button className="rounded-lg px-2 py-1 text-xs text-white hover:bg-slate-700" onMouseDown={(e) => e.preventDefault()} onClick={() => addHighlight('')}>Highlight</button>
            <button className="rounded-lg px-2 py-1 text-xs text-white hover:bg-slate-700" onMouseDown={(e) => e.preventDefault()} onClick={() => { const n = window.prompt('Note for this highlight'); if (n !== null) addHighlight(n); }}>Add note</button>
          </div>
        </div>
      )}

      <div className="mt-10 space-y-6">
        <Quiz chapterId={ch.id} chapterTitle={ch.title} questions={ch.quiz} />

        {moduleLabs(ch).map((l, i, all) => (
          <section key={l.id} className="card" aria-labelledby={`lab-h-${l.id}`}>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-brand-600">Lab on your own work{all.length > 1 ? ` · ${i + 1} of ${all.length}` : ''}</div>
            <h2 id={`lab-h-${l.id}`} className="text-lg font-semibold">{l.lab.title}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{l.lab.goal}</p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">{l.lab.steps.map((st) => <li key={st}><Inline text={st} /></li>)}</ol>
            <div className="mt-4">
              <div className="label">Starter prompt</div>
              <pre className="whitespace-pre-wrap rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">{l.lab.prompt}</pre>
              <div className="mt-2"><OpenIn prompt={l.lab.prompt} /></div>
            </div>
            <p className="mt-2 text-sm"><strong>Deliverable:</strong> <Inline text={l.lab.deliverable} /></p>
            <label className="label mt-4" htmlFor={`lab-notes-${l.id}`}>Your lab notes</label>
            <DebouncedTextarea key={l.id} id={`lab-notes-${l.id}`} className="input h-28" value={labs[l.id]?.notes ?? ''} onSave={(v) => setLabs((a) => ({ ...a, [l.id]: { ...(a[l.id] ?? { done: false, notes: '' }), notes: v } }))} placeholder="Results, numbers, what surprised you…" />
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!labs[l.id]?.done} onChange={(e) => { const done = e.target.checked; setLabs((a) => ({ ...a, [l.id]: { ...(a[l.id] ?? { done: false, notes: '' }), done, doneAt: done ? new Date().toISOString() : undefined } })); if (done) log(3); }} />
              Lab completed
            </label>
          </section>
        ))}

        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Sources and further reading</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {ch.sources.map((s) => <li key={s.url}><a className="text-brand-600 underline dark:text-brand-100" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}
          </ul>
        </section>

        <nav className="flex justify-between gap-2" aria-label="Chapter navigation">
          {prev ? <Link className="btn-ghost" to={`/learn/${prev.id}`}>← M{moduleNo(prev.id)} {prev.title}</Link> : <span />}
          {lastOfStage && stage ? <Link className="btn-primary" to={`/exam/${stage.id}`}>Stage {stage.n} exam →</Link> : next && <Link className="btn-primary" to={`/learn/${next.id}`}>M{moduleNo(next.id)} {next.title} →</Link>}
        </nav>
      </div>
    </article>
  );
}
