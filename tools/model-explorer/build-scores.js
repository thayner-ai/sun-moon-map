#!/usr/bin/env node
/* Builds data/model-scores.json for model-explorer.html from the pages that hold the verdicts.
   Run: node tools/model-explorer/build-scores.js
   Nothing here decides a verdict. Each one is read from a page on main:
   - evidence.html: the page's own TESTS data and its own verdict() rule (run as-is in a sandbox)
   - flight-instruments.html: the summary chips of sections s1-s4
   - faa-charts.html: the "Score (Evidence Test 16)" card
   - earth-generator.html: the cavity table rule (±10%, plus the tolerance sweep), run with the page's own constants and code
   - alt-maps.html: the proof rows, each tagged "matches (by construction)" by the page
   Pages on unmerged branches (dome-light) are scored live by the explorer once their files are on the site. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const strip=s=>String(s).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();

// ---------- evidence.html ----------
const ev=read('evidence.html');
const a=ev.indexOf("const SRC_OBS="),b=ev.indexOf('// ---- render');
const r0=ev.indexOf('function flightItems'),r1=ev.indexOf('function render(');
if(a<0||b<0||r0<0||r1<0)throw new Error('evidence.html layout changed: cannot find TESTS or verdict()');
const code=ev.slice(a,b)+'\n'+ev.slice(r0,r1)+'\nthis.TESTS=TESTS;this.verdict=verdict;this.counts=counts;this.flightItems=flightItems;this.S=S;this.fc=fc;this.SRC_TAB=SRC_TAB;';
const box={};vm.createContext(box);vm.runInContext(code,box);
const tests=box.TESTS.map(t=>{const items=t.flights?box.flightItems(t):t.items;
  const one=k=>({all:box.verdict(items,k,false),direct:box.verdict(items,k,true),items:box.counts(items,k,false)});
  return {n:t.n,title:t.title,pending:!!t.pending,f:one('f'),g:one('g')}});

// ---------- flight-instruments.html ----------
const fi=read('flight-instruments.html');const fiRows=[];
for(const m of fi.matchAll(/<details id="(s\d)"><summary>.*?<h2>(.*?)<\/h2>.*?<div class="chips">(.*?)<\/div><\/summary>/g)){
  const chips=[...m[3].matchAll(/<span class="chip c-(\w+)">(.*?)<\/span>/g)].map(x=>strip(x[2]));
  const v={f:null,g:null};for(const c of chips){if(/^Flat /.test(c))v.f=/Match/.test(c)?'ok':'bad';if(/^Globe /.test(c))v.g=/Match/.test(c)?'ok':'bad';if(c==='Not scorable'){v.f=v.g='ns'}}
  if(chips.some(c=>/^Scored in Test/.test(c)))continue; // counted in Evidence already
  fiRows.push({id:m[1],title:strip(m[2]),chips,f:v.f,g:v.g})}

// ---------- faa-charts.html ----------
const fa=read('faa-charts.html');const fm=fa.match(/<h2>Score \(Evidence Test 16\)<\/h2>\s*<p>(.*?)<\/p>\s*<p class="note">(.*?)<\/p>/s);
if(!fm)throw new Error('faa-charts.html score card not found');
const faa={scored:strip(fm[1]),f:/Flat Match/.test(fm[1])?'ok':/Flat Miss/.test(fm[1])?'bad':null,g:/Globe Match/.test(fm[1])?'ok':/Globe Miss/.test(fm[1])?'bad':null,notScorable:strip(fm[2]).replace(/See Test 16 →/,'').trim()};

// ---------- earth-generator.html cavity checks ----------
const eg=read('earth-generator.html');
const c0=eg.indexOf('const FE_MI=69.09'),c1=eg.indexOf(';',eg.indexOf('EPS0=',c0));
const k0=eg.indexOf('const MEAS=[7.8'),k0e=eg.indexOf('\n',k0);
const j0=eg.indexOf('const JZ='),j1=eg.indexOf('const chip=',j0);
if(c0<0||k0<0||j0<0)throw new Error('earth-generator.html layout changed');
const egCode=eg.slice(c0,c1+1)+'\n'+eg.slice(k0,k0e)+'\n'+eg.slice(j0,j1)+'\nthis.MODELS=MODELS;this.MEAS=MEAS;this.MEAS2=MEAS2;this.ratDev=ratDev;this.scaleFit=scaleFit;';
const eb={};vm.createContext(eb);vm.runInContext(egCode,eb);
const cav=eb.MODELS.map(([name,F,modes],k)=>{const d1=eb.ratDev(F,eb.MEAS),d2=eb.ratDev(F,eb.MEAS2),mx=Math.max(...d1.map(Math.abs));
  const cond=k===4; // the page marks the open-rim m = 0 series Conditional (only if m != 0 modes are suppressed)
  const v=(ok)=>cond&&ok?'cond':ok?'ok':'bad';
  return {name,modes,freqs:F.map(x=>+x.toFixed(2)),dev1:d1.map(x=>+x.toFixed(1)),dev2:d2.map(x=>+x.toFixed(1)),
    set1_10:v(d1.every(x=>Math.abs(x)<=10)),set2_10:v(d2.every(x=>Math.abs(x)<=10)),sweep:Object.fromEntries([3,5,10,20].map(t=>[t,v(mx<=t)]))}});

// ---------- alt-maps.html ----------
const am=read('alt-maps.html');
const altRows=[...am.matchAll(/rows\.push\(\['(.*?)',/g)].map(m=>m[1].replace(/\\'/g,"'"));
if(!/matches \(by construction\)/.test(am))throw new Error('alt-maps.html verdict tag changed');

// ---------- assemble per-model scorecards ----------
const RULES='https://github.com/thayner-ai/sun-moon-map/blob/main/tools/altmaps/RULES.md';
const EV=n=>`evidence.html#t${n}`;
const evRows=(col)=>tests.map(t=>({check:`Evidence Test ${t.n}: ${t.title}`,v:t.pending?'up':(t[col].all==='np'?'np':t[col].all||'nm'),
  direct:t.pending?'up':(t[col].direct==='np'?'np':t[col].direct||'nm'),items:t[col].items,src:EV(t.n),from:`evidence.html TESTS[n=${t.n}], ${col==='f'?'flat':'globe'} column, verdict() rule`}));
// s2/s3 carry Globe/Flat chips but are Evidence Test 15 items 5 and 6 (flight-instruments.html "Scored in Evidence Test 15"), so only unscored sections are listed here
const fiR=col=>fiRows.filter(r=>!(r[col]==='ok'||r[col]==='bad')).map(r=>({check:`Flight instruments ${r.id.slice(1)}: ${r.title}`,v:r[col]||'nt',src:`flight-instruments.html#${r.id}`,from:`flight-instruments.html <details id="${r.id}"> chips: ${r.chips.join(', ')}`}));
// the 39th-parallel arc is Evidence Test 16 itself (already in evRows), so only the not-scorable FAA checks are listed here
const faaR=col=>[{check:'FAA charts: sheet joins, Denver seam, meridian angle, ruler table, ring closure',v:'ns',src:'faa-charts.html',from:'faa-charts.html: '+faa.notScorable}];
const cavR=(idx,label)=>idx.map(i=>{const c=cav[i];return [{check:`Schumann cavity, ${c.name}, measured set 1 [bt], ±10%`,v:c.set1_10,val:`ratio misses ${c.dev1.map(x=>(x>=0?'+':'')+x+'%').join(', ')}`,src:'earth-generator.html#s8',from:'earth-generator.html cavTable(MEAS) rule: every ratio f₂…f₅ ÷ f₁ within ±10% of measured'+(i===4?'; Conditional as on the page':'')},
  {check:`Schumann cavity, ${c.name}, measured set 2 [skyatnight], ±10%`,v:c.set2_10,val:`ratio misses ${c.dev2.map(x=>(x>=0?'+':'')+x+'%').join(', ')}`,src:'earth-generator.html#s8',from:'earth-generator.html cavTable(MEAS2) rule'}]}).flat();
const altR=altRows.filter(r=>!/^Now:/.test(r)).map(r=>({check:r,v:'ok',note:'by construction: the map is the globe redrawn under fixed rules',src:'alt-maps.html',from:'alt-maps.html proofs(): every row tagged "matches (by construction)"'}));
const pending=(page,what)=>[{check:what,v:'pending',live:page,src:page}];
const S={
 globe:[...evRows('g'),...fiR('g'),...faaR('g'),...cavR([0])],
 flatpole:[...evRows('f'),...fiR('f'),...faaR('f')],
 bestfit:[],
 sheet:altR, rings:altR, inside:altR,
 localsun:pending('dome-light','Dome light T1–T7 (flat + local Sun, no dome)'),
 mirror:pending('dome-light','Dome light T1–T7 (mirror dome)'),
 snow:pending('dome-light','Dome light T1–T7 (snow-globe shell)'),
 refr:pending('dome-light','Dome light T1–T7 (air refraction)'),
 reflected:pending('dome-light','Dome light T1–T7 (reflected Sun)'),
 blacksun:pending('dome-light','Dome light T1–T7 + eclipses (black sun)'),
 dynamo:[evRows('g').find(r=>/Test 12:/.test(r.check)),...cavR([0])],
 battery:[...cavR([2,4])],
 flatdome:[...cavR([1,3])],
 iron:[],faraday:[],ringgen:[],
 seismic:tests.some(t=>t.n===17)?[evRows('g').find(r=>/Test 17:/.test(r.check)),{...evRows('f').find(r=>/Test 17:/.test(r.check)),check:'Evidence Test 17 (flat column): Earthquake shadow zones'}]:pending('seismic','Evidence Test 17: earthquake shadow zones'),
 volcano:[],magnetic:[evRows('g').find(r=>/Test 12:/.test(r.check)),{...evRows('f').find(r=>/Test 12:/.test(r.check)),check:'Evidence Test 12 (flat column): Compass declination and dip at three observatories'}]
};

// ---------- Best fit: every proof (item level) x every model ----------
const COLS=['globe','flatpole','bestfit','sheet','rings','inside','localsun','mirror','snow','refr','reflected','blacksun','battery','flatdome','iron','faraday','ringgen'];
const LIGHTRULE=['sheet','rings','inside'];
// RULES.md gives each redrawn globe four rules (rulers, light, moved bodies, magnetism). None of them covers these tests, so the redrawn globes make no prediction there.
const NORULE={15:'needs a 5th rule (the ground\'s rotation carried over)',17:'needs a 5th rule (the paths of seismic waves through the interior carried over)'};
const UNIT={1:'hours of sunlight',2:'local clock time',3:'degrees of altitude',4:'mph (distance ÷ block time)',5:'hours of daylight',6:'clock time (UTC)',7:'Moon orientation',8:'degrees of altitude',9:'degrees of altitude',10:'arcseconds',11:'path and seconds',12:'degrees (declination, dip)',13:'degrees of altitude',14:'feet hidden',15:'hertz / alignment',16:'miles',17:'degrees of arc (globe) / miles (flat)'};
const srcOf=k=>{if(k.startsWith('fc:')){const [,x,y]=k.split(':');return box.fc(x,y)}return box.S[k]};
const ALT_TESTS={1:'McMurdo midnight sun',3:'Polaris altitude',4:'Southern Hemisphere flights',10:'Sun the same size at sunset',12:'Compass dip at 32 observatories (shapes page)',13:'Noon Sun angles at 15 schools'};
const rows=[];
for(const t of box.TESTS){const items=t.flights?box.flightItems(t):t.items;
  items.forEach((i,k)=>{const scored=!!i.mv||i.f==='np'||i.g==='np';
    const cell=v=>v==='ok'||v==='bad'||v==='np'?v:(i.mv?'nm':'nm');
    const C={};for(const c of COLS)C[c]={v:'nt'};
    // an upcoming test, or an item nobody measured, can't be scored for any model
    if(t.pending){for(const c of COLS)C[c]={v:'up',src:`evidence.html#t${t.n}`}}
    else if(!i.mv&&i.f!=='np'&&i.g!=='np'){for(const c of COLS)C[c]={v:i.ns?'ns':'nm',src:`evidence.html#t${t.n}`}}
    else{
      C.globe={v:i.mv?i.g||'nm':(i.g==='np'?'np':'nm'),src:`evidence.html#t${t.n}`};
      C.flatpole={v:i.f==='np'?'np':(i.mv?i.f||'nm':'nm'),src:`evidence.html#t${t.n}`};
      const g=C.globe.v;
      if(NORULE[t.n]){if(g==='ok'||g==='bad')for(const c of LIGHTRULE)C[c]={v:'np',src:RULES,note:`RULES.md has four rules (rulers, light, moved bodies, magnetism); none covers Test ${t.n}: ${NORULE[t.n]}`}}
      else for(const c of LIGHTRULE)if(g==='ok'||g==='bad'){C[c]={v:g,eq:1,src:ALT_TESTS[t.n]?'alt-maps.html':RULES,note:ALT_TESTS[t.n]?`alt-maps.html row "${ALT_TESTS[t.n]}": matches the globe by construction`:'RULES.md: "Every proof then comes out equal to the globe\'s value"'}}
    }
    rows.push({id:`e${t.n}.${k+1}`,grp:`Evidence Test ${t.n}`,test:t.title,check:strip(i.h),measured:i.mv?strip(i.mv):(i.ns?(/^Not scorable/.test(strip(i.nm||''))?strip(i.nm||''):'Not scorable: '+strip(i.nm||'')):'Not measured'),unit:UNIT[t.n]||'',
      table:i.st===box.SRC_TAB,src:(i.src||[]).map(srcOf).filter(Boolean),from:`evidence.html TESTS n=${t.n}, item ${k+1} (f = flat, g = globe)`,link:`evidence.html#t${t.n}`,cells:C})})}
// cavity checks
const BT=['Wikipedia, "Schumann resonances" [bt]','https://en.wikipedia.org/wiki/Schumann_resonances'],SAN=['BBC Sky at Night, "Schumann resonances" [skyatnight]','https://www.skyatnightmagazine.com/space-science/schumann-resonances'];
const cavCells=(key)=>{const C={};for(const c of COLS)C[c]={v:'nt'};const s='earth-generator.html#s8';
  C.globe={v:key(cav[0]),src:s,note:cav[0].name};C.battery={v:key(cav[2]),src:s,note:`${cav[2].name}; m = 0 only: ${({ok:'Match',bad:'Miss',cond:'Conditional'})[key(cav[4])]}`};
  C.flatdome={v:key(cav[1]),src:s,note:`${cav[1].name}; m = 0 only: ${({ok:'Match',bad:'Miss',cond:'Conditional'})[key(cav[3])]}`};return C};
for(const t of [3,5,10,20])rows.push({id:`cav1.${t}`,grp:'Schumann cavity (earth-generator)',test:'Cavity notes: ratios f₂…f₅ ÷ f₁ vs measured',check:`Measured set 1, every ratio within ±${t}%`,measured:'7.8, 14.1, 20.3, 26.3, 32.5 Hz',unit:'Hz',src:[BT],from:'earth-generator.html s8, tolerance sweep table (tolT)',link:'earth-generator.html#s8',cells:cavCells(c=>c.sweep[t])});
rows.push({id:'cav2.10',grp:'Schumann cavity (earth-generator)',test:'Cavity notes: ratios f₂…f₅ ÷ f₁ vs measured',check:'Measured set 2, every ratio within ±10%',measured:'7.83, 14.3, 20.8, 27.3, 33.8 Hz',unit:'Hz',src:[SAN],from:'earth-generator.html s8, cavTable(MEAS2)',link:'earth-generator.html#s8',cells:cavCells(c=>c.set2_10)});
{const C={};for(const c of COLS)C[c]={v:'nt'};const sf=i=>{const [s,r]=eb.scaleFit(eb.MODELS[i][1],eb.MEAS);return `scale ${s.toFixed(3)}, RMS ${r.toFixed(1)}%`};
 C.globe={v:'info',val:sf(0),src:'earth-generator.html#s8'};C.battery={v:'info',val:sf(2)+' (m = 0 only: '+sf(4)+')',src:'earth-generator.html#s8'};C.flatdome={v:'info',val:sf(1)+' (m = 0 only: '+sf(3)+')',src:'earth-generator.html#s8'};
 rows.push({id:'cav.rms',grp:'Schumann cavity (earth-generator)',test:'Cavity notes',check:'Scale-fit leftover RMS vs set 1 (a number, not a verdict)',measured:'7.8, 14.1, 20.3, 26.3, 32.5 Hz',unit:'% RMS',info:true,src:[BT],from:'earth-generator.html s8 tolT: s = Σ(f·m) ÷ Σ(f²), RMS = √(mean(((s·f − m) ÷ m)²))',link:'earth-generator.html#s8',cells:C})}
// iron rivers fit (number, not a verdict)
{const C={};for(const c of COLS)C[c]={v:'nt'};C.iron={v:'info',val:'best fit a = 5,200 mi, d = 1,300 mi; RMS shown live on the page (2 fitted numbers)',src:'earth-generator.html#s6'};
 rows.push({id:'iron.rms',grp:'Evidence Test 12',test:'Compass dip at 32 observatories',check:'Iron-rivers ring vs 32 observatory dips (a number, not a verdict)',measured:'INTERMAGNET dips, 2023-06-15',unit:'degrees RMS',info:true,src:[['INTERMAGNET one-minute means (data/magnetic-observatories.json)','data/magnetic-observatories.json']],from:'earth-generator.html s6 ringRes',link:'earth-generator.html#s6',cells:C,liveIron:true})}
const bestfit={cols:COLS,rows,
 stubs:[{id:'dome',grp:'Dome light tests',needs:'dome-light.html and dome-light-core.js on the site',cols:['globe','localsun','mirror','snow','refr','reflected','blacksun','sheet','rings','inside']},
        {id:'seismic',grp:'Evidence Test 17 (seismic)',needs:'data/seismic.json on the site',cols:['globe','flatpole']}],
 globeMisses:[
  {test:14,item:'Rowbotham, Old Bedford River (1838 per later accounts): flag top 5 ft, eye 8 in, 6 mi',measured:'Flag "distinctly visible throughout the whole distance"',globe:'13.3 to 14.1 ft hidden with the standard band k = 0.13–0.17; the flag top is just visible only with k = 0.61',
   settle:'Refraction was not measured over the canal that day. A same-day refraction measurement (temperature gradient or reciprocal sightings over the water at 8 in) would settle it: the globe needs k ≈ 0.61. Near-ground k has been measured from about −4 to +16 over grass on sunny days (Hirt et al. 2010), so 0.61 is possible but unverified. Later repeats from higher eyes (Wallace 1870, Test 14) found the curvature the globe predicts.',
   src:[box.S.za1,box.S.bedw,box.S.hirt],link:'evidence.html#t14'},
  {test:13,item:'Noon Sun angles at 15 schools: 3 of 22 readings outside ±1.0° (Ipatinga, Mar 20, 2024: 1.15° off; Nis, Sep 22, 2023: 1.04° off; Rio de Janeiro, Sep 22, 2023: 1.76° off)',measured:'Stick-and-shadow altitudes 71.60°, 47.20°, 69.40°',globe:'70.45°, 46.16°, 67.64°',
   settle:'These are single classroom readings with a ruler and a stick. The page already flags the Rio row (shadow sign printed inconsistently) and the Méier row; without the two flagged rows the globe\'s RMS is 0.49°. Re-measuring with a plumb-checked vertical stick and a shadow length read to 1 mm, or a second reading the same day, would settle each. The flat model misses 12 of the same 22.',
   src:[box.S.tw23,box.S.tw24],link:'evidence.html#t13'},
  {test:'cavity',item:'Schumann cavity, ideal (lossless) globe: misses set 1 at ±3% and ±5%, and set 2 at ±10%',measured:'Set 1: 7.8, 14.1, 20.3, 26.3, 32.5 Hz; set 2: 7.83, 14.3, 20.8, 27.3, 33.8 Hz',globe:`Ideal ratios ${cav[0].dev1.map(x=>x+'%').join(', ')} vs set 1; ${cav[0].dev2.map(x=>x+'%').join(', ')} vs set 2`,
   settle:'The page models a perfect, lossless cavity. A lossy cavity (a leaky ionosphere slows the waves) is the known explanation of the shift, but it is not computed on the page, and the ±10% tolerance was chosen to cover that shift, so it is not independent of the globe. A lossy-cavity calculation fitted to station spectra would settle it, for the globe and for any flat cavity alike.',
   src:[BT,SAN],link:'earth-generator.html#s8'}],
 equivalence:'The stretchy-ruler sheet, the inside-out world and the concentric rings are the globe redrawn under fixed rules (one number, R, plus four rules each: rulers, light, moved Sun and Moon, magnetism). By construction they give exactly the globe\'s number on every check their rules reach, so they take the globe\'s verdict there, misses included. Two Evidence tests lie outside those four rules: Test 15 (gyros sensing the ground turn) needs a 5th rule (the ground\'s rotation carried over), and Test 17 (earthquake shadow zones) needs one for seismic waves through the interior; no RULES.md rule covers the Schumann cavity either. Until such rules are written down, those cells are No prediction or not tested. No measurement can choose between them and the globe; in this site\'s scoring, equal fits with more rules lose to the simpler model.',
 equivalenceSrc:[['tools/altmaps/RULES.md',RULES],['alt-maps.html','alt-maps.html']]
};

bestfit.needs={
 'Evidence Test 1':{rule:'Light rule',text:'Light has to reach the far side of the pole: four Antarctic stations at once get 24 h of Sun on Dec 21, which a spotlight that reaches 8,852 mi cannot do. A light rule that gives every sky the globe\'s angles (RULES.md rule 2) passes it.',src:'evidence.html#t1'},
 'Evidence Test 2':{rule:'Light rule',text:'Sunrise and sunset times in five cities need the globe\'s sky angles (RULES.md rule 2).',src:'evidence.html#t2'},
 'Evidence Test 3':{rule:'Star heights',text:'No prediction yet: the model needs star heights (a sky rule) to give Polaris an altitude.',src:'evidence.html#t3'},
 'Evidence Test 4':{rule:'Ruler rule',text:'Southern routes come out 1,000+ mph on straight disk lines. A ruler rule that makes east–west lengths true (RULES.md map 3 rule 1, t(r) = sin(r/R) ÷ (r/R)) passes it.',src:'evidence.html#t4'},
 'Evidence Test 5':{rule:'Light rule',text:'Day length flipping between hemispheres needs the globe\'s sky angles (RULES.md rule 2).',src:'evidence.html#t5'},
 'Evidence Test 6':{rule:'Eclipse shadow',text:'No prediction yet: the model needs an eclipse shadow rule (where the Earth\'s shadow falls on the Moon).',src:'evidence.html#t6'},
 'Evidence Test 7':{rule:'Moon orientation',text:'No prediction yet: the model needs a rule for how the Moon is turned in each sky.',src:'evidence.html#t7'},
 'Evidence Test 8':{rule:'Sun height (fitted)',text:'Passes only after fitting a Sun height (3,295 mi).',src:'evidence.html#t8'},
 'Evidence Test 9':{rule:'Star heights',text:'No prediction yet: needs a southern pole point in the sky.',src:'evidence.html#t9'},
 'Evidence Test 10':{rule:'Light rule (angles kept)',text:'The Sun stays the same size at sunset; a local Sun shrinks to about 0.55× at Ostia. A light rule that keeps angles (RULES.md rule 2) passes it.',src:'evidence.html#t10'},
 'Evidence Test 12':{rule:'Field source',text:'No prediction yet: the model needs a field source (earth-generator.html s5). Iron rivers or a ring generator can supply one; RULES.md rule 4 (field carried point by point) matches by construction.',src:'evidence.html#t12'},
 'Evidence Test 13':{rule:'Light rule',text:'Noon angles across latitudes: a fitted 3,491 mi Sun still misses 12 of 22 within ±1°. The globe\'s sky angles (RULES.md rule 2) miss 3.',src:'evidence.html#t13'},
 'Evidence Test 14':{rule:'Light-bending rule',text:'Measured hidden heights need light that bends up by about 0.85 to 0.92 of the Earth\'s curvature every time (Test 14 notes); Rowbotham\'s low view is the one sighting the flat plane matches.',src:'evidence.html#t14'},
 'Evidence Test 15':{rule:'Rotation',text:'Ring-laser gyros measure the ground turning (n · Ω). The ground has to turn at the Earth\'s rate, 15.04° per hour, about the pole; a disk that does not turn reads 0 Hz.',src:'evidence.html#t15'},
 'Evidence Test 16':{rule:'Ruler rule',text:'The surveyed 39th-parallel arc is 53.8 mi per degree; the disk gives 61.5. A ruler rule making east–west lengths true (RULES.md map 3 rule 1) passes it.',src:'evidence.html#t16'},
 'Schumann cavity (earth-generator)':{rule:'Cavity rule',text:'Both flat rims crowd their notes. The open rim passes only if every m ≠ 0 mode is suppressed (Conditional); with a conducting dome (closed rim) it misses in every case tried.',src:'earth-generator.html#s8'},
 'Dome light tests':{rule:'Light rule',text:'See the failing check on the dome-light page; a light rule that gives the globe\'s sky angles passes T1–T7 by construction (the dome-light page\'s "light rule" column).',src:'dome-light.html'}
};
bestfit.untested={
 bestfit:'No light rule, star rule or field rule is defined for the best-fit plane, so only its distances can be checked. bestplane.html says "four of the five southern routes would need 940–1,310 mph" on the plane; London–Perth, mostly north–south, "comes out close" (no verdict there). To be scored it needs a light rule first.',
 battery:'Shares the app\'s disk and spotlight but is not scored on the Evidence tests; it would face the same Evidence misses as the app\'s flat model, plus the cavity checks shown.',
 flatdome:'Shares the app\'s disk and spotlight; scored here only on the cavity checks.',
 iron:'A field source for the flat disk with 2 fitted numbers (earth-generator.html s6); Test 12 was not rescored with it. The south dip pole comes out as a whole rim circle, not one point.',
 faraday:'A disk that does not turn makes no EMF (½ ω B a² with ω = 0). Turning once a stellar day (ω = 7.292115 × 10⁻⁵ rad/s), a 20,014 km disk in a uniform field gives 584 kV at 40 µT, 365 kV at 25 µT and 949 kV at 65 µT (earth-generator.html view D, card D1); view D scores no Evidence test. It needs the disk, or the field, to turn, which is also what Test 15 asks of the ground.',
 ringgen:'Built on this page; no source page scores it. Its dip map can be compared with the 32 observatories live (RMS shown, no verdict).',
 localsun:'Scored only on dome-light T1–T7 once that page is live.',mirror:'Scored only on dome-light T1–T7 once that page is live.',snow:'Scored only on dome-light T1–T7 once that page is live.',refr:'Scored only on dome-light T1–T7 once that page is live.',
 reflected:'Being built on the dome-light branch.',blacksun:'Being built on the dome-light branch.'
};

const out={built:new Date().toISOString().slice(0,10),tool:'tools/model-explorer/build-scores.js',
  legend:{ok:'Match',bad:'Miss',np:'No prediction',ns:'Not scorable',nm:'Not measured',cond:'Conditional',up:'Upcoming',nt:'Not tested',pending:'Pending (page not live yet)'},
  sources:{evidence:'evidence.html',flight:'flight-instruments.html',faa:'faa-charts.html',generator:'earth-generator.html',altmaps:'alt-maps.html (rules: tools/altmaps/RULES.md)'},
  evidence:tests,cavity:cav,bestfit,flightInstruments:fiRows,faa,altRows,models:S};
fs.writeFileSync(path.join(ROOT,'data','model-scores.json'),JSON.stringify(out));
console.log('tests',tests.length,'fi',fiRows.length,'cav',cav.length,'alt',altR.length);
for(const t of tests)console.log(`T${t.n}`,'flat',t.f.all,'globe',t.g.all);
for(const c of cav)console.log(c.name,c.set1_10,c.set2_10,JSON.stringify(c.sweep));
