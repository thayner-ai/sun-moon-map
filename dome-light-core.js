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
function directView(M,s,lat,lon){if(M.kind==='refl')return reflView(M,s,lat,lon);if(M.kind==='black')return blackView(M,s,lat,lon);
  const [ox,oy]=feXY(lat,lon),sx=feXY(s.lat,s.lon);const v=[sx[0]-ox,sx[1]-oy],dh=Math.hypot(v[0],v[1]);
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
function flatDay(A,M,lat,lon,t0,stepMin){stepMin=stepMin||4;if(M.kind==='refl')stepMin=Math.max(stepMin,12);const out={samples:[],rise:null,set:null,always:false,never:false};let prev=null,nUp=0,n=0;
  const at=ms=>{const s=subsolar(A,new Date(ms));return directView(M,s,lat,lon)};
  const edge=(a,b,va)=>{for(let i=0;i<40;i++){const m=(a+b)/2;if(at(m).vis===va)a=m;else b=m}return (a+b)/2};
  for(let ms=t0;ms<=t0+864e5;ms+=stepMin*6e4){const v=at(ms);n++;if(v.vis)nUp++;out.samples.push({t:ms,...v});
    if(prev&&prev.vis!==v.vis){const te=edge(prev.t,ms,prev.vis),vv=at(prev.vis?te-500:te+500),after=at(prev.vis?te+500:te-500);
      const ev={t:te,az:vv.az,el:vv.el,elTop:vv.elTop,elBot:vv.elBot,diam:vv.diam,L:vv.L,cause:M.kind==='refl'?((vv.el==null||vv.el<1.5)?'horizon':'cone'):M.kind==='black'?(after.dark?'dark':'horizon'):(after.cone?'horizon':'cone')};
      if(!prev.vis&&!out.rise)out.rise=ev;if(prev.vis&&!out.set)out.set=ev}
    prev={t:ms,vis:v.vis}}
  out.always=nUp===n;out.never=nUp===0;return out}
// duration of the model's sunset: lower limb hidden -> upper limb hidden. Only a horizon sunset has one.
function flatSetDuration(A,M,lat,lon,ev){if(!ev||ev.cause!=='horizon')return null;const step=M.kind==='refl'?60e3:10e3; // went out at the spotlight edge, still high in the sky
  const at=ms=>directView(M,subsolar(A,new Date(ms)),lat,lon),setT=ev.t;let a=null;
  for(let dt=step;dt<=3*3600e3;dt+=step){if(at(setT-dt).lowerVisible){a=setT-dt;break}}if(a===null)return null;let b=setT;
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


// ---------- (d) Reflected Sun: the light source sits elsewhere; the Sun we see is its image in the dome (a curved mirror)
// Placements: 'above' (outside the dome; light gets in through a partly reflecting shell, R in, 1 - R through),
// 'apex' (inside, under the top), 'below' (under the disk; light passes a ring gap between the rim and a closed firmament).
const SUN_OMEGA=Math.PI*Math.pow(0.2666*D,2); // real Sun: 2 x 0.2666 deg wide (NASA mean, 1,919")
function reflDefaults(place){const c={above:{rH:14000,rF:1,rR:0.5},apex:{rH:10500,rF:0.85,rR:1},below:{rH:3000,rF:1,rR:1}}[place||'apex'];
  return {rPlace:place||'apex',rD:32,rHide:true,rGap:1000,...c}}
function reflGeom(M){const below=M.rPlace==='below';return {a:below?RIM+M.rGap:RIM,c:M.domeC,below}}
function reflSource(M,s){const p=feXY(s.lat,s.lon),f=M.rF;return [p[0]*f,p[1]*f,M.rPlace==='below'?-M.rH:M.rH]}
function insideEll(p,a,c){return (p[0]*p[0]+p[1]*p[1])/(a*a)+p[2]*p[2]/(c*c)<1}
// is the straight path S -> P (P on the upper dome, reflecting on its inner face) open? returns the transmission factor or 0
function reflPathOK(M,S,P,G){const d=sub(P,S),Lp=len(d),u=mul(d,1/Lp);
  if(M.rPlace==='below'){if(!insideEll(S,G.a,G.c))return 0;if(u[2]<=0)return 0;const t0=-S[2]/u[2],x=S[0]+u[0]*t0,y=S[1]+u[1]*t0,r=Math.hypot(x,y);
    if(r<=RIM||r>=G.a)return 0;return 1}
  if(insideEll(S,G.a,G.c))return 1; // apex (or any inside point): the ray meets the dome once, at P
  // above: enter at Q (first root), cross the inside, reflect at P (second root)
  const A_=(u[0]*u[0]+u[1]*u[1])/(G.a*G.a)+u[2]*u[2]/(G.c*G.c),B=2*((S[0]*u[0]+S[1]*u[1])/(G.a*G.a)+S[2]*u[2]/(G.c*G.c)),C=(S[0]*S[0]+S[1]*S[1])/(G.a*G.a)+S[2]*S[2]/(G.c*G.c)-1,ds=B*B-4*A_*C;
  if(ds<0)return 0;const t1=(-B-Math.sqrt(ds))/(2*A_),t2=(-B+Math.sqrt(ds))/(2*A_);if(Math.abs(t2-Lp)>1e-6*Lp+1e-6||t1<=0)return 0;if(S[2]+u[2]*t1<0)return 0;return 1-M.rR}
// all images of the source S seen from O (law of reflection on the dome's inner face), brightest first
function reflImages(M,S,O,G,seeds){const a=G.a,c=G.c;
  const err=(th,ph,SS)=>{const P=domeP(th,ph,a,c),n=domeN(P,a,c),u=nrm(sub(O,P)),w=nrm(sub(SS,P)),b=nrm(add(u,w));return 1+dot(b,n)};
  let cand=[];if(seeds&&seeds.length)cand=seeds.map(q=>[q.th,q.ph]);else{const nt=24,np=48,Gr=[];for(let i=0;i<nt;i++){const row=[];for(let j=0;j<np;j++)row.push(err((i+0.5)/nt*Math.PI/2,j/np*2*Math.PI,S));Gr.push(row)}
    for(let i=0;i<nt;i++)for(let j=0;j<np;j++){const e=Gr[i][j];let m=true;for(let di=-1;di<=1&&m;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const ii=i+di;if(ii<0||ii>=nt)continue;if(Gr[ii][(j+dj+np)%np]<e){m=false;break}}
      if(m&&e<0.3)cand.push([(i+0.5)/nt*Math.PI/2,j/np*2*Math.PI])}}
  const out=[];let minE=Infinity;for(const c0 of cand){const r=refineR((th,ph)=>err(th,ph,S),c0[0],c0[1],seeds?0.004:0.03);minE=Math.min(minE,r.e);if(r.e>1e-9)continue;
    if(out.some(g=>Math.abs(g.th-r.th)<1e-4&&Math.abs(((g.ph-r.ph+3*Math.PI)%(2*Math.PI))-Math.PI)<1e-4))continue;
    const P=domeP(r.th,r.ph,a,c);if(P[2]<0)continue;const T=reflPathOK(M,S,P,G);if(!(T>0))continue;
    const u=nrm(sub(P,O)),w=nrm(sub(P,S));
    const del=Math.max(0.5,M.rD*0.25),e1=nrm(cross(w,Math.abs(w[2])<0.9?[0,0,1]:[1,0,0])),e2=nrm(cross(w,e1));
    const img=dS=>{const S2=add(S,dS),q=refineR((th,ph)=>err(th,ph,S2),r.th,r.ph,0.002);return nrm(sub(domeP(q.th,q.ph,a,c),O))};
    const j1=sub(img(mul(e1,del)),u),j2=sub(img(mul(e2,del)),u),area=len(cross(j1,j2))/(del*del),rs=M.rD/2,omega=Math.PI*rs*rs*area;
    const el=Math.asin(Math.max(-1,Math.min(1,u[2])))/D;
    out.push({th:r.th,ph:r.ph,P,u,el,az:azDir(O,u),omega,diam:2*Math.sqrt(omega/Math.PI)/D,T,R:M.rR,flux:omega/SUN_OMEGA,L:len(sub(P,S))+len(sub(O,P)),
      rho:Math.sqrt(omega/Math.PI)/D})}
  out.sort((x,y)=>y.flux-x.flux);out.minErr=minE;return out}
function refineR(f,th,ph,s0){let s=s0||0.02,e=f(th,ph);for(let it=0;it<600&&s>1e-12;it++){let best=e,bt=th,bp=ph;
  for(const [dt,dp] of [[s,0],[-s,0],[0,s],[0,-s],[s,s],[-s,-s],[s,-s],[-s,s]]){const t2=Math.min(Math.PI/2,Math.max(1e-9,th+dt)),v=f(t2,ph+dp);if(v<best){best=v;bt=t2;bp=ph+dp}}
  if(best<e){e=best;th=bt;ph=bp}else s*=0.5}return {th,ph,e}}
function azDir(O,u){const r0=Math.hypot(O[0],O[1]),nn=r0<1e-6?[0,-1]:[-O[0]/r0,-O[1]/r0],E=r0<1e-6?[1,0]:[O[1]/r0,-O[0]/r0];
  return ((Math.atan2(u[0]*E[0]+u[1]*E[1],u[0]*nn[0]+u[1]*nn[1])/D)+360)%360}
// direct view of the source (when not hidden): straight, through the shell for 'above'; the disk blocks it for 'below'
function reflDirect(M,S,O,G){if(M.rHide||M.rPlace==='below')return null;const d=sub(S,O),L=len(d),u=mul(d,1/L);if(u[2]<=0)return null;
  const omega=Math.PI*Math.pow(M.rD/2/L,2),T=insideEll(S,G.a,G.c)?1:1-M.rR;if(!(T>0))return null;
  return {direct:true,u,el:Math.asin(u[2])/D,az:azDir(O,u),omega,diam:2*Math.atan(M.rD/2/L)/D,T,flux:omega/SUN_OMEGA*T/Math.max(1e-9,M.rR*(M.rPlace==='above'?1-M.rR:1)),L,rho:Math.atan(M.rD/2/L)/D}}
// the view used by every test: the brightest image is "the Sun"; its limbs come from the images of the source's edge
function reflView(M,s,lat,lon){const G=reflGeom(M),S=reflSource(M,s),O=obs3(lat,lon);let ims=reflImages(M,S,O,G);const dv=reflDirect(M,S,O,G);if(dv)ims=ims.concat([dv]).sort((x,y)=>y.flux-x.flux);
  const m=ims[0];if(!m&&!(ims.minErr<0.02))return {vis:false,cone:true,el:null,elTop:null,elBot:null,az:null,diam:0,L:null,bright:0,lowerVisible:false,images:[]};
  if(!m){ // no image of the center: is any part of the source still imaged (the setting limb)?
    let any=false;const w=nrm(sub([0,0,G.c*0.5],S)),e1=nrm(cross(w,[0,0,1])),e2=nrm(cross(w,e1));
    for(const e of [[0,0,1],[0,0,-1],e1,e2]){if(reflImages(M,add(S,mul(e,M.rD/2)),O,G).length){any=true;break}}
    return {vis:any,cone:true,el:null,elTop:null,elBot:null,az:null,diam:0,L:null,bright:0,lowerVisible:false,images:[],upperOnly:any}}
  // lower limb: every edge point of the source still has an image
  let low=true;if(!m.direct){const w=nrm(sub(m.P,S)),e1=nrm(cross(w,Math.abs(w[2])<0.9?[0,0,1]:[1,0,0])),e2=nrm(cross(w,e1));
    for(const e of [e1,e2,mul(e1,-1),mul(e2,-1)]){const q=reflImages(M,add(S,mul(e,M.rD/2)),O,G,[m]);if(!q.length){low=false;break}}}
  const bright=ims.reduce((t,q)=>t+q.flux*Math.max(0,Math.sin(q.el*D)),0);
  return {vis:true,cone:true,el:m.el,elTop:m.el+m.rho,elBot:m.el-m.rho,az:m.az,diam:m.diam,L:m.L,dh:null,bright,lowerVisible:low&&m.el-m.rho>0,images:ims,main:m}}

// Monte Carlo light map for the Reflected Sun: the source shines in all directions; rays reflect off the dome's inner face
// (fraction R each time), the disk absorbs what lands on it (top: counted; underside: lost). Irradiance relative to the real Sun overhead,
// with the source's brightness set so its first image is as bright per unit area as the real Sun (see reflImages).
function ReflTracer(M,s,G){this.M=M;this.G=G||150;this.Gm=reflGeom(M);this.S=reflSource(M,s);this.dir=new Float64Array(this.G*this.G);this.ind=new Float64Array(this.G*this.G);
  this.n=0;this.lost=0;this.toDome=0;this.seed=4242;this.inside=insideEll(this.S,this.Gm.a,this.Gm.c)}
ReflTracer.prototype.rnd=Tracer.prototype.rnd;ReflTracer.prototype.deposit=Tracer.prototype.deposit;
ReflTracer.prototype.trace=function(o,d,w,rec){const M=this.M,a=this.Gm.a,c=this.Gm.c;let bounced=false;
  if(!this.inside&&M.rPlace!=='below'){const t=domeHit(o,d,a,c);if(t===null){this.lost+=w;return}const p=add(o,mul(d,t));if(p[2]<0){this.lost+=w;return}if(rec)rec.push(p);o=p;w*=1-M.rR}
  for(let k=0;k<40&&w>1e-6;k++){const tD=domeHit(o,d,a,c),tG=Math.abs(d[2])>1e-12?-o[2]/d[2]:-1;
    if(tG>1e-9&&(tD===null||tG<tD)){const p=add(o,mul(d,tG)),r=Math.hypot(p[0],p[1]);
      if(r<RIM){if(rec)rec.push(p);if(d[2]<0){if(!bounced&&M.rHide){this.lost+=w;return}this.deposit(p,w,bounced)}else this.lost+=w;return}
      if(rec&&r>=a)return;o=add(p,mul(d,1e-6));continue} // through the ring gap
    if(tD===null){this.lost+=w;return}const p=add(o,mul(d,tD));if(rec)rec.push(p);this.toDome+=w;const n=domeN(p,a,c);d=reflect(d,n);o=p;w*=M.rR;bounced=true}
  this.lost+=w};
ReflTracer.prototype.run=function(count){for(let i=0;i<count;i++){const u=this.rnd(),v=this.rnd(),cz=1-2*u,sz=Math.sqrt(Math.max(0,1-cz*cz)),p=2*Math.PI*v;this.trace(this.S,[sz*Math.cos(p),sz*Math.sin(p),cz],1,null);this.n++}};
ReflTracer.prototype.rel=function(arr,idx){const A_=Math.pow(2*RIM/this.G,2),M=this.M,Tin=(!this.inside&&M.rPlace!=='below')?1-M.rR:1,k=Math.max(1e-9,M.rR*Tin);
  // irradiance = flux 4*pi*I / N per ray over the cell; I = B_src * pi rs^2, B_src = B_sun / k; relative to B_sun * Omega_sun
  return arr[idx]/(this.n*A_)*4*Math.PI*Math.PI*Math.pow(M.rD/2,2)/k/SUN_OMEGA};
ReflTracer.prototype.omega=4*Math.PI;
function reflSidePaths(M,s,count){const tr=new ReflTracer(M,s,8),S=tr.S;let ang=Math.atan2(S[1],S[0]);if(Math.hypot(S[0],S[1])<1)ang=0;const ux=Math.cos(ang),uy=Math.sin(ang),out=[];
  for(let i=0;i<count;i++){const t=-180+(i+0.5)/count*360,d=[Math.sin(t*D)*ux,Math.sin(t*D)*uy,Math.cos(t*D)],rec=[S.slice()];tr.trace(S,d,1,rec);out.push(rec)}return {paths:out,ux,uy}}

// ---------- (e) Black sun: an unseen dark body. Night = a dark circle around the point under it (opposite the Sun);
// the Sun is a lamp (light in all directions). Eclipses: a dark "shadow object" (Rowbotham; Flat Earth Society wiki).
function blackDefaults(){return {bR:9000,bH:3000,bD:32,bLE:'near',bQ:0.05,bLow:1000}}
function antisolar(s){return {lat:-s.lat,lon:((s.lon+360)%360)-180}}
function inDark(M,s,lat,lon){const p=feXY(lat,lon),q=feXY(...Object.values(antisolar(s)));return Math.hypot(p[0]-q[0],p[1]-q[1])<=M.bR}
function blackView(M,s,lat,lon){const v=directView({...M,kind:null,emit:'iso',mode:'none'},s,lat,lon);const dark=inDark(M,s,lat,lon);
  return {...v,vis:v.vis&&!dark,lowerVisible:v.lowerVisible&&!dark,cone:!dark,bright:dark?0:v.bright,dark}}

// ---------- shared by the new tests
function ghostsFor(M,s,c){if(M.kind==='black')return [];if(M.kind==='refl'){const v=reflView(M,s,c.lat,c.lon);return v.vis&&v.images?v.images.slice(1):[]}
  return ghosts(M,sun3(M,s),obs3(c.lat,c.lon))}
// T8: the model's dark area vs the globe's night (Sun's center 0.833 deg below the horizon), on a grid over the disk
const DN_TIMES=[Date.UTC(2025,11,21,12),Date.UTC(2027,2,20,12),Date.UTC(2027,5,21,12)];
function gridPts(G){const out=[];for(let j=0;j<G;j++)for(let i=0;i<G;i++){const x=-RIM+(i+0.5)*2*RIM/G,y=-RIM+(j+0.5)*2*RIM/G,r=Math.hypot(x,y);if(r>=RIM)continue;out.push({x,y,lat:90-r/MI,lon:Math.atan2(x,y)/D})}return out}
function globeNight(s,lat,lon){return Math.sin(lat*D)*Math.sin(s.lat*D)+Math.cos(lat*D)*Math.cos(s.lat*D)*Math.cos((lon-s.lon)*D)<Math.sin(-0.833*D)}
function dayNight(A,M,ms,G){const s=subsolar(A,new Date(ms)),pts=gridPts(G||(M.kind==='refl'?26:40));let both=0,either=0,mN=0,gN=0;
  for(const p of pts){const g=globeNight(s,p.lat,p.lon),m=M.kind==='black'?inDark(M,s,p.lat,p.lon):!directView(M,s,p.lat,p.lon).vis;if(g)gN++;if(m)mN++;if(g&&m)both++;if(g||m)either++}
  return {iou:either?both/either:1,modelNight:mN/pts.length,globeNight:gN/pts.length,n:pts.length}}
function blackFit(A){let best=null;const pts=gridPts(40),S=DN_TIMES.map(ms=>subsolar(A,new Date(ms)));
  for(let r=3000;r<=20000;r+=50){let t=0;for(const s of S){let b=0,e=0;for(const p of pts){const g=globeNight(s,p.lat,p.lon),m=inDark({bR:r},s,p.lat,p.lon);if(g&&m)b++;if(g||m)e++}t+=e?b/e:1}
    if(!best||t/S.length>best.iou)best={bR:r,iou:t/S.length}}return best}
// T9: total lunar eclipse of Mar 3, 2026 (NASA/Espenak: umbra 0.7018 deg, penumbra 1.2396 deg, Moon semi-diameter 15'37.0")
const LE26={peak:Date.UTC(2026,2,3,11,33,40),U:['09:49:37','11:03:54','12:02:53','13:17:26'],ru:0.7018,rp:1.2396,sdm:(15+37/60)/60,
  obs:[{n:'Price, Utah',lat:39.5994,lon:-110.8107},{n:'Ho Chi Minh City',lat:10.8231,lon:106.6297}]};
LE26.kU=LE26.ru/LE26.sdm;LE26.kP=LE26.rp/LE26.sdm; // 2.696 and 4.762 Moon radii
function sublunar(A,date){const t=A.MakeTime(date);const v=A.GeoVector(A.Body.Moon,t,true);const e=A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(t),v));
  let lon=(e.ra-A.SiderealTime(t))*15;lon=((lon%360)+540)%360-180;return {lat:e.dec,lon}}
