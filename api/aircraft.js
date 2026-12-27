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
// Any other query key, or keys of two modes at once, is a 400 with no upstream call (so odd URLs can't make new cache entries upstream).
// Upstream failure: 200 {error, ac:[]} cached 10 s (s-maxage), so a failing network isn't retried by every user (adsb.fi counts 429s
// toward its limit); the app treats a body with "error" as unavailable.
//
// World view (the panel's 🌍 World mode). No free network offers a keyless worldwide snapshot that may be relayed: adsb.fi's /api/v2/snapshot is
// for feeders only ("Your feeder IP address is automatically given access", 1 request every 30 s), OpenSky's REST API is "for non-profit research
// and educational use only" and may not be redistributed, and adsb.lol allows 500 requests a day per IP without a key. So the world view is built
// from public endpoints, each asked at most once a minute per Vercel cache region, whatever the number of users:
//   ?world=long  airplanes.live /v2/type/{wide-body ICAO types}: the long-haul (wide-body) jets the network sees, worldwide (one request).
//                Long-haul only, by the owner's decision (2026-12-27): the worldwide narrow-body/regional list (?world=jets) was removed and is a 400.
//   ?ocean=K     one ≤250 nm circle of a fixed list of ocean-corridor points (OCEAN below), K = the 20-second window number
//                floor(time/20 s); the point is OCEAN[K mod n]. adsb.fi first (keeps load off airplanes.live), airplanes.live as the fallback.
//                K must be within 2 of the server's window, so the URL changes every 20 s and a client can't sweep the list faster.
// World answers are compact rows: {source, now, fmt:'row', f:[field names], ac:[[hex,lat,lon,track,alt,gs,t,r,flight,seen]], n, cap}
// (alt in feet or 'g' for on the ground; lat/lon to 0.001°), capped, cached at the edge for 60 s (s-maxage) so all users share one upstream call.
// Every upstream call from one warm function instance is spaced at least 1.1 s apart per network (airplanes.live and adsb.fi both allow 1/s),
// and each instance keeps its last answer per normalized request (MEMO: world 55 s, ocean 18 s, area/hex 9 s, failures 10 s) and shares one
// in-flight upstream call among simultaneous requests for the same thing, so a burst of users costs one upstream call, not one each.
const PRIMARY = {
  name: 'airplanes.live',
  point: (la, lo, d) => `https://api.airplanes.live/v2/point/${la}/${lo}/${d}`,
  hex: h => `https://api.airplanes.live/v2/hex/${h.join(',')}`,
};
PRIMARY.type = t => `https://api.airplanes.live/v2/type/${t.join(',')}`;
const FALLBACK = {
  name: 'adsb.fi',
  point: (la, lo, d) => `https://opendata.adsb.fi/api/v3/lat/${la}/lon/${lo}/dist/${d}`,
  hex: h => `https://opendata.adsb.fi/api/v2/hex/${h.join(',')}`,
};
// Worst case for one request: area/hex/ocean = two tries, each up to 3 s waiting for its network's 1.1 s slot (longer is refused) plus a
// 4 s timeout = 14 s; world = one try, 3 s + 8 s = 11 s. Usually far less: the slot wait is 0 unless this instance just called that network.
const TIMEOUT_MS = 4000;
const WORLD_TIMEOUT_MS = 8000; // one try: a worldwide type list is a large answer
const MAX_AC = 1500;
// Long-haul (wide-body) ICAO type designators (ICAO Doc 8643; each checked against Wikipedia's list of aircraft type designators, 2026-12-26/27;
// freighter and older wide-bodies (A30B, A306, A310, B741, B742, B743, B74R, B74S, B762, DC10, L101, IL86) included; the Beluga A3ST/A337 left out).
// Same list in index.html (const LONG) and EVIDENCE-SOURCES.md; tools/aircraft/test-relay.js checks all three match.
const LONG = ['A30B', 'A306', 'A310', 'A332', 'A333', 'A338', 'A339', 'A342', 'A343', 'A345', 'A346', 'A359', 'A35K', 'A388',
  'B741', 'B742', 'B743', 'B744', 'B748', 'B74R', 'B74S', 'B762', 'B763', 'B764', 'B772', 'B77L', 'B773', 'B77W', 'B778', 'B779', 'B788', 'B789', 'B78X',
  'DC10', 'MD11', 'L101', 'IL86', 'IL96'];
