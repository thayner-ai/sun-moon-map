// Evidence page calculations: Flat model (app's Flat-Earth view) vs Globe (app code + astronomy-engine)
// Run: npm i astronomy-engine in /tmp/ae; extract index.html lines 276-305 (positions()) to /tmp/evcalc/app_astro.js with module.exports={positions,D2R,wrap180}; then node tools/evidence-calc.js
const A=require('/tmp/ae/node_modules/astronomy-engine');
const {positions,D2R}=require('/tmp/evcalc/app_astro.js');
const FE_MI=69.09, FE_SUN=8794, RISE_R=FE_SUN+0.833*FE_MI; // app: terminator ring at "altitude" -0.833 => radius FE_SUN + 0.833*69.09
const feXY=(lat,lon)=>{const r=(90-lat)*FE_MI;return [r*Math.sin(lon*D2R),r*Math.cos(lon*D2R)]};
const feDist=(a,b)=>{const [x1,y1]=feXY(a.lat,a.lon),[x2,y2]=feXY(b.lat,b.lon);return Math.hypot(x1-x2,y1-y2)};
const gcMi=(a,b)=>{const f1=a.lat*D2R,f2=b.lat*D2R,dl=(b.lon-a.lon)*D2R;return 3958.8*Math.acos(Math.min(1,Math.sin(f1)*Math.sin(f2)+Math.cos(f1)*Math.cos(f2)*Math.cos(dl)))};
const appAlt=(t,o)=>{const p=positions(t);return Math.asin(Math.sin(o.lat*D2R)*Math.sin(p.sun.lat*D2R)+Math.cos(o.lat*D2R)*Math.cos(p.sun.lat*D2R)*Math.cos((o.lon-p.sun.lon)*D2R))/D2R};
const flatLit=(t,o)=>feDist(o,positions(t).sun)<=RISE_R;
const out={};
const fmt=(ms,tz)=>{if(ms==null)return null;const d=new Date(ms+tz*3600e3);return d.toISOString().slice(11,16)};
const hm=m=>m==null?null:`${Math.floor(m/60)} h ${String(Math.round(m%60)).padStart(2,'0')} m`;

// scan a local calendar day (tz hours) minute by minute; returns first up-crossing and last down-crossing and total minutes up
function scan(o,y,mo,d,tz,fn){const t0=Date.UTC(y,mo-1,d)-tz*3600e3;let up=0,rise=null,set=null,prev=fn(t0-60e3,o);
  for(let i=0;i<1440;i++){const t=t0+i*60e3,v=fn(t,o);if(v)up++;if(v&&!prev&&rise==null)rise=t;if(!v&&prev)set=t;prev=v}
  return {up,rise,set}}

// ---------- T1 polar stations, Dec 21 2025 (UTC day)
const ST={McMurdo:{lat:-77.846,lon:166.676},Vostok:{lat:-78.464,lon:106.837},Rothera:{lat:-67.568,lon:-68.124},'South Pole':{lat:-90,lon:0}};
out.T1={};
for(const [k,o] of Object.entries(ST)){
  const f=scan(o,2025,12,21,0,flatLit), g=scan(o,2025,12,21,0,(t,o)=>appAlt(t,o)>-0.833);
  let minAlt=99,maxAlt=-99,minAE=99;for(let i=0;i<1440;i+=5){const t=Date.UTC(2025,11,21)+i*60e3,a=appAlt(t,o);minAlt=Math.min(minAlt,a);maxAlt=Math.max(maxAlt,a);
    const ob=new A.Observer(o.lat,o.lon,0),eq=A.Equator(A.Body.Sun,new Date(t),ob,true,true),h=A.Horizon(new Date(t),ob,eq.ra,eq.dec,null);minAE=Math.min(minAE,h.altitude)}
  // flat min/max distance
  let dmin=1e9,dmax=0;for(let i=0;i<1440;i+=5){const d=feDist(o,positions(Date.UTC(2025,11,21)+i*60e3).sun);dmin=Math.min(dmin,d);dmax=Math.max(dmax,d)}
  out.T1[k]={flatLitMin:f.up,globeUpMin:g.up,minAltApp:+minAlt.toFixed(2),maxAltApp:+maxAlt.toFixed(2),minAltAE:+minAE.toFixed(2),flatDmin:Math.round(dmin),flatDmax:Math.round(dmax),rFromCenter:Math.round((90-o.lat)*FE_MI)};
}
// simultaneity: minutes all of McMurdo, Vostok, Rothera lit at once (flat)
{let all=0;for(let i=0;i<1440;i++){const t=Date.UTC(2025,11,21)+i*60e3;if(['McMurdo','Vostok','Rothera'].every(k=>flatLit(t,ST[k])))all++}out.T1.flatAll3Min=all}
out.T1.sunDecUTCnoon=+positions(Date.UTC(2025,11,21,12)).sun.lat.toFixed(3);
out.T1.sunRingR=Math.round((90-out.T1.sunDecUTCnoon)*FE_MI);

