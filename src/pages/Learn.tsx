import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { CHAPTERS } from '../content';
import { TRACKS, type TrackId } from '../content/types';
import { CRASH_MAP } from '../content/topics';
import { useLabs, useQuiz, useStatus } from '../lib/progress';
import { usePlan, useProgress } from '../lib/usePlan';
import { nextItem } from '../lib/plan';
import { INTERACTIVES } from '../interactives/registry';
import { ChapterGlyph, PathArt, TrackArt } from '../components/Illustrations';
import { Stagger, item } from '../components/Fx';

const LEARN: Record<TrackId, string[]> = {
  A: ['How an LLM call, tokens and context windows really work', 'Context engineering, memory and token budgets', 'Tools, RAG, agents, harnesses, MCP, skills and plugins', 'Evals, security, cost and latency trade-offs'],
  B: ['Expert use of Claude, ChatGPT, Gemini and Notebook, and Microsoft 365 Copilot', 'Coding agents (Claude Code, Codex, Gemini CLI) on real tasks', 'A routing card: which platform for which job'],
  C: ['An AI playbook for your engineering team', 'Teaching AI, and AI-aware assignments', 'Unit economics for an AI feature in a startup'],
};

export default function Learn() {
  const [status] = useStatus();
  const [quiz] = useQuiz();
  const [labs] = useLabs();
  const plan = usePlan();
  const { overall: pct } = useProgress();
  const nx = nextItem(plan);
  const [showMap, setShowMap] = useState(false);
  const nInteractive = Object.keys(INTERACTIVES).length;
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_100%,#000208_0%,#06123d_40%,#1035b8_80%,#2f8cff_100%)] p-5 text-white shadow-[0_30px_60px_-30px_rgba(16,53,184,.8)] sm:p-7">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_1.1fr]">
          <div>
            <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-extrabold tracking-tight sm:text-4xl">AI Academy</motion.h1>
            <p className="mt-2 text-sm text-blue-100">22 chapters in 3 tracks, {nInteractive} interactives, a quiz and a hands-on lab in every chapter. About 5 hours a week for 12 weeks.</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="text-4xl font-extrabold">{pct}%</div>
              <div className="text-xs text-blue-200">of the path done</div>
            </div>
            {nx && <Link to={`/learn/${nx.chapter.id}`} className="btn shine mt-4 bg-white font-semibold text-brand-700 hover:bg-blue-50">Continue: {nx.chapter.id.toUpperCase()} {nx.chapter.title} →</Link>}
          </div>
          <div className="h-40 sm:h-48"><PathArt pct={pct} /></div>
        </div>
      </section>

      {(Object.keys(TRACKS) as TrackId[]).map((t) => {
        const chs = CHAPTERS.filter((c) => c.track === t);
        const done = chs.filter((c) => status[c.id] === 'done').length;
        return (
          <section key={t} aria-labelledby={`track-${t}`}>
            <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#040b1f] via-[#0b1f5c] to-brand-700 text-white shadow-[0_20px_50px_-25px_rgba(16,53,184,.9)]">
              <div className="grid md:grid-cols-[1.1fr_1fr]">
                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">Track {t} · {TRACKS[t].weeks} · {done}/{chs.length} done</div>
                  <h2 id={`track-${t}`} className="mt-1 text-2xl font-bold">{TRACKS[t].name}</h2>
                  <p className="mt-1 text-sm text-blue-100">{TRACKS[t].blurb}</p>
                  <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-sky-300">You will learn</div>
                  <ul className="mt-1 space-y-1 text-sm text-blue-50">
                    {LEARN[t].map((l) => <li key={l} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" />{l}</li>)}
                  </ul>
                </div>
                <div className="h-44 border-t border-white/10 bg-white/[.03] md:h-auto md:border-l md:border-t-0"><TrackArt track={t} /></div>
              </div>
            </motion.div>
            <Stagger className="mt-3 grid gap-3 sm:grid-cols-2">
              {chs.map((c) => {
                const st = status[c.id] ?? 'not-started';
                const n = c.blocks.filter((b) => b.type === 'interactive').length;
                return (
                  <motion.div key={c.id} variants={item}>
                    <Link to={`/learn/${c.id}`} className="card card-hover shine group flex h-full gap-3 !p-4">
                      <ChapterGlyph id={c.id} title={c.title} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-brand-600 dark:text-sky-300">{c.id.toUpperCase()} · Week {c.week} · {c.minutes} min · {n} interactive{n === 1 ? '' : 's'}</span>
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${st === 'done' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : st === 'in-progress' ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b]' : 'bg-slate-300 dark:bg-slate-600'}`} aria-label={st} />
                        </div>
                        <h3 className="mt-0.5 font-semibold leading-snug group-hover:text-brand-700 dark:group-hover:text-sky-200">{c.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{c.summary}</p>
                        {(quiz[c.id] || labs[c.id]?.done) && (
                          <div className="mt-2 flex gap-1">
                            {quiz[c.id] && <span className="chip !bg-emerald-100 !text-[10px] !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">Quiz {quiz[c.id].best}/{quiz[c.id].total}</span>}
                            {labs[c.id]?.done && <span className="chip !bg-emerald-100 !text-[10px] !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">Lab done</span>}
                          </div>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </Stagger>
          </section>
        );
      })}

      <section className="card">
        <button className="text-sm font-semibold text-brand-700 dark:text-sky-300" onClick={() => setShowMap(!showMap)} aria-expanded={showMap}>{showMap ? '▾' : '▸'} Where your crash-course PDF is covered</button>
        {showMap && (
          <table className="mt-2 w-full text-sm">
            <tbody>
              {CRASH_MAP.map((m) => (
                <tr key={m.module} className="border-t border-slate-200/70 dark:border-white/10">
                  <td className="py-1.5 pr-2 font-mono text-xs text-brand-700 dark:text-sky-300">{m.module}</td>
                  <td className="py-1.5 pr-2">{m.title}</td>
                  <td className="py-1.5 text-right">{m.chapters.map((c) => <Link key={c} to={`/learn/${c}`} className="chip ml-1 hover:!bg-brand-600 hover:!text-white">{c.toUpperCase()}</Link>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
