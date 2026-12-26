/* Dome light: physics core for dome-light.html (also loaded by node for tests: tools/dome-light/).
   Flat disk: North Pole at the center, a place at radius (90 - lat) x 69.09 mi, the rim (South Pole) at 12,436.2 mi.
   Units: miles and degrees unless named. Every flat model uses the same Sun (height H over the subsolar point) and the
   same scoring; only the optics differ. The globe column uses astronomy-engine directly. */
(function(root){
'use strict';
const D=Math.PI/180;
const MI=69.09, RIM=180*MI;              // 12,436.2 mi
const R_E=6371/1.609344;                  // Earth mean radius in mi (3,958.8), only used to express k as in surveying
const R_SUN_KM=695700;                    // NASA Sun fact sheet, volumetric mean radius
const N={air:1.000273,water:1.333,vac:1.0,glass:1.50,silica:1.458,ice:1.31};
const MOON_SUN=Math.pow(10,(26.832-12.74)/2.5); // Sun / full Moon brightness from apparent magnitudes
const feXY=(lat,lon)=>{const r=(90-lat)*MI;return [r*Math.sin(lon*D),r*Math.cos(lon*D)]};
const v3=(x,y,z)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),nrm=a=>mul(a,1/len(a)),
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// ---------- Sun position from astronomy-engine (the app's ephemeris)
function subsolar(A,date){const t=A.MakeTime(date);const v=A.GeoVector(A.Body.Sun,t,true);
  const e=A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(t),v));let lon=(e.ra-A.SiderealTime(t))*15;lon=((lon%360)+540)%360-180;
  return {lat:e.dec,lon,au:len([v.x,v.y,v.z])}}

// ---------- defaults (each one is a control on the page)
function defaults(){return {H:3000,rSun:16,emit:'cone',alpha:Math.atan(8794/3000)/D,domeC:RIM,mode:'none',R:0.9,
  shell:'glass',inside:'air',outside:'vac',tShell:1,k:0.13,hL:null,albedo:0}}
function hLayer(M){ // refraction layer thickness (mi); default: where a linear gradient of k/R uses up air's refractivity
  if(M.hL!=null&&M.hL>0)return Math.min(M.hL,M.H-1);const g=Math.abs(M.k)/R_E;return g>0?Math.min((N.air-1)/g,M.H-1):1}
function nTop(M){const g=-M.k/R_E;return Math.max(1,N.air+g*hLayer(M))} // index above the layer (never below vacuum)
function gradOf(M){const h=hLayer(M);return (nTop(M)-N.air)/h} // dn/dz actually used (per mi)

// ---------- refraction: stratified layer n(z) = n0 + g z on 0..hL, straight above. Invariant n cos(e) = C.
// horizontal run inside the layer between indices na and nb for invariant C (analytic for a linear gradient)
function layerRun(C,na,nb,g,h){if(Math.abs(g)<1e-15){const c=C/na;return h*c/Math.sqrt(Math.max(1e-30,1-c*c))}
  return Math.abs(C/g*(Math.acosh(Math.max(1,nb/C))-Math.acosh(Math.max(1,na/C))))}
// x reached at height Hs by a ray leaving the ground at elevation e0 (deg); null if it never gets out of the layer
function refrRun(M,e0,Hs){const n0=N.air,nt=nTop(M),h=hLayer(M),g=gradOf(M),C=n0*Math.cos(e0*D);
  if(C>Math.min(n0,nt)+1e-15)return null;const ct=C/nt,st=Math.sqrt(Math.max(0,1-ct*ct));if(st<1e-12)return Infinity;
  return layerRun(C,n0,nt,g,h)+(Hs-h)*ct/st}
// apparent elevation of a point at height Hs, horizontal distance d; null if no ray connects
function refrElev(M,d,Hs){const n0=N.air,nt=nTop(M),lo=Math.acos(Math.min(1,Math.min(n0,nt)/n0))/D;
  let a=lo+1e-9,b=90;const xa=refrRun(M,a,Hs);if(xa!==null&&xa!==Infinity&&xa<d)return null;
  for(let i=0;i<60;i++){const m=(a+b)/2,x=refrRun(M,m,Hs);if(x===null||x>d)a=m;else b=m}return (a+b)/2}

// ---------- the observer's view of the Sun itself (the direct path)
// east unit vector on the flat map: d feXY / d lon = r (cos lon, -sin lon)
function eastOf(lat,lon){return [Math.cos(lon*D),-Math.sin(lon*D)]}
function azAt(lat,lon,v){const [x,y]=feXY(lat,lon),r=Math.hypot(x,y);const n=r<1e-6?[0,-1]:[-x/r,-y/r],e=eastOf(lat,lon);
  return ((Math.atan2(v[0]*e[0]+v[1]*e[1],v[0]*n[0]+v[1]*n[1])/D)+360)%360}
