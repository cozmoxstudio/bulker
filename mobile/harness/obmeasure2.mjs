/** Where the onboarding card actually sits, measured, before and after the fix. */
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 1200));

const probe = await page.evaluate(() => {
  const root = document.getElementById('root');
  const scroller = document.querySelector('[data-testid="onboarding"]');
  const rows = [];
  if (scroller) {
    const walk = (el, depth) => {
      if (depth > 4) return;
      const b = el.getBoundingClientRect();
      rows.push({ tag: el.tagName, depth, x: Math.round(b.x), w: Math.round(b.width), text: (el.innerText || '').slice(0, 22).replace(/\s+/g, ' ') });
      Array.from(el.children).forEach((c) => walk(c, depth + 1));
    };
    walk(scroller, 0);
  }
  return { viewport: window.innerWidth, rootW: root?.getBoundingClientRect().width, rows: rows.slice(0, 24) };
});
console.log(JSON.stringify(probe, null, 1));
await browser.close();
