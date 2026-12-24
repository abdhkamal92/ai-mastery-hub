import { describe, expect, it } from 'vitest';
import { chapterStarts, flatten, locateAt, revealBeat, revealTime, roughTokens, scriptHash, softmaxT, type MgVideo, type VideoTiming } from '../src/lib/mg';
import { CHAPTERS } from '../src/content';
import { ART_NAMES } from '../src/components/mg/Art';
import { ICON_NAMES } from '../src/components/mg/Icon';
import manifestJson from '../src/content/videos/manifest.json';
import practiceJson from '../src/content/videos/practice.json';

const manifest = manifestJson as Record<string, { module: string; n: number; duration: number; hash: string }>;
const practice = practiceJson as Record<string, { quiz: { options: string[]; answer: number }[]; cards: unknown[] }>;
const scripts = import.meta.glob<MgVideo>(['../src/content/videos/v*.json'], { eager: true, import: 'default' });
const timings = import.meta.glob<VideoTiming>('../public/lessons/*.timing.json', { eager: true, import: 'default' });
const audio = import.meta.glob('../public/lessons/*.ogg');
const ids = Object.keys(scripts).map((k) => k.split('/').pop()!.slice(0, -5)).sort();
const load = (id: string) => scripts[`../src/content/videos/${id}.json`];
const timing = (id: string) => timings[`../public/lessons/${id}.timing.json`];

/** Every value under a given key anywhere in a scene. */
function collect(node: unknown, key: string, out: unknown[] = []): unknown[] {
  if (Array.isArray(node)) node.forEach((n) => collect(n, key, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      collect(v, key, out);
    }
  }
  return out;
}

describe('the 40-video course', () => {
  it('has videos 1-40, each in a real module, and every module has one', () => {
    expect(ids.length).toBe(40);
    const ns = ids.map((id) => load(id).n).sort((a, b) => a - b);
    expect(ns).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
    const modules = new Set(ids.map((id) => load(id).module));
    for (const m of modules) expect(CHAPTERS.some((c) => c.id === m)).toBe(true);
    // stage 4 (track D) plays the short lesson until its own videos are recorded
    for (const c of CHAPTERS.filter((c) => c.track !== 'D')) expect(modules.has(c.id), c.id).toBe(true);
  });
});

describe('motion-graphics video scripts', () => {
  it.each(ids)('%s belongs to a module and is well formed', (id) => {
    const v = load(id);
    expect(CHAPTERS.some((c) => c.id === v.module)).toBe(true);
    expect(v.id).toBe(id);
    for (const a of collect(v.chapters, 'art')) expect(ART_NAMES).toContain(a);
    for (const i of collect(v.chapters, 'icon')) expect(ICON_NAMES).toContain(i);
    for (const s of flatten(v).map((f) => f.scene)) {
      if (s.kind === 'checkpoint') {
        expect(s.say.length).toBe(2);
        expect(s.answer).toBeGreaterThanOrEqual(0);
        expect(s.answer).toBeLessThan(s.options.length);
      }
    }
    const p = practice[id];
    expect(p).toBeTruthy();
    expect(p.quiz.length).toBeGreaterThanOrEqual(4);
    expect(p.cards.length).toBeGreaterThanOrEqual(4);
    for (const q of p.quiz) expect(q.answer).toBeLessThan(q.options.length);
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
    expect(manifest[id].module).toBe(v.module);
    expect(manifest[id].n).toBe(v.n);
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
  const v: MgVideo = { id: 'x', module: 'a1', n: 1, title: 'x', chapters: [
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
