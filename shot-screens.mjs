import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,900));
for (const id of ['tabs-circle','tabs','home','home-lower','home-rest','home-rest-lower','workout','plan','plan-pick','plate-stack','nutrition','profile','water-log','steps-gate','steps']) {
  const h = await p.evaluateHandle((i)=>document.querySelector(`[data-testid="screen-${i}"]`), id);
  if(!h.asElement()) { console.log('missing', id); continue; }
  await h.asElement().scrollIntoView();
  await new Promise(r=>setTimeout(r,150));
  await h.asElement().screenshot({path:`/workspace/bulker/shots/screen-${id}.png`});
  const box = await h.asElement().boundingBox();
  console.log(id, Math.round(box.width), Math.round(box.height));
}
await b.close();
