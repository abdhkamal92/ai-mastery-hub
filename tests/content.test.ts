import { describe, expect, it } from 'vitest';
import { CHAPTERS, GLOSSARY } from '../src/content';
import { INTERACTIVES } from '../src/interactives/registry';

describe('content integrity', () => {
  it('has 22 chapters with unique ids', () => {
    expect(CHAPTERS).toHaveLength(22);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(22);
  });
  it('every quiz answer index is valid and every chapter has a lab and sources', () => {
    for (const c of CHAPTERS) {
      expect(c.quiz.length, c.id).toBeGreaterThan(0);
      for (const q of c.quiz) {
        expect(q.answer, `${c.id}: ${q.q}`).toBeGreaterThanOrEqual(0);
        expect(q.answer, `${c.id}: ${q.q}`).toBeLessThan(q.options.length);
      }
      expect(c.lab.steps.length, c.id).toBeGreaterThan(1);
      expect(c.sources.length, c.id).toBeGreaterThan(0);
      for (const s of c.sources) expect(s.url, c.id).toMatch(/^https:\/\//);
    }
  });
  it('every referenced interactive exists, and all 10 interactivity types are used', () => {
    const used = new Set<number>();
    for (const c of CHAPTERS) for (const b of c.blocks) if (b.type === 'interactive') {
      expect(INTERACTIVES[b.id], `${c.id} → ${b.id}`).toBeDefined();
      used.add(INTERACTIVES[b.id].type);
    }
    expect([...used].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it('platform chapters carry an as-of date', () => {
    for (const c of CHAPTERS.filter((c) => c.track === 'B')) expect(c.asOf, c.id).toBeTruthy();
  });
  it('glossary terms are unique and point to real chapters', () => {
    const ids = new Set(CHAPTERS.map((c) => c.id));
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(GLOSSARY.length);
    for (const g of GLOSSARY) expect(ids.has(g.chapter), g.term).toBe(true);
  });
});

import { CRASH_MAP, TOPICS } from '../src/content/topics';
import { CHAPTERS as ALL } from '../src/content';
describe('topic and crash-course maps', () => {
  it('point only at existing chapters', () => {
    const ids = new Set(ALL.map((c) => c.id));
    for (const t of [...TOPICS, ...CRASH_MAP]) for (const c of t.chapters) expect(ids.has(c), c).toBe(true);
  });
  it('cover all 12 crash-course modules', () => {
    expect(CRASH_MAP.map((m) => m.module)).toEqual(Array.from({ length: 12 }, (_, i) => `M${i + 1}`));
  });
});
