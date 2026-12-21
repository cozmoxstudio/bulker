import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:932,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/index.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const ids = await p.evaluate(()=>[...document.querySelectorAll('[data-testid^="sec-"]')].map(e=>e.getAttribute('data-testid')));
for (const id of ids) {
  const h = await p.evaluateHandle((i)=>document.querySelector(`[data-testid="${i}"]`), id);
  await h.asElement().scrollIntoView();
  await new Promise(r=>setTimeout(r,120));
  await h.asElement().screenshot({path:`/workspace/bulker/shots/e-${id.replace('sec-','')}.png`});
}
console.log('sections', ids.length);
await b.close();
