// Render the Android launcher PNGs from the SVGs (needs Playwright's Chromium): node branding/render-icons.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
const D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const jobs = [];
for (const [d, k] of Object.entries(D)) {
  jobs.push(['icon.svg', `mipmap-${d}/ic_launcher.png`, 48 * k]);
  jobs.push(['icon-round.svg', `mipmap-${d}/ic_launcher_round.png`, 48 * k]);
  jobs.push(['icon-background.svg', `mipmap-${d}/ic_launcher_background.png`, 108 * k]);
  jobs.push(['icon-foreground.svg', `mipmap-${d}/ic_launcher_foreground.png`, 108 * k]);
}
jobs.push(['icon.svg', '../icon-512.png', 512]);
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage();
for (const [src, out, size] of jobs) {
  const svg = readFileSync(dir + src, 'utf8').replace(/width="108" height="108"/, `width="${size}" height="${size}"`);
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  writeFileSync(dir + 'android-res/' + out, await p.locator('svg').screenshot({ omitBackground: true }));
}
await b.close();
console.log(`rendered ${jobs.length} icons`);
