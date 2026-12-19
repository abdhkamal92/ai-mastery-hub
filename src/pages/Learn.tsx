import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { CHAPTERS } from '../content';
import { TRACKS, type TrackId } from '../content/types';
import { CRASH_MAP, TOPICS } from '../content/topics';
import { useLabs, useQuiz, useStatus } from '../lib/progress';
import { INTERACTIVES, TYPE_NAMES } from '../interactives/registry';
import { Stagger, item } from '../components/Fx';

const TRACK_G: Record<TrackId, string> = { A: 'from-brand-600 to-sky-500', B: 'from-sky-500 to-cyan-400', C: 'from-violet-500 to-brand-500' };

export default function Learn() {
  const [status] = useStatus();
  const [quiz] = useQuiz();
  const [labs] = useLabs();
  const [topic, setTopic] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const hits = new Set(topic ? TOPICS.find((t) => t.topic === topic)?.chapters : []);
  const nInteractive = Object.keys(INTERACTIVES).length;
  return (
    <div>
      <motion.h1 initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-extrabold tracking-tight"><span className="text-gradient animate-shimmer">Curriculum</span></motion.h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">22 chapters, {nInteractive} interactives, 12 weeks at about 5 hours a week. Every chapter has a quiz and a lab on your own work.</p>

      <section className="card mt-5" id="topics">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Find a topic</h2>
          {topic && <button className="text-xs text-brand-600 underline dark:text-sky-300" onClick={() => setTopic(null)}>Clear</button>}
        </div>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Tap a topic to light up the chapters that teach it.</p>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button key={t.topic} onClick={() => setTopic(topic === t.topic ? null : t.topic)} className={`chip transition ${topic === t.topic ? '!bg-gradient-to-r !from-brand-600 !to-sky-500 !text-white shadow-md' : 'hover:!bg-brand-100 dark:hover:!bg-white/10'}`}>
              {t.topic} <span className="ml-1 opacity-60">{t.chapters.map((c) => c.toUpperCase()).join(' ')}</span>
            </button>
          ))}
        </div>
        <button className="mt-4 text-sm font-medium text-brand-700 dark:text-sky-300" onClick={() => setShowMap(!showMap)} aria-expanded={showMap}>{showMap ? '▾' : '▸'} Where your crash-course PDF is covered</button>
        {showMap && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2 overflow-hidden">
            <table className="w-full text-sm">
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
          </motion.div>
        )}
      </section>

      {(Object.keys(TRACKS) as TrackId[]).map((t) => (
        <section key={t} className="mt-8">
          <div className="mb-3 flex items-end gap-3">
            <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${TRACK_G[t]} text-lg font-bold text-white shadow-lg`}>{t}</span>
            <div>
              <h2 className="text-lg font-semibold">{TRACKS[t].name}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{TRACKS[t].weeks}. {TRACKS[t].blurb}</p>
            </div>
          </div>
          <Stagger className="grid gap-3 sm:grid-cols-2">
            {CHAPTERS.filter((c) => c.track === t).map((c) => {
              const st = status[c.id] ?? 'not-started';
              const types = [...new Set(c.blocks.flatMap((b) => (b.type === 'interactive' ? [INTERACTIVES[b.id].type] : [])))];
              const n = c.blocks.filter((b) => b.type === 'interactive').length;
              const dim = topic && !hits.has(c.id);
              const lit = topic && hits.has(c.id);
              return (
                <motion.div key={c.id} variants={item} animate={{ opacity: dim ? 0.35 : 1, scale: lit ? 1.015 : 1 }}>
                  <Link to={`/learn/${c.id}`} className={`card card-hover shine group relative block h-full overflow-hidden ${lit ? '!border-brand-500 shadow-[0_0_0_3px_rgba(59,130,246,.25)]' : ''}`}>
                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${TRACK_G[t]} opacity-70 transition group-hover:opacity-100`} />
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-brand-600 dark:text-sky-300">{c.id.toUpperCase()} · Week {c.week} · {c.minutes} min</span>
                      <span className={`h-2.5 w-2.5 rounded-full ${st === 'done' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : st === 'in-progress' ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b]' : 'bg-slate-300 dark:bg-slate-600'}`} aria-label={st} />
                    </div>
                    <h3 className="mt-1 font-semibold group-hover:text-brand-700 dark:group-hover:text-sky-200">{c.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{c.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      <span className="chip !text-[10px]">{n} interactive{n === 1 ? '' : 's'}</span>
                      {types.map((ty) => <span key={ty} className="chip !text-[10px]">{TYPE_NAMES[ty]}</span>)}
                      {quiz[c.id] && <span className="chip !bg-emerald-100 !text-[10px] !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">Quiz {quiz[c.id].best}/{quiz[c.id].total}</span>}
                      {labs[c.id]?.done && <span className="chip !bg-emerald-100 !text-[10px] !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">Lab done</span>}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </Stagger>
        </section>
      ))}
    </div>
  );
}
