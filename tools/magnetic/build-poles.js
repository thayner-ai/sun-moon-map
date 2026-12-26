// Builds the dip-pole path (1590 -> 2025) embedded in the 🧲 Magnetic field plugin (index.html, MAG-POLES block), using the plugin's own
// spherical-harmonic code (the WMM-CORE block). Dip pole = the point on the WGS84 ellipsoid (height 0) where the horizontal field H is 0.
//   1590-1895: gufm1 (Jackson, Jonkers & Walker 2000, Phil. Trans. R. Soc. A 358, 957-990), degree 14, cubic B-splines in time.
//              Coefficients: tools/magnetic/gufm1.txt.gz = gufm1_data.txt as mirrored in github.com/nknezek/gufm1 (identical to the copy in
//              github.com/martinrehfeld/gufm1-webservice; original: jupiter.ethz.ch/~cfinlay/gufm1.html).
//   1900-2025: IGRF-14 (IAGA 2024, doi:10.5281/zenodo.14012302), tools/magnetic/IGRF14.shc (identical to the copy in the ppigrf 2.2.0 package),
//              linear between the 5-year epochs.
// Usage: node tools/magnetic/build-poles.js [index.html]          -> prints the JSON
//        node tools/magnetic/build-poles.js --check [index.html]  -> checks the block in index.html matches, and the published cross-checks
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const args=process.argv.slice(2),check=args[0]==='--check';if(check)args.shift();
const htmlPath=args[0]||path.join(__dirname,'../../index.html'),html=fs.readFileSync(htmlPath,'utf8');
const a=html.indexOf('// WMM-CORE-BEGIN'),b=html.indexOf('// WMM-CORE-END');if(a<0||b<0)throw new Error('WMM-CORE block not found');
const K=new Function(html.slice(a,b)+'\nreturn {WMM25,wmmCoef,wmmDipPole};')();
const ix=(n,m)=>n*(n+1)/2-1+m;
// --- IGRF-14 .shc ---
function igrf(){
  const L=fs.readFileSync(path.join(__dirname,'IGRF14.shc'),'utf8').split('\n').filter(l=>l.trim()&&!l.startsWith('#'));
  const hdr=L[0].trim().split(/\s+/).map(Number),nmax=hdr[1],ep=L[1].trim().split(/\s+/).map(Number),N=nmax*(nmax+3)/2;
  const G=ep.map(()=>new Float64Array(N)),Hh=ep.map(()=>new Float64Array(N));
  for(const l of L.slice(2)){const v=l.trim().split(/\s+/).map(Number),n=v[0],m=v[1];for(let e=0;e<ep.length;e++)(m<0?Hh:G)[e][ix(n,Math.abs(m))]=v[2+e]}
  return {nmax,ep,at(t){let e=Math.min(ep.length-2,Math.max(0,ep.findIndex((x,i)=>t>=x&&t<=ep[i+1])));const f=(t-ep[e])/(ep[e+1]-ep[e]),g=new Float64Array(N),h=new Float64Array(N);
    for(let k=0;k<N;k++){g[k]=G[e][k]+(G[e+1][k]-G[e][k])*f;h[k]=Hh[e][k]+(Hh[e+1][k]-Hh[e][k])*f}return {g,h}}};
}
// --- gufm1 (B-splines, order 4) ---
function gufm(){
  const v=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'gufm1.txt.gz'))).toString().split('\n').slice(1).join(' ').trim().split(/\s+/).map(Number);
  const lmax=v[0],ns=v[1],kn=v.slice(2,2+ns+4),n=lmax*(lmax+2),gt=v.slice(2+ns+4);if(gt.length!==n*ns)throw new Error('gufm1 size');
  const N=lmax*(lmax+3)/2;
  function basis(t){const B=new Float64Array(ns);if(t>=kn[ns])t=kn[ns]-1e-9; // Cox-de Boor
    let b=kn.slice(0,-1).map((k,j)=>t>=k&&t<kn[j+1]?1:0);
    for(let p=2;p<=4;p++){const nb=[];for(let j=0;j<kn.length-p;j++){let s=0;const d1=kn[j+p-1]-kn[j],d2=kn[j+p]-kn[j+1];
      if(d1>0)s+=(t-kn[j])/d1*b[j];if(d2>0)s+=(kn[j+p]-t)/d2*b[j+1];nb.push(s)}b=nb}
    for(let j=0;j<ns;j++)B[j]=b[j];return B}
  return {nmax:lmax,t0:kn[3],t1:kn[ns],at(t){const B=basis(t),raw=new Float64Array(n);for(let j=0;j<ns;j++)if(B[j])for(let k=0;k<n;k++)raw[k]+=B[j]*gt[j*n+k];
    const g=new Float64Array(N),h=new Float64Array(N);let i=0;
    for(let l=1;l<=lmax;l++){g[ix(l,0)]=raw[i++];for(let m=1;m<=l;m++){g[ix(l,m)]=raw[i++];h[ix(l,m)]=raw[i++]}}return {g,h}}};
}
const I=igrf(),Gu=gufm(),out={N:[],S:[]};
let pn=[70,-96],ps=[-72,150]; // starting guesses (1590 is near these); each year starts from the last pole
function step(M,t){const c=M.at(t),n=K.wmmDipPole(M.nmax,c.g,c.h,pn[0],pn[1]),s=K.wmmDipPole(M.nmax,c.g,c.h,ps[0],ps[1]);pn=[n.lat,n.lon];ps=[s.lat,s.lon];
  if(n.H>1||s.H>1)throw new Error('pole search did not converge at '+t);return [n,s]}
