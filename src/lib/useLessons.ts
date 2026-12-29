import { useMemo } from 'react';
import { CHAPTERS } from '../content';
import { MODULE_ORDER } from '../content/academy';
import { moduleOf, partsOf } from '../content/modules';
import casesJson from '../content/videos/cases.json';
import { useWatched } from '../components/VideoLesson';
import { buildLessons, DEFAULT_GOAL_TITLE, lessonDone, lessonStarted, nextLesson, type DailyHistory, type DailyQ, type Goal, type Lesson } from './lessons';
import { useReading } from './progress';
import { todayIso } from './srs';
import { useStored } from './store';
import { VIDEO_MANIFEST } from './videos';

/** Every lesson (one per video) in teaching order. */
export const LESSONS: Lesson[] = buildLessons(MODULE_ORDER, VIDEO_MANIFEST, partsOf);
export const lessonsOf = (module: string) => LESSONS.filter((l) => l.module === module);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

export interface Case { ref: string; video: string; module: string; q: string; options: string[]; answer: number; why: string }
/** Checkpoint questions from the videos: real situations with one best action. */
export const CASES: Case[] = (casesJson as Case[]).map((c) => ({ ...c, module: moduleOf(c.module) }));
export const casesOf = (module: string) => CASES.filter((c) => c.module === module);

/** Pools for the daily check: a case from the videos, concept questions from the module quizzes. */
export const DAILY_CASES: DailyQ[] = CASES.map((c) => ({ ...c, kind: 'case' }));
export const DAILY_CONCEPTS: DailyQ[] = CHAPTERS.flatMap((ch) => ch.quiz.map((q, i) => ({ ref: `${ch.id}:${i}`, kind: 'concept' as const, module: ch.id, q: q.q, options: q.options, answer: q.answer, why: q.why })));

export const useDaily = () => useStored<DailyHistory>('daily', {});
export const useVideoPos = () => useStored<Record<string, number>>('video-pos', {});

export function useGoal(): [Goal, (g: Goal) => void] {
  const [g, set] = useStored<Goal | null>('goal', null);
  const fallback = useMemo<Goal>(() => {
    const start = todayIso();
    const d = new Date(start + 'T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + 6);
    return { title: DEFAULT_GOAL_TITLE, start, target: d.toISOString().slice(0, 10) };
  }, []);
  return [g ?? fallback, set];
}

/** Lesson progress from the watched videos and the module readings. */
export function useLessonProgress() {
  const [watched] = useWatched();
  const [reading] = useReading();
  const [pos] = useVideoPos();
  return useMemo(() => {
    const done = (l: Lesson) => lessonDone(l, watched, reading);
    const started = (l: Lesson) => lessonStarted(l, watched, reading, pos);
    const count = LESSONS.filter(done).length;
    return { done, started, count, total: LESSONS.length, next: nextLesson(LESSONS, done) ?? LESSONS[0], watched, reading };
  }, [watched, reading, pos]);
}
