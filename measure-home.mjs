import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,500));
const info = await p.evaluate(()=>{
  const el = document.querySelector('[data-testid="home-content"]');
  return {h: Math.round(el.getBoundingClientRect().height)};
});
console.log(JSON.stringify(info));
await b.close();
