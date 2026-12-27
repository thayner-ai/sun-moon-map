// Unit test for api/aircraft.js with a mocked fetch: primary OK, primary fail -> fallback, both fail -> 200 {error, ac:[]} cached 10 s,
// bad params / unknown keys / prototype keys / world=jets -> 400 with no upstream call, 403 (host list), Vary; world long-haul list (10,000 mocked
// aircraft, cap, compact rows), ocean-corridor windows, per-network 1.1 s spacing, per-instance MEMO + shared in-flight call (burst of 10),
// the long-haul list identical in the relay, index.html and EVIDENCE-SOURCES.md; api/tle.js host check and Vary.
// Run: node tools/aircraft/test-relay.js
const assert = require('assert');
const path = require('path');
const handler = require(path.join(__dirname, '../../api/aircraft.js'));
const SAMPLE = { ac: [
  { hex: 'a9ae8b', type: 'adsb_icao', flight: 'N72288  ', r: 'N72288', t: 'P210', alt_baro: 8500, gs: 142.3, track: 271.4, lat: 43.6, lon: -112.3, seen_pos: 0.4, seen: 0.1 },
  { hex: 'a1b2c3', flight: 'SKW3456 ', r: 'N123SY', t: 'E75L', alt_baro: 'ground', gs: 3, track: 90, lat: 43.51, lon: -112.07, seen_pos: 2 },
  { hex: 'abcdef', r: 'N1', lastPosition: { lat: 44, lon: -111, seen_pos: 75 }, alt_baro: 12000 },
  { hex: 'ffffff', flight: 'NOPOS' } ], msg: 'No error', now: 1767000000123, total: 4, ctime: 1767000000, ptime: 3 };
function mkRes() { const r = { code: 0, headers: {}, body: undefined,
  status(c) { this.code = c; return this; }, setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
  send(b) { this.body = b; return this; }, json(b) { this.body = b; return this; } }; return r; }
const req = q => ({ query: q, headers: { 'sec-fetch-site': 'same-origin' } });
let calls = [];
function mock(plan) { calls = []; fresh(); global.fetch = async (url, opt) => { calls.push(url); const f = plan(url);
  if (f === 'throw') throw new Error('ECONNRESET'); if (f === 'hang') return new Promise((_, rej) => opt.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e); }));
  return { ok: f.status === 200, status: f.status, json: async () => f.body }; }; }
