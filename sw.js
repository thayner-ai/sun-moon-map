const C='sunmoon-v56';const F=['./','index.html','evidence.html','corrected-map.html','fit-3d.html','data/fit3d.json','shapes.html','data/shapes.json','data/magnetic-observatories.json','data/sun-angles-tierA.json','data/sunfit.json','lib/three.module.min.js','manifest.webmanifest','icon-192.png','icon-512.png','data/stars.json','data/constellations.json','data/zodiac.json','data/eclipse-2027-08-02.json','data/moon-lroc-1024.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='sunmoon-tiles-etopo5-v1').map(x=>caches.delete(x)))));self.clients.claim()});
// ocean detail tiles never change: cache first, in their own unversioned cache that survives app cache bumps (a new tile build needs a new folder or cache name);
// everything else: network first so updates arrive, cache fallback for offline
self.addEventListener('fetch',e=>{if(e.request.url.includes('/tiles/etopo5/')){e.respondWith(caches.open('sunmoon-tiles-etopo5-v1').then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));return}
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
