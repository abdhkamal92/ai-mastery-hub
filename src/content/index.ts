import { trackA1 } from './trackA1';
import { trackA2 } from './trackA2';
import { trackA3 } from './trackA3';
import { trackB } from './trackB';
import { trackC } from './trackC';
import { trackD1 } from './trackD1';
import { trackD2 } from './trackD2';
import type { Chapter } from './types';
import { MODULE_ORDER } from './academy';

const ALL: Chapter[] = [...trackA1, ...trackA2, ...trackA3, ...trackB, ...trackC, ...trackD1, ...trackD2];
/** Chapters in AI Academy module order (M1 onward). Ids never change, so saved progress survives reordering. */
export const CHAPTERS: Chapter[] = MODULE_ORDER.map((id) => ALL.find((c) => c.id === id)!).concat(ALL.filter((c) => !MODULE_ORDER.includes(c.id)));
export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);
export { GLOSSARY } from './glossary';
