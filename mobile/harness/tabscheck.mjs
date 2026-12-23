import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
const errors = []; page.on('pageerror', e => errors.push(e.message.split('\n')[0]));
await page.setViewport({ width: 360, height: 800 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready); await sleep(400);
for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
for (const sel of ['[data-testid="ob-activity-moderate"]','[data-testid="ob-sex-male"]','[data-testid="ob-days-4"]','[data-testid="ob-exp-3"]']) { const el = await page.$(sel); if (el) await el.click(); await sleep(120); }
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); b?.click(); });
await sleep(900);
const out = {};
for (const [tab, label] of [['plan','الخطة'],['steps','الخطوات'],['profile','حسابي']]) {
  await page.evaluate((l) => { const el=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes(l)); el?.click(); }, label);
  await sleep(700);
  out[tab] = await page.evaluate(() => {
    const bar = document.querySelector('[data-testid="tabbar-wrap"]');
    const tabs = [...document.querySelectorAll('[role="tab"]')].filter(e => e.getBoundingClientRect().height > 20);
    const b = bar?.getBoundingClientRect();
    return { hasBar: !!bar, tabs: tabs.length, bottom: b ? Math.round(b.bottom) : null, vh: innerHeight };
  });
}
console.log(JSON.stringify({ out, errors }, null, 1));
await browser.close();
