import { labsDone } from '../content/labs';
import { moduleNo } from '../content/academy';
/**
 * Learning engine: per-question history, a mistakes notebook, chapter (concept) mastery,
 * adaptive review selection, activity counts for the heatmap, and a pace-based finish date.
 * Pure functions here; hooks at the bottom.
 */
import type { Chapter, QuizQuestion } from '../content/types';
import { addDays } from './srs';

export interface QStat {
  right: number;
  wrong: number;
  /** Most recent results, newest last, at most 5. */
  recent: boolean[];
  at: string; // ISO date of the last attempt
}
export interface Mistake {
  qid: string;
  chapter: string;
  chosen: string; // the option text picked
  at: string;
  /** Correct answers in a row since the mistake; resolved at 2. */
  fixes: number;
}
export type QStats = Record<string, QStat>;

export const qid = (chapter: string, index: number) => `${chapter}:${index}`;
export const RESOLVE_AFTER = 2;

export function parseQid(id: string): { chapter: string; index: number } {
  const [chapter, i] = id.split(':');
  return { chapter, index: Number(i) };
}

/** Record answers to questions (by original index). Returns new stats and mistakes. */
export function recordAnswers(
  stats: QStats,
  mistakes: Mistake[],
  chapter: string,
  results: { index: number; correct: boolean; chosen: string }[],
  today: string,
): { stats: QStats; mistakes: Mistake[] } {
  const s = { ...stats };
  let m = [...mistakes];
  for (const r of results) {
    const id = qid(chapter, r.index);
    const prev = s[id] ?? { right: 0, wrong: 0, recent: [], at: today };
    s[id] = { right: prev.right + (r.correct ? 1 : 0), wrong: prev.wrong + (r.correct ? 0 : 1), recent: [...prev.recent, r.correct].slice(-5), at: today };
    const open = m.find((x) => x.qid === id);
    if (!r.correct) {
      m = open ? m.map((x) => (x.qid === id ? { ...x, chosen: r.chosen, at: today, fixes: 0 } : x)) : [...m, { qid: id, chapter, chosen: r.chosen, at: today, fixes: 0 }];
    } else if (open) {
      const fixes = open.fixes + 1;
      m = fixes >= RESOLVE_AFTER ? m.filter((x) => x.qid !== id) : m.map((x) => (x.qid === id ? { ...x, fixes } : x));
    }
  }
  return { stats: s, mistakes: m };
}

/** Accuracy over recent attempts, weighting newer ones more. undefined = never attempted. */
export function questionScore(st: QStat | undefined): number | undefined {
  if (!st || !st.recent.length) return undefined;
  let num = 0;
  let den = 0;
  st.recent.forEach((ok, i) => {
    const w = 1 + i; // newer attempts weigh more
    num += ok ? w : 0;
    den += w;
  });
  return num / den;
}

export interface MasteryInputs {
  stats: QStats;
  reading: Record<string, { max: number }>;
  labs: Record<string, { done: boolean }>;
  /** SRS states by glossary term. */
  cards: Record<string, { interval: number; reps: number }>;
  /** Glossary terms per chapter. */
  termsByChapter: Record<string, string[]>;
}

export interface Mastery {
  chapter: string;
  score: number; // 0..1
  quiz?: number;
  reading: number;
  lab: boolean;
  cards?: number;
  touched: boolean;
}

/**
 * Mastery of a chapter's concepts: what you can answer matters most.
 * 55% quiz accuracy (recency-weighted, unanswered questions count as 0 once any are tried),
 * 20% reading depth, 15% lab, 10% flashcards known (interval of a week or more).
 */
export function chapterMastery(ch: Chapter, inp: MasteryInputs): Mastery {
  const scores = ch.quiz.map((_, i) => questionScore(inp.stats[qid(ch.id, i)]));
  const tried = scores.some((x) => x !== undefined);
  const quiz = tried ? scores.reduce<number>((a, x) => a + (x ?? 0), 0) / Math.max(1, scores.length) : undefined;
  const terms = inp.termsByChapter[ch.id] ?? [];
  const reviewed = terms.filter((t) => inp.cards[t]);
  const cards = reviewed.length ? terms.filter((t) => (inp.cards[t]?.interval ?? 0) >= 6).length / terms.length : undefined;
  const reading = inp.reading[ch.id]?.max ?? 0;
  const lab = labsDone(ch, inp.labs);
  const score = 0.55 * (quiz ?? 0) + 0.2 * reading + 0.15 * (lab ? 1 : 0) + 0.1 * (cards ?? 0);
  return { chapter: ch.id, score: Math.round(score * 100) / 100, quiz, reading, lab, cards, touched: tried || reading > 0.05 || lab || reviewed.length > 0 };
}

export function overallMastery(ms: Mastery[]): number {
  if (!ms.length) return 0;
  return Math.round((ms.reduce((a, m) => a + m.score, 0) / ms.length) * 100);
}

/** Weakest touched chapters first (untouched ones are "not started", not weak). */
export function weakest(ms: Mastery[], n = 5): Mastery[] {
  return ms.filter((m) => m.touched && m.score < 0.85).sort((a, b) => a.score - b.score).slice(0, n);
}

/**
 * Pick questions for an adaptive review: open mistakes first, then questions from weak
 * chapters you have reached, preferring ones answered wrong or long ago, skipping
 * questions answered right in the last two days.
 */
