export default function RefreshButton({ loading, onClick, label = 'Refresh news' }: { loading: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={loading} className="grid h-9 w-9 place-items-center rounded-full text-brand-600 transition hover:bg-brand-50 disabled:opacity-60 dark:text-sky-300 dark:hover:bg-white/10">
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </svg>
    </button>
  );
}

/** The indicator shown while pulling down. */
export function PullIndicator({ pull, loading }: { pull: number; loading: boolean }) {
  if (!pull && !loading) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center" style={{ top: `calc(var(--sat, 0px) + 64px + ${Math.round(pull * 36)}px)` }} aria-hidden>
      <div className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-lg ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-white/10">
        <svg viewBox="0 0 24 24" className={`h-5 w-5 text-brand-600 ${loading ? 'animate-spin' : ''}`} style={loading ? undefined : { transform: `rotate(${pull * 300}deg)` }} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
      </div>
    </div>
  );
}
