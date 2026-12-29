// Builds public/slides/<id>.html from src/content/slides/<id>.deck, then measures every slide in Chrome,
// picks the largest text size that fits, and prints one PDF per language.
//   npm i --no-save puppeteer-core @fontsource/cairo
//   node scripts/slides/build.mjs            all decks
//   node scripts/slides/build.mjs a1 b2      only these
//   CHROME=/path/to/chrome sets the browser. --no-pdf skips the PDFs.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { inline, parse, renderSlide } from './render.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const out = join(root, 'public/slides');
mkdirSync(out, { recursive: true });

const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith('--'));
const vite = await createServer({ root, server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { CHAPTERS } = await vite.ssrLoadModule('/src/content/index.ts');
const { moduleNo, stageOf } = await vite.ssrLoadModule('/src/content/academy.ts');
const { partsOf, specOf } = await vite.ssrLoadModule('/src/content/modules.ts');
const { buildArabicModule } = await vite.ssrLoadModule('/src/content/arabicModule.ts');

const font = (n) => readFileSync(join(root, `node_modules/@fontsource-variable/cairo/files/cairo-${n}-wght-normal.woff2`)).toString('base64');
const face = (n, r) => `@font-face{font-family:Cairo;font-weight:200 1000;src:url(data:font/woff2;base64,${font(n)}) format("woff2");unicode-range:${r}}`;
const css = face('arabic', 'U+0600-06FF,U+0750-077F,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE80-FEFC') + face('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2012-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215') + readFileSync(join(here, 'deck.css'), 'utf8');
// The PDF printer turns a variable font into large outlines, so the PDFs use the fixed weights instead.
const fixed = (n, w) => readFileSync(join(root, `node_modules/@fontsource/cairo/files/cairo-${n}-${w}-normal.woff2`)).toString('base64');
const printFonts = [400, 700, 800].flatMap((w) => ['arabic', 'latin'].map((n) => `@font-face{font-family:CairoP;font-weight:${w === 800 ? '800 1000' : w === 700 ? '600 700' : '200 500'};src:url(data:font/woff2;base64,${fixed(n, w)}) format("woff2");${n === 'arabic' ? 'unicode-range:U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE80-FEFC' : ''}}`)).join('') + 'body{font-family:CairoP,Cairo,sans-serif!important}';
const js = readFileSync(join(here, 'deck.js'), 'utf8');
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const STAGE_AR = { F: 'الأساسيات والاستخدام المحترف', A: 'بناء أنظمة الـ AI', O: 'الجودة والأمان والتشغيل', L: 'الـ Architecture والقيادة' };

function html(ch, ar, deck, fits) {
  const no = moduleNo(ch.id), stage = stageOf(ch.id);
  const total = deck.slides.length + 3;
  const sources = [...ch.sources, ...deck.sources.filter((s) => !ch.sources.some((c) => c.url === s.url))];
  const parts = [];
  deck.slides.forEach((s, i) => { if (s.part && parts.at(-1)?.t !== s.part) parts.push({ t: s.part, n: i + 3 }); });
  const lang = (li) => {
    const c = li ? ar : ch;
    const k = (i) => fits?.[li ? 'ar' : 'en']?.[i] ?? 1;
    const head = (title, n, i, body) => `<section class="slide"><div class="top"><span></span><span class="pg" dir="ltr">${n} / ${total}</span></div><h2>${title}</h2><div class="body" style="--k:${k(i)}"><div class="main">${body}</div></div></section>`;
    return [
      `<section class="slide cover"><div class="in"><div class="m">${li ? inline(`Module ${no}`, true) : `Module ${no}`}</div><h1>${inline(c.title, !!li)}</h1><p>${inline(c.summary, !!li)}</p><div class="s">${li ? inline(`${STAGE_AR[stage.code]} · AI Mastery Hub · ديسمبر 2026`, true) : `${stage.name} · AI Mastery Hub · December 2026`}</div></div></section>`,
      head(li ? 'اللي هنشرحه هنا' : 'What this deck covers', 2, 1, `<ol class="map${parts.length > 8 ? ' two' : ''}"${parts.length > 8 ? ` style="grid-template-rows:repeat(${Math.ceil(parts.length / 2)},auto);grid-auto-flow:column"` : ''}>${parts.map((p, i) => `<li><span class="n">${i + 1}</span><b>${inline(p.t[li], !!li)}</b><a href="#${p.n}" data-go="${p.n}">${p.n}</a></li>`).join('')}</ol>`),
      ...deck.slides.map((s, i) => `<section class="slide">${renderSlide(s, li, { id: ch.id, n: i + 3, total, k: k(i + 2) })}</section>`),
      head(li ? 'المصادر' : 'Sources', total, total - 1, `<div class="srcs">${sources.map((s) => `<div dir="ltr"><a href="${s.url.replace(/&/g, '&amp;')}" target="_blank" rel="noopener noreferrer">${inline(s.label, false)}</a><small>${s.url.replace('https://', '')}</small></div>`).join('')}</div>`),
    ].join('\n');
  };
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>M${no} ${ch.title.replace(/&/g, '&amp;')}</title><style>${css}</style></head>
<body data-id="${ch.id}" data-stage="${stage.code}">
<main class="deck" id="en" lang="en" dir="ltr">${lang(0)}</main>
<main class="deck" id="ar" lang="ar" dir="rtl" hidden>${lang(1)}</main>
<div class="over"><ol></ol></div>
<nav class="nav"><span class="prog"></span><button id="close" aria-label="Close" hidden>${ic('M6 6l12 12M18 6 6 18')}</button><button id="list" aria-label="All slides">${ic('M4 6h16M4 12h16M4 18h16')}</button><button id="lang">عربي</button><span class="sp"></span><button id="prev" aria-label="Previous slide">${ic('M15 5l-7 7 7 7')}</button><span class="cnt"></span><button id="next" aria-label="Next slide">${ic('M9 5l7 7-7 7')}</button><span class="sp"></span><a id="pdf" download>PDF</a><button id="full" aria-label="Full screen">${ic('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}</button></nav>
<script>${js}</script></body></html>
`;
}

const STEPS = [1.24, 1.18, 1.12, 1.06, 1, 0.95, 0.9, 0.85, 0.8, 0.75];
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 772 });
const problems = [];
for (const ch of CHAPTERS) {
  const src = join(root, `src/content/slides/${ch.id}.deck`);
  if ((only.length && !only.includes(ch.id)) || !existsSync(src)) continue;
  const ar = buildArabicModule(specOf(ch.id) ?? { parts: [ch.id] }, partsOf(ch.id).map((p) => JSON.parse(readFileSync(join(root, `src/content/ar/chapters/${p}.json`), 'utf8'))));
  const deck = parse(readFileSync(src, 'utf8'));
  const file = join(out, `${ch.id}.html`);
  writeFileSync(file, html(ch, ar, deck, null));
  const url = pathToFileURL(file).href;
  await page.goto(url);
  const fits = await page.evaluate(async (steps) => {
    await document.fonts.ready;
    const res = {};
    for (const l of ['en', 'ar']) {
      const d = document.getElementById(l);
      d.hidden = false;
      res[l] = [];
      for (const s of d.children) {
        const b = s.querySelector('.body');
        s.style.display = 'flex';
        s.style.transform = 'none';
        s.style.left = '0';
        let k = 1;
        if (b) {
          k = 0;
          for (const t of steps) {
            b.style.setProperty('--k', t);
            const box = (b.querySelector('.main') ?? b).getBoundingClientRect();
            const bad = b.scrollHeight > b.clientHeight + 1 || [...b.querySelectorAll('.main *:not(svg *):not(.bf)')].some((e) => { const r = e.getBoundingClientRect(); return r.width && (r.bottom > box.bottom + 2 || r.top < box.top - 2 || r.right > box.right + 3 || r.left < box.left - 3); });
            if (!bad) { k = t; break; }
          }
        }
        s.style.display = '';
        res[l].push(k);
      }
    }
    return res;
  }, STEPS);
  for (const l of ['en', 'ar']) fits[l].forEach((k, i) => { if (!k) { problems.push(`${ch.id} ${l} slide ${i + 1} overflows: ${deck.slides[i - 2]?.title[0]}`); fits[l][i] = 0.75; } else if (k < 0.8) problems.push(`${ch.id} ${l} slide ${i + 1} is small (${k})`); });
  writeFileSync(file, html(ch, ar, deck, fits));
  // Boxes of a diagram must not touch each other, on a laptop or on a phone.
  for (const [w, h, name] of [[1280, 772, 'laptop'], [360, 740, 'phone']]) {
    await page.setViewport({ width: w, height: h });
    for (const l of ['en', 'ar']) {
      await page.goto(`${url}?lang=${l}`);
      const hits = await page.evaluate((l) => [...document.getElementById(l).children].flatMap((s, i) => {
        s.style.display = 'flex';
        const g = s.querySelector('.graph');
        const f = g?.getBoundingClientRect();
        const b = g ? [...g.querySelectorAll('.node')].map((e) => ({ r: e.getBoundingClientRect(), t: e.textContent })) : [];
        const k = f ? g.offsetWidth / f.width : 1;
        const bad = b.flatMap((p, x) => [...(p.r.left < f.left - 12 / k || p.r.right > f.right + 12 / k ? [`${p.t} leaves the page`] : []), ...b.slice(x + 1).filter((q) => p.r.left < q.r.right && q.r.left < p.r.right && p.r.top < q.r.bottom && q.r.top < p.r.bottom).map((q) => `${p.t} / ${q.t}`)]);
        if (s.scrollWidth > s.clientWidth + 1) bad.push('wider than the screen');
        s.style.display = '';
        return bad.map((t) => `slide ${i + 1}: ${t}`);
      }), l);
      problems.push(...hits.map((t) => `${ch.id} ${l} ${name} ${t}`));
    }
  }
  await page.setViewport({ width: 1280, height: 772 });
  let sizes = '';
  if (!args.includes('--no-pdf')) {
    for (const l of ['en', 'ar']) {
      await page.goto(`${url}?lang=${l}`);
      await page.addStyleTag({ content: printFonts });
      await page.evaluate(() => document.fonts.ready.then(() => 1));
      const pdf = join(out, `${ch.id}-${l}.pdf`);
      await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, tagged: false });
      sizes += ` ${l} ${(statSync(pdf).size / 1024).toFixed(0)} KB`;
    }
  }
  console.log(`${ch.id}: ${deck.slides.length + 3} slides, html ${(statSync(file).size / 1024).toFixed(0)} KB, pdf${sizes}`);
}
await browser.close();
await vite.close();
if (problems.length) console.log(problems.join('\n'));
process.exit(0);
