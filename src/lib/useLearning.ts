import { useMemo } from 'react';
import { CHAPTERS } from '../content';
import { GLOSSARY } from '../content/glossary';
import { useStored } from './store';
import { useLabs, useReading } from './progress';
import type { CardState } from './srs';
import { chapterMastery, type Mastery, type Mistake, type QStats } from './learning';

export const useQStats = () => useStored<QStats>('qstats', {});
export const useMistakes = () => useStored<Mistake[]>('mistakes', []);
/** Study events per day (quiz answers, card reviews, reading sessions, labs) for the heatmap. */
export const useActivityLog = () => useStored<Record<string, number>>('activity-log', {});
/** Overall mastery % by date, for the weekly change. */
export const useMasteryHistory = () => useStored<Record<string, number>>('mastery-history', {});
export const useSrs = () => useStored<Record<string, CardState>>('srs', {});

export const TERMS_BY_CHAPTER: Record<string, string[]> = GLOSSARY.reduce<Record<string, string[]>>((acc, g) => {
  (acc[g.chapter] ??= []).push(g.term);
  return acc;
}, {});

export function useMastery(): { list: Mastery[]; byId: Record<string, Mastery> } {
  const [stats] = useQStats();
  const [reading] = useReading();
  const [labs] = useLabs();
  const [cards] = useSrs();
  return useMemo(() => {
    const list = CHAPTERS.map((ch) => chapterMastery(ch, { stats, reading, labs, cards, termsByChapter: TERMS_BY_CHAPTER }));
    return { list, byId: Object.fromEntries(list.map((m) => [m.chapter, m])) };
  }, [stats, reading, labs, cards]);
}
