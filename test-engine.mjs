import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,800));

const read = () => p.evaluate(() => {
  const t = (id) => (document.querySelector(`[data-testid="screen-${id}"]`)?.innerText || '').replace(/\s+/g, ' ').trim();
  const pick = (s, re) => (s.match(re) || [''])[0];
  const home = t('home');
  const nut = t('nutrition');
  const prof = t('profile');
  return {
    ring: pick(home, /\d+% نشاط اليوم/),
    homeCal: pick(home, /سعرات [\d,]+ من [\d,]+/),
    homeWater: pick(home, /مياه [\d.]+ من [\d.]+ لتر/),
    nutCal: pick(nut, /سعرات [\d,]+ \/ [\d,]+/),
    nutProtein: pick(nut, /بروتين [\d]+ \/ [\d]+ جم/),
    nutWater: pick(nut, /مياه [\d.]+ \/ [\d.]+ لتر/),
    nutWaterLine: pick(nut, /الهدف [\d.]+ لتر · \d+ أجزاء من \d+ مل/),
    profBmi: pick(prof, /BMI [\d.]+ كجم\/م²/),
    profReach: pick(prof, /الوصول للهدف [\d]+%/),
    profWeight: pick(prof, /الوزن [\d.]+ كجم/),
  };
});

const before = await read();
console.log('BEFORE', JSON.stringify(before, null, 1));

// real taps: weight +6 half-kilos, then activity «عالي»
const inc = await p.$('[data-testid="screen-profile"] [data-testid="field-weight"] [aria-label="زيادة"]');
if (!inc) { console.log('NO WEIGHT STEPPER'); } else {
  for (let i = 0; i < 6; i++) { await inc.click(); await new Promise(r=>setTimeout(r,80)); }
}
const high = await p.evaluateHandle(() => {
  const box = document.querySelector('[data-testid="screen-profile"] [data-testid="field-activity"]');
  if (!box) return null;
  return Array.from(box.querySelectorAll('div')).find(d => d.innerText.trim() === 'عالي') || null;
});
if (high.asElement()) { await high.asElement().click(); await new Promise(r=>setTimeout(r,150)); }
else console.log('NO ACTIVITY CHIP');
await new Promise(r=>setTimeout(r,250));

const after = await read();
console.log('AFTER', JSON.stringify(after, null, 1));
console.log('pageerrors:', errs.length ? errs : 'none');
await b.close();
