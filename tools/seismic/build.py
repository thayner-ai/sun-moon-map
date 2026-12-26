#!/usr/bin/env python3
"""Build data/seismic.json for Evidence Test 17 (earthquake shadow zones).

Input: raw/*.csv, extracted from the USGS ComCat phase-data product (QuakeML) for each
event (NEIC arrivals: phase, azimuth, distance in degrees, time residual, time weight).
Station positions are back-computed from the epicenter + NEIC azimuth + distance
(NEIC computes those from the station's real coordinates; the inversion recovers them).
"""
import csv, json, math, os, glob
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'data', 'seismic.json')
MI_PER_DEG_FLAT = 69.09          # app's flat model: r = (90 - lat) * 69.09 mi
MI_PER_DEG_GLOBE = 69.09         # 1 degree of arc for the tolerance conversion
TOL_DEG = 3.0
TOL_MI = round(TOL_DEG * MI_PER_DEG_FLAT, 1)   # 207.3 mi
E2 = 6.69437999014e-3            # WGS84 first eccentricity squared

QUAKES = [
  dict(id='okhotsk', role='fit', name='Sea of Okhotsk, May 24, 2013', usgs='usb000h4jh',
       time='2013-05-24 05:44:48.98 UTC', lat=54.892, lon=153.221, depth=598.1, mag='Mww 8.3',
       files=['okhotsk_1.csv','okhotsk_2.csv'], artifact=[(328.4, 121.05)],
       url='https://earthquake.usgs.gov/earthquakes/eventpage/usb000h4jh/origin/phase',
       qml='https://earthquake.usgs.gov/product/phase-data/usb000h4jh/us/1415325053714/quakeml.xml'),
  dict(id='fiji', role='test', name='Fiji, Aug 19, 2018', usgs='us1000gcii',
       time='2018-08-19 00:19:40.67 UTC', lat=-18.1125, lon=-178.153, depth=600.0, mag='Mww 8.2',
       files=['fiji_500k.csv','fiji_600k.csv','fiji_700k_lt92.csv','fiji_700k_ge92.csv','fiji_800k.csv'],
       url='https://earthquake.usgs.gov/earthquakes/eventpage/us1000gcii/origin/phase',
       qml='https://earthquake.usgs.gov/product/phase-data/us1000gcii/us/1540657326040/quakeml.xml'),
  dict(id='bolivia', role='test', name='Bolivia, Jun 9, 1994', usgs='usp0006dzc',
       time='1994-06-09 00:33:16.23 UTC', lat=-13.841, lon=-67.553, depth=631.3, mag='Mw 8.2',
       files=['bolivia_50k.csv','bolivia_150k.csv','bolivia_250k.csv','bolivia_paren.csv'],
       url='https://earthquake.usgs.gov/earthquakes/eventpage/usp0006dzc/origin/phase',
       qml='https://earthquake.usgs.gov/product/phase-data/usp0006dzc/us/1415321740300/quakeml.xml'),
]
# Fiji pickIDs carry no station code; these were looked up in the same file's <pick> elements
FIJI_CODES = {'1003269863':'II.FFC','1003271137':'TC.LCR2','1003271135':'II.NNA','1003271141':'NM.MGMO',
  '1003271145':'PR.CELP','1003271036':'GE.SNAA','1003270811':'AI.BELA','1003270981':'AI.JUBA',
  '1003270730':'AI.SMAI','1003271053':'II.EFI','1003271166':'IU.KBS','1003271142':'KR.FRU1','1003270876':'IU.PMSA'}
DIRECT = {'P', 'Pd'}            # after stripping brackets: (P) -> P, (Pdiff) -> Pdiff            # mantle P (Pd = P with dilatational first motion, 1994 labels)
SHADOW = lambda ph: ph.strip('()') in ('Pdif', 'Pdiff') or ph.strip('()').startswith('PK')

def geod2geoc(lat):
    return math.degrees(math.atan((1 - E2) * math.tan(math.radians(lat))))
def geoc2geod(lat):
    return math.degrees(math.atan(math.tan(math.radians(lat)) / (1 - E2)))

