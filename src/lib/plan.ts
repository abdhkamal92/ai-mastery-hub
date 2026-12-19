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

/**
 * Lay chapters on the calendar: each week's chapters share that week, split evenly.
 * Dependencies are sequential within a track; Track B and C build on Track A.
 */
export function planSchedule(chapters: Chapter[], startIso: string, status: Record<string, ItemStatus>): PlannedItem[] {
  const start = startIso;
  const byWeek = new Map<number, Chapter[]>();
  chapters.forEach((c) => byWeek.set(c.week, [...(byWeek.get(c.week) ?? []), c]));
  const out: PlannedItem[] = [];
  for (const [week, list] of [...byWeek.entries()].sort((a, b) => a[0] - b[0])) {
    const ws = addDays(start, (week - 1) * 7);
    const span = Math.floor(7 / list.length);
    list.forEach((c, i) => {
      const s = addDays(ws, i * span);
      const e = i === list.length - 1 ? addDays(ws, 6) : addDays(s, span - 1);
      out.push({ chapter: c, start: s, end: e, status: status[c.id] ?? 'not-started' });
    });
  }
  return out;
}

export function nextItem(items: PlannedItem[]): PlannedItem | undefined {
  return items.find((i) => i.status === 'in-progress') ?? items.find((i) => i.status === 'not-started');
}

export function percentDone(items: PlannedItem[]): number {
  if (!items.length) return 0;
  const score = items.reduce((a, i) => a + (i.status === 'done' ? 1 : i.status === 'in-progress' ? 0.5 : 0), 0);
  return Math.round((score / items.length) * 100);
}

/** Days behind (positive) or ahead (negative) of plan for the next unfinished item. */
export function scheduleSlip(items: PlannedItem[], today: string): number {
  const n = nextItem(items);
  if (!n) return 0;
  const diff = (Date.parse(today) - Date.parse(n.end)) / 864e5;
  return diff > 0 ? Math.round(diff) : 0;
}
