// Puts the current deck.css and deck.js into the decks already built in public/slides, without measuring
// or printing them again. Use it after a change to the deck's chrome or behaviour only; a change to a
// slide's content still needs build.mjs.
//   node scripts/slides/refresh-chrome.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../public/slides');
const css = readFileSync(join(here, 'deck.css'), 'utf8');
const js = readFileSync(join(here, 'deck.js'), 'utf8');
let n = 0;
for (const f of readdirSync(out).filter((x) => x.endsWith('.html'))) {
  const file = join(out, f);
  const s = readFileSync(file, 'utf8');
  const a = s.indexOf(':root{--ink:'), b = s.indexOf('</style>', a);
  const c = s.indexOf('<script>', b), d = s.lastIndexOf('</script></body>');
  if (a < 0 || b < 0 || c < 0 || d < c) throw new Error(`${f}: not a built deck`);
  writeFileSync(file, s.slice(0, a) + css + s.slice(b, c + 8) + js + s.slice(d));
  n++;
}
console.log(`refreshed ${n} decks`);
