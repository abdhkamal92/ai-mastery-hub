import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/content';
import { deckCommand, groupOutline, readSlideMessage, resumeSlide, slidesPdfUrl, slidesUrl } from '../src/lib/slides';

const sources = import.meta.glob('../src/content/slides/*.deck', { query: '?raw' });
const decks = import.meta.glob<string>('../public/slides/*.html', { query: '?raw', import: 'default', eager: true });
const pdfs = import.meta.glob('../public/slides/*.pdf', { query: '?url' });

describe('module slide decks', () => {
  it.each(CHAPTERS.map((c) => c.id))('%s has a source, a deck in both languages and two PDFs', (id) => {
    expect(sources).toHaveProperty([`../src/content/slides/${id}.deck`]);
    const html = decks[`../public/slides/${id}.html`];
    expect(html).toContain(`data-id="${id}"`);
    // Self-contained: works offline inside the Android app.
    expect(html).not.toMatch(/<(script|link|img)[^>]+(src|href)="https?:/);
    for (const l of ['en', 'ar']) {
      expect(html).toContain(`id="${l}"`);
      expect(pdfs).toHaveProperty([`../public/slides/${id}-${l}.pdf`]);
    }
  });
  it('has no decks for modules that do not exist', () => {
    expect([Object.keys(sources).length, Object.keys(decks).length, Object.keys(pdfs).length]).toEqual([CHAPTERS.length, CHAPTERS.length, 2 * CHAPTERS.length]);
  });
});

describe('deck messages', () => {
  const at = { source: 'hub-slides', id: 'a1', type: 'at', n: 3, total: 20, lang: 'ar' };
  it('reads the place, PDF and close messages of its own deck', () => {
    expect(readSlideMessage(at, 'a1')).toEqual({ type: 'at', n: 3, total: 20, lang: 'ar' });
    expect(readSlideMessage({ ...at, type: 'pdf', lang: 'xx' }, 'a1')).toEqual({ type: 'pdf', lang: 'en' });
    expect(readSlideMessage({ ...at, type: 'close' }, 'a1')).toEqual({ type: 'close' });
  });
  it('ignores everything else', () => {
    for (const bad of [null, 'x', {}, { ...at, source: 'other' }, { ...at, id: 'a2' }, { ...at, n: 0 }, { ...at, n: 21 }, { ...at, n: '3' }, { ...at, type: 'go' }]) expect(readSlideMessage(bad, 'a1')).toBeNull();
  });
  it('resumes in the middle and starts again after the end', () => {
    expect(resumeSlide()).toBe(1);
    expect(resumeSlide({ n: 7, total: 20 })).toBe(7);
    expect(resumeSlide({ n: 20, total: 20 })).toBe(1);
  });
  it('builds relative addresses, so they work in the app and on any host', () => {
    expect(slidesUrl('a1', 'ar', 4)).toBe('./slides/a1.html?lang=ar#4');
    expect(slidesPdfUrl('a1', 'en')).toBe('./slides/a1-en.pdf');
    expect(slidesUrl('a1', 'en', 2, true)).toBe('./slides/a1.html?lang=en&embed=1#2');
  });
  it('reads the outline and groups it by section', () => {
    const slides = [{ title: 'Cover', part: '' }, { title: 'A', part: 'One' }, { title: 'B', part: 'One' }, { title: 'C', part: 'Two' }, { title: 'Sources', part: '' }, { bad: 1 }];
    const m = readSlideMessage({ ...at, type: 'outline', slides }, 'a1');
    expect(m).toEqual({ type: 'outline', lang: 'ar', slides: slides.slice(0, 5) });
    expect(groupOutline(slides.slice(0, 5) as { title: string; part: string }[]).map((g) => [g.part, g.items.map((i) => i.n)])).toEqual([['', [1]], ['One', [2, 3]], ['Two', [4]], ['', [5]]]);
  });
  it('labels its own commands so a deck can tell them apart', () => {
    expect(deckCommand({ type: 'go', n: 3 })).toEqual({ source: 'hub-slides-app', type: 'go', n: 3 });
  });
  it('every built deck understands the app and animates its slides', () => {
    for (const html of Object.values(decks)) {
      expect(html).toContain("q.get('embed') === '1'");
      expect(html).toContain('hub-slides-app');
      expect(html).toContain('@keyframes rise');
    }
  });
});
