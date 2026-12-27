import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { chapterById } from '../content';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/store';
import { openSlidesPdf, readSlideMessage, resumeSlide, slidesUrl, type SlidePlaces } from '../lib/slides';

/** Full-screen slide deck of one module. The deck itself is a static file made by scripts/slides/build.mjs. */
export default function SlidesPage() {
  const { id = '' } = useParams();
  const [q] = useSearchParams();
  const go = useNavigate();
  const direct = useLocation().key === 'default';
  const [s] = useSettings();
  const [places, setPlaces] = useStored<SlidePlaces>('slides', {});
  const frame = useRef<HTMLIFrameElement>(null);
  const ch = chapterById(id);
  const asked = q.get('lang');
  // Fixed for this visit: saving the place must not reload the deck.
  const [src] = useState(() => slidesUrl(id, asked === 'ar' || asked === 'en' ? asked : s.lessonLang, resumeSlide(places[id])));

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = readSlideMessage(e.data, id);
      if (!m) return;
      if (m.type === 'at') setPlaces((p) => ({ ...p, [id]: { n: m.n, total: m.total } }));
      else if (m.type === 'close') {
        // Back to the module without a second copy of it in the history; a deck opened by its link has no way back.
        if (direct) void go(`/learn/${id}`, { replace: true });
        else void go(-1);
      }
      else void openSlidesPdf(id, m.lang).catch((err: Error) => window.alert(err.message));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [id, go, direct, setPlaces]);

  // The page behind must not scroll while the deck covers it.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  if (!ch) return <div className="card">Module not found. <Link className="text-brand-600 underline" to="/learn">Back to the AI Academy</Link></div>;
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-[#071027] pb-[var(--sab)] pt-[var(--sat)]">
      <iframe ref={frame} src={src} title={`Slides: ${ch.title}`} allow="fullscreen" className="h-full w-full border-0" onLoad={() => frame.current?.contentWindow?.focus()} />
    </div>,
    document.body,
  );
}
