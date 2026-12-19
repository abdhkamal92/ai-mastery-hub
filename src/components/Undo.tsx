import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Pending { id: string; label: string; commit: () => void | Promise<void>; undo: () => void }

/**
 * Delete with Undo: the item disappears at once, the real delete runs after `ms` unless Undo is pressed.
 * Pending deletes are committed if the page is left.
 */
export function useUndo(ms = 6000) {
  const [pending, setPending] = useState<Pending | null>(null);
  const ref = useRef<{ p: Pending; t: number } | null>(null);
  const flush = useCallback(() => {
    const cur = ref.current;
    if (!cur) return;
    window.clearTimeout(cur.t);
    ref.current = null;
    void cur.p.commit();
    setPending(null);
  }, []);
  const schedule = useCallback(
    (p: Omit<Pending, 'id'>) => {
      flush();
      const full = { ...p, id: crypto.randomUUID() };
      ref.current = { p: full, t: window.setTimeout(flush, ms) };
      setPending(full);
    },
    [flush, ms],
  );
  const undo = useCallback(() => {
    const cur = ref.current;
    if (!cur) return;
    window.clearTimeout(cur.t);
    ref.current = null;
    cur.p.undo();
    setPending(null);
  }, []);
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);
  return { pending, schedule, undo };
}

export function UndoToast({ pending, undo }: { pending: { id: string; label: string } | null; undo: () => void }) {
  return (
    <AnimatePresence>
      {pending && (
        <motion.div key={pending.id} role="status" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="fixed inset-x-4 bottom-[calc(var(--sab)+5.5rem)] z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl lg:bottom-6">
          <span className="truncate">{pending.label}</span>
          <button className="shrink-0 font-bold text-sky-300" onClick={undo}>Undo</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
