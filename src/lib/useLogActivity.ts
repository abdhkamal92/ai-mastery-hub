import { useCallback } from 'react';
import { useActivity } from './progress';
import { bump } from './learning';
import { useActivityLog } from './useLearning';
import { todayIso } from './srs';

/** Count a study event today (heatmap + streak). */
export function useLogActivity(): (n?: number) => void {
  const [, setLog] = useActivityLog();
  const [, setActivity] = useActivity();
  return useCallback(
    (n = 1) => {
      const t = todayIso();
      setLog((l) => bump(l, t, n));
      setActivity((a) => (a.includes(t) ? a : [...a, t].slice(-400)));
    },
    [setLog, setActivity],
  );
}
