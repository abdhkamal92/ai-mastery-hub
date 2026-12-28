import { describe, expect, it } from 'vitest';
import { withEnglishQuestions, type MgVideo } from '../src/lib/mg';

const en = import.meta.glob<MgVideo>(['../src/content/videos/v*.json'], { eager: true, import: 'default' });
const ar = import.meta.glob<MgVideo>(['../src/content/ar/videos/v*.json'], { eager: true, import: 'default' });
const arabic = /[\u0600-\u06FF]/;
const checkpoints = (v: MgVideo) => v.chapters.flatMap((c) => c.scenes).filter((s) => s.kind === 'checkpoint');

describe('questions in Arabic videos are shown in English', () => {
  it('every Arabic video has an English script', () => {
    const ids = Object.keys(ar).map((k) => k.split('/').pop());
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(Object.keys(en).some((k) => k.endsWith(`/${id}`))).toBe(true);
  });

  it('no checkpoint keeps Arabic text, and the Arabic narration stays', () => {
    let n = 0;
    for (const [k, v] of Object.entries(ar)) {
      const twin = en[k.replace('/ar/videos/', '/videos/')];
      const out = withEnglishQuestions(v, twin);
      for (const [i, s] of checkpoints(out).entries()) {
        if (s.kind !== 'checkpoint') continue;
        n++;
        expect(arabic.test([s.question, s.why, ...s.options].join(' ')), `${k} checkpoint ${i}`).toBe(false);
        expect(s.say).toEqual((checkpoints(v)[i] as typeof s).say);
      }
    }
    expect(n).toBeGreaterThan(100);
  });

  it('leaves a checkpoint alone when the English twin does not line up', () => {
    const q = { kind: 'checkpoint' as const, question: 'س', options: ['أ', 'ب'], answer: 0, why: 'لأن', say: ['x', 'y'] };
    const v: MgVideo = { id: 'x', module: 'a1', n: 1, title: 't', chapters: [{ title: 'c', scenes: [q] }] };
    const e: MgVideo = { ...v, chapters: [{ title: 'c', scenes: [{ ...q, question: 'Q', options: ['A', 'B', 'C'] }] }] };
    expect(withEnglishQuestions(v, e).chapters[0].scenes[0]).toEqual(q);
  });
});
