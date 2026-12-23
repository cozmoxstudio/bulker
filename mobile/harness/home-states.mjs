/**
 * Full Home frames for review: the empty first run, and the same screen after a
 * plan is chosen. No crops - whole 390-wide frames, plus one tall frame of the
 * whole scroll so the top card and the session card can be seen together.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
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

async function open(dataset) {
  await page.evaluateOnNewDocument((data) => {
    window.__BULKER_HEALTH__ = data;
    try { localStorage.clear(); } catch {}
  }, dataset);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 900));
  for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
    const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
  }
  // the activity level is his own answer now; the harness answers it like he would
  const chip = await page.$('[data-testid="ob-activity-moderate"]');
  if (chip) await chip.click();
  await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
  await new Promise((r) => setTimeout(r, 1200));
}

const scrollTo = (y) => page.evaluate((top) => {
  const scroller = document.querySelector('[data-testid="home-scroll"]');
  if (scroller) scroller.scrollTop = top;
}, y);

const report = {};

// 1. first run: no Health Connect, no plan
await open(null);
await page.screenshot({ path: `${OUT}/home-empty-top.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
report.emptyTop = await page.evaluate(() => (document.querySelector('[data-testid="home-scroll"]')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 300));

const scrollerH = await page.evaluate(() => {
  const s = document.querySelector('[data-testid="home-scroll"]');
  return s ? { scrollHeight: s.scrollHeight, clientHeight: s.clientHeight } : null;
});
report.scroller = scrollerH;
await scrollTo(scrollerH ? scrollerH.scrollHeight : 900);
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: `${OUT}/home-empty-bottom.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });

// the whole scroll in one frame
await page.setViewport({ width: 390, height: Math.min(2400, (scrollerH?.scrollHeight ?? 1600) + 20), deviceScaleFactor: 2 });
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: `${OUT}/home-empty-full.png`, clip: { x: 0, y: 0, width: 390, height: Math.min(2400, (scrollerH?.scrollHeight ?? 1600) + 20) } });

// 2. plan chosen, steps coming from the phone
await open(A);
const tabPlan = await page.$('[data-testid="tab-1"]');
if (tabPlan) await tabPlan.click();
await new Promise((r) => setTimeout(r, 900));
const choose = await page.evaluate(() => {
  const b = [...document.querySelectorAll('[role="button"]')].find((e) => (e.innerText || '').includes('اختار الخطة دي'));
  if (b) { b.click(); return true; }
  return false;
});
await new Promise((r) => setTimeout(r, 900));
report.chosePlan = choose;
report.planScreen = await page.evaluate(() => (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 200));
await page.evaluate(() => {
  const back = document.querySelector('[data-testid="back"]');
  if (back) back.click();
  else { const t = document.querySelector('[data-testid="tab-0"]'); if (t) t.click(); }
});
await new Promise((r) => setTimeout(r, 1500));
report.backHome = await page.evaluate(() => (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 120));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: `${OUT}/home-plan-top.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
const h2 = await page.evaluate(() => {
  const s = document.querySelector('[data-testid="home-scroll"]');
  return s ? s.scrollHeight : 0;
});
await scrollTo(h2);
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: `${OUT}/home-plan-bottom.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
await page.setViewport({ width: 390, height: Math.min(2400, h2 + 20), deviceScaleFactor: 2 });
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: `${OUT}/home-plan-full.png`, clip: { x: 0, y: 0, width: 390, height: Math.min(2400, h2 + 20) } });
report.planTop = await page.evaluate(() => (document.querySelector('[data-testid="home-scroll"]')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 320));

console.log(JSON.stringify(report, null, 1));
await browser.close();
