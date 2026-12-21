import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--window-size=780,1688'] });
const p = await b.newPage();
await p.setViewport({ width: 780, height: 1688, deviceScaleFactor: 1 });
await p.goto('file:///workspace/bulker/gallery/record-app.html', { waitUntil: 'networkidle0', timeout: 60000 });
await p.evaluate(() => document.fonts.ready);
await p.addStyleTag({ content: 'html{zoom:2}' });
await sleep(900);
const has = async (t) => (await p.$(`[data-testid="${t}"]`)) !== null;
async function click(sel, expect) {
  const el = await p.waitForSelector(sel, { timeout: 6000 });
  const c = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; });
  for (const [how, run] of [['element', () => el.click()], ['centre', () => p.mouse.click(c.x, c.y)]]) {
    await run();
    for (let i = 0; i < 15; i++) { if (await has(`screen-${expect}`)) { console.log('OK', sel, '->', expect, how, c.x.toFixed(0), c.y.toFixed(0)); return true; } await sleep(60); }
  }
  console.log('FAIL', sel, '->', expect); return false;
}
await click('[data-testid="tab-1"]', 'plan');
await click('[data-testid="tab-0"]', 'home');
const calY = await p.evaluate(() => { const el = document.querySelector('[data-testid="home-calories"]'); const sc = document.querySelector('[data-testid="home-scroll"]'); return el.getBoundingClientRect().top + sc.scrollTop; });
console.log('calories offset', calY.toFixed(0));
await click('[data-testid="home-calories"]', 'nutrition');
await click('[data-testid="back"]', 'home');
await click('[data-testid="fab"]', 'workout');
await click('[data-testid="back"]', 'home');
await p.keyboard.press('Space');
await sleep(300);
const sesY = await p.evaluate(() => { const el = document.querySelector('[data-testid="home-session"]'); const sc = document.querySelector('[data-testid="home-scroll"]'); return el.getBoundingClientRect().top + sc.scrollTop; });
console.log('session offset', sesY.toFixed(0));
await click('[data-testid="home-session"]', 'stack');
await click('[data-testid="stack-back"]', 'home');
await click('[data-testid="tab-3"]', 'profile');
await click('[data-testid="profile-change-plan"]', 'picker');
await click('[data-testid="back"]', 'profile');
await b.close();
