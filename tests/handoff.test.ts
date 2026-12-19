import { describe, expect, it } from 'vitest';
import { handOffMessage, planHandOff } from '../src/lib/handoff';

describe('handoff', () => {
  it('flags truncation past the prefill limit', () => {
    const r = planHandOff('chatgpt', 'x'.repeat(9000), true);
    expect(r.mode).toBe('truncated');
    expect(r.limit).toBe(8000);
    expect(handOffMessage('chatgpt', r)).toMatch(/clipboard/);
  });
  it('opens normally under the limit', () => {
    expect(planHandOff('claude', 'hi', true).mode).toBe('opened');
  });
  it('copy-only targets report copied', () => {
    expect(planHandOff('gemini', 'hi', true).mode).toBe('copied');
    expect(planHandOff('gemini', 'hi', false).mode).toBe('opened');
  });
});
