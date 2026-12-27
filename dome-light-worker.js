/* Dome light: scorecard worker. Runs every model's tests off the page's main thread (some are slow: the Reflected Sun
   searches the dome for mirror points at every time step). Messages: {tok, key, M, ecl, kind:'flat'|'globe'|'blackFit'}. */
importScripts('lib/astronomy.browser.min.js','dome-light-core.js');
const A=self.Astronomy,L=self.DomeLight;
onmessage=e=>{const q=e.data;try{
  if(q.kind==='globe'){postMessage({tok:q.tok,key:q.key,res:L.scoreGlobe(A,{ecl:q.ecl})});return}
  if(q.kind==='day'){const d=L.flatDay(A,q.M,q.lat,q.lon,q.t0,q.step);postMessage({tok:q.tok,key:q.key,res:d});return}
  if(q.kind==='blackFit'){postMessage({tok:q.tok,key:q.key,res:L.blackFit(A)});return}
  const M=q.M,ni={};if(M.mode==='mirror'||M.mode==='snow')for(const [k,c] of Object.entries(L.CITIES))ni[k]=L.nightReturned(A,M,Date.UTC(2025,11,21,-c.tz),30000).mean;
  postMessage({tok:q.tok,key:q.key,res:L.scoreFlat(A,M,{nightInd:ni,ecl:q.ecl})})}
  catch(err){postMessage({tok:q.tok,key:q.key,error:String(err&&err.stack||err)})}};
