import { useMemo } from 'react';
import { CHAPTERS } from '../content';
import { planSchedule } from './plan';
import { useStatus } from './progress';
import { useSettings } from './settings';
import { todayIso } from './srs';

export function usePlan() {
  const [s] = useSettings();
  const [status] = useStatus();
  const start = s.startDate || todayIso();
  return useMemo(() => planSchedule(CHAPTERS, start, status), [start, status]);
}
