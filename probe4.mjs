import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none','--force-color-profile=srgb']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,900));
const id = process.argv[2] || 'plan';
const out = await p.evaluate((i)=>{
  const root = document.querySelector(`[data-testid="screen-${i}"]`);
  const rr = root.getBoundingClientRect();
  const res = [];
  const walk = (el)=>{
    for(const c of el.children){
      const r = c.getBoundingClientRect();
      const txt = (c.innerText||'').replace(/\n/g,' | ').slice(0,40);
      if(r.height>2) res.push({t:Math.round(r.top-rr.top),b:Math.round(r.bottom-rr.top),h:Math.round(r.height),w:Math.round(r.width),txt});
      walk(c);
    }
  };
  walk(root);
  return {h:Math.round(rr.height), items:res};
}, id);
console.log('screen', id, 'height', out.h);
for(const it of out.items) console.log(String(it.t).padStart(4), String(it.b).padStart(4), String(it.h).padStart(4), String(it.w).padStart(4), it.txt);
await b.close();