const TOL9={ratio:0.10,minutes:2};
function lunarFlat(A,M){const t=new Date(LE26.peak),s=subsolar(A,t),m=sublunar(A,t),Sp=sun3(M,s),mp=feXY(m.lat,m.lon),Mp=[mp[0],mp[1],M.H],dSM=len(sub(Mp,Sp)),rs=M.rSun,rm=16;
  return {s,m,Sp,Mp,dSM,rs,rm}}
function lunarCheck(A,M){const kind=M.kind;
  if(kind!=='black')return {s:'ns',v:'no shadow body',m:'Nothing in this model casts a shadow on the Moon or covers it, so it gives no eclipse at all. Not scorable.'};
  const g=lunarFlat(A,M),ruT=LE26.kU*g.rm,rpT=LE26.kP*g.rm,lo=1-TOL9.ratio,hi=1+TOL9.ratio,head=`Flat Sun ${Math.round(M.H).toLocaleString()} mi up over ${f1(Math.abs(g.s.lat))}° ${g.s.lat<0?'S':'N'}; flat Moon (32 mi, at the Sun's height [Guessing]; so the Moon can't pass in front of the Sun, Rowbotham's own solar-eclipse cause) over ${f1(Math.abs(g.m.lat))}° ${g.m.lat<0?'S':'N'}, ${f1(Math.abs(g.m.lon))}° ${g.m.lon<0?'W':'E'} at 11:33:40 UT\nSun–Moon distance ${Math.round(g.dSM).toLocaleString()} mi\n`;
  if(M.bLE==='low'){ // Rowbotham: a dark body between the observer and the Moon, "at no great distance above the earth's surface"
    const h=Math.min(M.bLow,M.H*0.999),o=LE26.obs.map(q=>{const p=feXY(q.lat,q.lon);return [p[0],p[1],0]}),f=h/M.H,P=o.map(O=>add(mul(O,1-f),mul(g.Mp,f))),Dsep=len(sub(P[0],P[1])),ratio=1+Dsep/(2*g.rm*f);
    const ok=ratio>=LE26.kU*lo&&ratio<=LE26.kU*hi;
    return {s:ok?'ok':'bad',v:`edge radius ${ratio.toFixed(0)} × Moon`,m:head+`In front of the Moon, ${Math.round(h).toLocaleString()} mi up (Rowbotham: "no great distance above the earth's surface").\nBoth towns photographed totality at once. Their sight lines to the Moon cross ${Math.round(h).toLocaleString()} mi up ${Math.round(Dsep).toLocaleString()} mi apart: |O₁O₂| × (1 − ${h.toFixed(0)} ÷ ${M.H.toFixed(0)}).\nOne body covering the Moon for both must be at least ${Math.round(Dsep).toLocaleString()} + 32 × ${f.toFixed(3)} = ${Math.round(Dsep+32*f).toLocaleString()} mi wide, so its edge is a curve of radius 1 + ${Math.round(Dsep)} ÷ (2 × 16 × ${f.toFixed(3)}) = ${ratio.toFixed(1)} Moon radii.\nRule: ${LE26.kU.toFixed(2)} ± 10% Moon radii (NASA umbra 0.7018° ÷ Moon 0.2603°).`,
      detail:{h,Dsep,ratio}}}
  const fit=M.bLE==='fit';let k,q;
  if(fit){k=(rpT-ruT)/(2*g.rs);q=1/(1+k)}else{q=M.bQ;k=(1-q)/q}
  const rb=(ruT+g.rs*k)/(1+k),rp=rb+(g.rs+rb)*k,ratioP=rp/g.rm,pos=add(g.Sp,mul(sub(g.Mp,g.Sp),q)),under=Math.hypot(pos[0],pos[1]);
  const math=head+`${fit?'Placed where both measured shadow sizes come out (2 settings fitted to 2 numbers)':`Shadow object ${(q*100).toFixed(0)}% of the way from the Sun to the Moon (Flat Earth Society wiki: it "orbits close to the sun")`}: ${Math.round(q*g.dSM).toLocaleString()} mi from the Sun, ${Math.round((1-q)*g.dSM).toLocaleString()} mi from the Moon (ratio k = ${k.toFixed(3)})\n`+
    `Size fitted to the umbra: dark radius 2.696 × 16 = ${ruT.toFixed(1)} mi on the Moon → body radius (${ruT.toFixed(1)} + 16 × ${k.toFixed(3)}) ÷ (1 + ${k.toFixed(3)}) = ${rb.toFixed(1)} mi (${(2*rb).toFixed(1)} mi wide)\n`+
    `Penumbra it then casts: ${rb.toFixed(1)} + (16 + ${rb.toFixed(1)}) × ${k.toFixed(3)} = ${rp.toFixed(1)} mi = ${ratioP.toFixed(2)} Moon radii; NASA ${LE26.kP.toFixed(2)} (1.2396° ÷ 0.2603°)\n`+
    `A shadow on the Moon is the same for every viewer, so totality is simultaneous for Utah and Ho Chi Minh City (matches the photos). No orbit is published, so no contact times are predicted.`;
  if(fit)return {s:'ns',v:'fitted, not predicted',m:math+`\nBoth sizes were used to place it, so nothing is left to test. Not scorable. It would sit over a point ${Math.round(under).toLocaleString()} mi from the North Pole, ${Math.round(M.H).toLocaleString()} mi up.`,detail:{q,rb,rp,ratioP}};
  const ok=ratioP>=LE26.kP*lo&&ratioP<=LE26.kP*hi;return {s:ok?'ok':'bad',v:`penumbra ${ratioP.toFixed(1)} × Moon`,m:math+`\nRule: ${LE26.kP.toFixed(2)} ± 10%`,detail:{q,rb,rp,ratioP}}}
