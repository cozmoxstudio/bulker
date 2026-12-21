import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage();
p.on('pageerror',e=>console.log('PAGEERROR:',String(e).slice(0,400)));
p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE:',m.text().slice(0,300)); });
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1500));
await b.close();