function inCone(M,dh,Hs){return M.emit==='iso'||Math.atan2(dh,Hs)/D<=M.alpha+1e-12}
// elevation of the Sun's center and of its top and bottom points (vertical sphere extremes) for the model
function directView(M,s,lat,lon){const [ox,oy]=feXY(lat,lon),sx=feXY(s.lat,s.lon);const v=[sx[0]-ox,sx[1]-oy],dh=Math.hypot(v[0],v[1]);
  const L=Math.hypot(dh,M.H),diam=2*Math.atan(M.rSun/L)/D,az=azAt(lat,lon,v),cone=inCone(M,dh,M.H);let el,elTop,elBot;
  if(M.mode==='refr'){el=refrElev(M,dh,M.H);elTop=refrElev(M,dh,M.H+M.rSun);elBot=refrElev(M,dh,M.H-M.rSun)}
  else{el=Math.atan2(M.H,dh)/D;elTop=Math.atan2(M.H+M.rSun,dh)/D;elBot=Math.atan2(M.H-M.rSun,dh)/D}
  const upper=elTop!==null&&elTop>0, lower=elBot!==null&&elBot>0;
  const vis=cone&&upper;const bright=vis&&el!==null?Math.pow(M.H/L,2)*Math.sin(el*D):0;
  return {vis,cone,el,elTop,elBot,az,diam,L,dh,bright,lowerVisible:cone&&lower}}

// ---------- globe (astronomy-engine)
function globeView(A,date,lat,lon){const ob=new A.Observer(lat,lon,0),eq=A.Equator(A.Body.Sun,date,ob,true,true),h=A.Horizon(date,ob,eq.ra,eq.dec,'normal');
  const diam=2*Math.atan(R_SUN_KM/(eq.dist*A.KM_PER_AU))/D;return {el:h.altitude,az:h.azimuth,diam,vis:h.altitude>-0.833,bright:Math.max(0,Math.sin(h.altitude*D)),au:eq.dist}}
function globeEvents(A,lat,lon,t0){const ob=new A.Observer(lat,lon,0);const r=A.SearchRiseSet(A.Body.Sun,ob,+1,t0,1),s=A.SearchRiseSet(A.Body.Sun,ob,-1,t0,1);
  const f=x=>{if(!x)return null;const d=x.date,eq=A.Equator(A.Body.Sun,d,ob,true,true),h=A.Horizon(d,ob,eq.ra,eq.dec,'normal');return {t:d.getTime(),az:h.azimuth}};
  return {rise:f(r),set:f(s)}}
// time for the Sun's disk to go from lower limb on the horizon to upper limb gone (globe, standard refraction)
function globeSetDuration(A,lat,lon,t0){const ob=new A.Observer(lat,lon,0);const s=A.SearchRiseSet(A.Body.Sun,ob,-1,t0,1);if(!s)return null;
  const limb=(ms,sgn)=>{const d=new Date(ms),eq=A.Equator(A.Body.Sun,d,ob,true,true),h=A.Horizon(d,ob,eq.ra,eq.dec,null),sd=Math.atan(R_SUN_KM/(eq.dist*A.KM_PER_AU))/D,tru=h.altitude+sgn*sd;return tru+A.Refraction('normal',tru)};
  const root=(sgn)=>{let a=s.date.getTime()-1800e3,b=s.date.getTime()+1800e3;for(let i=0;i<60;i++){const m=(a+b)/2;if(limb(m,sgn)>0)a=m;else b=m}return (a+b)/2};
  return (root(+1)-root(-1))/1000}

// ---------- flat events: scan one day (from t0 ms, 24 h) for the model's sunrise/sunset (visibility changes)
function flatDay(A,M,lat,lon,t0,stepMin){stepMin=stepMin||4;const out={samples:[],rise:null,set:null,always:false,never:false};let prev=null,nUp=0,n=0;
  const at=ms=>{const s=subsolar(A,new Date(ms));return directView(M,s,lat,lon)};
  const edge=(a,b,va)=>{for(let i=0;i<40;i++){const m=(a+b)/2;if(at(m).vis===va)a=m;else b=m}return (a+b)/2};
  for(let ms=t0;ms<=t0+864e5;ms+=stepMin*6e4){const v=at(ms);n++;if(v.vis)nUp++;out.samples.push({t:ms,...v});
    if(prev&&prev.vis!==v.vis){const te=edge(prev.t,ms,prev.vis),vv=at(prev.vis?te-500:te+500),after=at(prev.vis?te+500:te-500);
      const ev={t:te,az:vv.az,el:vv.el,elTop:vv.elTop,elBot:vv.elBot,diam:vv.diam,cause:after.cone?'horizon':'cone'};
      if(!prev.vis&&!out.rise)out.rise=ev;if(prev.vis&&!out.set)out.set=ev}
    prev={t:ms,vis:v.vis}}
  out.always=nUp===n;out.never=nUp===0;return out}
// duration of the model's sunset: lower limb hidden -> upper limb hidden. Only a horizon sunset has one.
function flatSetDuration(A,M,lat,lon,ev){if(!ev||ev.cause!=='horizon')return null; // went out at the spotlight edge, still high in the sky
  const at=ms=>directView(M,subsolar(A,new Date(ms)),lat,lon),setT=ev.t;let a=null;
  for(let dt=10e3;dt<=3*3600e3;dt+=10e3){if(at(setT-dt).lowerVisible){a=setT-dt;break}}if(a===null)return null;let b=setT;
  for(let i=0;i<40;i++){const m=(a+b)/2;if(at(m).lowerVisible)a=m;else b=m}return (setT-(a+b)/2)/1000}
