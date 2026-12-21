import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await new Promise(r=>setTimeout(r,800));
const out = await p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-nutrition"]');
  const bars=[...root.querySelectorAll('div')].filter(n=>n.style.height==='8px');
  return bars.map(b=>{
    const kids=[...b.children].map(k=>({w:k.style.width, r:k.style.right, bg:getComputedStyle(k).backgroundColor, rect:k.getBoundingClientRect().width}));
    return {parentW:b.getBoundingClientRect().width, kids};
  });
});
console.log(JSON.stringify(out));
await b.close();
