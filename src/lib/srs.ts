/** SM-2 spaced repetition, the algorithm behind Anki's classic scheduler. */
export interface CardState {
  ease: number; // easiness factor, >= 1.3
  interval: number; // days
  reps: number;
  due: string; // ISO date (yyyy-mm-dd)
}

export const NEW_CARD = (today: string): CardState => ({ ease: 2.5, interval: 0, reps: 0, due: today });

/** grade: 0 = forgot, 3 = hard, 4 = good, 5 = easy */
export function review(s: CardState, grade: 0 | 3 | 4 | 5, today: string): CardState {
  let { ease, interval, reps } = s;
  if (grade < 3) {
    reps = 0;
    interval = 1;
  } else {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(interval * ease);
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  return { ease: Number(ease.toFixed(2)), interval, reps, due: addDays(today, interval) };
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDue(s: CardState | undefined, today: string): boolean {
  return !s || s.due <= today;
}
