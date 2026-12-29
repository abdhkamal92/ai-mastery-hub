import { useEffect, useState } from 'react';
import { buildArabicModule, type ArabicChapter } from '../content/arabicModule';
import { partsOf, specOf } from '../content/modules';

export type { ArabicChapter };

const files = import.meta.glob<ArabicChapter>('../content/ar/chapters/*.json', { import: 'default' });
const loaded = new Map<string, ArabicChapter>();

const fileOf = (id: string) => files[`../content/ar/chapters/${id}.json`];
/** True when every chapter of the module has its Arabic text. */
export const hasArabicText = (id: string) => partsOf(id).every((p) => !!fileOf(p));

/** Load a module's Arabic text: its chapters folded together, blocks aligned with the English module. */
function loadModule(id: string): Promise<ArabicChapter> | null {
  const parts = partsOf(id);
  if (!parts.every((p) => fileOf(p))) return null;
  return Promise.all(parts.map((p) => fileOf(p)!())).then((chs) => buildArabicModule(specOf(id) ?? { parts }, chs));
}

/** The Arabic text of a module, or null while it loads, when it is off, or when there is none yet. */
export function useArabicChapter(id: string, on: boolean): ArabicChapter | null {
  const [, setReady] = useState('');
  useEffect(() => {
    if (!on || loaded.has(id)) return;
    const load = loadModule(id);
    if (!load) return;
    let live = true;
    load.then((c) => {
      loaded.set(id, c);
      if (live) setReady(id);
    }).catch(() => undefined); // the English text stays on screen
    return () => {
      live = false;
    };
  }, [id, on]);
  return on ? (loaded.get(id) ?? null) : null;
}
