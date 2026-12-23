import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useStored } from '../lib/store';
import { useSettings } from '../lib/settings';
import { NEWS_SOURCES } from '../content/newsSources';
import { useNewsFeed, usePullToRefresh } from '../lib/newsFeed';
import { migrateSaved, toggleSaved } from '../lib/savedNews';
import RefreshButton, { PullIndicator } from '../components/RefreshButton';
import { kindOf, rankTrending, timeAgo, type NewsItem, type NewsKind } from '../lib/trending';

type Tab = 'trending' | NewsKind | 'saved';
const TABS: { id: Tab; label: string }[] = [
  { id: 'trending', label: 'Trending' },
  { id: 'vendor', label: 'Vendor updates' },
  { id: 'paper', label: 'Papers' },
  { id: 'article', label: 'Articles' },
  { id: 'release', label: 'Releases' },
  { id: 'saved', label: 'Saved' },
];
const VENDORS: Record<string, string> = { all: 'All', anthropic: 'Claude', openai: 'OpenAI', google: 'Google' };
const OFFICIAL = [
  { label: 'Anthropic news', url: 'https://www.anthropic.com/news' },
  { label: 'Claude release notes', url: 'https://docs.anthropic.com/en/release-notes/overview' },
  { label: 'ChatGPT release notes', url: 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes' },
  { label: 'Gemini API changelog', url: 'https://ai.google.dev/gemini-api/docs/changelog' },
  { label: 'Gemini app updates', url: 'https://gemini.google/release-notes/' },
  { label: 'Microsoft 365 Copilot release notes', url: 'https://learn.microsoft.com/en-us/copilot/microsoft-365/release-notes' },
];

export default function News() {
  const [settings, setSettings] = useSettings();
  if (!settings.newsEnabled) {
    return (
      <div className="card mx-auto max-w-md space-y-3 text-center">
        <h1 className="text-xl font-bold">AI News is turned off</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">The app is not downloading any news. Turn it on to follow {NEWS_SOURCES.length} official and expert sources.</p>
        <button className="btn-primary" onClick={() => setSettings({ newsEnabled: true })}>Turn news on</button>
      </div>
    );
  }
  return <NewsFeedView />;
}

function NewsFeedView() {
  const { feed, error, loading, refresh } = useNewsFeed();
  const pull = usePullToRefresh(refresh);
  const [tab, setTab] = useStored<Tab>('news-tab', 'trending');
  const [vendor, setVendor] = useState('all');
  const [q, setQ] = useState('');
  const [legacy, setLegacy] = useStored<string[]>('news-saved', []);
  const [savedItems, setSavedItems] = useStored<NewsItem[]>('news-saved-items', []);
  const all = feed?.items ?? [];
  useEffect(() => {
    if (!legacy.length || !feed) return;
    setSavedItems((prev) => migrateSaved(legacy, feed.items, prev));
    setLegacy([]);
  }, [legacy, feed, setSavedItems, setLegacy]);
  const savedLinks = useMemo(() => new Set(savedItems.map((s) => s.link)), [savedItems]);
  const isSaved = (i: NewsItem) => savedLinks.has(i.link);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const i of all) c[kindOf(i)] = (c[kindOf(i)] ?? 0) + 1;
    return c;
  }, [all]);
  const ranked = useMemo(() => rankTrending(all), [all]);
  const items = useMemo(() => {
    const ql = q.toLowerCase();
    const match = (i: NewsItem) => !ql || (i.title + ' ' + i.summary + ' ' + i.source).toLowerCase().includes(ql);
    if (tab === 'saved') return savedItems.filter(match);
    let list: NewsItem[] = all.filter(match);
    if (tab === 'trending') {
      const ok = new Set(list);
      list = ranked.slice(0, 30).filter((i) => ok.has(i));
    } else list = list.filter((i) => kindOf(i) === tab);
    if ((tab === 'vendor' || tab === 'release') && vendor !== 'all') list = list.filter((i) => i.platform === vendor);
    return list;
  }, [all, ranked, tab, vendor, q, savedItems]);
  return (
    <div className="space-y-4">
      <PullIndicator pull={pull} loading={loading && pull > 0} />
      <div className="flex items-start justify-between gap-3"><div>
        <h1 className="text-2xl font-extrabold tracking-tight">AI News</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Vendor updates, papers, articles and releases from {NEWS_SOURCES.length} RSS and Atom sources{Capacitor.isNativePlatform() ? ', read directly by the app' : ', from a daily snapshot'}. {feed?.updatedAt ? `Updated ${timeAgo(feed.updatedAt)}.` : ''} The last update is kept for offline reading.</p>
      </div><RefreshButton loading={loading} onClick={() => void refresh()} /></div>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`relative isolate rounded-xl px-3 py-2 text-sm font-semibold transition ${tab === t.id ? 'text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              {tab === t.id && <motion.span layoutId="news-tab" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-brand-700 to-sky-500 shadow" transition={{ type: 'spring', stiffness: 450, damping: 34 }} />}
              {t.label}{t.id !== 'trending' && t.id !== 'saved' && counts[t.id] ? <span className="ml-1 opacity-70">{counts[t.id]}</span> : t.id === 'saved' && savedItems.length ? <span className="ml-1 opacity-70">{savedItems.length}</span> : null}
            </button>
          ))}
        </div>
      </div>
      {(tab === 'vendor' || tab === 'release') && (
        <div className="flex flex-wrap gap-1.5">{Object.entries(VENDORS).map(([k, l]) => <button key={k} onClick={() => setVendor(k)} className={`chip ${vendor === k ? '!bg-brand-600 !text-white' : ''}`}>{l}</button>)}</div>
      )}
      <input aria-label="Search news" className="input" placeholder="Search news…" value={q} onChange={(e) => setQ(e.target.value)} />
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {!feed && !error && <p className="text-sm text-slate-500">Loading…</p>}
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.link} className="card card-hover !p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">{i.source}{i.date ? ` · ${timeAgo(i.date)}` : ""}{i.upvotes ? ` · ▲ ${i.upvotes}` : ''}</div>
                <a href={i.link} target="_blank" rel="noopener noreferrer" className="mt-0.5 block font-semibold leading-snug hover:underline">{i.title}</a>
                {i.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{i.summary}</p>}
              </div>
              <button aria-label={isSaved(i) ? 'Unsave' : 'Save'} aria-pressed={isSaved(i)} className={`p-1 text-xl ${isSaved(i) ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'}`} onClick={() => setSavedItems((prev) => toggleSaved(prev, i))}>★</button>
            </div>
          </li>
        ))}
        {feed && !items.length && <li className="card text-sm text-slate-500">{tab === 'saved' ? 'Tap ★ on any story to keep it here, even after it leaves the daily feed.' : tab === 'paper' ? 'No papers yet. arXiv publishes on weekdays; the feed fills on the next weekday run.' : 'Nothing here yet.'}</li>}
      </ul>
      <section className="card">
        <h2 className="mb-2 font-semibold">Official pages without feeds</h2>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">{OFFICIAL.map((o) => <li key={o.url}><a className="text-brand-600 underline dark:text-sky-300" href={o.url} target="_blank" rel="noopener noreferrer">{o.label}</a></li>)}</ul>
        {feed && feed.sources.length > 0 && (
          <details className="mt-3"><summary className="cursor-pointer text-xs">Feed health</summary>
            <ul className="mt-1 text-xs">{feed.sources.map((s) => <li key={s.source}>{s.ok ? '✓' : '✕'} {s.source} {s.ok ? `(${s.count})` : s.error}</li>)}</ul>
          </details>
        )}
      </section>
    </div>
  );
}
