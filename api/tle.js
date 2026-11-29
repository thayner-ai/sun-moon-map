// Same-origin proxy for CelesTrak orbit data (TLE), used by the app's 🛰 Satellites panel.
// Cached at Vercel's edge for 2 hours, matching CelesTrak's usage policy (don't re-download more often).
const SETS = {
  iss: 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE',
  starlink: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=starlink&FORMAT=TLE',
};
// Only serve the app itself: browsers mark same-site requests with Sec-Fetch-Site; fall back to a Referer host check.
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
module.exports = async (req, res) => {
  if (!allowed(req)) { res.status(403).send('forbidden'); return; }
  const set = String((req.query && req.query.set) || 'iss').toLowerCase();
  const url = SETS[set];
  if (!url) { res.status(400).send('unknown set'); return; }
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'sun-moon-map personal app' } });
    const txt = await r.text();
    if (!r.ok || !/^1 \d/m.test(txt)) { res.status(502).send('upstream error'); return; }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=7200, stale-while-revalidate=86400');
    res.setHeader('Vary', 'Sec-Fetch-Site, Referer');
    res.status(200).send(txt);
  } catch (e) {
    res.status(502).send('fetch failed');
  }
};
