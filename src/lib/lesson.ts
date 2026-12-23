/** Timing for the animated video lessons. Pure, so seeking and tests are exact. */
export type Scene =
  | { kind: 'title'; title: string; sub: string; say: string }
  | { kind: 'flow'; title: string; steps: string[]; loop?: boolean; say: string }
  | { kind: 'list'; title: string; items: string[]; say: string }
  | { kind: 'compare'; title: string; left: { h: string; items: string[] }; right: { h: string; items: string[] }; say: string }
  | { kind: 'stat'; title: string; value: string; caption: string; say: string }
  | { kind: 'stack'; title: string; layers: string[]; say: string }
  | { kind: 'takeaway'; title: string; points: string[]; say: string };

export interface Lesson { scenes: Scene[] }

/** Words per second of a calm narration at 1× speed. */
export const WPS = 2.6;
const MIN_SCENE = 4;

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Seconds a scene stays on screen at 1×: long enough to say its narration, plus a short beat. */
export function sceneDuration(sc: Scene): number {
  return Math.max(MIN_SCENE, Math.round((words(sc.say) / WPS + 1.2) * 10) / 10);
}

export interface Timeline { starts: number[]; durations: number[]; total: number }

export function timeline(scenes: Scene[]): Timeline {
  const durations = scenes.map(sceneDuration);
  const starts: number[] = [];
  let t = 0;
  for (const d of durations) {
    starts.push(t);
    t += d;
  }
  return { starts, durations, total: Math.round(t * 10) / 10 };
}

/** Which scene is on screen at time t, and how far through it (0..1). */
export function locate(tl: Timeline, t: number): { index: number; local: number } {
  const c = Math.min(Math.max(0, t), tl.total);
  let i = tl.starts.length - 1;
  while (i > 0 && tl.starts[i] > c) i--;
  return { index: i, local: Math.min(1, (c - tl.starts[i]) / tl.durations[i]) };
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "2 min" style label for a lesson. */
export function lessonLabel(l: Lesson): string {
  return `${Math.max(1, Math.round(timeline(l.scenes).total / 60))} min`;
}

/** Reveal helper for the i-th of n items over the first `span` of a scene. */
export function reveal(local: number, i: number, n: number, span = 0.7): number {
  const at = (i / Math.max(1, n)) * span;
  return Math.min(1, Math.max(0, (local - at) / 0.08));
}
