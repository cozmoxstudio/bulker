/**
 * Records Home from the running web build as a real, scrollable interaction.
 *
 *   node record-home.mjs a   # training take
 *   node record-home.mjs b   # rest-day take
 *
 * The page is rendered at 390x844 and zoomed 2x, so the capture is 780x1688 and
 * stays sharp on a phone. Scroll is driven by real wheel events on the page's
 * scroll container; the rest-day switch in take b is a real key press on gallery
 * scaffolding that sits off camera.
 *
 * This box renders the page in software at roughly 6-8 captured frames a second
 * (the glass blur is expensive without a GPU), so each take is driven SLOW times
 * slower than playback and re-timed afterwards: the capture then samples the
 * motion densely enough to encode smooth 30fps without duplicated frames.
 */
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const take = (process.argv[2] || 'a').toLowerCase();
const SLOW = 6;
const OUT = `/tmp/rec-${take}`;
const SEL = '[data-testid="home-scroll"]';

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--font-render-hinting=none',
    '--force-color-profile=srgb',
    '--hide-scrollbars',
    '--window-size=780,1688',
  ],
});
const p = await b.newPage();
await p.setViewport({ width: 780, height: 1688, deviceScaleFactor: 1 });
await p.goto('http://127.0.0.1:8765/record.html', { waitUntil: 'networkidle0', timeout: 60000 });
await p.evaluate(() => document.fonts.ready);
await p.addStyleTag({ content: 'html{zoom:2}' });
await sleep(900);

const scrollTop = () => p.evaluate((s) => document.querySelector(s).scrollTop, SEL);
const geom = await p.evaluate((s) => {
  const el = document.querySelector(s);
  return { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, max: el.scrollHeight - el.clientHeight };
}, SEL);
console.log('scroller', JSON.stringify(geom));

// calibrate: how many layout px does one wheel unit move?
await p.mouse.move(390, 800);
const before = await scrollTop();
await p.mouse.wheel({ deltaY: 100 });
await sleep(200);
const ratio = ((await scrollTop()) - before) / 100;
await p.evaluate((s) => document.querySelector(s).scrollTo(0, 0), SEL);
await sleep(400);
console.log('wheel ratio', ratio.toFixed(2), 'layout px per wheel unit');

const client = await p.createCDPSession();
const frames = [];
client.on('Page.screencastFrame', async (ev) => {
  frames.push({ t: ev.metadata.timestamp, data: ev.data });
  try {
    await client.send('Page.screencastFrameAck', { sessionId: ev.sessionId });
  } catch {}
});
await client.send('Page.enable');
await client.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });

const t0 = Date.now();
const at = async (ms) => {
  const wait = ms * SLOW - (Date.now() - t0);
  if (wait > 0) await sleep(wait);
};

/** Real wheel scrolling from the current position to `target`, `ms` of playback. */
async function scrollTo(target, ms) {
  const start = await scrollTop();
  const steps = Math.max(2, Math.round((ms * SLOW) / 16));
  const per = (ms * SLOW) / steps;
  const delta = (target - start) / (steps * ratio);
  const phaseStart = Date.now();
  for (let i = 0; i < steps; i++) {
    // fire and forget: awaiting each wheel event adds a round trip and drops the
    // capture rate; the events still arrive in order and scroll natively
    p.mouse.wheel({ deltaY: delta }).catch(() => {});
    const wait = phaseStart + (i + 1) * per - Date.now();
    if (wait > 0) await sleep(wait);
  }
  const end = await scrollTop();
  if (Math.abs(end - target) > 1) await p.evaluate((s, y) => document.querySelector(s).scrollTo(0, y), SEL, target);
}

const max = geom.max;

if (take === 'a') {
  // training day: hero -> coach card -> hero
  await at(1700);
  await scrollTo(max, 4800);
  await at(8700);
  await scrollTo(0, 2900);
  await at(12700);
} else {
  // rest day: the same screen in its rest state
  await p.keyboard.press('Space');
  await at(500);
  await at(2200);
  await scrollTo(max, 3600);
  await at(7800);
  await scrollTo(0, 2100);
  await at(9900);
}

await client.send('Page.stopScreencast');
await b.close();

frames.sort((a, b2) => a.t - b2.t);
const span = frames[frames.length - 1].t - frames[0].t;
console.log('take', take, 'frames', frames.length, 'captured', span.toFixed(2), 's ->', (span / SLOW).toFixed(2), 's playback');

let prev = null;
const lines = [];
frames.forEach((f, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`;
  fs.writeFileSync(`${OUT}/${name}`, Buffer.from(f.data, 'base64'));
  if (prev !== null) lines.push(`file '${name}'`, `duration ${Math.max(0.001, (f.t - prev) / SLOW).toFixed(4)}`);
  prev = f.t;
});
lines.push(`file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'`, 'duration 0.4');
fs.writeFileSync(`${OUT}/list.txt`, lines.join('\n') + '\n');
console.log('wrote', frames.length, 'frames to', OUT);
