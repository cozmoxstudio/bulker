import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const tag = process.argv[2] || 'batch';
const outDir = '/workspace/bulker/shots';
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--force-color-profile=srgb'],
});
const page = await browser.newPage();
await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 2 });
await page.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 700));

const total = await page.evaluate(() => document.querySelectorAll('[data-testid^="item-"]').length);
const bodyH = await page.evaluate(() => document.body.scrollHeight);
console.log('items:', total, 'pageHeight:', bodyH);

const full = `${outDir}/${tag}-full.png`;
await page.screenshot({ path: full, fullPage: true, captureBeyondViewport: true });
console.log('wrote', full);

const sections = await page.evaluate(() =>
  Array.from(document.querySelectorAll('[data-testid^="sec-"]')).map((el) => ({
    id: el.getAttribute('data-testid').replace('sec-', ''),
    top: el.getBoundingClientRect().top + window.scrollY,
    height: el.getBoundingClientRect().height,
  })),
);
for (const s of sections) {
  await page.screenshot({
    path: `${outDir}/${tag}-${s.id}.png`,
    clip: { x: 0, y: Math.max(0, s.top - 8), width: 430, height: Math.min(s.height + 16, 16000) },
    captureBeyondViewport: true,
  });
  console.log('section', s.id, Math.round(s.height));
}
await browser.close();
