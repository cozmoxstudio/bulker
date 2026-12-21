import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--force-color-profile=srgb','--font-render-hinting=none','--window-size=780,1688']});
const p=await b.newPage();
await p.setViewport({width:780,height:1688,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/record.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready);
await p.addStyleTag({content:'html{zoom:2}'});
await sleep(800);
const c=await p.createCDPSession();
const scroll=()=>p.evaluate(()=>{const el=document.querySelector('[data-testid="home-scroll"]'); el.scrollTop=(el.scrollTop+3)%586;});
let n=0; const t0=Date.now();
while(Date.now()-t0<2000){ await scroll(); await c.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true}); n++; }
console.log('cdp screenshots/s', (n/((Date.now()-t0)/1000)).toFixed(1));
n=0; const t1=Date.now();
while(Date.now()-t1<2000){ await scroll(); await p.screenshot({type:'jpeg',quality:90}); n++; }
console.log('puppeteer screenshots/s', (n/((Date.now()-t1)/1000)).toFixed(1));
let f=0; c.on('Page.screencastFrame',async ev=>{f++; await c.send('Page.screencastFrameAck',{sessionId:ev.sessionId});});
await c.send('Page.enable'); await c.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:780,maxHeight:1688,everyNthFrame:1});
const t2=Date.now();
while(Date.now()-t2<3000){ await scroll(); await sleep(8); }
await c.send('Page.stopScreencast');
console.log('screencast frames/s', (f/((Date.now()-t2)/1000)).toFixed(1));
await b.close();
