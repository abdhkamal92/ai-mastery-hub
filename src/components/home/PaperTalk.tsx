import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { lib, type LibDoc } from '../../lib/idb';
import { useNewsFeed } from '../../lib/newsFeed';
import { useSettings } from '../../lib/settings';
import { todayIso } from '../../lib/srs';
import { useStored } from '../../lib/store';
import { kindOf } from '../../lib/trending';
import { askTutor } from '../../lib/tutorBus';
import OpenIn from '../OpenIn';

const discussPrompt = (title: string, extra: string) =>
  `Let's discuss the paper "${title}". ${extra}\nAsk me three questions first, one at a time, about its problem, its method and its main result, and wait for my answers. Then tell me what I got right, what I missed, the paper's main limitation, and one way it applies to designing AI systems at work.`;

/** "Which paper shall we discuss today?": an open paper from the Library, or a new one from the news. */
export default function PaperTalk() {
  const [docs, setDocs] = useState<LibDoc[] | null>(null);
  const [talked, setTalked] = useStored<Record<string, string>>('papers-discussed', {});
  const [s] = useSettings();
  const { feed } = useNewsFeed(s.newsEnabled !== false);
  useEffect(() => {
    let live = true;
    void lib.allDocs().then((d) => {
      if (live) setDocs(d);
    }, () => {
      if (live) setDocs([]);
    });
    return () => {
      live = false;
    };
  }, []);
  const today = todayIso();
  const mine = useMemo(() => (docs ?? []).filter((d) => d.status !== 'done' && /paper|thesis|article/i.test(d.category)).sort((a, b) => (talked[a.id] ?? '').localeCompare(talked[b.id] ?? '') || a.addedAt.localeCompare(b.addedAt)), [docs, talked]);
  const fresh = useMemo(() => (feed?.items ?? []).filter((i) => kindOf(i) === 'paper').sort((a, b) => b.date.localeCompare(a.date))[0], [feed]);
  const pick = mine[0];
  return (
    <section className="card" aria-label="Paper to discuss">
      <h2 className="font-bold">Which paper shall we discuss today?</h2>
      {docs === null ? <div className="mt-3 h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" /> : pick ? (
        <div className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-white/10">
          <div className="text-xs text-slate-500">From your Library · {pick.category}{talked[pick.id] ? ` · last discussed ${talked[pick.id]}` : ''}</div>
          <div className="mt-0.5 font-semibold leading-snug">{pick.title}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => { setTalked({ ...talked, [pick.id]: today }); askTutor({ text: discussPrompt(pick.title, 'It is in my Library; use what you know of it and say when you are unsure.'), label: `Discuss: ${pick.title}` }); }}>Discuss it with the tutor</button>
            <Link className="btn-ghost" to="/chat">Ask about its text</Link>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">No open papers in your Library. Add one of yours{fresh ? ', or start with this one from the news' : ''}.</p>
          {fresh && (
            <div className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-white/10">
              <div className="text-xs text-slate-500">New in {fresh.source} · {fresh.date.slice(0, 10)}</div>
              <a href={fresh.link} target="_blank" rel="noreferrer" className="mt-0.5 block font-semibold leading-snug hover:text-brand-600">{fresh.title}</a>
              <div className="mt-3"><OpenIn prompt={discussPrompt(fresh.title, `Link: ${fresh.link}. Read it first if you can open links.`)} /></div>
            </div>
          )}
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
        <Link to="/library?add=Paper" className="btn-ghost">＋ Add paper</Link>
        <Link to="/library?add=Book%20chapter" className="btn-ghost">＋ Add book</Link>
      </div>
    </section>
  );
}