// light returned by the dome onto the night side (cells the Sun does not reach directly), as a fraction of the Sun overhead
function nightReturned(A,M,ms,n){if(M.mode!=='mirror'&&M.mode!=='snow')return {mean:0,limit:0,n:0};const s=subsolar(A,new Date(ms)),tr=new Tracer(M,s,64);tr.run(n||40000);
  const G=tr.G,q=feXY(s.lat,s.lon);let sum=0,cnt=0;for(let j=0;j<G;j++)for(let i=0;i<G;i++){const x=-RIM+(i+0.5)*2*RIM/G,y=-RIM+(j+0.5)*2*RIM/G;if(Math.hypot(x,y)>RIM)continue;
    if(inCone(M,Math.hypot(x-q[0],y-q[1]),M.H))continue;sum+=tr.rel(tr.ind,j*G+i);cnt++}
  const A_=Math.pow(2*RIM/G,2),E0=1/tr.omega/(M.H*M.H);return {mean:cnt?sum/cnt:0,limit:cnt?1/(tr.n*A_*cnt)/E0:0,n:tr.n}}

// ---------- Fresnel (unpolarized average of s and p), returns {Rs,Rp,R,tir}
function fresnel(n1,n2,ci){const si=Math.sqrt(Math.max(0,1-ci*ci)),st=n1/n2*si;if(st>=1)return {Rs:1,Rp:1,R:1,tir:true};
  const ct=Math.sqrt(1-st*st),rs=(n1*ci-n2*ct)/(n1*ci+n2*ct),rp=(n2*ci-n1*ct)/(n2*ci+n1*ct);return {Rs:rs*rs,Rp:rp*rp,R:(rs*rs+rp*rp)/2,tir:false,ct}}
// thin shell seen from inside: inner face (nIn->nSh) and outer face (nSh->nOut), incoherent multiple reflections per polarization
function shellR(M,ci){const nI=N[M.inside],nS=N[M.shell],nO=N[M.outside];const f1=fresnel(nI,nS,ci);if(f1.tir)return {R:1,tir:'inner',T:0};
  const f2=fresnel(nS,nO,f1.ct);const slab=(r1,r2)=>r2>=1?1:r1+(1-r1)*(1-r1)*r2/(1-r1*r2);
  const Rs=slab(f1.Rs,f2.Rs),Rp=slab(f1.Rp,f2.Rp);return {R:(Rs+Rp)/2,tir:f2.tir?'outer':'',T:1-(Rs+Rp)/2}}
function domeR(M,ci){if(M.mode==='mirror')return {R:M.R,tir:''};if(M.mode==='snow')return shellR(M,ci);return {R:0,tir:''}}

// ---------- dome (ellipsoid of revolution, semi-axes a = rim, c = height); inner surface
function domeHit(o,d,a,c){const A_=(d[0]*d[0]+d[1]*d[1])/(a*a)+d[2]*d[2]/(c*c),B=2*((o[0]*d[0]+o[1]*d[1])/(a*a)+o[2]*d[2]/(c*c)),
  Cc=(o[0]*o[0]+o[1]*o[1])/(a*a)+o[2]*o[2]/(c*c)-1,disc=B*B-4*A_*Cc;if(disc<0)return null;const sq=Math.sqrt(disc),t1=(-B-sq)/(2*A_),t2=(-B+sq)/(2*A_);
  const eps=1e-7*Math.max(a,c);if(t1>eps)return t1;if(t2>eps)return t2;return null}
const domeN=(p,a,c)=>nrm([p[0]/(a*a),p[1]/(a*a),p[2]/(c*c)]); // outward
const domeP=(th,ph,a,c)=>[a*Math.sin(th)*Math.cos(ph),a*Math.sin(th)*Math.sin(ph),c*Math.cos(th)];
const reflect=(d,n)=>sub(d,mul(n,2*dot(d,n)));
function refract(d,n,n1,n2){ // n faces against d (dot(d,n)<0); returns new dir or null (TIR)
  const ci=-dot(d,n),r=n1/n2,k=1-r*r*(1-ci*ci);if(k<0)return null;return nrm(add(mul(d,r),mul(n,r*ci-Math.sqrt(k))))}