function lunarGlobe(A){const e=A.SearchLunarEclipse(new Date(Date.UTC(2026,2,1))),pk=e.peak.date.getTime(),U=[-e.sd_partial,-e.sd_total,e.sd_total,e.sd_partial].map(m=>pk+m*6e4);
  const hms=ms=>new Date(ms).toISOString().slice(11,19),toS=x=>{const [h,m,s_]=x.split(':').map(Number);return h*3600+m*60+s_},offs=U.map((u,i)=>Math.abs(((u/1000)%86400)-toS(LE26.U[i]))/60);
  const t=A.MakeTime(e.peak.date),dm=len(Object.values(A.GeoVector(A.Body.Moon,t,true)).slice(0,3))*A.KM_PER_AU,ds=len(Object.values(A.GeoVector(A.Body.Sun,t,true)).slice(0,3))*A.KM_PER_AU;
  const pm=Math.asin(6378.14/dm)/D,ps=Math.asin(6378.14/ds)/D,ss=Math.asin(R_SUN_KM/ds)/D,ru=1.02*(pm+ps-ss),rp=1.02*(pm+ps+ss),sm=Math.asin(1737.4/dm)/D;
  const alts=LE26.obs.map(o=>{const ob=new A.Observer(o.lat,o.lon,0),eq=A.Equator(A.Body.Moon,e.peak.date,ob,true,true);return A.Horizon(e.peak.date,ob,eq.ra,eq.dec,'normal').altitude});
  const kU=ru/sm,kP=rp/sm,ok=Math.max(...offs)<=TOL9.minutes&&Math.abs(kU/LE26.kU-1)<=TOL9.ratio&&Math.abs(kP/LE26.kP-1)<=TOL9.ratio&&alts.every(a=>a>0);
  return {s:ok?'ok':'bad',v:`contacts within ${Math.max(...offs).toFixed(1)} min`,U,m:`Astronomy Engine: U1 ${hms(U[0])}, U2 ${hms(U[1])}, U3 ${hms(U[2])}, U4 ${hms(U[3])} UT; NASA ${LE26.U.join(', ')} (UT = TD − 72.1 s)\nOff by ${offs.map(x=>x.toFixed(1)).join(', ')} min (rule: 2 min)\nEarth's shadow at the Moon (${Math.round(dm).toLocaleString()} km), 2% for the air: umbra 1.02 × (${pm.toFixed(4)} + ${ps.toFixed(4)} − ${ss.toFixed(4)}) = ${ru.toFixed(4)}°, penumbra ${rp.toFixed(4)}°; Moon ${sm.toFixed(4)}°\nRatios ${kU.toFixed(2)} and ${kP.toFixed(2)} Moon radii vs NASA ${LE26.kU.toFixed(2)} and ${LE26.kP.toFixed(2)} (rule: ±10%). The shadow edge is an arc of Earth's round shadow.\nMoon altitude at mid-eclipse: Price, Utah ${alts[0].toFixed(1)}°, Ho Chi Minh City ${alts[1].toFixed(1)}° (both above the horizon, same instant)`}}
