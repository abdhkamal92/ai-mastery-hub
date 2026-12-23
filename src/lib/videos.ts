import manifest from '../content/videos/manifest.json';
import practice from '../content/videos/practice.json';
import type { QuizQuestion } from '../content/types';
import type { MgVideo, VideoTiming } from './mg';

export interface VideoMeta { module: string; n: number; title: string; chapters: number; duration: number; hash: string; bytes: number }

/** Recorded motion-graphics videos (written by scripts/tts/build-voice.py). */
export const VIDEO_MANIFEST = manifest as unknown as Record<string, VideoMeta>;
/** Each video's quiz and flashcards, kept eager so the mistakes notebook and the deck can use them. */
export const VIDEO_PRACTICE = practice as unknown as Record<string, { quiz: QuizQuestion[]; cards: { term: string; def: string }[] }>;
const VIDEO_QUIZZES: Record<string, QuizQuestion[]> = Object.fromEntries(Object.entries(VIDEO_PRACTICE).map(([k, v]) => [k, v.quiz]));

/** Flashcards from the videos, tagged with their module so deck filters work. */
export function videoCards(): { term: string; def: string; chapter: string }[] {
  return Object.entries(VIDEO_PRACTICE).flatMap(([id, p]) => p.cards.map((c) => ({ ...c, chapter: VIDEO_MANIFEST[id]?.module ?? 'a1' })));
}

const scripts = import.meta.glob<MgVideo>(['../content/videos/*.json', '!../content/videos/manifest.json', '!../content/videos/practice.json'], { import: 'default' });

/** The recorded videos of a module, in course order. */
export function videosForModule(moduleId: string): (VideoMeta & { id: string })[] {
  return Object.entries(VIDEO_MANIFEST)
    .filter(([id, m]) => m.module === moduleId && !!scripts[`../content/videos/${id}.json`])
    .map(([id, m]) => ({ id, ...m }))
    .sort((a, b) => a.n - b.n);
}

export const hasMotionVideo = (moduleId: string) => videosForModule(moduleId).length > 0;

export async function loadVideo(id: string): Promise<{ video: MgVideo; timing: VideoTiming }> {
  const load = scripts[`../content/videos/${id}.json`];
  if (!load) throw new Error(`No video script for ${id}`);
  const [video, timing] = await Promise.all([
    load(),
    fetch(`./lessons/${id}.timing.json`).then((r) => {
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

export const audioUrl = (id: string) => `./lessons/${id}.ogg`;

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
