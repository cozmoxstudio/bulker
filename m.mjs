import puppeteer from 'puppeteer';
const b = await puppeteer.launch({args:['--no-sandbox']});
const p = await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:2});
await p.goto('http://localhost:8765/screens.html#plan',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1200));
const box = async (sel)=>p.evaluate(s=>{const e=document.querySelector(s); if(!e)return null; const r=e.getBoundingClientRect(); return {t:Math.round(r.top),b:Math.round(r.bottom),l:Math.round(r.left),w:Math.round(r.width),h:Math.round(r.height)};},sel);
const rows = await p.evaluate(()=>{
  const out=[];
  document.querySelectorAll('div').forEach(d=>{
    const r=d.getBoundingClientRect();
    if(r.width>340 && r.height>30 && r.height<60 && r.top>300) out.push({t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),txt:(d.innerText||'').slice(0,28).replace(/\n/g,' | ')});
  });
  return out;
});
console.log(JSON.stringify(rows,null,1));
await b.close();
