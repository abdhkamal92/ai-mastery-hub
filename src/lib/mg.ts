/**
 * Motion-graphics video lessons: script types and pure timing helpers.
 *
 * A video is chapters of scenes. Each scene has narration beats (`say`); the voice track is
 * recorded per beat, so `public/lessons/<id>.timing.json` holds the exact start of every beat and
 * the pictures can change on the words. Everything here is pure so seeking and tests are exact.
 */

export type IconName =
  | 'chat' | 'terminal' | 'ide' | 'api' | 'sdk' | 'doc' | 'gear' | 'brain' | 'shield' | 'bolt' | 'clock'
  | 'coin' | 'check' | 'warn' | 'loop' | 'db' | 'user' | 'robot' | 'chip' | 'eye' | 'lock' | 'search'
  | 'tool' | 'flag' | 'scale' | 'layers' | 'spark' | 'cloud' | 'laptop' | 'stop' | 'chart' | 'target'
  | 'team' | 'rocket' | 'pipeline' | 'funnel' | 'neural';

export interface Item { text: string; icon?: IconName; sub?: string }

type Base = { say: string[]; at?: number[] };

export type MgScene = Base & (
  | { kind: 'opener'; title: string; sub: string; module: string }
  | { kind: 'chapter'; n: number; title: string; sub?: string }
  | { kind: 'words'; lines: string[] }
  | { kind: 'bullets'; title: string; items: Item[]; lead?: number; art?: ArtName }
  | { kind: 'cards'; title: string; items: Item[]; lead?: number }
  | { kind: 'flow'; title: string; steps: Item[]; lead?: number; loop?: boolean }
  | { kind: 'compare'; title: string; left: { h: string; icon?: IconName; items: string[] }; right: { h: string; icon?: IconName; items: string[] }; verdict?: string }
  | { kind: 'stat'; title: string; value: number; prefix?: string; suffix?: string; decimals?: number; caption: string }
  | { kind: 'chat'; title?: string; messages: { role: 'user' | 'ai' | 'sys' | 'tool'; text: string }[] }
  | { kind: 'tokens'; title: string; text: string; note?: string }
  | { kind: 'code'; title: string; lang?: string; lines: string[]; highlight?: number[]; error?: string; fix?: string; file?: string }
  | { kind: 'bars'; title: string; bars: { label: string; value: number }[]; unit?: string; note?: string }
  | { kind: 'cycle'; title: string; steps: Item[]; lead?: number }
  | { kind: 'stack'; title: string; layers: Item[]; lead?: number; meter?: boolean }
  | { kind: 'equation'; title: string; tex: string; parts?: { label: string; text: string }[] }
  | { kind: 'dist'; title: string; tokens: { label: string; logit: number }[]; temps: number[]; prompt?: string }
  | { kind: 'callout'; tone: 'tip' | 'warn' | 'key'; text: string; source?: string }
  | { kind: 'takeaway'; title: string; points: string[]; lead?: number }
  | { kind: 'sketch'; art: ArtName; title: string; caption?: string; labels?: string[]; lead?: number; side?: 'left' | 'right' }
  | { kind: 'checkpoint'; question: string; options: string[]; answer: number; why: string; predict?: boolean }
);

export type ArtName =
  | 'neural' | 'gears' | 'robot' | 'docs' | 'window' | 'chat' | 'shield' | 'chart' | 'cloud'
  | 'team' | 'rocket' | 'funnel' | 'scale' | 'terminal' | 'pipeline';

export type MgKind = MgScene['kind'];
export interface MgChapter { title: string; scenes: MgScene[] }
export interface VideoActivities {
  quiz: { q: string; options: string[]; answer: number; why: string }[];
  cards: { term: string; def: string }[];
  tryIt: { title: string; prompt: string; deliverable: string };
  interactive?: string;
}
export interface MgVideo { id: string; module: string; n: number; title: string; chapters: MgChapter[]; activities?: VideoActivities }

/** Recorded narration timing written by scripts/tts/build-voice.py. Seconds from the start of the audio. */
export interface SceneTiming { start: number; end: number; beats: number[] }
export interface VideoTiming { id: string; voice: string; duration: number; hash: string; scenes: SceneTiming[] }

export interface FlatScene { scene: MgScene; chapter: number; index: number }

export function flatten(v: MgVideo): FlatScene[] {
  const out: FlatScene[] = [];
  v.chapters.forEach((c, ci) => c.scenes.forEach((scene) => out.push({ scene, chapter: ci, index: out.length })));
  return out;
}

