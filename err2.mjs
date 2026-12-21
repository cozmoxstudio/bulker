import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
p.on('pageerror', e => console.log('STACK:\n' + (e.stack || e.message).split('\n').slice(0,14).join('\n')));
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,900));
await b.close();
