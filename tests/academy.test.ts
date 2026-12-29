import { describe, expect, it } from 'vitest';
import { CHAPTERS, chapterById, moduleLabs, quizIndexInModule, SOURCE_CHAPTERS } from '../src/content';
import { MODULES, partsOf } from '../src/content/modules';
import { videosForModule } from '../src/lib/videos';
import { MODULE_ORDER, moduleNo, RULES, STAGES, stageOf } from '../src/content/academy';
import { PREREQS } from '../src/content/prereqs';
import { currentStage, stageState } from '../src/lib/academy';

describe('AI Academy split', () => {
  it('has 16 modules in 4 stages, holding every source chapter exactly once', () => {
    expect(STAGES.map((s) => s.name)).toEqual(['Foundations & expert use', 'Building AI systems', 'Quality, safety & operations', 'Architecture & leadership']);
    expect(MODULE_ORDER).toHaveLength(16);
    expect(new Set(MODULE_ORDER).size).toBe(16);
    expect([...MODULE_ORDER].sort()).toEqual(CHAPTERS.map((c) => c.id).sort());
    const parts = MODULES.flatMap((m) => m.parts);
    expect(new Set(parts).size).toBe(parts.length);
    expect([...parts].sort()).toEqual(SOURCE_CHAPTERS.map((c) => c.id).sort());
  });
  it('gives every module at least 2 videos, linked to its own chapters', () => {
    for (const id of MODULE_ORDER) {
      const vids = videosForModule(id);
      expect(vids.length, id).toBeGreaterThanOrEqual(2);
      for (const v of vids) expect(partsOf(id), v.id).toContain(v.chapter);
    }
  });
  it('orders modules and folds chapters into the module that teaches them', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual(MODULE_ORDER);
    expect(moduleNo('a1')).toBe(1);
    expect(moduleNo('d1')).toBe(1);
    expect(moduleNo('a3')).toBe(5);
    expect(moduleNo('c4')).toBe(16);
    expect(moduleNo('d9')).toBe(10);
    expect(stageOf('b5')?.id).toBe('applied');
    expect(stageOf('d4')?.id).toBe('operations');
    expect(chapterById('d5')?.id).toBe('a4');
  });
  it('folds a chapter in with its heading, bridge, questions and lab', () => {
    const m = chapterById('a1')!;
    const d1 = SOURCE_CHAPTERS.find((c) => c.id === 'd1')!;
    const a1 = SOURCE_CHAPTERS.find((c) => c.id === 'a1')!;
    expect(m.parts?.map((p) => p.id)).toEqual(['a1', 'd1']);
    expect(m.blocks).toHaveLength(a1.blocks.length + 2 + d1.blocks.length);
    expect(m.blocks[a1.blocks.length]).toEqual({ type: 'h', text: `Part 2: ${d1.title}` });
    expect(m.quiz).toHaveLength(a1.quiz.length + d1.quiz.length);
    expect(quizIndexInModule('d1', 0)).toEqual({ module: 'a1', index: a1.quiz.length });
    expect(moduleLabs(m).map((l) => l.id)).toEqual(['a1', 'd1']);
  });
  it('never teaches a module before its prerequisites', () => {
    for (const id of MODULE_ORDER) for (const p of PREREQS[id] ?? []) expect(moduleNo(p), `${p} before ${id}`).toBeLessThan(moduleNo(id));
  });
  it('unlocks a stage exam only when every module quiz reaches the pass mark', () => {
    const f = STAGES[0];
    const pass = Math.ceil(RULES.moduleQuizPass * 8);
    const quiz = Object.fromEntries(f.modules.map((m) => [m, { best: pass, total: 8 }]));
    expect(stageState(f, quiz, {}).unlocked).toBe(true);
    expect(stageState(f, { ...quiz, a1: { best: pass - 1, total: 8 } }, {}).missing).toEqual(['a1']);
    expect(currentStage(quiz, { foundations: { best: 90, last: 90, attempts: 1, passedAt: '2026-12-23' } }).stage.id).toBe('applied');
  });
});
