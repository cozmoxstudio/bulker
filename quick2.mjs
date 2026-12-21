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
const click=async(id)=>{const h=await p.$(`${S} [data-testid="${id}"]`); if(h){await h.click(); await new Promise(r=>setTimeout(r,250));}};
await click('meal-restore');
for (let i=0;i<6;i++){ await p.evaluate(()=>{const n=[...document.querySelectorAll('[data-testid="screen-nutrition"] [aria-label="زائد"]')][0]; if(n) n.dispatchEvent(new MouseEvent('click',{bubbles:true}));}); await new Promise(r=>setTimeout(r,80)); }
await p.click(`${S} [data-testid="quick-protein"]`); await p.keyboard.type('30');
await click('quick-add');
await new Promise(r=>setTimeout(r,400));
await p.evaluate(()=>{ const r=document.querySelector('[data-testid="screen-nutrition"]'); const sc=[...r.querySelectorAll('*')].filter(n=>n.scrollHeight>n.clientHeight+20); sc.forEach(n=>n.scrollTop=n.scrollHeight); });
await new Promise(r=>setTimeout(r,500));
const box = await el.boundingBox();
console.log('box', JSON.stringify(box));
await p.screenshot({path:'/workspace/bulker/shots/r2-quick.png', clip: box, captureBeyondViewport: true});
console.log('shot quick');

// home: is the last card covered by the tab bar at full scroll?
const H='[data-testid="screen-home"]';
const home=await p.$(H); await home.scrollIntoView();
const geo = await p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-home"]');
  const sc=[...root.querySelectorAll('*')].find(n=>n.scrollHeight>n.clientHeight+20);
  if(sc) sc.scrollTop = sc.scrollHeight;
  const content=document.querySelector('[data-testid="home-content"]');
  const bar=document.querySelector('[data-testid="tabbar-wrap"]');
  const cards=[...content.querySelectorAll('div')];
  const last=content.lastElementChild;
  return {
    scroller: sc ? {sh: sc.scrollHeight, ch: sc.clientHeight, top: sc.scrollTop} : null,
    contentBottom: content ? content.getBoundingClientRect().bottom : null,
    lastChildBottom: last ? last.getBoundingClientRect().bottom : null,
    barTop: bar ? bar.getBoundingClientRect().top : null,
  };
});
await new Promise(r=>setTimeout(r,400));
console.log('home geo', JSON.stringify(geo));
const hb = await home.boundingBox();
await p.screenshot({path:'/workspace/bulker/shots/r2-home-bottom.png', clip: hb, captureBeyondViewport: true});
console.log('shot home');
await b.close();
