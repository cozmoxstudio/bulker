/**
 * The Home steps card on its own, twice: with measurements and with none.
 * Element screenshots, so the two cards can be compared side by side.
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
const B = { days: { [ymd(6)]: 12400, [ymd(5)]: 2400, [ymd(4)]: 15100, [ymd(3)]: 5100, [ymd(2)]: 9800, [ymd(1)]: 300, [ymd(0)]: 17800 }, hours: [] };
const C = { days: {}, hours: [] };

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

async function card(dataset, name) {
  await page.evaluateOnNewDocument((data) => {
    window.__BULKER_HEALTH__ = data;
    try { localStorage.clear(); } catch {}
  }, dataset);
  await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 1000));
  for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
    const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
  }
  const chip = await page.$('[data-testid="ob-activity-moderate"]');
  if (chip) await chip.click();
  await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
  await new Promise((r) => setTimeout(r, 1200));
  await page.evaluate(() => {
    const scroller = document.querySelector('[data-testid="home-scroll"]') ?? document.scrollingElement;
    const card = document.querySelector('[data-testid="home-steps-bars"]');
    if (card && scroller) {
      const top = card.getBoundingClientRect().top + scroller.scrollTop;
      scroller.scrollTop = top - 320;
    }
  });
  await new Promise((r) => setTimeout(r, 700));
  // With no measurements there are no bars, so the card itself is the subject.
  const target = (await page.$('[data-testid="home-steps-bars"]')) ?? (await page.$('[data-testid="home-steps"]'));
  if (!target) return 'missing';
  const box = await target.boundingBox();
  await page.screenshot({
    path: `${OUT}/${name}.png`,
    clip: { x: 12, y: Math.max(0, box.y - 56), width: 366, height: box.height + 96 },
  });
  const text = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="home-steps"]');
    return el ? (el.innerText ?? '').replace(/\s+/g, ' ').trim() : 'no card';
  });
  return text;
}

const out = {};
out.A = await card(A, 'home-card-A-four-days');
out.B = await card(B, 'home-card-B-seven-days');
out.C = await card(C, 'home-card-C-no-records');
console.log(JSON.stringify(out, null, 1));
await browser.close();