// ---------- ghost suns: points on the dome that reflect the Sun into the observer's eye (law of reflection), by search
function ghosts(M,S,O){if(M.mode!=='mirror'&&M.mode!=='snow')return [];const a=RIM,c=M.domeC;
  const err=(th,ph)=>{const P=domeP(th,ph,a,c),n=domeN(P,a,c),u=nrm(sub(O,P)),w=nrm(sub(S,P)),b=nrm(add(u,w));return 1+dot(b,n)};
  const nt=46,np=96,G=[];for(let i=0;i<nt;i++){const row=[];for(let j=0;j<np;j++)row.push(err((i+0.5)/nt*Math.PI/2*0.999,j/np*2*Math.PI));G.push(row)}
  const cand=[];for(let i=0;i<nt;i++)for(let j=0;j<np;j++){const e=G[i][j];let m=true;
    for(let di=-1;di<=1&&m;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const ii=i+di;if(ii<0||ii>=nt)continue;if(G[ii][(j+dj+np)%np]<e){m=false;break}}
    if(m&&e<0.05)cand.push([(i+0.5)/nt*Math.PI/2*0.999,j/np*2*Math.PI])}
  const out=[];for(const c0 of cand){const r=refine(err,c0[0],c0[1]);if(r.e>1e-10||r.th>Math.PI/2)continue;
    if(out.some(g=>Math.abs(g.th-r.th)<1e-4&&Math.abs(((g.ph-r.ph+3*Math.PI)%(2*Math.PI))-Math.PI)<1e-4))continue;
    const P=domeP(r.th,r.ph,a,c),n=domeN(P,a,c),u=nrm(sub(P,O)),w=nrm(sub(P,S));
    if(!(M.emit==='iso'||Math.acos(-w[2])/D<=M.alpha))continue; // that ray was never emitted by a spotlight
    const cosI=dot(nrm(sub(O,P)),mul(n,-1));const RR=domeR(M,cosI);
    // image size: move the Sun by delta along two directions across the line of sight and re-solve
    const del=Math.max(1,M.rSun*0.5),e1=nrm(cross(w,Math.abs(w[2])<0.9?[0,0,1]:[1,0,0])),e2=nrm(cross(w,e1));
    const img=dS=>{const S2=add(S,dS);const er=(th,ph)=>{const P=domeP(th,ph,a,c),n=domeN(P,a,c),u=nrm(sub(O,P)),w=nrm(sub(S2,P)),b=nrm(add(u,w));return 1+dot(b,n)};
      const q=refine(er,r.th,r.ph);return nrm(sub(domeP(q.th,q.ph,a,c),O))};
    const j1=sub(img(mul(e1,del)),u),j2=sub(img(mul(e2,del)),u);const area=len(cross(j1,j2))/(del*del); // sr per mi^2 of Sun cross-section
    const omega=Math.PI*M.rSun*M.rSun*area,omegaBelow=Math.PI*Math.pow(M.rSun/M.H,2);
    const el=Math.asin(u[2])/D,ox=O[0],oy=O[1],r0=Math.hypot(ox,oy),nn=r0<1e-6?[0,-1]:[-ox/r0,-oy/r0];
    const E=r0<1e-6?[1,0]:[oy/r0,-ox/r0]; // east = (cos lon, -sin lon)
    const az=((Math.atan2(u[0]*E[0]+u[1]*E[1],u[0]*nn[0]+u[1]*nn[1])/D)+360)%360;
    out.push({th:r.th,ph:r.ph,P,el,az,incidence:Math.acos(Math.min(1,cosI))/D,R:RR.R,tir:RR.tir,omega,diam:2*Math.sqrt(omega/Math.PI)/D,
      flux:RR.R*omega/omegaBelow,irr:RR.R*omega/omegaBelow*Math.max(0,Math.sin(el*D))})}
  return out.sort((x,y)=>y.flux-x.flux)}
function refine(f,th,ph){let s=0.02,e=f(th,ph);for(let it=0;it<400&&s>1e-12;it++){let best=e,bt=th,bp=ph;
  for(const [dt,dp] of [[s,0],[-s,0],[0,s],[0,-s],[s,s],[-s,-s],[s,-s],[-s,s]]){const t2=Math.min(Math.PI/2*0.99999,Math.max(1e-9,th+dt)),v=f(t2,ph+dp);if(v<best){best=v;bt=t2;bp=ph+dp}}
  if(best<e){e=best;th=bt;ph=bp}else s*=0.5}return {th,ph,e}}
function obs3(lat,lon){const p=feXY(lat,lon);return [p[0],p[1],0.001]} // eye just above the ground
function sun3(M,s){const p=feXY(s.lat,s.lon);return [p[0],p[1],M.H]}

// ---------- Monte Carlo light map: trace rays from the Sun through the chosen optics to the disk
function Tracer(M,s,G){this.M=M;this.G=G||160;this.S=sun3(M,s);this.dir=new Float64Array(this.G*this.G);this.ind=new Float64Array(this.G*this.G);
  this.n=0;this.lost=0;this.toDome=0;this.seed=12345;this.cosA=Math.cos(Math.min(180,M.alpha)*D);this.omega=M.emit==='iso'?4*Math.PI:2*Math.PI*(1-this.cosA)}
