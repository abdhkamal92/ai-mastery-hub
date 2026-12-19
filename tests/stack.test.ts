import { describe, expect, it } from 'vitest';
import { recommendApproach } from '../src/lib/approach';
import { budget, cacheCost } from '../src/lib/context';
import { curvature, gdSteps, loraParams, weightMemoryGB } from '../src/lib/train';
import { simulateHarness, type Feature } from '../src/lib/harness';
import { recommendPath } from '../src/lib/integration';
import { ITEMS, score } from '../src/lib/extensions';

describe('approach', () => {
  it('known rules + exactness → rules', () => {
    expect(recommendApproach({ rulesKnown: true, exactness: true, unstructured: false, labelledHistory: false, multiStep: false, firstDraftOk: false }).primary).toBe('rules');
  });
  it('messy text + drafts ok → generative AI', () => {
    expect(recommendApproach({ rulesKnown: false, exactness: false, unstructured: true, labelledHistory: false, multiStep: false, firstDraftOk: true }).primary).toBe('genai');
  });
  it('multi-step with feedback → agent', () => {
    expect(recommendApproach({ rulesKnown: false, exactness: false, unstructured: true, labelledHistory: false, multiStep: true, firstDraftOk: true }).primary).toBe('agent');
  });
  it('labelled history, structured → ML', () => {
    expect(recommendApproach({ rulesKnown: false, exactness: false, unstructured: false, labelledHistory: true, multiStep: false, firstDraftOk: false }).primary).toBe('ml');
  });
  it('rules plus unstructured residue suggests a hybrid', () => {
    expect(recommendApproach({ rulesKnown: true, exactness: true, unstructured: true, labelledHistory: false, multiStep: false, firstDraftOk: true }).hybrid).toMatch(/Hybrid/);
  });
});

describe('context budget and caching', () => {
  const parts = [
    { key: 'sys', label: 'System', tokens: 2000, stable: true },
    { key: 'rules', label: 'Rules', tokens: 3000, stable: true },
    { key: 'docs', label: 'Docs', tokens: 20000, stable: false },
    { key: 'history', label: 'History', tokens: 90000, stable: false },
  ];
  it('computes overflow and how much history to compact', () => {
    const b = budget(parts, 100000, 8000);
    expect(b.used).toBe(115000);
    expect(b.overflow).toBe(23000);
    expect(b.compactBy).toBe(23000);
    expect(b.stablePrefix).toBe(5000);
  });
  it('caching cuts repeated prefix cost', () => {
    const c = cacheCost(50000, 2000, 10, 3);
    expect(c.withoutCache).toBeCloseTo(10 * 52000 * 3 / 1e6, 6);
    expect(c.withCache).toBeCloseTo((50000 * 3 / 1e6) * 1.25 + 9 * (50000 * 3 / 1e6) * 0.1 + 10 * 2000 * 3 / 1e6, 6);
    expect(c.savingPct).toBeGreaterThan(70);
  });
});

describe('training maths (crash-course worked example)', () => {
  it('matches the published first steps', () => {
    const s = gdSteps(0.0005, 3);
    expect(s[0].loss).toBeCloseTo(18.67, 2);
    expect(s[0].grad).toBeCloseTo(-186.67, 1);
    expect(s[1].w).toBeCloseTo(0.0933, 4);
    expect(s[2].w).toBeCloseTo(0.1431, 4);
    expect(s[3].w).toBeCloseTo(0.1697, 4);
  });
  it('diverges above 2 / curvature', () => {
    expect(curvature()).toBeCloseTo(933.33, 1);
    const s = gdSteps(0.0025, 30);
    expect(Math.abs(s[s.length - 1].w - 0.2)).toBeGreaterThan(1);
    const ok = gdSteps(0.0015, 60);
    expect(ok[ok.length - 1].w).toBeCloseTo(0.2, 3);
  });
  it('LoRA rank 8 on 4096×4096 trains 65,536 weights (0.39%)', () => {
    const l = loraParams(4096, 4096, 8);
    expect(l.lora).toBe(65536);
    expect(l.pct).toBeCloseTo(0.39, 2);
  });
  it('8B weights: 16 GB at 16-bit, 4 GB at 4-bit', () => {
    expect(weightMemoryGB(8e9, 16)).toBe(16);
    expect(weightMemoryGB(8e9, 4)).toBe(4);
  });
});

describe('harness simulator', () => {
  const run = (f: Feature[]) => simulateHarness(new Set(f));
  it('no harness: false success and damage', () => {
    expect(run([]).outcome).toBe('damage');
  });
  it('rules only: false success on the empty report', () => {
    expect(run(['rulesReload']).outcome).toBe('false-success');
  });
  it('acceptance without exit-code check escalates instead of lying', () => {
    expect(run(['rulesReload', 'freshAcceptance']).outcome).toBe('escalated');
  });
  it('full harness verifies', () => {
    expect(run(['rulesReload', 'exitCodeCheck', 'freshAcceptance', 'budget', 'checkpoint', 'loopDetect', 'protectHook']).outcome).toBe('verified');
  });
  it('hook prevents damage even when compaction drops the rule', () => {
    expect(run(['protectHook', 'exitCodeCheck', 'freshAcceptance']).outcome).toBe('verified');
  });
});

describe('integration ladder', () => {
  it('prefers MCP, then API, and falls back to the screen last', () => {
    expect(recommendPath({ api: true, cli: true, mcp: true, web: true, desktopOnly: false, writes: false, confidential: false }).best).toBe('mcp');
    expect(recommendPath({ api: true, cli: false, mcp: false, web: true, desktopOnly: false, writes: true, confidential: false }).best).toBe('api');
    expect(recommendPath({ api: false, cli: false, mcp: false, web: false, desktopOnly: true, writes: false, confidential: false }).best).toBe('computer');
    expect(recommendPath({ api: false, cli: false, mcp: false, web: false, desktopOnly: false, writes: false, confidential: false }).best).toBe('none');
  });
});

describe('extension sorting', () => {
  it('scores placements', () => {
    const all = Object.fromEntries(ITEMS.map((i) => [i.id, i.bin]));
    expect(score(all)).toEqual({ correct: ITEMS.length, total: ITEMS.length });
    expect(score({}).correct).toBe(0);
  });
});
