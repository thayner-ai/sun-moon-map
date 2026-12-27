/* Model Explorer core: geometry, light rules, rulers and the model registry for model-explorer.html.
   Loaded by the page (window.ModelExplorer) and by node for tools/model-explorer/check.py (module.exports).
   Every formula here is one already live on the site, cited where it is defined:
   - flat pole map: evidence.html "The two models" (r = (90 - lat) x 69.09 mi; lit within 8,794 mi; sunrise line 8,852 mi), index.html FE_MI / FE_SUN
   - stretchy-ruler sheet, inside-out world, concentric rings: tools/altmaps/RULES.md and alt-maps.html
   - flat + local Sun: dome-light defaults (Sun 3,000 mi up, 32 mi across, spotlight half-angle atan(8,794 / 3,000))
   - ring current dip (iron rivers): earth-generator.html s6 (Biot-Savart loop via complete elliptic integrals)
   - globe terminator: index.html (Sun's center 0.833 deg below the horizon) */
(function(root){
'use strict';
const D=Math.PI/180,R_KM=6371,R_MI=3958.8,KM_MI=0.621371,FE_MI=69.09,RIM=180*FE_MI,FE_SUN=8794,FE_RISE=FE_SUN+0.833*FE_MI;
const H_LS=3000,R_LS=16,ALPHA_LS=Math.atan(8794/3000)/D; // flat + local Sun (dome-light defaults)
const fmt=(n,d=0)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=l=>((l%360)+540)%360-180;

// ---------- Sun and Moon (Astronomy Engine, same calls as alt-maps.html sub())
function subPoint(A,body,ms){const t=new Date(ms),v=A.GeoVector(body,t,true),e=A.EquatorFromVector(A.RotateVector(A.Rotation_EQJ_EQD(t),v)),g=A.SiderealTime(t)*15;
  return {lat:e.dec,lon:wrap(e.ra*15-g),dist:e.dist*149597870.7}}
const altG=(la,lo,s)=>Math.asin(clamp(Math.sin(la*D)*Math.sin(s.lat*D)+Math.cos(la*D)*Math.cos(s.lat*D)*Math.cos((lo-s.lon)*D),-1,1))/D;
// day amount 0..1 from an altitude-like angle a (deg): 1 at the sunrise line (-0.833 deg), 0 at -6 deg (civil twilight)
const dayF=a=>{let f=clamp((a+6)/(6-0.833),0,1);return f*f*(3-2*f)};

// ---------- distances
const cosC=(a,b)=>clamp(Math.sin(a[0]*D)*Math.sin(b[0]*D)+Math.cos(a[0]*D)*Math.cos(b[0]*D)*Math.cos((a[1]-b[1])*D),-1,1);
const gcMi=(a,b)=>R_MI*Math.acos(cosC(a,b));
const feR=la=>(90-la)*FE_MI, feXY=(la,lo)=>{const r=feR(la);return [r*Math.sin(lo*D),r*Math.cos(lo*D)]};
const feDist=(a,b)=>{const p=feXY(a[0],a[1]),q=feXY(b[0],b[1]);return Math.hypot(p[0]-q[0],p[1]-q[1])};
function gcPts(a,b,n){n=n||96;const v=(la,lo)=>[Math.cos(la*D)*Math.cos(lo*D),Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D)],A=v(a[0],a[1]),B=v(b[0],b[1]),w=Math.acos(clamp(A[0]*B[0]+A[1]*B[1]+A[2]*B[2],-1,1)),o=[];
  if(w<1e-9)return [a,b];for(let k=0;k<=n;k++){const t=k/n,s1=Math.sin((1-t)*w)/Math.sin(w),s2=Math.sin(t*w)/Math.sin(w),x=s1*A[0]+s2*B[0],y=s1*A[1]+s2*B[1],z=s1*A[2]+s2*B[2];o.push([Math.asin(clamp(z,-1,1))/D,Math.atan2(y,x)/D])}return o}
// stretchy-ruler sheet (RULES.md map 1): r = 2R tan((90-lat)/2), m(r) = 1 + (r/2R)^2   [km]
const sR=la=>2*R_KM*Math.tan((90-la)/2*D), sLat=r=>90-2*Math.atan(r/(2*R_KM))/D, mR=r=>1+(r/(2*R_KM))**2;
function sheetRoute(a,b){const P=gcPts(a,b,400).map(p=>{const r=sR(p[0]);return [r*Math.sin(p[1]*D),r*Math.cos(p[1]*D)]});let L=0,T=0;
  for(let i=1;i<P.length;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]),rm=Math.hypot((P[i][0]+P[i-1][0])/2,(P[i][1]+P[i-1][1])/2);L+=l;T+=l/mR(rm)}return {sheetKm:L,trueKm:T}}
