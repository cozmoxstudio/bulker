/**
 * Proof that the charts are fed by data, not drawn at fixed lengths.
 *
 * Three Health Connect datasets are injected before the app mounts, and the same
 * two screens are shot with each. The bar geometry is read out of the DOM, so the
 * comparison is of the pixels the chart actually drew, not of the numbers the
 * screen printed.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = '/downloads/charts';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });

const CLIP = { x: 0, y: 0, width: 390, height: 844 };

const ymd = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

// A: four measured days, three with no record at all
const A = { days: { [ymd(6)]: 3200, [ymd(4)]: 8100, [ymd(2)]: 5400, [ymd(0)]: 9120 }, hours: [0,0,420,900,300,1100,240,1800,600,700,0,0] };
// B: every day measured, a different shape
const B = { days: { [ymd(6)]: 12400, [ymd(5)]: 2400, [ymd(4)]: 15100, [ymd(3)]: 5100, [ymd(2)]: 9800, [ymd(1)]: 300, [ymd(0)]: 17800 }, hours: [0,0,0,0,0,0,0,0,0,0,0,0] };
// C: connected, but the phone has no records at all
const C = { days: {}, hours: [] };

const click = (page, id) => page.evaluate((tid) => {
  const el = document.querySelector(`[data-testid="${tid}"]`);
  if (!el) return false;
  el.click();
  return true;
}, id);

async function shot(page, dataset, name, screen) {
  await page.evaluateOnNewDocument((data) => {
    window.__BULKER_HEALTH__ = data;
    try { localStorage.clear(); } catch {}
  }, dataset);
  await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 1100));
  // first run lands on onboarding; fill it the way tabs.mjs does
  for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
    const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
  }
  await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
  await new Promise((r) => setTimeout(r, 1100));
  if (screen === 'steps') {
    await click(page, 'tab-2');
    await new Promise((r) => setTimeout(r, 1100));
  }
  const probe = await page.evaluate((tid) => {
    const box = document.querySelector(`[data-testid="${tid}"]`);
    const text = (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').trim();
    if (!box) return { found: false, text: text.slice(0, 160) };
    const bars = Array.from(box.querySelectorAll('*'))
      .map((n) => n.getAttribute('style') ?? '')
      .map((st) => /height:\s*([\d.]+)px/.exec(st))
      .filter(Boolean)
      .map((m) => Number(m[1]))
      .filter((h) => h >= 0 && h <= 200);
    return { found: true, heights: bars.slice(0, 40), text: text.slice(0, 200) };
  }, screen === 'steps' ? 'steps-week-bars' : 'home-steps-bars');
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: CLIP });
  return probe;
}

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

const results = {};
results['home-A'] = await shot(page, A, 'home-A-four-days', 'home');
results['home-B'] = await shot(page, B, 'home-B-seven-days', 'home');
results['home-C'] = await shot(page, C, 'home-C-no-records', 'home');
results['steps-A'] = await shot(page, A, 'steps-A-four-days', 'steps');
results['steps-B'] = await shot(page, B, 'steps-B-seven-days', 'steps');
results['steps-C'] = await shot(page, C, 'steps-C-no-records', 'steps');

console.log(JSON.stringify(results, null, 1));
await browser.close();
