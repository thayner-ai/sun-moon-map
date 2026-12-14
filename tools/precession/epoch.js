// Two-epoch precession test per tools/precession/RULE.md. node epoch.js OUT.json
const fs=require('fs'),A=require('astronomy-engine'),P=__dirname+'/../../data/catalogs/';
const D=Math.PI/180,EPS=23.4392911*D,MAS=Math.PI/180/3.6e6;
const dm=s=>{s=(s||'').trim();if(!s)return null;const neg=s[0]==='-';const [d,m]=s.replace(/^[+-]/,'').split(':').map(Number);return (neg?-1:1)*(d+m/60)};
const wrap=a=>((a+540)%360)-180;
const med=a=>{const b=[...a].sort((p,q)=>p-q),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
const rs=a=>{const m=med(a);return 1.4826*med(a.map(x=>Math.abs(x-m)))};
function table(file){const L=fs.readFileSync(P+file,'utf8').split('\n');const h=L.findIndex(l=>l.startsWith('recno\t'));const H=L[h].split('\t');const out=[];
  for(const l of L.slice(h+3)){if(!l.trim()||l.startsWith('#'))break;const f=l.split('\t');const o={};H.forEach((k,i)=>o[k]=(f[i]||'').trim());out.push(o)}return out}
const HIP={};for(const l of fs.readFileSync(P+'hipparcos2-subset-both.tsv','utf8').split('\n')){const f=l.split('\t');if(!/^ *\d+$/.test(f[0]||''))continue;HIP[f[0].trim()]=f.slice(1,5).map(Number)}
function run(rows,epoch,skip){const T=A.MakeTime((epoch-2000)*365.25),R=A.Rotation_EQJ_ECT(T),dt=epoch-1991.25,st=[];
  for(const o of rows){if(o.I!=='1'||!o.HIP||skip(o))continue;const el=dm(o.Elon),eb=dm(o.Elat),hp=HIP[o.HIP];if(el==null||eb==null||!hp)continue;
    const ra=hp[0]*D,de=hp[1]*D,pa=hp[2]*MAS*dt,pd=hp[3]*MAS*dt;
    let x=Math.cos(de)*Math.cos(ra),y=Math.cos(de)*Math.sin(ra),z=Math.sin(de);
    x+=-Math.sin(ra)*pa-Math.sin(de)*Math.cos(ra)*pd;y+=Math.cos(ra)*pa-Math.sin(de)*Math.sin(ra)*pd;z+=Math.cos(de)*pd;const n=Math.hypot(x,y,z);x/=n;y/=n;z/=n;
    const ye=y*Math.cos(EPS)+z*Math.sin(EPS),ze=-y*Math.sin(EPS)+z*Math.cos(EPS),s=A.SphereFromVector(A.RotateVector(R,new A.Vector(x,y,z,T)));
    st.push({hip:o.HIP,el,dl:wrap(Math.atan2(ye,x)/D-el)*60,db:(Math.asin(ze)/D-eb)*60,rl:wrap(s.lon-el)*60,rb:(s.lat-eb)*60})}
  const DL=st.map(s=>s.dl),RL=st.map(s=>s.rl),yrs=2000-epoch;
  return {stars:st,summary:{epoch,n:st.length,shift_arcmin:med(DL),rate_arcsec_per_yr:med(DL)*60/yrs,spread_dl_arcmin:rs(DL),spread_db_arcmin:rs(st.map(s=>s.db)),
    theory_shift_arcmin:med(DL)-med(RL),theory_rate_arcsec_per_yr:(med(DL)-med(RL))*60/yrs,catalog_zero_point_arcmin:med(RL),theory_spread_dl_arcmin:rs(RL)}}}
const ub=run(table('ulughbeg-1437-vizier.tsv'),1437,o=>o.n_U==='c'),ty=run(table('tycho-brahe-1601-vizier.tsv'),1601,()=>false);
const m=new Map(ty.stars.map(s=>[s.hip,s])),common=ub.stars.filter(s=>m.has(s.hip)).map(s=>{const t=m.get(s.hip);return {d:wrap(t.el-s.el)*60,dz:wrap(t.el-s.el)*60-(t.rl-s.rl)*0}});
const cs=common.map(c=>c.d);
const out={rule:'tools/precession/RULE.md',ulugh_beg_1437:ub.summary,tycho_1601:ty.summary,
  common_stars:{n:cs.length,median_tycho_minus_ub_longitude_arcmin:med(cs),spread_arcmin:rs(cs),rate_arcsec_per_yr:med(cs)*60/164,
    note_zero_point:'catalog_zero_point = median(theory - catalog); a catalog that reads too large has a negative zero point',rate_after_both_zero_points_arcsec_per_yr:(med(cs)-ub.summary.catalog_zero_point_arcmin+ty.summary.catalog_zero_point_arcmin)*60/164}};
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