// concentric rings (RULES.md map 3): r = (90-lat) x 111.195 km; t(r) = sin(r/R)/(r/R)
const aR=la=>(90-la)*111.195, tR=r=>r<1e-6?1:Math.sin(r/R_KM)/(r/R_KM);
function ringRoute(a,b){const P=gcPts(a,b,400).map(p=>[aR(p[0]),p[1]*D]);let L=0,T=0;
  for(let i=1;i<P.length;i++){const dr=P[i][0]-P[i-1][0],rm=(P[i][0]+P[i-1][0])/2,dth=((P[i][1]-P[i-1][1]+3*Math.PI)%(2*Math.PI))-Math.PI;L+=Math.hypot(dr,rm*dth);T+=Math.hypot(dr,tR(rm)*rm*dth)}return {drawnKm:L,trueKm:T}}

// ---------- rulers: each returns {mi, math}
const ll=p=>`${Math.abs(p[0]).toFixed(2)}° ${p[0]>=0?'N':'S'}, ${Math.abs(p[1]).toFixed(2)}° ${p[1]>=0?'E':'W'}`;
const RULER={
 gc:(a,b)=>{const c=cosC(a,b),d=R_MI*Math.acos(c);return {mi:d,math:`Great circle: d = R × acos(sin φ₁ sin φ₂ + cos φ₁ cos φ₂ cos Δλ)\n= 3,958.8 × acos(${c.toFixed(5)}) = ${fmt(d)} mi`}},
 flat:(a,b)=>{const r1=feR(a[0]),r2=feR(b[0]),dl=Math.abs(wrap(a[1]-b[1])),d=Math.sqrt(Math.max(0,r1*r1+r2*r2-2*r1*r2*Math.cos(dl*D)));
   return {mi:d,math:`Straight line across the disk (Evidence page):\nr₁ = (90 − ${a[0].toFixed(2)}) × 69.09 = ${fmt(r1)} mi; r₂ = (90 − ${b[0].toFixed(2)}) × 69.09 = ${fmt(r2)} mi; Δλ = ${dl.toFixed(2)}°\nd = √(r₁² + r₂² − 2 r₁ r₂ cos Δλ) = ${fmt(d)} mi`}},
 sheet:(a,b)=>{const r=sheetRoute(a,b);return {mi:r.trueKm*KM_MI,math:`Stretchy rulers (RULES.md map 1): along the light path the sheet length is ${fmt(r.sheetKm*KM_MI)} mi;\neach piece ÷ m(r) = 1 + (r ÷ 12,742 km)² → ${fmt(r.trueKm*KM_MI)} mi (the globe's ${fmt(gcMi(a,b))} mi)`}},
 rings:(a,b)=>{const r=ringRoute(a,b);return {mi:r.trueKm*KM_MI,math:`Short rings (RULES.md map 3): drawn route ${fmt(r.drawnKm*KM_MI)} mi;\neast–west pieces × t(r) = sin(r ÷ R) ÷ (r ÷ R) → ${fmt(r.trueKm*KM_MI)} mi (the globe's ${fmt(gcMi(a,b))} mi)`}},
 inside:(a,b)=>{const g=gcMi(a,b);return {mi:g,math:`Inside-out (RULES.md map 2): the surface stays put, ruler factor 1 on it,\nso the ground distance is the globe's: ${fmt(g)} mi`}}
};

