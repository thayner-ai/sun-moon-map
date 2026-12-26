#!/usr/bin/env node
/* Builds data/model-scores.json for model-explorer.html from the pages that hold the verdicts.
   Run: node tools/model-explorer/build-scores.js
   Nothing here decides a verdict. Each one is read from a page on main:
   - evidence.html: the page's own TESTS data and its own verdict() rule (run as-is in a sandbox)
   - flight-instruments.html: the summary chips of sections s1-s4
   - faa-charts.html: the "Score (Evidence Test 16)" card
   - earth-generator.html: the cavity table rule (±10%, plus the tolerance sweep), run with the page's own constants and code
   - alt-maps.html: the proof rows, each tagged "matches (by construction)" by the page
   Pages on unmerged branches (dome-light, seismic) are scored live by the explorer once their files are on the site. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const strip=s=>String(s).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();

// ---------- evidence.html ----------
const ev=read('evidence.html');
const a=ev.indexOf("const SRC_OBS="),b=ev.indexOf('// ---- render');
const r0=ev.indexOf('function flightItems'),r1=ev.indexOf('function render(');
if(a<0||b<0||r0<0||r1<0)throw new Error('evidence.html layout changed: cannot find TESTS or verdict()');
const code=ev.slice(a,b)+'\n'+ev.slice(r0,r1)+'\nthis.TESTS=TESTS;this.verdict=verdict;this.counts=counts;this.flightItems=flightItems;';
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
const EV=n=>`evidence.html#t${n}`;
const evRows=(col)=>tests.map(t=>({check:`Evidence Test ${t.n}: ${t.title}`,v:t.pending?'up':(t[col].all==='np'?'np':t[col].all||'nm'),
  direct:t.pending?'up':(t[col].direct==='np'?'np':t[col].direct||'nm'),items:t[col].items,src:EV(t.n),from:`evidence.html TESTS[n=${t.n}], ${col==='f'?'flat':'globe'} column, verdict() rule`}));
const fiR=col=>fiRows.map(r=>({check:`Flight instruments ${r.id.slice(1)}: ${r.title}`,v:r[col]||'nt',src:`flight-instruments.html#${r.id}`,from:`flight-instruments.html <details id="${r.id}"> chips: ${r.chips.join(', ')}`}));
const faaR=col=>[{check:'FAA charts: 39th-parallel arc (Evidence Test 16)',v:faa[col]||'nt',src:'faa-charts.html',from:'faa-charts.html "Score (Evidence Test 16)" card: '+faa.scored},
  {check:'FAA charts: sheet joins, Denver seam, meridian angle, ruler table, ring closure',v:'ns',src:'faa-charts.html',from:'faa-charts.html: '+faa.notScorable}];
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
 seismic:pending('seismic','Evidence Test 17: earthquake shadow zones'),
 volcano:[],magnetic:[evRows('g').find(r=>/Test 12:/.test(r.check)),{...evRows('f').find(r=>/Test 12:/.test(r.check)),check:'Evidence Test 12 (flat column): Compass declination and dip at three observatories'}]
};
const out={built:new Date().toISOString().slice(0,10),tool:'tools/model-explorer/build-scores.js',
  legend:{ok:'Match',bad:'Miss',np:'No prediction',ns:'Not scorable',nm:'Not measured',cond:'Conditional',up:'Upcoming',nt:'Not tested',pending:'Pending (page not live yet)'},
  sources:{evidence:'evidence.html',flight:'flight-instruments.html',faa:'faa-charts.html',generator:'earth-generator.html',altmaps:'alt-maps.html (rules: tools/altmaps/RULES.md)'},
  evidence:tests,cavity:cav,flightInstruments:fiRows,faa,altRows,models:S};
fs.writeFileSync(path.join(ROOT,'data','model-scores.json'),JSON.stringify(out));
console.log('tests',tests.length,'fi',fiRows.length,'cav',cav.length,'alt',altR.length);
for(const t of tests)console.log(`T${t.n}`,'flat',t.f.all,'globe',t.g.all);
for(const c of cav)console.log(c.name,c.set1_10,c.set2_10,JSON.stringify(c.sweep));
