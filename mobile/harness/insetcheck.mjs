/**
 * The exercise tracker with the system bars actually inset.
 *
 * Renders at three phone shapes and measures, in the DOM, that the title clears the
 * status bar, the log button clears the navigation bar, and the two steppers both
 * fit inside the screen. Screenshots every case.
 */
import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CASES = [
  { name: '360x800-3button', w: 360, h: 800, top: 24, bottom: 48 },
  { name: '412x915-gesture', w: 412, h: 915, top: 28, bottom: 24 },
  { name: '360x800-gesture', w: 360, h: 800, top: 24, bottom: 24 },
];

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const out = [];
for (const lang of ['ar', 'en']) {
  for (const c of CASES) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
    await page.setViewport({ width: c.w, height: c.h });
    await page.goto(`file:///workspace/bulker/mobile/harness/index.html?safeTop=${c.top}&safeBottom=${c.bottom}`, { waitUntil: 'networkidle0' });
    await page.evaluate((l) => localStorage.setItem('bulker.lang.v1', l), lang);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready); await sleep(400);
    for (const [id, v] of [['ob-name','محمد'],['ob-age','23'],['ob-height','178'],['ob-weight','64.5']]) { const f = await page.$(`[data-testid="${id}"]`); if (f) await f.type(v); }
    for (const sel of ['[data-testid="ob-activity-moderate"]','[data-testid="ob-sex-male"]','[data-testid="ob-days-4"]','[data-testid="ob-exp-3"]']) { const el = await page.$(sel); if (el) await el.click(); await sleep(120); }
    await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes("Let's start") || (e.innerText||'').includes('يلا نبدأ')); b?.click(); });
    await sleep(800);
    await page.evaluate(() => { const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>(e.getAttribute('aria-label')||'').includes('Plan') || (e.getAttribute('aria-label')||'').includes('الخطة')); tab?.click(); });
    await sleep(700);
    await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find(e=>(e.innerText||'').includes('Choose this plan')||(e.innerText||'').includes('اختار الخطة')); b?.click(); });
    await sleep(700);
    await page.evaluate(() => document.querySelector('[data-testid="plan-ex-0"]')?.click());
    await sleep(900);

    const m = await page.evaluate(() => {
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) }; };
      const all = [...document.querySelectorAll('*')];
      const byText = (s) => all.find((e) => e.children.length === 0 && (e.textContent || '').trim() === s);
      const title = all.find((e) => (e.textContent || '').includes('ضغط صدر مائل') || (e.textContent || '').includes('Incline bench press'));
      const logBtn = [...document.querySelectorAll('[role="button"]')].find((e) => /سجّل|سجل|Log set/.test(e.innerText || ''));
      const weight = document.querySelector('[data-testid="set-weight"]');
      const reps = document.querySelector('[data-testid="set-reps"]');
      const card = weight ? weight.parentElement : null;
      const setRow = document.querySelector('[data-testid="set-1"]');
      return {
        title: box(title && title.children.length ? title : title),
        titleText: (title?.textContent || '').slice(0, 60),
        logButton: box(logBtn),
        weightStepper: box(weight), repsStepper: box(reps),
        stepperRow: box(card),
        setRow1Text: (setRow?.innerText || '').replace(/\s+/g, ' ').slice(0, 60),
        rirLabels: [...document.querySelectorAll('[role="button"]')].map((e) => (e.innerText || '').trim()).filter((t) => /^[123]$/.test(t)),
        viewport: { w: window.innerWidth, h: window.innerHeight },
      };
    });
    const file = `/downloads/fixes/tracker-${lang}-${c.name}.png`;
    await page.screenshot({ path: file });
    // log a set and capture the running countdown
    await page.evaluate(() => { const b=[...document.querySelectorAll('[role="button"]')].find((e)=>/(سجّل|سجل) المجموعة|Log set/.test(e.innerText||'')); b?.click(); });
    await sleep(2200);
    const timer = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="rest-countdown"]');
      if (!el) return null; const r = el.getBoundingClientRect();
      return { text: (el.innerText||'').replace(/\s+/g,' '), y: Math.round(r.y), bottom: Math.round(r.bottom) };
    });
    const file2 = `/downloads/fixes/tracker-${lang}-${c.name}-resting.png`;
    await page.screenshot({ path: file2 });
    m.timer = timer; m.file2 = file2;
    out.push({ lang, case: c.name, insets: { top: c.top, bottom: c.bottom }, file, ...m, errors: errors.slice(0, 2) });
    await page.close();
  }
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
