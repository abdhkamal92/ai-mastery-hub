/** Lessons, the daily check and the main goal: pure logic behind Home, the Academy and the lesson pages. */

/** `chapter` is the source chapter the video was written for (its slide deck); `n` is its place in the module, from 1. */
export interface Lesson { id: string; module: string; chapter: string; n: number; title: string; minutes: number }
export interface ReadMark { max: number }

/** A lesson is one video. It counts as done only after the video was watched AND its module's reading reached the end. */
export const READ_DONE = 0.9;
export function lessonDone(l: Pick<Lesson, 'id' | 'module'>, watched: Record<string, string>, reading: Record<string, ReadMark | undefined>): boolean {
  return !!watched[l.id] && (reading[l.module]?.max ?? 0) >= READ_DONE;
}
export function lessonStarted(l: Pick<Lesson, 'id' | 'module'>, watched: Record<string, string>, reading: Record<string, ReadMark | undefined>, pos: Record<string, number>): boolean {
  return !!watched[l.id] || (pos[l.id] ?? 0) > 5 || (reading[l.module]?.max ?? 0) > 0.05;
}

/** All lessons in teaching order: modules in academy order, videos by their number. */
export function buildLessons(order: string[], manifest: Record<string, { module: string; chapter?: string; n: number; title: string; duration: number }>, partsOf: (module: string) => string[] = (m) => [m]): Lesson[] {
  const rank = new Map(order.map((m, i) => [m, i]));
  const part = (m: { module: string; chapter?: string }) => Math.max(0, partsOf(m.module).indexOf(m.chapter ?? m.module));
  const sorted = Object.entries(manifest)
    .filter(([, m]) => rank.has(m.module))
    .sort(([, a], [, b]) => rank.get(a.module)! - rank.get(b.module)! || part(a) - part(b) || a.n - b.n);
  const seen = new Map<string, number>();
  return sorted.map(([id, m]) => {
    const n = (seen.get(m.module) ?? 0) + 1;
    seen.set(m.module, n);
    return { id, module: m.module, chapter: m.chapter ?? m.module, n, title: m.title, minutes: Math.max(1, Math.round(m.duration / 60)) };
  });
}

/** The first lesson not done; a started one wins over an untouched one earlier in the list only if nothing before it is open. */
export function nextLesson(lessons: Lesson[], done: (l: Lesson) => boolean): Lesson | undefined {
  return lessons.find((l) => !done(l));
}

/** Neighbours of a lesson in the whole course. */
export function neighbours(lessons: Lesson[], id: string): { prev?: Lesson; next?: Lesson } {
  const i = lessons.findIndex((l) => l.id === id);
  return i < 0 ? {} : { prev: lessons[i - 1], next: lessons[i + 1] };
}

// ---- daily check: one case and two concept questions a day ----

export interface DailyQ { ref: string; kind: 'case' | 'concept'; module: string; q: string; options: string[]; answer: number; why: string }
export interface DailyRecord { qs: string[]; answers: Record<string, number>; right: Record<string, boolean> }
export type DailyHistory = Record<string, DailyRecord>;

/** Days between two ISO dates (b - a). */
export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** A stable shuffle: the same seed always gives the same order. */
export function shuffleSeeded<T>(items: T[], seed: string): T[] {
  return items.map((x, k) => ({ x, r: hash(`${seed}#${k}`) })).sort((a, b) => a.r - b.r).map((o) => o.x);
}

/** Wrong answers from two or more days ago that were never answered right since. */
export function missed(history: DailyHistory, day: string): string[] {
  const last: Record<string, { day: string; right: boolean }> = {};
  for (const d of Object.keys(history).sort()) {
    if (d >= day) continue;
    for (const [ref, ok] of Object.entries(history[d].right)) last[ref] = { day: d, right: ok };
  }
  return Object.entries(last).filter(([, v]) => !v.right && dayDiff(v.day, day) >= 2).map(([ref]) => ref);
}

/**
 * Today's questions. Already chosen today: the same ones. Otherwise a missed question comes back first,
 * then a pick that depends only on the day, skipping anything shown in the last 14 days.
 * `preferred` modules (the ones studied) are tried before the rest.
 */
export function pickDaily(day: string, cases: DailyQ[], concepts: DailyQ[], history: DailyHistory, preferred: Set<string> = new Set()): DailyQ[] {
  const all = new Map([...cases, ...concepts].map((q) => [q.ref, q]));
  const fixed = history[day]?.qs.map((r) => all.get(r)).filter((q): q is DailyQ => !!q);
  if (fixed && fixed.length) return fixed;
  const recent = new Set(Object.entries(history).filter(([d]) => d < day && dayDiff(d, day) <= 14).flatMap(([, r]) => r.qs));
  const again = new Set(missed(history, day));
  const take = (pool: DailyQ[], n: number, salt: string): DailyQ[] => {
    const out: DailyQ[] = pool.filter((q) => again.has(q.ref)).slice(0, n);
    const fresh = pool.filter((q) => !recent.has(q.ref) && !out.includes(q));
    const rank = (q: DailyQ) => (preferred.size && !preferred.has(q.module) ? 1 : 0);
    const sorted = (fresh.length ? fresh : pool.filter((q) => !out.includes(q))).sort((a, b) => rank(a) - rank(b) || hash(day + salt + a.ref) - hash(day + salt + b.ref));
    for (const q of sorted) {
      if (out.length >= n) break;
      out.push(q);
    }
    return out;
  };
  return [...take(cases, 1, 'c'), ...take(concepts, 2, 'q')];
}

// ---- the main goal on Home ----

export interface Goal { title: string; target: string; start: string }
export const DEFAULT_GOAL_TITLE = 'Become an AI systems architect';

/** Where the learner stands against the goal: share of lessons done, share of time used, and days left. */
export function goalStatus(goal: Goal, done: number, total: number, today: string): { pct: number; timePct: number; daysLeft: number; onTrack: boolean } {
  const pct = total ? Math.round((done / total) * 100) : 0;
  const span = Math.max(1, dayDiff(goal.start, goal.target));
  const used = Math.min(span, Math.max(0, dayDiff(goal.start, today)));
  const timePct = Math.round((used / span) * 100);
  return { pct, timePct, daysLeft: dayDiff(today, goal.target), onTrack: pct >= timePct };
}
