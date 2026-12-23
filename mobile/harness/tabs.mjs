/**
 * One screenshot per destination, by testID so a label change cannot break it.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { fit } from './fit.mjs';
const OUT = '/downloads/tabs';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const CLIP = { x: 0, y: 0, width: 390, height: 844 };

async function open({ onboard }) {
  await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 900));
  if (!onboard) return;
  for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
    const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
  }
  const chip = await page.$('[data-testid="ob-activity-moderate"]');
  if (chip) await chip.click();
  await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
  await new Promise((r) => setTimeout(r, 900));
}

const click = (id) => page.evaluate((tid) => {
  const el = document.querySelector(`[data-testid="${tid}"]`);
  if (!el) return false;
  el.click();
  return true;
}, id);

const cases = [
  ['00-onboarding', null, false],
  ['01-home', null, true],
  ['02-water', 'home-water', true],
  ['03-workout', 'fab', true],
  ['04-plan', 'tab-1', true],
  ['05-steps', 'tab-2', true],
  ['06-nutrition', 'home-calories', true],
  ['07-profile', 'tab-3', true],
];

const rows = [];
for (const [name, id, onboard] of cases) {
  await open({ onboard });
  let ok = true;
  if (id) { ok = await click(id); await new Promise((r) => setTimeout(r, 900)); }
  await fit(await page.screenshot({ path: `${OUT}/${name}.png`, clip: CLIP });
  const info = await page.evaluate(() => {
    const root = document.getElementById('root');
    const scroller = document.querySelector('[data-testid$="-screen"]') || document.querySelector('[data-testid="home-scroll"]');
    const text = (root?.innerText ?? '').replace(/\s+/g, ' ').trim();
    return {
      nodes: root ? root.querySelectorAll('*').length : 0,
      first: text.slice(0, 40),
      scroll: scroller ? `${scroller.scrollHeight}/${scroller.clientHeight}` : 'none',
    };
  });
  rows.push([name, ok, info]);
}
await browser.close();
for (const [name, ok, i] of rows) console.log(`${name.padEnd(15)} click=${ok} nodes=${String(i.nodes).padStart(4)} scroll=${i.scroll.padEnd(11)} «${i.first}»`);
