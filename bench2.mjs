import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--force-color-profile=srgb','--window-size=780,1688']});
const p=await b.newPage();
await p.setViewport({width:780,height:1688,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/record.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready);
await p.addStyleTag({content:'html{zoom:2}'});
await sleep(800);
const c=await p.createCDPSession();
async function rate(label, fn, ms=2000){
  let n=0; const t=Date.now();
  while(Date.now()-t<ms){ await fn(); n++; }
  console.log(label, (n/((Date.now()-t)/1000)).toFixed(1), 'fps');
}
await rate('idle', ()=>c.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true}));
await rate('scrolling', async()=>{ await p.evaluate(()=>{const el=document.querySelector('[data-testid="home-scroll"]'); el.scrollTop=(el.scrollTop+3)%586;}); await c.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true}); });
await p.addStyleTag({content:'*{backdrop-filter:none !important;-webkit-backdrop-filter:none !important}'});
await sleep(300);
await rate('scrolling, no blur', async()=>{ await p.evaluate(()=>{const el=document.querySelector('[data-testid="home-scroll"]'); el.scrollTop=(el.scrollTop+3)%586;}); await c.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true}); });
await b.close();
