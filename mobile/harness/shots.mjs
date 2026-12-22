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
await page.screenshot({ path: `${OUT}/390x844-onboarding.png` });
const field = await page.$('[data-testid="ob-name"]');
if (field) await field.type('محمد');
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
await page.screenshot({ path: `${OUT}/390x844-profile.png` });
console.log('profile opened:', opened);
await browser.close();
