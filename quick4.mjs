import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.evaluateOnNewDocument(()=>{ try{ if(!sessionStorage.getItem('c')){ Object.keys(localStorage).filter(k=>k.startsWith('bulker.meals')).forEach(k=>localStorage.removeItem(k)); sessionStorage.setItem('c','1'); } }catch{} });
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,700));
const S='[data-testid="screen-nutrition"]';
const el=await p.$(S); await el.scrollIntoView();
const click=async(id)=>{const h=await p.$(`${S} [data-testid="${id}"]`); if(h){await h.click(); await new Promise(r=>setTimeout(r,250)); return true;} return false;};
await click('meal-restore');
for (let i=0;i<6;i++){ await p.evaluate(()=>{const n=[...document.querySelectorAll('[data-testid="screen-nutrition"] [aria-label="زائد"]')][0]; if(n) n.dispatchEvent(new MouseEvent('click',{bubbles:true}));}); await new Promise(r=>setTimeout(r,80)); }
await p.click(`${S} [data-testid="quick-protein"]`); await p.keyboard.type('30');
await click('quick-add');
await new Promise(r=>setTimeout(r,400));
await p.evaluate((sel)=>{ const e=document.querySelector(sel); e.scrollIntoView({block:'start', inline:'start'}); }, S);
await new Promise(r=>setTimeout(r,200));
await el.screenshot({path:'/workspace/bulker/shots/r5-quick-top.png'});
console.log('shot top');
// open the quick-entry row by dispatching the press, then shoot the editor
const opened = await p.evaluate(()=>{
  const rows=[...document.querySelectorAll('[data-testid="screen-nutrition"] [data-testid^="meal-row-"]')];
  const last=rows[rows.length-1];
  if(!last) return 'no rows';
  last.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return rows.length;
});
await new Promise(r=>setTimeout(r,500));
console.log('rows', opened);
await p.evaluate((sel)=>{ const e=document.querySelector(sel); e.scrollIntoView({block:'start', inline:'start'}); }, S);
await new Promise(r=>setTimeout(r,200));
await el.screenshot({path:'/workspace/bulker/shots/r5-quick-editor.png'});
console.log('shot editor');
await b.close();