def destination(lat, lon, az, dist):
    """Spherical direct problem on geocentric latitudes; returns geodetic lat, lon."""
    p1 = math.radians(geod2geoc(lat)); l1 = math.radians(lon)
    a = math.radians(az); d = math.radians(dist)
    p2 = math.asin(math.sin(p1)*math.cos(d) + math.cos(p1)*math.sin(d)*math.cos(a))
    l2 = l1 + math.atan2(math.sin(a)*math.sin(d)*math.cos(p1), math.cos(d) - math.sin(p1)*math.sin(p2))
    lon2 = (math.degrees(l2) + 540) % 360 - 180
    return geoc2geod(math.degrees(p2)), lon2

def globe_deg(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(geod2geoc(lat1)), math.radians(geod2geoc(lat2))
    dl = math.radians(lon2 - lon1)
    c = math.sin(p1)*math.sin(p2) + math.cos(p1)*math.cos(p2)*math.cos(dl)
    return math.degrees(math.acos(max(-1, min(1, c))))

def flat_xy(lat, lon):
    r = (90 - lat) * MI_PER_DEG_FLAT
    t = math.radians(lon)
    return r*math.sin(t), -r*math.cos(t)

def flat_mi(lat1, lon1, lat2, lon2):
    x1, y1 = flat_xy(lat1, lon1); x2, y2 = flat_xy(lat2, lon2)
    return math.hypot(x2-x1, y2-y1)

def load(q):
    rows = []
    for f in q['files']:
        with open(os.path.join(HERE, 'raw', f)) as fh:
            for r in csv.DictReader(fh):
                key = r.get('station') or r.get('pickID')
                w = r['timeWeight'].strip()
                rows.append(dict(sta=key, ph=r['phase'], az=float(r['azimuth']), d=float(r['distance']),
                                 res=float(r['timeResidual']), w=(float(w) if w else None)))
    return rows

def onset(inside, outside):
    """Single radius that best separates 'direct P' (inside) from 'shadow' (outside).
    Returns (radius, misclassified count). Ties -> midpoint of the widest clean gap."""
    vals = sorted(set(inside + outside))
    cands = [vals[0] - 1] + [(a+b)/2 for a, b in zip(vals, vals[1:])] + [vals[-1] + 1]
    best = None
    for c in cands:
        mis = sum(1 for v in inside if v > c) + sum(1 for v in outside if v < c)
        if best is None or mis < best[1]:
            best = (c, mis)
    return best

def score(inside, outside, x0, tol):
    far = [v for v in inside if v > x0 + tol]
    near = [v for v in outside if v < x0 - tol]
    return far, near

out = dict(meta=dict(tol_deg=TOL_DEG, tol_mi=TOL_MI, mi_per_deg=MI_PER_DEG_FLAT,
                     note='NEIC arrivals from USGS ComCat phase-data (QuakeML). Station positions back-computed from epicenter + NEIC azimuth and distance.'),
           quakes=[])
fit = {}
for q in QUAKES:
    rows = load(q)
    # Okhotsk only: six IMS arrays (MJAR, BCAR, ARCES, AKASG, BRTR, ESDC) are all listed at one
    # identical azimuth 328.4 and distance 121.05 although they sit on three continents; in the file
    # (sorted by distance for this event) each one sits among stations 20-84 deg away. Dropped.
    artifact = set(q.get('artifact', []))
    dropped = sorted({r['sta'] for r in rows if (r['az'], r['d']) in artifact})
    use = [r for r in rows if (r['az'], r['d']) not in artifact and (r['w'] is None or r['w'] > 0)]
    zero_w = sum(1 for r in rows if r['w'] == 0)
    # one entry per station position (az, d): direct wins over shadow if both were picked
    st = {}
    for r in use:
        k = (r['sta'], r['az'], r['d'])
        cls = 'direct' if r['ph'].strip('()') in DIRECT else ('shadow' if SHADOW(r['ph']) else None)
        if cls is None: continue
        if k not in st or (cls == 'direct' and st[k]['cls'] != 'direct'):
            lat, lon = destination(q['lat'], q['lon'], r['az'], r['d'])
            st[k] = dict(sta=FIJI_CODES.get(r['sta'], r['sta']) if q['id']=='fiji' else r['sta'], ph=r['ph'], cls=cls, az=r['az'], d=r['d'], res=r['res'],
                         lat=round(lat, 3), lon=round(lon, 3),
                         g=round(globe_deg(q['lat'], q['lon'], lat, lon), 3),
                         f=round(flat_mi(q['lat'], q['lon'], lat, lon), 1))
    S = list(st.values())
    gin = [s['g'] for s in S if s['cls'] == 'direct']; gout = [s['g'] for s in S if s['cls'] == 'shadow']
    # the flat disk stretches the South Pole into its whole rim, so a station within 1 deg of the
    # South Pole has no single flat position: left out of the flat-model fit and score only
    fin = [s['f'] for s in S if s['cls'] == 'direct' and s['lat'] > -89]; fout = [s['f'] for s in S if s['cls'] == 'shadow' and s['lat'] > -89]
    maxdev = max(abs(s['g'] - s['d']) for s in S)
    gbest = onset(gin, gout); fbest = onset(fin, fout)
    if q['role'] == 'fit':
        fit['g'] = round(gbest[0], 3); fit['f'] = round(fbest[0], 1)
    qo = {k: q[k] for k in ('id','role','name','usgs','time','lat','lon','depth','mag','url','qml')}
    qo.update(n_rows=len(rows), n_zero_weight=zero_w, dropped_artifact=dropped,
              n_direct=len(gin), n_shadow=len(gout), south_pole=[s['sta'] for s in S if s['lat'] <= -89], max_inversion_dev_deg=round(maxdev, 4),
              globe=dict(last_direct=max(gin), first_shadow=min(gout), best=round(gbest[0], 3), best_mis=gbest[1]),
              flat=dict(last_direct=max(fin), first_shadow=min(fout), best=round(fbest[0], 1), best_mis=fbest[1]),
              flat_epi_r=round((90 - q['lat']) * MI_PER_DEG_FLAT, 1),
              stations=sorted(S, key=lambda s: s['g']))
    out['quakes'].append(qo)

out['fit'] = fit
for qo in out['quakes']:
    S = qo['stations']
    gin = [s['g'] for s in S if s['cls'] == 'direct']; gout = [s['g'] for s in S if s['cls'] == 'shadow']
    fin = [s['f'] for s in S if s['cls'] == 'direct' and s['lat'] > -89]; fout = [s['f'] for s in S if s['cls'] == 'shadow' and s['lat'] > -89]
    gf, gn = score(gin, gout, fit['g'], TOL_DEG); ff, fn = score(fin, fout, fit['f'], TOL_MI)
    qo['score'] = dict(
        g=dict(onset=fit['g'], far_direct=len(gf), near_shadow=len(gn), verdict='ok' if not gf and not gn else 'bad'),
        f=dict(onset=fit['f'], far_direct=len(ff), near_shadow=len(fn), verdict='ok' if not ff and not fn else 'bad'))
    for s in S:
        s['gx'] = 'far' if (s['cls']=='direct' and s['g'] > fit['g']+TOL_DEG) or (s['cls']=='shadow' and s['g'] < fit['g']-TOL_DEG) else ''
        s['fx'] = 'far' if (s['cls']=='direct' and s['f'] > fit['f']+TOL_MI) or (s['cls']=='shadow' and s['f'] < fit['f']-TOL_MI) else ''

# compact station rows for the page: [code, phase, 1=direct P / 0=shadow, lat, lon, globe deg, flat mi, residual s]
out['station_fields'] = ['code','phase','direct','lat','lon','globe_deg','flat_mi','residual_s']
for qo in out['quakes']:
    qo['stations'] = [[s['sta'], s['ph'], 1 if s['cls']=='direct' else 0, s['lat'], s['lon'], s['g'], s['f'], s['res']] for s in qo['stations']]
with open(OUT, 'w') as fh:
    json.dump(out, fh, separators=(',', ':'))
for qo in out['quakes']:
    print(qo['id'], qo['role'], 'rows', qo['n_rows'], 'zeroW', qo['n_zero_weight'], 'drop', qo['dropped_artifact'],
          'direct', qo['n_direct'], 'shadow', qo['n_shadow'], 'invdev', qo['max_inversion_dev_deg'])
    print('  globe', qo['globe'], qo['score']['g'])
    print('  flat ', qo['flat'], qo['score']['f'], 'epi r', qo['flat_epi_r'])
print('fit', fit, 'tol', TOL_DEG, TOL_MI)
