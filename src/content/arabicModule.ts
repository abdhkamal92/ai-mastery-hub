import type { Block } from './types';
import type { ModuleSpec } from './modules';

/** The Arabic reading of one source chapter (src/content/ar/chapters/<id>.json). Blocks line up one to one with the English ones. */
export interface ArabicChapter { id: string; title: string; summary: string; objectives: string[]; blocks: Block[] }

/** Fold a module's Arabic chapters the same way buildModule folds the English ones, so the blocks still line up. */
export function buildArabicModule(spec: ModuleSpec, parts: ArabicChapter[]): ArabicChapter {
  const [head] = parts;
  const blocks: Block[] = [];
  parts.forEach((c, i) => {
    if (i > 0) blocks.push({ type: 'h', text: `الجزء ${i + 1}: ${c.title}` }, { type: 'p', text: spec.bridges?.[c.id]?.ar ?? c.summary });
    blocks.push(...c.blocks);
  });
  return {
    id: head.id,
    title: spec.titleAr ?? head.title,
    summary: spec.summaryAr ?? head.summary,
    objectives: parts.flatMap((c) => c.objectives).filter((o, i, all) => all.indexOf(o) === i),
    blocks,
  };
}
