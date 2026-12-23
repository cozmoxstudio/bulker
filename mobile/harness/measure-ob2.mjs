import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise(r => setTimeout(r, 900));
for (const [id,v] of [['ob-name','محمد'],['ob-age','24'],['ob-height','192'],['ob-weight','67.0']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
const chip = await page.$('[data-testid="ob-activity-moderate"]'); if (chip) await chip.click();
await new Promise(r => setTimeout(r, 900));
const out = await page.evaluate(() => {
  const sc = document.querySelector('[data-testid="onboarding"]');
  const content = sc?.firstElementChild;
  const panel = content?.children?.[1];
  const chips = document.querySelector('[data-testid="ob-activity-moderate"]')?.parentElement;
  const rect = (el) => el ? { x: Math.round(el.getBoundingClientRect().x), w: Math.round(el.getBoundingClientRect().width), right: Math.round(el.getBoundingClientRect().right) } : null;
  return { scroller: rect(sc), content: rect(content), panel: rect(panel), chips: rect(chips), innerWidth: window.innerWidth, scrollW: document.documentElement.scrollWidth };
});
await page.screenshot({ path: '/tmp/ob2.png' });
console.log(JSON.stringify(out, null, 1));
await browser.close();
