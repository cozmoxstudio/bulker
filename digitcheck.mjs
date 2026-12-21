import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 2 });
await p.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle0' });
await p.evaluate(() => document.fonts.ready);
await new Promise(r => setTimeout(r, 500));
const out = await p.evaluate(() => {
  const ids = ['Pagination', 'FilterChipRow', 'FilterBar', 'TablePagination'];
  const res = {};
  for (const id of ids) {
    const c = document.querySelector('[data-testid="item-' + id + '"]');
    if (!c) { res[id] = 'none'; continue; }
    res[id] = Array.from(c.querySelectorAll('div,span'))
      .map((e) => e.textContent || '')
      .filter((t) => /[0-9]/.test(t) && t.length < 24)
      .slice(0, 6)
      .map((t) => t + ' :: ' + Array.from(t).map((ch) => ch.codePointAt(0).toString(16)).join(','));
  }
  return res;
});
console.log(JSON.stringify(out, null, 1).slice(0, 2200));
await b.close();
