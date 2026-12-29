import { describe, expect, it } from 'vitest';
import { CHAPTERS, SOURCE_CHAPTERS } from '../src/content';
import { buildArabicModule } from '../src/content/arabicModule';
import { partsOf, specOf } from '../src/content/modules';
import { splitWords } from '../src/components/mg/Scenes';
import { flatten, scriptHash, type MgVideo, type VideoTiming } from '../src/lib/mg';
import type { ArabicChapter } from '../src/lib/arabic';
import manifestJson from '../src/content/ar/manifest.json';

const manifest = manifestJson as Record<string, { hash: string; duration: number }>;
const en = import.meta.glob<MgVideo>('../src/content/videos/v*.json', { eager: true, import: 'default' });
const ar = import.meta.glob<MgVideo>('../src/content/ar/videos/*.json', { eager: true, import: 'default' });
const timings = import.meta.glob<VideoTiming>('../public/lessons/ar/*.timing.json', { eager: true, import: 'default' });
const audio = import.meta.glob('../public/lessons/ar/*.ogg');
const chapters = import.meta.glob<ArabicChapter>('../src/content/ar/chapters/*.json', { eager: true, import: 'default' });
const idOf = (p: string) => p.split('/').pop()!.replace('.json', '');
const isArabic = (s: string) => /[\u0620-\u064A]/.test(s);

describe('Arabic video lessons', () => {
  it.each(Object.keys(ar).map(idOf))('%s has the same scenes as the English one', (id) => {
    const a = flatten(ar[`../src/content/ar/videos/${id}.json`]);
    const e = flatten(en[`../src/content/videos/${id}.json`]);
    expect(a.map((f) => f.scene.kind)).toEqual(e.map((f) => f.scene.kind));
    a.forEach((f, i) => {
      expect(f.scene.say.length).toBe(e[i].scene.say.length);
      f.scene.say.forEach((s) => expect(isArabic(s), s).toBe(true));
      if (f.scene.kind === 'checkpoint' && e[i].scene.kind === 'checkpoint') expect(f.scene.answer).toBe(e[i].scene.answer);
    });
  });
  it('every video is recorded in Arabic', () => {
    expect(Object.keys(manifest).sort()).toEqual(Object.keys(ar).map(idOf).sort());
  });
  it.each(Object.keys(manifest))('%s: the recorded voice matches the script', (id) => {
    const t = timings[`../public/lessons/ar/${id}.timing.json`];
    expect(audio[`../public/lessons/ar/${id}.ogg`]).toBeTruthy();
    expect(t.hash).toBe(scriptHash(ar[`../src/content/ar/videos/${id}.json`]));
    expect(manifest[id].hash).toBe(t.hash);
  });
});

describe('Arabic reading', () => {
  it.each(Object.keys(chapters).map(idOf))('%s lines up block by block with the English chapter', (id) => {
    const a = chapters[`../src/content/ar/chapters/${id}.json`];
    const e = SOURCE_CHAPTERS.find((c) => c.id === id)!;
    expect(a.blocks.map((b) => b.type)).toEqual(e.blocks.map((b) => b.type));
    expect(a.objectives.length).toBe(e.objectives.length);
    a.blocks.forEach((b, i) => {
      const x = e.blocks[i];
      if (b.type === 'list' && x.type === 'list') expect(b.items.length).toBe(x.items.length);
      if (b.type === 'p') expect(isArabic(b.text), b.text).toBe(true);
    });
  });
});

describe('Arabic modules', () => {
  it.each(CHAPTERS.map((c) => c.id))('%s folds its Arabic chapters the same way as the English ones', (id) => {
    const parts = partsOf(id).map((p) => chapters[`../src/content/ar/chapters/${p}.json`]);
    const a = buildArabicModule(specOf(id) ?? { parts: partsOf(id) }, parts);
    const e = CHAPTERS.find((c) => c.id === id)!;
    expect(a.blocks.map((b) => b.type)).toEqual(e.blocks.map((b) => b.type));
    if (partsOf(id).length > 1) expect(isArabic(a.title), a.title).toBe(true);
  });
});

describe('splitWords', () => {
  it('keeps a run of English words in one piece so a right-to-left row does not reverse it', () => {
    expect(splitWords('الـ next token loop مهمة', true)).toEqual(['الـ', 'next token loop', 'مهمة']);
    expect(splitWords('ولا AI؟', true)).toEqual(['ولا', 'AI؟']);
    expect(splitWords('one two')).toEqual(['one', 'two']);
  });
});
