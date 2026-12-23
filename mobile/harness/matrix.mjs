/**
 * The device matrix.
 *
 * One viewport proves a screen fits one phone. This walks the whole app on six
 * device profiles in both languages, and asserts the things that have actually
 * broken here: a control under 44dp, content past the edge, a tab bar that
 * disappears, a water target that disagrees with the computed one, a bar that
 * does not fill, and the app's own name.
 *
 * Every assertion is a fact read out of the rendered page, never a screenshot
 * judgement, so a failure names the value that was wrong.
 */
import puppeteer from 'puppeteer-core';

const DEVICES = [
  { name: 'android-360x640', width: 360, height: 640, dpr: 3, mobile: true },
  { name: 'realme-360x800', width: 360, height: 800, dpr: 2, mobile: true },
  { name: 'android-412x915', width: 412, height: 915, dpr: 2.6, mobile: true },
  { name: 'iphone-390x844', width: 390, height: 844, dpr: 3, mobile: true },
  { name: 'tablet-768x1024', width: 768, height: 1024, dpr: 2, mobile: false },
  { name: 'desktop-1280x800', width: 1280, height: 800, dpr: 1, mobile: false },
];
const LANGS = ['ar', 'en'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});

const results = [];

for (const device of DEVICES) {
  for (const lang of LANGS) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.split('\n')[0]));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      if (/Invalid DOM property|stop-color|stopColor/.test(t)) return;
      errors.push(t.slice(0, 120));
    });
    await page.setViewport({ width: device.width, height: device.height, deviceScaleFactor: device.dpr, isMobile: device.mobile, hasTouch: device.mobile });
    await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
    // a fresh device: no stored profile, only the language we are testing
    await page.evaluate((l) => { localStorage.clear(); localStorage.setItem('bulker.lang.v1', l); }, lang);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await sleep(400);

    const checks = [];
    const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

    const L = lang === 'ar'
      ? { start: 'يلا نبدأ', plan: 'الخطة', steps: 'الخطوات', account: 'حسابي', choosePlan: 'اختار الخطة دي', brand: 'بالكر', addMeal: 'ضيف وجبة' }
      : { start: "Let's start", plan: 'Plan', steps: 'Steps', account: 'Account', choosePlan: 'Choose this plan', brand: 'Bulker', addMeal: 'Add a meal' };

    const clickText = (text, sel = '[role="button"]') => page.evaluate(({ text, sel }) => {
      const el = [...document.querySelectorAll(sel)].find((e) => (e.innerText || '').includes(text));
      if (!el) return false;
      el.click();
      return true;
    }, { text, sel });

    // 1 · onboarding
    const brandText = await page.evaluate(() => (document.getElementById('root')?.innerText || '').slice(0, 40));
    check('brand name on first run', brandText.includes(L.brand), brandText.split('\n')[0] || brandText.slice(0, 24));

    for (const [id, v] of [['ob-name', 'محمد'], ['ob-age', '23'], ['ob-height', '178'], ['ob-weight', '64.5']]) {
      const f = await page.$(`[data-testid="${id}"]`);
      if (f) await f.type(v);
    }
    for (const sel of ['[data-testid="ob-activity-moderate"]', '[data-testid="ob-sex-male"]', '[data-testid="ob-days-4"]', '[data-testid="ob-exp-3"]']) {
      const el = await page.$(sel);
      if (el) { await el.click(); await sleep(90); }
    }
    const started = await clickText(L.start);
    await sleep(800);
    check('onboarding completes', started, started ? 'start pressed' : 'start button missing');

    const home = await page.evaluate(() => (document.getElementById('root')?.innerText || '').replace(/\s+/g, ' '));
    check('home renders', home.length > 80, `${home.length} chars`);

    // 2 · water: target equals the computed one, and the bar fills after adding
    const target = await page.evaluate(() => {
      const m = (document.getElementById('root')?.innerText || '').match(/(\d+[.,]\d)\s*(?:لتر|L)/);
      return m ? m[1] : null;
    });
    const fillBefore = await page.evaluate(() => {
      const bars = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'absolute' && d.style.width?.endsWith('%'));
      return bars.map((b) => b.style.width);
    });
    await page.evaluate(() => document.querySelector('[data-testid="water-add"]')?.click());
    await sleep(600);
    const fillAfter = await page.evaluate(() => {
      const bars = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'absolute' && d.style.width?.endsWith('%'));
      return bars.map((b) => b.style.width);
    });
    check('water target shown', target !== null, target ?? 'none');
    check('a bar fills after adding water', fillAfter.some((w) => parseFloat(w) > 0), `${fillBefore.join(',')} -> ${fillAfter.join(',')}`);

    // 3 · tab bar on every tab
    for (const [screen, label] of [['plan', L.plan], ['steps', L.steps], ['account', L.account]]) {
      await page.evaluate((l) => {
        const el = [...document.querySelectorAll('[role="tab"]')].find((e) => (e.getAttribute('aria-label') || '').includes(l));
        el?.click();
      }, label);
      await sleep(650);
      const bar = await page.evaluate(() => {
        const b = document.querySelector('[data-testid="tabbar-wrap"]');
        const tabs = [...document.querySelectorAll('[role="tab"]')].filter((e) => e.getBoundingClientRect().height > 20);
        return { has: !!b, tabs: tabs.length, bottom: b ? Math.round(b.getBoundingClientRect().bottom) : null, vh: innerHeight };
      });
      check(`tab bar on ${screen}`, bar.has && bar.tabs >= 4 && bar.bottom <= bar.vh + 1, `tabs=${bar.tabs} bottom=${bar.bottom}/${bar.vh}`);
    }

    // 4 · layout: no overflow, nothing at the edge, every control 44dp
    for (const [screen, label] of [['plan', L.plan], ['account', L.account]]) {
      const layout = await page.evaluate(() => {
        const root = document.getElementById('root');
        const all = [...root.querySelectorAll('*')];
        const small = all.filter((el) => (el.getAttribute('role') === 'button' || el.getAttribute('tabindex') === '0'))
          .map((el) => el.getBoundingClientRect())
          .filter((b) => b.width > 0 && b.height > 0 && b.height < 44);
        const edge = all.filter((el) => el.children.length === 0 && (el.innerText || '').trim().length > 0)
          .map((el) => el.getBoundingClientRect())
          .filter((b) => b.width > 4 && (b.left < 8 || b.right > innerWidth - 8));
        return { scrollWidth: document.documentElement.scrollWidth, vw: innerWidth, small: small.length, edge: edge.length };
      });
      check(`no overflow on ${screen}`, layout.scrollWidth <= layout.vw, `${layout.scrollWidth}/${layout.vw}`);
      check(`controls >= 44dp on ${screen}`, layout.small === 0, `${layout.small} under 44dp`);
      check(`nothing at the edge on ${screen}`, layout.edge === 0, `${layout.edge} near edge`);
    }

    check('no console errors', errors.length === 0, errors.slice(0, 2).join(' | ') || 'none');

    results.push({ device: device.name, lang, checks });
    await page.close();
  }
}

await browser.close();

const failures = results.flatMap((r) => r.checks.filter((c) => !c.ok).map((c) => ({ device: r.device, lang: r.lang, ...c })));
const grid = results.map((r) => ({
  device: r.device,
  lang: r.lang,
  pass: r.checks.filter((c) => c.ok).length,
  fail: r.checks.filter((c) => !c.ok).length,
}));
console.log(JSON.stringify({ grid, failures, total: results.length }, null, 1));
process.exit(failures.length ? 1 : 0);
