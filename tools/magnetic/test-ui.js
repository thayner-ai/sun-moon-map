// Browser checks for the 🧲 Magnetic field layer. Needs a local server on the repo root:
//   python3 -m http.server 13994 --bind 127.0.0.1   then   node tools/magnetic/test-ui.js [http://127.0.0.1:13994/] [shots dir]
// Phone 412×915 (DPR 2.625, touch) and desktop 1400×900: no console errors or page overflow, layer off by default, every view draws
// (pixels change when the layer is on), the tap readout matches NOAA's WMM2025 test values, contours are not rebuilt every frame, frame times.
const {chromium}=require(process.env.PW||'/opt/npm-tools/node_modules/playwright');
const URL_=process.argv[2]||'http://127.0.0.1:13994/',SHOTS=process.argv[3]||require('path').join(__dirname,'../../shots');
require('fs').mkdirSync(SHOTS,{recursive:true});
// NOAA WMM2025_TEST_VALUES.txt, height 0 rows: t, lat, lon, H, F, I, D
const TV=[[2025.0,80,0,6523.2,55178.5,83.21,1.28],[2025.0,0,120,39677.9,41064.3,-14.93,-0.16],[2025.0,-80,240,16898.1,54698.2,-72.00,68.78],
  [2027.5,80,0,6507.5,55253.9,83.24,2.59],[2027.5,0,120,39702.0,41036.9,-14.65,-0.24],[2027.5,-80,240,16908.3,54474.2,-71.92,68.49]];
