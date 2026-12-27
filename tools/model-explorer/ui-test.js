// Playwright check for model-explorer.html. Usage: node tools/model-explorer/ui-test.js [baseURL] [shotsDir]
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const BASE=process.argv[2]||'http://localhost:15194/',SHOTS=process.argv[3]||'shots';
const fs=require('fs');fs.mkdirSync(SHOTS,{recursive:true});
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++}else{fail++;console.log('FAIL',m)}};
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 for(const vp of [{name:'phone',viewport:{width:412,height:915},deviceScaleFactor:2.625,isMobile:true,hasTouch:true},{name:'desk',viewport:{width:1400,height:900}}]){
  const ctx=await br.newContext(vp),pg=await ctx.newPage(),errs=[];
  pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('pageerror',e=>errs.push(String(e)));
  const r404=[];pg.on('response',r=>{if(r.status()===404)r404.push(r.url())});
  await pg.goto(BASE+'model-explorer.html',{waitUntil:'networkidle'});await pg.waitForFunction(()=>window.__ready===true,null,{timeout:20000});await pg.waitForTimeout(400);
  const ids=await pg.evaluate(()=>window.__ME.X.REG.map(m=>m.id));
  for(const id of ids){await pg.evaluate(i=>window.__ME.choose(i),id);await pg.waitForTimeout(120);
   const st=await pg.evaluate(()=>{const c=document.getElementById('cv1'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;let n=0,s=0;for(let i=0;i<d.length;i+=4*97){n++;if(d[i]+d[i+1]+d[i+2]>60)s++}
     return {lit:s/n,ov:document.documentElement.scrollWidth-document.documentElement.clientWidth}});
   ok(st.lit>0.05,`${vp.name} ${id} draws (${st.lit.toFixed(3)})`);ok(st.ov<=0,`${vp.name} ${id} overflow ${st.ov}`);
   if(['globe','flatpole','sheet','rings','inside','bestfit','localsun','ringgen','iron','faraday','dynamo','magnetic','seismic','refr'].includes(id))await pg.screenshot({path:`${SHOTS}/me-${vp.name}-${id}.png`,fullPage:false});
  }
  // tap to measure on the flat pole map: two taps
  await pg.evaluate(()=>window.__ME.choose('flatpole'));await pg.waitForTimeout(150);
  const box=await pg.locator('#cv1').boundingBox();
  const tap=async(fx,fy)=>{const x=box.x+box.width*fx,y=box.y+box.height*fy;if(vp.hasTouch)await pg.touchscreen.tap(x,y);else await pg.mouse.click(x,y)};
  await tap(0.5,0.3);await tap(0.7,0.62);await pg.waitForTimeout(150);
  const mt=await pg.textContent('#meas1');ok(/mi from/.test(mt)&&/√\(r₁²/.test(mt),`${vp.name} measure flat: ${mt.slice(0,80)}`);
  // globe measurement London-Sydney via API and ruler check
  const lsy=await pg.evaluate(()=>{const X=window.__ME.X;return [X.RULER.gc([51.47,-0.4543],[-33.9461,151.1772]).mi,X.RULER.flat([51.47,-0.4543],[-33.9461,151.1772]).mi,X.RULER.sheet([51.47,-0.4543],[-33.9461,151.1772]).mi,X.RULER.rings([51.47,-0.4543],[-33.9461,151.1772]).mi]});
  ok(Math.abs(lsy[0]-lsy[2])/lsy[0]<0.002&&Math.abs(lsy[0]-lsy[3])/lsy[0]<0.002,`${vp.name} sheet/rings rulers equal the globe ${lsy}`);
  // overlays
  for(const o of ['#oRoutes','#oLat','#oObs'])await pg.click(o);await pg.waitForTimeout(200);
  await pg.evaluate(()=>window.__ME.choose('globe'));await pg.waitForTimeout(200);await pg.screenshot({path:`${SHOTS}/me-${vp.name}-globe-overlays.png`});
  const rt=await pg.textContent('#routeT');ok(/mph/.test(rt),`${vp.name} routes table`);
  // play
  await pg.click('#play');await pg.waitForTimeout(500);await pg.click('#play');
  // compare
  await pg.click('.tabs button[data-tab=compare]');await pg.waitForTimeout(300);await pg.selectOption('#pickB','rings');await pg.waitForTimeout(300);
  const bA=await pg.locator('#cvA').boundingBox();const tapA=async(fx,fy)=>{const x=bA.x+bA.width*fx,y=bA.y+bA.height*fy;if(vp.hasTouch)await pg.touchscreen.tap(x,y);else await pg.mouse.click(x,y)};
  await tapA(0.45,0.45);await tapA(0.6,0.55);await pg.waitForTimeout(200);
  const mA=await pg.textContent('#measA'),mB=await pg.textContent('#measB');ok(/mi from/.test(mA)&&/mi from/.test(mB),`${vp.name} compare synced measure`);
  const nA=+(mA.match(/([\d,]+) mi from/)||[0,'0'])[1].replace(/,/g,''),nB=+(mB.match(/([\d,]+) mi from/)||[0,'0'])[1].replace(/,/g,'');ok(nA>0&&Math.abs(nA-nB)/nA<0.01,`${vp.name} globe vs rings same distance ${nA} ${nB}`);
  const cov=await pg.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(cov<=0,`${vp.name} compare overflow ${cov}`);
  await pg.screenshot({path:`${SHOTS}/me-${vp.name}-compare.png`,fullPage:true});
  // best fit
  await pg.click('.tabs button[data-tab=best]');await pg.waitForTimeout(500);
  const rank=await pg.evaluate(()=>[...document.querySelectorAll('#rankT tr')].slice(1).map(r=>[...r.children].map(c=>c.textContent)));
  if(vp.name==='desk')console.log(rank.map(r=>r.join(' | ')).join('\n'));
  ok(rank.length===17,`${vp.name} rank has 17 models (${rank.length})`);
  const top=rank.slice(0,4).map(r=>r[0]).sort().join('|');ok(top==='Globe|Inside-out|Rings|Stretchy sheet',`${vp.name} top four ${top}`);
  ok(rank[0][0]==='Globe'&&rank[0][1]==='1',`${vp.name} globe ranks first alone (${rank[0].join(' ')})`);
  for(const r of rank.slice(1,4))ok(parseInt(r[1])>1,`${vp.name} ${r[0]} ranks below the globe (${r[1]})`);
  const h2h=await pg.evaluate(()=>{const H=window.__RANK.H.globe;return ['sheet','rings','inside'].map(c=>H[c])});for(const x of h2h)ok(x.n>0&&x.d<0&&x.why==='rules',`${vp.name} globe beats a redrawn globe on fewer rules ${JSON.stringify(x)}`);
  const t17=await pg.evaluate(()=>window.__BEST.filter(r=>/Test 17/.test(r.grp)).length);ok(t17===5,`${vp.name} Test 17 rows in Best fit once (${t17})`);
  const fitc=await pg.evaluate(()=>[...document.querySelectorAll('#bigT button.chip')].filter(b=>b.dataset.r==='e17.1'&&b.dataset.c==='globe').map(b=>b.textContent));ok(fitc[0]==='Fit',`${vp.name} fit cell shows Fit (${fitc})`);
  const t15=await pg.evaluate(()=>['sheet','rings','inside'].map(c=>window.__BEST.filter(r=>/^e15\.[1-6]$/.test(r.id)).map(r=>r.cells[c].v).join('')));ok(t15.every(x=>x==='np'.repeat(6)),`${vp.name} Test 15 No prediction on redrawn globes ${t15}`);
  const cov2=await pg.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(cov2<=0,`${vp.name} best overflow ${cov2}`);
  await pg.locator('#bigT button.chip').first().click();await pg.waitForTimeout(100);ok(!(await pg.locator('#cellInfo').isHidden()),`${vp.name} cell info`);
  await pg.screenshot({path:`${SHOTS}/me-${vp.name}-best.png`,fullPage:true});
  // scorecards: Test 17 counted once, the fit quake never counted
  for(const id of ['globe','flatpole']){await pg.evaluate(()=>{document.querySelector('.tabs button[data-tab=explore]').click()});await pg.evaluate(i=>window.__ME.choose(i),id);await pg.waitForTimeout(150);
   const sc=await pg.evaluate(()=>[...document.querySelectorAll('#score table.sc tr td:first-child')].map(td=>td.textContent));const n17=sc.filter(t=>/Test 17|Seismic shadow/.test(t)).length;ok(n17===1,`${vp.name} ${id} scorecard Test 17 rows ${n17}`);
   ok(sc.filter(t=>/Evidence Test 15|Flight instruments [23]/.test(t)).length===1,`${vp.name} ${id} Test 15 once`);ok(sc.filter(t=>/39th-parallel|Evidence Test 16/.test(t)).length===1,`${vp.name} ${id} Test 16 once`)}
  // the only allowed error: the local server has no /api/aircraft relay (404)
  const okAir=r404.filter(u=>/\/api\/aircraft/.test(u)).length;ok(r404.length===okAir,`${vp.name} 404s other than /api/aircraft: ${r404.filter(u=>!/\/api\/aircraft/.test(u)).join(' ')}`);
  let skip=okAir;const real=errs.filter(e=>{if(skip&&/status of 404/.test(e)){skip--;return false}return true});
  ok(real.length===0,`${vp.name} console errors: ${real.join(' | ')}`);
  await ctx.close()}
 // scorecards match their source pages: Evidence chips
 {const ctx=await br.newContext({viewport:{width:1400,height:900}}),pg=await ctx.newPage();await pg.goto(BASE+'evidence.html',{waitUntil:'networkidle'});
  const chips=await pg.evaluate(()=>[...document.querySelectorAll('#tests>details')].map(d=>{const c=[...d.querySelectorAll('summary .chips .chip')].map(x=>x.textContent);return {n:+d.id.slice(1),flat:c[1],globe:c[3]}}));
  const J=JSON.parse(fs.readFileSync('data/model-scores.json','utf8'));const name={ok:'Match',bad:'Miss',np:'No prediction',null:'Not scored'};
  for(const c of chips){const t=J.evidence.find(x=>x.n===c.n);if(t.pending){ok(c.flat==='Upcoming',`T${c.n} upcoming`);continue}ok(name[t.f.all]===c.flat,`T${c.n} flat ${c.flat} vs ${t.f.all}`);ok(name[t.g.all]===c.globe,`T${c.n} globe ${c.globe} vs ${t.g.all}`)}
  await pg.goto(BASE+'earth-generator.html',{waitUntil:'networkidle'});
  const eg=await pg.evaluate(()=>[...document.querySelectorAll('#cavT tr[data-model]')].map(r=>[r.dataset.model,r.lastElementChild.textContent]));
  for(const [n,v] of eg){const c=J.cavity.find(x=>x.name===n);const want=c.set1_10==='ok'?'Match':c.set1_10==='bad'?'Miss':'Conditional';ok(v.startsWith(want),`cavity ${n}: page ${v} vs ${c.set1_10}`)}
  const eg2=await pg.evaluate(()=>[...document.querySelectorAll('#cavT2 tr[data-model]')].map(r=>[r.dataset.model,r.lastElementChild.textContent]));
  for(const [n,v] of eg2){const c=J.cavity.find(x=>x.name===n);const want=c.set2_10==='ok'?'Match':c.set2_10==='bad'?'Miss':'Conditional';ok(v.startsWith(want),`cavity2 ${n}: page ${v} vs ${c.set2_10}`)}
  await pg.goto(BASE+'flight-instruments.html',{waitUntil:'networkidle'});
  const fi=await pg.evaluate(()=>[...document.querySelectorAll('details[id^=s]')].map(d=>[d.id,[...d.querySelectorAll('summary .chip')].map(x=>x.textContent).join(',')]));
  for(const r of J.flightInstruments){const p=fi.find(x=>x[0]===r.id);ok(p&&p[1]===r.chips.join(','),`fi ${r.id}`)}
  await ctx.close()}
 await br.close();console.log(`pass ${pass} fail ${fail}`);process.exit(fail?1:0)})();
