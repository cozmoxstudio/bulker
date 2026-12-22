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
  };

  const snapshot = () =>
    page.evaluate(() => {
      const root = document.getElementById('root');
      const text = (root?.innerText ?? '').replace(/\s+/g, ' ').trim();
      const crash = text.includes('حصل خطأ في الشاشة');
      const targets = [...document.querySelectorAll('[role="button"], [role="tab"], [role="adjustable"], [tabindex="0"]')]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => (el.getAttribute('aria-label') || el.innerText || el.getAttribute('data-testid') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40));
      return { text, len: text.length, nodes: root ? root.querySelectorAll('*').length : 0, crash, targets };
    });

  await load();
  const home = await snapshot();
  await page.screenshot({ path: `${OUT}/${size.name}-home.png` });
  report.push({ size: size.name, step: 'open', target: '-', screen: 'home', nodes: home.nodes, textLen: home.len, crash: home.crash, error: null });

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

const failures = report.filter((r) => r.blank || r.crash || (r.error && r.step !== 'open'));
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));

for (const row of report) {
  const flag = row.blank ? 'BLANK' : row.crash ? 'CRASH' : row.error ? 'ERROR' : 'ok';
  console.log(`${row.size} #${String(row.step).padStart(2)} ${flag.padEnd(5)} nodes=${String(row.nodes).padStart(4)} chars=${String(row.textLen).padStart(4)} «${row.target}» -> ${row.screenText || '(nothing)'}`);
}
console.log(`\n${report.length} presses, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
