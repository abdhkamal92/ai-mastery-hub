import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module
import { itemsFromParsed, mergeItems, tagTopics, filterItems, normTitle } from '../scripts/news-lib.mjs';

describe('news pipeline', () => {
  const feed = { name: 'Test', platform: 'openai' };
  it('parses RSS and Atom shapes', () => {
    const rss = { rss: { channel: { item: [{ title: 'New GPT-6 model launched', link: 'https://a/1', pubDate: 'Mon, 14 Dec 2026 10:00:00 GMT', description: '<p>Hello</p>' }] } } };
    const atom = { feed: { entry: { title: 'v1.0', link: { '@_href': 'https://b/1' }, updated: '2026-12-15T00:00:00Z' } } };
    const a = itemsFromParsed(rss, feed);
    expect(a[0].summary).toBe('Hello');
    expect(a[0].date).toBe('2026-12-14T10:00:00.000Z');
    expect(itemsFromParsed(atom, feed)[0].link).toBe('https://b/1');
  });
  it('dedupes by link and title, drops old items, and tags topics', () => {
    const now = Date.parse('2026-12-19T00:00:00Z');
    const items = [
      { title: 'Price cut for API', link: 'https://x/1', summary: '', date: '2026-12-18T00:00:00Z', source: 's', platform: 'p' },
      { title: 'Price cut for API!', link: 'https://x/2', summary: '', date: '2026-12-17T00:00:00Z', source: 's', platform: 'p' },
      { title: 'Ancient', link: 'https://x/3', summary: '', date: '2025-01-01T00:00:00Z', source: 's', platform: 'p' },
    ];
    const out = mergeItems([], items, { now });
    expect(out).toHaveLength(1);
    expect(out[0].topics).toContain('pricing');
    expect(normTitle('Hello, World!')).toBe('hello world');
    expect(tagTopics('prompt injection vulnerability')).toContain('security');
  });
  it('applies include and exclude filters', () => {
    const items = [{ title: 'v2.0-alpha.1', summary: '' }, { title: 'v2.0', summary: '' }];
    expect(filterItems(items, { exclude: 'alpha' })).toHaveLength(1);
    expect(filterItems(items, { filter: 'zzz' })).toHaveLength(0);
  });
});