// ---------- T2 / T5 cities
const C={Sydney:{lat:-33.8688,lon:151.2093,tz:11,tzn:'AEDT'},'Buenos Aires':{lat:-34.6037,lon:-58.3816,tz:-3,tzn:'ART'},'Cape Town':{lat:-33.9249,lon:18.4241,tz:2,tzn:'SAST'},
  'New York':{lat:40.7128,lon:-74.0060,tz:-5,tzn:'EST'},Tokyo:{lat:35.6581,lon:139.7414,tz:9,tzn:'JST'}};
function aeRS(o,y,mo,d,tz){const ob=new A.Observer(o.lat,o.lon,0),t0=new Date(Date.UTC(y,mo-1,d)-tz*3600e3);
  const r=A.SearchRiseSet(A.Body.Sun,ob,+1,t0,1),s=A.SearchRiseSet(A.Body.Sun,ob,-1,t0,1);return {rise:r&&r.date.getTime(),set:s&&s.date.getTime()}}
function cityDay(o,y,mo,d){const f=scan(o,y,mo,d,o.tz,flatLit),g=scan(o,y,mo,d,o.tz,(t,o)=>appAlt(t,o)>-0.833),ae=aeRS(o,y,mo,d,o.tz);
  return {flat:{rise:fmt(f.rise,o.tz),set:fmt(f.set,o.tz),len:hm(f.up),lenMin:f.up},globeApp:{rise:fmt(g.rise,o.tz),set:fmt(g.set,o.tz),len:hm(g.up),lenMin:g.up},
    globeAE:{rise:fmt(ae.rise,o.tz),set:fmt(ae.set,o.tz),lenMin:ae.rise&&ae.set?Math.round((ae.set-ae.rise)/60e3):null}}}
out.T2={};for(const [k,o] of Object.entries(C))out.T2[k]=cityDay(o,2025,12,21);
out.T5={Tokyo_Jun21:cityDay(C.Tokyo,2025,6,21)};
for(const k of ['Sydney','Buenos Aires','Cape Town','New York'])out.T5[k+'_Jun21']=cityDay({...C[k],tz:{Sydney:10,'Buenos Aires':-3,'Cape Town':2,'New York':-4}[k]},2025,6,21);
out.T5.Vostok_Jun21=(()=>{const o={...ST.Vostok,tz:7};const f=scan(o,2025,6,21,7,flatLit),g=scan(o,2025,6,21,7,(t,o)=>appAlt(t,o)>-0.833);return {flatMin:f.up,globeMin:g.up}})();
out.T5.Vostok_Dec21=(()=>{const o={...ST.Vostok,tz:7};const f=scan(o,2025,12,21,7,flatLit),g=scan(o,2025,12,21,7,(t,o)=>appAlt(t,o)>-0.833);return {flatMin:f.up,globeMin:g.up}})();
// Vostok whole-month daylight hours (Dec, Jun) for comparing to measured sunshine totals
function monthHours(o,y,mo,fn){const days=new Date(Date.UTC(y,mo,0)).getUTCDate();let m=0;for(let d=1;d<=days;d++){const t0=Date.UTC(y,mo-1,d);for(let i=0;i<1440;i+=2)if(fn(t0+i*60e3,o))m+=2}return +(m/60).toFixed(1)}
out.T5.VostokDecHours={flat:monthHours(ST.Vostok,2025,12,flatLit),globe:monthHours(ST.Vostok,2025,12,(t,o)=>appAlt(t,o)>-0.833)};
out.T5.VostokJunHours={flat:monthHours(ST.Vostok,2025,6,flatLit),globe:monthHours(ST.Vostok,2025,6,(t,o)=>appAlt(t,o)>-0.833)};

