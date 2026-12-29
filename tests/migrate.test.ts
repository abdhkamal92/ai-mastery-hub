import { describe, expect, it } from 'vitest';
import { migrateToModules, MIGRATION_KEY, type ModuleLayout } from '../src/lib/migrate';

const layout: ModuleLayout[] = [
  { id: 'a1', parts: [{ id: 'a1', blockStart: 0, blocks: 10, quizStart: 0, quiz: 4 }, { id: 'd1', blockStart: 12, blocks: 30, quizStart: 4, quiz: 6 }] },
  { id: 'a3', parts: [{ id: 'a3', blockStart: 0, blocks: 8, quizStart: 0, quiz: 5 }] },
];

describe('progress migration to merged modules', () => {
  it('re-keys a folded-in chapter onto its module', () => {
    const out = migrateToModules({
      status: { a1: 'done', d1: 'in-progress', a3: 'done' },
      quiz: { a1: { best: 4, last: 3, attempts: 2, total: 4 }, d1: { best: 5, last: 5, attempts: 1, total: 6 } },
      reading: { a1: { max: 1, pos: 0.3, at: '2026-12-01' }, d1: { max: 0.5, pos: 0.9, at: '2026-12-05' } },
      highlights: [{ chapter: 'd1', block: 'b3', text: 'x' }, { chapter: 'a1', block: 'b2', text: 'y' }],
      qstats: { 'a1:2': { right: 1 }, 'd1:0': { right: 2 }, 'v01:1': { right: 3 } },
      mistakes: [{ qid: 'd1:5', chapter: 'd1' }],
      slides: { a1: { n: 3, total: 9 }, d1: { n: 2, total: 8 } },
    }, layout);
    expect(out.status).toEqual({ a1: 'in-progress', a3: 'done' });
    expect(out.quiz).toEqual({ a1: { best: 9, last: 8, attempts: 2, total: 10 } });
    expect(out.reading).toEqual({ a1: { max: 0.63, pos: 0.3, at: '2026-12-05' } });
    expect(out.highlights).toEqual([{ chapter: 'a1', block: 'b15', text: 'x' }, { chapter: 'a1', block: 'b2', text: 'y' }]);
    expect(out.qstats).toEqual({ 'a1:2': { right: 1 }, 'a1:4': { right: 2 }, 'v01:1': { right: 3 } });
    expect(out.mistakes).toEqual([{ qid: 'a1:9', chapter: 'a1' }]);
    expect(out.slides).toEqual({ a1: { n: 3, total: 9 } });
    expect(out[MIGRATION_KEY]).toBeTruthy();
  });

  it('counts an unattempted part as zero but keeps its questions in the total', () => {
    const out = migrateToModules({ quiz: { d1: { best: 6, last: 6, attempts: 1, total: 6 } } }, layout);
    expect(out.quiz).toEqual({ a1: { best: 6, last: 6, attempts: 1, total: 10 } });
  });

  it('runs only once', () => {
    const once = migrateToModules({ status: { d1: 'done' } }, layout);
    const twice = migrateToModules({ ...once, status: { d1: 'done' } }, layout);
    expect(twice.status).toEqual({ d1: 'done' });
  });
});
