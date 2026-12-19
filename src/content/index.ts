import { trackA1 } from './trackA1';
import { trackA2 } from './trackA2';
import { trackA3 } from './trackA3';
import { trackB } from './trackB';
import { trackC } from './trackC';
import type { Chapter } from './types';

export const CHAPTERS: Chapter[] = [...trackA1, ...trackA2, ...trackA3, ...trackB, ...trackC];
export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);
export { GLOSSARY } from './glossary';
