import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import Assistant from './Assistant';

const NAV = [
  { to: '/', label: 'Home', icon: 'M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z', mobile: true },
  { to: '/learn', label: 'Learn', icon: 'M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2zM4 5v16', mobile: true },
  { to: '/lab', label: 'Prompt lab', icon: 'M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12', mobile: false },
  { to: '/progress', label: 'Progress', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2', mobile: true },
  { to: '/flashcards', label: 'Flashcards', icon: 'M4 6h13v12H4zM7 3h13v12', mobile: true },
  { to: '/glossary', label: 'Glossary', icon: 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5', mobile: false },
  { to: '/notes', label: 'Notes', icon: 'M5 3h10l4 4v14H5zM9 12h6M9 16h6', mobile: false },
  { to: '/library', label: 'Library', icon: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 15-4-1z', mobile: false },
  { to: '/chat', label: 'Document chat', icon: 'M4 5h16v11H8l-4 4z', mobile: true },
  { to: '/news', label: 'News', icon: 'M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7 9h7M7 13h7', mobile: false },
  { to: '/settings', label: 'Settings', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1V5h-4v2l-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h4v-2l2-1 2 1 2-4-2-1z', mobile: false },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const loc = useLocation();
  // Block body on purpose: newer Chromium returns a Promise from scrollTo, and an effect
  // that returns anything but a cleanup function crashes React on the next navigation.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  const isActive = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to));
  return (
    <div className="flex min-h-full">
      <div className="aurora" aria-hidden><span /><span /><span /></div>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>
      <aside className="glass sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r px-3 py-5 lg:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <img src="./favicon.svg" alt="" className="h-9 w-9 animate-float drop-shadow-[0_6px_14px_rgba(37,99,235,.5)]" />
          <div>
            <div className="text-sm font-bold">AI Mastery Hub</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Architect · Operator · Multiplier</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
          {NAV.map((n) => {
            const active = isActive(n.to);
            return (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={`relative isolate flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${active ? 'text-white' : 'text-slate-700 hover:bg-brand-50 dark:text-slate-300 dark:hover:bg-white/5'}`}>
                {active && <motion.span layoutId="side-pill" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-brand-600 to-sky-500 shadow-[0_8px_20px_-8px_rgba(37,99,235,.8)]" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <Icon d={n.icon} />
                {n.label}
              </NavLink>
            );
          })}
        </nav>
        <p className="px-2 text-[11px] leading-4 text-slate-500 dark:text-slate-400">Platform facts are dated snapshots. Check the News page for changes.</p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <img src="./favicon.svg" alt="" className="h-7 w-7 drop-shadow-[0_4px_10px_rgba(37,99,235,.5)]" />
            <span className="text-sm font-bold">AI Mastery Hub</span>
          </div>
          <div className="flex gap-3 text-sm">
            <NavLink to="/library" className={({ isActive: a }) => (a ? 'font-semibold text-brand-600 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300')}>Library</NavLink>
            <NavLink to="/news" className={({ isActive: a }) => (a ? 'font-semibold text-brand-600 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300')}>News</NavLink>
            <NavLink to="/settings" className={({ isActive: a }) => (a ? 'font-semibold text-brand-600 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300')}>Settings</NavLink>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut' }}>
            {children}
          </motion.div>
        </main>
        <nav className="glass fixed inset-x-2 bottom-2 z-20 grid grid-cols-5 rounded-2xl border pb-[env(safe-area-inset-bottom)] shadow-[0_10px_30px_-10px_rgba(30,64,175,.45)] lg:hidden" aria-label="Mobile">
          {NAV.filter((n) => n.mobile).map((n) => {
            const active = isActive(n.to);
            return (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={`relative isolate flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? 'text-brand-700 dark:text-sky-200' : 'text-slate-600 dark:text-slate-400'}`}>
                {active && <motion.span layoutId="tab-pill" className="absolute inset-1 -z-10 rounded-xl bg-brand-500/15 ring-1 ring-brand-500/30 dark:bg-sky-400/15" transition={{ type: 'spring', stiffness: 450, damping: 34 }} />}
                <Icon d={n.icon} />
                {n.label.replace('Document chat', 'Chat')}
              </NavLink>
            );
          })}
        </nav>
      </div>
      <Assistant />
    </div>
  );
}
