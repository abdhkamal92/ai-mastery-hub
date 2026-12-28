import { useBackClose } from '../lib/useBackClose';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { ChatTurn } from '../lib/gemini';
import { onAskTutor, type TutorAsk } from '../lib/tutorBus';

const AssistantPanel = lazy(() => import('./AssistantPanel'));

/** Floating launcher on the right. The panel code loads only when first opened. */
export default function Assistant() {
  const [open, setOpen] = useState(false);
  useBackClose(open, () => setOpen(false));
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const loc = useLocation();
  const chapterId = /^\/learn\/([a-z]\d+)/.exec(loc.pathname)?.[1];
  const close = useCallback(() => setOpen(false), []);
  const [pending, setPending] = useState<TutorAsk | null>(null);
  const consumed = useCallback(() => setPending(null), []);
  useEffect(() => {
    return onAskTutor((a) => {
      setPending(a);
      setOpen(true);
    });
  }, []);
  // On a phone the panel covers the screen: close it when you move to another page.
  useEffect(() => {
    if (window.innerWidth < 640) setOpen(false);
  }, [loc.pathname]);
  // Tuck the button away while the page scrolls so it never sits on top of what you are reading or tapping.
  const [scrolling, setScrolling] = useState(false);
  useEffect(() => {
    let t = 0;
    const onScroll = () => {
      setScrolling(true);
      window.clearTimeout(t);
      t = window.setTimeout(() => setScrolling(false), 900);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(t);
    };
  }, []);
  return (
    <>
      <AnimatePresence>
        {!open && !scrolling && (
          <motion.button
            key="fab"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setOpen(true)}
            aria-label="Open AI assistant"
            className="group fixed bottom-[calc(var(--sab)+6rem)] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#040b1f] via-brand-600 to-cyan-400 text-white shadow-[0_12px_30px_-8px_rgba(37,99,235,.8)] ring-2 ring-white/40 lg:bottom-6 lg:right-6 dark:ring-white/15"
          >
            <span className="absolute inset-0 animate-ping rounded-full bg-sky-400/30 [animation-duration:2.6s]" />
            <svg viewBox="0 0 24 24" className="relative h-7 w-7" fill="currentColor" aria-hidden>
              <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9z" />
              <path d="M19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" opacity=".75" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <Suspense key="panel" fallback={null}>
            <AssistantPanel chapterId={chapterId} onClose={close} turns={turns} setTurns={setTurns} pending={pending} onPendingConsumed={consumed} />
          </Suspense>
        )}
      </AnimatePresence>
    </>
  );
}