const VIEWS=[['fit','earth'],['dist','earth'],['polar','earth'],['fe','earth'],['area','earth'],['flat','earth'],['fit','sun'],['polar','sun'],['flat','sun'],['route','earth']];
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  for(const [tag,opt] of [['phone',{viewport:{width:412,height:915},deviceScaleFactor:2.625,isMobile:true,hasTouch:true}],['desktop',{viewport:{width:1400,height:900}}]]){
    const ctx=await br.newContext(opt),pg=await ctx.newPage(),errs=[];
    pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('pageerror',e=>errs.push(String(e)));
    await pg.goto(URL_+'index.html',{waitUntil:'load'});await pg.waitForTimeout(1200);
    const off=await pg.evaluate(()=>({chk:document.getElementById('mgOn').checked,on:window.__magnetic.MG.on,hid:document.getElementById('mgMore').hidden}));
    ok(!off.chk&&!off.on&&off.hid,`${tag}: layer off by default`);
    // freeze the clock at 2026-12-26 18:00 UTC
    await pg.evaluate(()=>{document.getElementById('play').click();st.playing=false;st.t=Date.UTC(2026,11,26,18)});
    const snap=()=>pg.evaluate(()=>{const c=document.getElementById('c'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;return Array.from(d.filter((_,i)=>i%16===0))});
    const frames=n=>pg.evaluate(n=>new Promise(r=>{let k=0;const f=()=>{if(++k>=n)r();else requestAnimationFrame(f)};requestAnimationFrame(f)}),n);
    const setView=async(p,f)=>{
      if(p==='route'){await pg.evaluate(()=>{if(!fly.on)document.getElementById('fly').click();const s=document.getElementById('route');s.value=s.options[1].value;s.dispatchEvent(new Event('change'));if(meas.on)document.getElementById('meas').click()})}
      await pg.evaluate(([p,f])=>{document.querySelector(`#proj [data-p="${p}"]`).click();document.querySelector(`#frame [data-f="${f}"]`).click()},[p,f]);await frames(4)};
    for(const [p,f] of VIEWS){
      await setView(p,f);
      await pg.evaluate(()=>{const b=document.getElementById('mgOn');if(b.checked){b.click()}});await frames(3);const a=await snap();
      await pg.evaluate(()=>{const b=document.getElementById('mgOn');if(!b.checked)b.click();for(const id of ['mgStr','mgNdl'])if(!document.getElementById(id).checked)document.getElementById(id).click()});await frames(3);const b=await snap();
      let d=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>8)d++;
      const v=await pg.evaluate(()=>st.proj);ok(v===p&&d>a.length*0.003,`${tag} ${p}/${f}: layer draws (${(d/a.length*100).toFixed(2)}% of samples change)`);
      await pg.locator('#c').screenshot({path:`${SHOTS}/mag-${tag}-${p}-${f}.png`});
    }
    if(await pg.evaluate(()=>fly.on))await pg.evaluate(()=>document.getElementById('fly').click());
    // zoom (map-only pinch zoom state) and the 🌐 Globe texture
    await setView('fit','earth');
    const r0=await pg.evaluate(()=>window.__magnetic.MG.renders);
    await pg.evaluate(()=>{VZ.z=3;VZ.x=300;VZ.y=80});await frames(3);await pg.locator('#c').screenshot({path:`${SHOTS}/mag-${tag}-fit-zoom3.png`});
    const zl=await pg.evaluate(()=>[window.__magnetic.MG.renders,Object.keys(window.__magnetic.MG.paths).length,[...window.__magnetic.MG.paths.keys()].some(k=>k.endsWith('|f'))]);ok(zl[0]>r0&&zl[2],`${tag} zoom 3×: layer re-rendered with the fine lines (renders ${r0} -> ${zl[0]})`);
    await pg.evaluate(()=>{VZ.z=1;VZ.x=0;VZ.y=0});
    await pg.evaluate(()=>document.querySelector('#gview [data-g="globe"]').click());await pg.waitForTimeout(2500);await frames(5);
    const gl=await pg.evaluate(()=>{const k=[...window.__magnetic.MG.paths.keys()];return k.some(x=>x.startsWith('flat|1000|500|'))});
    ok(gl,`${tag} 🌐 Globe: texture drawn with the layer's paths`);
    await pg.screenshot({path:`${SHOTS}/mag-${tag}-globe.png`});
    await pg.evaluate(()=>document.querySelector('#gview [data-g="globe"]').click());await frames(3);
    // contours are cached: no rebuild across frames or small time steps; rebuild after > 1 month
    const b0=await pg.evaluate(()=>window.__magnetic.MG.builds);await frames(30);
    await pg.evaluate(()=>{st.t+=10*86400000});await frames(5);const b1=await pg.evaluate(()=>window.__magnetic.MG.builds);
    ok(b1===b0,`${tag}: no contour rebuild over 35 frames and +10 days (builds ${b0} -> ${b1})`);
    await pg.evaluate(()=>{st.t+=40*86400000});await frames(3);const b2=await pg.evaluate(()=>window.__magnetic.MG.builds);ok(b2===b1+1,`${tag}: one rebuild after +50 days (builds ${b2})`);
    const ms=await pg.evaluate(()=>({...window.__magnetic.MG.ms}));console.log(`info ${tag}: grid ${ms.grid.toFixed(0)} ms, contours ${ms.contour.toFixed(0)} ms, layer draw ${ms.draw.toFixed(1)} ms`);
    // frame time: draw() then getImageData(0,0,1,1), which waits for the canvas to finish drawing (median of 25), layer off / default / all sub-layers;
    // Best-fit Earth-fixed (still) and Pole Sun-fixed with the clock stepping 10 min a frame (the view turns every frame)
    const T={};
    for(const [p,f] of [['fit','earth'],['polar','sun']]){await setView(p,f);
      for(const [cfg,fl] of [['off',null],['default',{dec:1,dip:0,str:0,ndl:0,zones:1,poles:1}],['all',{dec:1,dip:1,str:1,ndl:1,zones:1,poles:1}]]){
        T[`${p}/${f} ${cfg}`]=await pg.evaluate(([fl,rot])=>{const M=window.__magnetic.MG;M.on=!!fl;if(fl){for(const k in fl)M[k]=!!fl[k];M.labs.clear()}
          const c=document.getElementById('c'),g=c.getContext('2d'),v=[];for(let i=0;i<30;i++){if(rot)st.t+=600000;const t0=performance.now();draw();g.getImageData(0,0,1,1);if(i>=5)v.push(performance.now()-t0)}
          v.sort((a,b)=>a-b);return v[12]},[fl,f==='sun'])}
      await pg.evaluate(()=>{const M=window.__magnetic.MG;M.on=document.getElementById('mgOn').checked;for(const [k,id] of [['dec','mgDec'],['dip','mgDip'],['str','mgStr'],['ndl','mgNdl'],['zones','mgZon'],['poles','mgPol']])M[k]=document.getElementById(id).checked;M.labs.clear();st.t=Date.UTC(2026,11,26,18)});
    }
    for(const k in T)console.log(`time ${tag} ${k}: ${T[k].toFixed(1)} ms`);
    // readout = NOAA test values (point set exactly), then a real tap
    await setView('fit','earth');
    for(const [t,la,lo,H,F,I,D] of TV){
      const r=await pg.evaluate(([t,la,lo])=>{const M=window.__magnetic;const y=Math.floor(t),ms=Date.UTC(y,0,1)+(t-y)*(Date.UTC(y+1,0,1)-Date.UTC(y,0,1));st.t=ms;
        M.MG.pt={lat:la,lon:lo>180?lo-360:lo};M.MG.lastUI=0;M.readout();return document.getElementById('mgRead').innerText},[t,la,lo]);
      const num=re=>{const m=r.match(re);return m?parseFloat(m[1].replace(/,/g,'').replace('−','-')):NaN};
      const gD=num(/Declination D\s+([\d.]+)°/)*(/°\s*W:/.test(r.split('\n').find(l=>l.includes('Declination'))||'')?-1:1),gI=num(/dip\)\s+([+−-][\d.]+)°/),gH=num(/Horizontal H\s+([\d,.]+) nT/),gF=num(/total F\s+([\d,.]+) nT/);
      ok(Math.abs(gD-D)<0.006&&Math.abs(gI-I)<0.006&&Math.abs(gH-H)<0.06&&Math.abs(gF-F)<0.06,`${tag} readout ${t} ${la},${lo}: D ${gD} (${D}), I ${gI} (${I}), H ${gH} (${H}), F ${gF} (${F})`);
    }
    await pg.evaluate(()=>{st.t=Date.UTC(2026,11,26,18)});
    await pg.evaluate(()=>document.getElementById('mgPt').click());
    const tp=await pg.evaluate(()=>{const [x,y]=proj(40.015,-105.27),r=document.getElementById('c').getBoundingClientRect();return {x:r.left+(x-VZ.x)*VZ.z*r.width/W,y:r.top+(y-VZ.y)*VZ.z*r.height/H,paused:st.playing}});
    await pg.evaluate(()=>window.scrollTo(0,0));const tp2=await pg.evaluate(()=>{const [x,y]=proj(40.015,-105.27),r=document.getElementById('c').getBoundingClientRect();return {x:r.left+(x-VZ.x)*VZ.z*r.width/W,y:r.top+(y-VZ.y)*VZ.z*r.height/H}});
    await pg.evaluate(()=>{window.__magnetic.MG.pt=null});
    for(let k=0;k<3;k++){if(opt.hasTouch)await pg.touchscreen.tap(tp2.x,tp2.y);else await pg.mouse.click(tp2.x,tp2.y);await pg.waitForTimeout(600); // retried: a slow tap on a loaded machine can be read as a press
      if(await pg.evaluate(()=>!!window.__magnetic.MG.pt))break;console.log('info tap not registered, retrying')}
    const tap=await pg.evaluate(()=>{const M=window.__magnetic,q=M.MG.pt;if(!q)return null;const e=M.wmmAt(q.lat,q.lon,0,M.mT());return {q,e,txt:document.getElementById('mgRead').innerText,playing:st.playing}});
    ok(tap&&Math.abs(tap.q.lat-40.015)<1.5&&Math.abs(tap.q.lon+105.27)<1.5&&tap.txt.includes(Math.abs(tap.e.D).toFixed(2)+'° '+(tap.e.D>=0?'E':'W')),`${tag} tap near Boulder: ${tap&&tap.q.lat.toFixed(2)}, ${tap&&tap.q.lon.toFixed(2)} -> ${tap&&tap.txt.split('\n')[1]}`);
    await pg.locator('#mgBox').screenshot({path:`${SHOTS}/mag-${tag}-readout.png`});
    // exclusivity: measuring turns the magnetic tap tool off, and vice versa
    await pg.evaluate(()=>document.getElementById('meas').click());const ex1=await pg.evaluate(()=>({mg:window.__magnetic.MG.ptOn,me:meas.on}));
    await pg.evaluate(()=>document.getElementById('mgPt').click());const ex2=await pg.evaluate(()=>({mg:window.__magnetic.MG.ptOn,me:meas.on}));
    ok(!ex1.mg&&ex1.me&&ex2.mg&&!ex2.me,`${tag}: one tap tool at a time (📏 Measure ↔ 📍 Field at a point)`);
    await pg.evaluate(()=>{document.getElementById('srOn').click();document.getElementById('srPick').click()});const ex3=await pg.evaluate(()=>({mg:window.__magnetic.MG.ptOn,sr:window.__schumann.SR.picking}));
    await pg.evaluate(()=>document.getElementById('mgPt').click());const ex4=await pg.evaluate(()=>({mg:window.__magnetic.MG.ptOn,sr:window.__schumann.SR.picking}));
    ok(!ex3.mg&&ex3.sr&&ex4.mg&&!ex4.sr,`${tag}: one tap tool at a time (〰 Pick a source ↔ 📍 Field at a point)`);
    await pg.evaluate(()=>{document.getElementById('mgPt').click();document.getElementById('srOn').click()});
    // ✈ live aircraft: 📌 Pick a spot and 📍 Field at a point, both directions, with real taps on the map
    const tapAt=async(la,lo)=>{await pg.evaluate(()=>window.scrollTo(0,0));const q=await pg.evaluate(([la,lo])=>{const [x,y]=proj(la,lo),r=document.getElementById('c').getBoundingClientRect();return {x:r.left+(x-VZ.x)*VZ.z*r.width/W,y:r.top+(y-VZ.y)*VZ.z*r.height/H}},[la,lo]);
      if(opt.hasTouch)await pg.touchscreen.tap(q.x,q.y);else await pg.mouse.click(q.x,q.y);await pg.waitForTimeout(600)};
    const st2=()=>pg.evaluate(()=>{const A=window.__aircraft.AC,M=window.__magnetic.MG;return {acp:A.picking,pick:A.pick&&[+A.pick.lat.toFixed(1),+A.pick.lon.toFixed(1)],mg:M.ptOn,pt:M.pt&&[+M.pt.lat.toFixed(1),+M.pt.lon.toFixed(1)],acBtn:document.getElementById('acPick').textContent}});
    await pg.evaluate(()=>{const b=document.getElementById('acOn');if(!b.checked)b.click();window.__magnetic.MG.pt=null});await pg.waitForTimeout(800);
    await pg.evaluate(()=>document.getElementById('mgPt').click());await pg.evaluate(()=>document.getElementById('acPick').click());const a1=await st2();
    await tapAt(45,-110);const a2=await st2();
    ok(a1.acp&&!a1.mg&&a2.pick&&Math.abs(a2.pick[0]-45)<2&&!a2.pt,`${tag}: 📍 Field at a point then 📌 Pick a spot: aircraft pick armed alone, real tap picks the spot (${JSON.stringify(a2.pick)}), no field point`);
    await pg.evaluate(()=>document.getElementById('acPick').click());const a3=await st2();
    await pg.evaluate(()=>document.getElementById('mgPt').click());const a4=await st2();await tapAt(30,-90);const a5=await st2();
    ok(a3.acp&&!a3.mg&&!a4.acp&&a4.mg&&/Pick a spot/.test(a4.acBtn)&&a5.pt&&Math.abs(a5.pt[0]-30)<2&&JSON.stringify(a5.pick)===JSON.stringify(a2.pick)&&!a5.acp,
      `${tag}: 📌 Pick a spot then 📍 Field at a point: aircraft pick disarmed, real tap reads the field (${JSON.stringify(a5.pt)}), aircraft spot unchanged`);
    await pg.evaluate(()=>{document.getElementById('mgPt').click();document.getElementById('acOn').click()});
    // dates outside 2025.0-2030.0 are clamped, with a note
    for(const [y,want] of [[2024.5,2025],[2031.2,2030]]){const r=await pg.evaluate(y=>{const yy=Math.floor(y);st.t=Date.UTC(yy,0,1)+(y-yy)*365.25*86400000;return new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__magnetic.MG.lastUI=0;
      for(const pl of PLUGINS)if(pl.name==='magnetic')pl.info();res({t:window.__magnetic.MG.G.t,note:document.getElementById('mgNote').innerText})})))},y);
      ok(r.t===want&&/outside WMM2025/.test(r.note),`${tag} map date ${y}: model clamped to ${r.t}, note shown`)}
    await pg.evaluate(()=>{st.t=Date.UTC(2026,11,26,18)});
    // About card + overflow
    await pg.evaluate(()=>{document.getElementById('mgInfo').open=true});await pg.waitForTimeout(400);
    const ab=await pg.evaluate(()=>document.getElementById('mgNums').innerText);ok(/dip pole/.test(ab)&&/km/.test(ab),`${tag}: About card numbers: ${ab.slice(0,160).replace(/\n/g,' ')}…`);
    await pg.locator('#mgBox').screenshot({path:`${SHOTS}/mag-${tag}-about.png`});
    const ov=await pg.evaluate(()=>{const de=document.documentElement,bad=[];for(const el of document.querySelectorAll('#mgBox *')){const r=el.getBoundingClientRect();if(r.right>de.clientWidth+1)bad.push(el.id||el.tagName)}return {sw:de.scrollWidth,cw:de.clientWidth,bad:bad.slice(0,5)}});
    ok(ov.sw<=ov.cw&&!ov.bad.length,`${tag}: no horizontal overflow (scrollWidth ${ov.sw}, clientWidth ${ov.cw}${ov.bad.length?', '+ov.bad:''})`);
    ok(!errs.length,`${tag}: no console errors${errs.length?': '+errs.slice(0,3).join(' | '):''}`);
    await ctx.close();
  }
  await br.close();console.log(fails?`FAILED (${fails})`:'PASS');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
