import { useEffect, useState } from 'react';
import type { Block } from '../content/types';

/** The Arabic reading of a module. Blocks line up one to one with the English ones. */
export interface ArabicChapter { id: string; title: string; summary: string; objectives: string[]; blocks: Block[] }

const files = import.meta.glob<ArabicChapter>('../content/ar/chapters/*.json', { import: 'default' });
const loaded = new Map<string, ArabicChapter>();

export const hasArabicText = (id: string) => `../content/ar/chapters/${id}.json` in files;

/** The Arabic text of a module, or null while it loads, when it is off, or when there is none yet. */
export function useArabicChapter(id: string, on: boolean): ArabicChapter | null {
  const [, setReady] = useState('');
  const load = files[`../content/ar/chapters/${id}.json`];
  useEffect(() => {
    if (!on || !load || loaded.has(id)) return;
    let live = true;
    load().then((c) => {
      loaded.set(id, c);
      if (live) setReady(id);
    }).catch(() => undefined); // the English text stays on screen
    return () => {
      live = false;
    };
  }, [id, on, load]);
  return on ? (loaded.get(id) ?? null) : null;
}