// T10: total solar eclipse of Aug 2, 2027 (upcoming; not scored). ecl = data/eclipse-2027-08-02.json
function solarPredict(A,M,ecl){if(!ecl)return {s:'up',v:'…',m:'Loading the eclipse path…'};
  if(M.kind==='globe'){const c=ecl.cities;return {s:'up',v:`Luxor ${Math.floor(c[0].dur/60)}m ${c[0].dur%60}s`,m:`NASA/Espenak: greatest eclipse 10:06:37 UT at 25°30.2′ N, 33°11.0′ E, 6m 22.6s, path 257.7 km.\nAstronomy Engine, totality: ${c.slice(0,7).concat(c.slice(-1)).map(q=>`${q.n} ${Math.floor(q.dur/60)}m ${String(q.dur%60).padStart(2,'0')}s from ${q.start} UT`).join('; ')}.\nCheckable on the day: time totality at these places, and note who sees it at all.`}}
  if(M.kind!=='black')return {s:'up',v:'no prediction',m:'No body in this model passes in front of the Sun, so it predicts no eclipse path or duration.'};
  // a dark body (Rahu-like) under the flat Sun casts the shadow; its track is laid on NASA's path mapped to the disk (the most favorable choice)
  const H=M.H,hb=Math.min(M.bH2||H/2,H*0.95),kk=hb/(H-hb),C=ecl.center.map(q=>feXY(q[1],q[2])),N_=ecl.north.map(q=>feXY(q[0],q[1])),S_=ecl.south.map(q=>feXY(q[0],q[1]));
  const near=(lat,lon)=>{const p=feXY(lat,lon);let bi=0,bd=1e18;for(let i=0;i<C.length;i++){const d=Math.hypot(p[0]-C[i][0],p[1]-C[i][1]);if(d<bd){bd=d;bi=i}}const i0=Math.max(0,bi-1),i1=Math.min(C.length-1,bi+1);
    const tx=C[i1][0]-C[i0][0],ty=C[i1][1]-C[i0][1],tl=Math.hypot(tx,ty),dmin=(ecl.center[i1][0]-ecl.center[i0][0]);const perp=Math.abs((p[0]-C[bi][0])*ty-(p[1]-C[bi][1])*tx)/tl;
    const w=Math.hypot(N_[bi][0]-S_[bi][0],N_[bi][1]-S_[bi][1]);return {i:bi,perp,v:tl/dmin,w}};
  const L0=near(25.687,32.639),W=L0.w,Db=(W+2*M.rSun*kk)/(1+kk),rows=[];
  let lux=null; // Luxor's own chord (it sits a little off the center line), so the headline and its row agree
  for(const c of ecl.cities){const q=near(c.la,c.lo),half=W/2,ch=q.perp<half?2*Math.sqrt(half*half-q.perp*q.perp):0,dur=ch/q.v*60;if(lux==null&&/^Luxor/.test(c.n))lux=ch?dur:0;
    rows.push(`${c.n}: flat ${ch?`${Math.floor(dur/60)}m ${String(Math.round(dur%60)).padStart(2,'0')}s`:'partial only'} (NASA path ${Math.round(q.w)} mi wide here on the disk), globe ${Math.floor(c.dur/60)}m ${String(c.dur%60).padStart(2,'0')}s`)}
  return {s:'up',v:`Luxor ${(()=>{const d=lux!=null?lux:W/L0.v*60;if(!d)return 'partial only';const r=Math.round(d);return `${Math.floor(r/60)}m ${String(r%60).padStart(2,'0')}s`})()}`,m:`A dark body ${Math.round(hb).toLocaleString()} mi up under the ${Math.round(H).toLocaleString()} mi Sun [Guessing: no published height or orbit; Rahu is described as "completely black … about the same distance as we think the moon is" (krishna.org)].\nIts shadow is laid along NASA's center line drawn on the disk (the most favorable track) and sized to NASA's width at Luxor: ${Math.round(W)} mi on the disk → body ${Db.toFixed(1)} mi wide (umbra width = D − (32 − D) × ${kk.toFixed(3)}).\nA fixed-size shadow keeps that width; on the disk NASA's path widens and narrows, so the two predictions part ways:\n${rows.join('\n')}\nCheckable on the day (Aug 2, 2027).`}}

