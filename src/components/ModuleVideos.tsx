import { lazy, Suspense, useEffect, useState } from 'react';
import type { InteractiveId } from '../content/types';
import { Interactive, INTERACTIVES } from '../interactives/registry';
import type { VideoActivities } from '../lib/mg';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/store';
import { fmtClock } from '../lib/mg';
import { VIDEO_MANIFEST, loadScript, videoLang, videosForModule } from '../lib/videos';
import OpenIn from './OpenIn';
import Quiz from './Quiz';
import { useWatched } from './VideoLesson';

const MotionLesson = lazy(() => import('./MotionLesson'));

/** A module's video playlist: 1–3 motion-graphics videos, each with its own practice pack. */
export default function ModuleVideos({ moduleId, onAllWatched }: { moduleId: string; onAllWatched?: () => void }) {
  const [{ lessonLang: lang }] = useSettings();
  const list = videosForModule(moduleId, lang);
  const [watched, setWatched] = useWatched();
  const [sel, setSel] = useStored<Record<string, string>>('video-sel', {});
  const firstOpen = list.find((v) => !watched[v.id]) ?? list[0];
  const cur = list.find((v) => v.id === sel[moduleId]) ?? firstOpen;
  const [acts, setActs] = useState<VideoActivities | null>(null);

  useEffect(() => {
    let live = true;
    setActs(null);
    void loadScript(cur.id).then((v) => {
      if (live) setActs(v?.activities ?? null);
    });
    return () => {
      live = false;
    };
  }, [cur.id]);

  const onWatched = () => {
    const done = list.every((v) => v.id === cur.id || watched[v.id]);
    if (done) {
      if (!watched[moduleId]) setWatched((w) => ({ ...w, [moduleId]: new Date().toISOString().slice(0, 10) }));
      onAllWatched?.();
    }
  };

  return (
    <section className="mb-6">
      {list.length > 1 && (
        <div className="mb-3 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))]" role="tablist" aria-label="Videos in this module">
          {list.map((v, i) => {
            const on = v.id === cur.id;
            return (
              <button
                key={v.id}
                role="tab"
                aria-selected={on}
                onClick={() => setSel({ ...sel, [moduleId]: v.id })}
                className={`flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition ${on ? 'bg-gradient-to-br from-[#0b2a7a] to-brand-600 text-white ring-transparent shadow-lg' : 'bg-white ring-slate-200 hover:ring-brand-400 dark:bg-slate-900 dark:ring-slate-700'}`}
              >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${on ? 'bg-white/20' : 'bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-sky-300'}`}>{watched[v.id] ? '✓' : i + 1}</span>
                <span className="min-w-0">
                  <span dir={videoLang(v.id, lang) === 'ar' ? 'rtl' : undefined} className="block truncate text-sm font-semibold">{v.title}</span>
                  <span className={`block text-xs ${on ? 'text-blue-100' : 'text-slate-500'}`}>Video {v.n} of {Object.keys(VIDEO_MANIFEST).length} · {fmtClock(v.duration)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-[#030a1f]" />}>
        <MotionLesson key={`${cur.id}-${videoLang(cur.id, lang)}`} id={cur.id} lang={videoLang(cur.id, lang)} title={cur.title} onWatched={onWatched} />
      </Suspense>
      {acts && <Practice key={cur.id} id={cur.id} title={cur.title} acts={acts} />}
    </section>
  );
}

export function Practice({ id, title, acts }: { id: string; title: string; acts: VideoActivities }) {
  const [tab, setTab] = useState<'quiz' | 'cards' | 'try' | 'sim'>('quiz');
  const sim = acts.interactive && acts.interactive in INTERACTIVES ? (acts.interactive as InteractiveId) : null;
  const tabs: [typeof tab, string][] = [['quiz', `Quiz (${acts.quiz.length})`], ['cards', `Key terms (${acts.cards.length})`], ['try', 'Try it'], ...(sim ? ([['sim', 'Simulation']] as [typeof tab, string][]) : [])];
  return (
    <div className="card mt-3">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-sm font-semibold uppercase tracking-wide text-slate-500">Practice this video</h3>
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`chip ${tab === k ? '!bg-brand-600 !text-white' : ''}`}>{l}</button>
        ))}
      </div>
      {tab === 'quiz' && <Quiz chapterId={id} chapterTitle={title} questions={acts.quiz} />}
      {tab === 'cards' && <Cards cards={acts.cards} />}
      {tab === 'try' && (
        <div>
          <h4 className="font-semibold">{acts.tryIt.title}</h4>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400"><b>You'll end with:</b> {acts.tryIt.deliverable}</p>
          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950">{acts.tryIt.prompt}</pre>
          <div className="mt-3"><OpenIn prompt={acts.tryIt.prompt} /></div>
        </div>
      )}
      {tab === 'sim' && sim && <Interactive id={sim} />}
    </div>
  );
}

function Cards({ cards }: { cards: { term: string; def: string }[] }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  return (
    <div>
      <p className="mb-2 text-xs text-slate-500">Tap a card to flip it. These terms are also in your Flashcards deck for spaced review.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {cards.map((c, i) => (
          <button key={c.term} onClick={() => setOpen({ ...open, [i]: !open[i] })} className={`min-h-20 rounded-2xl p-3 text-left ring-1 transition ${open[i] ? 'bg-brand-50 ring-brand-300 dark:bg-slate-800 dark:ring-sky-700' : 'bg-gradient-to-br from-[#0b2a7a] to-brand-600 text-white ring-transparent'}`}>
            {open[i] ? <span className="text-sm">{c.def}</span> : <span className="font-semibold">{c.term}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