Tracer.prototype.rnd=function(){let t=this.seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
Tracer.prototype.emitDir=function(){const u=this.rnd(),v=this.rnd();const cz=this.M.emit==='iso'?1-2*u:1-u*(1-this.cosA);const sz=Math.sqrt(Math.max(0,1-cz*cz)),p=2*Math.PI*v;
  return this.M.emit==='iso'?[sz*Math.cos(p),sz*Math.sin(p),cz]:[sz*Math.cos(p),sz*Math.sin(p),-cz]};
Tracer.prototype.deposit=function(p,w,indirect){const G=this.G,i=Math.floor((p[0]+RIM)/(2*RIM)*G),j=Math.floor((p[1]+RIM)/(2*RIM)*G);if(i<0||j<0||i>=G||j>=G)return;(indirect?this.ind:this.dir)[j*G+i]+=w};
// trace one ray; rec (optional) collects path points for drawing
Tracer.prototype.trace=function(o,d,w,rec){const M=this.M,a=RIM,c=M.domeC;let indirect=false,bounces=0;
  for(let step=0;step<40&&w>1e-5;step++){
    // refraction layer: handled analytically where the ray crosses z = hL going down
    let tG=d[2]<0?-o[2]/d[2]:Infinity;
    if(M.mode==='refr'&&d[2]<0&&o[2]>hLayer(M)){const h=hLayer(M),t1=(o[2]-h)/-d[2],p1=add(o,mul(d,t1));
      const tD=domeHit(o,d,a,c);if(tD!==null&&tD<t1){o=add(o,mul(d,tD));if(rec)rec.push(o);this.toDome+=w;return}
      if(Math.hypot(p1[0],p1[1])>a){this.lost+=w;return}
      if(rec)rec.push(p1);const hor=Math.hypot(d[0],d[1]),cosT=hor,nt=nTop(M),n0=N.air,g=gradOf(M),C=nt*cosT,ux=hor>1e-12?d[0]/hor:0,uy=hor>1e-12?d[1]/hor:0;
      if(C<=n0){ // reaches the ground
        const run=layerRun(C,nt,n0,g,h),ce=C/n0,se=Math.sqrt(Math.max(0,1-ce*ce));const pg=[p1[0]+ux*run,p1[1]+uy*run,0];
        if(Math.hypot(pg[0],pg[1])>a){this.lost+=w;return}if(rec)rec.push(pg);this.deposit(pg,w,indirect);
        if(M.albedo>0){w*=M.albedo;indirect=true;o=pg;d=this.lambert();if(rec)return;continue}return}
      else{ // turns back up inside the layer (index rises upward)
        const run=2*layerRun(C,nt,C,g,h);const pt=[p1[0]+ux*run,p1[1]+uy*run,h];if(rec)rec.push(pt);o=pt;d=[d[0],d[1],-d[2]];continue}}
    const tD=domeHit(o,d,a,c);
    if(tG<Infinity&&(tD===null||tG<tD)){const p=add(o,mul(d,tG));if(Math.hypot(p[0],p[1])>a){this.lost+=w;return}
      if(rec)rec.push(p);this.deposit(p,w,indirect);if(M.albedo>0&&!rec){w*=M.albedo;indirect=true;o=[p[0],p[1],1e-6];d=this.lambert();continue}return}
    if(tD===null){this.lost+=w;return}
    const p=add(o,mul(d,tD));if(rec)rec.push(p);this.toDome+=w;
    if(M.mode==='mirror'){const n=domeN(p,a,c);d=reflect(d,n);w*=M.R;o=p;indirect=true;bounces++;continue}
    if(M.mode==='snow'){const r=this.shell(p,d,rec);if(!r){this.lost+=w;return}o=r.o;d=r.d;indirect=true;bounces++;continue}
    this.lost+=w;return}
  this.lost+=w};
Tracer.prototype.lambert=function(){const u=this.rnd(),v=this.rnd(),r=Math.sqrt(u),p=2*Math.PI*v;return [r*Math.cos(p),r*Math.sin(p),Math.sqrt(Math.max(0,1-u))]};
// real ray tracing through the shell: inner ellipsoid (a,c), outer (a+t, c+t). Stochastic Fresnel choice at each face (unbiased).
Tracer.prototype.shell=function(p,d,rec){const M=this.M,a=RIM,c=M.domeC,t=M.tShell,nI=N[M.inside],nS=N[M.shell],nO=N[M.outside];
  let o=p,dir=d,inGlass=false;
  for(let k=0;k<30;k++){
    if(!inGlass){ // at inner face from inside
      const n=mul(domeN(o,a,c),-1),ci=-dot(dir,n),f=fresnel(nI,nS,ci);
      if(f.tir||this.rnd()<f.R){return {o,d:reflect(dir,n)}}
      dir=refract(dir,n,nI,nS);inGlass=true;
      const tO=domeHit(o,dir,a+t,c+t);if(tO===null)return null;
      o=add(o,mul(dir,tO));if(o[2]<0)return null;if(rec)rec.push(o);continue}
    // in glass, at the outer face
    const nOut=domeN(o,a+t,c+t),n=mul(nOut,-1),ci=dot(dir,nOut),f=fresnel(nS,nO,ci);
    if(!f.tir&&this.rnd()>=f.R){if(rec){rec.push(add(o,mul(refract(dir,n,nS,nO)||dir,0.06*a)));rec.exit=true}return null} // leaves the dome
    dir=reflect(dir,nOut);
    // travel back to the inner face (or the outer face again for grazing rays)
    const tO2=domeHit(o,dir,a+t,c+t);
    let tt=null;{const B=dir,O=o;const A_=(B[0]*B[0]+B[1]*B[1])/(a*a)+B[2]*B[2]/(c*c),Bq=2*((O[0]*B[0]+O[1]*B[1])/(a*a)+O[2]*B[2]/(c*c)),Cq=(O[0]*O[0]+O[1]*O[1])/(a*a)+O[2]*O[2]/(c*c)-1,ds=Bq*Bq-4*A_*Cq;
      if(ds>=0){const t1=(-Bq-Math.sqrt(ds))/(2*A_);if(t1>1e-9)tt=t1}}
    if(tt===null){if(tO2===null)return null;o=add(o,mul(dir,tO2));if(o[2]<0)return null;if(rec)rec.push(o);continue}
    o=add(o,mul(dir,tt));if(o[2]<0)return null;if(rec)rec.push(o);
    // inner face from the glass side
    const ni=domeN(o,a,c),ci2=dot(dir,mul(ni,-1)),f2=fresnel(nS,nI,ci2);
    if(f2.tir||this.rnd()<f2.R){dir=reflect(dir,ni);const tO3=domeHit(o,dir,a+t,c+t);if(tO3===null)return null;o=add(o,mul(dir,tO3));if(o[2]<0)return null;if(rec)rec.push(o);continue}
    dir=refract(dir,ni,nS,nI);if(!dir)return null;return {o,d:dir}}
  return null};
Tracer.prototype.run=function(count){for(let i=0;i<count;i++){this.trace(this.S,this.emitDir(),1,null);this.n++}};
// irradiance relative to the Sun overhead at height H (cell average)
Tracer.prototype.rel=function(arr,idx){const A_=Math.pow(2*RIM/this.G,2),I=1/this.omega,E0=I/(this.M.H*this.M.H);return arr[idx]/(this.n*A_)/E0};
// rays in the vertical plane through the disk center and the Sun, for the side view
function sidePaths(M,s,count){const tr=new Tracer(M,s,8);tr.seed=777;const S=tr.S,ang=Math.atan2(S[1],S[0]),ux=Math.cos(ang),uy=Math.sin(ang),out=[];
  const lim=M.emit==='iso'?180:Math.min(180,M.alpha);
  for(let i=0;i<count;i++){const t=-lim+(i+0.5)/count*2*lim,zc=M.emit==='iso'?Math.cos(t*D):-Math.cos(t*D);
    const d=[Math.sin(t*D)*ux,Math.sin(t*D)*uy,zc];
    const rec=[S.slice()];tr.trace(S,d,1,rec);out.push(rec)}return {paths:out,ux,uy}}


// ---------- the scorecard: one rule per test, the same for every model
const CITIES={Sydney:{lat:-33.8688,lon:151.2093,tz:11,tzn:'AEDT',rise:'05:40',set:'20:05',src:'timeanddate'},
  'Buenos Aires':{lat:-34.6037,lon:-58.3816,tz:-3,tzn:'ART',rise:'05:37',set:'20:06',src:'timeanddate'},
  'Cape Town':{lat:-33.9249,lon:18.4241,tz:2,tzn:'SAST',rise:'05:31',set:'19:57',src:'timeanddate'},
  'New York':{lat:40.7128,lon:-74.0060,tz:-5,tzn:'EST',rise:'07:16',set:'16:31',src:'timeanddate'},
  Tokyo:{lat:35.6581,lon:139.7414,tz:9,tzn:'JST',rise:'06:47',set:'16:31',src:'NAOJ'}};
const OSTIA={lat:41.735,lon:12.282,tz:1};
const TOL={eqAz:1.5,timeMin:10,sizeLo:0.95,sizeHi:1.05,durLo:171,durHi:209,ghost:1/MOON_SUN,night:1e-6};
const hm=(ms,tz)=>{const d=new Date(ms+tz*3600e3);return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')};
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
const f1=x=>x==null?'—':x.toFixed(1),f2=x=>x.toFixed(2);
function modelOf(M,mode){return {...M,mode}}
function scoreFlat(A,M,opt){opt=opt||{};const out={};
  // T1 Sun's size at sunset / at noon, Ostia, Feb 2 2011
  {const t0=Date.UTC(2011,1,2,-OSTIA.tz),d=flatDay(A,M,OSTIA.lat,OSTIA.lon,t0,4);let mx=null;for(const q of d.samples)if(q.vis&&(!mx||q.el>mx.el))mx=q;
   if(!d.set||!mx)out.T1={s:'ns',v:d.always?'Sun never sets here that day':'Sun never up',m:'No sunset in this model at Ostia on Feb 2, 2011, so there is no sunset size to compare.'};
   else{const r=d.set.diam/mx.diam;out.T1={s:r>=TOL.sizeLo&&r<=TOL.sizeHi?'ok':'bad',v:`${r.toFixed(3)} ×`,m:`Noon: slant distance ${Math.round(mx.L).toLocaleString()} mi → 2·atan(${M.rSun} ÷ ${Math.round(mx.L)}) = ${mx.diam.toFixed(3)}°\nSunset (${hm(d.set.t,OSTIA.tz)} CET, ${d.set.cause==='cone'?'spotlight edge':'horizon'}): slant ${Math.round(Math.hypot(M.H,flatDist(A,M,OSTIA,d.set.t))).toLocaleString()} mi → ${d.set.diam.toFixed(3)}°\nRatio ${d.set.diam.toFixed(3)} ÷ ${mx.diam.toFixed(3)} = ${r.toFixed(3)} (rule: 0.95 to 1.05)`}}}
  // T2 equinox: rises due east, sets due west
  {const rows=[];let ok=true;for(const [k,c] of Object.entries(CITIES)){const t0=Date.UTC(2027,2,20,-c.tz),d=flatDay(A,M,c.lat,c.lon,t0,4);
     if(!d.rise||!d.set){ok=false;rows.push(`${k}: ${d.always?'never sets':'never rises'}`);continue}
     const er=Math.abs(d.rise.az-90),es=Math.abs(d.set.az-270);if(er>TOL.eqAz||es>TOL.eqAz)ok=false;rows.push(`${k}: rise ${f1(d.rise.az)}°, set ${f1(d.set.az)}° (off by ${f1(er)}°, ${f1(es)}°)`)}
   out.T2={s:ok?'ok':'bad',v:ok?'all within 1.5°':'off',m:rows.join('\n')+'\nRule: rise within 1.5° of 90°, set within 1.5° of 270°, every city'}}
  // T3 South Pole, Dec 21 2025: up all 24 h
  {const d=flatDay(A,M,-89.9,0,Date.UTC(2025,11,21),4),s0=subsolar(A,new Date(Date.UTC(2025,11,21,12))),rr=(90+89.9)*MI,rs=(90-s0.lat)*MI;
   out.T3={s:d.always?'ok':'bad',v:d.always?'up 24 h':`up ${Math.round(d.samples.filter(q=>q.vis).length/d.samples.length*24)} h`,
     m:`Rim point (89.9° S): (90 + 89.9) × 69.09 = ${Math.round(rr).toLocaleString()} mi from the center\nSun's spot (${Math.abs(s0.lat).toFixed(2)}° S): (90 + ${Math.abs(s0.lat).toFixed(2)}) × 69.09 = ${Math.round(rs).toLocaleString()} mi\nOver the day the Sun's spot is ${Math.round(rr-rs).toLocaleString()} to ${Math.round(rr+rs).toLocaleString()} mi away\n${M.emit==='cone'?`Spotlight reaches ${Math.round(M.H*Math.tan(M.alpha*D)).toLocaleString()} mi: `:''}${d.always?'lit at every sample':'dark for part of the day'}`}}
  // T4 sunrise and sunset times, Dec 21 2025
  {const rows=[];let ok=true;for(const [k,c] of Object.entries(CITIES)){const t0=Date.UTC(2025,11,21,-c.tz),d=flatDay(A,M,c.lat,c.lon,t0,4);
     if(!d.rise||!d.set){ok=false;rows.push(`${k}: ${d.always?'never sets':'never rises'}`);continue}
     const r=hm(d.rise.t,c.tz),s=hm(d.set.t,c.tz),er=Math.abs(toMin(r)-toMin(c.rise)),es=Math.abs(toMin(s)-toMin(c.set));if(er>TOL.timeMin||es>TOL.timeMin)ok=false;
     rows.push(`${k}: model ${r}–${s}, table ${c.rise}–${c.set} (${er} and ${es} min off)`)}
   out.T4={s:ok?'ok':'bad',v:ok?'all within 10 min':'off',m:rows.join('\n')+'\nRule: within 10 min of the published table'}}
  // T5 sunset is bottom-first through the horizon; Ostia Feb 2 2011 took 190 ± 1 s
  {const t0=Date.UTC(2011,1,2,-OSTIA.tz),d=flatDay(A,M,OSTIA.lat,OSTIA.lon,t0,4);
   if(!d.set)out.T5={s:'bad',v:'no sunset',m:'The Sun never goes below the horizon in this model that day.'};
   else if(d.set.cause==='cone')out.T5={s:'bad',v:`goes out at ${f1(d.set.el)}°`,m:`The light ends at the spotlight edge while the Sun's center is still ${f1(d.set.el)}° above the horizon (atan(${M.H.toLocaleString()} ÷ ${Math.round(flatDist(A,M,OSTIA,d.set.t)).toLocaleString()})). Nothing crosses the horizon.`};
   else{const du=flatSetDuration(A,M,OSTIA.lat,OSTIA.lon,d.set);const ok=du!=null&&du>=TOL.durLo&&du<=TOL.durHi;out.T5={s:ok?'ok':'bad',v:du==null?'—':`${Math.round(du)} s`,m:`Crosses the horizon bottom-first; lower limb gone → upper limb gone = ${du==null?'—':Math.round(du)} s (rule: 171–209 s, measured 190 ± 1 s)`}}}
  // T6 ghost suns at local noon, Dec 21 2025
  {let worst=null,rows=[];for(const [k,c] of Object.entries(CITIES)){const t=Date.UTC(2025,11,21,12-c.tz),s=subsolar(A,new Date(t)),g=ghosts(M,sun3(M,s),obs3(c.lat,c.lon));
     const b=g[0];if(b&&(!worst||b.flux>worst.flux))worst={...b,city:k};rows.push(`${k}: ${g.length?`${g.length} image(s), brightest ${b.flux.toExponential(2)} Sun at ${f1(b.el)}° up, az ${f1(b.az)}° (reflectance ${b.R.toFixed(3)}${b.tir?', total internal reflection':''})`:'none'}`)}
   const ok=!worst||worst.flux<=TOL.ghost;out.T6={s:ok?'ok':'bad',v:worst?`${worst.flux.toExponential(1)} Sun`:'none',m:rows.join('\n')+`\nRule: no image brighter than the full Moon, 1 ÷ ${Math.round(MOON_SUN).toLocaleString()} = ${TOL.ghost.toExponential(2)} of the Sun`}}
  // T7 night is dark: local midnight, Dec 21 2025 (direct Sun + light returned by the dome, traced)
  {const rows=[];let worst=0;const nightInd=opt.nightInd||{};for(const [k,c] of Object.entries(CITIES)){const t=Date.UTC(2025,11,21,-c.tz),s=subsolar(A,new Date(t)),v=directView(M,s,c.lat,c.lon);
     const ind=nightInd[k]!=null?nightInd[k]:0,tot=(v.vis?v.bright:0)+ind;worst=Math.max(worst,tot);rows.push(`${k}: direct ${v.vis?v.bright.toExponential(2):'0'}, returned (night-side mean at ${k} midnight) ${ind?ind.toExponential(2):'0'} → ${tot?tot.toExponential(2):'0'}`)}
   out.T7={s:worst<=TOL.night?'ok':'bad',v:worst?`${worst.toExponential(1)}`:'0',m:rows.join('\n')+'\n(fraction of the Sun overhead)\nRule: ≤ 1e-6. Measured: moonless clear night 0.002 lux ÷ direct sun 32,000–100,000 lux ≈ 2e-8 to 6e-8'}}
  return out}
function flatDist(A,M,o,ms){const s=subsolar(A,new Date(ms)),p=feXY(o.lat,o.lon),q=feXY(s.lat,s.lon);return Math.hypot(p[0]-q[0],p[1]-q[1])}
function scoreGlobe(A){const out={},D1=2*R_SUN_KM;
  {const ob=new A.Observer(OSTIA.lat,OSTIA.lon,0),ss=A.SearchRiseSet(A.Body.Sun,ob,-1,new Date(Date.UTC(2011,1,2,6)),1).date,tr=A.SearchHourAngle(A.Body.Sun,ob,0,new A.AstroTime(new Date(Date.UTC(2011,1,2,0)))).time.date;
   const a=globeView(A,ss,OSTIA.lat,OSTIA.lon),b=globeView(A,tr,OSTIA.lat,OSTIA.lon),r=a.diam/b.diam;
   out.T1={s:'ok',v:`${r.toFixed(4)} ×`,m:`Distance at noon ${b.au.toFixed(6)} AU, at sunset ${a.au.toFixed(6)} AU\nSize ${(b.diam*3600).toFixed(1)}″ → ${(a.diam*3600).toFixed(1)}″, ratio ${r.toFixed(4)} (rule: 0.95 to 1.05)`}}
  {const rows=[];let ok=true;for(const [k,c] of Object.entries(CITIES)){const e=globeEvents(A,c.lat,c.lon,new Date(Date.UTC(2027,2,20,-c.tz)));const er=Math.abs(e.rise.az-90),es=Math.abs(e.set.az-270);if(er>TOL.eqAz||es>TOL.eqAz)ok=false;
     rows.push(`${k}: rise ${f2(e.rise.az)}°, set ${f2(e.set.az)}°`)}out.T2={s:ok?'ok':'bad',v:ok?'all within 1.5°':'off',m:rows.join('\n')+'\n(refraction and the Sun\'s daily drift in declination move it up to about 1°)'}}
  {let ok=true,lo=90;for(let m=0;m<=1440;m+=10){const g=globeView(A,new Date(Date.UTC(2025,11,21)+m*6e4),-90,0);lo=Math.min(lo,g.el);if(g.el<=-0.833)ok=false}
   out.T3={s:ok?'ok':'bad',v:'up 24 h',m:`Lowest altitude over the day ${lo.toFixed(2)}° (declination ≈ −23.44°)`}}
  {const rows=[];let ok=true;for(const [k,c] of Object.entries(CITIES)){const e=globeEvents(A,c.lat,c.lon,new Date(Date.UTC(2025,11,21,-c.tz)));const r=hm(e.rise.t,c.tz),s=hm(e.set.t,c.tz),er=Math.abs(toMin(r)-toMin(c.rise)),es=Math.abs(toMin(s)-toMin(c.set));
     if(er>TOL.timeMin||es>TOL.timeMin)ok=false;rows.push(`${k}: globe ${r}–${s}, table ${c.rise}–${c.set}`)}out.T4={s:ok?'ok':'bad',v:ok?'all within 10 min':'off',m:rows.join('\n')}}
  {const du=globeSetDuration(A,OSTIA.lat,OSTIA.lon,new Date(Date.UTC(2011,1,2,6)));out.T5={s:du>=TOL.durLo&&du<=TOL.durHi?'ok':'bad',v:`${Math.round(du)} s`,m:`Lower limb on the horizon → upper limb gone (standard refraction, sea-level eye): ${du.toFixed(0)} s; measured 190 ± 1 s`}}
  out.T6={s:'ok',v:'none',m:'No dome, so no reflected Sun.'};
  {const rows=[];let worst=0;for(const [k,c] of Object.entries(CITIES)){const g=globeView(A,new Date(Date.UTC(2025,11,21,-c.tz)),c.lat,c.lon),dir=g.el>-0.833?Math.max(0,Math.sin(g.el*D)):0;worst=Math.max(worst,dir);rows.push(`${k}: direct ${dir?dir.toExponential(2):'0'} (Sun ${g.el.toFixed(1)}°), returned 0 (no dome) → ${dir?dir.toExponential(2):'0'}`)}
   out.T7={s:worst<=TOL.night?'ok':'bad',v:worst?worst.toExponential(1):'0',m:rows.join('\n')+'\n(fraction of the Sun overhead)\nRule: ≤ 1e-6, the same rule as the flat columns'}}
  return out}

const api={nightReturned,inCone,CITIES,OSTIA,TOL,scoreFlat,scoreGlobe,flatDist,hm,D,MI,RIM,R_E,R_SUN_KM,N,MOON_SUN,feXY,subsolar,defaults,hLayer,nTop,gradOf,refrRun,refrElev,directView,globeView,globeEvents,globeSetDuration,
  flatDay,flatSetDuration,fresnel,shellR,domeR,domeHit,domeN,reflect,refract,ghosts,obs3,sun3,Tracer,sidePaths,azAt};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DomeLight=api;
})(typeof window!=='undefined'?window:globalThis);
