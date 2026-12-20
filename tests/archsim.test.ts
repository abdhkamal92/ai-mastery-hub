import { describe, expect, it } from 'vitest';
import { ablate, newStage, PRESETS, simulate, trace, type Stage } from '../src/lib/archsim';

const S = (kind: Stage['kind'], extra: Partial<Stage> = {}): Stage => ({ ...newStage(kind), ...extra });

describe('architecture simulator', () => {
  it('presets are structurally sound', () => {
    for (const p of PRESETS.slice(0, 2)) {
      const r = simulate(p.stages());
      expect(r.warnings, p.name).toEqual([]);
      expect(r.totals.cost).toBeGreaterThan(0);
      expect(r.totals.reliability).toBeGreaterThan(0.95);
    }
  });
  it('an agent that writes with no hook or human is flagged and riskier', () => {
    const unsafe = [S('input'), S('agent'), S('tool', { writes: true }), S('output')];
    const hooked = [S('input'), S('agent'), S('tool', { writes: true }), S('hook'), S('output')];
    const a = simulate(unsafe);
    const b = simulate(hooked);
    expect(a.warnings.join(' ')).toMatch(/no hook and no human/);
    expect(b.totals.risk).toBeLessThan(a.totals.risk);
  });
  it('a subagent keeps the main context smaller than raw tool output', () => {
    const withTool = simulate([S('input'), S('agent', { turns: 8 }), S('tool', { writes: false }), S('output')]);
    const withSub = simulate([S('input'), S('agent', { turns: 8 }), S('subagent'), S('output')]);
    expect(withSub.totals.peakCtx).toBeLessThan(withTool.totals.peakCtx);
  });
  it('agent context grows each turn and can overflow the window', () => {
    const r = simulate([S('input'), S('agent', { turns: 200 }), S('tool'), S('output')]);
    expect(r.totals.reliability).toBe(0);
    expect(r.warnings.join(' ')).toMatch(/overflows/);
  });
  it('removing an eval lowers quality and cost; removing a guardrail raises risk', () => {
    const s = PRESETS[1].stages();
    const imp = ablate(s);
    const ev = imp.find((x) => x.kind === 'eval')!;
    expect(ev.dQuality).toBeLessThan(0);
    expect(ev.dCost).toBeLessThan(0);
    expect(imp.find((x) => x.kind === 'guardrail')!.dRisk).toBeGreaterThan(0);
  });
  it('cost follows the price card', () => {
    const s = [S('input'), S('llm', { tier: 'large' }), S('output')];
    const r = simulate(s, { small: { inPerM: 0, outPerM: 0, window: 1e5 }, large: { inPerM: 1, outPerM: 0, window: 1e6 } });
    // 1,500 system + 300 request tokens at $1/M, plus expected retries (2% + 0.04%)
    expect(r.totals.cost).toBeCloseTo((1800 / 1e6) * 1.0204, 9);
  });
  it('traces are deterministic for a seed', () => {
    const r = simulate(PRESETS[0].stages());
    expect(trace(r, 42)).toEqual(trace(r, 42));
  });
});

describe('architecture-lab challenge numbers', () => {
  const find = (n: string) => PRESETS.find((p) => p.name === n)!.stages();
  it('research assistant costs roughly 10x the plain chatbot', () => {
    const ratio = simulate(find('PhD Research Assistant')).totals.cost / simulate(find('Plain chatbot')).totals.cost;
    expect(ratio).toBeGreaterThan(7);
    expect(ratio).toBeLessThan(15);
  });
  it('removing the hook in the layout preset raises risk from 18 to 27', () => {
    const s = find('AI Layout Automation Agent');
    expect(simulate(s).totals.risk).toBe(18);
    expect(simulate(s.filter((x) => x.kind !== 'hook')).totals.risk).toBe(27);
  });
  it('doubling agent turns roughly triples the agent cost', () => {
    const s = find('AI Layout Automation Agent');
    const cost = (turns: number) => simulate(s.map((x) => (x.kind === 'agent' ? { ...x, turns } : x))).stages.find((r) => r.kind === 'agent')!.cost;
    const r = cost(16) / cost(8);
    expect(r).toBeGreaterThan(2.6);
    expect(r).toBeLessThan(3.4);
  });
  it('the guardrail halves injection risk for a fraction of a cent', () => {
    const s = find('PhD Research Assistant');
    const a = simulate(s).totals;
    const b = simulate(s.filter((x) => x.kind !== 'guardrail')).totals;
    expect(a.risk).toBe(14);
    expect(b.risk).toBe(28);
    expect(a.cost - b.cost).toBeLessThan(0.002);
  });
});
