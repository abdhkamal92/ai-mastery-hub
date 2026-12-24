import { useMemo, useState } from 'react';
import { moduleNo } from '../content/academy';
import { AnimatePresence, motion } from 'framer-motion';
import { GLOSSARY } from '../content';
import { useStored } from '../lib/store';
import { isDue, NEW_CARD, review, todayIso, type CardState } from '../lib/srs';
import { useLogActivity } from '../lib/useLogActivity';
import { videoCards } from '../lib/videos';

const ALL_CARDS = (() => {
  const seen = new Set(GLOSSARY.map((g) => g.term.toLowerCase()));
  return [...GLOSSARY, ...videoCards().filter((c) => !seen.has(c.term.toLowerCase()) && (seen.add(c.term.toLowerCase()), true))];
})();

export default function Flashcards() {
  const [states, setStates] = useStored<Record<string, CardState>>('srs', {});
  const [flipped, setFlipped] = useState(false);
  const log = useLogActivity();
  const [filter, setFilter] = useState('all');
  const today = todayIso();
  const deck = useMemo(() => ALL_CARDS.filter((g) => filter === 'all' || g.chapter.startsWith(filter)), [filter]);
  const due = deck.filter((g) => isDue(states[g.term], today));
  const card = due[0];
  const grade = (g: 0 | 3 | 4 | 5) => {
    const prev = states[card.term] ?? NEW_CARD(today);
    setStates({ ...states, [card.term]: review(prev, g, today) });
    setFlipped(false);
    log(1);
  };
  const learned = deck.filter((g) => (states[g.term]?.reps ?? 0) >= 2).length;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold">Flashcards</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Spaced repetition (SM-2). {due.length} due today · {learned}/{deck.length} learned.</p>
      <div className="mt-3 flex gap-1.5">
        {[['all', 'All'], ['a', 'Architect'], ['b', 'Operator'], ['c', 'Multiplier'], ['d', 'Specialist']].map(([k, l]) => (
          <button key={k} onClick={() => { setFilter(k); setFlipped(false); }} className={`chip ${filter === k ? '!bg-brand-600 !text-white' : ''}`}>{l}</button>
        ))}
      </div>
      <div className="mt-6">
        {card ? (
          <AnimatePresence mode="wait">
            <motion.button
              key={card.term + flipped}
              initial={{ rotateY: 90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setFlipped(!flipped)}
              className="card flex min-h-56 w-full flex-col items-center justify-center text-center"
              aria-label={flipped ? 'Card answer, tap to flip back' : 'Card question, tap to reveal'}
            >
              <span className="mb-2 text-xs text-slate-500">{flipped ? 'Definition' : `Term · ${`M${moduleNo(card.chapter)}`}`}</span>
              <span className={flipped ? 'text-base' : 'text-2xl font-semibold'}>{flipped ? card.def : card.term}</span>
              {!flipped && <span className="mt-4 text-xs text-slate-400">Tap to reveal</span>}
            </motion.button>
          </AnimatePresence>
        ) : (
          <div className="card text-center"><p className="font-semibold">All caught up for today.</p><p className="mt-1 text-sm text-slate-500">Come back tomorrow; reviews are spaced to fight forgetting.</p></div>
        )}
        {card && flipped && (
          <div className="mt-4 grid grid-cols-4 gap-2">
            <button className="btn-ghost !border-rose-300" onClick={() => grade(0)}>Forgot</button>
            <button className="btn-ghost" onClick={() => grade(3)}>Hard</button>
            <button className="btn-ghost" onClick={() => grade(4)}>Good</button>
            <button className="btn-ghost !border-emerald-300" onClick={() => grade(5)}>Easy</button>
          </div>
        )}
      </div>
    </div>
  );
}
