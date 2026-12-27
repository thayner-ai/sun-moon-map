// Playwright check for the 🌋 Volcanoes & plates layer. Usage: node test-volcanoes.js http://127.0.0.1:14294/ /path/to/shots
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const BASE=process.argv[2]||'http://127.0.0.1:14294/',OUT=process.argv[3]||'shots';
const fs=require('fs');fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  for(const vp of [{name:'phone',viewport:{width:412,height:915},deviceScaleFactor:2.625,isMobile:true,hasTouch:true},{name:'desk',viewport:{width:1400,height:900},deviceScaleFactor:1}]){
    const ctx=await br.newContext(vp),pg=await ctx.newPage(),errs=[];
    pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('pageerror',e=>errs.push(String(e)));const bad404=[];pg.on('response',r=>{if(r.status()>=400&&!/\/api\/aircraft/.test(r.url()))bad404.push(r.status()+' '+r.url())});
    await pg.goto(BASE+'index.html',{waitUntil:'load'});await pg.waitForTimeout(1500);
    ok(await pg.evaluate(()=>!window.__volc.VP.on&&!document.getElementById('vpOn').checked&&document.getElementById('vpMore').hidden),vp.name+': layer off by default');
    ok(await pg.evaluate(()=>window.__volc.VP.data===null),vp.name+': data not fetched while off');
    await pg.click('#proj [data-p="fe"]');await pg.waitForTimeout(300);
    const base=await pg.evaluate(async()=>{const b=[];let t=performance.now();for(let i=0;i<40;i++){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();b.push(n-t);t=n}b.sort((x,y)=>x-y);return b[20]});
    console.log(`INFO ${vp.name}: frame interval median with the layer off (Flat-Earth view) ${base.toFixed(1)} ms`);await pg.click('#proj [data-p="fit"]');
    await pg.click('#vpOn');await pg.waitForFunction(()=>window.__volc.VP.data,null,{timeout:15000});await pg.waitForTimeout(400);
    const n=await pg.evaluate(()=>({v:__volc.VP.data.v.length,s:__volc.VP.data.s.length,t:__volc.VP.data.trenches.length,g:__volc.VP.data.gps.length}));
    ok(n.v===1222&&n.s===5824&&n.t===15&&n.g===102,vp.name+': data counts '+JSON.stringify(n));
    // every view draws, with timing
    for(const p of ['fit','polar','fe','area','dist','flat']){
      await pg.click(`#proj [data-p="${p}"]`);await pg.waitForTimeout(250);
      const r=await pg.evaluate(async()=>{const V=__volc.VP,a=[];for(let i=0;i<20;i++){await new Promise(r=>requestAnimationFrame(r));a.push(V.ms)}a.sort((x,y)=>x-y);return {med:a[10],max:a[19],draws:V.draws}});
      ok(r.draws>0&&r.med<40,`${vp.name} ${p}: layer draw median ${r.med.toFixed(1)} ms, max ${r.max.toFixed(1)} ms`);
    }
    // all sub-layers on, frame timing with everything on, in the default view
    await pg.click('#proj [data-p="fe"]');await pg.check('#vpGps');await pg.check('#vpRng');await pg.waitForTimeout(300);
    const ft=await pg.evaluate(async()=>{const V=__volc.VP,a=[],b=[];let t=performance.now();for(let i=0;i<40;i++){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();b.push(n-t);t=n;a.push(V.ms)}a.sort((x,y)=>x-y);b.sort((x,y)=>x-y);return {layer:a[20],frame:b[20]}});
    ok(ft.layer<40,`${vp.name}: all sub-layers on, layer median ${ft.layer.toFixed(1)} ms, frame interval median ${ft.frame.toFixed(1)} ms`);
    await pg.screenshot({path:`${OUT}/${vp.name}-fe-all.png`,fullPage:false});
    // Sun fixed
    await pg.click('#frame [data-f="sun"]');await pg.waitForTimeout(300);await pg.screenshot({path:`${OUT}/${vp.name}-fe-sunfixed.png`});await pg.click('#frame [data-f="earth"]');
    // Rectangle + recency coloring
    await pg.click('#proj [data-p="flat"]');await pg.click('#vpRec');await pg.waitForTimeout(300);await pg.screenshot({path:`${OUT}/${vp.name}-flat-recency.png`});await pg.click('#vpSet');
    await pg.click('#proj [data-p="fit"]');await pg.uncheck('#vpRng');await pg.waitForTimeout(300);
    await (await pg.$('#c')).screenshot({path:`${OUT}/${vp.name}-fit-map.png`});
    // tap tool: identify Kilauea in the Best-fit view by tapping its screen spot
    await pg.click('#vpPick');
    const excl=await pg.evaluate(()=>__volc.VP.picking);ok(excl,vp.name+': identify on');
    const tapAt=async(lat,lon,zoom)=>{await pg.$eval('#c',e=>e.scrollIntoView({block:'center'}));await pg.waitForTimeout(200);
      if(zoom)await pg.evaluate(([la,lo,z])=>{const [x,y]=proj(la,lo);VZ.z=z;VZ.x=x-W/z/2;VZ.y=y-H/z/2;vzClamp();vzUI()},[lat,lon,zoom]);else await pg.evaluate(()=>{VZ.z=1;VZ.x=0;VZ.y=0;vzUI()});await pg.waitForTimeout(200);
      const p=await pg.evaluate(([la,lo])=>{const [x,y]=proj(la,lo),r=cv.getBoundingClientRect();return {x:r.left+(x-VZ.x)*VZ.z*r.width/W,y:r.top+(y-VZ.y)*VZ.z*r.height/H}},[lat,lon]);
      if(vp.isMobile)await pg.touchscreen.tap(p.x,p.y);else await pg.mouse.click(p.x,p.y);await pg.waitForTimeout(450);return pg.evaluate(()=>document.getElementById('vpRead').innerText)};
    let t=await tapAt(19.421,-155.287,6);ok(/Kilauea/.test(t)&&/Intraplate/.test(t)&&/GVP page/.test(t),vp.name+': tap Kilauea -> '+t.split('\n').find(l=>/Volcano/.test(l)));
    t=await tapAt(11.369,142.587);ok(/Mariana Trench/.test(t)&&/10,924/.test(t),vp.name+': tap Challenger Deep -> '+(t.split('\n').find(l=>/Published/.test(l))||t.slice(0,120)));
    await pg.check('#vpGps');t=await tapAt(22.126269,-159.664941);ok(/KOKB/.test(t)&&/mm\/yr/.test(t),vp.name+': tap GPS KOKB -> '+(t.split('\n').find(l=>/Velocity/.test(l))||t.slice(0,160)));
    await pg.screenshot({path:`${OUT}/${vp.name}-identify.png`});
    // exclusivity: Measure turns Identify off; Identify turns Measure off
    await pg.click('#meas');ok(await pg.evaluate(()=>!__volc.VP.picking&&meas.on),vp.name+': Measure turns Identify off');
    await pg.click('#vpPick');ok(await pg.evaluate(()=>__volc.VP.picking&&!meas.on),vp.name+': Identify turns Measure off');
    // exclusivity with live aircraft 📌 Pick a spot, both directions, with real taps (the local /api/aircraft 404 is expected)
    const press=async sel=>{const el=await pg.$(sel);await el.scrollIntoViewIfNeeded();if(vp.isMobile)await el.tap();else await el.click();await pg.waitForTimeout(200)};
    await press('#acOn');ok(await pg.evaluate(()=>__aircraft.AC.on),vp.name+': live aircraft on');
    await press('#acPick');ok(await pg.evaluate(()=>__aircraft.AC.picking&&!__volc.VP.picking),vp.name+': 📌 Pick a spot turns Identify off');
    await press('#vpPick');ok(await pg.evaluate(()=>__volc.VP.picking&&!__aircraft.AC.picking&&!document.getElementById('acPick').classList.contains('on')),vp.name+': Identify turns 📌 Pick a spot off');
    await press('#acPick');ok(await pg.evaluate(()=>__aircraft.AC.picking&&!__volc.VP.picking),vp.name+': 📌 again turns Identify off');
    await press('#vpPick');await press('#acOn');ok(await pg.evaluate(()=>!__aircraft.AC.on&&__volc.VP.picking),vp.name+': aircraft off, Identify back on');
    // exclusivity with magnetic 📍 Field at a point, both directions, plus 📌 ↔ 📍 while Identify is in play
    await press('#mgOn');ok(await pg.evaluate(()=>__magnetic.MG.on),vp.name+': magnetic layer on');
    await press('#mgPt');ok(await pg.evaluate(()=>__magnetic.MG.ptOn&&!__volc.VP.picking),vp.name+': 📍 Field at a point turns Identify off');
    await press('#vpPick');ok(await pg.evaluate(()=>__volc.VP.picking&&!__magnetic.MG.ptOn&&!document.getElementById('mgPt').classList.contains('on')),vp.name+': Identify turns 📍 Field at a point off');
    await press('#mgPt');ok(await pg.evaluate(()=>__magnetic.MG.ptOn&&!__volc.VP.picking),vp.name+': 📍 again turns Identify off');
    await press('#acOn');await press('#acPick');ok(await pg.evaluate(()=>__aircraft.AC.picking&&!__magnetic.MG.ptOn&&!__volc.VP.picking),vp.name+': 📌 turns 📍 off (Identify stays off)');
    await press('#mgPt');ok(await pg.evaluate(()=>__magnetic.MG.ptOn&&!__aircraft.AC.picking&&!__volc.VP.picking),vp.name+': 📍 turns 📌 off');
    await press('#vpPick');ok(await pg.evaluate(()=>__volc.VP.picking&&!__magnetic.MG.ptOn&&!__aircraft.AC.picking),vp.name+': Identify on, the other two off');
    await press('#acOn');await press('#mgOn');ok(await pg.evaluate(()=>!__aircraft.AC.on&&!__magnetic.MG.on&&__volc.VP.picking),vp.name+': aircraft and magnetic off, Identify still on');
    // zoom in, labels
    await pg.evaluate(()=>{VZ.z=3;VZ.x=W*0.3;VZ.y=H*0.3});await pg.waitForTimeout(400);await (await pg.$('#c')).screenshot({path:`${OUT}/${vp.name}-zoom3.png`});
    await pg.evaluate(()=>{VZ.z=1;VZ.x=0;VZ.y=0});
    // Route true: needs a route pick (flights)
    await pg.click('#vpPick');
    await pg.click('#fly');await pg.waitForTimeout(200);await pg.selectOption('#route',{index:1});await pg.click('#proj [data-p="route"]');await pg.waitForTimeout(500);
    ok(await pg.evaluate(()=>st.proj==='route'),vp.name+': Route true view on');
    const rd=await pg.evaluate(async()=>{const d0=__volc.VP.draws;for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));return __volc.VP.draws-d0});ok(rd>0,vp.name+': Route true draws');
    await (await pg.$('#c')).screenshot({path:`${OUT}/${vp.name}-route.png`});
    await pg.click('#fly');await pg.click('#proj [data-p="fit"]');
    // Globe texture
    await pg.click('#gview [data-g="globe"]');await pg.waitForTimeout(3500);
    const gd=await pg.evaluate(()=>__globe.G&&__globe.G.mode);ok(gd==='globe',vp.name+': globe open');
    await pg.screenshot({path:`${OUT}/${vp.name}-globe.png`});
    // globe tap via the hook: identify at Etna
    await pg.click('#vpPick');
    await pg.evaluate(()=>{__globe.G.lat0=37.7;__globe.G.lon0=15;__globe.G.dlon=0});await pg.waitForTimeout(800);
    await pg.$eval('.stage',e=>e.scrollIntoView({block:'start'}));await pg.waitForTimeout(400);
    const gt=await pg.evaluate(()=>{const s=__globe.screen(37.748,14.999);return s});
    if(vp.isMobile)await pg.touchscreen.tap(gt.x,gt.y);else await pg.mouse.click(gt.x,gt.y);await pg.waitForTimeout(500);
    t=await pg.evaluate(()=>document.getElementById('vpRead').innerText);const gsel=await pg.evaluate(()=>__volc.VP.selH||'');ok(/Etna|Plate boundary|Volcano<\/span>/.test(gsel),vp.name+': globe tap -> '+gsel.replace(/<[^>]+>/g,' ').slice(0,100));
    await pg.click('#gview [data-g="globe"]');await pg.waitForTimeout(400);await pg.click('#vpPick');
    // the test card
    await pg.click('#vpTest summary');await pg.waitForTimeout(1200);
    const ch=await pg.evaluate(()=>({ck:__volc.VP.check,real:__volc.VP.data.ring.real_fl,txt:document.getElementById('vpTestBody').innerText.slice(0,200)}));
    ok(ch.ck&&ch.ck.cnt.join()===ch.real.join(),`${vp.name}: in-browser flat recheck ${ch.ck&&ch.ck.cnt} = build ${ch.real} (${ch.ck&&ch.ck.ms.toFixed(0)} ms)`);
    await pg.click('#vpInfo summary');await pg.waitForTimeout(300);
    const box=await pg.$('#vpBox');await box.screenshot({path:`${OUT}/${vp.name}-card.png`});
    // overflow: no horizontal page overflow
    const ov=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,wide:[...document.querySelectorAll('#vpBox *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>document.documentElement.clientWidth+1&&!e.closest('.tw')}).map(e=>e.tagName+'#'+e.id).slice(0,5)}));
    ok(ov.sw<=ov.cw&&!ov.wide.length,`${vp.name}: no overflow (scrollWidth ${ov.sw}, clientWidth ${ov.cw}) ${ov.wide.join(' ')}`);
    // layer off clears
    await pg.click('#vpOn');ok(await pg.evaluate(()=>!__volc.VP.on&&!__volc.VP.picking),vp.name+': layer off again');
    {const e2=errs.filter(x=>!/api\/aircraft|404|Failed to load resource/.test(x));ok(e2.length===0&&!bad404.length,vp.name+': console errors: '+(e2.concat(bad404).join(' | ')||'none')+(errs.length>e2.length?` (ignored ${errs.length-e2.length} local /api/aircraft 404)`:''))}
    await ctx.close();
  }
  await br.close();console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
