/**
 * The AR/EN toggle, flipped in a real render.
 *
 * A setting that stores a value and changes nothing is the failure mode here, so
 * this captures the same screen before and after the tap, plus Home in English
 * where the tab labels and the layout direction both have to move.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = '/downloads/fixes';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.split('\n')[0]));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  const t = m.text();
  if (/Invalid DOM property|stop-color|stopColor/.test(t)) return;
  errors.push('console: ' + t.slice(0, 200));
});
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await sleep(500);

const click = async (sel, what) => {
  const el = await page.$(sel);
  if (!el) throw new Error(`${what}: ${sel} not found`);
  await el.click();
  await sleep(300);
};

for (const [id, value] of [['ob-name', 'محمد'], ['ob-age', '23'], ['ob-height', '178'], ['ob-weight', '64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`);
  if (!f) throw new Error(`onboarding: ${id} not found`);
  await f.type(value);
}
await click('[data-testid="ob-activity-moderate"]', 'activity');
await click('[data-testid="ob-sex-male"]', 'sex');
await click('[data-testid="ob-days-4"]', 'days');
await click('[data-testid="ob-exp-3"]', 'experience');
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('[role="button"]')].find((el) => (el.innerText || '').includes('يلا نبدأ'));
  btn?.click();
});
await sleep(800);

// الحساب tab
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((el) => (el.getAttribute('aria-label') || '').includes('حسابي'));
  tab?.click();
});
await sleep(700);
await page.screenshot({ path: `${OUT}/lang-before-ar.png` });
const before = await page.evaluate(() => (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 120));

await click('[data-testid="lang-en"]', 'lang-en');
await sleep(600);
await page.screenshot({ path: `${OUT}/lang-after-en.png` });
const after = await page.evaluate(() => {
  const panel = document.querySelector('[data-testid="lang-panel"]');
  const en = document.querySelector('[data-testid="lang-en"]');
  return {
    panel: panel ? panel.innerText.replace(/\s+/g, ' ').trim() : null,
    enActive: en ? en.getAttribute('aria-selected') ?? en.getAttribute('data-active') ?? en.className.toString().slice(0, 60) : null,
    dir: document.documentElement.getAttribute('dir'),
    bodyDir: getComputedStyle(document.getElementById('root')).direction,
  };
});

// back to home: the tab labels and the direction are the visible proof
await page.evaluate(() => {
  const back = document.querySelector('[data-testid="back"]');
  back?.click();
});
await sleep(700);
await page.screenshot({ path: `${OUT}/home-en.png` });
const tabs = await page.evaluate(() =>
  [...document.querySelectorAll('[role="tab"]')].map((el) => el.getAttribute('aria-label')).join(' | '),
);

// empty nutrition: nothing invented on first run
await page.evaluate(() => {
  const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((n) => (n.innerText || '').includes('Calories') || (n.innerText || '').includes('سعرات'));
  el?.click();
});
await sleep(700);
await page.screenshot({ path: `${OUT}/nutrition-empty.png` });
const nutrition = await page.evaluate(() => (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 200));

console.log(JSON.stringify({ before, after, tabs, nutrition, errors }, null, 1));
await browser.close();
