/**
 * Screenshot each bar case on its own, at 2x, so the pixels can be judged.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const OUT = '/downloads/barlab';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 420, height: 900, deviceScaleFactor: 2 });
await page.goto('file:///workspace/bulker/mobile/harness/barlab.html?v=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 20000 });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 1500));

const ids = await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid')));
const rows = [];
for (const id of ids) {
  const el = await page.$(`[data-testid="${id}"]`);
  if (!el) continue;
  const box = await el.boundingBox();
  const m = await page.evaluate((tid) => {
    const root = document.querySelector(`[data-testid="${tid}"]`);
    const track = root.querySelectorAll('div');
    // the fill is the widest child of the track; report its rendered width
    let fill = 0;
    let trackW = 0;
    for (const d of track) {
      const b = d.getBoundingClientRect();
      if (b.height <= 8 && b.height > 0 && b.width > trackW) { trackW = b.width; }
    }
    for (const d of track) {
      const b = d.getBoundingClientRect();
      if (b.height <= 8 && b.width > 0 && b.width < trackW + 1) fill = Math.max(fill, b.width);
    }
    return { trackW: Math.round(trackW * 10) / 10, fillW: Math.round(fill * 10) / 10 };
  }, id);
  await page.screenshot({ path: `${OUT}/${id}.png`, clip: { x: box.x, y: box.y, width: box.width, height: box.height } });
  rows.push({ id, ...m });
}
await browser.close();
for (const r of rows) console.log(`${r.id.padEnd(14)} track=${String(r.trackW).padStart(6)}px fill=${String(r.fillW).padStart(6)}px`);
console.log(`\n${rows.length} cases captured in ${OUT}`);
