// Aug 2, 2027 total solar eclipse: path, limits, partial zones, live frames, city durations.
// Uses astronomy-engine (same library the app vendors). Run: node tools/eclipse-2027.js > data/eclipse-2027-08-02.json
const A=require('astronomy-engine');
const D=Math.PI/180, AU=149597870.7, RM=1737.4, RS=695700, RE=6378.137, F=1/298.257223563, E2=F*(2-F);
const T0=Date.UTC(2027,7,2,0,0,0);
// ---- per-time context: Sun and Moon geocentric vectors in EQD (km), sidereal angle
function ctx(ms){const t=A.MakeTime(new Date(ms)),R=A.Rotation_EQJ_EQD(t);
  const v=b=>{const g=A.RotateVector(R,A.GeoVector(b,t,true));return [g.x*AU,g.y*AU,g.z*AU]};
  return {ms,S:v(A.Body.Sun),M:v(A.Body.Moon),g:A.SiderealTime(t)*15*D}}
function obs(c,la,lo){const p=la*D,th=lo*D+c.g,s=Math.sin(p),N=RE/Math.sqrt(1-E2*s*s);return [N*Math.cos(p)*Math.cos(th),N*Math.cos(p)*Math.sin(th),N*(1-E2)*s]}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>Math.sqrt(dot(a,a));
// circumstance at (la,lo,t): sep, rs, rm (radians), sun altitude (deg)
function at(c,la,lo){const o=obs(c,la,lo),s=sub(c.S,o),m=sub(c.M,o),ns=nrm(s),nm=nrm(m);
  const sep=Math.acos(Math.min(1,dot(s,m)/ns/nm)),rs=Math.asin(RS/ns),rm=Math.asin(RM/nm);
  const p=la*D,th=lo*D+c.g,up=[Math.cos(p)*Math.cos(th),Math.cos(p)*Math.sin(th),Math.sin(p)];
  return {sep,rs,rm,alt:Math.asin(dot(s,up)/ns)/D}}
function obsc(sep,rs,rm){if(sep>=rs+rm)return 0;if(sep<=rm-rs)return 1;if(sep<=rs-rm)return (rm*rm)/(rs*rs);
  const a=Math.acos((sep*sep+rs*rs-rm*rm)/(2*sep*rs)),b=Math.acos((sep*sep+rm*rm-rs*rs)/(2*sep*rm));
  return (rs*rs*(a-Math.sin(2*a)/2)+rm*rm*(b-Math.sin(2*b)/2))/(Math.PI*rs*rs)}
const OK=a=>a.alt>-0.833;
// ---- center line: shadow axis hits the ellipsoid
function center(c){const u=sub(c.M,c.S),n=nrm(u),d=[u[0]/n,u[1]/n,u[2]/n],k=1/Math.sqrt(1-E2);
  const O=[c.M[0],c.M[1],c.M[2]*k],V=[d[0],d[1],d[2]*k],a=dot(V,V),b=2*dot(O,V),cc=dot(O,O)-RE*RE,disc=b*b-4*a*cc;if(disc<0)return null;
  const t=(-b-Math.sqrt(disc))/(2*a),P=[c.M[0]+d[0]*t,c.M[1]+d[1]*t,c.M[2]+d[2]*t];
  let lo=(Math.atan2(P[1],P[0])-c.g)/D;lo=((lo%360)+540)%360-180;const r=Math.hypot(P[0],P[1]);let la=Math.atan2(P[2],r*(1-E2));
  return [la/D,lo]}
const R6=x=>Math.round(x*1000)/1000;
// destination point (spherical, fine for ~300 km)
function dest(la,lo,brg,km){const d=km/6371,p=la*D,b=brg*D,p2=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(b)),l2=lo*D+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(p2));return [p2/D,((l2/D)%360+540)%360-180]}
function bearing(a,b){const p1=a[0]*D,p2=b[0]*D,dl=(b[1]-a[1])*D;return Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))/D}
// ---- totality test over time near ms (min of sep-(rm-rs))
const cache=new Map();const C=ms=>{let c=cache.get(ms);if(!c){c=ctx(ms);cache.set(ms,c)}return c};
function minMargin(la,lo,ms){let best=1;for(let k=-900;k<=900;k+=20){const a=at(C(ms+k*1000),la,lo);if(!OK(a))continue;const m=a.sep-(a.rm-a.rs);if(m<best)best=m}return best}
// ---- 1. center line every minute
const center1=[];let first=null,last=null;
for(let m=6*60;m<=14*60;m++){const ms=T0+m*6e4,c=C(ms),p=center(c);if(!p)continue;const a=at(c,p[0],p[1]);const tot=a.sep<a.rm-a.rs;if(!tot)continue;
  center1.push([m,R6(p[0]),R6(p[1]),Math.round(a.alt*10)/10]);}