// ---------- Biot-Savart circular loop (same formula as earth-generator.html ringDip); returns [B_down, B_out] up to a common factor
function agmKE(m){let a=1,b=Math.sqrt(1-m),c=Math.sqrt(m),sum=m/2,p2=0.5;for(let i=0;i<30&&Math.abs(c)>1e-15;i++){const an=(a+b)/2,bn=Math.sqrt(a*b);c=(a-b)/2;a=an;b=bn;p2*=2;sum+=p2*c*c}const K=Math.PI/(2*a);return [K,K*(1-sum)]}
function loopB(a,d,rho){rho=Math.max(rho,1e-6);const z=d,s2=(a+rho)**2+z*z,m=4*a*rho/s2,[K,E]=agmKE(m),s=Math.sqrt(s2),q=(a-rho)**2+z*z;
  return [(K+(a*a-rho*rho-z*z)/q*E)/s,z/rho*(-K+(a*a+rho*rho+z*z)/q*E)/s]}
const ringDip=(a,d,rho)=>{const [z,r]=loopB(a,d,rho);return Math.atan2(z,Math.abs(r))/D};
// pot magnet (ring generator): center pole disk radius a1, outer ring a2..a3 (equal area: a3^2 - a2^2 = a1^2), depth d.
// A magnetized disk = current +I around its edge; the oppositely magnetized annulus = +I at its inner edge, -I at its outer edge (K = M x n).
// pol = +1: the face at the center is a magnetic S pole (field points down there, like Earth's north); pol = -1: N face up (field points up).
function potField(p,rho){const a3=Math.sqrt(p.a2*p.a2+p.a1*p.a1);let z=0,r=0;for(const [a,w] of [[p.a1,1],[p.a2,1],[a3,-1]]){const b=loopB(a,p.d,rho);z+=w*b[0];r+=w*b[1]}
  return {down:p.pol*z,out:p.pol*r,a3,dip:Math.atan2(p.pol*z,Math.abs(r))/D}}
// Faraday disk: EMF between axle and rim = 1/2 omega B a^2 (volts, with SI inputs)
const faradayEMF=(omega,B,a_m)=>0.5*omega*B*a_m*a_m;
// tilted dipole (earth-generator.html s6 uses the 2025 geomagnetic pole 80.85 N, 72.76 W): tan I = 2 tan(magnetic latitude)
const GEOPOLE=[80.85,-72.76];
const dipoleDip=(la,lo)=>{const lm=Math.asin(clamp(Math.sin(la*D)*Math.sin(GEOPOLE[0]*D)+Math.cos(la*D)*Math.cos(GEOPOLE[0]*D)*Math.cos((lo-GEOPOLE[1])*D),-1,1));return Math.atan(2*Math.tan(lm))/D};

// ---------- disk layouts: polar, North Pole at the center, longitude 0 straight down (as alt-maps.html and index.html feXY)
const DISK={
 flat:{r:feR,lat:r=>90-r/FE_MI,rmax:RIM},
 rings:{r:la=>(90-la)*FE_MI,lat:r=>90-r/FE_MI,rmax:RIM}, // 111.195 km = 69.09 mi per degree
 sheet:{r:la=>sR(la)*KM_MI,lat:r=>sLat(r/KM_MI),rmax:sR(-60)*KM_MI,edgeLat:-60}
};
// light rules: (lat, lon, env) -> 0..1
const LIGHT={
 globe:(la,lo,e)=>dayF(altG(la,lo,e.sun)),
 spot:(la,lo,e)=>{const p=feXY(la,lo);return dayF((FE_SUN-Math.hypot(p[0]-e.sxy[0],p[1]-e.sxy[1]))/FE_MI)}, // index.html: "altitude" = (8,794 - distance) / 69.09
 cone:(la,lo,e)=>{const p=feXY(la,lo),d=Math.hypot(p[0]-e.sxy[0],p[1]-e.sxy[1]);if(Math.atan2(d,H_LS)/D>ALPHA_LS+1e-12)return 0;const L=Math.hypot(d,H_LS),b=(H_LS/L)**2*(H_LS/L);return 0.45+0.55*Math.sqrt(b)}
};

