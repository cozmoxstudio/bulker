import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise(r => setTimeout(r, 900));
for (const [id,v] of [['ob-name','محمد'],['ob-age','24'],['ob-height','192'],['ob-weight','67.0']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
await new Promise(r => setTimeout(r, 600));
const info = await page.evaluate(() => {
  const panel = document.querySelector('[data-testid="onboarding"]').firstElementChild.children[1];
  const r = panel.getBoundingClientRect();
  return { panel: [Math.round(r.x), Math.round(r.width), Math.round(r.right)], scrollX: window.scrollX, scrollY: window.scrollY, dpr: window.devicePixelRatio };
});
await page.screenshot({ path: '/downloads/fixes/ob-dsf1.png' });
console.log(JSON.stringify(info));
await browser.close();
