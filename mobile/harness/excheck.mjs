import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
await page.setViewport({ width: 360, height: 800 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.setItem('bulker.lang.v1', 'en'); });
await page.reload({ waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready); await sleep(400);
for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
for (const sel of ['[data-testid="ob-activity-moderate"]','[data-testid="ob-sex-male"]','[data-testid="ob-days-4"]','[data-testid="ob-exp-3"]']) { const el = await page.$(sel); if (el) await el.click(); await sleep(120); }
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes("Let's start") || (e.innerText||'').includes('يلا نبدأ')); b?.click(); });
await sleep(800);
await page.evaluate(() => { const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes('Plan')); tab?.click(); });
await sleep(700);
// pick the suggested plan
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('Choose this plan')); b?.click(); });
await sleep(700);
const tapped = await page.evaluate(() => { const el=document.querySelector('[data-testid="plan-ex-0"]'); if(!el) return false; el.click(); return true; });
await sleep(800);
await page.screenshot({ path: '/downloads/fixes/exercise-tracker-en.png' });
const text = await page.evaluate(() => (document.getElementById('root')?.innerText||'').replace(/\s+/g,' ').slice(0,300));
console.log(JSON.stringify({ tapped, text, errors: errors.slice(0,3) }, null, 1));
await browser.close();
