import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content';
import { MODULE_ORDER, moduleNo, RULES, STAGES, stageOf } from '../src/content/academy';
import { PREREQS } from '../src/content/prereqs';
import { currentStage, stageState } from '../src/lib/academy';

describe('AI Academy split', () => {
  it('has 31 modules in 4 stages, each chapter exactly once', () => {
    expect(STAGES.map((s) => s.name)).toEqual(['Foundations', 'Applied Systems', 'Architecture & Leadership', 'Specialist Topics']);
    expect(MODULE_ORDER).toHaveLength(31);
    expect(new Set(MODULE_ORDER).size).toBe(31);
    expect([...MODULE_ORDER].sort()).toEqual(CHAPTERS.map((c) => c.id).sort());
  });
  it('orders chapters by module number', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual(MODULE_ORDER);
    expect(moduleNo('a1')).toBe(1);
    expect(moduleNo('c4')).toBe(22); // spoken aloud in the recorded videos
    expect(moduleNo('d9')).toBe(31);
    expect(stageOf('b5')?.id).toBe('applied');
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
