import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Assistant from './Assistant';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/store';
import { useBackClose } from '../lib/useBackClose';
import { useOnline } from '../lib/useOnline';

const SearchDialog = lazy(() => import('./SearchDialog'));

const NAV = [
  { to: '/', label: 'Home', icon: 'M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z', mobile: 'Home' },
  { to: '/learn', label: 'AI Academy', icon: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5', mobile: 'Academy' },
  { to: '/news', label: 'News', icon: 'M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7 9h7M7 13h7', mobile: 'News' },
  { to: '/flashcards', label: 'Flashcards', icon: 'M4 6h13v12H4zM7 3h13v12', mobile: 'Cards' },
  { to: '/chat', label: 'Document chat', icon: 'M4 5h16v11H8l-4 4z', mobile: 'Chat' },
  { to: '/review', label: 'Review & mistakes', icon: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2' },
  { to: '/map', label: 'Knowledge map', icon: 'M5 6a2 2 0 1 0 0 .1M19 6a2 2 0 1 0 0 .1M12 18a2 2 0 1 0 0 .1M6.5 7.5l4.5 9M17.5 7.5l-4.5 9M7 6h10' },
  { to: '/arch', label: 'Architecture lab', icon: 'M4 5h6v4H4zM14 5h6v4h-6zM9 15h6v4H9zM7 9v3h10V9M12 12v3' },
  { to: '/lab', label: 'Prompt lab', icon: 'M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12' },
  { to: '/library', label: 'Library', icon: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 15-4-1z' },
  { to: '/notes', label: 'Notes', icon: 'M5 3h10l4 4v14H5zM9 12h6M9 16h6' },
  { to: '/glossary', label: 'Glossary', icon: 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5' },
  { to: '/progress', label: 'Progress', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { to: '/settings', label: 'Settings', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1V5h-4v2l-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h4v-2l2-1 2 1 2-4-2-1z' },
  { to: '/about', label: 'About & privacy', icon: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5v.5' },
];
const OFFLINE_MSG = 'Offline. Lessons, video lessons, quizzes, exams, flashcards and notes still work, and the last news update is saved. The tutor and document chat need a connection.';
const SEARCH_ICON = 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-3.5-3.5';

function Icon({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useBackClose(searchOpen, () => setSearchOpen(false));
  useBackClose(menuOpen, () => setMenuOpen(false));
  const [settings] = useSettings();
  const [focus, setFocus] = useStored<boolean>('focus-mode', false);
  const online = useOnline();
  const inChapter = /^\/learn\/[^/]+/.test(loc.pathname);
  const focused = focus && inChapter;
  useEffect(() => {
    document.documentElement.classList.toggle('reading-focus', focused);
    document.documentElement.classList.toggle('is-offline', !online);
  }, [focused, online]);
  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty('--read-scale', String(settings.fontScale));
    r.setProperty('--read-lh', String(settings.lineHeight));
  }, [settings.fontScale, settings.lineHeight]);
  // Block body on purpose: newer Chromium returns a Promise from scrollTo, and an effect
  // that returns anything but a cleanup function crashes React on the next navigation.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    setMenuOpen(false);
  }, [loc.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const nav = NAV.filter((n) => settings.newsEnabled || n.to !== '/news');
  const isActive = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to));
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  return (
    <div className="flex min-h-full">
      <div className="aurora" aria-hidden><span /><span /><span /></div>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>

      <aside className={`sticky top-0 hidden h-screen ${focused ? '!hidden' : ''} w-64 shrink-0 flex-col bg-gradient-to-b from-[#040b1f] via-[#071a4d] to-[#1c3169] px-3 py-5 text-blue-100 lg:flex`}>
        <NavLink to="/" aria-label="AI Mastery Hub, go to Home" className="mb-5 flex items-center gap-2.5 rounded-xl px-2 py-1 transition hover:bg-white/5">
          <img src="./favicon.svg" alt="" className="h-9 w-9 animate-float drop-shadow-[0_6px_14px_rgba(56,189,248,.6)]" />
          <div>
            <div className="text-sm font-bold text-white">AI Mastery Hub</div>
            <div className="text-xs text-blue-300">Foundations · Applied · Leadership</div>
          </div>
        </NavLink>
        <button onClick={() => setSearchOpen(true)} className="mb-4 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-left text-sm text-blue-200 ring-1 ring-white/10 transition hover:bg-white/15">
          <Icon d={SEARCH_ICON} className="h-4 w-4" /> <span className="flex-1">Search</span><kbd className="rounded bg-white/10 px-1.5 text-[10px]">Ctrl K</kbd>
        </button>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Main">
          {nav.map((n) => {
            const active = isActive(n.to);
            return (
              <div key={n.to}>
                {n.to === '/review' && <div className="mx-3 my-2 border-t border-white/10" />}
                <NavLink to={n.to} end={n.to === '/'} className={`relative isolate flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${active ? 'text-white' : 'text-blue-200 hover:bg-white/5 hover:text-white'}`}>
                  {active && <motion.span layoutId="side-pill" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 shadow-[0_8px_20px_-8px_rgba(56,189,248,.8)]" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                  <Icon d={n.icon} />
                  {n.label}
                </NavLink>
              </div>
            );
          })}
        </nav>
        <p className="px-2 pt-3 text-[11px] leading-4 text-blue-300/80">Platform facts are dated snapshots. Check News for changes.</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {!online && (
          <div role="status" className="sticky top-0 z-40 hidden bg-amber-500 px-4 py-1.5 text-center text-xs font-semibold text-amber-950 lg:block">{OFFLINE_MSG}</div>
        )}
        <header className={`sticky top-0 z-30 ${focused ? 'hidden' : ''} bg-gradient-to-r from-[#040b1f] via-[#1c3169] to-brand-600 pt-[var(--sat)] text-white shadow-[0_6px_20px_-10px_rgba(4,11,31,.8)] lg:hidden`}>
          <div className="flex h-14 items-center gap-1 px-2">
            <NavLink to="/" aria-label="AI Mastery Hub, go to Home" className="flex min-w-0 flex-1 items-center rounded-xl py-1 active:bg-white/10">
              <img src="./favicon.svg" alt="" className="ml-1 h-8 w-8 drop-shadow-[0_4px_10px_rgba(56,189,248,.6)]" />
              <span className="ml-2 truncate text-base font-bold">AI Mastery Hub</span>
            </NavLink>
            <button aria-label="Search" onClick={() => setSearchOpen(true)} className="grid h-11 w-11 place-items-center rounded-xl active:bg-white/15"><Icon d={SEARCH_ICON} className="h-6 w-6" /></button>
            <button aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="grid h-11 w-11 place-items-center rounded-xl active:bg-white/15"><Icon d="M4 7h16M4 12h16M4 17h16" className="h-6 w-6" /></button>
          </div>
          {!online && <div role="status" className="bg-amber-500 px-3 py-1 text-center text-[11px] font-semibold leading-4 text-amber-950">{OFFLINE_MSG}</div>}
        </header>
        <main id="main" className={`mx-auto w-full max-w-[1680px] flex-1 px-4 ${focused ? 'pb-[calc(var(--sab)+2rem)] pt-[calc(var(--sat)+3.5rem)] lg:pt-8' : 'pb-[calc(var(--sab)+7rem)] pt-5'} sm:px-6 lg:px-8 xl:px-10 lg:pb-12 ${focused ? '' : 'lg:pt-8'}`}>
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut' }}>
            {children}
          </motion.div>
        </main>
        {focused && (
          <button onClick={() => setFocus(false)} className="fixed right-3 top-[calc(var(--sat)+0.75rem)] z-40 rounded-full bg-[#071027]/90 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">Exit focus</button>
        )}
        <nav className={`fixed inset-x-2 bottom-[calc(var(--sab)+0.5rem)] z-20 ${focused ? 'hidden' : 'grid'} grid-cols-5 rounded-2xl border border-white/10 bg-[#071027]/95 text-blue-200 shadow-[0_10px_30px_-10px_rgba(4,11,31,.7)] lg:hidden`} aria-label="Mobile">
          {nav.filter((n) => n.mobile).map((n) => {
            const active = isActive(n.to);
            return (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={`relative isolate flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${active ? 'text-white' : ''}`}>
                {active && <motion.span layoutId="tab-pill" className="absolute inset-1 -z-10 rounded-xl bg-gradient-to-br from-brand-600 to-sky-500 shadow-[0_6px_16px_-6px_rgba(56,189,248,.8)]" transition={{ type: 'spring', stiffness: 450, damping: 34 }} />}
                <Icon d={n.icon} />
                {n.mobile}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div key="menu" className="fixed inset-0 z-50 bg-[#020617]/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)}>
            <motion.div role="dialog" aria-label="Menu" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }} onClick={(e) => e.stopPropagation()} className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-3 pb-[calc(var(--sab)+1rem)] shadow-2xl dark:bg-[#071027]">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
              <div className="grid grid-cols-3 gap-2">
                {nav.filter((n) => !n.mobile).map((n) => (
                  <NavLink key={n.to} to={n.to} className={({ isActive: a }) => `flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-xs font-semibold transition ${a ? 'bg-gradient-to-br from-brand-600 to-sky-500 text-white' : 'bg-slate-100 text-slate-700 active:bg-slate-200 dark:bg-white/5 dark:text-blue-100'}`}>
                    <Icon d={n.icon} className="h-6 w-6" />
                    {n.label}
                  </NavLink>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {searchOpen && (
          <Suspense key="search" fallback={null}>
            <SearchDialog onClose={closeSearch} />
          </Suspense>
        )}
      </AnimatePresence>
      <Assistant />
    </div>
  );
}
