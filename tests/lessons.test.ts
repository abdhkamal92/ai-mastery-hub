import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content';
import { LESSONS } from '../src/content/lessons';
import { lessonLabel, locate, reveal, sceneDuration, timeline } from '../src/lib/lesson';

describe('video lessons', () => {
  it('has one short lesson per module', () => {
    expect(Object.keys(LESSONS).sort()).toEqual(CHAPTERS.map((c) => c.id).sort());
    for (const [id, l] of Object.entries(LESSONS)) {
      const total = timeline(l.scenes).total;
      expect(l.scenes.length, id).toBeGreaterThanOrEqual(4);
      expect(total, `${id} length`).toBeGreaterThan(45);
      expect(total, `${id} length`).toBeLessThan(240);
      expect(l.scenes[0].kind, id).toBe('title');
      expect(l.scenes[l.scenes.length - 1].kind, id).toBe('takeaway');
      for (const sc of l.scenes) {
        if (sc.kind === 'flow') expect(sc.steps.length, `${id} flow`).toBeLessThanOrEqual(6);
        if (sc.kind === 'list' || sc.kind === 'takeaway') expect((sc.kind === 'list' ? sc.items : sc.points).length).toBeLessThanOrEqual(5);
      }
    }
  });
  it('keeps platform lessons free of prices and model version numbers', () => {
    const text = JSON.stringify(LESSONS);
    expect(text).not.toMatch(/\$\s?\d/);
    expect(text).not.toMatch(/\b(gpt|claude|gemini)[- ]?\d/i);
  });
  it('locates scenes and progress on the timeline', () => {
    const l = LESSONS.a1;
    const tl = timeline(l.scenes);
    expect(locate(tl, 0)).toEqual({ index: 0, local: 0 });
    expect(locate(tl, tl.starts[2] + tl.durations[2] / 2).index).toBe(2);
    expect(locate(tl, tl.total + 50)).toEqual({ index: l.scenes.length - 1, local: 1 });
    expect(sceneDuration(l.scenes[0])).toBeGreaterThanOrEqual(4);
    expect(lessonLabel(l)).toMatch(/^\d+ min$/);
    expect(reveal(0, 2, 4)).toBe(0);
    expect(reveal(1, 3, 4)).toBe(1);
  });
});
