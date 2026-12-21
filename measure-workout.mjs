import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0'});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,500));
const info=await p.evaluate(()=>{
  const frame=document.querySelector('[data-testid="screen-workout"]');
  const fr=frame.getBoundingClientRect();
  const kids=[...frame.querySelectorAll('*')].filter(el=>el.getBoundingClientRect().height>0);
  let maxBottom=0, minTop=1e9, widest=0;
  for(const el of kids){const r=el.getBoundingClientRect(); maxBottom=Math.max(maxBottom,r.bottom-fr.top); minTop=Math.min(minTop,r.top-fr.top); widest=Math.max(widest,r.right-fr.left);}
  return {frame:[Math.round(fr.width),Math.round(fr.height)], maxBottom:Math.round(maxBottom), minTop:Math.round(minTop), widest:Math.round(widest)};
});
console.log(JSON.stringify(info));
await b.close();
