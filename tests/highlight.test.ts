import { describe, expect, it } from 'vitest';
import { adoptLegacy, plainText, rangesFor, segments } from '../src/lib/highlight';

describe('position-anchored highlights', () => {
  it('computes visible text without markdown', () => {
    expect(plainText('A **bold** move and `code`')).toBe('A bold move and code');
  });
  it('marks only the anchored block and offset, not other occurrences', () => {
    const plain = 'the cat and the cat';
    const r = rangesFor('b1', plain, [{ text: 'the cat', block: 'b1', start: 12 }]);
    expect(r).toEqual([{ start: 12, end: 19 }]);
    expect(rangesFor('b2', plain, [{ text: 'the cat', block: 'b1', start: 12 }])).toEqual([]);
  });
  it('falls back to the first occurrence in the same block when the offset is stale', () => {
    expect(rangesFor('b1', 'xx the cat', [{ text: 'the cat', block: 'b1', start: 0 }])).toEqual([{ start: 3, end: 10 }]);
  });
  it('adopts legacy highlights into one block', () => {
    const a = adoptLegacy([{ key: 'b1', plain: 'nothing' }, { key: 'b2', plain: 'has token here' }, { key: 'b3', plain: 'token again' }], [{ text: 'token' }]);
    expect(a[0]).toMatchObject({ block: 'b2', start: 4 });
  });
  it('splits ranges across a part boundary', () => {
    expect(segments(0, 10, [{ start: 3, end: 6 }])).toEqual([{ text: [0, 3], marked: false }, { text: [3, 6], marked: true }, { text: [6, 10], marked: false }]);
    expect(segments(5, 10, [{ start: 3, end: 7 }])).toEqual([{ text: [5, 7], marked: true }, { text: [7, 10], marked: false }]);
  });
});
