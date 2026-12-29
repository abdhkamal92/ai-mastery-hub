import { trackA1 } from './trackA1';
import { trackA2 } from './trackA2';
import { trackA3 } from './trackA3';
import { trackB } from './trackB';
import { trackC } from './trackC';
import { trackD1 } from './trackD1';
import { trackD2 } from './trackD2';
import type { Block, Chapter } from './types';
import { MODULE_ORDER } from './academy';
import { MODULES, moduleOf, type ModuleSpec } from './modules';

/** The source chapters as written. Videos, decks and labs still name these ids. */
export const SOURCE_CHAPTERS: Chapter[] = [...trackA1, ...trackA2, ...trackA3, ...trackB, ...trackC, ...trackD1, ...trackD2];
const source = (id: string) => SOURCE_CHAPTERS.find((c) => c.id === id)!;

const uniq = <T,>(xs: T[], key: (x: T) => string) => xs.filter((x, i) => xs.findIndex((y) => key(y) === key(x)) === i);

/** Fold a module's source chapters into one reading: each later part opens with its title and a bridge sentence. */
export function buildModule(spec: ModuleSpec, get: (id: string) => Chapter = source): Chapter {
  const chs = spec.parts.map(get);
  const head = chs[0];
  if (chs.length === 1) return { ...head, title: spec.title ?? head.title, summary: spec.summary ?? head.summary };
  const blocks: Block[] = [];
  const quiz: Chapter['quiz'] = [];
  const parts: NonNullable<Chapter['parts']> = [];
  chs.forEach((c, i) => {
    if (i > 0) blocks.push({ type: 'h', text: `Part ${i + 1}: ${c.title}` }, { type: 'p', text: spec.bridges?.[c.id]?.en ?? c.summary });
    parts.push({ id: c.id, title: c.title, blockStart: blocks.length, quizStart: quiz.length, lab: c.lab });
    blocks.push(...c.blocks);
    quiz.push(...c.quiz);
  });
  const dated = chs.map((c) => c.asOf).filter(Boolean).sort() as string[];
  return {
    ...head,
    title: spec.title ?? head.title,
    summary: spec.summary ?? head.summary,
    minutes: chs.reduce((a, c) => a + c.minutes, 0),
    objectives: uniq(chs.flatMap((c) => c.objectives), (o) => o),
    blocks,
    quiz,
    lab: head.lab,
    sources: uniq(chs.flatMap((c) => c.sources), (s) => s.url),
    asOf: dated.length ? dated[0] : undefined,
    parts,
  };
}

const BUILT = new Map(MODULES.map((m) => [m.parts[0], buildModule(m)]));
/** The Academy's modules in teaching order (M1 onward). Module ids are their first chapter's id, so saved progress stays put. */
export const CHAPTERS: Chapter[] = MODULE_ORDER.map((id) => BUILT.get(id)!);
/** A module by id. A folded-in chapter's id finds the module that now holds it. */
export const chapterById = (id: string) => BUILT.get(moduleOf(id));
/** Where a source chapter's quiz question now sits in its module's quiz. */
export function quizIndexInModule(chapterId: string, index: number): { module: string; index: number } {
  const m = chapterById(chapterId);
  const part = m?.parts?.find((p) => p.id === chapterId);
  return { module: moduleOf(chapterId), index: (part?.quizStart ?? 0) + index };
}
import { GLOSSARY as RAW_GLOSSARY } from './glossary';
/** Glossary terms, each tagged with the module that now teaches it. */
export const GLOSSARY = RAW_GLOSSARY.map((t) => ({ ...t, chapter: moduleOf(t.chapter) }));

export { moduleLabs, labsDone } from './labs';