const fresh = () => { handler.MEMO.clear(); handler.FLIGHT.clear(); };
(async () => {
  let n = 0;
  handler.SPACING.ms = 0; // spacing is tested on its own below
  // 1. primary OK, rounding to 0.5°, dist clamp, trimming
  mock(() => ({ status: 200, body: SAMPLE }));
  let res = mkRes(); await handler(req({ lat: '43.62', lon: '-112.24', dist: '999' }), res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.source, 'airplanes.live');
  assert.strictEqual(calls[0], 'https://api.airplanes.live/v2/point/43.5/-112/250');
  assert.strictEqual(res.headers['cache-control'], 's-maxage=10, stale-while-revalidate=20');
  assert.strictEqual(res.body.ac.length, 3); assert.strictEqual(res.body.ac[0].flight, 'N72288'); assert.strictEqual(res.body.ac[1].alt_baro, 'ground');
  assert.deepStrictEqual(Object.keys(res.body.ac[0]).sort(), ['alt_baro','flight','gs','hex','lat','lon','r','seen_pos','t','track'].sort());
  assert.strictEqual(res.body.ac[2].seen_pos, 75); assert.strictEqual(res.body.now, 1767000000123); n++;
  // seconds-valued now -> ms
  mock(() => ({ status: 200, body: { ...SAMPLE, now: 1767000000.5 } })); res = mkRes(); await handler(req({ lat: 0, lon: 0, dist: 0 }), res);
  assert.strictEqual(res.body.now, 1767000000500); assert.ok(calls[0].endsWith('/0/0/1')); n++;
  // 2. primary fails (429) -> fallback adsb.fi v3, "aircraft" key accepted
  mock(u => u.includes('airplanes.live') ? { status: 429, body: {} } : { status: 200, body: { aircraft: SAMPLE.ac, now: SAMPLE.now } });
  res = mkRes(); await handler(req({ lat: '-33.94', lon: '151.18', dist: '100' }), res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.source, 'adsb.fi');
  assert.deepStrictEqual(calls, ['https://api.airplanes.live/v2/point/-34/151/100', 'https://opendata.adsb.fi/api/v3/lat/-34/lon/151/dist/100']); n++;
  // primary returns junk JSON -> fallback; hex query
  mock(u => u.includes('airplanes.live') ? { status: 200, body: { msg: 'oops' } } : { status: 200, body: SAMPLE });
  res = mkRes(); await handler(req({ hex: 'A9AE8B' }), res);
  assert.strictEqual(res.body.source, 'adsb.fi'); assert.deepStrictEqual(calls, ['https://api.airplanes.live/v2/hex/a9ae8b', 'https://opendata.adsb.fi/api/v2/hex/a9ae8b']); n++;
  // primary network error -> fallback
  mock(u => u.includes('airplanes.live') ? 'throw' : { status: 200, body: SAMPLE }); res = mkRes(); await handler(req({ hex: 'a9ae8b,a1b2c3' }), res);
  assert.strictEqual(res.body.source, 'adsb.fi'); assert.strictEqual(calls[0], 'https://api.airplanes.live/v2/hex/a9ae8b,a1b2c3'); n++;
  // 3. both fail -> 200 {error, ac:[]} cached 10 s at the edge (one by timeout: 4 s), and remembered 10 s here: no retry upstream
  mock(u => u.includes('airplanes.live') ? 'hang' : { status: 503, body: {} });
  const t0 = Date.now(); res = mkRes(); await handler(req({ lat: 10, lon: 10 }), res); const dt = Date.now() - t0;
  assert.strictEqual(res.code, 200); assert.ok(/timeout/.test(res.body.error) && /HTTP 503/.test(res.body.error), res.body.error); assert.deepStrictEqual(res.body.ac, []);
  assert.ok(dt >= 3900 && dt < 5500, 'timeout ' + dt); assert.strictEqual(res.headers['cache-control'], 's-maxage=10'); n++;
  calls = []; res = mkRes(); await handler(req({ lat: 10, lon: 10 }), res); assert.ok(res.body.error); assert.strictEqual(calls.length, 0, 'failure remembered'); n++;
  // 4. bad params -> 400, no upstream call
  for (const q of [{}, { lat: 'x', lon: 1 }, { lat: 91, lon: 0 }, { lat: 0, lon: 181 }, { lat: 0, lon: 0, dist: 'abc' }, { hex: 'zzzzzz' }, { hex: 'a9ae8' }, { hex: 'a9ae8b;rm' }, { hex: Array(21).fill('a9ae8b').join(',') },
    // unknown keys and keys of two modes at once
    { lat: 0, lon: 0, cb: '1' }, { world: 'long', x: '1' }, { hex: 'a9ae8b', lat: '0', lon: '0' }, { world: 'long', ocean: '1' }, { foo: 'bar' }, { _: '123' },
    // prototype keys as the world name (crashed the function with a 500 before)
    { world: 'toString' }, { world: '__proto__' }, { world: 'constructor' }, { world: 'hasOwnProperty' }, { world: 'valueOf' },
    // the removed narrow-body list
    { world: 'jets' }]) {
    mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req(q), res);
    assert.strictEqual(res.code, 400, JSON.stringify(q)); assert.strictEqual(calls.length, 0); assert.strictEqual(res.headers['cache-control'], 'no-store'); n++; }
  { const r = handler.parse({ world: 'jets' }); assert.ok(/removed/.test(r.err), r.err); n++; }
  // 5. cross-site request -> 403; Referer fallback (no Sec-Fetch-Site) only for production, localhost and this team's preview URLs
  mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler({ query: { lat: 0, lon: 0 }, headers: { 'sec-fetch-site': 'cross-site', referer: 'https://evil.example/' } }, res);
  assert.strictEqual(res.code, 403); assert.strictEqual(calls.length, 0); n++;
  for (const [host, ok] of [['sun-moon-map.vercel.app', true], ['localhost', true], ['127.0.0.1', true], ['sun-moon-map-git-intl-flights-thayner-ai.vercel.app', true],
    ['sun-moon-map-git-aviation-maps-thayner-ai.vercel.app', true], ['sun-moon-map-3dm6ufxta-thayner-ai.vercel.app', true],
    ['sun-moon-map-evil.vercel.app', false], ['sun-moon-map-git-x-thayner-ai.vercel.app.evil.example', false], ['sun-moon-map-git-x-other-team.vercel.app', false],
    ['evil-sun-moon-map.vercel.app', false], ['sun-moon-mapx.vercel.app', false], ['sun-moon-map.vercel.app.evil.example', false]]) {
    assert.strictEqual(handler.allowedHost(host), ok, host);
    mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler({ query: { hex: 'a9ae8b' }, headers: { referer: `https://${host}/index.html` } }, res);
    assert.strictEqual(res.code, ok ? 200 : 403, host); n++; }
  // Vary: Sec-Fetch-Site only (Referer would fragment the edge cache)
  mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req({ hex: 'a9ae8b' }), res); assert.strictEqual(res.headers['vary'], 'Sec-Fetch-Site'); n++;
  // 6. world=long: one airplanes.live /v2/type call with every wide-body type, compact rows, 60 s edge cache, no fallback
  const W10K = { ac: [], now: 1767000000123, msg: 'No error' };
  for (let i = 0; i < 10000; i++) W10K.ac.push({ hex: (0xa00000 + i).toString(16), flight: 'TST' + i + '   ', r: 'N' + i, t: i % 3 ? 'B738' : 'B77W',
    lat: -80 + (i * 0.016) % 160, lon: -180 + (i * 0.0359) % 360, alt_baro: i % 50 ? 35000 + (i % 7) * 13 : 'ground', gs: 480.4, track: (i * 7.3) % 360, seen_pos: 1.6 });
  mock(() => ({ status: 200, body: W10K })); res = mkRes(); await handler(req({ world: 'long' }), res);
  assert.strictEqual(res.code, 200); assert.strictEqual(calls.length, 1); assert.ok(calls[0].startsWith('https://api.airplanes.live/v2/type/'), calls[0]);
  for (const t of ['B77W','B772','B77L','B788','B789','B78X','A359','A35K','A388','B744','B748','A332','A333','A339','A346','A30B','B741','B743','B74R','IL86','L101']) assert.ok(calls[0].split('/').pop().split(',').includes(t), t);
  assert.ok(!/B738|A320/.test(calls[0]), 'no narrow-body types');
  assert.strictEqual(res.headers['cache-control'], 's-maxage=60, stale-while-revalidate=30');
  assert.strictEqual(res.body.fmt, 'row'); assert.deepStrictEqual(res.body.f, ['hex','lat','lon','track','alt','gs','t','r','flight','seen']);
  assert.strictEqual(res.body.ac.length, 6000); assert.strictEqual(res.body.cap, 6000); assert.strictEqual(res.body.n, 10000); assert.strictEqual(res.body.world, 'long');
  assert.deepStrictEqual(res.body.ac[0], ['a00000', -80, -180, 0, 'g', 480, 'B77W', 'N0', 'TST0', 2]);
  assert.strictEqual(res.body.ac[1][4], 35025); n++; // 35,013 ft to the nearest 25
  const bytes = JSON.stringify(res.body).length; assert.ok(bytes / 6000 < 75, 'row bytes ' + bytes / 6000); n++;
  // world fails -> 200 {error, ac:[]} cached 10 s (only one network has a type endpoint)
  mock(() => ({ status: 429, body: {} })); res = mkRes(); await handler(req({ world: 'long' }), res);
  assert.strictEqual(res.code, 200); assert.ok(/HTTP 429/.test(res.body.error)); assert.deepStrictEqual(res.body.ac, []); assert.strictEqual(calls.length, 1); assert.strictEqual(res.headers['cache-control'], 's-maxage=10'); n++;
  for (const q of [{ world: 'all' }, { world: 'long,jets' }, { world: ['long', 'long'] }]) { mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req(q), res);
    assert.strictEqual(res.code, 400); assert.strictEqual(calls.length, 0); n++; }
  // 7. ocean=K: the server's 20 s window (±2), point OCEAN[K mod n], adsb.fi first, airplanes.live fallback
  const K = Math.floor(Date.now() / handler.SLOT_MS), N = handler.OCEAN.length;
  mock(() => ({ status: 200, body: { aircraft: SAMPLE.ac, now: SAMPLE.now } })); res = mkRes(); await handler(req({ ocean: String(K) }), res);
  const [la, lo] = handler.OCEAN[K % N];
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.source, 'adsb.fi'); assert.strictEqual(calls[0], `https://opendata.adsb.fi/api/v3/lat/${la}/lon/${lo}/dist/250`);
  assert.strictEqual(res.body.pt.i, K % N); assert.strictEqual(res.body.pt.of, N); assert.ok(res.body.pt.name.length > 5); assert.strictEqual(res.body.ac.length, 3);
  assert.strictEqual(res.headers['cache-control'], 's-maxage=60, stale-while-revalidate=30'); n++;
  mock(u => u.includes('adsb.fi') ? { status: 503, body: {} } : { status: 200, body: SAMPLE }); res = mkRes(); await handler(req({ ocean: String(K - 1) }), res);
  assert.strictEqual(res.body.source, 'airplanes.live'); assert.strictEqual(calls.length, 2); assert.ok(calls[1].includes('/v2/point/')); n++;
  for (const q of [{ ocean: String(K + 3) }, { ocean: String(K - 3) }, { ocean: '1' }, { ocean: '-5' }, { ocean: 'abc' }, { ocean: '1e9' }, { ocean: '0' + K }, { ocean: '00' + K }, { ocean: '+' + K }]) {
    mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req(q), res);
    const sk = /^[1-9]\d*$/.test(q.ocean); // well-formed but outside the window: 200 + skew (no browser console error), malformed or leading zeros: 400
    assert.strictEqual(res.code, sk ? 200 : 400, JSON.stringify(q)); assert.strictEqual(!!res.body.skew, sk); assert.strictEqual(res.headers['cache-control'], 'no-store');
    assert.strictEqual(calls.length, 0); assert.ok(Math.abs(res.body.k - K) <= 1); n++; }
  // every ocean point is a valid ≤250 nm query and named for its ocean
  for (const [a, b, nm] of handler.OCEAN) { assert.ok(Math.abs(a) <= 90 && Math.abs(b) <= 180 && /^(North Atlantic|South Atlantic|North Pacific|South Pacific|Tasman Sea|Indian Ocean)/.test(nm), nm); } n++;
  // 8. spacing: two calls to the same network from one instance are at least 1.1 s apart; another network is not held up
  handler.SPACING.ms = 1100; await new Promise(r => setTimeout(r, 1200));
  const stamps = []; global.fetch = async u => { stamps.push([u.includes('adsb.fi') ? 'fi' : 'apl', Date.now()]); return { ok: true, status: 200, json: async () => SAMPLE }; };
  fresh(); await Promise.all([handler(req({ world: 'long' }), mkRes()), handler(req({ hex: 'a1b2c3' }), mkRes()), handler(req({ ocean: String(K) }), mkRes())]);
  const apl = stamps.filter(s => s[0] === 'apl').map(s => s[1]), fi = stamps.filter(s => s[0] === 'fi').map(s => s[1]);
  assert.strictEqual(apl.length, 2); assert.ok(apl[1] - apl[0] >= 1090, 'apl spacing ' + (apl[1] - apl[0])); assert.ok(fi[0] - stamps[0][1] < 200); n++;
  // a backlog over 3 s is refused rather than queued (ten different aircraft, so the memo can't share them: 3 slots a network fit in 3 s)
  fresh(); await new Promise(r => setTimeout(r, 1200)); const many = []; for (let i = 0; i < 10; i++) { const r = mkRes(); many.push(handler(req({ hex: (0xb00000 + i).toString(16) }), r).then(() => r)); }
  const rs = await Promise.all(many); assert.ok(rs.some(r => r.code === 200 && /busy/.test(r.body.error || '')), 'busy refusal'); n++;
  // 9. burst: 10 simultaneous identical requests share one upstream call and all get the aircraft; then the memo answers for 55 s (world) / 18 s (ocean)
  for (const [q, ttl] of [[{ world: 'long' }, 55000], [{ ocean: String(K) }, 18000], [{ hex: 'a9ae8b' }, 9000]]) {
    fresh(); await new Promise(r => setTimeout(r, 1200)); let up = 0;
    global.fetch = async () => { up++; await new Promise(r => setTimeout(r, 300)); return { ok: true, status: 200, json: async () => SAMPLE }; };
    const B = []; for (let i = 0; i < 10; i++) { const r = mkRes(); B.push(handler(req(q), r).then(() => r)); }
    const out = await Promise.all(B), ok200 = out.filter(r => r.code === 200 && !r.body.error && r.body.ac.length === 3).length;
    console.log(`burst ${JSON.stringify(q)}: 10 simultaneous -> ${ok200} with aircraft, ${10 - ok200} errors, ${up} upstream call(s)`);
    assert.strictEqual(ok200, 10); assert.strictEqual(up, 1); n++;
    const r2 = mkRes(); await handler(req(q), r2); assert.strictEqual(up, 1, 'memo reused'); assert.strictEqual(handler.MEMO.values().next().value.ttl, ttl); n++; }
  // memo expiry: an old entry is asked again
  { fresh(); let up = 0; global.fetch = async () => { up++; return { ok: true, status: 200, json: async () => SAMPLE }; };
    await handler(req({ world: 'long' }), mkRes()); for (const v of handler.MEMO.values()) v.at -= 56000; await new Promise(r => setTimeout(r, 1200));
    await handler(req({ world: 'long' }), mkRes()); assert.strictEqual(up, 2); n++; }
  // the long-haul list is identical in the relay, the app (index.html) and EVIDENCE-SOURCES.md
  { const fs = require('fs'), html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8'), m = html.match(/const LONG=new Set\((\[[^\]]*\])\)/);
    assert.ok(m, 'LONG in index.html'); assert.deepStrictEqual(JSON.parse(m[1].replace(/'/g, '"')).sort(), [...handler.LONG].sort()); n++;
    const ev = fs.readFileSync(path.join(__dirname, '../../EVIDENCE-SOURCES.md'), 'utf8').match(/Long-haul \(wide-body\) ICAO types: ([A-Z0-9 ]+) —/);
    assert.ok(ev, 'LONG in EVIDENCE-SOURCES.md'); assert.deepStrictEqual(ev[1].trim().split(/\s+/).sort(), [...handler.LONG].sort()); n++;
    assert.ok(handler.LONG.every(t => /^[A-Z0-9]{4}$/.test(t)) && new Set(handler.LONG).size === handler.LONG.length); n++;
    assert.ok(!/world=jets|JETS\b/.test(html.replace(/world=jets was removed/g, '')), 'no world=jets left in the app'); n++; }
  // 10. api/tle.js: same host check, Vary Sec-Fetch-Site only
  { const tle = require(path.join(__dirname, '../../api/tle.js')); const TLE = 'ISS (ZARYA)\n1 25544U 98067A   26360.5 .0001 00000-0 10000-3 0  9990\n2 25544  51.6 100.0 0005 100.0 200.0 15.5 10000\n';
    global.fetch = async () => ({ ok: true, status: 200, text: async () => TLE });
    let r = mkRes(); await tle(req({ set: 'iss' }), r); assert.strictEqual(r.code, 200); assert.strictEqual(r.headers['vary'], 'Sec-Fetch-Site'); n++;
    for (const [host, ok] of [['sun-moon-map-evil.vercel.app', false], ['sun-moon-map-git-intl-flights-thayner-ai.vercel.app', true], ['localhost', true]]) {
      r = mkRes(); await tle({ query: { set: 'iss' }, headers: { referer: `https://${host}/` } }, r); assert.strictEqual(r.code, ok ? 200 : 403, 'tle ' + host); n++; }
    r = mkRes(); await tle(req({ set: 'nope' }), r); assert.strictEqual(r.code, 400); n++; }
  console.log('relay tests passed:', n);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
