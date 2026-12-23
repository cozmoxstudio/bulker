/**
 * Two frames the reviewer asked for, taken at the real viewport with no clip:
 * the first-run screen, and the steps screen with a real (injected) week.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { fit } from './fit.mjs';
const OUT = '/downloads/charts';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });

const ymd = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

const A = { days: { [ymd(6)]: 3200, [ymd(4)]: 8100, [ymd(2)]: 5400, [ymd(0)]: 9120 }, hours: [0,0,420,900,300,1100,240,1800,600,700,0,0] };

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

async function load(dataset) {
  await page.evaluateOnNewDocument((data) => {
    window.__BULKER_HEALTH__ = data;
    try { localStorage.clear(); } catch {}
  }, dataset);
  await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 1100));
}

const size = async () => page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));

// 1. first run, untouched
await load(null);
const s1 = await size();
await page.screenshot({ path: `${OUT}/onboarding-full.png`  });
await fit(`${OUT}/onboarding-full.png`);

// 2. steps screen, after onboarding
for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
}
const chip = await page.$('[data-testid="ob-activity-moderate"]');
if (chip) await chip.click();
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
await new Promise((r) => setTimeout(r, 1000));
// the dataset has to be on the page before the steps screen mounts and reads it
await page.evaluate((data) => { window.__BULKER_HEALTH__ = data; }, A);
await page.evaluate(() => { const t = document.querySelector('[data-testid="tab-2"]'); if (t) t.click(); });
await new Promise((r) => setTimeout(r, 1200));
const s2 = await size();
await page.screenshot({ path: `${OUT}/steps-week-A.png`  });
await fit(`${OUT}/steps-week-A.png`);
const text = await page.evaluate(() => (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 240));

console.log(JSON.stringify({ onboardingViewport: s1, stepsViewport: s2, stepsText: text }, null, 1));
await browser.close();
