// Step 3 (Tier B): what angle a person at each place would measure to the Sun and Moon, from the Astronomy Engine ephemeris
// (npm astronomy-engine, the same library the app uses). Geometric altitude (no refraction), topocentric distance.
// Run: node tools/fit3d/angles.js /home/claude/work/sites.json /home/claude/work/shape.json > /home/claude/work/angles.json
const A=require(process.env.AE||'astronomy-engine'),fs=require('fs');
const S=JSON.parse(fs.readFileSync(process.argv[2])),H=JSON.parse(fs.readFileSync(process.argv[3]));
const ix=H.keep,obs=ix.map(i=>new A.Observer(S.lat[i],S.lon[i],0)),AU=149597870.7;
function run(t0,step,count,bodies){const out=[];for(let k=0;k<count;k++){const d=new Date(t0+k*step*60000),t=A.MakeTime(d),row={utc:d.toISOString()};
  for(const b of bodies){const alt=[],dist=[];for(const o of obs){const eq=A.Equator(A.Body[b],t,o,true,true),h=A.Horizon(t,o,eq.ra,eq.dec);alt.push(+h.altitude.toFixed(4));dist.push(Math.round(eq.dist*AU))}
    row[b]={alt,dist}}out.push(row)}return out}
const res={
 dec2025:run(Date.UTC(2025,11,21,0,0),10,144,['Sun']),
 feb2011:run(Date.UTC(2011,1,2,0,0),10,144,['Sun']),
 mar2018:run(Date.UTC(2018,2,21,11,0),10,13,['Sun']),
 aug2027:run(Date.UTC(2027,7,2,8,20),5,48,['Sun','Moon'])};
process.stdout.write(JSON.stringify(res));