export function pickAdaptive(
  chapters: Chapter[],
  ms: Record<string, Mastery>,
  stats: QStats,
  mistakes: Mistake[],
  today: string,
  n = 8,
  rand: () => number = Math.random,
): { chapter: string; index: number; q: QuizQuestion; reason: string }[] {
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const out: { chapter: string; index: number; q: QuizQuestion; reason: string }[] = [];
  const seen = new Set<string>();
  const push = (chapter: string, index: number, reason: string) => {
    const id = qid(chapter, index);
    const q = byId.get(chapter)?.quiz[index];
    if (!q || seen.has(id) || out.length >= n) return;
    seen.add(id);
    out.push({ chapter, index, q, reason });
  };
  [...mistakes].sort((a, b) => a.at.localeCompare(b.at)).forEach((m) => {
    const { chapter, index } = parseQid(m.qid);
    push(chapter, index, 'You missed this');
  });
  const recentCut = addDays(today, -2);
  const pool: { chapter: string; index: number; w: number; reason: string }[] = [];
  for (const ch of chapters) {
    const m = ms[ch.id];
    if (!m?.touched) continue;
    ch.quiz.forEach((_, i) => {
      const st = stats[qid(ch.id, i)];
      if (st && st.recent[st.recent.length - 1] && st.at > recentCut) return;
      const qs = questionScore(st);
      const w = (1 - m.score) * 2 + (qs === undefined ? 1 : 1 - qs) * 3 + (st ? Math.min(1, daysBetween(st.at, today) / 14) : 0.5);
      pool.push({ chapter: ch.id, index: i, w, reason: qs === undefined ? `New from M${moduleNo(ch.id)}` : `Weak spot in M${moduleNo(ch.id)}` });
    });
  }
  // Weighted sampling without replacement.
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, p) => a + p.w, 0);
    let r = rand() * total;
    let k = 0;
    for (; k < pool.length - 1; k++) {
      r -= pool[k].w;
      if (r <= 0) break;
    }
    const [p] = pool.splice(k, 1);
    push(p.chapter, p.index, p.reason);
  }
  return out;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
}

/** Activity counts per day: bump one. */
export function bump(log: Record<string, number>, day: string, by = 1): Record<string, number> {
  const next = { ...log, [day]: (log[day] ?? 0) + by };
  const keys = Object.keys(next).sort();
  if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) delete next[k];
  return next;
}

/** Heatmap cells: `weeks` columns ending this week, Monday-first rows. */
export function heatmap(log: Record<string, number>, activeDays: string[], today: string, weeks = 16): { date: string; n: number; future: boolean }[][] {
  const t = new Date(today + 'T00:00:00Z');
  const dow = (t.getUTCDay() + 6) % 7; // Monday = 0
  const start = addDays(today, -dow - (weeks - 1) * 7);
  const active = new Set(activeDays);
  const cols: { date: string; n: number; future: boolean }[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      col.push({ date, n: log[date] ?? (active.has(date) ? 1 : 0), future: date > today });
    }
    cols.push(col);
  }
  return cols;
}

/**
 * Finish date from your real pace: chapter-equivalents completed per active week since you started.
 * Falls back to the plan's end date when there is too little history (under 7 days or no progress).
 */
export function estimateFinish(progress: number[], firstDay: string | undefined, today: string, planEnd: string): { date: string; basis: 'pace' | 'plan'; perWeek?: number } {
  const done = progress.reduce((a, p) => a + p, 0);
  const remaining = progress.length - done;
  if (remaining <= 0.01) return { date: today, basis: 'pace' };
  if (!firstDay) return { date: planEnd, basis: 'plan' };
  const days = Math.max(1, daysBetween(firstDay, today) + 1);
  if (days < 7 || done < 0.5) return { date: planEnd, basis: 'plan' };
  const perDay = done / days;
  return { date: addDays(today, Math.ceil(remaining / perDay)), basis: 'pace', perWeek: Math.round(perDay * 7 * 10) / 10 };
}

/** Today's study mission sized to your weekly hours. */
export function todaysMission(opts: {
  hoursPerWeek: number;
  dueCards: number;
  openMistakes: number;
  next?: { id: string; title: string; minutes: number; read: number };
}): { minutes: number; steps: { kind: 'cards' | 'mistakes' | 'read' | 'quiz'; label: string; minutes: number }[] } {
  const budget = Math.max(15, Math.round((opts.hoursPerWeek * 60) / 7));
  const steps: { kind: 'cards' | 'mistakes' | 'read' | 'quiz'; label: string; minutes: number }[] = [];
  let left = budget;
  if (opts.dueCards) {
    const n = Math.min(opts.dueCards, 20);
    const m = Math.max(3, Math.round(n * 0.5));
    steps.push({ kind: 'cards', label: `Review ${n} flashcard${n > 1 ? 's' : ''}`, minutes: m });
    left -= m;
  }
  if (opts.openMistakes) {
    const n = Math.min(opts.openMistakes, 5);
    steps.push({ kind: 'mistakes', label: `Retest ${n} past mistake${n > 1 ? 's' : ''}`, minutes: n * 2 });
    left -= n * 2;
  }
  if (opts.next && left > 5) {
    const remainingRead = Math.round(opts.next.minutes * (1 - opts.next.read));
    if (remainingRead > 3) {
      const m = Math.min(left, remainingRead);
      steps.push({ kind: 'read', label: `${opts.next.read > 0.05 ? 'Continue' : 'Start'} M${moduleNo(opts.next.id)}: ${opts.next.title}`, minutes: m });
      left -= m;
    } else {
      steps.push({ kind: 'quiz', label: `Take the M${moduleNo(opts.next.id)} quiz and lab`, minutes: Math.min(left, 25) });
    }
  }
  return { minutes: budget, steps };
}
