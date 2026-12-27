// Playwright UI test for dome-light.html: phone (412x915, DPR 2.625, touch) and desktop (1400x900).
// Usage: node tools/dome-light/ui-test.js [port]   Screenshots go to shots/ (untracked).
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const port=process.argv[2]||14394,url=`http://localhost:${port}/dome-light.html`,shots=__dirname+'/../../shots/';
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'});let fails=0,pass=0;const ok=(c,m)=>{if(c)pass++;else{fails++;console.log('FAIL',m)}};
for(const vp of [{name:'phone',viewport:{width:412,height:915},deviceScaleFactor:2.625,isMobile:true,hasTouch:true},{name:'desktop',viewport:{width:1400,height:900}}]){
  const ctx=await br.newContext(vp),pg=await ctx.newPage(),errs=[];pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto(url,{waitUntil:'networkidle'});await pg.waitForFunction(()=>{const s=window.__dome.SC();return s.refr&&s.snow&&s.refl&&s.black},null,{timeout:180000});
  const ov=async()=>pg.evaluate(()=>{const w=document.documentElement.clientWidth,bad=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.width&&r.right>w+1&&!e.closest('.tw,.math'))bad.push(e.tagName+'.'+e.className+' '+Math.round(r.right))}return {sw:document.documentElement.scrollWidth,w,bad:bad.slice(0,5)}});
  let o=await ov();ok(o.sw<=o.w,`${vp.name} overflow ${JSON.stringify(o)}`);
  await pg.screenshot({path:shots+`dome-${vp.name}-top.png`});
  await pg.locator('#c3').screenshot({path:shots+`dome-${vp.name}-map-none.png`});
  // every control
  const click=async sel=>{await pg.locator(sel).scrollIntoViewIfNeeded();if(vp.hasTouch)await pg.locator(sel).tap();else await pg.locator(sel).click()};
  // Reflected Sun and Black sun controls
  await click('#mseg button[data-m=refl]');ok(await pg.evaluate(()=>window.__dome.M.mode==='refl'&&!document.getElementById('pRefl').hidden),'refl panel');
  for(const p of ['above','below','apex']){await click(`#rpseg button[data-p=${p}]`);ok(await pg.evaluate(p=>window.__dome.M.rPlace===p,p),'place '+p)}
  await pg.locator('#rF').fill('0.5');await pg.locator('#rF').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.M.rF===0.5),'rF');
  await pg.locator('#rR').fill('0.6');await pg.locator('#rR').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.M.rR===0.6),'rR');
  await click('#rHide');ok(await pg.evaluate(()=>window.__dome.M.rHide===false),'rHide off');await click('#rHide');
  await pg.locator('#rH').fill('9000');await pg.locator('#rH').dispatchEvent('change');ok(await pg.evaluate(()=>window.__dome.M.rH===9000),'rH');
  // responsiveness while the worker scores: a tap must change state within 400 ms
  {await pg.locator('#mseg button[data-m=black]').scrollIntoViewIfNeeded();const t=Date.now();if(vp.hasTouch)await pg.locator('#mseg button[data-m=black]').tap();else await pg.locator('#mseg button[data-m=black]').click(); // timed from the tap: scrolling there is the test's own stepawait pg.waitForFunction(()=>window.__dome.M.mode==='black'&&!document.getElementById('pBlack').hidden,null,{timeout:2000});ok(Date.now()-t<1500,`${vp.name} responsive ${Date.now()-t} ms`);
   const lag=await pg.evaluate(()=>new Promise(r=>{const t0=performance.now();setTimeout(()=>r(performance.now()-t0),0)}));ok(lag<400,`main-thread lag ${lag}`)}
  for(const b of ['low','fit','near']){await click(`#bleseg button[data-b=${b}]`);ok(await pg.evaluate(b=>window.__dome.M.bLE===b,b),'ble '+b)}
  await pg.locator('#bQ').fill('0.2');await pg.locator('#bQ').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.M.bQ===0.2),'bQ');
  await pg.locator('#bR').fill('7000');await pg.locator('#bR').dispatchEvent('change');ok(await pg.evaluate(()=>window.__dome.M.bR===7000),'bR');
  await click('#bFit');ok(await pg.evaluate(()=>Math.abs(window.__dome.M.bR-8050)<1),'bFit');await pg.locator('#bQ').fill('0.05');await pg.locator('#bQ').dispatchEvent('input');
  ok((await pg.locator('#leM').textContent()).includes('Penumbra it then casts'),'eclipse text');ok((await pg.locator('#seM').textContent()).includes('Luxor'),'solar text');
  for(const m of ['mirror','snow','refr','none']){await click(`#mseg button[data-m=${m}]`);ok(await pg.evaluate(m=>window.__dome.M.mode===m,m),`${vp.name} mode ${m}`)}
  await click('#mseg button[data-m=mirror]');await pg.locator('#R').fill('0.5');await pg.locator('#R').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.M.R===0.5),'R');
  await click('#eseg button[data-e=iso]');ok(await pg.evaluate(()=>window.__dome.M.emit==='iso'),'iso');
  await pg.waitForTimeout(1500);await pg.locator('#c3').screenshot({path:shots+`dome-${vp.name}-map-mirror-iso.png`});await pg.locator('#c2').screenshot({path:shots+`dome-${vp.name}-side-mirror-iso.png`});
  await click('#eseg button[data-e=cone]');await click('#mseg button[data-m=snow]');
  await pg.selectOption('#inside','water');await pg.selectOption('#shell','ice');await pg.selectOption('#outside','water');await pg.locator('#tS').fill('5');await pg.locator('#tS').dispatchEvent('change');
  ok(await pg.evaluate(()=>{const M=window.__dome.M;return M.inside==='water'&&M.shell==='ice'&&M.outside==='water'&&M.tShell===5}),'snow selects');
  ok((await pg.locator('#snowM').textContent()).includes('Inner face also reflects totally'),'ice inner TIR text');
  await pg.selectOption('#shell','glass');await pg.selectOption('#outside','vac');
  await click('#gseg button[data-g="0.294"]');ok(await pg.evaluate(()=>window.__dome.M.albedo===0.294),'albedo');
  await pg.waitForTimeout(1500);await pg.locator('#c2').screenshot({path:shots+`dome-${vp.name}-side-snow.png`});await pg.locator('#c3').screenshot({path:shots+`dome-${vp.name}-map-snow.png`});
  await click('#vseg button[data-v=ind]');ok(await pg.evaluate(()=>window.__dome.st.view==='ind'),'view ind');await pg.waitForTimeout(400);await pg.locator('#top').screenshot({path:shots+`dome-${vp.name}-map-snow-returned.png`});
  await click('#vseg button[data-v=all]');
  await click('#mseg button[data-m=refr]');await click('#kseg button[data-k="0.5"]');ok(await pg.evaluate(()=>window.__dome.M.k===0.5),'k 0.5');
  await pg.locator('#k').fill('-20');await pg.locator('#k').dispatchEvent('change');await pg.locator('#hL').fill('30');await pg.locator('#hL').dispatchEvent('change');ok(await pg.evaluate(()=>window.__dome.M.k===-20&&window.__dome.M.hL===30),'k custom');
  await click('#hLauto');ok(await pg.evaluate(()=>window.__dome.M.hL===null),'hL auto');
  await click('#hseg button[data-h="3295"]');ok(await pg.evaluate(()=>window.__dome.M.H===3295),'H 3295');
  await pg.locator('#H').fill('4000');await pg.locator('#H').dispatchEvent('change');ok(await pg.evaluate(()=>window.__dome.M.H===4000),'H custom');
  await click('#alApp');ok(await pg.evaluate(()=>Math.abs(window.__dome.M.alpha-Math.atan(8794/4000)*180/Math.PI)<1e-9),'alpha app');
  await pg.locator('#al').fill('50');await pg.locator('#al').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.M.alpha===50),'alpha slider');
  await pg.locator('#dS').fill('100');await pg.locator('#dS').dispatchEvent('change');ok(await pg.evaluate(()=>window.__dome.M.rSun===50),'dS');
  await pg.locator('#dcN').fill('8000');await pg.locator('#dcN').dispatchEvent('change');ok(await pg.evaluate(()=>window.__dome.M.domeC===8000),'dome num');
  await pg.locator('#dc').fill('20000');await pg.locator('#dc').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.M.domeC===20000),'dome slider');
  await click('#dcHemi');ok(await pg.evaluate(()=>Math.abs(window.__dome.M.domeC-12436.2)<0.01),'hemi');
  await click('#dseg button[data-d=mar]');ok(await pg.evaluate(()=>new Date(window.__dome.st.day).toISOString().startsWith('2027-03-20')),'equinox preset');
  await pg.locator('#tm').fill('900');await pg.locator('#tm').dispatchEvent('input');ok(await pg.evaluate(()=>window.__dome.st.min===900),'time slider');
  await pg.locator('#dt').fill('2026-06-21');await pg.locator('#dt').dispatchEvent('change');ok(await pg.evaluate(()=>new Date(window.__dome.st.day).toISOString().startsWith('2026-06-21')),'date');
  await click('#now');
  await pg.selectOption('#town','Sydney');ok(await pg.evaluate(()=>window.__dome.st.town==='Sydney'),'town');
  // tap the map
  const bb=await pg.locator('#top').boundingBox();await pg.locator('#top').scrollIntoViewIfNeeded();const bb2=await pg.locator('#top').boundingBox();
  if(vp.hasTouch)await pg.touchscreen.tap(bb2.x+bb2.width*0.7,bb2.y+bb2.height*0.4);else await pg.mouse.click(bb2.x+bb2.width*0.7,bb2.y+bb2.height*0.4);
  ok(await pg.evaluate(()=>window.__dome.st.town==='tap'),'tap map');
  // back to defaults for the score screenshots
  await click('#hseg button[data-h="3000"]');await pg.locator('#dS').fill('32');await pg.locator('#dS').dispatchEvent('change');await click('#alApp');await click('#mseg button[data-m=snow]');await pg.selectOption('#inside','water');await pg.selectOption('#inside','air');
  await click('#dseg button[data-d=dec]');await pg.selectOption('#town','New York');
  await pg.waitForTimeout(1500);await pg.waitForFunction(()=>document.getElementById('scS').textContent.startsWith('Scored'),null,{timeout:180000});
  await click('#tests button.chip[data-t=T2][data-k=none]');ok(!(await pg.locator('#mx-T2').isHidden()),'chip opens');
  await pg.locator('#c4').screenshot({path:shots+`dome-${vp.name}-town.png`});await pg.locator('#c5').screenshot({path:shots+`dome-${vp.name}-score.png`});
  for(const id of ['c7','c8','c9','c10']){await click(`#${id}>summary`)}ok(await pg.evaluate(()=>document.getElementById('c10').open),'details open');
  ok(await pg.evaluate(()=>document.querySelectorAll('#tests .test').length===10&&!!document.querySelector('a[href="evidence.html#t11"]')),'ten tests + evidence link');
  o=await ov();ok(o.sw<=o.w,`${vp.name} overflow end ${JSON.stringify(o)}`);
  ok(errs.length===0,`${vp.name} console errors: ${errs.join(' | ')}`);
  await pg.screenshot({path:shots+`dome-${vp.name}-full.png`,fullPage:true});
  await ctx.close()}
await br.close();console.log(`pass ${pass}, fail ${fails}`);process.exit(fails?1:0)})();
