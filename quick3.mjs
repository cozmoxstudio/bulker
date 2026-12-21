import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.evaluateOnNewDocument(()=>{ try{ if(!sessionStorage.getItem('c')){ Object.keys(localStorage).filter(k=>k.startsWith('bulker.meals')).forEach(k=>localStorage.removeItem(k)); sessionStorage.setItem('c','1'); } }catch{} });
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const S='[data-testid="screen-nutrition"]';
const click=async(id)=>{const h=await p.$(`${S} [data-testid="${id}"]`); if(h){await h.click(); await new Promise(r=>setTimeout(r,250));}};
// bring the screen to the top-left corner of the viewport, once, before touching it
await p.evaluate((sel)=>{ const r=document.querySelector(sel).getBoundingClientRect(); window.scrollBy(r.left-10, r.top-10); }, S);
await new Promise(r=>setTimeout(r,300));
await click('meal-restore');
for (let i=0;i<6;i++){ await p.evaluate(()=>{const n=[...document.querySelectorAll('[data-testid="screen-nutrition"] [aria-label="زائد"]')][0]; if(n) n.dispatchEvent(new MouseEvent('click',{bubbles:true}));}); await new Promise(r=>setTimeout(r,80)); }
await p.click(`${S} [data-testid="quick-protein"]`); await p.keyboard.type('30');
await click('quick-add');
await new Promise(r=>setTimeout(r,400));
await p.evaluate(()=>{ const r=document.querySelector('[data-testid="screen-nutrition"]'); const sc=[...r.querySelectorAll('*')].filter(n=>n.scrollHeight>n.clientHeight+20); sc.forEach(n=>n.scrollTop=n.scrollHeight); });
await new Promise(r=>setTimeout(r,500));
const rect = await p.evaluate((sel)=>{ const r=document.querySelector(sel).getBoundingClientRect(); return {x:r.left, y:r.top, width:r.width, height:r.height}; }, S);
console.log(JSON.stringify(rect));
await p.screenshot({path:'/workspace/bulker/shots/r4-quick.png', clip:{x:rect.x, y:rect.y, width:rect.width, height:rect.height}});
console.log('shot');
await b.close();
