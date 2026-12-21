import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
p.on('pageerror', e => console.log('PAGEERROR', e.message));

const S = '[data-testid="screen-nutrition"]';
const read = () => p.evaluate(() => {
  const root = document.querySelector('[data-testid="screen-nutrition"]');
  const txt = root.innerText;
  return {
    rows: root.querySelectorAll('[data-testid^="meal-row-"]').length,
    quick: (txt.match(/إدخال سريع/g) || []).length,
    totals: (txt.match(/[\d,]+ \/ [\d,]+/g) || []).slice(0, 2),
    empty: txt.includes('مفيش وجبات النهارده'),
  };
});
const click = async (id) => { const h = await p.$(`${S} [data-testid="${id}"]`); if (!h) { console.log('missing', id); return false; } await h.click(); await new Promise(r=>setTimeout(r,250)); return true; };

await p.evaluateOnNewDocument(()=>{ try{ if(!sessionStorage.getItem('cleared')){ Object.keys(localStorage).filter(k=>k.startsWith('bulker.meals')).forEach(k=>localStorage.removeItem(k)); sessionStorage.setItem('cleared','1'); } }catch{} });
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,600));
const el = await p.$(S); await el.scrollIntoView();
console.log('start', JSON.stringify(await read()));

// load the template, then log a quick manual entry: 4 taps of +50 = 200 kcal, protein 20
await click('meal-restore');
console.log('after template', JSON.stringify(await read()));
await click('quick-add');
console.log('quick add with nothing typed ->', JSON.stringify(await read()));

const plus = await p.evaluateHandle(() => {
  const root = document.querySelector('[data-testid="screen-nutrition"]');
  return null;
});
// the number field's plus is a Pressable with aria-label; click it four times
for (let i = 0; i < 4; i++) {
  await p.evaluate(() => {
    const root = document.querySelector('[data-testid="screen-nutrition"]');
    const n = [...root.querySelectorAll('[aria-label="زائد"]')][0];
    if (n) n.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
  await new Promise(r=>setTimeout(r,120));
}
await p.click(`${S} [data-testid="quick-protein"]`);
await p.keyboard.type('20');
await click('quick-add');
await new Promise(r=>setTimeout(r,300));
console.log('after quick entry', JSON.stringify(await read()));
await el.screenshot({path:'/workspace/bulker/shots/p6-quick.png'});

// reload: the day must come back as it was
await p.reload({waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,700));
console.log('after reload', JSON.stringify(await read()));

// tomorrow: a stubbed clock one day ahead
await p.evaluateOnNewDocument(() => {
  const RealDate = Date;
  const day = 86400000;
  class FakeDate extends RealDate {
    constructor(...args) { if (args.length === 0) { super(RealDate.now() + day); } else { super(...args); } }
    static now() { return RealDate.now() + day; }
  }
  // @ts-ignore
  window.Date = FakeDate;
});
await p.reload({waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,700));
console.log('tomorrow', JSON.stringify(await read()));
await b.close();
