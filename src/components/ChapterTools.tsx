import { useEffect, useMemo, useState } from 'react';
import type { Block, Chapter } from '../content/types';
import { slugify } from '../lib/search';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/store';

/** Thin bar under the app bar showing how far through the chapter you are. */
export function ReadingBar({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = target.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setP(Math.min(1, Math.max(0, (window.innerHeight * 0.5 - r.top) / Math.max(1, r.height))));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [target]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[var(--chapter-bar-top)] z-30 h-1 bg-transparent lg:left-64" aria-hidden>
      <div className="h-full origin-left bg-gradient-to-r from-brand-600 via-sky-400 to-cyan-300 shadow-[0_0_8px_rgba(56,189,248,.8)]" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

/** Sticky strip: jump to a section, reading settings, focus mode. */
export function ChapterToolbar({ ch, blocks = ch.blocks }: { ch: Chapter; /** the blocks on screen (Arabic or English); ids always come from the English headings */ blocks?: Block[] }) {
  const sections = useMemo(() => ch.blocks.flatMap((b, i) => { const s = blocks[i]; return b.type === 'h' ? [{ id: `s-${slugify(b.text)}`, text: s?.type === 'h' ? s.text : b.text }] : []; }), [ch, blocks]);
  const [current, setCurrent] = useState('');
  const [aa, setAa] = useState(false);
  const [settings, setSettings] = useSettings();
  const [focus, setFocus] = useStored<boolean>('focus-mode', false);
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setCurrent(vis[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => {
      io.disconnect();
    };
  }, [sections]);
  return (
    <div className="sticky top-[var(--chapter-bar-top)] z-20 -mx-4 mb-4 border-b border-slate-200/70 bg-white/85 px-4 py-2 backdrop-blur dark:border-white/10 dark:bg-[#050b1d]/85 sm:-mx-6 sm:px-6">
      <div className="flex items-center gap-2">
        <select
          aria-label="Jump to section"
          className="input !py-1.5 min-w-0 flex-1 text-sm"
          value={current}
          onChange={(e) => {
            document.getElementById(e.target.value)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setCurrent(e.target.value);
          }}
        >
          <option value="" disabled>
            Sections ({sections.length})
          </option>
          {sections.map((s, i) => (
            <option key={s.id} value={s.id}>
              {i + 1}. {s.text}
            </option>
          ))}
          <option value={`quiz-${ch.id}`}>Quiz</option>
          <option value="lab-h">Lab</option>
        </select>
        <button className="btn-ghost !px-3 !py-1.5 text-sm font-bold" aria-expanded={aa} aria-label="Reading settings" onClick={() => setAa(!aa)}>
          Aa
        </button>
        <button className={`btn-ghost !px-3 !py-1.5 text-sm ${focus ? '!bg-brand-600 !text-white' : ''}`} aria-pressed={focus} onClick={() => setFocus(!focus)} title="Hide navigation while reading">
          Focus
        </button>
      </div>
      {aa && (
        <div className="mt-2 grid gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/5 sm:grid-cols-2">
          <label className="flex items-center gap-3">
            <span className="w-24 shrink-0">Text size</span>
            <input type="range" min={0.9} max={1.4} step={0.05} value={settings.fontScale} onChange={(e) => setSettings({ fontScale: Number(e.target.value) })} className="flex-1" />
            <span className="w-10 text-right tabular-nums">{Math.round(settings.fontScale * 100)}%</span>
          </label>
          <label className="flex items-center gap-3">
            <span className="w-24 shrink-0">Line spacing</span>
            <input type="range" min={1.5} max={2.1} step={0.05} value={settings.lineHeight} onChange={(e) => setSettings({ lineHeight: Number(e.target.value) })} className="flex-1" />
            <span className="w-10 text-right tabular-nums">{settings.lineHeight.toFixed(2)}</span>
          </label>
        </div>
      )}
    </div>
  );
}
