import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise(r => setTimeout(r, 1000));
for (const [id,v] of [['ob-name','محمد'],['ob-age','24'],['ob-height','192'],['ob-weight','67.0']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
const chip = await page.$('[data-testid="ob-activity-moderate"]'); if (chip) await chip.click();
await new Promise(r => setTimeout(r, 400));
const wide = await page.evaluate(() => {
  const out = [];
  const root = document.getElementById('root');
  const walk = (el) => {
    const b = el.getBoundingClientRect();
    if (b.width > 0 && (b.right > 391 || b.left < -1)) out.push({ tag: el.tagName, x: Math.round(b.x), right: Math.round(b.right), w: Math.round(b.width), text: (el.innerText||'').slice(0,24).replace(/\s+/g,' ') });
    Array.from(el.children).forEach(walk);
  };
  walk(root);
  return { viewport: window.innerWidth, docW: document.documentElement.scrollWidth, wide: out.slice(0, 12) };
});
console.log(JSON.stringify(wide, null, 1));
await browser.close();
