import puppeteer from 'puppeteer-core';
console.log('step: launch');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
console.log('step: launched');
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message.split('\n')[0]));
page.on('console', (m) => console.log('CONSOLE:', m.type(), m.text().slice(0, 160)));
console.log('step: goto');
try {
  await page.goto('file:///workspace/bulker/mobile/harness/barlab.html?v=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 15000 });
  console.log('step: loaded');
} catch (e) { console.log('GOTO FAILED:', e.message.split('\n')[0]); }
await new Promise((r) => setTimeout(r, 2000));
const n = await page.evaluate(() => document.querySelectorAll('[data-testid]').length).catch((e) => 'eval failed: ' + e.message);
console.log('cases in DOM:', n);
await browser.close();
console.log('done');
