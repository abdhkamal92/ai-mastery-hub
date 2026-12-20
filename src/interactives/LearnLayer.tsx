import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { LEARNING, type Check } from '../content/challenges';
import type { InteractiveId } from '../content/types';
import { rng } from '../lib/quiz';
import { useStored } from '../lib/store';
import { askTutor, explainMistakePrompt } from '../lib/tutorBus';
import { useLogActivity } from '../lib/useLogActivity';
import { INTERACTIVES } from './registry';
import { hasWidgetState } from './widgetState';

type Level = 'Easy' | 'Medium' | 'Hard';
interface PredictRec { pick: number; revealed: boolean }
type ChallengeRec = Partial<Record<Level, { done: boolean; tries: number }>>;

const LEVEL_STYLE: Record<Level, string> = {
  Easy: 'from-emerald-500 to-teal-500',
  Medium: 'from-amber-500 to-orange-500',
  Hard: 'from-rose-500 to-fuchsia-600',
};

/** Shuffled display order for a check: order[k] = original option index shown at position k. */
function useOrder(check: Check, salt: number) {
  return useMemo(() => {
    const r = rng(salt * 7919 + check.q.length);
    const order = check.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }, [check, salt]);
}

function Options({ check, order, picked, reveal, onPick }: { check: Check; order: number[]; picked: number | null; reveal: boolean; onPick: (orig: number) => void }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {order.map((orig) => {
        const isPick = picked === orig;
        const right = orig === check.answer;
        const tone = reveal
          ? right
            ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-100'
            : isPick
              ? 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/15 dark:text-rose-100'
              : 'border-slate-200 opacity-60 dark:border-white/10'
          : isPick
            ? 'border-brand-500 bg-brand-50 text-brand-900 ring-2 ring-brand-500/30 dark:bg-brand-500/15 dark:text-brand-50'
            : 'border-slate-200 hover:border-brand-400 dark:border-white/10';
        return (
          <button key={orig} disabled={reveal} onClick={() => onPick(orig)} className={`rounded-xl border px-3 py-2 text-left text-sm transition ${tone}`}>
            {reveal && right && '✓ '}
            {reveal && isPick && !right && '✗ '}
            {check.options[orig]}
          </button>
        );
      })}
    </div>
  );
}

