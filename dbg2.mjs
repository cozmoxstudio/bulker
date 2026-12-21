import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 430, height: 900 });
await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle0' });
await new Promise(r=>setTimeout(r,600));
const out = await p.evaluate(() => {
  const card = document.querySelector('[data-testid="item-HBarChart"]');
  if (!card) return 'none';
  const divs = Array.from(card.querySelectorAll('div'));
  const info = divs.map(d => { const r = d.getBoundingClientRect(); const s = getComputedStyle(d);
    return { w: Math.round(r.width), l: Math.round(r.left), pos: s.position, right: s.right, left: s.left, dir: s.direction, bg: s.backgroundColor }; })
    .filter(x => x.bg !== 'rgba(0, 0, 0, 0)');
  return info.slice(0, 8);
});
console.log(JSON.stringify(out, null, 1));
await b.close();
