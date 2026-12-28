// Collects the checkpoint questions of the English video scripts into src/content/videos/cases.json,
// so Home (daily case) and the module reviews can use them without loading every script.
// Run after changing a video script: node scripts/build-cases.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'src/content/videos';
const out = [];
for (const f of readdirSync(dir).filter((f) => /^v\d+\.json$/.test(f)).sort()) {
  const v = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  let i = 0;
  for (const ch of v.chapters) {
    for (const s of ch.scenes) {
      if (s.kind !== 'checkpoint' || !s.options?.length) continue;
      out.push({ ref: `${v.id}.c.${i}`, video: v.id, module: v.module, q: s.question, options: s.options, answer: s.answer, why: s.why });
      i++;
    }
  }
}
writeFileSync(join(dir, 'cases.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`${out.length} cases`);
