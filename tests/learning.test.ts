import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content';
import { PREREQS } from '../src/content/prereqs';
import { layered } from '../src/lib/graph';
import { chapterMastery, estimateFinish, heatmap, pickAdaptive, qid, questionScore, recordAnswers, todaysMission, weakest } from '../src/lib/learning';
import { rng } from '../src/lib/quiz';

const empty = { stats: {}, reading: {}, labs: {}, cards: {}, termsByChapter: {} };

describe('learning engine', () => {
  it('records a mistake and resolves it after two right answers in a row', () => {
    let r = recordAnswers({}, [], 'a1', [{ index: 0, correct: false, chosen: 'x' }], '2026-12-01');
    expect(r.mistakes).toHaveLength(1);
    r = recordAnswers(r.stats, r.mistakes, 'a1', [{ index: 0, correct: true, chosen: 'y' }], '2026-12-02');
    expect(r.mistakes[0].fixes).toBe(1);
    r = recordAnswers(r.stats, r.mistakes, 'a1', [{ index: 0, correct: false, chosen: 'x' }], '2026-12-03');
    expect(r.mistakes[0].fixes).toBe(0);
    r = recordAnswers(r.stats, r.mistakes, 'a1', [{ index: 0, correct: true, chosen: 'y' }], '2026-12-04');
    r = recordAnswers(r.stats, r.mistakes, 'a1', [{ index: 0, correct: true, chosen: 'y' }], '2026-12-05');
    expect(r.mistakes).toHaveLength(0);
    expect(r.stats[qid('a1', 0)]).toMatchObject({ right: 3, wrong: 2 });
  });
  it('weights recent answers more', () => {
    expect(questionScore({ right: 1, wrong: 1, recent: [false, true], at: '' })!).toBeGreaterThan(0.5);
    expect(questionScore(undefined)).toBeUndefined();
  });
  it('mastery rewards quiz accuracy most, and untouched chapters are not "weak"', () => {
    const ch = CHAPTERS[0];
    const stats = Object.fromEntries(ch.quiz.map((_, i) => [qid(ch.id, i), { right: 1, wrong: 0, recent: [true], at: '2026-12-01' }]));
    const m = chapterMastery(ch, { ...empty, stats });
    expect(m.score).toBeCloseTo(0.55);
    const all = CHAPTERS.map((c) => chapterMastery(c, { ...empty, stats }));
    expect(weakest(all).map((x) => x.chapter)).toEqual([ch.id]);
  });
  it('adaptive review puts open mistakes first and only uses reached chapters', () => {
    const r = recordAnswers({}, [], 'a2', [{ index: 1, correct: false, chosen: 'x' }], '2026-12-01');
    const ms = Object.fromEntries(CHAPTERS.map((c) => [c.id, chapterMastery(c, { ...empty, stats: r.stats })]));
    const picks = pickAdaptive(CHAPTERS, ms, r.stats, r.mistakes, '2026-12-10', 6, rng(1));
    expect(picks[0]).toMatchObject({ chapter: 'a2', index: 1 });
    expect(picks.every((p) => p.chapter === 'a2')).toBe(true);
  });
  it('heatmap is 16 Monday-first weeks ending this week', () => {
    const g = heatmap({ '2026-12-16': 4 }, [], '2026-12-17', 16);
    expect(g).toHaveLength(16);
    expect(new Date(g[0][0].date + 'T00:00:00Z').getUTCDay()).toBe(1);
    expect(g.flat().find((c) => c.date === '2026-12-16')!.n).toBe(4);
  });
  it('finish date uses real pace after a week, the plan before', () => {
    expect(estimateFinish([1, 0, 0, 0], '2026-12-10', '2026-12-12', '2027-03-01').basis).toBe('plan');
    const e = estimateFinish([1, 1, 0, 0], '2026-12-01', '2026-12-14', '2027-03-01');
    expect(e).toMatchObject({ basis: 'pace', date: '2026-12-28' });
  });
  it('mission fits the daily budget', () => {
    const m = todaysMission({ hoursPerWeek: 7, dueCards: 10, openMistakes: 2, next: { id: 'a3', title: 'T', minutes: 60, read: 0 } });
    expect(m.minutes).toBe(60);
    expect(m.steps.map((s) => s.kind)).toEqual(['cards', 'mistakes', 'read']);
    expect(m.steps.reduce((a, s) => a + s.minutes, 0)).toBeLessThanOrEqual(60);
  });
  it('prerequisites form a DAG over all chapters', () => {
    const ids = CHAPTERS.map((c) => c.id);
    expect(Object.keys(PREREQS).sort()).toEqual([...ids].sort());
    const { layers } = layered(PREREQS, ids);
    expect(layers.flat().sort()).toEqual([...ids].sort());
  });
});
