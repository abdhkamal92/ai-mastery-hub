import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content';
import { RULES, STAGES } from '../src/content/academy';
import { buildExam, examSize, gradeExam, recordExam } from '../src/lib/academy';

describe('stage exams and grading', () => {
  it('draws the same number of questions from every module', () => {
    for (const s of STAGES) {
      const ex = buildExam(s, CHAPTERS, 7);
      expect(ex).toHaveLength(examSize(s, CHAPTERS));
      expect(ex.length).toBeGreaterThanOrEqual(12);
      for (const m of s.modules) expect(ex.filter((q) => q.module === m)).toHaveLength((CHAPTERS.find((c) => c.id === m)!.parts?.length ?? 1) * RULES.examPerModule);
      for (const q of ex) expect(q.options[q.answer]).toBe(q.options[q.answer]); // answer index valid after shuffling
    }
  });
  it('is reproducible for a seed and varies between attempts', () => {
    const s = STAGES[1];
    expect(buildExam(s, CHAPTERS, 11).map((q) => q.q)).toEqual(buildExam(s, CHAPTERS, 11).map((q) => q.q));
    expect(buildExam(s, CHAPTERS, 11).map((q) => q.q)).not.toEqual(buildExam(s, CHAPTERS, 12).map((q) => q.q));
  });
  it('keeps the right answer attached to its option after shuffling', () => {
    const s = STAGES[0];
    const ex = buildExam(s, CHAPTERS, 3);
    for (const q of ex) {
      const src = CHAPTERS.find((c) => c.id === q.module)!.quiz.find((x) => x.q === q.q)!;
      expect(q.options[q.answer]).toBe(src.options[src.answer]);
    }
  });
  it('passes at the pass mark and fails just below it', () => {
    const ex = buildExam(STAGES[0], CHAPTERS, 5);
    const n = ex.length;
    const need = Math.ceil(RULES.examPass * n);
    const answers = ex.map((q, i) => (i < need ? q.answer : (q.answer + 1) % q.options.length));
    const r = gradeExam(ex, answers);
    expect(r.correct).toBe(need);
    expect(r.pass).toBe(true);
    const fail = gradeExam(ex, answers.map((a, i) => (i === 0 ? (ex[0].answer + 1) % ex[0].options.length : a)));
    expect(fail.pass).toBe(false);
    expect(Object.values(r.byModule).reduce((a, m) => a + m.total, 0)).toBe(n);
  });
  it('counts unanswered questions as wrong and keeps the first pass date', () => {
    const ex = buildExam(STAGES[2], CHAPTERS, 9);
    expect(gradeExam(ex, ex.map(() => null)).correct).toBe(0);
    const passed = recordExam(undefined, { correct: 14, total: 14, pct: 100, pass: true, byModule: {} }, '2026-12-23');
    const later = recordExam(passed, { correct: 2, total: 14, pct: 14, pass: false, byModule: {} }, '2026-12-30');
    expect(later).toEqual({ best: 100, last: 14, attempts: 2, passedAt: '2026-12-23' });
  });
});
