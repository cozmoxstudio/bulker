import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,500));
const info = await p.evaluate(()=>{
  const frame = document.querySelector('[data-testid="screen-home"]');
  const top = frame.getBoundingClientRect().top;
  const week = document.querySelector('[data-testid="home-week"]');
  const content = document.querySelector('[data-testid="home-content"]');
  const r = week.getBoundingClientRect();
  const steps = document.querySelector('[data-testid="home-steps"]').getBoundingClientRect();
  const bar = document.querySelector('[data-testid="tabbar-wrap"]').getBoundingClientRect();
  const frameR = frame.getBoundingClientRect();
  return {frame: [Math.round(frameR.width), Math.round(frameR.height)],
    weekTop: Math.round(r.top - top), weekH: Math.round(r.height),
    stepsBottom: Math.round(steps.bottom - top),
    tabTop: Math.round(bar.top - top), tabBottom: Math.round(bar.bottom - top),
    contentH: Math.round(content.getBoundingClientRect().height)};
});
console.log(JSON.stringify(info));
await b.close();
