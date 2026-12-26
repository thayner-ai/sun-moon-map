// Same-origin relay for live aircraft (ADS-B / MLAT), used by the app's ✈ Live aircraft layer.
// Primary: airplanes.live REST API (https://airplanes.live/api-guide): /v2/point/{lat}/{lon}/{radius nm, max 250}, /v2/hex/{hex[,hex…]};
//   1 request per second, no SLA, non-commercial use.
// Fallback: adsb.fi open data (https://github.com/adsbfi/opendata): /api/v3/lat/{lat}/lon/{lon}/dist/{dist nm, max 250} (v2 lat/lon is
//   deprecated), /api/v2/hex/{hex}; 1 request per second, personal non-commercial use only, cite adsb.fi with a link to its home page.
// Both return ADS-B Exchange v2-style JSON (aircraft array "ac"; "aircraft" also accepted), fields per adsbexchange.com/?p=1897:
//   hex, flight (callsign, padded to 8 chars), r (registration), t (ICAO type), lat, lon, alt_baro (feet, or the string "ground"),
//   gs (knots), track (true track over ground, degrees), seen_pos (seconds before "now" the position was updated),
//   lastPosition {lat, lon, seen_pos} when lat/lon are older than 60 s.
// Area lookups are rounded to 0.5° (and the radius to whole nm) so nearby users share one cached response; Vercel's edge keeps it 10 s.
// Query: ?lat=&lon=&dist= (nm, 1–250) or ?hex=a9ae8b[,…]. Returns {source, now (ms), ac:[{hex,flight,r,t,lat,lon,alt_baro,gs,track,seen_pos}]}.
const PRIMARY = {
  name: 'airplanes.live',
  point: (la, lo, d) => `https://api.airplanes.live/v2/point/${la}/${lo}/${d}`,
  hex: h => `https://api.airplanes.live/v2/hex/${h.join(',')}`,
};
const FALLBACK = {
  name: 'adsb.fi',
  point: (la, lo, d) => `https://opendata.adsb.fi/api/v3/lat/${la}/lon/${lo}/dist/${d}`,
  hex: h => `https://opendata.adsb.fi/api/v2/hex/${h.join(',')}`,
};
const TIMEOUT_MS = 4000; // two tries (primary + fallback) stay under 10 s
const MAX_AC = 1500;
// Only serve the app itself: browsers mark same-site requests with Sec-Fetch-Site; fall back to a Referer host check (as api/tle.js).
const ALLOWED_HOSTS = ['sun-moon-map.vercel.app'];
function allowed(req) {
  const h = req.headers || {};
  const sfs = h['sec-fetch-site'];
  if (sfs === 'same-origin') return true;
  const ref = h['referer'] || h['origin'] || '';
  try {
    const host = new URL(ref).hostname;
    return ALLOWED_HOSTS.includes(host) || (host.startsWith('sun-moon-map') && host.endsWith('.vercel.app'));
  } catch (e) { return false; }
}
const half = v => Math.round(v * 2) / 2; // 0.5° steps
const num = v => (typeof v === 'number' && isFinite(v) ? v : undefined);
function parse(q) {
  q = q || {};
  if (q.hex != null && q.hex !== '') {
    const hex = String(q.hex).toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    if (!hex.length || hex.length > 20 || !hex.every(h => /^[0-9a-f]{6}$/.test(h))) return { err: 'hex must be 1-20 six-digit hex codes' };
    return { hex: [...new Set(hex)] };
  }
  const lat = Number(q.lat), lon = Number(q.lon);
  if (q.lat == null || q.lon == null || q.lat === '' || q.lon === '' || !isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180)
    return { err: 'need lat (-90..90) and lon (-180..180), or hex' };
  let dist = q.dist == null || q.dist === '' ? 250 : Number(q.dist);
  if (!isFinite(dist)) return { err: 'dist must be a number (nm)' };
  dist = Math.round(Math.min(250, Math.max(1, dist)));
  let la = half(lat), lo = half(lon);
  if (lo >= 180) lo = -180; // keep 180°E and 180°W as one cache key
  return { lat: la, lon: lo, dist };
}
function trim(j) {
  const list = Array.isArray(j && j.ac) ? j.ac : Array.isArray(j && j.aircraft) ? j.aircraft : null;
  if (!list) return null;
  const out = [];
  for (const a of list) {
    if (!a || typeof a.hex !== 'string' || !/^~?[0-9a-f]{6}$/i.test(a.hex)) continue;
    let lat = num(a.lat), lon = num(a.lon), seen = num(a.seen_pos);
    if ((lat === undefined || lon === undefined) && a.lastPosition) { // position older than 60 s: the last valid one
      lat = num(a.lastPosition.lat); lon = num(a.lastPosition.lon); seen = num(a.lastPosition.seen_pos);
    }
    if (lat === undefined || lon === undefined) continue;
    const alt = a.alt_baro === 'ground' ? 'ground' : num(a.alt_baro);
    out.push({
      hex: a.hex.toLowerCase(), flight: typeof a.flight === 'string' ? a.flight.trim() : undefined,
      r: typeof a.r === 'string' ? a.r : undefined, t: typeof a.t === 'string' ? a.t : undefined,
      lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5, alt_baro: alt,
      gs: num(a.gs), track: num(a.track), seen_pos: seen,
    });
    if (out.length >= MAX_AC) break;
  }
  let now = num(j.now);
  if (now === undefined) now = Date.now(); else if (now < 1e11) now = Math.round(now * 1000); // seconds -> ms
  return { now, ac: out };
}
async function get(url) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'sun-moon-map personal app', Accept: 'application/json' }, signal: ac.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = trim(await r.json());
    if (!t) throw new Error('unexpected response');
    return t;
  } finally { clearTimeout(tm); }
}
async function handler(req, res) {
  if (!allowed(req)) { res.status(403).send('forbidden'); return; }
  const p = parse(req.query);
  if (p.err) { res.setHeader('Cache-Control', 'no-store'); res.status(400).json({ error: p.err }); return; }
  const errs = [];
  for (const S of [PRIMARY, FALLBACK]) {
    const url = p.hex ? S.hex(p.hex) : S.point(p.lat, p.lon, p.dist);
    try {
      const t = await get(url);
      res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=20');
      res.setHeader('Vary', 'Sec-Fetch-Site, Referer');
      res.status(200).json({ source: S.name, now: t.now, ac: t.ac });
      return;
    } catch (e) { errs.push(S.name + ': ' + (e.name === 'AbortError' ? 'timeout' : e.message)); }
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(502).json({ error: 'live aircraft data unavailable (' + errs.join('; ') + ')' });
}
module.exports = handler;
module.exports.parse = parse;
module.exports.trim = trim;
