import { describe, expect, it } from 'vitest';
import { kindOf, timeAgo, topTrending, trendScore, type NewsItem } from '../src/lib/trending';

const now = Date.parse('2026-12-19T12:00:00Z');
const mk = (o: Partial<NewsItem>): NewsItem => ({ title: 't', link: Math.random().toString(), summary: '', date: '2026-12-19T00:00:00Z', source: 's', platform: 'general', ...o });

describe('trending', () => {
  it('classifies kinds', () => {
    expect(kindOf(mk({ platform: 'research' }))).toBe('paper');
    expect(kindOf(mk({ platform: 'anthropic', topics: ['release'] }))).toBe('release');
    expect(kindOf(mk({ platform: 'openai' }))).toBe('vendor');
    expect(kindOf(mk({}))).toBe('article');
  });
  it('ranks a story covered by several sources above a lone one', () => {
    const story = 'Gemini agent mode launches for developers';
    const items = [
      mk({ title: story, source: 'A' }),
      mk({ title: 'Gemini agent mode: first look for developers', source: 'B' }),
      mk({ title: 'Hands on with the Gemini agent mode', source: 'C' }),
      mk({ title: 'Quarterly garden newsletter', source: 'D' }),
    ];
    expect(trendScore(items[0], items, now)).toBeGreaterThan(trendScore(items[3], items, now) * 2);
  });
  it('prefers fresh items and demotes bare version numbers', () => {
    const fresh = mk({ title: 'New reasoning benchmark', date: '2026-12-19T06:00:00Z' });
    const old = mk({ title: 'New reasoning benchmark', date: '2026-12-01T06:00:00Z' });
    expect(trendScore(fresh, [fresh], now)).toBeGreaterThan(trendScore(old, [old], now));
    const v = mk({ title: 'v2.1.4' });
    const real = mk({ title: 'Claude Code adds plugin marketplace' });
    expect(trendScore(real, [real], now)).toBeGreaterThan(trendScore(v, [v], now));
  });
  it('returns at most one item per source', () => {
    const items = [mk({ source: 'A', title: 'agent one' }), mk({ source: 'A', title: 'agent two' }), mk({ source: 'B', title: 'agent three' })];
    const top = topTrending(items, 4, now);
    expect(top.map((t) => t.source)).toEqual(['A', 'B']);
  });
  it('formats relative time', () => {
    expect(timeAgo('2026-12-19T11:30:00Z', now)).toBe('30m ago');
    expect(timeAgo('2026-12-18T12:00:00Z', now)).toBe('1d ago');
  });
});
