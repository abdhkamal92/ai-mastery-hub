import { STAGES, RULES, type Stage, type StageId } from '../content/academy';
import type { Chapter, QuizQuestion } from '../content/types';
import { rng, shuffleQuiz, type ShuffledQuestion } from './quiz';

export interface QuizBest { best: number; total: number }
export interface ExamRecord { best: number; last: number; attempts: number; passedAt?: string }

export function moduleComplete(q: QuizBest | undefined): boolean {
  return !!q && q.total > 0 && q.best / q.total >= RULES.moduleQuizPass;
}

export interface StageState {
  stage: Stage;
  complete: number;
  total: number;
  /** modules still below the quiz pass mark */
  missing: string[];
  unlocked: boolean;
  passed: boolean;
  best?: number;
}

export function stageState(stage: Stage, quiz: Record<string, QuizBest | undefined>, exams: Record<string, ExamRecord | undefined>): StageState {
  const missing = stage.modules.filter((m) => !moduleComplete(quiz[m]));
  const ex = exams[stage.id];
  return { stage, complete: stage.modules.length - missing.length, total: stage.modules.length, missing, unlocked: missing.length === 0, passed: !!ex?.passedAt, best: ex?.best };
}

/** The stage the learner is working on: the first one whose exam is not passed yet. */
export function currentStage(quiz: Record<string, QuizBest | undefined>, exams: Record<string, ExamRecord | undefined>): StageState {
  const all = STAGES.map((s) => stageState(s, quiz, exams));
  return all.find((s) => !s.passed) ?? all[all.length - 1];
}

export interface ExamQuestion extends ShuffledQuestion { module: string }

/** Question ranges of a module: one per folded-in chapter, so a merged module is examined on all its parts. */
export function quizParts(ch: Chapter): [number, number][] {
  const starts = (ch.parts ?? [{ quizStart: 0 }]).map((p) => p.quizStart);
  return starts.map((s, i) => [s, starts[i + 1] ?? ch.quiz.length]);
}
/** How many questions a stage exam has: RULES.examPerModule from each part of each module. */
export function examSize(stage: Stage, chapters: Chapter[]): number {
  return stage.modules.reduce((a, id) => { const ch = chapters.find((c) => c.id === id); return a + (ch ? quizParts(ch).reduce((b, [x, y]) => b + Math.min(RULES.examPerModule, y - x), 0) : 0); }, 0);
}

/** Draw RULES.examPerModule questions from each part of each module's quiz bank, in a seeded random order, with shuffled options. */
export function buildExam(stage: Stage, chapters: Chapter[], seed: number): ExamQuestion[] {
  const r = rng(seed);
  const picked: { q: QuizQuestion; module: string }[] = [];
  for (const id of stage.modules) {
    const ch = chapters.find((c) => c.id === id);
    if (!ch) continue;
    for (const [from, to] of quizParts(ch)) {
      const idx = Array.from({ length: to - from }, (_, i) => from + i);
      for (let i = idx.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [idx[i], idx[j]] = [idx[j], idx[i]];
      }
      idx.slice(0, RULES.examPerModule).forEach((i) => picked.push({ q: ch.quiz[i], module: id }));
    }
  }
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }
  const shuffled = shuffleQuiz(picked.map((p) => p.q), seed ^ 0x9e3779b9);
  return shuffled.map((q, i) => ({ ...q, module: picked[i].module }));
}

export interface ExamResult {
  correct: number;
  total: number;
  pct: number;
  pass: boolean;
  byModule: Record<string, { correct: number; total: number }>;
}

/** Grade answers (index of the chosen option as displayed; null = unanswered, counted wrong). */
export function gradeExam(questions: ExamQuestion[], answers: (number | null)[]): ExamResult {
  const byModule: ExamResult['byModule'] = {};
  let correct = 0;
  questions.forEach((q, i) => {
    const ok = answers[i] === q.answer;
    if (ok) correct++;
    const m = (byModule[q.module] ??= { correct: 0, total: 0 });
    m.total++;
    if (ok) m.correct++;
  });
  const total = questions.length;
  const pct = total ? Math.round((correct / total) * 100) : 0;
  return { correct, total, pct, pass: total > 0 && correct / total >= RULES.examPass, byModule };
}

export function recordExam(prev: ExamRecord | undefined, r: ExamResult, today: string): ExamRecord {
  return { best: Math.max(prev?.best ?? 0, r.pct), last: r.pct, attempts: (prev?.attempts ?? 0) + 1, passedAt: prev?.passedAt ?? (r.pass ? today : undefined) };
}

/* ---------------- Certificates ---------------- */

export interface Certificate { id: string; stage: StageId; name: string; score: number; date: string }

export const normName = (s: string) => s.trim().replace(/\s+/g, ' ');

/** FNV-1a 32-bit: a short checksum, not a signature. */
function fnv(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** ID like AMH-F-20261223-3KQ9ZD: hub, stage, date, and a checksum over name, stage, score and date. */
export function certificateId(stage: StageId, name: string, score: number, date: string): string {
  const code = STAGES.find((s) => s.id === stage)!.code;
  const sum = fnv(`${normName(name).toLowerCase()}|${stage}|${score}|${date}`).toString(36).toUpperCase().padStart(7, '0').slice(-6);
  return `AMH-${code}-${date.replace(/-/g, '')}-${sum}`;
}

export function issueCertificate(stage: StageId, name: string, score: number, date: string): Certificate {
  const n = normName(name);
  return { id: certificateId(stage, n, score, date), stage, name: n, score, date };
}

/** Checks that an ID matches the name, stage, score and date printed with it. It catches typos and edits, not forgery. */
export function verifyCertificate(c: Certificate): boolean {
  return /^AMH-[FALS]-\d{8}-[0-9A-Z]{6}$/.test(c.id) && certificateId(c.stage, c.name, c.score, c.date) === c.id;
}

/** Parse an ID back into its stage and date. */
export function parseCertificateId(id: string): { stage: StageId; date: string } | null {
  const m = /^AMH-([FALS])-(\d{4})(\d{2})(\d{2})-[0-9A-Z]{6}$/.exec(id.trim().toUpperCase());
  if (!m) return null;
  const stage = STAGES.find((s) => s.code === m[1])!.id;
  return { stage, date: `${m[2]}-${m[3]}-${m[4]}` };
}

/** The next module to study: the first one, in module order, whose quiz is not yet at the pass mark. */
export function nextModule(order: string[], quiz: Record<string, QuizBest | undefined>): string | undefined {
  return order.find((id) => !moduleComplete(quiz[id]));
}
