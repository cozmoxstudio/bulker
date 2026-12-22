import puppeteer from 'puppeteer-core';
const OUT = '/downloads/tabs';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const CLIP = { x: 0, y: 0, width: 390, height: 844 };

async function open() {
  await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 900));
  for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) {
    const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v);
  }
  await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('يلا نبدأ')); if(b) b.click(); });
  await new Promise((r) => setTimeout(r, 900));
}

const press = async (label) => page.evaluate((t) => {
  const el = [...document.querySelectorAll('[role="button"], [role="tab"]')]
    .find((n) => ((n.getAttribute('aria-label') || '') + ' ' + (n.innerText || '')).includes(t));
  if (!el) return false;
  el.click();
  return true;
}, label);

const cases = [
  ['01-home', null],
  ['02-water', 'مياه متبقية'],
  ['03-workout', 'ابدأ تمرين'],
  ['04-plan', 'الخطة'],
  ['05-steps', 'التقدم'],
  ['06-nutrition', 'سعرات متبقية'],
  ['07-profile', 'حسابي'],
];

const results = [];
for (const [name, label] of cases) {
  await open();
  if (label) { const ok = await press(label); await new Promise((r) => setTimeout(r, 800)); results.push([name, ok]); }
  else results.push([name, true]);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: CLIP });
  const info = await page.evaluate(() => {
    const el = document.querySelector('[data-testid$="-screen"]');
    const scroller = el || document.querySelector('[data-testid="home-scroll"]');
    if (!scroller) return null;
    return { id: scroller.getAttribute('data-testid'), scrollH: scroller.scrollHeight, clientH: scroller.clientHeight };
  });
  results[results.length - 1].push(info);
}
await browser.close();
for (const [name, ok, info] of results) console.log(`${name.padEnd(14)} open=${ok} ${info ? `${info.id} scroll=${info.scrollH}/${info.clientH}${info.scrollH > info.clientH ? ' SCROLLS' : ''}` : 'no scroller'}`);
