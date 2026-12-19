import { CHAPTERS, GLOSSARY } from '../content';
import { INTERACTIVES } from '../interactives/registry';
import type { InteractiveId } from '../content/types';
import { slugify, type Doc } from './search';

let cache: Doc[] | null = null;

/** Build once per session from the typed content. */
export function searchDocs(): Doc[] {
  if (cache) return cache;
  const docs: Doc[] = [];
  for (const ch of CHAPTERS) {
    docs.push({ kind: 'chapter', title: ch.title, text: `${ch.summary} ${ch.objectives.join(' ')}`, to: `/learn/${ch.id}`, chapter: ch.id });
    let heading = '';
    let buf: string[] = [];
    const flush = () => {
      if (heading) docs.push({ kind: 'section', title: heading, text: buf.join(' '), to: `/learn/${ch.id}?s=${slugify(heading)}`, chapter: ch.id });
    };
    for (const b of ch.blocks) {
      if (b.type === 'h') {
        flush();
        heading = b.text;
        buf = [];
      } else if (b.type === 'p' || b.type === 'callout') buf.push(b.text);
      else if (b.type === 'list') buf.push(b.items.join(' '));
      else if (b.type === 'example') buf.push(b.title, ...b.steps);
      else if (b.type === 'interactive') {
        const it = INTERACTIVES[b.id as InteractiveId];
        if (it) docs.push({ kind: 'interactive', title: it.name, text: heading || ch.title, to: `/learn/${ch.id}?s=i-${b.id}`, chapter: ch.id });
      }
    }
    flush();
  }
  for (const g of GLOSSARY) docs.push({ kind: 'term', title: g.term, text: g.def, to: `/glossary?q=${encodeURIComponent(g.term)}`, chapter: g.chapter });
  cache = docs;
  return docs;
}
