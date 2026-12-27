// Playwright check of the ✈ Live aircraft layer: area mode and N72288 follow as before, then 🌍 World mode (long-haul only) over 10,000 mocked
// airliners (tools/aircraft/mock-server.js: about 3,000 wide-bodies), ocean crossings, estimated (aged, carried-forward) planes drawn hollow and
// labeled, no world=jets request ever, every view and the 🌐 Globe, frame time, polling pauses, no errors/overflow.
// Run: node tools/aircraft/mock-server.js 14894 & node tools/aircraft/test-ui-world.js [base] [shots dir]
// Phone run: 412×915 at DPR 2.625 with touch; frame time is measured as is and again with the CPU slowed 4× (CDP, reported only:
// this box renders in software, so the slowed copy costs far more than a phone GPU would); desktop: 1400×900.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = process.argv[2] || 'http://localhost:14894/', SHOTS = process.argv[3] || require('path').join(__dirname, '../../shots');
require('fs').mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
const AC = p => p.evaluate(() => { const A = window.__aircraft.AC; return { n: A.list.length, W: A.W.size, drawn: A.drawn, cand: A.cand, fol: !!A.fol, frames: A.frames,
  ms: +(A.ms || 0).toFixed(2), msAvg: +(A.msAvg || 0).toFixed(2), msB: +(A.msB || 0).toFixed(2), msTex: +(A.msTex || 0).toFixed(2), hits: (A.hits || []).length, tex: A.texHits, mode: A.mode,
  L: A.list.filter(a => a.L).length, ocN: A.ocN, oc: A.oc, oPt: A.oPt && A.oPt.name, err: A.wErr }; });