export function PredictCard({ id }: { id: InteractiveId }) {
  const L = LEARNING[id];
  const [all, setAll] = useStored<Record<string, PredictRec>>('predictions', {});
  const [salt, setSalt] = useState(() => Math.floor(Math.random() * 1e6));
  const [open, setOpen] = useState(() => !all[id]?.revealed);
  const order = useOrder(L.predict, salt);
  const log = useLogActivity();
  const rec = all[id];
  const set = (r: PredictRec | undefined) => setAll((prev) => {
    const next = { ...prev };
    if (r) next[id] = r;
    else delete next[id];
    return next;
  });
  if (!open && rec?.revealed) {
    const ok = rec.pick === L.predict.answer;
    return (
      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
        <span className="chip">🔮 Prediction {ok ? 'right ✓' : 'missed ✗'}</span>
        <button className="underline decoration-dotted hover:text-brand-600" onClick={() => { set(undefined); setSalt((s) => s + 1); setOpen(true); }}>Predict again</button>
      </div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative mt-6 overflow-hidden rounded-2xl border border-violet-300/60 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-4 dark:border-violet-400/20 dark:from-violet-500/10 dark:via-[#0a1533] dark:to-sky-500/10">
      <div className="mb-2 flex items-center gap-2">
        <motion.span aria-hidden animate={{ rotate: [0, 12, -12, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="text-lg">🔮</motion.span>
        <p className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">Predict before you run</p>
        {rec?.revealed && <button className="ml-auto text-xs text-slate-500 hover:underline" onClick={() => setOpen(false)}>Hide</button>}
      </div>
      <p className="mb-3 text-sm font-medium text-slate-900 dark:text-slate-100">{L.predict.q}</p>
      <Options check={L.predict} order={order} picked={rec?.pick ?? null} reveal={!!rec?.revealed} onPick={(o) => set({ pick: o, revealed: false })} />
      <AnimatePresence mode="wait">
        {rec && !rec.revealed && (
          <motion.div key="lock" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 flex flex-wrap items-center gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">Locked in. Now try it in the {INTERACTIVES[id].name.toLowerCase()} below.</p>
            <button className="btn-primary ml-auto !py-1.5 text-xs" onClick={() => { set({ ...rec, revealed: true }); log(1); }}>I've tried it: reveal</button>
          </motion.div>
        )}
        {rec?.revealed && (
          <motion.div key="why" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`mt-3 rounded-xl p-3 text-sm ${rec.pick === L.predict.answer ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-500/10 dark:text-emerald-100' : 'bg-amber-50 text-amber-950 dark:bg-amber-500/10 dark:text-amber-100'}`}>
            <p className="font-semibold">{rec.pick === L.predict.answer ? 'Your intuition matched the model.' : 'Your prediction and the result differ. Here is why:'}</p>
            <p className="mt-1">{L.predict.why}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function ChallengeCard({ id, onReset }: { id: InteractiveId; onReset: () => void }) {
  const L = LEARNING[id];
  const [all, setAll] = useStored<Record<string, ChallengeRec>>('challenges', {});
  const rec = all[id] ?? {};
  const firstOpen = L.challenges.findIndex((c) => !rec[c.level]?.done);
  const [tab, setTab] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [salt, setSalt] = useState(() => Math.floor(Math.random() * 1e6));
  const ch = L.challenges[tab];
  const order = useOrder(ch.check, salt + tab);
  const log = useLogActivity();
  const done = L.challenges.filter((c) => rec[c.level]?.done).length;
  const [saved] = useState(() => hasWidgetState(id));
  const go = (k: number) => { setTab(k); setPicked(null); setChecked(false); setSalt((s) => s + 1); };
  const check = () => {
    if (picked == null) return;
    const ok = picked === ch.check.answer;
    setChecked(true);
    setAll((prev) => {
      const cur = prev[id] ?? {};
      const was = cur[ch.level];
      return { ...prev, [id]: { ...cur, [ch.level]: { done: was?.done || ok, tries: (was?.tries ?? 0) + 1 } } };
    });
    if (ok) log(2);
  };
  const ok = checked && picked === ch.check.answer;
  return (
    <div className="mt-3 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">🏁 Challenges</p>
        <div className="flex gap-1" aria-label={`${done} of 3 challenges done`}>
          {L.challenges.map((c) => (
            <motion.span key={c.level} animate={{ scale: rec[c.level]?.done ? [1, 1.4, 1] : 1 }} className={`h-2 w-6 rounded-full ${rec[c.level]?.done ? `bg-gradient-to-r ${LEVEL_STYLE[c.level]}` : 'bg-slate-200 dark:bg-white/10'}`} />
          ))}
        </div>
        <span className="text-xs text-slate-500">{done}/3</span>
        <button onClick={onReset} className="ml-auto text-xs text-slate-500 hover:text-brand-600 hover:underline" title="Your settings in this simulation are saved; this restores the defaults">
          {saved ? 'Resumed where you left off · ' : ''}↺ Reset simulation
        </button>
      </div>
      <div className="mb-3 flex gap-1.5" role="tablist">
        {L.challenges.map((c, k) => (
          <button key={c.level} role="tab" aria-selected={k === tab} onClick={() => go(k)}
            className={`flex-1 rounded-xl px-2 py-1.5 text-xs font-semibold transition ${k === tab ? `bg-gradient-to-r ${LEVEL_STYLE[c.level]} text-white shadow` : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300'}`}>
            {rec[c.level]?.done ? '✓ ' : ''}{c.level}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab + ':' + salt} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
          <p className="mb-1 text-sm text-slate-800 dark:text-slate-200"><span className="font-semibold">Task: </span>{ch.task}</p>
          <p className="mb-2 text-sm font-medium text-slate-900 dark:text-slate-100">{ch.check.q}</p>
          <Options check={ch.check} order={order} picked={picked} reveal={checked} onPick={setPicked} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!checked && <button className="btn-primary !py-1.5 text-xs" disabled={picked == null} onClick={check}>Check</button>}
            {checked && !ok && <button className="btn-ghost !py-1.5 text-xs" onClick={() => { setPicked(null); setChecked(false); setSalt((s) => s + 1); }}>Try again</button>}
            {checked && !ok && picked != null && (
              <button className="btn-ghost !py-1.5 text-xs" onClick={() => askTutor({ text: explainMistakePrompt(ch.check, ch.check.options[picked], `${INTERACTIVES[id].name} (${ch.level} challenge)`), label: `Explain my mistake: ${ch.level} challenge, ${INTERACTIVES[id].name}` })}>✦ Explain my mistake</button>
            )}
            {checked && ok && tab < 2 && <button className="btn-primary !py-1.5 text-xs" onClick={() => go(tab + 1)}>Next: {L.challenges[tab + 1].level} →</button>}
          </div>
          {checked && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`mt-2 rounded-xl p-3 text-sm ${ok ? 'bg-emerald-50 text-emerald-950 dark:bg-emerald-500/10 dark:text-emerald-100' : 'bg-rose-50 text-rose-950 dark:bg-rose-500/10 dark:text-rose-100'}`}>
              <span className="font-semibold">{ok ? 'Correct. ' : 'Not quite. '}</span>{ch.check.why}
            </motion.p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
