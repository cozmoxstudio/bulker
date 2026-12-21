import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage();
p.on('pageerror',e=>console.log('pageerror:',String(e).slice(0,400)));
p.on('console',m=>{ if(m.type()==='error') console.log('console:',m.text().slice(0,300)); });
await p.goto('file:///workspace/bulker/gallery/screens.html',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1200));
console.log('len', (await p.evaluate(()=>document.getElementById('root').innerHTML.length)));
await b.close();