async function fps(p, ms) { return p.evaluate(ms => new Promise(res => { const d = []; let t = performance.now(); const t1 = t + ms;
  const f = n => { d.push(n - t); t = n; if (n < t1) requestAnimationFrame(f); else { d.sort((a, b) => a - b); res({ frames: d.length, med: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1) }); } };
  requestAnimationFrame(f); }), ms); }
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const mobile of [true, false]) {
    const tag = mobile ? '412' : '1400';
    await (await fetch(BASE + '__mode?m=')).text();
    const ctx = await b.newContext(mobile ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true } : { viewport: { width: 1400, height: 900 } });
    const p = await ctx.newPage(); const errs = [], reqs = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    p.on('request', r => { if (r.url().includes('/api/aircraft')) reqs.push({ u: r.url().split('?')[1], t: Date.now() }); });
    const cdp = mobile ? await ctx.newCDPSession(p) : null;
    await p.goto(BASE, { waitUntil: 'load' }); await sleep(3000);
    const ovf = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(tag + ' layer off by default, no requests', !(await p.$eval('#acOn', e => e.checked)) && reqs.length === 0);
    const base = await fps(p, 3000);
    const gft = () => p.evaluate(() => { const f = (window.__globe.G.ft || []).slice(-40); const d = [...f].sort((a, b) => a - b); return d.length ? { med: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1) } : null; });
    await p.click('#gview button[data-g="globe"]'); await sleep(3000); const gBase = await gft(); await p.click('#gview button[data-g="globe"]'); await sleep(800);
    const reqsSince = () => p.evaluate(() => window.__aircraft.AC.modeAt).then(t => reqs.filter(q => q.t >= t));
    // --- area mode (unchanged) ---
    let t0 = Date.now(); await p.check('#acOn'); await sleep(7500);
    let r = reqs.filter(q => q.t >= t0);
    ok(tag + ' area: area request then hex request', r.some(q => q.u.startsWith('lat=')) && r.some(q => q.u === 'hex=a9ae8b') && !r.some(q => /world|ocean/.test(q.u)), r.map(q => q.u).join(' | '));
    let s = await AC(p); ok(tag + ' area: data drawn, N72288 followed', s.mode === 'area' && s.n > 0 && s.drawn > 0 && s.drawn <= 600 && s.fol, JSON.stringify({ n: s.n, d: s.drawn, fol: s.fol }));
    const shown = id => p.$eval(id, e => getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0);
    ok(tag + ' area: World controls hidden, area controls shown', !(await shown('#acWorldCtl')) && (await shown('#acAreaCtl')));
    await p.click('#acCtr'); await sleep(600);
    let zc = await p.evaluate(() => ({ z: VZ.z, sel: window.__aircraft.AC.sel && window.__aircraft.AC.sel.hex }));
    ok(tag + ' area: Center on N72288', zc.z >= 10 && zc.sel === 'a9ae8b', JSON.stringify(zc));
    await p.evaluate(() => { const x = document.querySelector('#acCard .acX'); if (x) x.click(); }); await p.click('#vzReset'); await sleep(300);
    // --- World mode ---
    await p.click('#acMWorld'); await sleep(1200);
    r = await reqsSince(); ok(tag + ' world: long-haul request at once', r.length && r[0].u === 'world=long', r.map(q => q.u).join(' | '));
    await sleep(3500); r = await reqsSince();
    ok(tag + ' world: ocean requests follow; no jets, no area requests', r.some(q => /^ocean=\d+$/.test(q.u)) && !r.some(q => /jets/.test(q.u)) && !r.some(q => q.u.startsWith('lat=')), r.map(q => q.u).join(' | '));
    await sleep(2500); s = await AC(p);
    ok(tag + ' world: long-haul list merged (~3,000 of the 10,000)', s.L > 2500 && s.L < 3500 && s.n >= s.L, JSON.stringify({ W: s.W, n: s.n, L: s.L }));
    const nonL = await p.evaluate(() => { const L = window.__aircraft.AC.list.filter(a => !a.L); return { n: L.length, notOcean: L.filter(a => a.g !== 'ocean').length }; });
    ok(tag + ' world: other types only from ocean circles', nonL.notOcean === 0 && nonL.n < 1500, JSON.stringify(nonL));
    ok(tag + ' world: no Long-haul only toggle (always long-haul)', !(await p.$('#acLongOnly')));
    ok(tag + ' world: drawn within cap, long-haul first', s.drawn > 0 && s.drawn <= (mobile ? 4000 : 8000) && s.hits >= s.drawn, JSON.stringify({ d: s.drawn, c: s.cand, h: s.hits }));
    ok(tag + ' world: ocean scan point named', !!s.oPt, s.oPt);
    await sleep(1000); s = await AC(p);
    ok(tag + ' world: ocean counts', s.ocN > 0 && Object.keys(s.oc || {}).length >= 3, JSON.stringify(s.oc));
    ok(tag + ' world: panel shows ocean counts and credit', /Over open ocean/.test(await p.$eval('#acOc', e => e.textContent)) && /airplanes\.live/.test(await p.$eval('#acStat', e => e.textContent)) && /adsb\.fi/.test(await p.$eval('#acStat', e => e.textContent)));
    ok(tag + ' world: legend shows long-haul + ocean + estimated', (await shown('#acLegW')) && (await shown('#acLegO')) && (await shown('#acLegE'))
      && /estimated \(no report for 2\+ min, carried forward along track\)/.test(await p.$eval('#acLegE', e => e.textContent)) && /ocean circles only/.test(await p.$eval('#acLegW', e => e.textContent)));
    ok(tag + ' world: note says long-haul only, credits both networks', await p.$eval('#acNote', e => /long-haul only/.test(e.textContent) && /38 listed types/.test(e.textContent) && /hollow outline/.test(e.textContent)
      && !!e.querySelector('a[href="https://airplanes.live/"]') && !!e.querySelector('a[href="https://adsb.fi/"]')));
    // estimated planes: mocked aged positions (last report 5 min / 10 min ago, over open ocean) are drawn as a hollow outline, counted and labeled
    const est = await p.evaluate(async () => { const X = window.__aircraft, A = X.AC, now = Date.now();
      const mk = (hex, lat, lon, age, t, g) => ({ hex, lat, lon, track: 90, alt_baro: 37000, gs: 480, t, r: 'T-' + hex, flight: 'EST' + hex.slice(-2), seen_pos: 0, tR: now, tP: now - age, g, src: 'adsb.fi', L: X.LONG.has(t) });
      const P = [mk('e00001', 45, -35, 300e3, 'B77W', 'ocean'), mk('e00002', 30, -150, 600e3, 'A320', 'ocean'), mk('e00003', 40, -40, 150e3, 'B789', 'long'), mk('e00004', 35, -45, 10e3, 'B77W', 'long')];
      for (const a of P) A.W.set(a.hex, a); A.ver++;
      // the list (expiry tick) and ocean flags, then a rebuild
      A.tList = 0; A.tCls = 0; A.lastUI = 0; await new Promise(r => setTimeout(r, 2600));
      const w = X.WB.main, flags = P.map(a => X.isEst(a));
      return { flags, ne: w && w.ne, ocEst: A.ocEst, ocN: A.ocN, inList: P.every(a => A.list.includes(a)), oc: P.map(a => a.oc) }; });
    ok(tag + ' world: aged planes flagged estimated (5 min, 10 min, 150 s yes; 10 s no)', JSON.stringify(est.flags) === '[true,true,true,false]', JSON.stringify(est));
    ok(tag + ' world: estimated planes go to the hollow path', est.ne >= 3, JSON.stringify(est));
    ok(tag + ' world: ocean count says how many are estimated', est.ocEst >= 2 && /of them estimated \(no report for 2\+ min\)/.test(await p.$eval('#acOc', e => e.textContent)), JSON.stringify({ ocEst: est.ocEst, oc: est.oc, t: await p.$eval('#acOc', e => e.textContent.slice(0, 120)) }));
    const cards = await p.evaluate(() => { const X = window.__aircraft, A = X.AC, out = {};
      for (const h of ['e00001', 'e00004']) { A.sel = A.W.get(h); X.card(); out[h] = document.getElementById('acCard').textContent; } A.sel = null; X.card(); return out; });
    ok(tag + ' world: estimated card says carried forward N nm from the last report', /estimated: carried forward \d+ nm from the last report/.test(cards.e00001) && /last report 5 min ago/.test(cards.e00001)
      && !/estimated/.test(cards.e00004), JSON.stringify(cards).slice(0, 400));
    // a close look at the estimate (5 min old, B77W over the North Atlantic) next to a fresh one
    await p.evaluate(() => { const X = window.__aircraft, A = X.AC, a = A.W.get('e00001'), [la, lo] = X.posNow(a), [x, y] = proj(la, lo); VZ.z = 14; VZ.x = x - W / 14 / 2; VZ.y = y - H / 14 / 2; vzClamp(); vzUI();
      const f = A.W.get('e00004'); f.lat = a.lat; f.lon = a.lon - 0.8; f.tP = Date.now(); A.ver++; cv.scrollIntoView({ block: 'start' }); });
    await sleep(2500); await p.screenshot({ path: `${SHOTS}/world-estimated-${tag}.png` });
    await p.evaluate(() => { const A = window.__aircraft.AC; for (const h of ['e00001', 'e00002', 'e00003', 'e00004']) A.W.delete(h); A.tList = 0; A.ver++; }); await p.click('#vzReset'); await sleep(500);
    ok(tag + ' world: World controls shown, area controls hidden', (await shown('#acWorldCtl')) && !(await shown('#acAreaCtl')));
    // frame time: the layer's own per-frame cost (a bitmap copy), its rebuild (paths + paint), and the page's frames with the layer on vs off
    const layer = ms => p.evaluate(ms => new Promise(res => { const A = window.__aircraft.AC, cp = [], rb = [], t0 = performance.now(); let nb = A.nB || 0, fr = A.frames;
      const f = () => { if (A.frames !== fr) { fr = A.frames; ((A.nB || 0) !== nb ? rb : cp).push(A.ms); nb = A.nB || 0; }
        if (performance.now() - t0 < ms) requestAnimationFrame(f); else { cp.sort((a, b) => a - b); rb.sort((a, b) => a - b);
          res({ copy: cp.length ? +cp[cp.length >> 1].toFixed(2) : null, rebuild: rb.length ? +rb[rb.length >> 1].toFixed(1) : null, rebuilds: rb.length, frames: cp.length + rb.length, secs: ms / 1000 }); } };
      requestAnimationFrame(f); }), ms);
    const busy0 = await p.evaluate(() => [window.__aircraft.AC.tInfo || 0, window.__aircraft.AC.tDraw || 0, performance.now()]);
    const lay = await layer(6000), fr = await fps(p, 3000);
    const busy1 = await p.evaluate(() => [window.__aircraft.AC.tInfo || 0, window.__aircraft.AC.tDraw || 0, performance.now()]);
    const share = (busy1[0] - busy0[0] + busy1[1] - busy0[1]) / (busy1[2] - busy0[2]) * 100; // % of main-thread time the layer uses (drawing + list/ocean upkeep)
    const lastB = (await AC(p)).msB; // the last rebuild's cost (none may fall in the window: at world zoom a jet takes minutes to move half a pixel)
    ok(tag + ` world: frame time (layer copy ${lay.copy} ms a frame; rebuild ${lay.rebuild} ms (last ${lastB} ms), ${lay.rebuilds} in ${lay.secs} s over ${lay.frames} layer frames; layer uses ${share.toFixed(1)}% of the main thread; page frames median ${fr.med} ms vs ${base.med} ms with the layer off, p95 ${fr.p95} ms, on this shared 2-core box)`,
      lay.copy !== null && lay.copy < 4 && (lay.rebuild === null || lay.rebuild < (mobile ? 300 : 150)) && lastB < (mobile ? 300 : 150) && lay.rebuilds <= lay.secs + 1 && share < (mobile ? 10 : 5), JSON.stringify(fr));
    if (mobile) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await sleep(1500); const sl = await layer(8000), sf = await fps(p, 4000);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await sleep(1000);
      console.log(`INFO ${tag} CPU 4x slower: layer copy ${sl.copy} ms, rebuild ${sl.rebuild} ms (${sl.rebuilds} in ${sl.secs} s), page frames median ${sf.med} ms p95 ${sf.p95} ms`); }
    ok(tag + ' world: no overflow', (await ovf()) <= 0, String(await ovf()));
    await p.evaluate(() => document.getElementById('acBox').scrollIntoView({ block: 'start' })); await sleep(300);
    await p.screenshot({ path: `${SHOTS}/world-panel-${tag}.png` });
    await p.evaluate(() => cv.scrollIntoView({ block: 'start' })); await sleep(400);
    await p.screenshot({ path: `${SHOTS}/world-map-${tag}.png` });
    // tap a long-haul plane: card says Long-haul, credits source
    const sel = await p.evaluate(() => { const A = window.__aircraft.AC; const h = (A.hits || []).find(h => !h[5] && h[2].L); if (!h) return 'nohit';
      const r = cv.getBoundingClientRect(), sx = (h[0] - VZ.x) * VZ.z, sy = (h[1] - VZ.y) * VZ.z;
      cv.onclick({ clientX: r.left + sx * r.width / W, clientY: r.top + sy * r.height / H, target: cv }); return A.sel ? A.sel.hex : 'nosel'; });
    const card = await p.$eval('#acCard', e => !e.hidden && e.textContent);
    ok(tag + ' world: tap opens card (long-haul or a neighbor) with credit', sel && sel.length === 6 && /airplanes\.live|adsb\.fi/.test(card || ''), sel + ' ' + (card || '').slice(0, 140));
    await p.screenshot({ path: `${SHOTS}/world-card-${tag}.png` }); await p.evaluate(() => { const x = document.querySelector('#acCard .acX'); if (x) x.click(); });
    // views
    for (const v of ['polar', 'fe', 'area', 'fit', 'dist', 'flat', 'route']) {
      await p.click(`#proj button[data-p="${v}"]`); await sleep(500); const f0 = (await AC(p)).frames; await sleep(400); const q = await AC(p);
      ok(tag + ' world: view ' + v + ' draws', q.frames > f0 && q.hits > 0, JSON.stringify({ f: q.frames - f0, d: q.drawn, h: q.hits, ms: q.ms }));
      if (v === 'polar' || v === 'route') await p.screenshot({ path: `${SHOTS}/world-${v}-${tag}.png` });
    }
    await p.click('#proj button[data-p="flat"]'); await sleep(300);
    // zoom: in-view culling
    await p.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('vzIn').click(); }); await sleep(1500);
    s = await AC(p); ok(tag + ' world: zoomed in draws only planes in view', s.cand < s.n && s.drawn > 0, JSON.stringify({ n: s.n, c: s.cand, d: s.drawn }));
    await p.click('#vzReset'); await sleep(300);
    // long-haul only: asking for the old narrow-body list does nothing, and no request for it went out all session
    t0 = Date.now(); await p.evaluate(() => window.__aircraft.fetchWorld('jets')); await sleep(300);
    ok(tag + ' world: no jets request, ever', !reqs.some(q => /jets/.test(q.u)), reqs.filter(q => /jets/.test(q.u)).length + ' jets requests');
    // ocean crossings off: no rings, no ocean requests
    await p.uncheck('#acOcean'); await sleep(400);
    ok(tag + ' world: Ocean crossings off hides counts', await p.$eval('#acOc', e => e.hidden));
    t0 = Date.now(); await p.evaluate(() => window.__aircraft.fetchOcean()); await sleep(300);
    ok(tag + ' world: ocean off skips ocean requests', !reqs.some(q => q.t >= t0 && q.u.startsWith('ocean=')));
    await p.check('#acOcean'); await sleep(300);
    // Globe
    await p.click('#gview button[data-g="globe"]'); await sleep(3000); s = await AC(p);
    ok(tag + ' world: Globe texture draws planes', s.tex > 0, JSON.stringify({ tex: s.tex, msTex: s.msTex }));
    await p.evaluate(() => (cv.parentElement || cv).scrollIntoView({ block: 'start' })); await sleep(300); // the 🌐 Globe's WebGL canvas sits in the map's box
    await p.screenshot({ path: `${SHOTS}/world-globe-${tag}.png` });
    const gOn = await gft();
    ok(tag + ` world: Globe render time (median ${gOn && gOn.med} ms with ${s.tex} planes vs ${gBase && gBase.med} ms with the layer off)`, gOn && gBase && gOn.med <= gBase.med * 1.5 + 10, JSON.stringify({ on: gOn, off: gBase }));
    await p.click('#gview button[data-g="globe"]'); await sleep(800);
    const gm = await p.evaluate(() => { try { return GL.mode; } catch (e) { return 'x'; } }); ok(tag + ' Globe off again', !gm || gm === 'off', String(gm));
    // follow still works in World mode
    await p.click('#acCtr'); await sleep(600);
    zc = await p.evaluate(() => ({ z: VZ.z, sel: window.__aircraft.AC.sel && window.__aircraft.AC.sel.hex, fol: !!window.__aircraft.AC.fol }));
    ok(tag + ' world: N72288 still followed and centered', zc.fol && zc.sel === 'a9ae8b', JSON.stringify(zc));
    await p.evaluate(() => { const x = document.querySelector('#acCard .acX'); if (x) x.click(); }); await p.click('#vzReset');
    // page hidden: polling pauses
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const tm = await p.evaluate(() => ['tA', 'tH', 'tW', 'tO'].map(k => window.__aircraft.AC[k]).filter(Boolean).length);
    t0 = Date.now(); await sleep(mobile ? 21000 : 4000);
    ok(tag + ' hidden page: timers cleared, no requests', tm === 0 && !reqs.some(q => q.t >= t0), 'timers ' + tm + ', reqs ' + reqs.filter(q => q.t >= t0).length);
    t0 = Date.now();
    const busyAt = await p.evaluate(() => { const b = window.__aircraft.AC.busy.long; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); return b; });
    // a long-haul request still in flight from before the page was hidden (a slow 6,000-plane answer on this loaded box) counts: its answer lands
    const resumed = async () => reqs.some(q => q.t >= t0 && q.u === 'world=long') || (busyAt && (await p.evaluate(t => (window.__aircraft.AC.wGot.long || 0) >= t, t0)));
    for (let i = 0; i < 40 && !(await resumed()); i++) await sleep(200);
    ok(tag + ' visible again: World polling resumes' + (busyAt ? ' (request in flight at resume)' : ''), await resumed(), JSON.stringify({ dt: (reqs.find(q => q.t >= t0) || {}).t - t0, reqs: reqs.filter(q => q.t >= t0).map(q => q.u),
      st: await p.evaluate(() => { const A = window.__aircraft.AC; return { busy: A.busy, tW: !!A.tW, on: A.on, mode: A.mode, hidden: document.hidden }; }) }));
    // back to area mode: area requests again, world stops
    await p.click('#acMArea'); await sleep(7000); r = await reqsSince();
    ok(tag + ' back to Area: area + hex only', r.some(q => q.u.startsWith('lat=')) && !r.some(q => /world|ocean/.test(q.u)), r.map(q => q.u).join(' | '));
    s = await AC(p); ok(tag + ' back to Area: drawn ≤ 600, follow kept', s.drawn > 0 && s.drawn <= 600 && s.fol, JSON.stringify({ d: s.drawn, fol: s.fol }));
    // layer off: polling stops
    await p.uncheck('#acOn'); t0 = Date.now(); await sleep(13000);
    ok(tag + ' layer off: no requests', !reqs.some(q => q.t >= t0));
    // world mode remembered after reload
    await p.check('#acOn'); await p.click('#acMWorld'); await p.reload({ waitUntil: 'load' }); await sleep(1500);
    ok(tag + ' World mode remembered', (await p.evaluate(() => window.__aircraft.AC.mode)) === 'world');
    await p.evaluate(() => localStorage.removeItem('smm-ac-mode'));
    // clock skew: a device clock 5 min off still gets ocean data (server window returned in the 400)
    await p.check('#acOn'); await sleep(500);
    const sk = await p.evaluate(async () => { const A = window.__aircraft.AC; A.kOff = 300e3; A.busy.ocean = false; await window.__aircraft.fetchOcean(); return { err: A.wErr.ocean, kOff: A.kOff, pt: A.oPt && A.oPt.name }; });
    ok(tag + ' clock skew corrected', !sk.err && Math.abs(sk.kOff) < 30e3, JSON.stringify(sk));
    ok(tag + ' no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
    await ctx.close();
  }
  // world feed down: message, no throw
  await (await fetch(BASE + '__mode?m=worldfail')).text();
  { const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); await p.goto(BASE); await sleep(2000); await p.check('#acOn'); await p.click('#acMWorld'); await sleep(5000);
    const t = await p.$eval('#acStat', e => e.textContent); ok('world feed down: error shown, no page errors', /Long-haul unavailable/.test(t) && !errs.length, t.slice(0, 160));
    await ctx.close(); }
  await (await fetch(BASE + '__mode?m=')).text();
  await b.close(); console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
