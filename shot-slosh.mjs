import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
const logs = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
p.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.goto('file:///workspace/bulker/gallery/record-app.html', { waitUntil: 'networkidle0' });
await p.evaluate(() => document.fonts.ready);
await sleep(900);

const box = await p.evaluate(() => { const e = document.querySelector('[data-testid="home-water"]'); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
await p.mouse.click(box.x + box.w * 0.25, box.y + box.h * 0.22);
await sleep(900);

const geom = await p.evaluate(() => {
  const g = document.querySelector('[data-testid="water-slosh"]');
  const r = g.getBoundingClientRect();
  const canvas = g.querySelector('canvas');
  const screen = document.querySelector('[data-testid="screen-water"]');
  const inner = screen.firstElementChild.firstElementChild;
  return {
    gauge: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    canvas: canvas ? { w: canvas.width, h: canvas.height, cw: canvas.clientWidth, ch: canvas.clientHeight } : null,
    screenH: Math.round(screen.getBoundingClientRect().height),
  };
});
console.log('geom', JSON.stringify(geom));

const shot = async (name) => {
  await p.screenshot({ path: '/downloads/' + name });
  console.log('shot', name);
};

await shot('r2-water-low.png');

// three glasses: 750 ml of 2.4 L
const cup = await p.evaluate(() => {
  const els = [...document.querySelectorAll('[data-testid="screen-water"] *')].filter((d) => d.innerText && d.innerText.trim().startsWith('كوب'));
  const e = els[els.length - 1];
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
for (let i = 0; i < 3; i += 1) { await p.mouse.click(cup.x, cup.y); await sleep(320); }
await sleep(1400);
await shot('r2-water-mid.png');

// drag: press high on the glass, pull down to about two thirds
const g = geom.gauge;
await p.mouse.move(g.x + g.w * 0.22, g.y + g.h * 0.12);
await p.mouse.down();
await sleep(60);
for (let i = 1; i <= 8; i += 1) {
  await p.mouse.move(g.x + g.w * 0.22, g.y + g.h * (0.12 + (0.30 * i) / 8));
  await sleep(35);
}
await p.mouse.up();
await sleep(140);
await shot('r2-water-drag.png');

const after = await p.evaluate(() => (document.querySelector('[data-testid="screen-water"]').innerText || '').split('\n').filter((l) => l.includes('لتر') || l.includes('تسجيلات')).slice(0, 4));
console.log('after drag text:', JSON.stringify(after));
console.log('logs:', JSON.stringify(logs.slice(0, 12)));
await b.close();