// ---------- T4 flights
const AP={SYD:{lat:-33.9461,lon:151.1772},SCL:{lat:-33.3930,lon:-70.7858},JNB:{lat:-26.1392,lon:28.2460},PER:{lat:-31.9403,lon:115.9669},AKL:{lat:-37.0082,lon:174.7850},EZE:{lat:-34.8222,lon:-58.5358},LHR:{lat:51.4700,lon:-0.4543}};
const FL=[['SYD','SCL',12*60+50],['SCL','SYD',15*60],['JNB','PER',9*60+40],['PER','JNB',11*60+10],['AKL','EZE',12*60],['EZE','AKL',14*60+40],['SYD','JNB',14*60+30],['JNB','SYD',11*60+55],['PER','LHR',17*60+50],['LHR','PER',16*60+45]];
out.T4=FL.map(([a,b,m])=>{const fd=feDist(AP[a],AP[b]),gd=gcMi(AP[a],AP[b]);return {route:a+'-'+b,min:m,flatMi:Math.round(fd),globeMi:Math.round(gd),flatMph:Math.round(fd/(m/60)),globeMph:Math.round(gd/(m/60))}});
// WGS84 cross-check distance (astronomy-engine has no geodesic; use Vincenty-lite via Andoyer-Lambert)
function andoyer(a,b){const f=1/298.257223563,R=3963.19;const F=(a.lat+b.lat)/2*D2R,G=(a.lat-b.lat)/2*D2R,l=(a.lon-b.lon)/2*D2R;
  const S=Math.sin(G)**2*Math.cos(l)**2+Math.cos(F)**2*Math.sin(l)**2,Cc=Math.cos(G)**2*Math.cos(l)**2+Math.sin(F)**2*Math.sin(l)**2,w=Math.atan(Math.sqrt(S/Cc)),r=Math.sqrt(S*Cc)/w,D=2*w*R,H1=(3*r-1)/(2*Cc),H2=(3*r+1)/(2*S);
  return D*(1+f*H1*Math.sin(F)**2*Math.cos(G)**2-f*H2*Math.cos(F)**2*Math.sin(G)**2)}
out.T4.forEach(r=>{const [a,b]=r.route.split('-');r.wgs84Mi=Math.round(andoyer(AP[a],AP[b]))});

// ---------- T6 lunar eclipse March 3 2026
{const e=A.SearchLunarEclipse(new Date(Date.UTC(2026,1,15)));const pk=e.peak.date.getTime(),m=60e3;
 const ph={kind:e.kind,peak:new Date(pk).toISOString(),penStart:new Date(pk-e.sd_penum*m).toISOString(),parStart:new Date(pk-e.sd_partial*m).toISOString(),totStart:new Date(pk-e.sd_total*m).toISOString(),totEnd:new Date(pk+e.sd_total*m).toISOString(),parEnd:new Date(pk+e.sd_partial*m).toISOString(),penEnd:new Date(pk+e.sd_penum*m).toISOString()};
 const sites={'Price, Utah':{lat:39.5994,lon:-110.8107},'Ho Chi Minh City':{lat:10.8231,lon:106.6297}};ph.moonAlt={};
 for(const [k,o] of Object.entries(sites)){const ob=new A.Observer(o.lat,o.lon,0);ph.moonAlt[k]=[pk-e.sd_total*m,pk,pk+e.sd_total*m].map(t=>{const eq=A.Equator(A.Body.Moon,new Date(t),ob,true,true);return +A.Horizon(new Date(t),ob,eq.ra,eq.dec,'normal').altitude.toFixed(1)});
   const eqs=A.Equator(A.Body.Sun,new Date(pk),ob,true,true);ph.moonAlt[k+' sunAlt@peak']=+A.Horizon(new Date(pk),ob,eqs.ra,eqs.dec,'normal').altitude.toFixed(1)}
 out.T6=ph}