// ---------- the registry
const G={maps:'Globe + flat maps',dome:'Dome and light models',elec:'Electrical models',inner:'Earth interior'};
const RULES_URL='https://github.com/thayner-ai/sun-moon-map/blob/main/tools/altmaps/RULES.md';
const REG=[
 {id:'globe',group:'maps',name:'Globe',short:'A spinning sphere, radius 3,958.8 mi, orbiting the Sun.',layout:'ortho',light:'globe',ruler:'gc',nrules:0,
  rules:['Places sit on a sphere of radius R = 3,958.8 mi.','Day and night: the Sun\'s center 0.833° below the horizon is sunrise and sunset (refraction plus half the Sun\'s width).','Distances: great circles, d = R × central angle.'],
  cite:[['evidence.html: "Globe model"','evidence.html'],['index.html: terminator definition','index.html']]},
 {id:'flatpole',group:'maps',name:'Flat pole map (the app\'s flat model)',short:'North Pole at the center, every degree of latitude 69.09 mi, the Sun a circling spotlight.',layout:'flat',light:'spot',ruler:'flat',
  rules:['A place at latitude φ sits at r = (90° − φ) × 69.09 mi, at angle = its longitude. The rim (the South Pole) is at 180 × 69.09 = 12,436 mi.','Distances are straight lines across the disk: d = √(r₁² + r₂² − 2 r₁ r₂ cos Δλ).','Light reaches 8,794 mi from the Sun\'s spot (equator ring 90 × 69.09 = 6,218 mi, × √2 = 8,794 mi); sunrise and sunset at 8,794 + 0.833 × 69.09 = 8,852 mi.'],
  cite:[['evidence.html: "The two models, and their fitted settings"','evidence.html'],['index.html: FE_MI = 69.09, FE_SUN = 8,794','index.html']]},
 {id:'bestfit',group:'maps',name:'Best-fit flat',short:'563 airports and survey sites laid flat only by the measured distances between neighbors.',layout:'plane',light:null,ruler:'plane',
  rules:['Each place is put where its measured distances to its neighbors fit best on a plane (no globe, no extra rules).','Distances: straight lines on the plane.','No light rule is defined for this layout, so no day/night shading is drawn. The Sun\'s overhead point is placed by a local fit to the nearest fitted places (approximate).'],
  cite:[['bestplane.html','bestplane.html'],['data/bestplane.json (tools/shapes/layouts.py)','data/bestplane.json']]},
 {id:'sheet',group:'maps',name:'Stretchy-ruler sheet',short:'A flat sheet (stereographic) where rulers grow away from the center and light runs on circles.',layout:'sheet',light:'globe',ruler:'sheet',nrules:4,
  rules:['r = 2R tan((90° − φ) ÷ 2), R = 6,371 km. The South Pole is infinitely far out (drawn to 60° S).','Rulers stretch: true length = sheet length ÷ m(r), m(r) = 1 + (r ÷ 2R)².','Light travels on circles on the sheet, so every sky and angle is the globe\'s: day and night come out as on the globe.','Magnetism is carried over point by point.'],
  cite:[['tools/altmaps/RULES.md: Map 1',RULES_URL],['alt-maps.html','alt-maps.html']]},
 {id:'rings',group:'maps',name:'Concentric rings',short:'The app\'s flat layout, but each ring is really as long as the globe\'s latitude circle.',layout:'rings',light:'globe',ruler:'rings',nrules:4,
  rules:['r = (90° − φ) × 111.195 km (= 69.09 mi). North–south lengths are true as drawn.','Rings are short: the ring at radius r is really 2πR sin(r ÷ R) long; east–west lengths × t(r) = sin(r ÷ R) ÷ (r ÷ R).','Light: every sky and angle is the globe\'s, so day and night are the globe\'s.','Magnetism is carried over point by point.'],
  cite:[['tools/altmaps/RULES.md: Map 3',RULES_URL],['alt-maps.html','alt-maps.html']]},
 {id:'inside',group:'maps',name:'Inside-out world',short:'Every point at distance d from the center moves to R² ÷ d: we live on the inside of the shell.',layout:'shell',light:'globe',ruler:'inside',nrules:4,
  rules:['The surface stays put (radius 6,371 km); we live on its inside.','The Sun sits 6,371² ÷ 149.6 million km = 0.271 km from the center; the Moon about 105.6 km.','Light travels on circles through the center, so every sky is the globe\'s.','Rulers off the surface shrink toward the center; on the surface the factor is 1.'],
  cite:[['tools/altmaps/RULES.md: Map 2',RULES_URL],['alt-maps.html','alt-maps.html']]},

 {id:'localsun',group:'dome',name:'Flat + local Sun',short:'The flat disk with a 32 mi Sun 3,000 mi up, shining as a spotlight.',layout:'flat',light:'cone',ruler:'flat',dome:'none',
  needs:{file:'dome-light-core.js',page:'dome-light.html',what:'its T1–T7 scores',soft:true},
  rules:['Same disk as the flat pole map.','Sun: 3,000 mi above its overhead point, 32 mi across.','Spotlight half-angle atan(8,794 ÷ 3,000) = 71.2°, so light reaches 3,000 × tan 71.2° = 8,794 mi on the ground.','Brightness falls as (H ÷ L)² × sin(elevation), L = slant distance.'],
  cite:[['dome-light.html defaults (dome-light branch)','dome-light.html'],['evidence.html: 8,794 mi light reach','evidence.html']]},
 {id:'mirror',group:'dome',name:'Mirror dome',short:'The local Sun under a mirror dome over the rim.',layout:'flat',light:'cone',ruler:'flat',dome:'mirror',domeLine:true,
  needs:{file:'dome-light-core.js',page:'dome-light.html',what:'the dome\'s returned light and T1–T7',soft:true},
  rules:['Flat + local Sun, plus a dome over the rim that reflects light (reflectance 0.9 by default).','Direct light: the same spotlight. The dome adds returned light and possible mirror images of the Sun (traced on the dome-light page).'],cite:[['dome-light.html (dome-light branch)','dome-light.html']]},
 {id:'snow',group:'dome',name:'Snow globe',short:'The local Sun inside a glass shell: reflection and refraction at the shell.',layout:'flat',light:'cone',ruler:'flat',dome:'snow',domeLine:true,
  needs:{file:'dome-light-core.js',page:'dome-light.html',what:'the shell\'s returned light and T1–T7',soft:true},
  rules:['Flat + local Sun inside a glass shell (air inside, vacuum outside by default).','The shell reflects part of the light by the Fresnel equations; the rest passes out.'],cite:[['dome-light.html (dome-light branch)','dome-light.html']]},
 {id:'refr',group:'dome',name:'Refraction',short:'The local Sun seen through air whose index changes with height, so light bends.',layout:'flat',light:'domelive',ruler:'flat',dome:'refr',
  needs:{file:'dome-light-core.js',page:'dome-light.html',what:'the bent-light day and night, and T1–T7'},
  rules:['Flat + local Sun, with a refracting air layer: n cos(e) stays constant along a ray.','Default bending k = 0.13 (as surveyors use), so the lit area changes.'],cite:[['dome-light.html (dome-light branch)','dome-light.html']]},
 {id:'reflected',group:'dome',name:'Reflected Sun',short:'The Sun we see is a reflection off the firmament.',layout:'flat',light:'domelive',ruler:'flat',dome:'reflected',modeAlias:['refl','reflected','reflect','reflected-sun'],
  needs:{file:'dome-light-core.js',mode:true,page:'dome-light.html',what:'its light rule and scores (being built on the dome-light branch)'},
  rules:['Being defined on the dome-light branch. Its rules and scores appear here once it is live.'],
  liveRules:['The light source is not the Sun we see: the visible Sun is its image in the dome\'s inner face (law of reflection: angle in = angle out). Place, size, brightness and path of the source are [Guessing]: no published account was found (dome-light.html card 7).','Default: the source sits inside the dome, under its top, 10,500 mi up, its path × 0.85 of the Sun\'s overhead point, picked by a search on the dome-light page (best azimuth error, next to the edge where the source would leave the dome); the dome reflects 100%.','The brightest image is "the Sun"; any other image is an extra sun (T6). Image size includes the curved mirror\'s magnification.','What the dome-light page finds: at most settings a source inside the dome is imaged everywhere at once, so every town sees a Sun all day and all night; at the default, next to the edge, some towns see it all day and others not at all; none of the three placings gives a Sun that rises in the east and sets in the west across the disk.'],
  cite:[['dome-light.html card 7: (d) Reflected Sun','dome-light.html']]},
 {id:'blacksun',group:'dome',name:'Black sun',short:'A dark body that blocks light, scored on the same checks plus eclipses.',layout:'flat',light:'domelive',ruler:'flat',dome:'blacksun',modeAlias:['black','blacksun','black-sun'],
  needs:{file:'dome-light-core.js',mode:true,page:'dome-light.html',what:'its light rule and scores, plus eclipses (being built on the dome-light branch)'},
  rules:['Being defined on the dome-light branch. Its rules and scores appear here once it is live.'],
  liveRules:['The local Sun shines in all directions; night is a dark circle opposite the Sun (its radius is fitted on the dome-light page, starting from 9,000 mi; this map uses 9,000 mi). No source gives a black sun that causes night: that part is [Guessing] (dome-light.html card 7).','Lunar eclipses: a dark "shadow object" (Rowbotham, Zetetic Astronomy, 1881, Ch. XI: "a dark or \'non-luminous satellite\'", "at no great distance above the earth\'s surface"); by default close to the Sun, as the Flat Earth Society wiki says.','Solar eclipses: "the moon passing between the sun and the observer" (Rowbotham); for Aug 2, 2027 a dark body is placed on NASA\'s center line and sized to NASA\'s width at Luxor.','What the dome-light page finds: the real night line is not a circle on this disk, so even the best radius overlaps the real night by only 45–79% (T8).'],
  cite:[['dome-light.html card 7: (e) Black sun','dome-light.html'],['Rowbotham, Zetetic Astronomy (1881), Ch. XI','https://sacred-texts.com/earth/za/za29.htm']]},

 {id:'dynamo',group:'elec',name:'Globe dynamo',short:'Liquid iron in the outer core as a self-sustaining dynamo; storms charge the ionosphere shell.',layout:'ortho',light:'globe',ruler:'gc',field:'dipole',
  rules:['Field winding: the liquid outer core (inferred).','Surface field drawn as a dipole tilted to the 2025 geomagnetic pole, 80.85° N 72.76° W: tan I = 2 tan(magnetic latitude).','Batteries: thunderstorms, 1,500–2,000 storms × 0.5–1 A = 750–2,000 A; outer plate: the ionosphere at about 250–280 kV.'],
  cite:[['earth-generator.html: A · Globe generator, s1, s6','earth-generator.html#s1']]},
 {id:'battery',group:'elec',name:'Flat battery',short:'The disk and a flat ionosphere plate as a capacitor charged by storms.',layout:'flat',light:'spot',ruler:'flat',
  rules:['Same disk as the flat pole map; the ionosphere is a flat upper plate.','Plate area π × 12,436² = 485.9 M sq mi, 2.47 × the globe\'s 196.9 M sq mi.','No field source is placed under the disk (see iron rivers).','Cavity: no conducting dome, so an open rim.'],
  cite:[['earth-generator.html: B · Flat battery, s1, s2','earth-generator.html#s2']]},
 {id:'flatdome',group:'elec',name:'Flat + dome',short:'The flat battery closed by a conducting dome: a closed-rim cavity.',layout:'flat',light:'spot',ruler:'flat',domeLine:true,
  rules:['The flat battery with a conducting dome over the rim (height and material not measured).','Cavity: a closed rim; its notes come from the Bessel zeros j(m,n) × 2.384 Hz.'],
  cite:[['earth-generator.html: C · Flat + dome, s8, s9','earth-generator.html#s8']]},
 {id:'iron',group:'elec',name:'Iron rivers',short:'One ring current under the disk; its field gives a dip at every place.',layout:'flat',light:'spot',ruler:'flat',field:'ring',
  rules:['One circular current of radius a at depth d under the disk, centered on the pole.','Field by Biot–Savart (complete elliptic integrals); dip I = atan(B_down ÷ |B_out|).','Best fit to 32 observatories: a = 5,200 mi, d = 1,300 mi (2 fitted numbers).'],
  cite:[['earth-generator.html s6: Iron rivers','earth-generator.html#s6']]},
 {id:'faraday',group:'elec',name:'Faraday disk',short:'The disk as a homopolar generator: EMF between the center and the rim.',layout:'flat',light:'spot',ruler:'flat',field:'faraday',
  needs:{file:'earth-generator.html',page:'earth-generator.html#s12',what:'view D, the Faraday-disk Earth (cards D1–D3)',soft:true},
  rules:['A conducting disk of radius a turning at ω in a field B across it makes EMF = ½ ω B a² between axle and rim.','The app\'s flat model has a disk that does not turn (the sky moves over it), so ω is a slider here; once a stellar day (86,164.099 s) is 7.292115 × 10⁻⁵ rad/s.','Earth as a generator, view D (card D1): a 20,014 km disk turning once a stellar day in a uniform field gives ½ωBa² = 584 kV at 40 µT, 365 kV at 25 µT and 949 kV at 65 µT.','Faraday tried it with the Thames in 1832 and got "very irregular" readings.'],
  cite:[['earth-generator.html view D: Faraday-disk Earth (D1 calculator)','earth-generator.html#s12'],['earth-generator.html s1: Homopolar (Faraday) disk','earth-generator.html#s1'],['evidence.html: "The disk does not turn"','evidence.html']]},
 {id:'ringgen',group:'elec',name:'Ring generator (pot magnet)',short:'A center pole with an outer ring of the opposite pole, like a speaker\'s pot magnet.',layout:'flat',light:'spot',ruler:'flat',field:'pot',
  rules:['A center magnet (radius a₁) faces up with one pole; an outer ring (radius a₂ to a₃, same area) faces up with the other. Built on this page.','Field by Biot–Savart: each magnet is replaced by its edge currents (+I at a₁, +I at a₂, −I at a₃).','A magnet\'s N face sends field up and out, so with N at the center the dip there is −90° (up), while Earth\'s north measures +90° (down). The switch flips the poles.'],
  cite:[['earth-generator.html s6 (same loop formula)','earth-generator.html#s6']]},

 {id:'seismic',group:'inner',name:'Seismic shadow',short:'Where direct P waves stop: a liquid core casts a shadow on the far side of a quake.',layout:'ortho',light:'globe',ruler:'gc',geo:['globe','flatpole'],
  needs:{file:'data/seismic.json',page:'seismic.html',what:'the quakes, the station arrivals and Evidence Test 17'},
  rules:['Globe: direct P waves stop at a fixed angle from the quake (fit to the arrivals).','Flat: the same cut-off as a distance across the disk (fit the same way).'],cite:[['seismic.html (seismic branch)','seismic.html']]},
 {id:'volcano',group:'inner',name:'Volcanoes & plates',short:'Holocene volcanoes and ocean trenches on the model\'s map.',layout:'ortho',light:'globe',ruler:'gc',geo:['globe','flatpole'],
  needs:{file:'data/volcanoes.json',page:'index.html',what:'the volcano and plate data'},
  rules:['Volcano positions from the Smithsonian Global Volcanism Program; trenches from published surveys (volcanoes branch).'],cite:[['Volcano layer on the map (volcanoes branch)','index.html']]},
 {id:'magnetic',group:'inner',name:'Magnetic field on each model',short:'Compass dip drawn on whichever map you pick, with the 32 observatories.',layout:'ortho',light:'globe',ruler:'gc',field:'dipole',geo:['globe','flatpole','rings','sheet'],
  needs:{layer:'magnetic',page:'index.html',what:'the full WMM2025 field arrives with the magnetic layer on the map (index.html); that layer keeps its field model inside the map page, so this page draws the tilted dipole',soft:true},
  rules:['Until the WMM2025 layer is live: a dipole tilted to the 2025 geomagnetic pole (80.85° N, 72.76° W), tan I = 2 tan(magnetic latitude).','Globe, sheet and rings: the field is carried point by point with the map (RULES.md rule 4).','Flat pole map: the app\'s flat model defines no field source, so the dip drawn there is the globe\'s dipole placed on the disk: a picture of the measured field, not a flat prediction (earth-generator.html s5).'],
  cite:[['earth-generator.html s5, s6','earth-generator.html#s6'],['Evidence Test 12','evidence.html#t12'],['data/magnetic-observatories.json (INTERMAGNET)','data/magnetic-observatories.json']]}
];
const byId=Object.fromEntries(REG.map(m=>[m.id,m]));

