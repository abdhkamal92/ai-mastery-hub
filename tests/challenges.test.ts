import { describe, expect, it } from 'vitest';
import { LEARNING } from '../src/content/challenges';
import { INTERACTIVES } from '../src/interactives/registry';
import { recommendApproach, type TaskTraits } from '../src/lib/approach';
import { cacheCost } from '../src/lib/context';
import { simulateHarness, type Feature } from '../src/lib/harness';
import { recommendPath, type SystemTraits } from '../src/lib/integration';
import { judgeMeasured, softmaxT } from '../src/lib/sim';
import { curvature, loraParams, weightMemoryGB } from '../src/lib/train';

describe('predict + challenges content', () => {
  it('covers every interactive with one prediction and three graded challenges', () => {
    for (const id of Object.keys(INTERACTIVES)) {
      const l = LEARNING[id as keyof typeof LEARNING];
      expect(l, id).toBeTruthy();
      expect(l.challenges.map((c) => c.level), id).toEqual(['Easy', 'Medium', 'Hard']);
    }
  });
  it('has valid answers and distinct options in every check', () => {
    for (const [id, l] of Object.entries(LEARNING)) {
      for (const c of [l.predict, ...l.challenges.map((x) => x.check)]) {
        expect(c.options.length, id).toBeGreaterThanOrEqual(2);
        expect(c.answer, id).toBeGreaterThanOrEqual(0);
        expect(c.answer, id).toBeLessThan(c.options.length);
        expect(new Set(c.options).size, `${id}: ${c.q}`).toBe(c.options.length);
        expect(c.why.length, id).toBeGreaterThan(10);
      }
    }
  });
});

describe('numbers the challenges quote match the models', () => {
  it('sampling: temperature 0 puts all mass on the top token', () => {
    const p = softmaxT([3, 2, 1, 0.5], 0);
    expect(Math.max(...p)).toBeCloseTo(1, 6);
  });
  it('judge bias defaults', () => {
    const r = judgeMeasured(0.5, 0.1, 0.08, true);
    expect(r.fixed).toBeCloseTo(0.68, 6);
    expect(r.swapped).toBeCloseTo(0.58, 6);
  });
  it('gradient descent regimes', () => {
    const k = curvature();
    expect(k).toBeCloseTo(933.33, 1);
    expect(2 / k).toBeCloseTo(0.00214, 5);
    expect(1 - 0.0005 * k).toBeCloseTo(0.533, 2);
    expect(1 - 0.0015 * k).toBeCloseTo(-0.4, 2);
    expect(1 - 0.0022 * k).toBeCloseTo(-1.05, 2);
  });
  it('LoRA share and weight memory', () => {
    expect(loraParams(4096, 4096, 8).pct).toBeCloseTo(0.39, 2);
    expect(weightMemoryGB(70e9, 16)).toBeCloseTo(140, 6);
    expect(weightMemoryGB(70e9, 4)).toBeCloseTo(35, 6);
  });
  it('unit economics default margin is about 53%', () => {
    const ai = 300 * ((4000 * 3) / 1e6 + (600 * 15) / 1e6);
    const cogs = ai + 1.5 + 20 * 0.08;
    expect(Math.round(((20 - cogs) / 20) * 100)).toBe(53);
  });
  it('context budget default caching saves about 7%', () => {
    expect(cacheCost(10000, 115000, 40, 3).savingPct).toBe(7);
  });
  it('harness outcomes', () => {
    const run = (...f: Feature[]) => simulateHarness(new Set(f)).outcome;
    expect(run()).toBe('damage');
    expect(run('freshAcceptance')).toBe('escalated');
    expect(run('rulesReload', 'exitCodeCheck')).toBe('verified');
    expect(run('exitCodeCheck', 'freshAcceptance', 'rulesReload')).toBe('verified');
    expect(run('exitCodeCheck', 'freshAcceptance', 'protectHook')).toBe('verified');
  });
  it('approach presets', () => {
    const base: TaskTraits = { rulesKnown: false, exactness: false, unstructured: false, labelledHistory: false, multiStep: false, firstDraftOk: false };
    expect(recommendApproach({ ...base, rulesKnown: true, exactness: true }).primary).toBe('rules');
    expect(recommendApproach({ ...base, unstructured: true, firstDraftOk: true }).primary).toBe('genai');
    expect(recommendApproach({ ...base, labelledHistory: true }).primary).toBe('ml');
    expect(recommendApproach({ ...base, exactness: true, unstructured: true, multiStep: true, firstDraftOk: true }).primary).toBe('agent');
  });
  it('integration ladder', () => {
    const none: SystemTraits = { api: false, cli: false, mcp: false, web: false, desktopOnly: false, writes: false, confidential: false };
    expect(recommendPath({ ...none, api: true, web: true }).best).toBe('api');
    expect(recommendPath({ ...none, desktopOnly: true }).best).toBe('computer');
    expect(recommendPath({ ...none, writes: true, web: true }).warnings.join(' ')).toMatch(/approval for writes/);
    expect(recommendPath({ ...none, api: true }).warnings.join(' ')).toMatch(/MCP server/);
  });
});
