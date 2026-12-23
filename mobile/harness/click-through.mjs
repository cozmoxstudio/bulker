/**
 * Press every button in the real app, in a browser, and say what happened.
 *
 * The build that went to the phone blanked on a tap: Home navigated to a screen the
 * app did not render, React unmounted the tree, and a release build showed nothing.
 * Nothing in the build caught it because nothing had ever pressed the buttons.
 *
 * This drives mobile/App.tsx (via harness/entry.tsx) at two sizes, reloads for each
 * target so every press starts from a clean Home, and fails if any press leaves the
 * screen empty or throws.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = '/downloads/clickthrough';
mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});

const report = [];

for (const size of SIZES) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.split('\n')[0]));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // the svg preview shim spells stopColor as stop-color; React warns, the app is fine
    if (/Invalid DOM property|stop-color|stopColor/.test(text)) return;
    errors.push('console: ' + text.slice(0, 200));
  });
  await page.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 1 });

  const load = async () => {
    await page.goto('file:///workspace/bulker/mobile/harness/index.html', { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await sleep(500);
    // first run asks for the four numbers before Home; a returning user has them stored
    const onFirstRun = await page.$('[data-testid="onboarding"]');
    if (onFirstRun) {
      for (const [id, value] of [['ob-name', 'محمد'], ['ob-age', '23'], ['ob-height', '178'], ['ob-weight', '64.5']]) {
        const field = await page.$(`[data-testid="${id}"]`);
        if (!field) throw new Error(`onboarding: ${id} not found`);
        await field.type(value);
      }
      // the activity level is a required answer now: without it the start button is disabled
      const chip = await page.$('[data-testid="ob-activity-moderate"]');
      if (chip) await chip.click();
      await sleep(250);
      const started = await page.evaluate(() => {
        const btn = [...document.querySelectorAll('[role="button"]')].find((el) => (el.innerText || '').includes('يلا نبدأ'));
        if (!btn) return false;
        btn.click();
        return true;
      });
      if (!started) throw new Error('onboarding: start button not found');
      await sleep(500);
    }
  };

  const snapshot = () =>
    page.evaluate(() => {
      const root = document.getElementById('root');
      const text = (root?.innerText ?? '').replace(/\s+/g, ' ').trim();
      const crash = text.includes('حصل خطأ في الشاشة');
      const targets = [...document.querySelectorAll('[role="button"], [role="tab"], [role="adjustable"], [tabindex="0"]')]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => (el.getAttribute('aria-label') || el.innerText || el.getAttribute('data-testid') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40));
      // A tree that exists is not a screen that works: the tab bar was in the DOM the
      // whole time, pressable, while it painted 700px below the fold. Every screen now
      // has to show the parts it is made of, not just have nodes.
      const visible = (el) => {
        if (!el) return 'missing';
        const b = el.getBoundingClientRect();
        if (b.width < 8 || b.height < 8) return `collapsed ${Math.round(b.width)}x${Math.round(b.height)}`;
        if (b.bottom <= 0 || b.top >= innerHeight) return `off-screen top=${Math.round(b.top)}`;
        return null;
      };
      const isHome = !!root?.querySelector('[data-testid="home-calories"]');
      const missing = [];
      if (isHome) {
        const tabbar = visible(root.querySelector('[data-testid="tabbar-wrap"]'));
        if (tabbar) missing.push('tabbar:' + tabbar);
        else {
          const b = root.querySelector('[data-testid="tabbar-wrap"]').getBoundingClientRect();
          if (b.bottom > innerHeight + 1) missing.push(`tabbar:below viewport (bottom=${Math.round(b.bottom)} of ${innerHeight})`);
          if (b.height < 40) missing.push('tabbar:too short ' + Math.round(b.height));
        }
        // cards below the fold are legitimate; they only have to exist at full size
        for (const id of ['home-steps', 'home-session', 'home-week']) {
          const el = root.querySelector(`[data-testid="${id}"]`);
          if (!el) { missing.push(`${id}:missing`); continue; }
          const b = el.getBoundingClientRect();
          if (b.height < 40) missing.push(`${id}:collapsed ${Math.round(b.height)}`);
        }
        if (!/صباح الخير|يوم راحة/.test(text)) missing.push('greeting:text');
        // the bar is icon-only by design, so count its tabs instead of reading labels
        const tabs = [...root.querySelectorAll('[role="tab"]')].filter((el) => el.getBoundingClientRect().height > 20);
        if (tabs.length < 4) missing.push(`tabs:${tabs.length}/4`);
        // 300, not 350: the sample step chart and the made-up session rows are gone,
        // and with no Health Connect the steps card is an empty state, so the honest
        // Home is a little smaller than the one that carried demo data.
        if (root.querySelectorAll('*').length < 300) missing.push('nodes:<300');
      } else if (!crash && root) {
        // every other screen still has to draw something substantial
        if (root.querySelectorAll('*').length < 40) missing.push('nodes:<40');
        if (text.length < 80) missing.push('text:<80');
      }
      return { text, len: text.length, nodes: root ? root.querySelectorAll('*').length : 0, crash, targets, isHome, missing };
    });

  await load();
  const home = await snapshot();
  await page.screenshot({ path: `${OUT}/${size.name}-home.png` });
  report.push({ size: size.name, step: 'open', target: '-', screen: 'home', nodes: home.nodes, textLen: home.len, crash: home.crash, missing: home.missing, error: null });

  const seen = new Set();
  for (let i = 0; i < home.targets.length; i += 1) {
    const label = home.targets[i];
    errors.length = 0;
    await load();
    const before = await snapshot();
    if (i >= before.targets.length) continue;
    const clicked = await page.evaluate((index) => {
      const els = [...document.querySelectorAll('[role="button"], [role="tab"], [role="adjustable"], [tabindex="0"]')]
        .filter((el) => el.getBoundingClientRect().width > 0);
      const el = els[index];
      if (!el) return false;
      el.click();
      return true;
    }, i);
    await sleep(600);
    const after = await snapshot();
    const blank = after.len < 3 || after.nodes < 25;
    const entry = {
      size: size.name,
      step: i + 1,
      target: label,
      clicked,
      screenText: after.text.slice(0, 60),
      nodes: after.nodes,
      textLen: after.len,
      blank,
      crash: after.crash,
      missing: after.missing,
      error: errors.slice(0, 2).join(' | ') || null,
    };
    report.push(entry);
    const key = size.name + ':' + after.text.slice(0, 24);
    if (!seen.has(key) && !blank) {
      seen.add(key);
      await page.screenshot({ path: `${OUT}/${size.name}-after-${i + 1}.png` });
    }
  }
  await page.close();
}

await browser.close();

const failures = report.filter((r) => r.blank || r.crash || (r.missing && r.missing.length) || (r.error && r.step !== 'open'));
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));

for (const row of report) {
  const flag = row.blank ? 'BLANK' : row.crash ? 'CRASH' : row.missing && row.missing.length ? 'MISSING' : row.error ? 'ERROR' : 'ok';
  const miss = row.missing && row.missing.length ? `  !! ${row.missing.join(', ')}` : '';
  console.log(`${row.size} #${String(row.step).padStart(2)} ${flag.padEnd(7)} nodes=${String(row.nodes).padStart(4)} chars=${String(row.textLen).padStart(4)} «${row.target}» -> ${row.screenText || '(nothing)'}${miss}`);
}
console.log(`\n${report.length} presses, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
