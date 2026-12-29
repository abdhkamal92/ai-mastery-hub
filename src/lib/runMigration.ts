import { SOURCE_CHAPTERS } from '../content';
import { MODULES } from '../content/modules';
import { migrateToModules, MIGRATION_KEY, type ModuleLayout } from './migrate';
import { readKey, writeKey } from './store';

const KEYS = ['status', 'quiz', 'reading', 'highlights', 'qstats', 'mistakes', 'slides', 'video-sel'];

/** Re-key progress saved before the Academy moved to 16 modules. Runs once per device. */
export function runModuleMigration(): void {
  try {
    if (readKey<string | null>(MIGRATION_KEY, null)) return;
    const byId = new Map(SOURCE_CHAPTERS.map((c) => [c.id, c]));
    const layout: ModuleLayout[] = MODULES.map((m) => {
      let block = 0;
      let quiz = 0;
      return {
        id: m.parts[0],
        parts: m.parts.map((id, i) => {
          const c = byId.get(id)!;
          if (i > 0) block += 2; // the part heading and its bridge sentence
          const p = { id, blockStart: block, blocks: c.blocks.length, quizStart: quiz, quiz: c.quiz.length };
          block += c.blocks.length;
          quiz += c.quiz.length;
          return p;
        }),
      };
    });
    const before: Record<string, unknown> = {};
    for (const k of KEYS) { const v = readKey<unknown>(k, undefined); if (v !== undefined) before[k] = v; }
    const after = migrateToModules(before, layout);
    for (const k of KEYS) if (after[k] !== undefined) writeKey(k, after[k]);
    writeKey(MIGRATION_KEY, after[MIGRATION_KEY]);
  } catch (e) {
    console.error('Progress migration to 16 modules failed', e);
  }
}
