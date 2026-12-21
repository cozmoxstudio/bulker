import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p = await b.newPage();
await p.setViewport({width:430,height:900,deviceScaleFactor:2});
await p.goto('http://127.0.0.1:8765/screens.html',{waitUntil:'networkidle0',timeout:60000});
await p.evaluate(()=>document.fonts.ready);
await new Promise(r=>setTimeout(r,600));
const out = await p.evaluate(()=>{
  const frame = document.querySelector('[data-testid="screen-home"]');
  const fr = frame.getBoundingClientRect();
  const pick = (el) => { const r = el.getBoundingClientRect(); return {x: Math.round(r.left - fr.left), y: Math.round(r.top - fr.top), w: Math.round(r.width), h: Math.round(r.height)}; };
  const byText = (txt) => [...frame.querySelectorAll('div,span')].filter(e => e.textContent.trim() === txt && e.children.length === 0).map(pick);
  const accent = [...frame.querySelectorAll('div')].filter(d => getComputedStyle(d).backgroundColor === 'rgb(224, 109, 31)').map(pick);
  const blurred = [...frame.querySelectorAll('div')].filter(d => { const s = getComputedStyle(d); return (s.backdropFilter||'').includes('blur'); }).map(pick);
  return {frame: {w: Math.round(fr.width), h: Math.round(fr.height)}, accent, blurred, tدرب: byText('تدرّب'), اقوى: byText('اقوى')};
});
console.log(JSON.stringify(out, null, 1));
await b.close();
