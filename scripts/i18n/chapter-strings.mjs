/**
 * Arabic reading for the modules, kept as one plain text file per module.
 *
 *   node scripts/i18n/chapter-strings.mjs extract a1   print every translatable string, one per line
 *   node scripts/i18n/chapter-strings.mjs build [a1…]  src/content/ar/text/<id>.txt → src/content/ar/chapters/<id>.json
 *
 * Same rules as video-strings.mjs: one translation per line, in the order `extract` prints them.
 * Formulas, code and interactives come from the English module.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { bidi } from './video-strings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TXT = path.join(root, 'src/content/ar/text');
const OUT = path.join(root, 'src/content/ar/chapters');

function mapBlock(b, fn) {
  switch (b.type) {
    case 'p': case 'h': case 'callout': return { ...b, text: fn(b.text) };
    case 'list': return { ...b, items: b.items.map(fn) };
    case 'eq': return b.caption ? { ...b, caption: fn(b.caption) } : b;
    case 'example': return { ...b, title: fn(b.title), steps: b.steps.map(fn) };
    default: return b;
  }
}
export const mapChapter = (c, fn) => ({ id: c.id, title: fn(c.title), summary: fn(c.summary), objectives: c.objectives.map((o) => fn(o)), blocks: c.blocks.map((b) => mapBlock(b, (s) => fn(s))) });

const [cmd, ...ids] = process.argv.slice(2);
const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { SOURCE_CHAPTERS: CHAPTERS } = await server.ssrLoadModule('/src/content/index.ts'); // one text file per source chapter, folded into modules at load
  const get = (id) => CHAPTERS.find((c) => c.id === id) ?? (() => { throw new Error(`No module ${id}`); })();
  if (cmd === 'extract') {
    for (const id of ids) mapChapter(get(id), (s) => { console.log(s); return s; });
  } else if (cmd === 'build') {
    const list = ids.length ? ids : fs.readdirSync(TXT).filter((f) => f.endsWith('.txt')).map((f) => f.slice(0, -4)).sort();
    fs.mkdirSync(OUT, { recursive: true });
    for (const id of list) {
      const lines = fs.readFileSync(path.join(TXT, `${id}.txt`), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('# '));
      let i = 0;
      const ar = mapChapter(get(id), () => { const l = lines[i++] ?? ''; return bidi(l, /[\u0600-\u06FF]/.test(l)); });
      if (i !== lines.length) { console.error(`${id}: ${lines.length} translated lines for ${i} strings`); process.exitCode = 1; continue; }
      fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify(ar));
      console.log(`${id}: ${i} strings`);
    }
  }
} finally {
  await server.close();
}
