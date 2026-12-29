import type { Chapter } from './types';

/** Every lab of a module, keyed by the source chapter it came from (the first is the module's own). */
export const moduleLabs = (ch: Chapter): { id: string; lab: Chapter['lab'] }[] => (ch.parts ?? [{ id: ch.id, lab: ch.lab }]).map((p) => ({ id: p.id, lab: p.lab }));
/** A module's lab work counts as done once every one of its labs is ticked. */
export const labsDone = (ch: Chapter, labs: Record<string, { done?: boolean } | undefined>): boolean => moduleLabs(ch).every((l) => !!labs[l.id]?.done);