const WORLD = { long: { types: LONG, cap: 6000 } };
// Ocean corridors: ≤250 nm circles where receivers on coasts and islands see oceanic traffic (mid-ocean has no ground receivers)
const OCEAN = [
  [52.5, -14, 'North Atlantic: west of Ireland (Shannon)'], [57, -20, 'North Atlantic: Rockall'], [63, -22, 'North Atlantic: Iceland'],
  [65, -36, 'North Atlantic: Denmark Strait'], [59, -42, 'North Atlantic: Cape Farewell'], [53, -50, 'North Atlantic: Labrador Sea'],
  [47.5, -48, 'North Atlantic: east of Newfoundland (Gander)'], [38.7, -27.5, 'North Atlantic: Azores'], [32.4, -64.7, 'North Atlantic: Bermuda'],
  [43, -60, 'North Atlantic: off Nova Scotia'], [28, -16, 'North Atlantic: Canary Islands'],
  [52.5, 175, 'North Pacific: western Aleutians'], [55, -162, 'North Pacific: Cold Bay'], [57, -145, 'North Pacific: Gulf of Alaska'],
  [38, -127, 'North Pacific: off California'], [40, 148, 'North Pacific: east of Japan'], [21.3, -157.9, 'North Pacific: Hawaii'],
  [13.5, 144.8, 'North Pacific: Guam'], [9, 168, 'North Pacific: Marshall Islands'],
  [-17.5, -149.6, 'South Pacific: Tahiti'], [-14, -171.5, 'South Pacific: Samoa'], [-18, 178, 'South Pacific: Fiji'], [-22, 166, 'South Pacific: New Caledonia'],
  [-37, 162, 'Tasman Sea: west'], [-40, 170, 'Tasman Sea: east'],
  [-4.6, 55.5, 'Indian Ocean: Seychelles'], [-20.2, 57.5, 'Indian Ocean: Mauritius'], [4.2, 73.5, 'Indian Ocean: Maldives'],
  [-12.2, 96.8, 'Indian Ocean: Cocos Islands'], [15, 64, 'Indian Ocean: Arabian Sea'], [-32, 112, 'Indian Ocean: off Perth'],
  [-7.9, -14.4, 'South Atlantic: Ascension'], [-15.9, -5.7, 'South Atlantic: St Helena'], [-3.9, -32.4, 'South Atlantic: Fernando de Noronha'],
  [-35, -52, 'South Atlantic: off Uruguay'], [-34, 17, 'South Atlantic: off Cape Town'],
];
const SLOT_MS = 20000;
const ROW_F = ['hex', 'lat', 'lon', 'track', 'alt', 'gs', 't', 'r', 'flight', 'seen'];
// at most one call per network per SPACING ms from this instance; a reservation more than 3 s out is refused (counts as that network failing)
const SPACING = { ms: 1100 };
const nextFree = {};
async function slot(name) {
  const now = Date.now(), t = Math.max(now, nextFree[name] || 0);
  if (t - now > 3000) throw new Error('busy (1 request per second)');
  nextFree[name] = t + SPACING.ms;
  if (t > now) await new Promise(r => setTimeout(r, t - now));
}
// Only serve the app itself: browsers mark same-site requests with Sec-Fetch-Site; fall back to a Referer host check (as api/tle.js).
// Hosts: production, local testing, and this Vercel team's preview URLs (branch alias sun-moon-map-git-<branch>-thayner-ai.vercel.app, as in the
// Vercel bot's PR comments, and per-deployment sun-moon-map-<id>-thayner-ai.vercel.app). A guard against other sites' pages, not authentication.
const ALLOWED_HOSTS = ['sun-moon-map.vercel.app', 'localhost', '127.0.0.1'];
const PREVIEW = /^sun-moon-map-(?:git-[a-z0-9-]+|[a-z0-9]+)-thayner-ai\.vercel\.app$/;
function allowedHost(host) { return ALLOWED_HOSTS.includes(host) || PREVIEW.test(host); }
function allowed(req) {
  const h = req.headers || {};
  const sfs = h['sec-fetch-site'];
  if (sfs === 'same-origin') return true;
  const ref = h['referer'] || h['origin'] || '';
  try { return allowedHost(new URL(ref).hostname); } catch (e) { return false; }
}
const half = v => Math.round(v * 2) / 2; // 0.5° steps
const num = v => (typeof v === 'number' && isFinite(v) ? v : undefined);
const MODES = [['world'], ['ocean'], ['hex'], ['lat', 'lon', 'dist']];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function parse(q, now) {
  q = q || {};
  const keys = Object.keys(q), mode = MODES.find(m => keys.length && keys.every(k => m.includes(k)));
  if (keys.length && !mode) return { err: 'unknown or mixed query keys (use world, ocean, hex, or lat+lon+dist)' };
  if (q.world != null && q.world !== '') {
    const w = String(q.world);
    if (!has(WORLD, w)) return { err: w === 'jets' ? 'world=jets was removed: World mode is long-haul only (world=long)' : 'world must be long' };
    return { world: w };
  }
  if (q.ocean != null && q.ocean !== '') {
    const k = Number(q.ocean), K = Math.floor((now || Date.now()) / SLOT_MS);
    // the canonical number only (no leading zeros, signs or exponents), so each window is one cache key
    if (!/^\d{1,12}$/.test(String(q.ocean)) || String(k) !== q.ocean) return { err: 'ocean must be the current 20-second window number', k: K };
    // a device clock more than 40 s off: answered 200 (not 400, so the browser logs no error) with the server's window and no aircraft
    if (Math.abs(k - K) > 2) return { skew: true, k: K };
    const i = k % OCEAN.length, [lat, lon, name] = OCEAN[i];
    return { ocean: k, i, lat, lon, dist: 250, name };
  }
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
function trim(j, cap) {
  cap = cap || MAX_AC;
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
    if (out.length >= cap) break;
  }
  let now = num(j.now);
  if (now === undefined) now = Date.now(); else if (now < 1e11) now = Math.round(now * 1000); // seconds -> ms
  return { now, ac: out, n: list.length };
}
// compact rows for the world view (about 60 bytes an aircraft)
const r3 = v => (v === undefined ? null : Math.round(v * 1000) / 1000);
function rows(ac) {
  return ac.map(a => [a.hex, r3(a.lat), r3(a.lon), a.track === undefined ? null : Math.round(a.track), a.alt_baro === 'ground' ? 'g' : a.alt_baro === undefined ? null : Math.round(a.alt_baro / 25) * 25,
    a.gs === undefined ? null : Math.round(a.gs), a.t || null, a.r || null, a.flight || null, a.seen_pos === undefined ? null : Math.round(a.seen_pos)]);
}
async function get(url, name, timeout, cap) {
  await slot(name);
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), timeout || TIMEOUT_MS);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'sun-moon-map personal app', Accept: 'application/json' }, signal: ac.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = trim(await r.json(), cap);
    if (!t) throw new Error('unexpected response');
    return t;
  } finally { clearTimeout(tm); }
}
// per-instance memo of answers by normalized request, and the upstream call in flight for each
const MEMO = new Map(), FLIGHT = new Map();
const TTL = { world: 55000, ocean: 18000, area: 9000, fail: 10000 };
const memoKey = p => p.world ? 'w:' + p.world : p.ocean != null ? 'o:' + p.ocean : p.hex ? 'h:' + p.hex.slice().sort().join(',') : `a:${p.lat},${p.lon},${p.dist}`;
function prune(now) { if (MEMO.size < 200) return; for (const [k, v] of MEMO) if (now - v.at > v.ttl) MEMO.delete(k); while (MEMO.size >= 200) MEMO.delete(MEMO.keys().next().value); }
async function upstream(p) {
  const errs = [];
  let plan;
  if (p.world) { const W = WORLD[p.world]; plan = [[PRIMARY, PRIMARY.type(W.types), WORLD_TIMEOUT_MS, W.cap]]; }
  else if (p.ocean != null) plan = [FALLBACK, PRIMARY].map(S => [S, S.point(p.lat, p.lon, p.dist), TIMEOUT_MS, MAX_AC]);
  else plan = [PRIMARY, FALLBACK].map(S => [S, p.hex ? S.hex(p.hex) : S.point(p.lat, p.lon, p.dist), TIMEOUT_MS, MAX_AC]);
  for (const [S, url, tmo, cap] of plan) {
    try {
      const t = await get(url, S.name, tmo, cap);
      if (p.world || p.ocean != null) {
        const body = { source: S.name, now: t.now, fmt: 'row', f: ROW_F, ac: rows(t.ac), n: t.n, cap };
        if (p.world) body.world = p.world;
        else { body.ocean = p.ocean; body.pt = { i: p.i, of: OCEAN.length, lat: p.lat, lon: p.lon, dist: p.dist, name: p.name }; }
        return { body, cc: 's-maxage=60, stale-while-revalidate=30', ttl: p.world ? TTL.world : TTL.ocean };
      }
      return { body: { source: S.name, now: t.now, ac: t.ac }, cc: 's-maxage=10, stale-while-revalidate=20', ttl: TTL.area };
    } catch (e) { errs.push(S.name + ': ' + (e.name === 'AbortError' ? 'timeout' : e.message)); }
  }
  // 200, not 502: cached 10 s at the edge (and here), so many users don't each retry a failing network
  return { body: { error: 'live aircraft data unavailable (' + errs.join('; ') + ')', ac: [] }, cc: 's-maxage=10', ttl: TTL.fail };
}
async function answer(p) {
  const k = memoKey(p), now = Date.now(), m = MEMO.get(k);
  if (m && now - m.at < m.ttl) return m;
  let f = FLIGHT.get(k);
  if (!f) {
    f = upstream(p).then(r => { r.at = Date.now(); prune(r.at); MEMO.set(k, r); return r; }).finally(() => FLIGHT.delete(k));
    FLIGHT.set(k, f);
  }
  return f;
}
async function handler(req, res) {
  if (!allowed(req)) { res.status(403).send('forbidden'); return; }
  const p = parse(req.query);
  if (p.skew) { res.setHeader('Cache-Control', 'no-store'); res.status(200).json({ skew: true, error: 'clock skew: use window k', k: p.k, ac: [] }); return; }
  if (p.err) { res.setHeader('Cache-Control', 'no-store'); res.status(400).json(p.k != null ? { error: p.err, k: p.k } : { error: p.err }); return; }
  const r = await answer(p);
  res.setHeader('Vary', 'Sec-Fetch-Site'); // not Referer: every page URL would be its own cache entry (Vercel's CDN docs)
  res.setHeader('Cache-Control', r.cc);
  res.status(200).json(r.body);
}
module.exports = handler;
module.exports.parse = parse;
module.exports.trim = trim;
module.exports.rows = rows;
module.exports.LONG = LONG;
module.exports.MEMO = MEMO;
module.exports.FLIGHT = FLIGHT;
module.exports.TTL = TTL;
module.exports.allowedHost = allowedHost;
module.exports.OCEAN = OCEAN;
module.exports.SLOT_MS = SLOT_MS;
module.exports.SPACING = SPACING;