// ---------- the scorecard: one rule per test, the same for every model
const CITIES={Sydney:{lat:-33.8688,lon:151.2093,tz:11,tzn:'AEDT',rise:'05:40',set:'20:05',src:'timeanddate'},
  'Buenos Aires':{lat:-34.6037,lon:-58.3816,tz:-3,tzn:'ART',rise:'05:37',set:'20:06',src:'timeanddate'},
  'Cape Town':{lat:-33.9249,lon:18.4241,tz:2,tzn:'SAST',rise:'05:31',set:'19:57',src:'timeanddate'},
  'New York':{lat:40.7128,lon:-74.0060,tz:-5,tzn:'EST',rise:'07:16',set:'16:31',src:'timeanddate'},
  Tokyo:{lat:35.6581,lon:139.7414,tz:9,tzn:'JST',rise:'06:47',set:'16:31',src:'NAOJ'}};
const OSTIA={lat:41.735,lon:12.282,tz:1};
const TOL={iou:0.90,eqAz:1.5,timeMin:10,sizeLo:0.95,sizeHi:1.05,durLo:171,durHi:209,ghost:1/MOON_SUN,night:1e-6};
const hm=(ms,tz)=>{const d=new Date(ms+tz*3600e3);return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')};
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
const f1=x=>x==null?'—':x.toFixed(1),f2=x=>x.toFixed(2);
function modelOf(M,mode){return {...M,mode}}
function scoreFlat(A,M,opt){opt=opt||{};const out={};
  // T1 Sun's size at sunset / at noon, Ostia, Feb 2 2011
  {const t0=Date.UTC(2011,1,2,-OSTIA.tz),d=flatDay(A,M,OSTIA.lat,OSTIA.lon,t0,4);let mx=null;for(const q of d.samples)if(q.vis&&(!mx||q.el>mx.el))mx=q;
   if(!d.set||!mx)out.T1={s:'ns',v:d.always?'Sun never sets here that day':'Sun never up',m:'No sunset in this model at Ostia on Feb 2, 2011, so there is no sunset size to compare.'};
   else{const r=d.set.diam/mx.diam;out.T1={s:r>=TOL.sizeLo&&r<=TOL.sizeHi?'ok':'bad',v:`${r.toFixed(3)} ×`,m:`${M.kind==='refl'?`Noon: image of the source in the dome, light path ${Math.round(mx.L).toLocaleString()} mi, size ${mx.diam.toFixed(3)}° (mirror magnification included)\nSunset (${hm(d.set.t,OSTIA.tz)} CET, ${d.set.cause==='cone'?'image ends high in the sky':'image reaches the horizon'}): size ${d.set.diam.toFixed(3)}°`:`Noon: slant distance ${Math.round(mx.L).toLocaleString()} mi → 2·atan(${M.rSun} ÷ ${Math.round(mx.L)}) = ${mx.diam.toFixed(3)}°\nSunset (${hm(d.set.t,OSTIA.tz)} CET, ${d.set.cause==='cone'?'spotlight edge':d.set.cause==='dark'?'black sun\'s dark circle':'horizon'}): slant ${Math.round(Math.hypot(M.H,flatDist(A,M,OSTIA,d.set.t))).toLocaleString()} mi → ${d.set.diam.toFixed(3)}°`}\nRatio ${d.set.diam.toFixed(3)} ÷ ${mx.diam.toFixed(3)} = ${r.toFixed(3)} (rule: 0.95 to 1.05)`}}}
  // T2 equinox: rises due east, sets due west
  {const rows=[];let ok=true;for(const [k,c] of Object.entries(CITIES)){const t0=Date.UTC(2027,2,20,-c.tz),d=flatDay(A,M,c.lat,c.lon,t0,4);
     if(!d.rise||!d.set){ok=false;rows.push(`${k}: ${d.always?'never sets':'never rises'}`);continue}
     const er=Math.abs(d.rise.az-90),es=Math.abs(d.set.az-270);if(er>TOL.eqAz||es>TOL.eqAz)ok=false;rows.push(`${k}: rise ${f1(d.rise.az)}°, set ${f1(d.set.az)}° (off by ${f1(er)}°, ${f1(es)}°)`)}
   out.T2={s:ok?'ok':'bad',v:ok?'all within 1.5°':'off',m:rows.join('\n')+'\nRule: rise within 1.5° of 90°, set within 1.5° of 270°, every city'}}
  // T3 South Pole, Dec 21 2025: up all 24 h
  {const d=flatDay(A,M,-89.9,0,Date.UTC(2025,11,21),4),s0=subsolar(A,new Date(Date.UTC(2025,11,21,12))),rr=(90+89.9)*MI,rs=(90-s0.lat)*MI;
   out.T3={s:d.always?'ok':'bad',v:d.always?'up 24 h':`up ${Math.round(d.samples.filter(q=>q.vis).length/d.samples.length*24)} h`,
     m:`Rim point (89.9° S): (90 + 89.9) × 69.09 = ${Math.round(rr).toLocaleString()} mi from the center\nSun's spot (${Math.abs(s0.lat).toFixed(2)}° S): (90 + ${Math.abs(s0.lat).toFixed(2)}) × 69.09 = ${Math.round(rs).toLocaleString()} mi\nOver the day the Sun's spot is ${Math.round(rr-rs).toLocaleString()} to ${Math.round(rr+rs).toLocaleString()} mi away\n${M.kind==='refl'?'Reflected Sun: the image of the source in the dome, searched at every sample: ':M.emit==='cone'&&!M.kind?`Spotlight reaches ${Math.round(M.H*Math.tan(M.alpha*D)).toLocaleString()} mi: `:''}${d.always?'lit at every sample':'dark for part of the day'}`}}
  // T4 sunrise and sunset times, Dec 21 2025
  {const rows=[];let ok=true;for(const [k,c] of Object.entries(CITIES)){const t0=Date.UTC(2025,11,21,-c.tz),d=flatDay(A,M,c.lat,c.lon,t0,4);
     if(!d.rise||!d.set){ok=false;rows.push(`${k}: ${d.always?'never sets':'never rises'}`);continue}
     const r=hm(d.rise.t,c.tz),s=hm(d.set.t,c.tz),er=Math.abs(toMin(r)-toMin(c.rise)),es=Math.abs(toMin(s)-toMin(c.set));if(er>TOL.timeMin||es>TOL.timeMin)ok=false;
     rows.push(`${k}: model ${r}–${s}, table ${c.rise}–${c.set} (${er} and ${es} min off)`)}
   out.T4={s:ok?'ok':'bad',v:ok?'all within 10 min':'off',m:rows.join('\n')+'\nRule: within 10 min of the published table'}}
  // T5 sunset is bottom-first through the horizon; Ostia Feb 2 2011 took 190 ± 1 s
  {const t0=Date.UTC(2011,1,2,-OSTIA.tz),d=flatDay(A,M,OSTIA.lat,OSTIA.lon,t0,4);
   if(!d.set)out.T5={s:'bad',v:'no sunset',m:'The Sun never goes below the horizon in this model that day.'};
   else if(d.set.cause!=='horizon')out.T5={s:'bad',v:`goes out at ${f1(d.set.el)}°`,m:M.kind==='refl'?`The image stops (no reflection path) while it is still ${f1(d.set.el)}° above the horizon. Nothing crosses the horizon.`:`The light ends at the ${d.set.cause==='dark'?'edge of the black sun\'s dark circle':'spotlight edge'} while the Sun's center is still ${f1(d.set.el)}° above the horizon (atan(${M.H.toLocaleString()} ÷ ${Math.round(flatDist(A,M,OSTIA,d.set.t)).toLocaleString()})). Nothing crosses the horizon.`};
   else{const du=flatSetDuration(A,M,OSTIA.lat,OSTIA.lon,d.set);const ok=du!=null&&du>=TOL.durLo&&du<=TOL.durHi;out.T5={s:ok?'ok':'bad',v:du==null?'—':`${Math.round(du)} s`,m:`Crosses the horizon bottom-first; lower limb gone → upper limb gone = ${du==null?'—':Math.round(du)} s (rule: 171–209 s, measured 190 ± 1 s)`}}}
  // T6 ghost suns at local noon, Dec 21 2025
  {let worst=null,rows=[];for(const [k,c] of Object.entries(CITIES)){const t=Date.UTC(2025,11,21,12-c.tz),s=subsolar(A,new Date(t)),g=ghostsFor(M,s,c);
     const b=g[0];if(b&&(!worst||b.flux>worst.flux))worst={...b,city:k};rows.push(`${k}: ${g.length?`${g.length} ${M.kind==='refl'?'extra image(s) besides the main one':'image(s)'}, brightest ${b.flux.toExponential(2)} Sun at ${f1(b.el)}° up, az ${f1(b.az)}°${b.R!=null?` (reflectance ${b.R.toFixed(3)}${b.tir?', total internal reflection':''})`:''}`:'none'}`)}
   const ok=!worst||worst.flux<=TOL.ghost;out.T6={s:ok?'ok':'bad',v:worst?`${worst.flux.toExponential(1)} Sun`:'none',m:rows.join('\n')+`\nRule: no image brighter than the full Moon, 1 ÷ ${Math.round(MOON_SUN).toLocaleString()} = ${TOL.ghost.toExponential(2)} of the Sun`}}
  // T7 night is dark: local midnight, Dec 21 2025 (direct Sun + light returned by the dome, traced)
  {const rows=[];let worst=0;const nightInd=opt.nightInd||{};for(const [k,c] of Object.entries(CITIES)){const t=Date.UTC(2025,11,21,-c.tz),s=subsolar(A,new Date(t)),v=directView(M,s,c.lat,c.lon);
     const ind=nightInd[k]!=null?nightInd[k]:0,tot=(v.vis?v.bright:0)+ind;worst=Math.max(worst,tot);rows.push(`${k}: direct ${v.vis?v.bright.toExponential(2):'0'}, returned (night-side mean at ${k} midnight) ${ind?ind.toExponential(2):'0'} → ${tot?tot.toExponential(2):'0'}`)}
   out.T7={s:worst<=TOL.night?'ok':'bad',v:worst?`${worst.toExponential(1)}`:'0',m:rows.join('\n')+'\n(fraction of the Sun overhead)\nRule: ≤ 1e-6. Measured: moonless clear night 0.002 lux ÷ direct sun 32,000–100,000 lux ≈ 2e-8 to 6e-8'}}
  // T8 day-night line: overlap of the model's dark area with the globe's night, three dates
  {const r=DN_TIMES.map(ms=>({ms,...dayNight(A,M,ms)})),lo=Math.min(...r.map(q=>q.iou));
   out.T8={s:lo>=TOL.iou?'ok':'bad',v:`overlap ${(lo*100).toFixed(0)}%`,m:r.map(q=>`${new Date(q.ms).toISOString().slice(0,10)} 12:00 UT: model dark ${(q.modelNight*100).toFixed(0)}% of the disk, globe night ${(q.globeNight*100).toFixed(0)}%, overlap ÷ either = ${(q.iou*100).toFixed(1)}% (${q.n} grid points)`).join('\n')+`\nRule: overlap ≥ ${TOL.iou*100}% at all three${M.kind==='black'?`\nDark circle radius ${Math.round(M.bR).toLocaleString()} mi around the point opposite the Sun`:''}`}}
  out.T9=lunarCheck(A,M);out.T10=solarPredict(A,M,opt.ecl);
  return out}
function flatDist(A,M,o,ms){const s=subsolar(A,new Date(ms)),p=feXY(o.lat,o.lon),q=feXY(s.lat,s.lon);return Math.hypot(p[0]-q[0],p[1]-q[1])}
function scoreGlobe(A,opt){const out={},D1=2*R_SUN_KM;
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
  out.T8={s:'ok',v:'overlap 100%',m:'The night line is the globe\'s own (Sun\'s center 0.833° below the horizon); T4 checks it against published sunrise and sunset tables.'};
  out.T9=lunarGlobe(A);out.T10=solarPredict(A,{kind:'globe'},opt&&opt.ecl);
  return out}

const api={ReflTracer,reflSidePaths,ghostsFor,DN_TIMES,gridPts,globeNight,dayNight,blackFit,LE26,sublunar,lunarFlat,lunarCheck,lunarGlobe,solarPredict,reflDefaults,reflGeom,reflSource,reflImages,reflDirect,reflView,reflPathOK,insideEll,SUN_OMEGA,blackDefaults,antisolar,inDark,blackView,nightReturned,inCone,CITIES,OSTIA,TOL,scoreFlat,scoreGlobe,flatDist,hm,D,MI,RIM,R_E,R_SUN_KM,N,MOON_SUN,feXY,subsolar,defaults,hLayer,nTop,gradOf,refrRun,refrElev,directView,globeView,globeEvents,globeSetDuration,
  flatDay,flatSetDuration,fresnel,shellR,domeR,domeHit,domeN,reflect,refract,ghosts,obs3,sun3,Tracer,sidePaths,azAt};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DomeLight=api;
})(typeof window!=='undefined'?window:globalThis);
