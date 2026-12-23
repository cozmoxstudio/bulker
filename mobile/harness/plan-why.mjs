/**
 * The onboarding answers, and the plan they produce.
 *
 * Two things the last build could not show: the two questions that decide the
 * split (days a week, how long he has trained), and the plan screen saying in his
 * own numbers why it is that plan. Both are captured here at phone width.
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
  await sleep(250);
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

// the questions are answered, so the start button has to be live now
const startState = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('[role="button"]')].find((el) => (el.innerText || '').includes('يلا نبدأ'));
  return btn ? { disabled: btn.getAttribute('aria-disabled') === 'true' } : null;
});
await page.screenshot({ path: `${OUT}/onboarding-360.png` });
// the card must not be wider than the screen: this is the defect that keeps coming back
const overflow = await page.evaluate(() => {
  const root = document.getElementById('root');
  const card = root?.querySelector('[data-testid="onboarding"] [data-testid]') ?? root;
  const all = [...(root?.querySelectorAll('*') ?? [])];
  const wide = all
    .map((el) => ({ el, b: el.getBoundingClientRect() }))
    .filter(({ b }) => b.width > 0 && (b.right > innerWidth + 0.5 || b.left < -0.5))
    .map(({ el, b }) => `${el.tagName}.${(el.className || '').toString().slice(0, 30)} left=${Math.round(b.left)} right=${Math.round(b.right)}`);
  return { viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth, overflowing: wide.slice(0, 8) };
});
console.log('OVERFLOW', JSON.stringify(overflow));

await page.evaluate(() => {
  const btn = [...document.querySelectorAll('[role="button"]')].find((el) => (el.innerText || '').includes('يلا نبدأ'));
  btn?.click();
});
await sleep(700);

// الخطة tab, then the recommendation card
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((el) => (el.getAttribute('aria-label') || '').includes('الخطة'));
  tab?.click();
});
await sleep(700);
await page.screenshot({ path: `${OUT}/plan-pick-why.png` });

const pickText = await page.evaluate(() => (document.getElementById('root')?.innerText ?? '').replace(/\s+/g, ' ').trim());
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('[role="button"]')].find((el) => (el.innerText || '').includes('اختار الخطة دي'));
  btn?.click();
});
await sleep(700);
await page.screenshot({ path: `${OUT}/plan-because.png` });

const planText = await page.evaluate(() => {
  const root = document.getElementById('root');
  const el = root?.querySelector('[data-testid="plan-because"]');
  return {
    hasBecause: !!el,
    because: el ? el.innerText.replace(/\s+/g, ' ').trim() : null,
    screen: (root?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 400),
  };
});

console.log(JSON.stringify({ startState, pickText: pickText.slice(0, 400), planText, errors }, null, 1));
await browser.close();
