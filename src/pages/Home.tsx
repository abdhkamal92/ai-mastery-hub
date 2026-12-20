import { motion } from 'framer-motion';
import { todayIso } from '../lib/srs';
import { useSettings } from '../lib/settings';
import NeuralField from '../components/NeuralField';
import TrendingNews from '../components/TrendingNews';
import Dashboard from '../components/Dashboard';

export default function Home() {
  const [s, setS] = useSettings();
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
            <button className="btn mt-4 border border-white/30 bg-white/10 text-white hover:bg-white/20" onClick={() => setS({ startDate: todayIso() })}>Start my study plan today</button>
          )}
        </div>
      </section>

      <Dashboard />

      <TrendingNews />
    </div>
  );
}
