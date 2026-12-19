import { describe, expect, it } from 'vitest';
import { migrateSaved, toggleSaved } from '../src/lib/savedNews';
import type { NewsItem } from '../src/lib/trending';

const item = (link: string): NewsItem => ({ title: link, link, summary: '', date: '2026-12-01', source: 's', platform: '' });

describe('saved news', () => {
  it('keeps the full item and toggles off', () => {
    const a = toggleSaved([], item('a'));
    expect(a[0].title).toBe('a');
    expect(toggleSaved(a, item('a'))).toEqual([]);
  });
  it('migrates legacy links, even ones no longer in the feed', () => {
    const out = migrateSaved(['a', 'gone'], [item('a')], []);
    expect(out.map((i) => i.link)).toEqual(['a', 'gone']);
    expect(out[1].source).toBe('Saved link');
  });
});
