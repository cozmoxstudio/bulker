import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 900));
for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
}
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
await new Promise((r) => setTimeout(r, 800));
await page.evaluate(() => document.querySelector('[data-testid="fab"]')?.click());
await new Promise((r) => setTimeout(r, 800));
const tapped = await page.evaluate(() => {
  const sets = [...document.querySelectorAll('[data-testid^="set-"]')].slice(0, 4);
  sets.forEach((el) => el.click());
  return sets.map((el) => el.getAttribute('data-testid'));
});
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: '/downloads/tabs/03b-workout-sets.png', clip: { x: 0, y: 0, width: 390, height: 844 } });
console.log('tapped:', tapped.join(', '));
await browser.close();
