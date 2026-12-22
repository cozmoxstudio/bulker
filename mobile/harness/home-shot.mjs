import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await new Promise((r) => setTimeout(r, 1200));
for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
}
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
await new Promise((r) => setTimeout(r, 900));
await page.screenshot({ path: '/downloads/clickthrough/390x844-home-hero420.png', clip: { x: 0, y: 0, width: 390, height: 844 } });
await browser.close();
console.log('home shot done');
