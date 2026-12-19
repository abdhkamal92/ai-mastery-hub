import { useEffect, useMemo, useState } from 'react';
import { useStored } from '../lib/store';

interface Item { title: string; link: string; summary: string; date: string; source: string; platform: string; topics: string[] }
interface Feed { updatedAt: string | null; sources: { source: string; ok: boolean; count?: number; error?: string }[]; items: Item[] }

const PLATFORMS: Record<string, string> = { all: 'All', anthropic: 'Anthropic / Claude', openai: 'OpenAI', google: 'Google / Gemini', microsoft: 'Microsoft', mcp: 'MCP', research: 'Research', general: 'Analysis' };
const TOPICS = ['model', 'release', 'agents', 'pricing', 'security', 'deprecation', 'research'];
const OFFICIAL = [
  { label: 'Anthropic news', url: 'https://www.anthropic.com/news' },
  { label: 'Claude release notes', url: 'https://docs.anthropic.com/en/release-notes/overview' },
  { label: 'ChatGPT release notes', url: 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes' },
  { label: 'Gemini API changelog', url: 'https://ai.google.dev/gemini-api/docs/changelog' },
  { label: 'Gemini app updates', url: 'https://gemini.google/release-notes/' },
  { label: 'Microsoft 365 Copilot release notes', url: 'https://learn.microsoft.com/en-us/copilot/microsoft-365/release-notes' },
];

export default function News() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [err, setErr] = useState('');
  const [platform, setPlatform] = useState('all');
  const [topic, setTopic] = useState('');
  const [q, setQ] = useState('');
  const [saved, setSaved] = useStored<string[]>('news-saved', []);
  const [onlySaved, setOnlySaved] = useState(false);
  useEffect(() => {
    fetch(`./news.json?t=${Date.now()}`).then((r) => r.json()).then(setFeed).catch((e) => setErr(String(e)));
  }, []);
  const items = useMemo(() => (feed?.items ?? []).filter((i) =>
    (platform === 'all' || i.platform === platform) && (!topic || i.topics.includes(topic)) && (!onlySaved || saved.includes(i.link)) &&
    (i.title + ' ' + i.summary).toLowerCase().includes(q.toLowerCase())), [feed, platform, topic, q, onlySaved, saved]);
  const stale = feed?.updatedAt ? (Date.now() - Date.parse(feed.updatedAt)) / 864e5 > 3 : true;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">News</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          New models, releases and platform changes from official feeds, refreshed daily by a free GitHub Action.{' '}
          {feed?.updatedAt ? `Last update ${new Date(feed.updatedAt).toLocaleString()}.` : 'Not fetched yet.'}
        </p>
        {stale && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">The feed is more than 3 days old or has not run yet. Check the "News feed" workflow in GitHub Actions.</p>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(PLATFORMS).map(([k, l]) => <button key={k} onClick={() => setPlatform(k)} className={`chip ${platform === k ? '!bg-brand-600 !text-white' : ''}`}>{l}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-slate-500">Topic:</span>
        <button onClick={() => setTopic('')} className={`chip ${!topic ? '!bg-slate-800 !text-white' : ''}`}>any</button>
        {TOPICS.map((t) => <button key={t} onClick={() => setTopic(t === topic ? '' : t)} className={`chip ${topic === t ? '!bg-slate-800 !text-white' : ''}`}>{t}</button>)}
        <label className="ml-2 flex items-center gap-1 text-xs"><input type="checkbox" checked={onlySaved} onChange={(e) => setOnlySaved(e.target.checked)} />saved only</label>
      </div>
      <input aria-label="Search news" className="input" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.link} className="card !p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <a href={i.link} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">{i.title}</a>
                <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                  <span>{i.source}</span><span>·</span><span>{new Date(i.date).toLocaleDateString()}</span>
                  {i.topics.map((t) => <span key={t} className="chip !text-[10px]">{t}</span>)}
                </div>
                {i.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{i.summary}</p>}
              </div>
              <button aria-label={saved.includes(i.link) ? 'Unsave' : 'Save'} className={`text-lg ${saved.includes(i.link) ? 'text-amber-500' : 'text-slate-300'}`} onClick={() => setSaved(saved.includes(i.link) ? saved.filter((s) => s !== i.link) : [...saved, i.link])}>★</button>
            </div>
          </li>
        ))}
        {feed && !items.length && <li className="card text-sm text-slate-500">Nothing matches these filters.</li>}
      </ul>
      <section className="card">
        <h2 className="mb-2 font-semibold">Official pages without feeds</h2>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">{OFFICIAL.map((o) => <li key={o.url}><a className="text-brand-600 underline dark:text-brand-100" href={o.url} target="_blank" rel="noopener noreferrer">{o.label}</a></li>)}</ul>
        {feed && feed.sources.length > 0 && (
          <details className="mt-3"><summary className="cursor-pointer text-xs">Feed health</summary>
            <ul className="mt-1 text-xs">{feed.sources.map((s) => <li key={s.source}>{s.ok ? '✓' : '✕'} {s.source} {s.ok ? `(${s.count})` : s.error}</li>)}</ul>
          </details>
        )}
      </section>
    </div>
  );
}