// latitude circle lengths by each model's ruler (miles)
function circleMi(model,la){const g=2*Math.PI*R_MI*Math.cos(la*D),f=2*Math.PI*feR(la),r=model.ruler;
  if(r==='flat')return {mi:f,math:`2π × (90 − ${la}) × 69.09 = ${fmt(f)} mi`};
  if(r==='rings'){const rr=aR(la),t=tR(rr),tr=2*Math.PI*R_KM*Math.sin(rr/R_KM)*KM_MI;return {mi:tr,math:`drawn 2π × ${fmt(rr*KM_MI)} = ${fmt(2*Math.PI*rr*KM_MI)} mi × t ${t.toFixed(3)} = ${fmt(tr)} mi`}}
  if(r==='sheet'){if(la<-60)return {mi:null,math:'off the sheet (drawn to 60° S)'};const rr=sR(la),m=mR(rr),tr=2*Math.PI*rr/m*KM_MI;return {mi:tr,math:`sheet 2π × ${fmt(rr*KM_MI)} = ${fmt(2*Math.PI*rr*KM_MI)} mi ÷ m ${m.toFixed(3)} = ${fmt(tr)} mi`}}
  if(r==='plane')return {mi:null,math:'not defined (the plane has no latitude rule)'};
  return {mi:g,math:`2π × 3,958.8 × cos ${la}° = ${fmt(g)} mi`}}

const api={D,R_KM,R_MI,KM_MI,FE_MI,RIM,FE_SUN,FE_RISE,H_LS,R_LS,ALPHA_LS,fmt,clamp,wrap,subPoint,altG,dayF,cosC,gcMi,feR,feXY,feDist,gcPts,sR,sLat,mR,sheetRoute,aR,tR,ringRoute,RULER,
  agmKE,loopB,ringDip,potField,faradayEMF,GEOPOLE,dipoleDip,DISK,LIGHT,G,REG,byId,circleMi,ll,RULES_URL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ModelExplorer=api;
})(this);
