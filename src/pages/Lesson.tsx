import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { chapterById } from '../content';
import { moduleNo } from '../content/academy';
import ChapterBlocks from '../components/ChapterBlocks';
import LessonLanguageSwitch from '../components/LessonLanguage';
import { Practice } from '../components/ModuleVideos';
import { useArabicChapter } from '../lib/arabic';
import { neighbours, READ_DONE } from '../lib/lessons';
import type { VideoActivities } from '../lib/mg';
import { useHighlights, useReading } from '../lib/progress';
import { slugify } from '../lib/search';
import { useSettings } from '../lib/settings';
import { LESSONS, lessonById, lessonsOf, useLessonProgress } from '../lib/useLessons';
import { useLogActivity } from '../lib/useLogActivity';
import { loadScript, videoLang } from '../lib/videos';

const MotionLesson = lazy(() => import('../components/MotionLesson'));
type Tab = 'watch' | 'read' | 'try';
const TABS: [Tab, string, string][] = [['watch', '▶', 'Watch'], ['read', '📖', 'Read'], ['try', '⚗', 'Try it yourself']];

/** One lesson: watch its video, read its module in depth, then try it yourself. Done needs the video and the reading. */
export default function Lesson() {
  const { id = '' } = useParams();
  const l = lessonById(id);
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t[0] === params.get('tab'))?.[0] ?? 'watch') as Tab;
  const setTab = (t: Tab) => {
    setParams(t === 'watch' ? {} : { tab: t }, { replace: true });
    window.scrollTo({ top: 0 });
  };
  const [s] = useSettings();
  const p = useLessonProgress();
  const log = useLogActivity();
  const [acts, setActs] = useState<VideoActivities | null>(null);
  useEffect(() => {
    let live = true;
    setActs(null);
    if (l) {
      void loadScript(l.id).then((v) => {
        if (live) setActs(v?.activities ?? null);
      });
    }
    return () => {
      live = false;
    };
  }, [l]);
  if (!l) return <div className="card">Lesson not found. <Link className="text-brand-600 underline" to="/learn">Back to the AI Academy</Link></div>;
  const ch = chapterById(l.module)!;
  const { prev, next } = neighbours(LESSONS, l.id);
  const inModule = lessonsOf(l.module);
  const k = inModule.findIndex((x) => x.id === l.id) + 1;
  const watched = !!p.watched[l.id];
  const read = (p.reading[l.module]?.max ?? 0) >= READ_DONE;
  const lang = videoLang(l.id, s.lessonLang);
  return (
    <article className="mx-auto max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link to={`/learn#m-${l.module}`} className="text-sm text-slate-500 hover:text-brand-600">← Module {moduleNo(l.module)}: {ch.title}</Link>
        <div className="flex flex-wrap gap-2"><LessonLanguageSwitch /><Link to={`/slides/${l.module}`} className="btn-ghost">▦ Slides of this lesson</Link></div>
      </div>
      <div className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Lesson {moduleNo(l.module)}.{k} · {l.minutes} min</div>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{l.title}</h1>
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5" role="tablist" aria-label="Lesson steps">
        {TABS.map(([t, icon, label]) => {
          const ok = t === 'watch' ? watched : t === 'read' ? read : false;
          return (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-sm font-semibold transition ${tab === t ? 'bg-gradient-to-r from-brand-600 to-sky-500 text-white shadow' : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-white/10'}`}>
              <span aria-hidden>{ok ? '✓' : icon}</span><span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4">
        {tab === 'watch' && (
          <>
            <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-[#030a1f]" />}>
              <MotionLesson key={`${l.id}-${lang}`} id={l.id} lang={lang} title={l.title} onWatched={() => log(2)} />
            </Suspense>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{ch.summary}</p>
            <button className="card card-hover mt-3 flex w-full items-center justify-center gap-2 !p-3 text-sm font-semibold" onClick={() => setTab('read')}>📖 Read it in depth, {ch.minutes} min</button>
          </>
        )}
        {tab === 'read' && <Reading moduleId={l.module} onDone={() => setTab('try')} />}
        {tab === 'try' && (acts ? <Practice key={l.id} id={l.id} title={l.title} acts={acts} /> : <div className="card h-40 animate-pulse" />)}
      </div>
      <p className={`mt-4 rounded-xl p-3 text-sm ${watched && read ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'}`}>
        {watched && read ? '✓ Lesson done: video watched and module read.' : `To finish this lesson: ${[!watched && 'watch the video to the end', !read && 'read the module to the end'].filter(Boolean).join(' and ')}.`}
      </p>
      <nav className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-white/10" aria-label="Lessons">
        {prev ? <Link to={`/lesson/${prev.id}`} className="card card-hover !p-3"><span className="block text-xs text-slate-500">← Previous, {moduleNo(prev.module)}.{lessonsOf(prev.module).findIndex((x) => x.id === prev.id) + 1}</span><b className="block truncate">{prev.title}</b></Link> : <span />}
        {next ? <Link to={`/lesson/${next.id}`} className="card card-hover !p-3 text-right"><span className="block text-xs text-slate-500">Next, {moduleNo(next.module)}.{lessonsOf(next.module).findIndex((x) => x.id === next.id) + 1} →</span><b className="block truncate">{next.title}</b></Link> : <Link to={`/learn/${l.module}/review`} className="card card-hover !p-3 text-right"><span className="block text-xs text-slate-500">Next →</span><b>Module review</b></Link>}
      </nav>
      {k === inModule.length && next && <Link to={`/learn/${l.module}/review`} className="btn-ghost mt-3 w-full">Last lesson of the module: open the module review</Link>}
    </article>
  );
}

/** The module's reading, with honest progress: the furthest point read is saved for the module. */
function Reading({ moduleId, onDone }: { moduleId: string; onDone: () => void }) {
  const ch = chapterById(moduleId)!;
  const [s] = useSettings();
  const ar = useArabicChapter(moduleId, s.lessonLang === 'ar');
  const [, setReading] = useReading();
  const [hls] = useHighlights();
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let best = 0;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = body.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      best = Math.max(best, Math.min(1, Math.max(0, (window.innerHeight - r.top) / Math.max(1, r.height))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const save = () => {
      if (!best) return;
      setReading((r) => ({ ...r, [moduleId]: { max: Math.max(r[moduleId]?.max ?? 0, Math.round(best * 100) / 100), pos: r[moduleId]?.pos ?? 0, at: new Date().toISOString() } }));
    };
    const iv = window.setInterval(save, 4000);
    window.addEventListener('scroll', onScroll, { passive: true });
    measure();
    return () => {
      window.clearInterval(iv);
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
      save();
    };
  }, [moduleId, setReading]);
  const text = ar ?? ch;
  return (
    <div>
      <div ref={body} className="card" dir={ar ? 'rtl' : undefined}>
        <ChapterBlocks blocks={text.blocks} marks={hls.filter((h) => h.chapter === moduleId)} ar={!!ar} sectionIds={ch.blocks.map((b) => (b.type === 'h' ? `s-${slugify(b.text)}` : ''))} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-primary" onClick={onDone}>Next: try it yourself</button>
        <Link className="btn-ghost" to={`/learn/${moduleId}`}>Open the full module page (notes, highlights, lab)</Link>
      </div>
    </div>
  );
}
