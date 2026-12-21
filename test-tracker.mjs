import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:1});
const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const root='[data-testid="screen-plan"]';
for (let i=1;i<=6;i++){
  const sel=`${root} [data-testid="plan-exercise-${i}"]`;
  const h = await p.$(sel);
  if(!h){ console.log(i,'ROW NOT FOUND'); continue; }
  await h.click();
  await new Promise(r=>setTimeout(r,220));
  const t = await p.evaluate((r)=>{
    const el=document.querySelector(r);
    const txt=el.innerText.replace(/\n/g,' | ');
    return txt.slice(0,90);
  }, root);
  const sets = await p.evaluate((r)=>document.querySelectorAll(`${r} [data-testid^="set-"]`).length, root);
  console.log(i, 'sets:', sets, '|', t);
  // close and return to the plan
  const c = await p.$(`${root} [data-testid="tracker-close"]`);
  if(c) await c.click(); else console.log(i,'no close button');
  await new Promise(r=>setTimeout(r,220));
}
const back = await p.evaluate((r)=>document.querySelector(r).innerText.includes('ابدأ تمرين النهارده'), root);
console.log('back on plan:', back, 'pageerrors:', errs.length ? errs : 'none');
await b.close();
