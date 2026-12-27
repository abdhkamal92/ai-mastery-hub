import { Capacitor } from '@capacitor/core';
import type { LessonLang } from './settings';
import { openFile } from './saveFile';

/** Last slide opened per module. */
export type SlidePlaces = Record<string, { n: number; total: number }>;

export type SlideMessage =
  | { type: 'at'; n: number; total: number; lang: LessonLang }
  | { type: 'pdf'; lang: LessonLang }
  | { type: 'close' };

const lang = (v: unknown): LessonLang => (v === 'ar' ? 'ar' : 'en');

export const slidesUrl = (id: string, l: LessonLang, n = 1) => `./slides/${id}.html?lang=${l}#${n}`;
export const slidesPdfUrl = (id: string, l: LessonLang) => `./slides/${id}-${l}.pdf`;

/** Read a message posted by a deck (scripts/slides/deck.js). Anything else, or another module's deck, gives null. */
export function readSlideMessage(data: unknown, id: string): SlideMessage | null {
  if (!data || typeof data !== 'object') return null;
  const m = data as Record<string, unknown>;
  if (m.source !== 'hub-slides' || m.id !== id) return null;
  if (m.type === 'close') return { type: 'close' };
  if (m.type === 'pdf') return { type: 'pdf', lang: lang(m.lang) };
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