// ---- 2. limits: perpendicular march from each center point
const north=[],south=[];
for(let i=0;i<center1.length;i++){const [m,la,lo]=center1[i],nb=center1[Math.min(i+1,center1.length-1)],pb=center1[Math.max(i-1,0)];
  const br=bearing([pb[1],pb[2]],[nb[1],nb[2]]),ms=T0+m*6e4;
  for(const [side,arr] of [[-90,north],[90,south]]){let lo0=0,hi=400;
    if(minMargin(...dest(la,lo,br+side,hi),ms)<0){arr.push(null);continue}
    for(let k=0;k<16;k++){const mid=(lo0+hi)/2;minMargin(...dest(la,lo,br+side,mid),ms)<0?lo0=mid:hi=mid}
    const p=dest(la,lo,br+side,(lo0+hi)/2);arr.push([R6(p[0]),R6(p[1])])}}
// ---- 3. max obscuration over the event on a 1° grid (Sun up)
const GLA=[-45,80],GLO=[-90,140],gw=GLO[1]-GLO[0]+1,gh=GLA[1]-GLA[0]+1,grid=new Float32Array(gw*gh);
const TT=[];for(let m=5*60;m<=15*60;m+=4)TT.push(C(T0+m*6e4));
for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const la=GLA[0]+j,lo=GLO[0]+i;let b=0;for(const c of TT){const a=at(c,la,lo);if(!OK(a))continue;const o=obsc(a.sep,a.rs,a.rm);if(o>b)b=o}grid[j*gw+i]=b}
// marching squares -> polylines
function contour(g,w,h,lvl,toLL){const seg=[];const v=(i,j)=>g[j*w+i];
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);const idx=(a>=lvl)|(b>=lvl)<<1|(c>=lvl)<<2|(d>=lvl)<<3;if(idx===0||idx===15)continue;
    const e=[];const L=(x0,y0,x1,y1,v0,v1)=>{const t=(lvl-v0)/(v1-v0);return [x0+(x1-x0)*t,y0+(y1-y0)*t]};
    const E=[ (a>=lvl)!==(b>=lvl)?L(i,j,i+1,j,a,b):null, (b>=lvl)!==(c>=lvl)?L(i+1,j,i+1,j+1,b,c):null,(c>=lvl)!==(d>=lvl)?L(i+1,j+1,i,j+1,c,d):null,(d>=lvl)!==(a>=lvl)?L(i,j+1,i,j,d,a):null].filter(Boolean);
    if(E.length===2)seg.push(E);else if(E.length===4){seg.push([E[0],E[1]]);seg.push([E[2],E[3]])}}
  // chain
  const key=p=>p[0].toFixed(4)+','+p[1].toFixed(4),map=new Map();seg.forEach((s,k)=>{for(const p of s){const q=key(p);(map.get(q)||map.set(q,[]).get(q)).push(k)}});
  const used=new Uint8Array(seg.length),lines=[];
  for(let k=0;k<seg.length;k++){if(used[k])continue;used[k]=1;let line=[seg[k][0],seg[k][1]];
    for(const dir of [1,0]){let go=true;while(go){go=false;const end=dir?line[line.length-1]:line[0];for(const n of map.get(key(end))||[]){if(used[n])continue;used[n]=1;const s=seg[n],nx=key(s[0])===key(end)?s[1]:s[0];dir?line.push(nx):line.unshift(nx);go=true;break}}}
    lines.push(line.map(p=>toLL(p)).map(([la,lo])=>[R6(la),R6(lo)]))}
  return lines.filter(l=>l.length>2)}
