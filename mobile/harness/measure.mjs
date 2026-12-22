import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await sleep(600);
const out = await page.evaluate(() => {
  const r = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return 'MISSING';
    const b = el.getBoundingClientRect();
    return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width) };
  };
  const chain = [];
  let el = document.querySelector('[data-testid="tabbar-wrap"]');
  while (el && el.id !== 'root' && chain.length < 8) {
    const cs = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    chain.push({ tag: el.tagName, testid: el.getAttribute('data-testid') || '', pos: cs.position, h: Math.round(b.height), top: Math.round(b.top), bottom: Math.round(b.bottom), flex: cs.flex, display: cs.display, minH: cs.minHeight, height: cs.height, overflow: cs.overflowY, cls: el.className });
    el = el.parentElement;
  }
  return {
    viewport: { w: innerWidth, h: innerHeight },
    root: r('#root'), body: r('body'), html: r('html'),
    tabbar: r('[data-testid="tabbar-wrap"]'),
    scroll: r('[data-testid="home-scroll"]'),
    content: r('[data-testid="home-content"]'),
    chain,
  };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
