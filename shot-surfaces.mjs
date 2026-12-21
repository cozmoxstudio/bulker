import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:1000,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/surfaces.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,900));
const info = await p.evaluate(()=>{
  const el = document.querySelector('[data-testid="surfaces"]');
  const blurred = [...el.querySelectorAll('div')].filter(d=>{const s=getComputedStyle(d); return (s.backdropFilter&&s.backdropFilter!=='none')||(s.webkitBackdropFilter&&s.webkitBackdropFilter!=='none');});
  return {backdropNodes: blurred.length, sample: blurred[0]? getComputedStyle(blurred[0]).backdropFilter || getComputedStyle(blurred[0]).webkitBackdropFilter : 'none'};
});
console.log(JSON.stringify(info));
const h = await p.evaluateHandle(()=>document.querySelector('[data-testid="surfaces"]'));
await h.asElement().screenshot({path:'/workspace/bulker/shots/surface.png'});
const box = await h.asElement().boundingBox();
console.log('shot', Math.round(box.width), Math.round(box.height));
await b.close();
