import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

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
  return (
    <div className="flex min-h-full">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-5 lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-2 px-2">
          <img src="./favicon.svg" alt="" className="h-8 w-8" />
          <div>
            <div className="text-sm font-bold">AI Mastery Hub</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Architect · Operator · Multiplier</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              <Icon d={n.icon} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <p className="px-2 text-[11px] leading-4 text-slate-500 dark:text-slate-400">Platform facts are dated snapshots. Check the News page for changes.</p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-2">
            <img src="./favicon.svg" alt="" className="h-7 w-7" />
            <span className="text-sm font-bold">AI Mastery Hub</span>
          </div>
          <div className="flex gap-3 text-sm">
            <NavLink to="/library" className="text-slate-600 dark:text-slate-300">Library</NavLink>
            <NavLink to="/news" className="text-slate-600 dark:text-slate-300">News</NavLink>
            <NavLink to="/settings" className="text-slate-600 dark:text-slate-300">Settings</NavLink>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          {children}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden dark:border-slate-800 dark:bg-slate-900" aria-label="Mobile">
          {NAV.filter((n) => n.mobile).map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-brand-600 dark:text-brand-100' : 'text-slate-600 dark:text-slate-400'}`}
            >
              <Icon d={n.icon} />
              {n.label.replace('Document chat', 'Chat')}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
