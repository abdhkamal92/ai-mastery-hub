import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePlan, useProgress } from '../lib/usePlan';
import { nextItem } from '../lib/plan';
import { todayIso } from '../lib/srs';
import { useSettings } from '../lib/settings';
import NeuralField from '../components/NeuralField';
import { Ring } from '../components/Fx';
import { ChapterGlyph } from '../components/Illustrations';
import TrendingNews from '../components/TrendingNews';

export default function Home() {
  const items = usePlan();
  const [s, setS] = useSettings();
  const nx = nextItem(items);
  const { overall: pct } = useProgress();
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_120%_at_0%_100%,#000208_0%,#06123d_35%,#1035b8_70%,#2f8cff_100%)] p-6 text-white shadow-[0_30px_60px_-30px_rgba(16,53,184,.8)] sm:p-8">
        <NeuralField className="absolute inset-0 h-full w-full" />
        <div className="relative">
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Design AI systems.{' '}
            <span className="animate-shimmer bg-gradient-to-r from-sky-200 via-white to-cyan-200 bg-[length:200%_auto] bg-clip-text text-transparent">Use every platform like an expert.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-3 max-w-xl text-sm text-blue-100 sm:text-base">Tokens, context, memory, agents, MCP, skills and evals, with a lab on your real work in every chapter.</motion.p>
          {!s.startDate && (
            <button className="btn mt-4 border border-white/30 bg-white/10 text-white hover:bg-white/20" onClick={() => setS({ startDate: todayIso() })}>Start the 12-week plan today</button>
          )}
        </div>
      </section>

      {nx && (
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card relative flex items-center gap-4 overflow-hidden">
          <div className="relative grid shrink-0 place-items-center"><Ring pct={pct} size={64} /><span className="absolute text-sm font-extrabold">{pct}%</span></div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-sky-300">Continue · {nx.chapter.id.toUpperCase()}</div>
            <h2 className="truncate font-semibold">{nx.chapter.title}</h2>
            <p className="line-clamp-1 text-sm text-slate-600 dark:text-slate-400">{nx.chapter.summary}</p>
          </div>
          <div className="hidden sm:block"><ChapterGlyph id={nx.chapter.id} title={nx.chapter.title} /></div>
          <Link to={`/learn/${nx.chapter.id}`} className="btn-primary shine shrink-0">Go</Link>
        </motion.section>
      )}

      <TrendingNews />
    </div>
  );
}
