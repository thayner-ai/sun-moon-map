// Local test server: serves the app from the repo root and runs the real api/aircraft.js with fetch mocked by an
// ADS-B Exchange v2-style generator (fields per adsbexchange.com/?p=1897). Not deployed (Vercel serves only api/ as functions).
// Run: node tools/aircraft/mock-server.js [port]   env MOCK=fail (both networks down) | primaryfail | nofollow | dense
const http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const ROOT = path.join(__dirname, '../..'), PORT = +process.argv[2] || 13594;
const handler = require(path.join(ROOT, 'api/aircraft.js'));
const log = [];
const TYPES = [['B738', 'SWA', 36000, 450], ['A320', 'UAL', 34000, 440], ['E75L', 'SKW', 28000, 400], ['C172', null, 6500, 110], ['PC12', null, 24000, 270], ['B77W', 'DAL', 38000, 490], ['CRJ9', 'ASH', 31000, 420], ['BE20', null, 18000, 260]];
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function gen(lat0, lon0, dist, n) {
  const r = rnd(Math.round(lat0 * 7 + lon0 * 13) + 99), t = Date.now() / 1000, ac = [];
  for (let i = 0; i < n; i++) {
    const [tp, al, alt, gs] = TYPES[Math.floor(r() * TYPES.length)], ground = r() < 0.06, trk = r() * 360;
    const d = Math.sqrt(r()) * dist / 60, b = r() * 2 * Math.PI, la = lat0 + d * Math.cos(b), lo = lon0 + d * Math.sin(b) / Math.cos(lat0 * Math.PI / 180);
    const mv = (ground ? 0 : gs) * (t % 120) / 3600 / 60; // degrees moved in the last 0-2 min (stays inside the asked radius)
    const hex = (0xa00000 + Math.floor(r() * 0x0fffff)).toString(16);
    ac.push({ hex, type: 'adsb_icao', flight: al ? (al + String(100 + i).padEnd(5)) : ('N' + (1000 + i) + '  '), r: 'N' + (1000 + i) + (al ? 'X' : ''), t: tp,
      alt_baro: ground ? 'ground' : Math.round(alt * (0.25 + 0.75 * r()) / 25) * 25, alt_geom: 0, gs: ground ? 4 : Math.round(gs * (0.7 + 0.3 * r()) * 10) / 10,
      track: Math.round(trk * 10) / 10, lat: la + mv * Math.cos(trk * Math.PI / 180), lon: lo + mv * Math.sin(trk * Math.PI / 180) / Math.cos(la * Math.PI / 180),
      seen_pos: Math.round(r() * 30) / 10, seen: 0.1, rssi: -20, messages: 1000 });
  }
  return ac;
}
function follow() { // N72288 flying a 40 nm circle around Idaho Falls, one lap per 20 min
  const t = Date.now() / 1000, a = (t % 1200) / 1200 * 2 * Math.PI, R = 40 / 60;
  return { hex: 'a9ae8b', type: 'adsb_icao', flight: 'N72288  ', r: 'N72288', t: 'P206', alt_baro: 9500, gs: 145.0, track: ((a * 180 / Math.PI) + 90) % 360,
    lat: 43.5146 + R * Math.cos(a) * -1, lon: -112.0708 + R * Math.sin(a) / Math.cos(43.5 * Math.PI / 180), seen_pos: 0.8, seen: 0.2 };
}
global.fetch = async (u) => {
  log.push(u); const M = process.env.MOCK || '';
  if (M === 'fail' || (M === 'primaryfail' && u.includes('airplanes.live'))) return { ok: false, status: 503, json: async () => ({}) };
  let m, ac = [];
  if ((m = u.match(/point\/(-?[\d.]+)\/(-?[\d.]+)\/(\d+)/)) || (m = u.match(/lat\/(-?[\d.]+)\/lon\/(-?[\d.]+)\/dist\/(\d+)/))) {
    ac = gen(+m[1], +m[2], +m[3], M === 'dense' ? 1100 : Math.round(40 + (+m[3]) * 0.9));
    const f = follow(); if (M !== 'nofollow' && Math.hypot(f.lat - m[1], (f.lon - m[2]) * Math.cos(m[1] * Math.PI / 180)) * 60 < +m[3]) ac.push(f);
  } else if (u.includes('/hex/')) { if (M !== 'nofollow' && u.includes('a9ae8b')) ac.push(follow()); }
  const body = u.includes('adsb.fi') ? { aircraft: ac, now: Date.now(), total: ac.length } : { ac, msg: 'No error', now: Date.now(), total: ac.length, ctime: Date.now(), ptime: 2 };
  return { ok: true, status: 200, json: async () => body };
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
http.createServer(async (req, res) => {
  const u = url.parse(req.url, true);
  if (u.pathname === '/__log') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(log)); return; }
  if (u.pathname === '/__mode') { process.env.MOCK = u.query.m || ''; res.end('ok'); return; }
  if (u.pathname === '/api/aircraft') {
    const r = { status(c) { res.statusCode = c; return r; }, setHeader: (k, v) => res.setHeader(k, v), send: b => res.end(String(b)), json: b => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(b)); } };
    await handler({ query: u.query, headers: req.headers }, r); return;
  }
  let p = path.join(ROOT, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) p = path.join(p, 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; res.end('nf'); return; }
  res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
}).listen(PORT, () => console.log('mock server on', PORT));
