// Same-origin proxy for CelesTrak orbit data (TLE), used by the app's 🛰 Satellites panel.
// Cached at Vercel's edge for 2 hours, matching CelesTrak's usage policy (don't re-download more often).
const SETS = {
  iss: 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE',
  starlink: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=starlink&FORMAT=TLE',
};
module.exports = async (req, res) => {
  const set = String((req.query && req.query.set) || 'iss').toLowerCase();
  const url = SETS[set];
  if (!url) { res.status(400).send('unknown set'); return; }
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'sun-moon-map personal app' } });
    const txt = await r.text();
    if (!r.ok || !/^1 \d/m.test(txt)) { res.status(502).send('upstream error'); return; }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=7200, stale-while-revalidate=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200).send(txt);
  } catch (e) {
    res.status(502).send('fetch failed');
  }
};
