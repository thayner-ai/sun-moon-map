// Checks the 🧲 Magnetic field plugin's World Magnetic Model code (the WMM-CORE block in index.html, run as shipped)
// against NOAA NCEI's official WMM2025 test values (WMM2025_TEST_VALUES.txt, Feb 2025:
// https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025_TEST_VALUES.txt). Also checks the coefficients embedded in
// index.html against tools/magnetic/WMM2025.COF. Usage: node tools/magnetic/test-wmm.js [path/to/index.html]
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../../index.html'),'utf8');
const a=html.indexOf('// WMM-CORE-BEGIN'),b=html.indexOf('// WMM-CORE-END');if(a<0||b<0)throw new Error('WMM-CORE block not found');
const M=new Function(html.slice(a,b)+'\nreturn {WMM25,wmmAt,wmmYear};')();
// Date, height km, lat, lon, X, Y, Z, H, F, I, D, GV, Xdot, Ydot, Zdot, Hdot, Fdot, Idot, Ddot (NOAA's columns; GV not checked)
const T=`2025.0,0.0,80.0,0.0,6521.6,145.9,54791.5,6523.2,55178.5,83.21,1.28,1.28,-8.3,59.5,31.1,-7.0,30.1,0.01,0.52
2025.0,0.0,0.0,120.0,39677.8,-109.6,-10580.2,39677.9,41064.3,-14.93,-0.16,NaN,9.5,-23.1,79.4,9.6,-11.2,0.11,-0.03
2025.0,0.0,-80.0,240.0,6117.5,15751.9,-52022.5,16898.1,54698.2,-72.00,68.78,-51.22,33.3,-8.6,95.5,4.0,-89.6,0.03,-0.12
2025.0,100.0,80.0,0.0,6216.0,92.4,52598.8,6216.7,52964.9,83.26,0.85,0.85,-7.7,56.5,28.7,-6.9,27.6,0.01,0.52
2025.0,100.0,0.0,120.0,37688.6,-96.2,-10152.1,37688.7,39032.1,-15.08,-0.15,NaN,9.2,-21.0,72.9,9.2,-10.0,0.11,-0.03
2025.0,100.0,-80.0,240.0,5907.6,14780.3,-49540.7,15917.1,52035.0,-72.19,68.21,-51.79,30.6,-8.0,89.2,3.9,-83.8,0.03,-0.11
2027.5,0.0,80.0,0.0,6500.8,294.5,54869.4,6507.5,55253.9,83.24,2.59,2.59,-8.3,59.5,31.1,-5.6,30.3,0.01,0.53
2027.5,0.0,0.0,120.0,39701.6,-167.4,-10381.8,39702.0,41036.9,-14.65,-0.24,NaN,9.5,-23.1,79.4,9.6,-10.7,0.11,-0.03
2027.5,0.0,-80.0,240.0,6200.7,15730.3,-51783.7,16908.3,54474.2,-71.92,68.49,-51.51,33.3,-8.6,95.5,4.2,-89.5,0.04,-0.12
2027.5,100.0,80.0,0.0,6196.7,233.8,52670.5,6201.1,53034.3,83.29,2.16,2.16,-7.7,56.5,28.7,-5.6,27.8,0.01,0.52
2027.5,100.0,0.0,120.0,37711.5,-148.7,-9969.8,37711.8,39007.4,-14.81,-0.23,NaN,9.2,-21.0,72.9,9.3,-9.7,0.11,-0.03
2027.5,100.0,-80.0,240.0,5984.0,14760.1,-49317.7,15927.0,51825.7,-72.10,67.93,-52.07,30.6,-8.0,89.2,4.0,-83.7,0.03,-0.11`;
// tolerance = half a unit in the last printed digit (+ float slack): 0.05 nT, 0.005°, 0.05 nT/yr, 0.005°/yr
const K=['X','Y','Z','H','F','I','D',null,'dX','dY','dZ','dH','dF','dI','dD'],TOL={X:.05,Y:.05,Z:.05,H:.05,F:.05,I:.005,D:.005,dX:.05,dY:.05,dZ:.05,dH:.05,dF:.05,dI:.005,dD:.005};
let fail=0,n=0,worst={};
for(const line of T.split('\n')){const v=line.split(',').map(Number),[t,h,lat,lon]=v,e=M.wmmAt(lat,lon,h,t);
  K.forEach((k,i)=>{if(!k)return;const want=v[4+i],got=e[k],d=Math.abs(got-want);n++;worst[k]=Math.max(worst[k]||0,d);
    if(d>TOL[k]+1e-9){fail++;console.log(`FAIL ${t} h=${h} ${lat},${lon} ${k}: got ${got.toFixed(3)} want ${want}`)}})}
// coefficient file check
const cof=fs.readFileSync(path.join(__dirname,'WMM2025.COF'),'utf8').split('\n').slice(1).map(l=>l.trim().split(/\s+/).map(Number)).filter(r=>r.length===6&&r[0]>=1&&r[0]<=12);
let cbad=0;cof.forEach((r,k)=>{if(M.WMM25.g[k]!==r[2]||M.WMM25.h[k]!==r[3]||M.WMM25.dg[k]!==r[4]||M.WMM25.dh[k]!==r[5])cbad++});
// decimal year
const y1=M.wmmYear(Date.UTC(2027,6,2,12)); // 2027-07-02 12:00 UTC = 2027 + 182.5/365
const ydiff=Math.abs(y1-(2027+182.5/365));
console.log(`WMM2025 test values: ${n-fail}/${n} values within half a unit of the last printed digit (12 rows × 14 elements)`);
console.log('worst |difference|:',Object.entries(worst).map(([k,v])=>`${k} ${v.toFixed(4)}`).join(', '));
console.log(`coefficients vs WMM2025.COF: ${cof.length} rows, ${cbad} differences; decimal year check ${ydiff<1e-9?'ok':'FAIL'}`);
if(fail||cbad||cof.length!==90||ydiff>1e-9){console.log('FAILED');process.exit(1)}console.log('PASS');
