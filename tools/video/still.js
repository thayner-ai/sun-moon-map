const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});
const p=await b.newPage({viewport:{width:1080,height:1920}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8780/anim.html');await p.evaluate(()=>window.ready);
for(const t of process.argv.slice(2).map(Number)){const d=await p.evaluate(t=>{frame(t);return document.getElementById('c').toDataURL('image/jpeg',0.85)},t);fs.writeFileSync(`/tmp/still_${t}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log('ERR',JSON.stringify(errs));await b.close()})();
