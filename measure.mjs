import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 2 });
await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle0' });
await p.evaluate(() => document.fonts.ready);
await new Promise(r=>setTimeout(r,500));
const out = await p.evaluate(() => {
  const card = document.querySelector('[data-testid="item-LinkButton"]');
  if (!card) return 'no card';
  const t = card.querySelector('[role="link"]') || card;
  const spans = Array.from(card.querySelectorAll('div,span')).map(e => ({
    txt: (e.textContent||'').slice(0,40), cw: e.clientWidth, sw: e.scrollWidth, ow: e.offsetWidth,
    font: getComputedStyle(e).fontFamily, ov: getComputedStyle(e).overflow,
  })).filter(x => x.txt.includes('نسيت'));
  return { spans, cardW: card.clientWidth, cardSW: card.scrollWidth };
});
console.log(JSON.stringify(out, null, 1).slice(0,1500));
await b.close();
