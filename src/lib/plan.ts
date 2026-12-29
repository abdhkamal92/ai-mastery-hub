import type { Chapter } from '../content/types';
import { addDays } from './srs';

export type ItemStatus = 'not-started' | 'in-progress' | 'done';

export interface PlannedItem {
  chapter: Chapter;
  start: string;
  end: string;
  status: ItemStatus;
}

/** Monday on or before the given date. */
export function weekStart(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  const dow = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -dow);
}

/** Lab, quiz and review time per chapter on top of its reading minutes (calibrated so 5 h/week is about 17 weeks for the whole course; counted per source chapter folded into a module). */
export const EXTRA_MINUTES = 70;

/**
 * Lay chapters on the calendar in order, each taking (reading minutes + lab/quiz time) at the
 * learner's weekly hours. Changing hours per week stretches or compresses the whole plan.
 */
export function planSchedule(chapters: Chapter[], startIso: string, status: Record<string, ItemStatus>, hoursPerWeek = 5): PlannedItem[] {
  const perDay = (Math.max(0.5, hoursPerWeek) * 60) / 7;
  const ordered = chapters; // already in module order
  let cursor = 0;
  return ordered.map((c) => {
    const days = (c.minutes + EXTRA_MINUTES * (c.parts?.length ?? 1)) / perDay; // quiz and lab time for each folded-in chapter
    const s = Math.floor(cursor);
    const e = Math.max(s, Math.ceil(cursor + days) - 1);
    cursor += days;
    return { chapter: c, start: addDays(startIso, s), end: addDays(startIso, e), status: status[c.id] ?? 'not-started' };
  });
}

export function nextItem(items: PlannedItem[]): PlannedItem | undefined {
  return items.find((i) => i.status === 'in-progress') ?? items.find((i) => i.status === 'not-started');
}

/** Chapter progress from evidence, not from opening it: 40% reading, 30% best quiz score, 30% lab. */
export interface Evidence { read: number; quiz?: { best: number; total: number }; lab?: boolean }
export function chapterProgress(e: Evidence): number {
  const read = Math.min(1, Math.max(0, e.read));
  const quiz = e.quiz && e.quiz.total ? e.quiz.best / e.quiz.total : 0;
  return 0.4 * read + 0.3 * quiz + 0.3 * (e.lab ? 1 : 0);
}
export function percentDone(ids: string[], evidence: (id: string) => Evidence): number {
  if (!ids.length) return 0;
  return Math.round((ids.reduce((a, id) => a + chapterProgress(evidence(id)), 0) / ids.length) * 100);
}

/** Days behind (positive) or ahead (negative) of plan for the next unfinished item. */
export function scheduleSlip(items: PlannedItem[], today: string): number {
  const n = nextItem(items);
  if (!n) return 0;
  const diff = (Date.parse(today) - Date.parse(n.end)) / 864e5;
  return diff > 0 ? Math.round(diff) : 0;
}
