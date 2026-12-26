// Playwright check of the ✈ Live aircraft layer: area mode and N72288 follow as before, then 🌍 World mode with 10,000 mocked airliners
// (tools/aircraft/mock-server.js), ocean crossings, long-haul only, every view and the 🌐 Globe, frame time, polling pauses, no errors/overflow.
// Run: node tools/aircraft/mock-server.js 14894 & node tools/aircraft/test-ui-world.js [base] [shots dir]
// Phone run: 412×915 at DPR 2.625 with touch and the CPU slowed 4× (CDP), like a mid-range phone; desktop: 1400×900.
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
    if (mobile) { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
    await p.goto(BASE, { waitUntil: 'load' }); await sleep(3000);
    const ovf = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(tag + ' layer off by default, no requests', !(await p.$eval('#acOn', e => e.checked)) && reqs.length === 0);
    const base = await fps(p, 3000);
    // --- area mode (unchanged) ---
    let t0 = Date.now(); await p.check('#acOn'); await sleep(7500);
    let r = reqs.filter(q => q.t >= t0);
    ok(tag + ' area: area request then hex request', r.some(q => q.u.startsWith('lat=')) && r.some(q => q.u === 'hex=a9ae8b') && !r.some(q => /world|ocean/.test(q.u)), r.map(q => q.u).join(' | '));
    let s = await AC(p); ok(tag + ' area: data drawn, N72288 followed', s.mode === 'area' && s.n > 0 && s.drawn > 0 && s.drawn <= 600 && s.fol, JSON.stringify({ n: s.n, d: s.drawn, fol: s.fol }));
    ok(tag + ' area: World controls hidden', await p.$eval('#acWorldCtl', e => e.hidden) && !(await p.$eval('#acAreaCtl', e => e.hidden)));
    await p.click('#acCtr'); await sleep(600);
    let zc = await p.evaluate(() => ({ z: VZ.z, sel: window.__aircraft.AC.sel && window.__aircraft.AC.sel.hex }));
    ok(tag + ' area: Center on N72288', zc.z >= 10 && zc.sel === 'a9ae8b', JSON.stringify(zc));
    await p.evaluate(() => { const x = document.querySelector('#acCard .acX'); if (x) x.click(); }); await p.click('#vzReset'); await sleep(300);
    // --- World mode ---
    t0 = Date.now(); await p.click('#acMWorld'); await sleep(1200);
    r = reqs.filter(q => q.t >= t0); ok(tag + ' world: long-haul request at once', r.length && r[0].u === 'world=long', r.map(q => q.u).join(' | '));
    await sleep(3500); r = reqs.filter(q => q.t >= t0);
    ok(tag + ' world: jets and ocean requests follow; no area requests', r.some(q => q.u === 'world=jets') && r.some(q => /^ocean=\d+$/.test(q.u)) && !r.some(q => q.u.startsWith('lat=')), r.map(q => q.u).join(' | '));
    await sleep(2500); s = await AC(p);
    ok(tag + ' world: ~10,000 aircraft merged', s.W >= 9900 && s.n >= 9900, JSON.stringify({ W: s.W, n: s.n, L: s.L }));
    ok(tag + ' world: long-haul flagged (~30%)', s.L > 2500 && s.L < 3500, String(s.L));
    ok(tag + ' world: drawn within cap, long-haul first', s.drawn > 0 && s.drawn <= (mobile ? 4000 : 8000) && s.hits >= s.drawn, JSON.stringify({ d: s.drawn, c: s.cand, h: s.hits }));
    ok(tag + ' world: ocean scan point named', !!s.oPt, s.oPt);
    await sleep(1000); s = await AC(p);
    ok(tag + ' world: ocean counts', s.ocN > 0 && Object.keys(s.oc || {}).length >= 3, JSON.stringify(s.oc));
    ok(tag + ' world: panel shows ocean counts and credit', /Over open ocean/.test(await p.$eval('#acOc', e => e.textContent)) && /airplanes\.live/.test(await p.$eval('#acStat', e => e.textContent)) && /adsb\.fi/.test(await p.$eval('#acStat', e => e.textContent)));
    ok(tag + ' world: legend shows long-haul + ocean', !(await p.$eval('#acLegW', e => e.hidden)) && !(await p.$eval('#acLegO', e => e.hidden)));
    // frame time: the layer's own per-frame cost (a bitmap copy), its rebuild (paths + paint, about once every 1-1.5 s), and the page's frames
    const lay = await p.evaluate(ms => new Promise(res => { const A = window.__aircraft.AC, v = [], nb0 = A.nB || 0, t0 = performance.now();
      const f = () => { v.push(A.ms); if (performance.now() - t0 < ms) requestAnimationFrame(f); else { v.sort((a, b) => a - b);
        res({ med: +v[v.length >> 1].toFixed(2), rebuilds: (A.nB || 0) - nb0, secs: ms / 1000, msB: +(A.msB || 0).toFixed(1) }); } }; requestAnimationFrame(f); }), 6000);
    const fr = await fps(p, 3000);
    ok(tag + ` world: frame time (layer ${lay.med} ms a frame; rebuild ${lay.msB} ms, ${lay.rebuilds} in ${lay.secs} s; page frames median ${fr.med} ms vs ${base.med} ms before the layer, p95 ${fr.p95} ms)`,
      lay.med < (mobile ? 8 : 4) && lay.msB < (mobile ? 1500 : 500) && lay.rebuilds <= lay.secs * 1.2 + 1, JSON.stringify(fr));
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
    // long-haul only: hides others, stops jets requests
    await p.check('#acLongOnly'); await sleep(1500); s = await AC(p);
    ok(tag + ' world: Long-haul only', s.n === s.L && s.n > 2500, JSON.stringify({ n: s.n, L: s.L }));
    t0 = Date.now(); await p.evaluate(() => window.__aircraft.fetchWorld('jets')); await sleep(300);
    ok(tag + ' world: Long-haul only skips the jets request', !reqs.some(q => q.t >= t0 && q.u === 'world=jets'));
    await p.screenshot({ path: `${SHOTS}/world-longhaul-${tag}.png` });
    await p.uncheck('#acLongOnly'); await sleep(500);
    // ocean crossings off: no rings, no ocean requests
    await p.uncheck('#acOcean'); await sleep(400);
    ok(tag + ' world: Ocean crossings off hides counts', await p.$eval('#acOc', e => e.hidden));
    t0 = Date.now(); await p.evaluate(() => window.__aircraft.fetchOcean()); await sleep(300);
    ok(tag + ' world: ocean off skips ocean requests', !reqs.some(q => q.t >= t0 && q.u.startsWith('ocean=')));
    await p.check('#acOcean'); await sleep(300);
    // Globe
    await p.click('#gview button[data-g="globe"]'); await sleep(3000); s = await AC(p);
    ok(tag + ' world: Globe texture draws planes', s.tex > 0, JSON.stringify({ tex: s.tex, msTex: s.msTex }));
    await p.evaluate(() => cv.scrollIntoView({ block: 'start' })); await sleep(300);
    await p.screenshot({ path: `${SHOTS}/world-globe-${tag}.png` });
    const gft = await p.evaluate(() => { const f = window.__globe.G.ft || []; const d = [...f].sort((a, b) => a - b); return d.length ? { med: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1) } : null; });
    ok(tag + ' world: Globe render time acceptable', gft && gft.med < (mobile ? 60 : 30), JSON.stringify(gft));
    await p.click('#gview button[data-g="globe"]'); await sleep(800);
    ok(tag + ' Globe off again', !(await p.evaluate(() => { try { return GL.mode; } catch (e) { return ''; } })), await p.evaluate(() => { try { return GL.mode; } catch (e) { return 'x'; } }));
    // follow still works in World mode
    await p.click('#acCtr'); await sleep(600);
    zc = await p.evaluate(() => ({ z: VZ.z, sel: window.__aircraft.AC.sel && window.__aircraft.AC.sel.hex, fol: !!window.__aircraft.AC.fol }));
    ok(tag + ' world: N72288 still followed and centered', zc.fol && zc.sel === 'a9ae8b', JSON.stringify(zc));
    await p.evaluate(() => { const x = document.querySelector('#acCard .acX'); if (x) x.click(); }); await p.click('#vzReset');
    // page hidden: polling pauses
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const tm = await p.evaluate(() => ['tA', 'tH', 'tW', 'tJ', 'tO'].map(k => window.__aircraft.AC[k]).filter(Boolean).length);
    t0 = Date.now(); await sleep(mobile ? 21000 : 4000);
    ok(tag + ' hidden page: timers cleared, no requests', tm === 0 && !reqs.some(q => q.t >= t0), 'timers ' + tm + ', reqs ' + reqs.filter(q => q.t >= t0).length);
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    t0 = Date.now(); await sleep(800); ok(tag + ' visible again: World polling resumes', reqs.some(q => q.t >= t0 && q.u === 'world=long'));
    // back to area mode: area requests again, world stops
    t0 = Date.now(); await p.click('#acMArea'); await sleep(7000); r = reqs.filter(q => q.t >= t0);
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
