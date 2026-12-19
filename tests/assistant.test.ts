import { describe, expect, it } from 'vitest';
import { chapterContext, chapterSections, mdLines, relevantContext, suggestions, systemPrompt, trimTurns } from '../src/lib/assistant';
import { CHAPTERS } from '../src/content';

describe('assistant helpers', () => {
  it('builds a capped chapter context with title and headings', () => {
    const ch = CHAPTERS.find((c) => c.id === 'a2')!;
    const ctx = chapterContext(ch, 800);
    expect(ctx.startsWith('Chapter A2:')).toBe(true);
    expect(ctx.length).toBeLessThanOrEqual(800 + 40);
    expect(ctx).toContain('[chapter text truncated]');
  });
  it('adds chapter context to the system prompt only when given', () => {
    expect(systemPrompt()).not.toContain('currently reading');
    expect(systemPrompt('X')).toContain('currently reading');
  });
  it('keeps recent turns within budget and starts with a user turn', () => {
    const t = [
      { role: 'user' as const, text: 'a'.repeat(50) },
      { role: 'model' as const, text: 'b'.repeat(50) },
      { role: 'user' as const, text: 'c'.repeat(50) },
      { role: 'model' as const, text: 'd'.repeat(50) },
      { role: 'user' as const, text: 'e'.repeat(50) },
    ];
    expect(trimTurns(t, 1000)).toHaveLength(5);
    const r = trimTurns(t, 120);
    expect(r[0].role).toBe('user');
    expect(r[r.length - 1].text[0]).toBe('e');
    expect(trimTurns([{ role: 'user', text: 'x'.repeat(5000) }], 10)).toHaveLength(1);
    expect(trimTurns([])).toEqual([]);
  });
  it('offers chapter-specific suggestions', () => {
    expect(suggestions(CHAPTERS[0])[0]).toContain(CHAPTERS[0].title);
    expect(suggestions()).toHaveLength(3);
  });
  it('merges back-to-back turns of the same role', () => {
    const r = trimTurns([{ role: 'user', text: 'a' }, { role: 'user', text: 'b' }, { role: 'model', text: 'c' }, { role: 'user', text: 'd' }]);
    expect(r.map((x) => x.role)).toEqual(['user', 'model', 'user']);
    expect(r[0].text).toBe('a\n\nb');
  });
  it('splits markdown answers into lines', () => {
    const r = mdLines('## Title\n- one\n* two\n1. first\n\nplain\n```\ncode x\n```');
    expect(r.map((x) => x.kind)).toEqual(['h', 'li', 'li', 'ol', 'p', 'code']);
    expect(r[5].text).toBe('code x');
  });
  it('retrieves the sections related to the question, including equations and code', () => {
    const withEq = CHAPTERS.find((c) => c.blocks.some((b) => b.type === 'eq'))!;
    expect(chapterSections(withEq).some((x) => x.text.includes('Equation:'))).toBe(true);
    const ch = CHAPTERS.find((c) => c.id === 'a11')!;
    const ctx = relevantContext(ch, 'How many parameters does LoRA train?', 2500);
    expect(ctx.length).toBeLessThanOrEqual(2600);
    expect(ctx.toLowerCase()).toContain('lora');
  });
});
