// Precession test per tools/precession/RULE.md. Run: node tools/precession/test.js OUT.json (needs astronomy-engine via NODE_PATH)
const fs=require('fs'),A=require('astronomy-engine');
const rows=fs.readFileSync(__dirname+'/../../data/catalogs/ulughbeg-1437-vizier.tsv','utf8').split('\n');
const hdr=rows.findIndex(l=>l.startsWith('recno\t'));const H=rows[hdr].split('\t');const col=n=>H.indexOf(n);
const D=Math.PI/180,EPS=23.4392911*D;
const dm=s=>{s=s.trim();if(!s)return null;const neg=s[0]==='-';const [d,m]=s.replace(/^[+-]/,'').split(':').map(Number);return (neg?-1:1)*(d+m/60)};
const hms=s=>{const [h,m,x]=s.trim().split(/\s+/).map(Number);return (h+m/60+x/3600)*15};
const dms=s=>{s=s.trim();const neg=s[0]==='-';const [d,m,x]=s.replace(/^[+-]/,'').split(/\s+/).map(Number);return (neg?-1:1)*(d+m/60+x/3600)};
const wrap=a=>((a+540)%360)-180;
const T=A.MakeTime(-205635.75);
// Hipparcos new reduction (I/311/hip2), epoch 1991.25, ICRS; propagated to 1437 with its own proper motion
const HIP={};for(const l of fs.readFileSync(__dirname+'/../../data/catalogs/hipparcos2-subset-for-ulughbeg.tsv','utf8').split('\n')){const f=l.split('\t');if(!/^ *\d+$/.test(f[0]||''))continue;HIP[f[0].trim()]=f.slice(1,5).map(Number)}
const DT=1437-1991.25,MAS=Math.PI/180/3.6e6; // J1437.0 = J2000 + (1437-2000) x 365.25 days
const R=A.Rotation_EQJ_ECT(T);
const stars=[];
for(const l of rows.slice(hdr+3)){if(!l.trim())continue;const f=l.split('\t');
  const I=f[col('I')].trim(),nU=f[col('n_U')].trim(),hip=f[col('HIP')].trim(),el=dm(f[col('Elon')]),eb=dm(f[col('Elat')]);
  if(I!=='1'||nU==='c'||!hip||el==null||eb==null)continue;
  const hp=HIP[hip];if(!hp)continue;const ra=hp[0]*D,de=hp[1]*D,pa=hp[2]*MAS*DT,pd=hp[3]*MAS*DT; // pmRA is mu_alpha* (includes cos dec)
  let x=Math.cos(de)*Math.cos(ra),y=Math.cos(de)*Math.sin(ra),z=Math.sin(de);
  const ea=[-Math.sin(ra),Math.cos(ra),0],ed=[-Math.sin(de)*Math.cos(ra),-Math.sin(de)*Math.sin(ra),Math.cos(de)];
  x+=pa*ea[0]+pd*ed[0];y+=pa*ea[1]+pd*ed[1];z+=pa*ea[2]+pd*ed[2];const nn=Math.hypot(x,y,z);x/=nn;y/=nn;z/=nn;
  // J2000 ecliptic (fixed obliquity)
  const ye=y*Math.cos(EPS)+z*Math.sin(EPS),ze=-y*Math.sin(EPS)+z*Math.cos(EPS);
  const l2=Math.atan2(ye,x)/D,b2=Math.asin(ze)/D;
  // globe precession theory: true ecliptic and equinox of date 1437
  const v=A.RotateVector(R,new A.Vector(x,y,z,T)),s=A.SphereFromVector(v);
  stars.push({hip,U:+f[col('U')],cst:f[col('cst')].trim(),dl:wrap(l2-el)*60,db:(b2-eb)*60,rl:wrap(s.lon-el)*60,rb:(s.lat-eb)*60,blat:eb});
}
const med=a=>{const b=[...a].sort((p,q)=>p-q),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
const rs=a=>{const m=med(a);return 1.4826*med(a.map(x=>Math.abs(x-m)))};
const n=stars.length,DL=stars.map(s=>s.dl),DB=stars.map(s=>s.db),RL=stars.map(s=>s.rl),RB=stars.map(s=>s.rb);
const sL=med(DL),oB=med(DB),oL2=med(RL),oB2=med(RB);
const out={rule:'tools/precession/RULE.md',n_stars:n,
 M0_no_drift:{median_dl_arcmin:sL,spread_dl_arcmin:rs(DL),median_db_arcmin:oB,spread_db_arcmin:rs(DB),note:'no drift predicts dl = 0; the median is the drift itself'},
 M1_one_rotation:{fitted_shift_arcmin:sL,fitted_shift_deg:sL/60,rate_arcsec_per_yr:sL*60/563,spread_dl_arcmin:rs(DL.map(x=>x-sL)),spread_db_arcmin:rs(DB.map(x=>x-oB))},
 M2_globe_theory:{residual_median_dl_arcmin:oL2,spread_dl_arcmin:rs(RL),residual_median_db_arcmin:oB2,spread_db_arcmin:rs(RB),predicted_shift_arcmin:sL-oL2},
 latitude_bands:[[-90,-30],[-30,0],[0,30],[30,90]].map(([a,b])=>{const g=stars.filter(s=>s.blat>=a&&s.blat<b);return {band:`${a} to ${b}`,n:g.length,median_dl_arcmin:g.length?med(g.map(s=>s.dl)):null,median_globe_residual_dl_arcmin:g.length?med(g.map(s=>s.rl)):null}})};
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