// ---------- T7 moon orientation: angle of the Moon's north pole from the observer's "up" (zenith direction), at moon transit
{const t=new Date(Date.UTC(2026,2,3,12));const ax=A.RotationAxis(A.Body.Moon,t);
 function poleAngle(o){// find transit near t
   const ob=new A.Observer(o.lat,o.lon,0);const tr=A.SearchHourAngle(A.Body.Moon,ob,0,new A.AstroTime(new Date(t.getTime()-14*3600e3)));const tt=tr.time;
   const eq=A.Equator(A.Body.Moon,tt,ob,true,true);// of-date
   // position angle of the pole (from celestial north, toward east)
   const a1=eq.ra*15*D2R,d1=eq.dec*D2R;const pr=ax.ra*15*D2R,pd=ax.dec*D2R; // ax is J2000; small precession neglected (<0.4 deg)
   const PA=Math.atan2(Math.cos(pd)*Math.sin(pr-a1),Math.sin(pd)*Math.cos(d1)-Math.cos(pd)*Math.sin(d1)*Math.cos(pr-a1))/D2R;
   // parallactic angle q at hour angle H
   const gst=A.SiderealTime(tt)*15,H=(gst+o.lon-eq.ra*15)*D2R,f=o.lat*D2R;const q=Math.atan2(Math.sin(H),Math.tan(f)*Math.cos(d1)-Math.sin(d1)*Math.cos(H))/D2R;
   return {transitUTC:tt.date.toISOString(),PA:+PA.toFixed(1),q:+q.toFixed(1),poleFromUp:+(((PA-q)%360+540)%360-180).toFixed(1),moonDec:+eq.dec.toFixed(2)}}
 out.T7={Denver:poleAngle({lat:39.74,lon:-104.99}),Sydney:poleAngle({lat:-33.87,lon:151.21})}}

// ---------- T8 noon sun angle, 21 Mar 2018 (ESA CESAR): Caude 40.4593N 3.8754W; Granada 37.1768N 3.5984W
{const S={Caude:{lat:40+27/60+33.46/3600,lon:-(3+52/60+31.28/3600),meas:[90-40.6955,90-39.9966]},Granada:{lat:37+10/60+36.62/3600,lon:-(3+35/60+54.30/3600),meas:[90-37.1412]}};
 const res={};
 for(const [k,o] of Object.entries(S)){// local noon = max app altitude on 2018-03-21
   let best=-99,bt=0;for(let i=0;i<1440;i++){const t=Date.UTC(2018,2,21)+i*60e3,a=appAlt(t,o);if(a>best){best=a;bt=t}}
   const p=positions(bt);const ob=new A.Observer(o.lat,o.lon,0),eq=A.Equator(A.Body.Sun,new Date(bt),ob,true,true),h=A.Horizon(new Date(bt),ob,eq.ra,eq.dec,'normal');
   res[k]={noonUTC:new Date(bt).toISOString().slice(11,19),sunDec:+p.sun.lat.toFixed(3),globeApp:+best.toFixed(2),globeAE:+h.altitude.toFixed(2),flatD:Math.round(feDist(o,p.sun)),meas:o.meas.map(x=>+x.toFixed(2))}}
 // fit H to Granada (single measurement)
 const H=res.Granada.flatD*Math.tan(res.Granada.meas[0]*D2R);res.H=Math.round(H);
 for(const k of ['Caude','Granada'])res[k].flat=+(Math.atan(H/res[k].flatD)/D2R).toFixed(2);
 out.T8=res}

// ---------- T10 sun size at sunset, Ostia 2 Feb 2011
{const o={lat:41.735,lon:12.282},H=out.T8.H;const ob=new A.Observer(o.lat,o.lon,0);
 const ss=A.SearchRiseSet(A.Body.Sun,ob,-1,new Date(Date.UTC(2011,1,2,6)),1).date;
 // distance: topocentric
 const v=A.Equator(A.Body.Sun,ss,ob,true,false);const rAU=v.dist;
 const tr=A.SearchHourAngle(A.Body.Sun,ob,0,new A.AstroTime(new Date(Date.UTC(2011,1,2,0))));const vn=A.Equator(A.Body.Sun,tr.time,ob,true,false);
 const D1=1920.24; // SOHO/MDI diameter at 1 AU (2 x 960.12")
 const fNoon=feDist(o,positions(tr.time.date.getTime()).sun);const slantNoon=Math.hypot(fNoon,H),slantSet=Math.hypot(RISE_R,H);
 out.T10={sunsetUTC:ss.toISOString(),transitUTC:tr.time.date.toISOString(),rAUset:+rAU.toFixed(6),rAUnoon:+vn.dist.toFixed(6),globeSetDiam:+(D1/rAU).toFixed(1),globeNoonDiam:+(D1/vn.dist).toFixed(1),globeRatio:+(vn.dist/rAU).toFixed(5),
   flatNoonHoriz:Math.round(fNoon),flatSetHoriz:Math.round(RISE_R),H,slantNoon:Math.round(slantNoon),slantSet:Math.round(slantSet),flatRatio:+(slantNoon/slantSet).toFixed(3),flatSetDiam:+(D1/vn.dist*slantNoon/slantSet).toFixed(0)}}

