import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await new Promise((r) => setTimeout(r, 1200));
const out = await page.evaluate(() => {
  const root = document.querySelector('[data-testid="onboarding"]');
  if (!root) return 'no onboarding';
  const scroller = root;
  const rows = [];
  const walk = (el, depth) => {
    if (depth > 4) return;
    const b = el.getBoundingClientRect();
    if (b.width > 360 || b.right > 391 || b.left < -1) {
      rows.push({ tag: el.tagName, testid: el.getAttribute('data-testid') || '', left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width), depth });
    }
    for (const c of el.children) walk(c, depth + 1);
  };
  walk(scroller, 0);
  const panels = [...root.querySelectorAll('div')].filter((d) => d.className.includes('css-view') && d.getBoundingClientRect().width > 300 && d.getBoundingClientRect().width < 390);
  const p = panels.slice(0, 6).map((d) => { const b = d.getBoundingClientRect(); return { left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width) }; });
  const labels = [...root.querySelectorAll('div,span')].filter((d) => (d.innerText || '').trim() === 'الاسم').map((d) => { const b = d.getBoundingClientRect(); return { left: Math.round(b.left), right: Math.round(b.right), w: Math.round(b.width) }; });
  return { scrollW: Math.round(scroller.getBoundingClientRect().width), panels: p, label: labels, overflowing: rows.slice(0, 6) };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
