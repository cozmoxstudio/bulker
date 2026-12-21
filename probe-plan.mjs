import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,400));
const out=await p.evaluate(()=>{
  const frame=document.querySelector('[data-testid="screen-plan"]');
  const fr=frame.getBoundingClientRect();
  const el=[...frame.querySelectorAll('div')].find(e=>e.textContent.trim()==='مؤقت الراحة');
  const row=el.parentElement;
  const rr=row.getBoundingClientRect();
  const cs=getComputedStyle(row);
  const kids=[...row.children].map(k=>{const r=k.getBoundingClientRect();return [k.textContent.trim().slice(0,12), Math.round(r.left-fr.left), Math.round(r.right-fr.left)];});
  return {row:[Math.round(rr.left-fr.left),Math.round(rr.right-fr.left)], dir:cs.direction, fd:cs.flexDirection, jc:cs.justifyContent, kids};
});
console.log(JSON.stringify(out,null,1));
await b.close();
