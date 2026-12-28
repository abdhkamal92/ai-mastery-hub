import { Capacitor } from '@capacitor/core';
import type { LessonLang } from './settings';
import { openFile } from './saveFile';

/** One slide in the contents list: its title and the section it belongs to ('' for the cover and the extras). */
export interface SlideOutline { title: string; part: string }

/** Last slide opened per module. */
export type SlidePlaces = Record<string, { n: number; total: number }>;

export type SlideMessage =
  | { type: 'at'; n: number; total: number; lang: LessonLang }
  | { type: 'outline'; lang: LessonLang; slides: SlideOutline[] }
  | { type: 'pdf'; lang: LessonLang }
  | { type: 'close' };

const lang = (v: unknown): LessonLang => (v === 'ar' ? 'ar' : 'en');

export const slidesUrl = (id: string, l: LessonLang, n = 1, embed = false) => `./slides/${id}.html?lang=${l}${embed ? '&embed=1' : ''}#${n}`;

/** A command from the app to an embedded deck. */
export const deckCommand = (m: { type: 'go'; n: number } | { type: 'lang'; lang: LessonLang }) => ({ source: 'hub-slides-app', ...m });

/** Group slides under their section titles, keeping the slide numbers (from 1). */
export function groupOutline(slides: SlideOutline[]): { part: string; items: { n: number; title: string }[] }[] {
  const out: { part: string; items: { n: number; title: string }[] }[] = [];
  slides.forEach((s, i) => {
    const last = out[out.length - 1];
    if (last && last.part === s.part) last.items.push({ n: i + 1, title: s.title });
    else out.push({ part: s.part, items: [{ n: i + 1, title: s.title }] });
  });
  return out;
}
export const slidesPdfUrl = (id: string, l: LessonLang) => `./slides/${id}-${l}.pdf`;

/** Read a message posted by a deck (scripts/slides/deck.js). Anything else, or another module's deck, gives null. */
export function readSlideMessage(data: unknown, id: string): SlideMessage | null {
  if (!data || typeof data !== 'object') return null;
  const m = data as Record<string, unknown>;
  if (m.source !== 'hub-slides' || m.id !== id) return null;
  if (m.type === 'close') return { type: 'close' };
  if (m.type === 'pdf') return { type: 'pdf', lang: lang(m.lang) };
  if (m.type === 'outline' && Array.isArray(m.slides)) {
    const slides = (m.slides as unknown[]).filter((x): x is SlideOutline => !!x && typeof (x as SlideOutline).title === 'string' && typeof (x as SlideOutline).part === 'string').map((x) => ({ title: x.title.slice(0, 200), part: x.part.slice(0, 200) }));
    return { type: 'outline', lang: lang(m.lang), slides };
  }
  if (m.type === 'at' && Number.isInteger(m.n) && Number.isInteger(m.total)) {
    const n = m.n as number, total = m.total as number;
    if (n >= 1 && n <= total) return { type: 'at', n, total, lang: lang(m.lang) };
  }
  return null;
}

/** Slide to open at: where the reader stopped, or the start once the deck was finished. */
export function resumeSlide(p?: { n: number; total: number }): number {
  return p && p.n > 1 && p.n < p.total ? p.n : 1;
}

/** Open a deck's PDF: a new tab on the web; the app hands a copy to the phone's PDF viewer. */
export async function openSlidesPdf(id: string, l: LessonLang): Promise<void> {
  const url = slidesPdfUrl(id, l);
  if (Capacitor.isNativePlatform()) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('The PDF could not be opened');
    return openFile(`${id}-${l}.pdf`, await r.blob());
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.click();
}
