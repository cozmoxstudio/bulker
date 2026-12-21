import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 430, height: 900 });
await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 500));
const out = await p.evaluate(() => {
  const read = (id) => {
    const c = document.querySelector('[data-testid="item-' + id + '"]');
    if (!c) return id + ': none';
    return Array.from(c.querySelectorAll('div'))
      .filter((d) => { const r = d.getBoundingClientRect(); return r.height < 14 && r.height > 2 && r.width > 8; })
      .map((d) => { const r = d.getBoundingClientRect(); return Math.round(r.left) + '|w' + Math.round(r.width) + '|' + getComputedStyle(d).backgroundColor; })
      .slice(0, 8);
  };
  return { prog: read('ProgressTimeline'), seg: read('SegmentedProgress') };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
