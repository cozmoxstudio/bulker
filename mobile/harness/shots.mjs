import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = '/downloads/clickthrough';
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 1200));
const CLIP = { x: 0, y: 0, width: 390, height: 844 };
await page.screenshot({ path: `${OUT}/390x844-onboarding.png`, clip: CLIP });
for (const [id, value] of [['ob-name', 'محمد'], ['ob-age', '23'], ['ob-height', '178'], ['ob-weight', '64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`);
  if (f) await f.type(value);
}
await new Promise((r) => setTimeout(r, 300));
await page.screenshot({ path: `${OUT}/390x844-onboarding-filled.png`, clip: CLIP });
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('[role="button"]')].find((el) => (el.innerText || '').includes('يلا نبدأ'));
  if (btn) btn.click();
});
await new Promise((r) => setTimeout(r, 800));
const opened = await page.evaluate(() => {
  const el = [...document.querySelectorAll('[role="button"], [role="tab"]')].find((n) => (n.getAttribute('aria-label') || n.innerText || '').includes('حسابي'));
  if (!el) return false;
  el.click();
  return true;
});
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: `${OUT}/390x844-profile.png`, clip: CLIP });
console.log('profile opened:', opened);
await browser.close();
