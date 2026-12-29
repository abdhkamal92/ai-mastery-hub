import manifest from '../content/videos/manifest.json';
import practice from '../content/videos/practice.json';
import type { QuizQuestion } from '../content/types';
import arManifest from '../content/ar/manifest.json';
import type { LessonLang } from './settings';
import { withEnglishQuestions, type MgVideo, type VideoTiming } from './mg';
import { moduleOf, partsOf } from '../content/modules';

export interface VideoMeta {
  /** the Academy module that holds the video */
  module: string;
  /** the source chapter the video was written for (its slide deck and reading part) */
  chapter: string;
  n: number;
  title: string;
  chapters: number;
  duration: number;
  hash: string;
  bytes: number;
}

/** Recorded motion-graphics videos (written by scripts/tts/build-voice.py, which names each video's source chapter as `module`). */
export const VIDEO_MANIFEST: Record<string, VideoMeta> = Object.fromEntries(
  Object.entries(manifest as unknown as Record<string, Omit<VideoMeta, 'chapter'>>).map(([id, m]) => [id, { ...m, chapter: m.module, module: moduleOf(m.module) }]),
);
/** Course order inside a module: by source chapter (reading order), then by the video's number in it. */
const courseKey = (m: VideoMeta) => partsOf(m.module).indexOf(m.chapter) * 100 + m.n;
/** Each video's quiz and flashcards, kept eager so the mistakes notebook and the deck can use them. */
export const VIDEO_PRACTICE = practice as unknown as Record<string, { quiz: QuizQuestion[]; cards: { term: string; def: string }[] }>;
const VIDEO_QUIZZES: Record<string, QuizQuestion[]> = Object.fromEntries(Object.entries(VIDEO_PRACTICE).map(([k, v]) => [k, v.quiz]));

/** Flashcards from the videos, tagged with their module so deck filters work. */
export function videoCards(): { term: string; def: string; chapter: string }[] {
  return Object.entries(VIDEO_PRACTICE).flatMap(([id, p]) => p.cards.map((c) => ({ ...c, chapter: VIDEO_MANIFEST[id]?.module ?? 'a1' })));
}

/** Videos recorded in Arabic (written by scripts/tts/build-voice-ar.py). */
export const AR_MANIFEST = arManifest as Record<string, { title: string; duration: number; hash: string; bytes: number }>;
const arScripts = import.meta.glob<MgVideo>('../content/ar/videos/*.json', { import: 'default' });
/** The language a video can really be shown in: Arabic only once its voice is recorded. */
export const videoLang = (id: string, lang: LessonLang): LessonLang => (lang === 'ar' && AR_MANIFEST[id] && arScripts[`../content/ar/videos/${id}.json`] ? 'ar' : 'en');

const scripts = import.meta.glob<MgVideo>(['../content/videos/*.json', '!../content/videos/manifest.json', '!../content/videos/practice.json', '!../content/videos/cases.json'], { import: 'default' });

/** The recorded videos of a module, in course order. */
export function videosForModule(moduleId: string, lang: LessonLang = 'en'): (VideoMeta & { id: string })[] {
  return Object.entries(VIDEO_MANIFEST)
    .filter(([id, m]) => m.module === moduleId && !!scripts[`../content/videos/${id}.json`])
    .map(([id, m]) => ({ id, ...m, ...(videoLang(id, lang) === 'ar' ? { title: AR_MANIFEST[id].title, duration: AR_MANIFEST[id].duration } : {}) }))
    .sort((a, b) => courseKey(a) - courseKey(b));
}

export const hasMotionVideo = (moduleId: string) => videosForModule(moduleId).length > 0;

export async function loadVideo(id: string, lang: LessonLang = 'en'): Promise<{ video: MgVideo; timing: VideoTiming }> {
  const ar = videoLang(id, lang) === 'ar';
  const load = ar ? arScripts[`../content/ar/videos/${id}.json`] : scripts[`../content/videos/${id}.json`];
  if (!load) throw new Error(`No video script for ${id}`);
  const english = ar ? scripts[`../content/videos/${id}.json`] : undefined;
  const [video, timing] = await Promise.all([
    english ? Promise.all([load(), english()]).then(([v, en]) => withEnglishQuestions(v, en)) : load(),
    fetch(`./lessons/${ar ? 'ar/' : ''}${id}.timing.json`).then((r) => {
      if (!r.ok) throw new Error(`Timing missing for ${id}`);
      return r.json() as Promise<VideoTiming>;
    }),
  ]);
  return { video, timing };
}

export async function loadScript(id: string): Promise<MgVideo | null> {
  const load = scripts[`../content/videos/${id}.json`];
  return load ? load() : null;
}

export const audioUrl = (id: string, lang: LessonLang = 'en') => `./lessons/${videoLang(id, lang) === 'ar' ? 'ar/' : ''}${id}.ogg`;

/** Total recorded minutes for a module (0 when it has none yet). */
export const videoMinutes = (moduleId: string) => Math.round(videosForModule(moduleId).reduce((a, v) => a + v.duration, 0) / 60);

/**
 * Resolve a quiz question by its source id: a module (chapter) id or a video id.
 * Lets the mistakes notebook show video-quiz misses next to module-quiz ones.
 */
export function quizRef(source: string, index: number, chapterById: (id: string) => { id: string; title: string; quiz: QuizQuestion[] } | undefined): { q: QuizQuestion; module: string; title: string } | null {
  const ch = chapterById(source);
  if (ch) return ch.quiz[index] ? { q: ch.quiz[index], module: ch.id, title: ch.title } : null;
  const vq = VIDEO_QUIZZES[source]?.[index];
  const meta = VIDEO_MANIFEST[source];
  return vq && meta ? { q: vq, module: meta.module, title: `Video: ${meta.title}` } : null;
}
