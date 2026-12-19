import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { useNewsFeed, usePullToRefresh } from '../lib/newsFeed';
import RefreshButton, { PullIndicator } from './RefreshButton';
import { kindOf, timeAgo, topTrending } from '../lib/trending';

const KIND_LABEL = { paper: 'Paper', release: 'Release', vendor: 'Vendor update', article: 'Article' } as const;

/** Top 4 stories people are talking about, for the Home page. */
export default function TrendingNews() {
  const { feed, error, loading, refresh } = useNewsFeed();
  const pull = usePullToRefresh(refresh);
  const top = useMemo(() => topTrending(feed?.items ?? [], 4), [feed]);
  return (
    <section aria-labelledby="trending-h">
      <PullIndicator pull={pull} loading={loading && pull > 0} />
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 id="trending-h" className="flex items-center gap-2 text-lg font-bold">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" /></span>
            Trending in AI
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Ranked by freshness and how many sources cover it{feed?.updatedAt ? ` · updated ${timeAgo(feed.updatedAt)}` : ''}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1"><RefreshButton loading={loading} onClick={() => void refresh()} />
        <Link to="/news" className="shrink-0 whitespace-nowrap text-sm font-semibold text-brand-600 hover:underline dark:text-sky-300">All news →</Link></div>
      </div>
      {error && <p className="card text-sm text-rose-600">Could not load news: {error}</p>}
      {!feed && !error && <div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-36 animate-pulse !bg-slate-100 dark:!bg-white/5" />)}</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        {top.map((n, i) => (
          <motion.article key={n.link} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="card card-hover relative flex flex-col overflow-hidden !p-4">
            <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand-600 to-cyan-400" />
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">
              <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-white">#{i + 1}</span>
              {KIND_LABEL[kindOf(n)]} · {n.source}
            </div>
            <h3 className="mt-1.5 font-semibold leading-snug">{n.title}</h3>
            {n.summary && <p className="mt-1 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">{n.summary}</p>}
            <div className="mt-auto flex items-center justify-between pt-3">
              <span className="text-xs text-slate-500">{timeAgo(n.date)}</span>
              <a href={n.link} target="_blank" rel="noopener noreferrer" className="btn-primary !px-3 !py-1.5 text-xs">Open ↗</a>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
