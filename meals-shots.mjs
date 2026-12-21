import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.evaluateOnNewDocument(()=>{ try{ localStorage.removeItem('bulker.meals.v1'); }catch{} });
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const S = '[data-testid="screen-nutrition"]';
const el = await p.$(S);
await el.scrollIntoView();
const shot = async (n) => { await new Promise(r=>setTimeout(r,350)); await el.screenshot({path:`/workspace/bulker/shots/${n}.png`}); console.log('shot',n); };
const click = async (id) => { const h = await p.$(`${S} [data-testid="${id}"]`); if(!h){ console.log('missing',id); return false;} await h.click(); await new Promise(r=>setTimeout(r,300)); return true; };

// 1. template day
await shot('m1-template');

// 2. editor open on the first meal
await click('meal-row-0');
await shot('m2-editor');

// 3. edit the calories and the name, save, totals move
await p.click(`${S} [data-testid="meal-kcal"]`);
await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
await p.keyboard.press('Backspace');
await p.keyboard.type('950');
await p.click(`${S} [data-testid="meal-name"]`);
await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
await p.keyboard.press('Backspace');
await p.keyboard.type('فطار كبير');
await new Promise(r=>setTimeout(r,200));
await click('meal-save');
await shot('m3-edited');

// 4. delete every meal -> empty state
for (let i=0;i<5;i++) {
  const ok = await click('meal-row-0');
  if(!ok) break;
  await click('meal-delete');
}
await shot('m4-empty');
await b.close();
