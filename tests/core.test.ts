import { describe, expect, it } from 'vitest';
import { review, NEW_CARD, addDays, isDue } from '../src/lib/srs';
import { estimateTokens, costPerRequest, monthlyCost, latencySeconds } from '../src/lib/tokens';
import { chunkText, cosine, topK, keywordScore, groundedPrompt } from '../src/lib/rag';
import { weightedTotals, flipPoints, argmax } from '../src/lib/matrix';
import { toJsonSchema, validate, type Field } from '../src/lib/schema';
import { analyse } from '../src/lib/workflow';
import { templateVars, render, lintPrompt } from '../src/lib/prompt';
import { parseInline } from '../src/lib/inline';
import { planSchedule, nextItem, percentDone, chapterProgress, weekStart, scheduleSlip } from '../src/lib/plan';
import { streak } from '../src/lib/progress';
import { CHAPTERS } from '../src/content';

describe('SM-2 spaced repetition', () => {
  it('schedules 1, 6, then interval × ease days for good answers', () => {
    let s = NEW_CARD('2026-01-01');
    s = review(s, 4, '2026-01-01');
    expect(s.interval).toBe(1);
    s = review(s, 4, '2026-01-02');
    expect(s.interval).toBe(6);
    s = review(s, 4, '2026-01-08');
    expect(s.interval).toBe(15); // round(6 × 2.5)
    expect(s.due).toBe('2026-01-23');
  });
  it('resets on forget and never lets ease fall below 1.3', () => {
    let s = NEW_CARD('2026-01-01');
    for (let i = 0; i < 10; i++) s = review(s, 0, '2026-01-01');
    expect(s.reps).toBe(0);
    expect(s.interval).toBe(1);
    expect(s.ease).toBe(1.3);
  });
  it('handles month boundaries and due checks', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02');
    expect(isDue(undefined, '2026-01-01')).toBe(true);
    expect(isDue({ ease: 2.5, interval: 1, reps: 1, due: '2026-01-05' }, '2026-01-04')).toBe(false);
  });
});

describe('token and cost arithmetic', () => {
  it('estimates roughly 4 chars per token', () => {
    const text = 'word '.repeat(300).trim(); // 300 words, 1499 chars
    const t = estimateTokens(text);
    expect(t).toBeGreaterThan(300);
    expect(t).toBeLessThan(450);
    expect(estimateTokens('')).toBe(0);
  });
  it('computes cost with cache and batch discounts', () => {
    const p = { label: 'x', inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3 };
    const w = { requestsPerDay: 100, inputTokens: 20000, outputTokens: 530, cachedShare: 0, batchDiscount: 0, batchShare: 0 };
    expect(costPerRequest(p, w)).toBeCloseTo(0.06795, 5);
    expect(monthlyCost(p, w)).toBeCloseTo(0.06795 * 100 * 30, 3);
    const cached = costPerRequest(p, { ...w, cachedShare: 1 });
    expect(cached).toBeCloseTo((20000 * 0.3 + 530 * 15) / 1e6, 6);
    const batched = costPerRequest(p, { ...w, batchShare: 1, batchDiscount: 0.5 });
    expect(batched).toBeCloseTo(0.06795 / 2, 6);
  });
  it('models latency as TTFT plus decode time', () => {
    expect(latencySeconds(900, 600, 60)).toBeCloseTo(10.9, 5);
  });
});

