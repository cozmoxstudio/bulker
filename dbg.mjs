import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 430, height: 900 });
await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle0' });
await new Promise(r=>setTimeout(r,600));
const out = await p.evaluate(() => {
  const el = document.querySelector('[data-testid="item-NumberField"]');
  return { html: el ? el.outerHTML.slice(0, 800) : 'none', dir: getComputedStyle(document.body).direction };
});
console.log(JSON.stringify(out, null, 1).slice(0, 2200));
await b.close();