// march from 1900 backward and forward so each search starts close; first a rough start
{const c=I.at(1900),n=K.wmmDipPole(I.nmax,c.g,c.h,70,-96),s=K.wmmDipPole(I.nmax,c.g,c.h,-72,150);pn=[n.lat,n.lon];ps=[s.lat,s.lon]}
const r2=v=>Math.round(v*100)/100,back=[];
for(let t=1895;t>=1590;t-=5){const [n,s]=step(Gu,t);back.push([t,n,s])}
back.reverse().forEach(([t,n,s])=>{out.N.push([t,r2(n.lat),r2(n.lon)]);out.S.push([t,r2(s.lat),r2(s.lon)])});
{const c=I.at(1900),n=K.wmmDipPole(I.nmax,c.g,c.h,70,-96),s=K.wmmDipPole(I.nmax,c.g,c.h,-72,150);pn=[n.lat,n.lon];ps=[s.lat,s.lon]}
for(let t=1900;t<=2025;t++){const [n,s]=step(I,t);out.N.push([t,r2(n.lat),r2(n.lon)]);out.S.push([t,r2(s.lat),r2(s.lon)])}
// continuity at the 1900 join: gufm1 (valid to 1990) vs IGRF-14, both at 1900
const gu1900=(()=>{const r=out.N.find(q=>q[0]===1900),c=Gu.at(1900);return K.wmmDipPole(Gu.nmax,c.g,c.h,r[1],r[2])})();
const json=JSON.stringify(out);
if(!check){console.log(json);process.exit(0)}
// --- checks ---
let bad=0;const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)bad++};
const m=html.match(/\/\/ MAG-POLES-BEGIN\n\s*const POLES=(.*);\n\s*\/\/ MAG-POLES-END/);ok(m&&m[1]===json,'embedded POLES block matches a fresh build ('+(json.length)+' bytes)');
const at=(arr,t)=>arr.find(r=>r[0]===t),dk=(p,q)=>{const R=6371,la1=p[0]*Math.PI/180,la2=q[0]*Math.PI/180,dl=(p[1]-q[1])*Math.PI/180;
  return R*Math.acos(Math.min(1,Math.sin(la1)*Math.sin(la2)+Math.cos(la1)*Math.cos(la2)*Math.cos(dl)))};
// IGRF-13 definitive (DGRF) epochs as listed in Wikipedia "North magnetic pole" / "South magnetic pole" (table "IGRF-13 estimate"); DGRF 1990-2010 are the same in IGRF-14
const WIKI={N:{1990:[78.095,-103.689],2000:[80.972,-109.640],2010:[85.020,-132.834]},S:{1990:[-64.910,138.902],2000:[-64.661,138.303],2010:[-64.432,137.325]}};
for(const h of ['N','S'])for(const t of [1990,2000,2010]){const r=at(out[h],t),d=dk([r[1],r[2]],WIKI[h][t]);ok(d<3,`${h} ${t}: ${r[1]}, ${r[2]} vs ${WIKI[h][t].join(', ')} -> ${d.toFixed(2)} km`)}
// WMM2025 NOAA pole files (WMM2025_NP.txt / WMM2025_SP.txt, Dec 2024): lon lat year
const NOAA={N:[[139.298,85.762,2025],[135.938,85.558,2026],[132.995,85.350,2027],[130.407,85.141,2028],[128.121,84.931,2029],[126.092,84.723,2030]],
  S:[[135.078,-63.851,2025],[134.920,-63.812,2026],[134.763,-63.772,2027],[134.606,-63.733,2028],[134.449,-63.693,2029],[134.293,-63.654,2030]]};
for(const h of ['N','S'])for(const [lo,la,t] of NOAA[h]){const c=K.wmmCoef(K.WMM25,t),p=K.wmmDipPole(12,c.g,c.h,la,lo),d=dk([p.lat,p.lon],[la,lo]);
  ok(d<0.5,`WMM2025 ${h} ${t}: ${p.lat.toFixed(3)}, ${p.lon.toFixed(3)} vs NOAA ${la}, ${lo} -> ${d.toFixed(3)} km`)}
const i25=at(out.N,2025),w25=[85.762,139.298];console.log(`info IGRF-14 2025 N pole ${i25[1]}, ${i25[2]} vs WMM2025 ${w25} -> ${dk([i25[1],i25[2]],w25).toFixed(1)} km (two different models)`);
{const r=at(out.N,1900);console.log(`info 1900 join: gufm1 N ${gu1900.lat.toFixed(2)}, ${gu1900.lon.toFixed(2)} vs IGRF-14 N ${r[1]}, ${r[2]} -> ${dk([gu1900.lat,gu1900.lon],[r[1],r[2]]).toFixed(1)} km`)}
console.log(`info first/last: N ${out.N[0]} .. ${out.N[out.N.length-1]}; S ${out.S[0]} .. ${out.S[out.S.length-1]}`);
if(bad){console.log('FAILED');process.exit(1)}console.log('PASS');
