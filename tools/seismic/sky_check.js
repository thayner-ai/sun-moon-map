// Sun/Moon numbers at the three quake origin times (astronomy-engine), for cross-checking seismic.html's sky layer.
// Usage: node tools/seismic/sky_check.js [path/to/astronomy-engine]
const A=require(process.argv[2]||'astronomy-engine');
const Q=[['Okhotsk','2013-05-24T05:44:48.98Z',54.892,153.221],['Fiji','2018-08-19T00:19:40.67Z',-18.1125,-178.153],['Bolivia','1994-06-09T00:33:16.23Z',-13.841,-67.553]];
const w180=a=>((a%360)+540)%360-180,n360=a=>((a%360)+360)%360;
function sub(body,t){const v=A.GeoVector(body,t,true),r=A.RotateVector(A.Rotation_EQJ_EQD(t),v),eq=A.EquatorFromVector(r);return {lat:eq.dec,lon:w180((eq.ra-A.SiderealTime(t))*15)}}
for(const [n,iso,lat,lon] of Q){const t=new Date(iso),ob=new A.Observer(lat,lon,0);
  const look=b=>{const eq=A.Equator(b,t,ob,true,true),h=A.Horizon(t,ob,eq.ra,eq.dec);return {alt:+h.altitude.toFixed(3),az:+h.azimuth.toFixed(3)}};
  const S=sub(A.Body.Sun,t),M=sub(A.Body.Moon,t),ill=A.Illumination(A.Body.Moon,t),ph=A.MoonPhase(t);
  const dist=A.GeoMoon(t).Length()*A.KM_PER_AU;
  const gq=A.Equator(A.Body.Moon,t,ob,true,true); // topocentric of date
  const ha=w180(A.SiderealTime(t)*15+lon-gq.ra*15);
  const ap=[];let a=A.SearchLunarApsis(new Date(t-20*864e5));for(let i=0;i<4;i++){ap.push({k:a.kind===0?'perigee':'apogee',t:a.time.date.toISOString(),km:Math.round(a.dist_km),d:+((a.time.date-t)/864e5).toFixed(2)});a=A.NextLunarApsis(a)}
  const phs=[0,180].map(L=>{const p=A.SearchMoonPhase(L,new Date(t-30*864e5),40);let x=p;const out=[];for(let i=0;i<3&&x;i++){out.push(+((x.date-t)/864e5).toFixed(2));x=A.SearchMoonPhase(L,new Date(x.date.getTime()+864e5),40)}return out});
  console.log(JSON.stringify({n,iso,sun:{sub:{lat:+S.lat.toFixed(3),lon:+S.lon.toFixed(3)},...look(A.Body.Sun)},moon:{sub:{lat:+M.lat.toFixed(3),lon:+M.lon.toFixed(3)},...look(A.Body.Moon),phaseAngle:+ph.toFixed(2),illum:+(ill.phase_fraction*100).toFixed(1),km:Math.round(dist),hourAngle:+ha.toFixed(2)},apsides:ap.filter(x=>Math.abs(x.d)<16),newMoonDays:phs[0],fullMoonDays:phs[1]}));
}
