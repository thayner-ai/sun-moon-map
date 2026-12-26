const {chromium}=require('/opt/npm-tools/node_modules/playwright');const fs=require('fs');
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const pg=await (await br.newContext({viewport:{width:412,height:915},deviceScaleFactor:2.625,isMobile:true,hasTouch:true})).newPage();const errs=[];
pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto(process.env.ME_URL||'http://localhost:15195/model-explorer.html',{waitUntil:'networkidle'});await pg.waitForFunction(()=>window.__ready===true,null,{timeout:20000});
console.log(await pg.textContent('#stubList'));
for(const id of ['refr','reflected','seismic','volcano']){await pg.evaluate(i=>window.__ME.choose(i),id);await pg.waitForTimeout(300);await pg.screenshot({path:`/home/claude/smm-explore/shots/me-stublive-${id}.png`})}
await pg.evaluate(()=>window.__ME.choose('localsun'));await pg.click('#dlRun');
await pg.click('.tabs button[data-tab=best]');
await pg.waitForFunction(()=>window.__BEST&&window.__BEST.some(r=>r.grp==='Dome light tests'&&!r.stub)&&!/pending/.test(JSON.stringify(window.__BEST.filter(r=>r.grp==='Dome light tests').map(r=>r.cells.reflected.v))),null,{timeout:200000}).catch(e=>console.log('wait timeout'));
await pg.waitForTimeout(1500);
const me=await pg.evaluate(()=>{const o={};const K={globe:'globe',localsun:'none',mirror:'mirror',snow:'snow',refr:'refr',reflected:'refl',blacksun:'black',sheet:'rule'};for(const r of window.__BEST.filter(r=>r.grp==='Dome light tests')){const t=r.id.slice(3);for(const [c,k] of Object.entries(K))o[k+'.'+t]=r.cells[c].v}return o});
const P=JSON.parse(fs.readFileSync(process.env.DOME_PAGE_JSON||'/tmp/dome-page.json','utf8'));let n=0,d=0;for(const k in P){if(!(k in me))continue;n++;if(P[k]!==me[k]){d++;console.log('DIFF',k,P[k],me[k])}}console.log('compared with dome-light.html run',n,'diffs',d);
const rank=await pg.evaluate(()=>[...document.querySelectorAll('#rankT tr')].slice(1).map(r=>[...r.children].map(c=>c.textContent).join(' ')));console.log(rank.join('\n'));
await pg.screenshot({path:'/home/claude/smm-explore/shots/me-stublive-best.png',fullPage:true});
console.log('errors',errs);await br.close()})();
