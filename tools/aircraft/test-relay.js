// Unit test for api/aircraft.js with a mocked fetch: primary OK, primary fail -> fallback, both fail -> 502, bad params -> 400, 403.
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
  console.log('relay tests passed:', n);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
