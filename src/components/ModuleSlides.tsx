import { Link } from 'react-router-dom';
import type { LessonLang } from '../lib/settings';
import { useSettings } from '../lib/settings';
import { useStored } from '../lib/store';
import { openSlidesPdf, resumeSlide, type SlidePlaces } from '../lib/slides';

const LANGS: { id: LessonLang; name: string; open: string; more: string }[] = [
  { id: 'en', name: 'English', open: 'Open slides', more: 'Continue at slide' },
  { id: 'ar', name: 'عربي', open: 'افتح الـ slides', more: 'كمّل من slide' },
];

/** Card on the module page: the module's slide deck and its PDF, in both languages. */
export default function ModuleSlides({ id }: { id: string }) {
  const [s] = useSettings();
  const [places] = useStored<SlidePlaces>('slides', {});
  const at = resumeSlide(places[id]);
  const ar = s.lessonLang === 'ar';
  return (
    <section className="card mb-6" aria-labelledby="slides-h">
      <h2 id="slides-h" className="text-lg font-semibold" dir={ar ? 'rtl' : undefined}>{ar ? 'الـ slides بتاعة الـ module' : 'Module slides'}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400" dir={ar ? 'rtl' : undefined}>
        {ar ? 'الـ module كله من الأساسيات، برسومات وأمثلة أكتر. اختار اللغة.' : 'The whole module from the basics up, with more visuals and worked examples. Pick a language.'}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {LANGS.map((l) => (
          <div key={l.id} lang={l.id} dir={l.id === 'ar' ? 'rtl' : 'ltr'} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <div className="mb-2 text-sm font-semibold">{l.name}</div>
            <div className="flex gap-2">
              <Link className={`${s.lessonLang === l.id ? 'btn-primary' : 'btn-ghost'} min-h-11 flex-1 justify-center`} to={`/slides/${id}?lang=${l.id}`}>{at > 1 ? `${l.more} ${at}` : l.open}</Link>
              <button className="btn-ghost min-h-11" aria-label={`PDF, ${l.name}`} onClick={() => void openSlidesPdf(id, l.id).catch((e: Error) => window.alert(e.message))}>PDF</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
