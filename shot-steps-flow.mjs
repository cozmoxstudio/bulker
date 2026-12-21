import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb','--hide-scrollbars']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('pageerror:',String(e).slice(0,200)));
await p.setViewport({width:390,height:844,deviceScaleFactor:2});
await p.goto('file:///workspace/bulker/gallery/record-app.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready); await sleep(900);
const has=(id)=>p.$(id?`[data-testid="${id}"]`:'body').then(Boolean);
await p.evaluate(()=>{ document.querySelector('[data-testid="home-steps"]').scrollIntoView({block:'center'}); });
await sleep(400);
const sb=await p.evaluate(()=>{const r=document.querySelector('[data-testid="home-steps"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+40};});
await p.mouse.click(sb.x, sb.y); await sleep(700);
console.log('gate reached from Home steps card:', await has('screen-steps-gate'));
await p.screenshot({path:'/downloads/steps-gate-live.png'});
// «اسمح بالوصول» then the granted screen
const allow=await p.evaluate(()=>{const els=[...document.querySelectorAll('[data-testid="screen-steps-gate"] *')].filter(d=>d.innerText&&d.innerText.trim()==='اسمح بالوصول');const e=els[els.length-1];const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await p.mouse.click(allow.x, allow.y); await sleep(700);
console.log('granted screen after allow:', await has('screen-steps'));
await p.screenshot({path:'/downloads/steps-detail-live.png'});
// back to Home
const back=await p.evaluate(()=>{const r=document.querySelector('[data-testid="back"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await p.mouse.click(back.x, back.y); await sleep(500);
console.log('back to home:', await has('screen-home'));
await b.close();
