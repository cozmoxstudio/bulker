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
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
await new Promise(r => setTimeout(r, 900));
await page.evaluate(() => { const el=document.querySelector('[data-testid="home-calories"]'); if(el) el.click(); });
await new Promise(r => setTimeout(r, 900));
const before = await page.evaluate(() => (document.getElementById('root')?.innerText||'').replace(/\s+/g,' ').slice(0,160));
// add a meal
await page.evaluate(() => { const b=document.querySelector('[data-testid="meal-add"]'); if(b) b.click(); });
await new Promise(r => setTimeout(r, 700));
for (const [id,v] of [['meal-name','فطار'],['meal-kcal','520'],['meal-protein','35']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
await page.evaluate(() => { const b=document.querySelector('[data-testid="meal-save"]'); if(b) b.click(); });
await new Promise(r => setTimeout(r, 900));
const after = await page.evaluate(() => (document.getElementById('root')?.innerText||'').replace(/\s+/g,' ').slice(0,220));
await page.screenshot({ path: '/downloads/fixes/nutrition-meal.png' });
console.log(JSON.stringify({ before, after }, null, 1));
await browser.close();
