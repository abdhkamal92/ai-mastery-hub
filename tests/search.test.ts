import { describe, expect, it } from 'vitest';
import { search, slugify, snippet, type Doc } from '../src/lib/search';
import { searchDocs } from '../src/lib/searchIndex';

const docs: Doc[] = [
  { kind: 'chapter', title: 'Context engineering, memory and token budgets', text: 'compaction and caching', to: '/learn/a2' },
  { kind: 'section', title: 'Memory types', text: 'scratchpad, persistent memory, compaction', to: '/learn/a2?s=memory-types' },
  { kind: 'term', title: 'Compaction', text: 'Summarising old turns', to: '/glossary' },
  { kind: 'section', title: 'Unrelated', text: 'gardening', to: '/x' },
];

describe('search', () => {
  it('requires every word and ranks title and exact matches first', () => {
    const r = search(docs, 'compaction');
    expect(r[0].title).toBe('Compaction');
    expect(r.map((h) => h.title)).not.toContain('Unrelated');
    expect(search(docs, 'memory comp').map((h) => h.title)).toEqual(expect.arrayContaining(['Memory types']));
    expect(search(docs, '')).toEqual([]);
    expect(search(docs, 'zzzz')).toEqual([]);
  });
  it('slugifies and snippets', () => {
    expect(slugify('Memory: types & lifetimes!')).toBe('memory-types-lifetimes');
    expect(snippet('a'.repeat(100) + ' token budget here', 'token', 30)).toContain('token');
  });
  it('indexes the real content, including the crash-course topics', () => {
    const d = searchDocs();
    expect(d.length).toBeGreaterThan(200);
    for (const q of ['memory', 'plugins', 'harness', 'lora', 'automation', 'tokens', 'skills', 'MCP']) expect(search(d, q).length, q).toBeGreaterThan(0);
  });
});
