import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,400));
const info = await p.evaluate(()=>{
  const frame = document.querySelector('[data-testid="screen-home"]');
  const texts = [...frame.querySelectorAll('div,span')].filter(e=>e.children.length===0 && /\d/.test(e.textContent||''));
  const out = {};
  for (const e of texts) { const f=getComputedStyle(e).fontFamily; out[f]=(out[f]||0)+1; }
  const loaded = [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family);
  return {fontCounts: out, loaded: [...new Set(loaded)], sample: texts.slice(0,4).map(e=>({t:e.textContent, f:getComputedStyle(e).fontFamily, w:getComputedStyle(e).fontWeight}))};
});
console.log(JSON.stringify(info,null,1));
await b.close();
