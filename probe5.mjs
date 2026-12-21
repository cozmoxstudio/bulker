import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const t = await p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-steps"]');
  const wl=document.querySelector('[data-testid="screen-water-log"]');
  const grab=(r)=>{const out=[];r.querySelectorAll('div').forEach(d=>{const s=d.getAttribute('style')||''; if(s.includes('text-align: center')&&d.innerText.trim().length<12)out.push(d.innerText.trim());});return out;};
  return {steps:grab(root), water:grab(wl), today:new Date().toString()};
});
console.log(JSON.stringify(t,null,1));
await b.close();
