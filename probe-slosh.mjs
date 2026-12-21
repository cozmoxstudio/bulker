import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.goto('file:///workspace/bulker/gallery/record-app.html', { waitUntil: 'networkidle0' });
await p.evaluate(() => document.fonts.ready);
await sleep(900);
const box = await p.evaluate(() => { const e = document.querySelector('[data-testid="home-water"]'); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
await p.mouse.click(box.x + box.w * 0.25, box.y + box.h * 0.22);
await sleep(900);
const out = await p.evaluate(() => {
  const root = document.querySelector('[data-testid="screen-water"]');
  if (!root) return { error: 'no screen-water' };
  const r = root.getBoundingClientRect();
  const kids = [...root.children].map((c) => {
    const b = c.getBoundingClientRect();
    return { y: Math.round(b.y - r.y), h: Math.round(b.height), text: (c.innerText || '').split('\n')[0].slice(0, 22) };
  });
  // the week panel = the element that contains the bar labels (last 7 day names)
  const all = [...root.querySelectorAll('div')];
  const week = all.find((d) => d.innerText && d.innerText.includes('المتوسط'));
  return {
    frame: { w: Math.round(r.width), h: Math.round(r.height) },
    kids,
    scrollH: root.scrollHeight,
    weekPanel: week ? Math.round(week.getBoundingClientRect().height) : null,
  };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
