import { describe, expect, it } from 'vitest';
import { softmaxT, truncate, sampleIndex, entropyBits, wilson, mcnemarP, judgeMeasured, chunkRecall } from '../src/lib/sim';

describe('sampling maths', () => {
  it('softmax sums to 1 and temperature sharpens', () => {
    const hot = softmaxT([2, 1, 0], 2);
    const cold = softmaxT([2, 1, 0], 0.5);
    expect(hot.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(cold[0]).toBeGreaterThan(hot[0]);
    expect(softmaxT([2, 1, 0], 0)).toEqual([1, 0, 0]);
  });
  it('top-p and top-k truncate and renormalise', () => {
    const p = truncate([0.5, 0.3, 0.15, 0.05], 0.8, 10);
    expect(p[2]).toBe(0);
    expect(p[0] + p[1]).toBeCloseTo(1);
    expect(truncate([0.5, 0.3, 0.2], 1, 1)).toEqual([1, 0, 0]);
  });
  it('samples by cumulative probability and measures entropy', () => {
    expect(sampleIndex([0.2, 0.8], 0.1)).toBe(0);
    expect(sampleIndex([0.2, 0.8], 0.5)).toBe(1);
    expect(entropyBits([0.5, 0.5])).toBeCloseTo(1);
  });
});

describe('eval statistics', () => {
  it('Wilson interval matches reference values', () => {
    const [lo, hi] = wilson(24, 30);
    expect(lo).toBeCloseTo(0.627, 2);
    expect(hi).toBeCloseTo(0.905, 2);
  });
  it('McNemar exact p-value', () => {
    expect(mcnemarP(2, 5)).toBeCloseTo(0.453, 3); // worked example in chapter A8
    expect(mcnemarP(0, 10)).toBeCloseTo(0.00195, 4);
    expect(mcnemarP(0, 0)).toBe(1);
  });
  it('order swapping cancels position bias but not verbosity bias', () => {
    const r = judgeMeasured(0.5, 0.1, 0.0, true);
    expect(r.fixed).toBeCloseTo(0.6);
    expect(r.swapped).toBeCloseTo(0.5);
    const v = judgeMeasured(0.5, 0.1, 0.08, true);
    expect(v.swapped).toBeCloseTo(0.58);
  });
});

describe('chunk recall simulation', () => {
  it('very small chunks miss facts longer than the chunk', () => {
    const facts: [number, number][] = [[100, 400], [1000, 1300]];
    expect(chunkRecall(2000, facts, 100, 0, 3).recall).toBe(0);
    expect(chunkRecall(2000, facts, 800, 200, 3).recall).toBe(1);
  });
});