describe('retrieval helpers', () => {
  it('chunks with overlap and covers the whole text', () => {
    const text = Array.from({ length: 200 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
    const chunks = chunkText(text, 300, 60);
    expect(chunks.length).toBeGreaterThan(5);
    expect(chunks.every((c) => c.length <= 300)).toBe(true);
    expect(chunks[chunks.length - 1]).toContain('Sentence number 199');
    expect(() => chunkText('abc', 100, 100)).toThrow();
  });
  it('computes cosine and top-k', () => {
    expect(cosine([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosine([1, 1], [-1, -1])).toBeCloseTo(-1);
    const r = topK([1, 0], [{ vec: [0, 1], item: 'b' }, { vec: [0.9, 0.1], item: 'a' }], 1);
    expect(r[0].item).toBe('a');
  });
  it('scores exact keywords and builds a cited prompt', () => {
    expect(keywordScore('TX-112G part', 'The TX-112G part is new')).toBeGreaterThan(keywordScore('TX-112G part', 'unrelated text'));
    const p = groundedPrompt('Q?', [{ title: 'Paper', page: 3, text: 'fact' }]);
    expect(p).toContain('[1] (Paper, p.3)');
    expect(p).toContain('QUESTION: Q?');
  });
});

describe('decision matrix', () => {
  it('weights scores and finds the winner', () => {
    const totals = weightedTotals([[5, 1], [1, 5]], [3, 1]);
    expect(argmax(totals)).toBe(0);
    expect(totals[0]).toBeCloseTo(4);
  });
  it('detects how far a weight must move to flip the winner', () => {
    const flips = flipPoints([[5, 1], [1, 5]], [3, 2]);
    expect(flips[0]).toBe(-2); // weights 1,2 → option 1 wins
  });
});

describe('schema builder', () => {
  const fields: Field[] = [
    { name: 'pn', type: 'string', required: true, description: '' },
    { name: 'rate', type: 'number', required: true, description: '' },
    { name: 'pkg', type: 'enum', required: false, description: '', options: ['BGA', 'QFN'] },
  ];
  it('emits JSON Schema with required list', () => {
    const s = toJsonSchema(fields) as { required: string[]; properties: Record<string, { enum?: string[] }> };
    expect(s.required).toEqual(['pn', 'rate']);
    expect(s.properties.pkg.enum).toEqual(['BGA', 'QFN']);
  });
  it('validates types, enums, missing and unexpected fields', () => {
    expect(validate(fields, { pn: 'A', rate: 112 })).toEqual([]);
    const errs = validate(fields, { pn: 'A', rate: '112', pkg: 'LGA', extra: 1 });
    expect(errs.join()).toMatch(/rate/);
    expect(errs.join()).toMatch(/pkg/);
    expect(errs.join()).toMatch(/extra/);
    expect(validate(fields, [])).toHaveLength(1);
  });
});

describe('workflow analysis', () => {
  it('flags an unguarded external action', () => {
    const a = analyse(['trigger', 'llm', 'action', 'output']);
    expect(a.kind).toBe('LLM workflow');
    expect(a.warnings.join()).toMatch(/no human review/);
  });
  it('recognises agents and counts loop calls', () => {
    const a = analyse(['trigger', 'loop', 'eval', 'human', 'action']);
    expect(a.kind).toBe('Agent');
    expect(a.llmCalls).toBe(6);
    expect(a.warnings).toEqual([]);
  });
});

describe('prompt tools', () => {
  it('finds and renders variables', () => {
    expect(templateVars('Hi {{name}} and {{ name }} {{x}}')).toEqual(['name', 'x']);
    expect(render('Hi {{name}} {{missing}}', { name: 'A' })).toBe('Hi A {{missing}}');
  });
  it('lints structure', () => {
    const weak = lintPrompt('tell me about chips');
    expect(weak.filter((l) => l.ok).length).toBeLessThan(3);
    const strong = lintPrompt('You are a reviewer. Review the document. Format: a table. For example: … You must cite. If unsure, say so. <document>x</document>');
    expect(strong.every((l) => l.ok)).toBe(true);
  });
});

describe('inline markdown', () => {
  it('parses bold, code, links and rejects javascript links', () => {
    const p = parseInline('a **b** `c` [d](https://x.y) [e](javascript:alert(1))');
    expect(p.map((x) => x.kind)).toEqual(['text', 'b', 'text', 'code', 'text', 'link', 'text']);
    expect(p.find((x) => x.kind === 'link')!.href).toBe('https://x.y');
  });
});

describe('plan and progress', () => {
  it('starts weeks on Monday', () => {
    expect(weekStart('2026-12-19')).toBe('2026-12-14'); // a Saturday → Monday
  });
  it('lays all modules out from the remaining study time and finds the next item', () => {
    const items = planSchedule(CHAPTERS, '2026-12-14', { a1: 'done', a2: 'in-progress' });
    expect(items).toHaveLength(CHAPTERS.length);
    expect(items[0].start).toBe('2026-12-14');
    const days = (Date.parse(items[items.length - 1].end) - Date.parse('2026-12-14')) / 864e5;
    expect(days).toBeGreaterThanOrEqual(112);
    expect(days).toBeLessThanOrEqual(122); // about 17 weeks at the default 5 h/week, the same as before the merge
    expect(nextItem(items)!.chapter.id).toBe('a2');
    expect(scheduleSlip(items, '2026-12-30')).toBeGreaterThan(0);
  });
  it('recomputes the plan length from hours per week', () => {
    const at5 = planSchedule(CHAPTERS, '2026-12-14', {}, 5);
    const at10 = planSchedule(CHAPTERS, '2026-12-14', {}, 10);
    const len = (p: typeof at5) => (Date.parse(p[p.length - 1].end) - Date.parse('2026-12-14')) / 864e5;
    expect(len(at10)).toBeLessThan(len(at5) * 0.55);
    for (let i = 1; i < at5.length; i++) expect(at5[i].start >= at5[i - 1].start).toBe(true);
  });
  it('bases progress on reading, quiz and lab, not on opening chapters', () => {
    expect(chapterProgress({ read: 0 })).toBe(0);
    expect(chapterProgress({ read: 1, quiz: { best: 4, total: 4 }, lab: true })).toBeCloseTo(1);
    expect(chapterProgress({ read: 0.5, quiz: { best: 2, total: 4 } })).toBeCloseTo(0.35);
    expect(percentDone(['a', 'b'], (id) => (id === 'a' ? { read: 1, quiz: { best: 1, total: 1 }, lab: true } : { read: 0 }))).toBe(50);
    expect(percentDone(['a', 'b'], () => ({ read: 0 }))).toBe(0);
  });
  it('counts study streaks', () => {
    expect(streak(['2026-12-17', '2026-12-18', '2026-12-19'], '2026-12-19')).toBe(3);
    expect(streak(['2026-12-17'], '2026-12-19')).toBe(0);
  });
});
