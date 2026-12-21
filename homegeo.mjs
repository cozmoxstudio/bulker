import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await new Promise(r=>setTimeout(r,800));
const out = await p.evaluate(()=>{
  const root=document.querySelector('[data-testid="screen-home"]');
  const sc=[...root.querySelectorAll('*')].find(n=>n.scrollHeight>n.clientHeight+20);
  if(sc) sc.scrollTop = sc.scrollHeight;
  const rr = root.getBoundingClientRect();
  const bar=root.querySelector('[data-testid="tabbar-wrap"]');
  const content=root.querySelector('[data-testid="home-content"]');
  const kids=[...content.children];
  const last=kids[kids.length-1];
  const coach=kids.filter(k=>k.getBoundingClientRect().height>80).slice(-2)[0];
  const rel=(el)=>el?Math.round(el.getBoundingClientRect().bottom-rr.top):null;
  return {
    maxScroll: sc ? sc.scrollTop : null,
    screenH: Math.round(rr.height),
    barTop: bar?Math.round(bar.getBoundingClientRect().top-rr.top):null,
    lastBottom: rel(last),
    tallestOfLastTwo: rel(coach),
    lastTwoHeights: kids.slice(-3).map(k=>Math.round(k.getBoundingClientRect().height)),
  };
});
console.log(JSON.stringify(out));
await b.close();
