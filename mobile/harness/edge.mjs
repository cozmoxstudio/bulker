import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready); await sleep(400);
for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
for (const sel of ['[data-testid="ob-activity-moderate"]','[data-testid="ob-sex-male"]','[data-testid="ob-days-4"]','[data-testid="ob-exp-3"]']) { const el = await page.$(sel); if (el) await el.click(); await sleep(120); }
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); b?.click(); });
await sleep(800);
await page.evaluate(() => { const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes('الخطة')); tab?.click(); });
await sleep(700);
await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('اختار الخطة دي')); b?.click(); });
await sleep(800);
const row = await page.evaluate(() => {
  const root = document.getElementById('root');
  const all = [...root.querySelectorAll('*')];
  const hit = all.filter((el) => el.children.length === 0 && /^[\d,.\u0660-\u0669]+$/.test((el.innerText||'').trim()));
  return hit.map((el) => { const b = el.getBoundingClientRect(); return { t: el.innerText.trim(), left: Math.round(b.left), right: Math.round(b.right), vw: innerWidth }; }).slice(0, 12);
});
console.log(JSON.stringify(row, null, 1));
await browser.close();
