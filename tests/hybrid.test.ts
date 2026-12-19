import { describe, expect, it } from 'vitest';
import { hybridRank, keywordScore } from '../src/lib/rag';

describe('hybrid retrieval', () => {
  const chunks = [
    { id: 'indexed-match', text: 'PUF reliability under temperature', vec: [1, 0] },
    { id: 'indexed-other', text: 'gardening tips', vec: [0, 1] },
    { id: 'unindexed-match', text: 'PUF reliability measured from -40 to 125 C' },
  ];
  it('keeps unindexed documents in the results when a key and vectors exist', () => {
    const r = hybridRank(chunks, 'PUF reliability', [1, 0], 3).map((x) => x.item.id);
    expect(r).toContain('unindexed-match');
    expect(r[0]).toBe('indexed-match');
  });
  it('works with keywords only', () => {
    expect(hybridRank(chunks, 'PUF reliability', null, 3).map((x) => x.item.id)).toEqual(['indexed-match', 'unindexed-match']);
  });
  it('scores Arabic queries', () => {
    expect(keywordScore('ذاكرة الوكيل', 'شرح ذاكرة الوكيل في الأنظمة')).toBeGreaterThan(0);
  });
});

import { parseSseText } from '../src/lib/gemini';
describe('gemini streaming parser', () => {
  it('reads text from SSE events and ignores junk', () => {
    expect(parseSseText('data: {"candidates":[{"content":{"parts":[{"text":"Hel"},{"text":"lo"}]}}]}')).toBe('Hello');
    expect(parseSseText('data: {broken')).toBe('');
    expect(parseSseText(': keep-alive')).toBe('');
  });
});
