/**
 * Records the full-app walkthrough from the running web build.
 *
 * Every screen transition is a real click on the real control (tab bar item,
 * action circle, back button, calorie card, session card, change-plan row).
 * Scroll is driven by real wheel events. The page renders at 390x844 and is
 * zoomed 2x, so the capture is 780x1688.
 *
 * This box has no GPU, so the blur-heavy screens render in software at roughly
 * 6-8 captured frames a second. Each step is therefore driven SLOW times slower
 * than playback and the frames are re-timed afterwards, which samples the motion
 * densely enough to encode smooth 30fps without duplicated frames.
 */
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const SLOW = 6;
const PART_ARG = (process.argv[2] || 'a').toLowerCase();
const OUT = `/tmp/rec-app-${PART_ARG}`;
const SEL = '[data-testid="home-scroll"]';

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

const has = async (testid) => (await p.$(`[data-testid="${testid}"]`)) !== null;

/** Real click on a real element, verified by the screen that should follow. */
async function click(sel, expect) {
  const el = await p.waitForSelector(sel, { timeout: 8000 });
  const centre = await el.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const attempts = [
    ['element', async () => el.click()],
    ['centre', async () => p.mouse.click(centre.x, centre.y)],
    ['centre -2', async () => p.mouse.click(centre.x, centre.y)],
  ];
  for (const [how, run] of attempts) {
    await run();
    for (let i = 0; i < 20; i++) {
      if (await has(`screen-${expect}`)) {
        console.log(`click ${sel} -> ${expect} (${how}) at centre`, centre.x.toFixed(1), centre.y.toFixed(1));
        return;
      }
      await sleep(60);
    }
  }
  throw new Error(`click ${sel} did not reach screen-${expect}`);
}

const scrollTop = () => p.evaluate((s) => document.querySelector(s).scrollTop, SEL);
await p.mouse.move(195, 450);
const before = await scrollTop();
await p.mouse.wheel({ deltaY: 100 });
await sleep(220);
const ratio = ((await scrollTop()) - before) / 100;
await p.evaluate((s) => document.querySelector(s).scrollTo(0, 0), SEL);
await sleep(400);
const geom = await p.evaluate((s) => {
  const el = document.querySelector(s);
  return { max: el.scrollHeight - el.clientHeight };
}, SEL);
console.log('wheel ratio', ratio.toFixed(2), 'max', geom.max);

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

/** Real wheel scroll to a layout offset, taking `ms` of playback. */
async function scrollTo(target, ms) {
  const start = await scrollTop();
  const steps = Math.max(2, Math.round((ms * SLOW) / 16));
  const per = (ms * SLOW) / steps;
  const delta = (target - start) / (steps * ratio);
  const phaseStart = Date.now();
  for (let i = 0; i < steps; i++) {
    p.mouse.wheel({ deltaY: delta }).catch(() => {});
    const wait = phaseStart + (i + 1) * per - Date.now();
    if (wait > 0) await sleep(wait);
  }
  const end = await scrollTop();
  if (Math.abs(end - target) > 2) await p.evaluate((s, y) => document.querySelector(s).scrollTo(0, y), SEL, target);
}

/** Absolute layout offset of an element inside Home's scroller. */
const offsetOf = (testid) =>
  p.evaluate(
    (sel, id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      const sc = document.querySelector(sel);
      if (!el) return null;
      return el.getBoundingClientRect().top + sc.scrollTop;
    },
    SEL,
    testid,
  );

// ---- the walkthrough. Each step holds for a fixed playback time, so a slow
// capture never squeezes a screen out of the video.
const PART = PART_ARG;
const marks = [];
const hold = async (ms) => {
  marks.push([(Date.now() - t0) / SLOW, ms]);
  await sleep(ms * SLOW);
};

if (PART === 'a') {
  await hold(1200);                                 // Home, settled
  await scrollTo(geom.max, 4000);                   // down through every card
  await hold(700);
  await scrollTo(0, 2200);                          // back to the hero
  await hold(600);
  await click('[data-testid="tab-1"]', 'plan');     // الخطة
  await hold(2200);
  await click('[data-testid="tab-0"]', 'home');     // الرئيسية
  await hold(600);
  const calY = await offsetOf('home-calories');
  await scrollTo(Math.max(0, calY - 320), 1500);
  await hold(400);
  await click('[data-testid="home-calories"]', 'nutrition');
  await hold(2200);
  await click('[data-testid="back"]', 'home');
  await hold(700);
} else {
  await hold(900);
  await click('[data-testid="fab"]', 'workout');    // التمرين
  await hold(2300);
  await click('[data-testid="back"]', 'home');
  await hold(500);
  await p.keyboard.press('Space');                  // rest day, off-camera scaffolding switch
  await hold(700);
  const sesY = await offsetOf('home-session');
  await scrollTo(Math.max(0, sesY - 320), 1500);
  await hold(400);
  await click('[data-testid="home-session"]', 'stack');
  await hold(2200);
  await click('[data-testid="stack-back"]', 'home');
  await hold(500);
  await click('[data-testid="tab-3"]', 'profile');  // حسابي
  await hold(2300);
  await click('[data-testid="profile-change-plan"]', 'picker');
  await hold(2300);
  await click('[data-testid="back"]', 'profile');
  await hold(800);
}
console.log('timeline', JSON.stringify(marks.map(([t, d]) => [Number(t.toFixed(2)), d])));

await client.send('Page.stopScreencast');
await b.close();

frames.sort((a, b2) => a.t - b2.t);
const span = frames[frames.length - 1].t - frames[0].t;
console.log('part', PART, 'frames', frames.length, 'captured', span.toFixed(2), 's ->', (span / SLOW).toFixed(2), 's playback');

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
