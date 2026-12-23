// Export a lesson to JPEG frames for an MP4 (dev only; needs playwright-core and `npx vite preview --port 4173`).
// node scripts/tts/render-frames.mjs <id> <fps> <firstFrame> <endFrame> <outDir>, then:
// ffmpeg -framerate <fps> -i <outDir>/f%06d.jpg -i public/lessons/<id>.ogg -c:v libx264 -crf 24 -tune animation -pix_fmt yuv420p -c:a aac -shortest out.mp4
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [id, fps, w0, w1, outDir] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5]), process.argv[6]];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await p.goto(`http://localhost:4173/#/render/${id}`);
await p.waitForFunction(() => !!window.__mgSet && !!window.__mgDuration, null, { timeout: 20000 });
const dur = await p.evaluate(() => window.__mgDuration);
const total = Math.ceil(dur * fps);
const end = Math.min(total, w1);
fs.mkdirSync(outDir, { recursive: true });
for (let f = w0; f < end; f++) {
  await p.evaluate((t) => new Promise((r) => { window.__mgSet(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), f / fps);
  await p.screenshot({ path: `${outDir}/f${String(f).padStart(6, '0')}.jpg`, type: 'jpeg', quality: 88 });
}
console.log('done', w0, end, total);
await b.close();
