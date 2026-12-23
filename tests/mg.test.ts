import { describe, expect, it } from 'vitest';
import { chapterStarts, flatten, locateAt, revealBeat, revealTime, roughTokens, scriptHash, softmaxT, type MgVideo, type VideoTiming } from '../src/lib/mg';
import { CHAPTERS } from '../src/content';
import manifestJson from '../src/content/videos/manifest.json';

const manifest = manifestJson as Record<string, { duration: number; hash: string }>;
const scripts = import.meta.glob<MgVideo>(['../src/content/videos/*.json', '!../src/content/videos/manifest.json'], { eager: true, import: 'default' });
const timings = import.meta.glob<VideoTiming>('../public/lessons/*.timing.json', { eager: true, import: 'default' });
const audio = import.meta.glob('../public/lessons/*.ogg');
const ids = Object.keys(scripts).map((k) => k.split('/').pop()!.slice(0, -5));
const load = (id: string) => scripts[`../src/content/videos/${id}.json`];
const timing = (id: string) => timings[`../public/lessons/${id}.timing.json`];

describe('motion-graphics video scripts', () => {
  it.each(ids)('%s belongs to a module and is well formed', (id) => {
    const v = load(id);
    expect(CHAPTERS.some((c) => c.id === id)).toBe(true);
    expect(v.id).toBe(id);
    expect(v.chapters.length).toBeGreaterThanOrEqual(4);
    for (const f of flatten(v)) {
      expect(f.scene.say.length).toBeGreaterThan(0);
      for (const b of f.scene.say) expect(b.trim().length).toBeGreaterThan(3);
    }
  });

  it.each(ids)('%s has a voice track that matches the script and runs 8-10 minutes', (id) => {
    const v = load(id);
    const tm = timing(id);
    const flat = flatten(v);
    expect(manifest[id]).toBeTruthy();
    expect(tm.hash).toBe(scriptHash(v));
    expect(manifest[id].hash).toBe(tm.hash);
    expect(tm.scenes.length).toBe(flat.length);
    tm.scenes.forEach((s, i) => {
      expect(s.beats.length).toBe(flat[i].scene.say.length);
      expect(s.end).toBeGreaterThan(s.start);
    });
    expect(tm.duration).toBeGreaterThanOrEqual(8 * 60);
    expect(tm.duration).toBeLessThanOrEqual(10.5 * 60);
    expect(audio[`../public/lessons/${id}.ogg`]).toBeTruthy();
  });
});

describe('mg timing helpers', () => {
  const v: MgVideo = { id: 'x', title: 'x', chapters: [
    { title: 'A', scenes: [{ kind: 'words', lines: ['a'], say: ['one', 'two'] }] },
    { title: 'B', scenes: [{ kind: 'words', lines: ['b'], say: ['three'] }, { kind: 'words', lines: ['c'], say: ['four'] }] },
  ] };
  const tm: VideoTiming = { id: 'x', voice: 'v', duration: 20, hash: '', scenes: [
    { start: 0, end: 6, beats: [0, 3] }, { start: 6, end: 12, beats: [6.5] }, { start: 12, end: 20, beats: [12] },
  ] };
  it('locates scene, chapter and beat', () => {
    const flat = flatten(v);
    expect(locateAt(flat, tm, 4)).toMatchObject({ index: 0, chapter: 0, beat: 1, t: 4, dur: 6 });
    expect(locateAt(flat, tm, 7)).toMatchObject({ index: 1, chapter: 1, beat: 0 });
    expect(locateAt(flat, tm, 99).index).toBe(2);
    expect(chapterStarts(flat, tm)).toEqual([0, 6]);
  });
  it('spreads reveals over beats after the lead', () => {
    expect([0, 1, 2, 3].map((i) => revealBeat(i, 4, 5, 1))).toEqual([1, 2, 3, 4]);
    expect([0, 1, 2, 3].map((i) => revealBeat(i, 4, 2, 0))).toEqual([0, 0, 1, 1]);
    expect(revealBeat(2, 3, 5, 0, [0, 1, 4])).toBe(4);
    expect(revealTime(1, 4, [0, 2], 0)).toBeCloseTo(0.22);
  });
  it('hash changes when narration changes', () => {
    const w = structuredClone(v);
    w.chapters[1].scenes[0].say[0] = 'changed';
    expect(scriptHash(w)).not.toBe(scriptHash(v));
  });
  it('softmax with temperature sharpens and flattens', () => {
    const lo = softmaxT([2, 1, 0], 0.3), hi = softmaxT([2, 1, 0], 2);
    expect(lo[0]).toBeGreaterThan(hi[0]);
    expect(lo.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it('rough tokens keep the text', () => {
    const s = 'Summarise this design review.';
    expect(roughTokens(s).join('')).toBe(s);
  });
});
