import { motion } from 'framer-motion';
import { moduleNo } from '../content/academy';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { search, snippet, type HitKind } from '../lib/search';
import { searchDocs } from '../lib/searchIndex';

const KIND: Record<HitKind, { label: string; icon: string }> = {
  chapter: { label: 'Module', icon: '◆' },
  section: { label: 'Section', icon: '§' },
  interactive: { label: 'Interactive', icon: '✦' },
  term: { label: 'Glossary', icon: 'Aa' },
};
const POPULAR = ['memory', 'context window', 'tokens', 'MCP', 'skills', 'plugins', 'agent harness', 'RAG', 'evals', 'prompt injection', 'LoRA', 'automation'];

/** Global search, IEEE Xplore style: one box over chapters, sections, interactives and glossary terms. */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const nav = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const docs = useMemo(() => searchDocs(), []);
  const [dq, setDq] = useState('');
  useEffect(() => {
    const t = window.setTimeout(() => setDq(q), q ? 120 : 0);
    return () => window.clearTimeout(t);
  }, [q]);
  const hits = useMemo(() => search(docs, dq), [docs, dq]);
  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    setSel(0);
  }, [q]);
  const go = (to: string) => {
    onClose();
    nav(to);
  };
  return (
    <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-[#020617]/60 sm:p-6 sm:pt-[10vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        role="dialog"
        aria-label="Search"
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -16, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[75vh] sm:max-w-2xl sm:rounded-2xl dark:bg-[#071027]"
      >
        <div className="bg-gradient-to-r from-[#040b1f] via-[#0b2a7a] to-brand-600 px-3 pb-3 pt-[calc(var(--sat)+0.75rem)] sm:pt-3">
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 shadow-inner dark:bg-[#0b1530]">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" strokeLinecap="round" /></svg>
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onClose();
                else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
                else if (e.key === 'Enter' && hits[sel]) go(hits[sel].to);
              }}
              placeholder="Search modules, topics, terms, interactives"
              aria-label="Search"
              className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400 dark:text-white"
            />
            <button onClick={onClose} className="shrink-0 rounded-lg px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">Cancel</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-2">
          {!q.trim() && (
            <div className="p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Popular topics</div>
              <div className="mt-2 flex flex-wrap gap-1.5">{POPULAR.map((p) => <button key={p} className="chip hover:!bg-brand-600 hover:!text-white" onClick={() => setQ(p)}>{p}</button>)}</div>
            </div>
          )}
          {dq.trim() && dq === q && !hits.length && <p className="p-4 text-sm text-slate-500">No results for “{q}”. Try a shorter word, or ask the AI tutor.</p>}
          <ul>
            {hits.map((h, i) => (
              <li key={h.kind + h.to + h.title}>
                <button onMouseEnter={() => setSel(i)} onClick={() => go(h.to)} className={`flex w-full gap-3 rounded-xl px-3 py-2.5 text-left transition ${i === sel ? 'bg-brand-50 dark:bg-white/10' : ''}`}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#0b1f5c] to-brand-600 text-sm font-bold text-white">{KIND[h.kind].icon}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{h.title}</span>
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">{KIND[h.kind].label}{h.chapter ? ` · M${moduleNo(h.chapter)}` : ''}</span>
                    {h.text && <span className="mt-0.5 line-clamp-2 block text-xs text-slate-600 dark:text-slate-400">{snippet(h.text, q)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </motion.div>
  );
}
