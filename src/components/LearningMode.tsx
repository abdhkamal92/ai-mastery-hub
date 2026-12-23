import { useSettings, type LearningMode } from '../lib/settings';

const MODES: { id: LearningMode; label: string; hint: string }[] = [
  { id: 'text', label: 'Text', hint: 'Read the lessons' },
  { id: 'video', label: 'Video', hint: 'Watch the animated lesson first, text folded away' },
  { id: 'both', label: 'Both', hint: 'Video lesson on top, full text below' },
];

/** Segmented control for how lessons are shown. */
export default function LearningModeSwitch({ dark = false }: { dark?: boolean }) {
  const [s, setS] = useSettings();
  return (
    <div role="radiogroup" aria-label="Learning mode" className={`inline-flex rounded-full p-1 ${dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-slate-100 dark:bg-white/10'}`}>
      {MODES.map((m) => {
        const on = s.learningMode === m.id;
        return (
          <button
            key={m.id}
            role="radio"
            aria-checked={on}
            title={m.hint}
            onClick={() => setS({ learningMode: m.id })}
            className={`min-h-9 rounded-full px-4 text-sm font-semibold transition ${on ? (dark ? 'bg-white text-brand-700 shadow' : 'bg-brand-600 text-white shadow') : dark ? 'text-blue-100 hover:bg-white/10' : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-white/10'}`}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
