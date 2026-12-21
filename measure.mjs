import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const p=await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:2});
await p.goto('file:///workspace/bulker/gallery/record-app.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready); await sleep(800);
await p.evaluate(()=>{ document.querySelector('[data-testid="water-add"]').scrollIntoView({block:'center'}); });
await sleep(300);
await p.click('[data-testid="water-add"]'); await sleep(400);
const box=await p.evaluate(()=>{const e=document.querySelector('[data-testid="home-water"]');const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};});
await p.mouse.click(box.x+box.w*0.25, box.y+box.h*0.22); await sleep(700);
const heights=()=>p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-water"]');
  // the week chart bars are the only divs with a fixed pixel height inside the 104 tall row
  const rows=[...root.querySelectorAll('div')].filter(d=>getComputedStyle(d).height==='104px');
  if(!rows.length) return null;
  return [...rows[0].children].map(c=>Math.round(c.firstElementChild.getBoundingClientRect().height));
});
const before=await heights();
// press the cup button on the log
const btn=await p.evaluate(()=>{ const els=[...document.querySelectorAll('[data-testid="screen-water"] *')].filter(d=>d.innerText && d.innerText.trim()==='كوب 250 مل'); const e=els[els.length-1]; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; });
await p.mouse.click(btn.x, btn.y);
await sleep(500);
const after=await heights();
const txt=(await p.evaluate(()=>document.querySelector('[data-testid="screen-water"]').innerText)).split('\n').filter(l=>l.includes('لتر')||l.includes('تسجيلات'));
console.log('week bars before:', JSON.stringify(before));
console.log('week bars after :', JSON.stringify(after));
console.log('text:', JSON.stringify(txt.slice(0,4)));
await b.close();
