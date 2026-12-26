// Unit test for api/aircraft.js with a mocked fetch: primary OK, primary fail -> fallback, both fail -> 502, bad params -> 400, 403;
// world type groups (10,000 mocked aircraft worldwide, caps, compact rows), ocean-corridor windows, per-network 1.1 s spacing.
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
function mock(plan) { calls = []; global.fetch = async (url, opt) => { calls.push(url); const f = plan(url);
  if (f === 'throw') throw new Error('ECONNRESET'); if (f === 'hang') return new Promise((_, rej) => opt.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e); }));
  return { ok: f.status === 200, status: f.status, json: async () => f.body }; }; }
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
  // 3. both fail -> 502 (one by timeout: 4 s)
  mock(u => u.includes('airplanes.live') ? 'hang' : { status: 503, body: {} });
  const t0 = Date.now(); res = mkRes(); await handler(req({ lat: 10, lon: 10 }), res); const dt = Date.now() - t0;
  assert.strictEqual(res.code, 502); assert.ok(/timeout/.test(res.body.error) && /HTTP 503/.test(res.body.error), res.body.error);
  assert.ok(dt >= 3900 && dt < 5500, 'timeout ' + dt); assert.strictEqual(res.headers['cache-control'], 'no-store'); n++;
  // 4. bad params -> 400, no upstream call
  for (const q of [{}, { lat: 'x', lon: 1 }, { lat: 91, lon: 0 }, { lat: 0, lon: 181 }, { lat: 0, lon: 0, dist: 'abc' }, { hex: 'zzzzzz' }, { hex: 'a9ae8' }, { hex: 'a9ae8b;rm' }, { hex: Array(21).fill('a9ae8b').join(',') }]) {
    mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req(q), res);
    assert.strictEqual(res.code, 400, JSON.stringify(q)); assert.strictEqual(calls.length, 0); n++; }
  // 5. cross-site request -> 403
  mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler({ query: { lat: 0, lon: 0 }, headers: { 'sec-fetch-site': 'cross-site', referer: 'https://evil.example/' } }, res);
  assert.strictEqual(res.code, 403); assert.strictEqual(calls.length, 0); n++;
  // 6. world=long: one airplanes.live /v2/type call with every wide-body type, compact rows, 60 s edge cache, no fallback
  const W10K = { ac: [], now: 1767000000123, msg: 'No error' };
  for (let i = 0; i < 10000; i++) W10K.ac.push({ hex: (0xa00000 + i).toString(16), flight: 'TST' + i + '   ', r: 'N' + i, t: i % 3 ? 'B738' : 'B77W',
    lat: -80 + (i * 0.016) % 160, lon: -180 + (i * 0.0359) % 360, alt_baro: i % 50 ? 35000 + (i % 7) * 13 : 'ground', gs: 480.4, track: (i * 7.3) % 360, seen_pos: 1.6 });
  mock(() => ({ status: 200, body: W10K })); res = mkRes(); await handler(req({ world: 'long' }), res);
  assert.strictEqual(res.code, 200); assert.strictEqual(calls.length, 1); assert.ok(calls[0].startsWith('https://api.airplanes.live/v2/type/'), calls[0]);
  for (const t of ['B77W','B772','B77L','B788','B789','B78X','A359','A35K','A388','B744','B748','A332','A333','A339','A346']) assert.ok(calls[0].split('/').pop().split(',').includes(t), t);
  assert.strictEqual(res.headers['cache-control'], 's-maxage=60, stale-while-revalidate=30');
  assert.strictEqual(res.body.fmt, 'row'); assert.deepStrictEqual(res.body.f, ['hex','lat','lon','track','alt','gs','t','r','flight','seen']);
  assert.strictEqual(res.body.ac.length, 6000); assert.strictEqual(res.body.cap, 6000); assert.strictEqual(res.body.n, 10000); assert.strictEqual(res.body.world, 'long');
  assert.deepStrictEqual(res.body.ac[0], ['a00000', -80, -180, 0, 'g', 480, 'B77W', 'N0', 'TST0', 2]);
  assert.strictEqual(res.body.ac[1][4], 35025); n++; // 35,013 ft to the nearest 25
  const bytes = JSON.stringify(res.body).length; assert.ok(bytes / 6000 < 75, 'row bytes ' + bytes / 6000); n++;
  // world=jets: 10,000 all fit (cap 10,000); narrow-body list
  mock(() => ({ status: 200, body: W10K })); res = mkRes(); await handler(req({ world: 'jets' }), res);
  assert.strictEqual(res.body.ac.length, 10000); assert.ok(/\/type\/.*A320.*B738/.test(calls[0])); assert.ok(!calls[0].includes('B77W')); n++;
  // world fails -> 502 (only one network has a type endpoint), no-store
  mock(() => ({ status: 429, body: {} })); res = mkRes(); await handler(req({ world: 'long' }), res);
  assert.strictEqual(res.code, 502); assert.strictEqual(calls.length, 1); assert.strictEqual(res.headers['cache-control'], 'no-store'); n++;
  for (const q of [{ world: 'all' }, { world: 'long,jets' }]) { mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req(q), res);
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
  for (const q of [{ ocean: String(K + 3) }, { ocean: String(K - 3) }, { ocean: '1' }, { ocean: '-5' }, { ocean: 'abc' }, { ocean: '1e9' }]) {
    mock(() => ({ status: 200, body: SAMPLE })); res = mkRes(); await handler(req(q), res);
    const sk = /^\d+$/.test(q.ocean); // well-formed but outside the window: 200 + skew (no browser console error), malformed: 400
    assert.strictEqual(res.code, sk ? 200 : 400, JSON.stringify(q)); assert.strictEqual(!!res.body.skew, sk); assert.strictEqual(res.headers['cache-control'], 'no-store');
    assert.strictEqual(calls.length, 0); assert.ok(Math.abs(res.body.k - K) <= 1); n++; }
  // every ocean point is a valid ≤250 nm query and named for its ocean
  for (const [a, b, nm] of handler.OCEAN) { assert.ok(Math.abs(a) <= 90 && Math.abs(b) <= 180 && /^(North Atlantic|South Atlantic|North Pacific|South Pacific|Tasman Sea|Indian Ocean)/.test(nm), nm); } n++;
  // 8. spacing: two calls to the same network from one instance are at least 1.1 s apart; another network is not held up
  handler.SPACING.ms = 1100; await new Promise(r => setTimeout(r, 1200));
  const stamps = []; global.fetch = async u => { stamps.push([u.includes('adsb.fi') ? 'fi' : 'apl', Date.now()]); return { ok: true, status: 200, json: async () => SAMPLE }; };
  await Promise.all([handler(req({ world: 'long' }), mkRes()), handler(req({ world: 'jets' }), mkRes()), handler(req({ ocean: String(K) }), mkRes())]);
  const apl = stamps.filter(s => s[0] === 'apl').map(s => s[1]), fi = stamps.filter(s => s[0] === 'fi').map(s => s[1]);
  assert.strictEqual(apl.length, 2); assert.ok(apl[1] - apl[0] >= 1090, 'apl spacing ' + (apl[1] - apl[0])); assert.ok(fi[0] - stamps[0][1] < 200); n++;
  // a backlog over 3 s is refused rather than queued
  const many = []; for (let i = 0; i < 6; i++) { const r = mkRes(); many.push(handler(req({ hex: 'a9ae8b' }), r).then(() => r)); }
  const rs = await Promise.all(many); assert.ok(rs.some(r => r.code === 502 && /busy/.test(r.body.error)), 'busy refusal'); n++;
  // the app's long-haul set (index.html) is the relay's list
  { const html = require('fs').readFileSync(path.join(__dirname, '../../index.html'), 'utf8'), m = html.match(/const LONG=new Set\((\[[^\]]*\])\)/);
    assert.ok(m, 'LONG in index.html'); assert.deepStrictEqual(JSON.parse(m[1].replace(/'/g, '"')).sort(), [...handler.LONG].sort()); n++;
    assert.ok(handler.LONG.every(t => /^[A-Z0-9]{2,4}$/.test(t)) && !handler.LONG.some(t => handler.JETS.includes(t))); n++; }
  console.log('relay tests passed:', n);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
