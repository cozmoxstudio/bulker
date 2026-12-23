import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = '/downloads/fixes';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
await page.setViewport({ width: 360, height: 800 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready); await sleep(400);
for (const [id, v] of [['ob-name','Mohamed'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
  const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
}
for (const sel of ['[data-testid="ob-activity-moderate"]','[data-testid="ob-sex-male"]','[data-testid="ob-days-4"]','[data-testid="ob-exp-3"]']) {
  const el = await page.$(sel); if (el) await el.click(); await sleep(150);
}
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); b?.click(); });
await sleep(800);
// flip to English from the account tab
await page.evaluate(() => { const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes('حسابي')); tab?.click(); });
await sleep(600);
const en = await page.$('[data-testid="lang-en"]'); if (en) await en.click();
await sleep(500);
await page.screenshot({ path: `${OUT}/account-en.png` });
await page.evaluate(() => { const b=document.querySelector('[data-testid="back"]'); b?.click(); });
await sleep(600);
await page.evaluate(() => { const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes('Plan')); tab?.click(); });
await sleep(800);
await page.screenshot({ path: `${OUT}/plan-pick-en.png` });
const pick = await page.evaluate(() => (document.getElementById('root')?.innerText||'').replace(/\s+/g,' ').slice(0,220));
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('Choose this plan')); b?.click(); });
await sleep(800);
await page.screenshot({ path: `${OUT}/plan-en.png` });
// الخطوات: the gate state, in English
await page.evaluate(() => { const b=document.querySelector('[data-testid="back"]'); b?.click(); });
await sleep(600);
await page.evaluate(() => { const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes('Steps')); tab?.click(); });
await sleep(900);
await page.screenshot({ path: `${OUT}/steps-en.png` });
const steps = await page.evaluate(() => (document.getElementById('root')?.innerText||'').replace(/\s+/g,' ').slice(0,260));
const plan = await page.evaluate(() => (document.getElementById('root')?.innerText||'').replace(/\s+/g,' ').slice(0,260));
console.log(JSON.stringify({ pick, plan, steps, errors: errors.slice(0,3) }, null, 1));
await browser.close();