export const beatsOf = (v: MgVideo): string[] => flatten(v).flatMap((f) => f.scene.say);

/** FNV-1a over every narration beat, so a stale voice track is detected (test + player). */
export function scriptHash(v: MgVideo): string {
  let h = 0x811c9dc5;
  for (const s of beatsOf(v)) {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= 0x1f;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export interface Located {
  index: number; // scene index in the flat list
  chapter: number;
  beat: number; // beat being said
  t: number; // seconds since the scene started
  dur: number; // scene length in seconds
  beatStarts: number[]; // beat starts relative to the scene start
}

/** Which scene and beat are on screen at time t. */
export function locateAt(flat: FlatScene[], tm: VideoTiming, t: number): Located {
  const s = tm.scenes;
  const c = Math.min(Math.max(0, t), tm.duration);
  let i = s.length - 1;
  while (i > 0 && s[i].start > c) i--;
  const st = s[i];
  const rel = st.beats.map((b) => b - st.start);
  let beat = rel.length - 1;
  while (beat > 0 && rel[beat] > c - st.start) beat--;
  return { index: i, chapter: flat[i]?.chapter ?? 0, beat, t: c - st.start, dur: st.end - st.start, beatStarts: rel };
}

/** Start time of each chapter (its first scene). */
export function chapterStarts(flat: FlatScene[], tm: VideoTiming): number[] {
  const out: number[] = [];
  flat.forEach((f, i) => {
    if (out.length === f.chapter) out.push(tm.scenes[i].start);
  });
  return out;
}

/**
 * When the i-th of n revealable elements appears, as a beat index. Explicit `at` wins; otherwise the
 * elements are spread over the beats after `lead` (beat `lead` shows the first one).
 */
export function revealBeat(i: number, n: number, beats: number, lead = 0, at?: number[]): number {
  if (at && at[i] !== undefined) return Math.min(beats - 1, at[i]);
  const span = Math.max(1, beats - lead);
  return Math.min(beats - 1, lead + Math.floor((i * span) / Math.max(1, n)));
}

/**
 * Appearance time (seconds since scene start) of element i: the start of its beat, staggered after
 * the other elements that share that beat.
 */
export function revealTime(i: number, n: number, beatStarts: number[], lead = 0, at?: number[], stagger = 0.22): number {
  const b = revealBeat(i, n, beatStarts.length, lead, at);
  let k = 0;
  for (let j = 0; j < i; j++) if (revealBeat(j, n, beatStarts.length, lead, at) === b) k++;
  return beatStarts[b] + k * stagger;
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number) => {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
export const easeBack = (x: number) => {
  const c = clamp01(x);
  const k = 1.70158;
  return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2);
};
/** 0→1 over `d` seconds after `at`. */
export const enter = (t: number, at: number, d = 0.6) => clamp01((t - at) / d);

/** Softmax with temperature, for the sampling scene. */
export function softmaxT(logits: number[], T: number): number[] {
  const t = Math.max(0.05, T);
  const m = Math.max(...logits);
  const e = logits.map((z) => Math.exp((z - m) / t));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}

/** A rough sub-word split for the tokens scene: words, punctuation, and long words in ~4-char pieces. */
export function roughTokens(text: string): string[] {
  const out: string[] = [];
  for (const m of text.match(/\s*[\p{L}\p{N}]+|\s*[^\s\p{L}\p{N}]/gu) ?? []) {
    const lead = m.match(/^\s*/)?.[0] ?? '';
    const w = m.slice(lead.length);
    if (w.length <= 6) out.push(lead + w);
    else {
      const n = Math.ceil(w.length / 4);
      const size = Math.ceil(w.length / n);
      for (let i = 0; i < w.length; i += size) out.push((i === 0 ? lead : '') + w.slice(i, i + size));
    }
  }
  return out;
}

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Questions are always shown in English, also in an Arabic video: the Arabic
 * narration stays, but each checkpoint takes its question, options, answer and
 * explanation from the English script at the same place. A checkpoint with no
 * English twin keeps its own text.
 */
export function withEnglishQuestions(video: MgVideo, english: MgVideo): MgVideo {
  return {
    ...video,
    chapters: video.chapters.map((ch, ci) => ({
      ...ch,
      scenes: ch.scenes.map((s, si) => {
        const en = english.chapters[ci]?.scenes[si];
        if (s.kind !== 'checkpoint' || en?.kind !== 'checkpoint' || en.options.length !== s.options.length) return s;
        return { ...s, question: en.question, options: en.options, answer: en.answer, why: en.why };
      }),
    })),
  };
}
