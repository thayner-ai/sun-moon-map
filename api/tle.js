// Same-origin proxy for CelesTrak orbit data (TLE), used by the app's 🛰 Satellites panel.
// Cached at Vercel's edge for 2 hours, matching CelesTrak's usage policy (don't re-download more often).
const SETS = {
  iss: 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE',
  starlink: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=starlink&FORMAT=TLE',
};
// Only serve the app itself: browsers mark same-site requests with Sec-Fetch-Site; fall back to a Referer host check.
// Hosts: production, local testing, and this Vercel team's preview URLs (sun-moon-map-git-<branch>-thayner-ai.vercel.app and
// sun-moon-map-<id>-thayner-ai.vercel.app), as api/aircraft.js.
const ALLOWED_HOSTS = ['sun-moon-map.vercel.app', 'localhost', '127.0.0.1'];
const PREVIEW = /^sun-moon-map-(?:git-[a-z0-9-]+|[a-z0-9]+)-thayner-ai\.vercel\.app$/;
function allowed(req) {
  const h = req.headers || {};
  const sfs = h['sec-fetch-site'];
  if (sfs === 'same-origin') return true;
  const ref = h['referer'] || h['origin'] || '';
  try {
    const host = new URL(ref).hostname;
    return ALLOWED_HOSTS.includes(host) || PREVIEW.test(host);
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
    res.setHeader('Vary', 'Sec-Fetch-Site'); // not Referer: full page URLs would fragment the cache (Vercel CDN docs)
    res.status(200).send(txt);
  } catch (e) {
    res.status(502).send('fetch failed');
  }
};
