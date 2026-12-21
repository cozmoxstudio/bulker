/**
 * Records the engine proof: change the profile on حسابي, then show the home
 * ring and the nutrition targets carrying the new numbers.
 * Every step is a real click; frames are captured at 2x (780x1688) and re-timed.
 */
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const SLOW = 5;
const OUT = '/tmp/rec-engine';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--force-color-profile=srgb', '--hide-scrollbars', '--window-size=780,1688'],
});
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await p.goto('file:///workspace/bulker/gallery/record-app.html', { waitUntil: 'networkidle0', timeout: 60000 });
await p.evaluate(() => document.fonts.ready);
await sleep(1200);

const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));

const has = async (id) => (await p.$(`[data-testid="${id}"]`)) !== null;
async function waitFor(id, ms) {
  const until = Date.now() + ms;
  while (Date.now() < until) { if (await has(id)) return true; await sleep(80); }
  return false;
}
async function clickSel(sel, expect) {
  const el = await p.waitForSelector(sel, { timeout: 8000 });
  const c = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  for (let i = 1; i <= 5; i++) {
    if (i % 2) await el.click().catch(() => {}); else await p.mouse.click(c.x, c.y).catch(() => {});
    if (expect ? await waitFor(expect, 2500) : (await sleep(120), true)) return true;
  }
  throw new Error(`click ${sel} did not reach ${expect}`);
}
/** Click by exact Arabic text inside a screen (chips have no testID). */
async function clickText(scope, text) {
  const h = await p.evaluateHandle((s, t) => {
    const root = document.querySelector(s);
    if (!root) return null;
    const all = Array.from(root.querySelectorAll('div'));
    return all.find((d) => d.innerText && d.innerText.trim() === t) || null;
  }, scope, text);
  const el = h.asElement();
  if (!el) throw new Error(`no element with text ${text} in ${scope}`);
  const c = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.click(c.x, c.y);
  await sleep(160);
}

const frames = [];
let stop = false;
const shoot = (async () => {
  while (!stop) {
    const t = Date.now();
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    frames.push({ t, data: buf.toString('base64') });
    await sleep(90);
  }
})();

// Every hold is a fixed playback time, so a slow capture never squeezes a step out.
const hold = async (ms) => { await sleep(ms * SLOW); };

// 1. the app opens on Home with the demo profile
await hold(1400);
// 2. حسابي
await clickSel('[data-testid="tab-3"]', 'screen-profile');
await hold(1800);
// 3. weight up six half-kilos, one real tap each
for (let i = 0; i < 6; i++) {
  const inc = await p.$('[data-testid="screen-profile"] [data-testid="field-weight"] [aria-label="زيادة"]');
  const c = await inc.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.click(c.x, c.y);
  await sleep(240);
}
await hold(1800);
// 4. activity متوسط -> عالي
await clickText('[data-testid="screen-profile"]', 'عالي');
await hold(1600);
// 5. back to Home: the ring and the rails carry the new numbers
await clickSel('[data-testid="tab-0"]', 'screen-home');
await hold(2400);
// 6. التغذية: the computed targets
await clickSel('[data-testid="home-calories"]', 'screen-nutrition');
await hold(2600);

console.log('pageerrors:', errs.length ? errs : 'none');
stop = true;
await shoot;
await b.close();

frames.sort((a, b2) => a.t - b2.t);
const span = (frames[frames.length - 1].t - frames[0].t) / 1000;
console.log('frames', frames.length, 'captured', span.toFixed(2), 's ->', (span / SLOW).toFixed(2), 's playback');

let prev = null;
const lines = [];
frames.forEach((f, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`;
  fs.writeFileSync(`${OUT}/${name}`, Buffer.from(f.data, 'base64'));
  if (prev !== null) lines.push(`file '${name}'`, `duration ${Math.max(0.001, (f.t - prev) / 1000 / SLOW).toFixed(4)}`);
  prev = f.t;
});
lines.push(`file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'`, 'duration 0.5');
fs.writeFileSync(`${OUT}/list.txt`, lines.join('\n') + '\n');
console.log('wrote frames to', OUT);
