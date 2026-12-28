import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { chapterById } from '../content';
import { moduleNo } from '../content/academy';
import { useSettings, type LessonLang } from '../lib/settings';
import { useStored } from '../lib/store';
import { deckCommand, groupOutline, openSlidesPdf, readSlideMessage, resumeSlide, slidesUrl, type SlideOutline, type SlidePlaces } from '../lib/slides';

const I = {
  back: 'M15 5l-7 7 7 7',
  list: 'M4 6h16M4 12h10M4 18h16',
  note: 'M5 4h14v12H9l-4 4z',
  pdf: 'M12 4v11m-5-5 5 5 5-5M5 20h14',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  small: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
};
const Ic = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

/**
 * A module's slides. The deck is a static, self-contained file (scripts/slides/build.mjs) shown in a frame;
 * the app draws the toolbar, the contents, the reader's own notes per slide and the Previous/Next bar around it.
 */
export default function SlidesPage() {
  const { id = '' } = useParams();
  const [q] = useSearchParams();
  const go = useNavigate();
  const direct = useLocation().key === 'default';
  const [s] = useSettings();
  const [places, setPlaces] = useStored<SlidePlaces>('slides', {});
  const [notesStore, setNotesStore] = useStored<Record<string, string>>('slide-notes', {});
  const frame = useRef<HTMLIFrameElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLButtonElement>(null);
  const ch = chapterById(id);
  const asked = q.get('lang');
  const [lang, setLang] = useState<LessonLang>(asked === 'ar' || asked === 'en' ? asked : s.lessonLang);
  // Fixed for this visit: saving the place must not reload the deck.
  const [src] = useState(() => slidesUrl(id, lang, resumeSlide(places[id]), true));
  const [at, setAt] = useState(0);
  const [total, setTotal] = useState(0);
  const [outline, setOutline] = useState<SlideOutline[]>([]);
  const [contents, setContents] = useState(() => window.innerWidth >= 1200);
  const [notes, setNotes] = useState(false);
  const [present, setPresent] = useState(false);

  const send = useCallback((m: Parameters<typeof deckCommand>[0]) => {
    frame.current?.contentWindow?.postMessage(deckCommand(m), '*');
  }, []);
  const goTo = useCallback((n: number) => {
    if (n >= 1 && n <= total) send({ type: 'go', n });
  }, [send, total]);
  const back = useCallback(() => {
    // Back to the module without a second copy of it in the history; a deck opened by its link has no way back.
    if (direct) void go(`/learn#m-${id}`, { replace: true });
    else void go(-1);
  }, [direct, go, id]);

  const togglePresent = useCallback(() => {
    if (present) {
      setPresent(false);
      if (document.fullscreenElement) void document.exitFullscreen();
    } else {
      setPresent(true);
      void root.current?.requestFullscreen?.().catch(() => undefined);
    }
  }, [present]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = readSlideMessage(e.data, id);
      if (!m) return;
      if (m.type === 'at') {
        setAt(m.n);
        setTotal(m.total);
        setPlaces((p) => ({ ...p, [id]: { n: m.n, total: m.total } }));
      } else if (m.type === 'outline') setOutline(m.slides);
      else if (m.type === 'close') {
        if (document.fullscreenElement) togglePresent();
        else back();
      } else void openSlidesPdf(id, m.lang).catch((err: Error) => window.alert(err.message));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [id, setPlaces, back, togglePresent]);

  useEffect(() => {
    const f = () => {
      if (!document.fullscreenElement) setPresent(false);
    };
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);

  // Keys pressed while the app's own controls have focus; inside the deck, the deck handles them.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const f = lang === 'ar' ? -1 : 1;
      const to = ({ ArrowRight: at + f, ArrowLeft: at - f, PageDown: at + 1, PageUp: at - 1, Home: 1, End: total } as Record<string, number>)[e.key];
      if (to !== undefined) {
        e.preventDefault();
        goTo(to);
      } else if (e.key === 'f') togglePresent();
      else if (e.key === 'n') setNotes((v) => !v);
      else if (e.key === 'Escape') {
        if (present) togglePresent();
        else back();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [at, total, lang, goTo, togglePresent, present, back]);

  // The page behind must not scroll while the deck covers it.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' });
  }, [at, contents]);

  if (!ch) return <div className="card">Module not found. <Link className="text-brand-600 underline" to="/learn">Back to the AI Academy</Link></div>;
  const switchLang = () => {
    const l: LessonLang = lang === 'ar' ? 'en' : 'ar';
    setLang(l);
    send({ type: 'lang', lang: l });
  };
  const noteKey = `${id}:${lang}:${at}`;
  const tool = 'inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 aria-pressed:bg-white/15 aria-pressed:text-white disabled:opacity-40';
  const groups = groupOutline(outline);
  return createPortal(
    <div ref={root} className="fixed inset-0 z-[90] flex flex-col bg-[#071027] text-slate-100">
      {!present && (
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#0b1838] px-2 pb-2" style={{ paddingTop: 'calc(var(--sat, 0px) + 8px)' }}>
          <button className={tool} onClick={back} aria-label="Back to the module"><Ic d={I.back} /></button>
          <div className="min-w-0 flex-1 truncate px-1 text-sm font-semibold">Module {moduleNo(id)}: {ch.title}</div>
          <button className={`${tool} max-md:hidden`} aria-pressed={contents} onClick={() => setContents(!contents)}><Ic d={I.list} /><span className="max-lg:hidden">Contents</span></button>
          <button className={tool} aria-pressed={notes} onClick={() => setNotes(!notes)} aria-label="My notes"><Ic d={I.note} /><span className="max-lg:hidden">Notes</span></button>
          <button className={tool} onClick={switchLang} lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'English' : 'عربي'}</button>
          <button className={tool} onClick={() => void openSlidesPdf(id, lang).catch((err: Error) => window.alert(err.message))} aria-label="Save as PDF"><Ic d={I.pdf} /><span className="max-lg:hidden">Save as PDF</span></button>
          <button className={tool} onClick={togglePresent} aria-label="Full screen"><Ic d={I.full} /><span className="max-lg:hidden">Full screen</span></button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        {contents && !present && groups.length > 0 && (
          <nav className="w-64 shrink-0 overflow-y-auto border-r border-white/10 p-2 max-md:hidden" aria-label="Slides" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            {groups.map((g, gi) => (
              <div key={gi}>
                {g.part && <div className="px-2 pb-1 pt-3 text-xs font-semibold leading-snug text-sky-300/80">{g.part}</div>}
                {g.items.map((it) => (
                  <button key={it.n} ref={it.n === at ? current : undefined} onClick={() => goTo(it.n)} aria-current={it.n === at ? 'page' : undefined} className={`flex w-full gap-2 rounded-lg px-2 py-1.5 text-start text-[13px] leading-snug ${it.n === at ? 'bg-brand-500/30 font-semibold text-white' : 'text-slate-300 hover:bg-white/[.06]'}`}>
                    <span className="w-5 shrink-0 text-end tabular-nums text-slate-500">{it.n}</span>
                    <span>{it.title}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <iframe ref={frame} src={src} title={`Slides: ${ch.title}`} allow="fullscreen" className="min-h-0 w-full flex-1 border-0" onLoad={() => frame.current?.contentWindow?.focus()} />
          {notes && !present && (
            <div className="shrink-0 border-t border-white/10 bg-[#0b1838] px-4 py-2">
              <label className="mx-auto block max-w-4xl">
                <span className="text-xs font-semibold text-slate-400">My notes for slide {at}{notesStore[noteKey] ? ', saved' : ''}</span>
                <textarea value={notesStore[noteKey] ?? ''} onChange={(e) => {
                  const v = e.target.value;
                  setNotesStore((n) => {
                    const next = { ...n };
                    if (v.trim()) next[noteKey] = v;
                    else delete next[noteKey];
                    return next;
                  });
                }} rows={3} dir="auto" placeholder="Write what you want to remember from this slide. Saved on this device and synced." className="mt-1 block w-full resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none" />
              </label>
            </div>
          )}
        </div>
      </div>
      <div className={present ? 'absolute bottom-3 right-[6%] flex items-center gap-1 rounded-xl bg-black/40 px-1 opacity-40 transition-opacity focus-within:opacity-100 hover:opacity-100' : 'flex items-center justify-center gap-3 border-t border-white/10 bg-[#0b1838] px-3 pt-2'} style={present ? undefined : { paddingBottom: 'calc(var(--sab, 0px) + 8px)' }}>
        <button className={`${tool} ${present ? '' : 'px-4'}`} disabled={at <= 1} onClick={() => goTo(at - 1)} aria-label="Previous slide"><Ic d={I.prev} />{!present && 'Previous'}</button>
        <span className="min-w-16 text-center text-sm tabular-nums text-slate-300" aria-live="polite">{total ? `${at} of ${total}` : ''}</span>
        <button className={present ? tool : 'inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-sky-500 px-4 text-sm font-semibold text-white shadow disabled:opacity-40'} disabled={at >= total} onClick={() => goTo(at + 1)} aria-label="Next slide">{!present && 'Next'}<Ic d={I.next} /></button>
        {present && <button className={tool} onClick={togglePresent} aria-label="Leave full screen"><Ic d={I.small} /></button>}
      </div>
    </div>,
    document.body,
  );
}
