import { useStored } from './store';
import type { ItemStatus } from './plan';

export interface QuizRecord { best: number; last: number; attempts: number; total: number }
export interface LabRecord { done: boolean; notes: string; doneAt?: string }
export interface Highlight { id: string; chapter: string; text: string; note: string; createdAt: string; block?: string; start?: number }

export const useStatus = () => useStored<Record<string, ItemStatus>>('status', {});
export const useQuiz = () => useStored<Record<string, QuizRecord>>('quiz', {});
export const useLabs = () => useStored<Record<string, LabRecord>>('labs', {});
export const useHighlights = () => useStored<Highlight[]>('highlights', []);
/** Furthest point read in each chapter (0..1) and the last scroll position, for honest progress and resume. */
export interface ReadRecord { max: number; pos: number; at: string }
export const useReading = () => useStored<Record<string, ReadRecord>>('reading', {});
export const useActivity = () => useStored<string[]>('activity', []); // ISO dates with any study activity

export function streak(days: string[], today: string): number {
  const set = new Set(days);
  let n = 0;
  const d = new Date(today + 'T00:00:00Z');
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}
