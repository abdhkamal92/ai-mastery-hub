import { useCallback, useMemo } from 'react';
import { CHAPTERS, chapterById, labsDone } from '../content';
import { percentDone, planSchedule, type Evidence } from './plan';
import { useLabs, useQuiz, useReading, useStatus } from './progress';
import { useSettings } from './settings';
import { todayIso } from './srs';

export function usePlan() {
  const [s] = useSettings();
  const [status] = useStatus();
  const start = s.startDate || todayIso();
  return useMemo(() => planSchedule(CHAPTERS, start, status, s.hoursPerWeek), [start, status, s.hoursPerWeek]);
}

/** Evidence-based progress (reading, quiz, lab) for one chapter or the whole course. */
export function useProgress() {
  const [reading] = useReading();
  const [quiz] = useQuiz();
  const [labs] = useLabs();
  const evidence = useCallback((id: string): Evidence => ({ read: reading[id]?.max ?? 0, quiz: quiz[id], lab: (() => { const ch = chapterById(id); return ch ? labsDone(ch, labs) : labs[id]?.done; })() }), [reading, quiz, labs]);
  const overall = useMemo(() => percentDone(CHAPTERS.map((c) => c.id), evidence), [evidence]);
  return { evidence, overall };
}
