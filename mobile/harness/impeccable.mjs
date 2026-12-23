/**
 * The impeccable pass, measured instead of eyeballed.
 *
 * On a 360dp phone three things decide whether a screen feels made or thrown
 * together: every tappable thing is at least 44dp tall, nothing sits closer than
 * 8dp to the screen edge, and a number never wraps. This walks the real screens
 * and reports each violation with the element's text so it can be fixed.
 */
import puppeteer from 'puppeteer-core';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 360;

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
await page.setViewport({ width: W, height: 800, deviceScaleFactor: 1 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await sleep(500);

const audit = (name) =>
  page.evaluate((screen) => {
    const root = document.getElementById('root');
    if (!root) return { screen, missing: true };
    const all = [...root.querySelectorAll('*')];
    const label = (el) => (el.getAttribute('aria-label') || el.innerText || el.getAttribute('data-testid') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 34);
    const pressable = all.filter((el) => el.getAttribute('role') === 'button' || el.tagName === 'BUTTON' || el.getAttribute('tabindex') === '0');
    const small = pressable
      .map((el) => ({ el, b: el.getBoundingClientRect() }))
      .filter(({ b }) => b.width > 0 && b.height > 0 && b.height < 44)
      .map(({ el, b }) => `${label(el)} (${Math.round(b.width)}x${Math.round(b.height)})`);
    const cramped = all
      .map((el) => ({ el, b: el.getBoundingClientRect() }))
      .filter(({ el, b }) => b.width > 4 && b.height > 4 && el.children.length === 0)
      .filter(({ b }) => b.left < 8 || b.right > innerWidth - 8)
      .map(({ el, b }) => `${label(el)} [${Math.round(b.left)}..${Math.round(b.right)}]`);
    const wrappedNumbers = all
      .filter((el) => el.children.length === 0 && /\d/.test(el.innerText || ''))
      .map((el) => ({ el, b: el.getBoundingClientRect(), lh: parseFloat(getComputedStyle(el).lineHeight) || 0 }))
      .filter(({ el, b, lh }) => lh > 0 && b.height > lh * 1.6 && (el.innerText || '').trim().length < 24)
      .map(({ el, b, lh }) => `${label(el)} h=${Math.round(b.height)} lh=${Math.round(lh)}`);
    return { screen, small: small.slice(0, 6), cramped: cramped.slice(0, 6), wrappedNumbers: wrappedNumbers.slice(0, 6) };
  }, name);

const results = [];
const tap = async (sel, ms = 700) => { const el = await page.$(sel); if (el) { await el.click(); await sleep(ms); return true; } return false; };

// onboarding
results.push(await audit('onboarding'));
for (const [id, v] of [['ob-name', 'محمد'], ['ob-age', '23'], ['ob-height', '178'], ['ob-weight', '64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
}
for (const sel of ['[data-testid="ob-activity-moderate"]', '[data-testid="ob-sex-male"]', '[data-testid="ob-days-4"]', '[data-testid="ob-exp-3"]']) await tap(sel, 150);
await page.evaluate(() => { const b = [...document.querySelectorAll('[role="button"]')].find((e) => (e.innerText || '').includes('يلا نبدأ')); b?.click(); });
await sleep(900);
results.push(await audit('home'));

// plan (picker first)
await page.evaluate(() => { const tab = [...document.querySelectorAll('[role="tab"]')].find((e) => (e.getAttribute('aria-label') || '').includes('الخطة')); tab?.click(); });
await sleep(800);
results.push(await audit('plan-picker'));
await page.evaluate(() => { const b = [...document.querySelectorAll('[role="button"]')].find((e) => (e.innerText || '').includes('اختار الخطة دي')); b?.click(); });
await sleep(800);
results.push(await audit('plan'));

// tracker
await page.evaluate(() => { const el = document.querySelector('[data-testid="plan-ex-0"]'); el?.click(); });
await sleep(800);
results.push(await audit('exercise-tracker'));
await page.evaluate(() => { document.querySelector('[data-testid="tracker-close"]')?.click(); });
await sleep(600);

// water
await page.evaluate(() => { const b = document.querySelector('[data-testid="back"]'); b?.click(); });
await sleep(700);
await page.evaluate(() => { const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((n) => (n.innerText || '').includes('مياه متبقية')); el?.click(); });
await sleep(800);
results.push(await audit('water'));

// steps + account + nutrition
await page.evaluate(() => { const b = document.querySelector('[data-testid="back"]'); b?.click(); });
await sleep(600);
await page.evaluate(() => { const tab = [...document.querySelectorAll('[role="tab"]')].find((e) => (e.getAttribute('aria-label') || '').includes('الخطوات')); tab?.click(); });
await sleep(800);
results.push(await audit('steps'));
await page.evaluate(() => { const tab = [...document.querySelectorAll('[role="tab"]')].find((e) => (e.getAttribute('aria-label') || '').includes('حسابي')); tab?.click(); });
await sleep(700);
results.push(await audit('account'));
await page.evaluate(() => { const b = document.querySelector('[data-testid="back"]'); b?.click(); });
await sleep(600);
await page.evaluate(() => { const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((n) => (n.innerText || '').includes('سعرات متبقية')); el?.click(); });
await sleep(800);
results.push(await audit('nutrition'));

console.log(JSON.stringify({ results, errors: errors.slice(0, 4) }, null, 1));
await browser.close();
