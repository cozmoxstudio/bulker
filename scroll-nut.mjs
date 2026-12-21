import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const el = await p.$('[data-testid="screen-nutrition"]');
await el.scrollIntoView();
await new Promise(r=>setTimeout(r,200));
const info = await p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-nutrition"]');
  const all=[...root.querySelectorAll('*')].filter(n=>n.scrollHeight>n.clientHeight+20);
  return all.map(n=>({tag:n.tagName,sh:n.scrollHeight,ch:n.clientHeight}));
});
console.log(JSON.stringify(info));
await p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-nutrition"]');
  const all=[...root.querySelectorAll('*')].filter(n=>n.scrollHeight>n.clientHeight+20);
  for(const n of all) n.scrollTop = n.scrollHeight;
});
await new Promise(r=>setTimeout(r,400));
await el.screenshot({path:'/workspace/bulker/shots/nutrition-bottom.png'});
console.log('shot');
await b.close();
