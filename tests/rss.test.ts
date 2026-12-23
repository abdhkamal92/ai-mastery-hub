import { describe, expect, it } from 'vitest';
import { NEWS_SOURCES } from '../src/content/newsSources';
import { applyFilters, mergeNews, parseFeedXml } from '../src/lib/rss';

const src = { name: 'Test', url: 'https://example.com/feed', platform: 'general' };
const RSS = `<?xml version="1.0"?><rss version="2.0"><channel><title>T</title>
<item><title>New agent toolkit &amp; MCP</title><link>https://example.com/a</link><description>&lt;p&gt;Agents can now call tools.&lt;/p&gt;</description><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate></item>
<item><title>Release v1.2.3-beta</title><link>https://example.com/b</link><pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate></item>
</channel></rss>`;
const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>T</title>
<entry><title>Evaluation study of RAG</title><link rel="alternate" href="https://example.com/c"/><updated>2026-12-22T08:00:00Z</updated><summary>We propose a benchmark.</summary></entry>
</feed>`;

describe('RSS and Atom in the app', () => {
  it('has exactly 8 sources with https URLs', () => {
    expect(NEWS_SOURCES).toHaveLength(8);
    for (const s of NEWS_SOURCES) expect(s.url).toMatch(/^https:\/\//);
  });
  it('parses RSS 2.0 and strips HTML', () => {
    const items = parseFeedXml(RSS, src);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: 'New agent toolkit & MCP', link: 'https://example.com/a', summary: 'Agents can now call tools.', source: 'Test' });
    expect(items[0].date).toBe('2026-12-21T10:00:00.000Z');
  });
  it('parses Atom with alternate links', () => {
    const [i] = parseFeedXml(ATOM, src);
    expect(i).toMatchObject({ title: 'Evaluation study of RAG', link: 'https://example.com/c', date: '2026-12-22T08:00:00.000Z' });
  });
  it('applies exclude and filter rules and tags topics', () => {
    const items = applyFilters(parseFeedXml(RSS, src), { ...src, exclude: 'beta', kind: 'release' });
    expect(items.map((i) => i.link)).toEqual(['https://example.com/a']);
    expect(items[0].topics).toEqual(expect.arrayContaining(['release', 'agents']));
    expect(applyFilters(parseFeedXml(RSS, src), { ...src, filter: 'nothing-matches' })).toEqual([]);
  });
  it('merges newest first without duplicates', () => {
    const a = parseFeedXml(RSS, src);
    const b = parseFeedXml(ATOM, src);
    const m = mergeNews([a, b, a], { now: Date.parse('2026-12-23T00:00:00Z') });
    expect(m.map((i) => i.link)).toEqual(['https://example.com/c', 'https://example.com/a', 'https://example.com/b']);
  });
  it('rejects broken XML', () => {
    expect(() => parseFeedXml('<rss><channel>', src)).toThrow();
  });
});
