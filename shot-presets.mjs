import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
const logs = [];
p.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
p.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.goto('file:///workspace/bulker/gallery/record-app.html', { waitUntil: 'networkidle0' });
await p.evaluate(() => document.fonts.ready);
await sleep(900);

const home = await p.evaluate(() => {
  const r = document.querySelector('[data-testid="home-water"]').getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
});
await p.mouse.click(home.x + home.w * 0.25, home.y + home.h * 0.22);
await sleep(900);

const texts = () => p.evaluate(() =>
  [...document.querySelectorAll('[data-testid="screen-water"] *')]
    .filter((d) => d.children.length === 0 && d.innerText && /مل|تسجيلات/.test(d.innerText))
    .map((d) => d.innerText.trim())
    .slice(0, 8));

await p.screenshot({ path: '/downloads/r3-water-presets.png' });
console.log('default:', JSON.stringify(await texts()));

const clicked = await p.evaluate(() => {
  const node = document.querySelector('[data-testid="water-presets-edit"]');
  if (node) { node.click(); return 'testid'; }
  return 'missing';
});
console.log('pencil:', clicked);
await sleep(600);
await p.screenshot({ path: '/downloads/r3-water-sheet.png' });

const plus = await p.evaluate(() => [...document.querySelectorAll('[aria-label="زائد"]')].map((e) => {
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}));
console.log('plus buttons:', plus.length);
for (let i = 0; i < 3; i += 1) { await p.mouse.click(plus[0].x, plus[0].y); await sleep(140); }
await sleep(400);
await p.screenshot({ path: '/downloads/r3-water-sheet-330.png' });
console.log('sheet texts:', JSON.stringify(await texts()));

// close on the scrim
await p.mouse.click(195, 100);
await sleep(500);
const cup = await p.evaluate(() => {
  const els = [...document.querySelectorAll('[data-testid="screen-water"] *')].filter((d) => d.children.length === 0 && d.innerText && d.innerText.trim().startsWith('كوب'));
  const e = els[els.length - 1];
  const r = e.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, label: e.innerText.trim() };
});
console.log('cup button now:', cup.label);
await p.mouse.click(cup.x, cup.y);
await sleep(1300);
await p.screenshot({ path: '/downloads/r3-water-custom.png' });
console.log('after:', JSON.stringify(await texts()));
console.log('logs:', JSON.stringify(logs.slice(0, 5)));
await b.close();
