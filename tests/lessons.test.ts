import { describe, expect, it } from 'vitest';
import { buildLessons, dayDiff, goalStatus, lessonDone, missed, neighbours, nextLesson, pickDaily, shuffleSeeded, type DailyQ } from '../src/lib/lessons';

const man = {
  v02: { module: 'a1', n: 2, title: 'B', duration: 540 },
  v01: { module: 'a1', n: 1, title: 'A', duration: 500 },
  v03: { module: 'b1', n: 1, title: 'C', duration: 600 },
  v99: { module: 'zz', n: 1, title: 'not in the course', duration: 60 },
};
const q = (ref: string, kind: 'case' | 'concept', module = 'a1'): DailyQ => ({ ref, kind, module, q: ref, options: ['x', 'y'], answer: 0, why: '' });

describe('lessons', () => {
  const ls = buildLessons(['a1', 'b1'], man);
  it('orders by module, then video number, and drops videos outside the course', () => {
    expect(ls.map((l) => l.id)).toEqual(['v01', 'v02', 'v03']);
    expect(ls[0].minutes).toBe(8);
  });
  it('needs both the video and the reading', () => {
    expect(lessonDone(ls[0], { v01: '2026-12-01' }, {})).toBe(false);
    expect(lessonDone(ls[0], {}, { a1: { max: 1 } })).toBe(false);
    expect(lessonDone(ls[0], { v01: '2026-12-01' }, { a1: { max: 0.95 } })).toBe(true);
  });
  it('finds the next lesson and the neighbours', () => {
    expect(nextLesson(ls, (l) => l.id === 'v01')?.id).toBe('v02');
    expect(neighbours(ls, 'v02')).toMatchObject({ prev: { id: 'v01' }, next: { id: 'v03' } });
  });
});

describe('daily check', () => {
  const cases = ['c1', 'c2', 'c3', 'c4'].map((r) => q(r, 'case'));
  const concepts = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6'].map((r) => q(r, 'concept'));
  it('gives one case and two concept questions, the same all day', () => {
    const a = pickDaily('2026-12-28', cases, concepts, {});
    expect(a.map((x) => x.kind)).toEqual(['case', 'concept', 'concept']);
    expect(pickDaily('2026-12-28', cases, concepts, {}).map((x) => x.ref)).toEqual(a.map((x) => x.ref));
  });
  it('keeps what was chosen today', () => {
    const h = { '2026-12-28': { qs: ['c3', 'k6', 'k1'], answers: {}, right: {} } };
    expect(pickDaily('2026-12-28', cases, concepts, h).map((x) => x.ref)).toEqual(['c3', 'k6', 'k1']);
  });
  it('brings a wrong answer back after two days, and not after it was answered right', () => {
    const h = { '2026-12-20': { qs: ['c2', 'k1', 'k2'], answers: {}, right: { c2: false, k1: true, k2: true } } };
    expect(missed(h, '2026-12-21')).toEqual([]);
    expect(missed(h, '2026-12-22')).toEqual(['c2']);
    expect(pickDaily('2026-12-22', cases, concepts, h)[0].ref).toBe('c2');
    const later = { ...h, '2026-12-22': { qs: ['c2'], answers: {}, right: { c2: true } } };
    expect(missed(later, '2026-12-25')).toEqual([]);
  });
  it('does not repeat a question shown in the last two weeks while others are left', () => {
    const h = { '2026-12-27': { qs: ['c1', 'k1', 'k2'], answers: {}, right: { c1: true, k1: true, k2: true } } };
    const refs = pickDaily('2026-12-28', cases, concepts, h).map((x) => x.ref);
    expect(refs).not.toContain('c1');
    expect(refs).not.toContain('k1');
  });
});

describe('goal', () => {
  it('compares lessons done with time used', () => {
    expect(dayDiff('2026-12-01', '2026-12-31')).toBe(30);
    const s = goalStatus({ title: 'x', start: '2026-12-01', target: '2026-12-31' }, 5, 10, '2026-12-16');
    expect(s).toEqual({ pct: 50, timePct: 50, daysLeft: 15, onTrack: true });
    expect(goalStatus({ title: 'x', start: '2026-12-01', target: '2026-12-31' }, 1, 10, '2026-12-16').onTrack).toBe(false);
  });
  it('shuffleSeeded is stable and keeps every item', () => {
    const a = shuffleSeeded([0, 1, 2, 3, 4], 'v01.c.0');
    expect(shuffleSeeded([0, 1, 2, 3, 4], 'v01.c.0')).toEqual(a);
    expect([...a].sort()).toEqual([0, 1, 2, 3, 4]);
  });
});
