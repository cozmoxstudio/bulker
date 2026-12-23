/**
 * Two checks after the safe-area and field fixes:
 *  - the onboarding fields with real values typed in (192 / 67.0), to see the text
 *    sits inside its rounded frame;
 *  - the home week strip, to see all seven names whole.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { fit } from './fit.mjs';
const OUT = '/downloads/fixes';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; });
  await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 1100));

for (const [id, v] of [['ob-name','محمد'],['ob-age','24'],['ob-height','192'],['ob-weight','67.0']]) {
  const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
}
const chip = await page.$('[data-testid="ob-activity-moderate"]');
if (chip) await chip.click();
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: `${OUT}/onboarding-filled.png`  });
await page.screenshot({ path: `${OUT}/onboarding-filled.png` });
await fit(`${OUT}/onboarding-filled.png`);

// where each value actually sits inside its field
const boxes = await page.evaluate(() => {
  const out = [];
  for (const id of ['ob-age','ob-height','ob-weight']) {
    const input = document.querySelector(`[data-testid="${id}"]`);
    if (!input) continue;
    const frame = input.closest('div');
    const i = input.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    out.push({ id, value: input.value, inputRight: Math.round(i.right), frameRight: Math.round(f.right), gap: Math.round(f.right - i.right) });
  }
  return out;
});

await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
await new Promise((r) => setTimeout(r, 1000));
await page.evaluate(() => {
  const s = document.querySelector('[data-testid="home-scroll"]');
  const w = document.querySelector('[data-testid="home-week"]');
  if (s && w) s.scrollTop = w.getBoundingClientRect().top + s.scrollTop - 340;
});
await new Promise((r) => setTimeout(r, 600));
const week = await page.evaluate(() => {
  const el = document.querySelector('[data-testid="home-week"]');
  return el ? (el.innerText || '').replace(/\s+/g, ' ').trim() : 'missing';
});
await page.screenshot({ path: `${OUT}/home-week.png`, clip: { x: 0, y: 300, width: 390, height: 300 } });
await fit(`${OUT}/home-week.png`);

console.log(JSON.stringify({ boxes, week }, null, 1));
await browser.close();
