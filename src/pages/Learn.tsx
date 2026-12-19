import { Link } from 'react-router-dom';
import { CHAPTERS } from '../content';
import { TRACKS, type TrackId } from '../content/types';
import { useLabs, useQuiz, useStatus } from '../lib/progress';
import { INTERACTIVES, TYPE_NAMES } from '../interactives/registry';

export default function Learn() {
  const [status] = useStatus();
  const [quiz] = useQuiz();
  const [labs] = useLabs();
  return (
    <div>
      <h1 className="text-2xl font-bold">Curriculum</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">22 chapters, 12 weeks, about 5 hours a week. Each chapter: interactives, a quiz and a lab on your own work.</p>
      {(Object.keys(TRACKS) as TrackId[]).map((t) => (
        <section key={t} className="mt-8">
          <div className="mb-3">
            <h2 className="text-lg font-semibold">Track {t}: {TRACKS[t].name}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{TRACKS[t].weeks}. {TRACKS[t].blurb}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {CHAPTERS.filter((c) => c.track === t).map((c) => {
              const st = status[c.id] ?? 'not-started';
              const types = [...new Set(c.blocks.flatMap((b) => (b.type === 'interactive' ? [INTERACTIVES[b.id].type] : [])))];
              return (
                <Link key={c.id} to={`/learn/${c.id}`} className="card group block transition hover:border-brand-500">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-brand-600">{c.id.toUpperCase()} · Week {c.week}</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${st === 'done' ? 'bg-emerald-500' : st === 'in-progress' ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600'}`} aria-label={st} />
                  </div>
                  <h3 className="mt-1 font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-100">{c.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{c.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {types.map((ty) => <span key={ty} className="chip !text-[10px]">{TYPE_NAMES[ty]}</span>)}
                    {quiz[c.id] && <span className="chip !bg-emerald-100 !text-[10px] !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">Quiz {quiz[c.id].best}/{quiz[c.id].total}</span>}
                    {labs[c.id]?.done && <span className="chip !bg-emerald-100 !text-[10px] !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200">Lab done</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