const gLL=p=>[GLA[0]+p[1],GLO[0]+p[0]];
const zones={any:contour(grid,gw,gh,0.0001,gLL),p50:contour(grid,gw,gh,0.5,gLL),p90:contour(grid,gw,gh,0.9,gLL)};
// ---- 4. live frames every 2 minutes: umbra outline + instantaneous partial outlines
const frames=[];
for(let m=7*60;m<=13*60;m+=3){const ms=T0+m*6e4,c=C(ms);const f={m};
  const p=center(c);if(p){const a=at(c,p[0],p[1]);if(a.sep<a.rm-a.rs){f.c=[R6(p[0]),R6(p[1])];const ring=[];
    for(let b=0;b<360;b+=12){let lo0=0,hi=300;for(let k=0;k<14;k++){const mid=(lo0+hi)/2,q=dest(p[0],p[1],b,mid),z=at(c,q[0],q[1]);(z.sep<z.rm-z.rs)?lo0=mid:hi=mid}ring.push(dest(p[0],p[1],b,(lo0+hi)/2).map(R6))}f.u=ring}}
  const g2=new Float32Array(gw*gh);let any=0;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const a=at(c,GLA[0]+j,GLO[0]+i);const o=OK(a)?obsc(a.sep,a.rs,a.rm):0;g2[j*gw+i]=o;if(o>0)any=1}
  if(!any&&!f.c)continue;
  f.any=contour(g2,gw,gh,0.0001,gLL);f.p50=contour(g2,gw,gh,0.5,gLL);f.p90=contour(g2,gw,gh,0.9,gLL);
  frames.push(f)}
// ---- 5. cities (engine's local eclipse search) vs posted values
const CITY=[['Luxor, Egypt',25.687,32.639,381],['Benghazi, Libya',32.117,20.068,369],['Jeddah, Saudi Arabia',21.543,39.173,358],['Sfax, Tunisia',34.740,10.760,339],['Oran, Algeria',35.697,-0.633,308],['Tangier, Morocco',35.759,-5.834,291],['Gibraltar',36.140,-5.353,267],['Bosaso, Somalia',11.284,49.182,243],['Cádiz, Spain',36.527,-6.288,174],["Sana'a, Yemen",15.369,44.191,145],['Málaga, Spain',36.721,-4.421,111]];
const cities=CITY.map(([n,la,lo,posted])=>{const e=A.SearchLocalSolarEclipse(new Date(T0-3*864e5),new A.Observer(la,lo,0));
  const dur=e.total_begin&&e.total_end?Math.round((e.total_end.time.date-e.total_begin.time.date)/1000):0;
  return {n,la,lo,dur,posted,start:e.total_begin?e.total_begin.time.date.toISOString().slice(11,19):null,alt:Math.round(e.peak.altitude*10)/10}});
const g=A.SearchGlobalSolarEclipse(new Date(T0-3*864e5));
const out={date:'2027-08-02',kind:g.kind,greatest:{utc:g.peak.date.toISOString(),lat:R6(g.latitude),lon:R6(g.longitude)},
  nasa:{utc:'2027-08-02T10:06:37Z',lat:25.503,lon:33.183,dur:'6m 22.6s',width_km:257.7,longest:'6m 23.2s at 26°48.9′N 31°07.9′E',src:'https://eclipsewise.com/solar/SEprime/2001-2100/SE2027Aug02Tprime.html'},
  posted_src:'@todayyearsold Instagram post, Dec 2026 (city list)',
  center:center1,north,south,zones,frames,cities,
  method:'astronomy-engine: Sun/Moon geocentric vectors, WGS-84 observer, topocentric disk overlap; limits by perpendicular bisection; partial zones by 1° grid, 4-min steps, Sun above −0.833°'};
// ---- compact: thin contour points (keep ≥0.6° apart), 0.1° rounding for zones/frames, 0.01° for path
const thin=l=>{const o=[l[0]];for(let k=1;k<l.length-1;k++){const p=o[o.length-1];if(Math.hypot(l[k][0]-p[0],l[k][1]-p[1])>=1.0)o.push(l[k])}o.push(l[l.length-1]);return o.map(([a,b])=>[Math.round(a*10)/10,Math.round(b*10)/10])};
const TL=ls=>ls.map(thin);for(const k of ['any','p50','p90'])out.zones[k]=TL(out.zones[k]);
for(const f of out.frames){for(const k of ['any','p50','p90'])f[k]=TL(f[k]);if(f.u)f.u=f.u.map(([a,b])=>[Math.round(a*100)/100,Math.round(b*100)/100])}
const r2=p=>p&&[Math.round(p[0]*100)/100,Math.round(p[1]*100)/100];out.north=out.north.map(r2);out.south=out.south.map(r2);out.center=out.center.map(([m,a,b,h])=>[m,Math.round(a*100)/100,Math.round(b*100)/100,h]);
process.stdout.write(JSON.stringify(out));
console.error('center pts',center1.length,'first',center1[0],'last',center1[center1.length-1],'frames',frames.length,'zones',zones.any.length,zones.p50.length,zones.p90.length,'nulls N/S',north.filter(x=>!x).length,south.filter(x=>!x).length);
console.error(cities.map(c=>c.n+' '+c.dur+'s (posted '+c.posted+')').join('\n'));