// ---------- T3 / T9 star altitudes (globe) at upper/lower culmination: lat ± polar distance; computed with astronomy-engine for 2026-01-01
{A.DefineStar(A.Body.Star1,2+31/60+49.09/3600,89+15/60+50.8/3600,433);A.DefineStar(A.Body.Star2,21+8/60+46.86/3600,-(88+57/60+23.4/3600),294);
 const t=new Date(Date.UTC(2026,0,1));const pol=A.Equator(A.Body.Star1,t,new A.Observer(0,0,0),true,true),sig=A.Equator(A.Body.Star2,t,new A.Observer(0,0,0),true,true);
 out.T3={polarisDecOfDate:+pol.dec.toFixed(3),polarDist:+(90-pol.dec).toFixed(3)};out.T9={sigOctDecOfDate:+sig.dec.toFixed(3),polarDist:+(90+sig.dec).toFixed(3)}}
console.log(JSON.stringify(out,null,1));

// ---------- Review fixes: least-squares H over all measured noon angles; Test 10 both Ostia sunsets with that H
{const pts=[[out.T8.Granada.flatD,52.86],[out.T8.Caude.flatD,49.30],[out.T8.Caude.flatD,50.00]];
 const sse=H=>pts.reduce((s,[d,m])=>s+(Math.atan(H/d)/D2R-m)**2,0);let best=0,bs=1e9;for(let H=2000;H<=5000;H+=0.5){const s=sse(H);if(s<bs){bs=s;best=H}}
 const H=best;const ls={H,rms:+Math.sqrt(bs/pts.length).toFixed(3),Granada:+(Math.atan(H/out.T8.Granada.flatD)/D2R).toFixed(2),Caude:+(Math.atan(H/out.T8.Caude.flatD)/D2R).toFixed(2)};
 const two=[[out.T8.Granada.flatD,52.86],[out.T8.Caude.flatD,49.65]];let b2=0,s2=1e9;for(let h=2000;h<=5000;h+=0.5){const s=two.reduce((a,[d,m])=>a+(Math.atan(h/d)/D2R-m)**2,0);if(s<s2){s2=s;b2=h}}ls.H_usingCaudeMean=b2;
 out.LS=ls;
 const o={lat:41.735,lon:12.282},ob=new A.Observer(o.lat,o.lon,0),D1=1920.24;
 out.T10b=[[2011,1,2,1947.6,1970],[2009,7,11,1894,1865.2]].map(([y,mo,d,eph,meas])=>{
  const ss=A.SearchRiseSet(A.Body.Sun,ob,-1,new Date(Date.UTC(y,mo,d,6)),1).date;const rS=A.Equator(A.Body.Sun,ss,ob,true,false).dist;
  const tr=A.SearchHourAngle(A.Body.Sun,ob,0,new A.AstroTime(new Date(Date.UTC(y,mo,d,0))));const rN=A.Equator(A.Body.Sun,tr.time,ob,true,false).dist;
  const fN=feDist(o,positions(tr.time.date.getTime()).sun),sN=Math.hypot(fN,H),sS=Math.hypot(RISE_R,H),ratio=sN/sS,noon=D1/rN;
  return {date:`${y}-${mo+1}-${d}`,sunsetUTC:ss.toISOString(),rS:+rS.toFixed(6),rN:+rN.toFixed(6),globeSet:+(D1/rS).toFixed(1),globeNoon:+noon.toFixed(1),flatNoonHoriz:Math.round(fN),slantN:Math.round(sN),slantS:Math.round(sS),ratio:+ratio.toFixed(3),flatSet:Math.round(noon*ratio),eph,meas,
   dGlobe:+((meas/(D1/rS)-1)*100).toFixed(2),dFlat:+((meas/(noon*ratio)-1)*100).toFixed(1)}});}
console.log('REVIEW',JSON.stringify({LS:out.LS,T10b:out.T10b}));
