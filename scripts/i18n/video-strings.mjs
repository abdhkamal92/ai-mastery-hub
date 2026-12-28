/**
 * Arabic versions of the video lessons, kept as one plain text file per video.
 *
 *   node scripts/i18n/video-strings.mjs extract v01   print every translatable string, one per line
 *   node scripts/i18n/video-strings.mjs build [v01…]  src/content/ar/scripts/<id>.txt → src/content/ar/videos/<id>.json
 *
 * The text file has the translations in the order `extract` prints the originals, one per line; blank
 * lines and lines starting with # are ignored. Structure, icons, code and formulas come from the
 * English script, so both versions always show the same scenes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EN = path.join(root, 'src/content/videos');
const TXT = path.join(root, 'src/content/ar/scripts');
const OUT = path.join(root, 'src/content/ar/videos');
const TEXT_KEYS = new Set(['title', 'sub', 'module', 'text', 'caption', 'question', 'why', 'h', 'verdict', 'note', 'source', 'label', 'error', 'fix']);
const LIST_KEYS = new Set(['say', 'labels', 'options', 'points', 'items', 'lines']);

/**
 * Keep numbers readable inside a right-to-left line: "16-bit" would show as "bit-16" and "2 × 3 = 6"
 * would run backwards. Sums and money are isolated left to right; a number with a unit gets a mark.
 */
const SUM = /\$?\d[\d.,^]*(?:\s*[×/=+]\s*\$?\d[\d.,^]*)+|\$\d[\d.,]*\d|\$\d/g;
// The same with units inside: "45 × 63 patches = 2,835 tokens".
const UNIT = String.raw`(?: ?(?:%|[A-Za-z][A-Za-z/]*))?`;
const SUM_UNITS = new RegExp(String.raw`[~≈]?\$?\d[\d.,^]*${UNIT}(?:\s*[×/=+÷]\s*\$?\d[\d.,^]*${UNIT})+|\$\d[\d.,]*\d|\$\d`, 'g');
/** `screen` is for text that is only shown. Spoken lines keep the first form, because the recording's hash covers them. */
export function bidi(s, screen = false) {
  if (!/[\u0600-\u06FF]/.test(s)) return screen && /\d/.test(s) ? `\u2066${s}\u2069` : s;
  return s.replace(/[\u200e\u2066\u2069]/g, '').split(new RegExp(`(${(screen ? SUM_UNITS : SUM).source})`)).map((part, i) =>
    i % 2 ? `\u2066${part}\u2069` : part.replace(/(?<![\w.])([~≈]?\d[\d.,]*)(?=[- ]?[A-Za-z%])/g, '\u200e$1')).join('');
}

/** Calls fn(string) for each translatable string in reading order and stores what it returns. */
function mapScene(scene, fn) {
  const walk = (node, key) => {
    if (typeof node === 'string') return TEXT_KEYS.has(key) || LIST_KEYS.has(key) ? fn(node, key) : node;
    if (Array.isArray(node)) return node.map((x) => walk(x, key));
    if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, k)]));
    return node;
  };
  // Code stays code; token and sampling demos show how English text is split.
  const keep = scene.kind === 'code' ? ['lines', 'file', 'error', 'fix'] : scene.kind === 'tokens' ? ['text'] : scene.kind === 'dist' ? ['tokens', 'prompt'] : [];
  const { say, ...rest } = scene;
  const out = {};
  for (const [k, v] of Object.entries(rest)) out[k] = keep.includes(k) ? v : walk(v, k);
  out.say = walk(say, 'say');
  return out;
}

export function mapVideo(v, fn) {
  return {
    id: v.id, module: v.module, n: v.n, title: fn(v.title),
    chapters: v.chapters.map((c) => ({ title: fn(c.title), scenes: c.scenes.map((s) => mapScene(s, fn)) })),
  };
}

const load = (id) => JSON.parse(fs.readFileSync(path.join(EN, `${id}.json`), 'utf8'));

function build(id) {
  const lines = fs.readFileSync(path.join(TXT, `${id}.txt`), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const en = load(id);
  let i = 0;
  const pairs = [];
  const ar = mapVideo(en, (s, key) => { pairs.push([s, lines[i]]); return bidi(lines[i++] ?? '', key !== 'say'); });
  if (i !== lines.length) {
    // Show where the two lists drift apart: numbers in the text are a good landmark.
    throw new Error(`${id}: ${lines.length} translated lines for ${i} strings`);
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify(ar));
  console.log(`${id}: ${i} strings`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...ids] = process.argv.slice(2);
  if (cmd === 'extract') {
    for (const id of ids) mapVideo(load(id), (s) => { console.log(s); return s; });
  } else if (cmd === 'build') {
    const list = ids.length ? ids : fs.readdirSync(TXT).filter((f) => f.endsWith('.txt')).map((f) => f.slice(0, -4)).sort();
    let bad = 0;
    for (const id of list) { try { build(id); } catch (e) { bad++; console.error(String(e.message)); } }
    if (bad) process.exit(1);
  }
}
