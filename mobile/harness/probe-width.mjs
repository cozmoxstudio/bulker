import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await page.goto('file:///workspace/bulker/mobile/harness/index.html?v=' + Date.now(), { waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.fonts.ready);
await new Promise(r => setTimeout(r, 800));
const m = await page.evaluate(() => ({
  innerWidth: window.innerWidth,
  clientWidth: document.documentElement.clientWidth,
  visual: window.visualViewport ? Math.round(window.visualViewport.width) : null,
  dpr: window.devicePixelRatio,
  scrollW: document.documentElement.scrollWidth,
}));
await page.screenshot({ path: '/tmp/probe.png' });
console.log(JSON.stringify(m));
await browser.close();
