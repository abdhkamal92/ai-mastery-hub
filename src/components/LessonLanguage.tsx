import { useSettings, type LessonLang } from '../lib/settings';

const LANGS: { id: LessonLang; label: string; hint: string }[] = [
  { id: 'en', label: 'English', hint: 'English videos and reading' },
  { id: 'ar', label: 'عربي', hint: 'Egyptian Arabic videos and reading, with English terms' },
];

/** Switches the module explanations between English and Arabic. Sits on the dark module header. */
export default function LessonLanguageSwitch() {
  const [s, setS] = useSettings();
  return (
    <div role="radiogroup" aria-label="Lesson language" className="inline-flex rounded-full bg-white/10 p-1 ring-1 ring-white/15">
      {LANGS.map((l) => {
        const on = s.lessonLang === l.id;
        return (
          <button key={l.id} role="radio" aria-checked={on} title={l.hint} lang={l.id} onClick={() => setS({ lessonLang: l.id })} className={`min-h-9 rounded-full px-4 text-sm font-semibold transition ${on ? 'bg-white text-brand-700 shadow' : 'text-blue-100 hover:bg-white/10'}`}>{l.label}</button>
        );
      })}
    </div>
  );
}
