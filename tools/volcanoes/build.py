#!/usr/bin/env python3
"""Build data/volcanoes.json for the 🌋 Volcanoes & plates layer, and run the "iron rivers" ring test.

Inputs (src/ is not committed except the license file; full sha256 of each file as used):
  src/GVP_Volcano_List_Holocene_202603220718.xls   Smithsonian GVP "Basic List of Holocene Volcanoes", VOTW 5.3.4
      https://github.com/jwilleke/volcano-lists (commit 063f6ad), a copy of the GVP export https://volcano.si.edu/database/list_volcano_holocene_excel.cfm
      sha256 b5a03f04815d5eab68da7c089ed3008889c4fca35ff2d1696e29be67cb391307
  src/PB2002_steps.json                            Bird (2003) PB2002 boundary steps, GeoJSON by Ahlenius
      https://github.com/fraxen/tectonicplates/blob/master/GeoJSON/PB2002_steps.json
      sha256 528fdeb1d57eb3d4c6e730951eabc6fd7da9dbc5fc7038b9f19100c52b986c9a
  src/PB2002_plates.json                           PB2002 plate polygons (names only are used)
      https://github.com/fraxen/tectonicplates/blob/master/GeoJSON/PB2002_plates.json
      sha256 922918f970baf7e645821a4a728b945dbb5eeac1337d71d087fba021bcc79e21
  src/PB2002_fraxen_LICENSE.md (committed)         https://github.com/fraxen/tectonicplates/blob/master/LICENSE.md (ODC-By 1.0)
      sha256 aca5f9e92e61843413b9297659af2eef552eb38fef39eae2f701566d985de36c
  jpl_gnss_igs14.tsv (committed)                   JPL GNSS station velocities (IGS14), https://sideshow.jpl.nasa.gov/post/tables/table2.html
      sha256 4f59f7370de3c82191a9e11e04e3d5f42b520d68553670b3f640c991ff2f1b4f
  ../../index.html                                 the app's LAND polygons (Natural Earth 110m, same array the map draws)
  ../../etopo2022-0p25.png, ../../tiles/etopo5/*   the app's ETOPO 2022 grids (trench depth cross-check)
Usage: python3 -I build.py   (run from this folder)
Output: ../../data/volcanoes.json
"""
import hashlib, json, math, os, re, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from parse_gvp import rows  # noqa: E402

D2R = math.pi / 180
RKM = 6371.0
FE_MI = 69.09            # the app's flat model: r = (90 - lat) x 69.09 mi from the North Pole
KM_MI = 1.609344


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]


# ---------------------------------------------------------------- volcanoes
XLS = os.path.join(HERE, 'src', 'GVP_Volcano_List_Holocene_202603220718.xls')
R = rows(XLS)
assert R[0][0].startswith('Global Volcanism Program - Volcanoes of the World 5.3.4'), R[0]
HDR = R[1]
assert HDR == ['Volcano Number', 'Volcano Name', 'Country', 'Volcanic Region Group', 'Volcanic Region', 'Volcano Landform',
               'Primary Volcano Type', 'Activity Evidence', 'Last Known Eruption', 'Latitude', 'Longitude', 'Elevation (m)',
               'Tectonic Setting', 'Dominant Rock Type'], HDR
V = R[2:]
TYPES, SETS = [], []


def idx(lst, v):
    if v not in lst:
        lst.append(v)
    return lst.index(v)


def setting_group(s):
    return 'subduction' if s.startswith('Subduction') else 'rift' if s.startswith('Rift') else 'intraplate' if s.startswith('Intraplate') else 'unknown'


def recency(le):  # last known eruption -> class
    m = re.match(r'^(\d+) (CE|BCE)$', le)
    if not m:
        return 'unknown', None
    y = int(m.group(1)) * (1 if m.group(2) == 'CE' else -1)
    return ('1900' if y >= 1900 else 'ce' if y >= 1 else 'bce'), y


vol = []
for r in V:
    num, name, ctry, _, region, _, typ, ev, le, la, lo, el, ts, _ = (r + [''] * 14)[:14]
    la, lo = float(la), float(lo)
    rc, yr = recency(le)
    vol.append(dict(n=int(num), name=name, ctry=ctry, region=region, type=typ, ev=ev, le=le, yr=yr, rc=rc, lat=la, lon=lo,
                    el=int(el) if el not in ('', None) else None, ts=ts, sg=setting_group(ts)))
NV = len(vol)
vlat = np.array([v['lat'] for v in vol])
vlon = np.array([v['lon'] for v in vol])

# ---------------------------------------------------------------- PB2002 steps
S = json.load(open(os.path.join(HERE, 'src', 'PB2002_steps.json')))['features']
CLS = ['SUB', 'OCB', 'CCB', 'OSR', 'CRB', 'OTF', 'CTF']
KIND = {'SUB': 'convergent', 'OCB': 'convergent', 'CCB': 'convergent', 'OSR': 'divergent', 'CRB': 'divergent', 'OTF': 'transform', 'CTF': 'transform'}
steps = []
for f in S:
    q = f['properties']
    # ends rounded to 0.01° (about 1 km) here, as stored in data/volcanoes.json, so the browser's re-check uses the same numbers
    steps.append(dict(a=(round(q['STARTLAT'], 2), round(q['STARTLONG'], 2)), b=(round(q['FINALLAT'], 2), round(q['FINALLONG'], 2)), c=q['STEPCLASS'], pb=q['PLATEBOUND'],
                      L=q['STEPLENGTH'], v=q['VELOCITYLE'], vaz=q['VELOCITYAZ'], vdiv=q['VELOCITYDI'], vrt=q['VELOCITYRI'], z=q['ELEVATION'],
                      age=q['SEAFLOORAG'], orog=q['OROGEN']))
NS = len(steps)


def xyz(lat, lon):
    lat, lon = np.asarray(lat) * D2R, np.asarray(lon) * D2R
    return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], -1)


A = xyz([s['a'][0] for s in steps], [s['a'][1] for s in steps])
B = xyz([s['b'][0] for s in steps], [s['b'][1] for s in steps])


def dist_to_steps_km(P, mask=None):
    """great-circle distance (km) from each point P (n,3) to the nearest step arc (all steps, or mask)"""
    a, b = (A, B) if mask is None else (A[mask], B[mask])
    nrm = np.cross(a, b)
    nn = np.linalg.norm(nrm, axis=1, keepdims=True)
    nrm = nrm / np.where(nn == 0, 1, nn)
    out = np.empty(len(P))
    for i0 in range(0, len(P), 256):
        p = P[i0:i0 + 256][:, None, :]
        da = np.arccos(np.clip((p * a[None]).sum(-1), -1, 1))
        db = np.arccos(np.clip((p * b[None]).sum(-1), -1, 1))
        s = (p * nrm[None]).sum(-1)                     # sin of cross-track angle
        proj = p - s[..., None] * nrm[None]             # foot on the great circle
        # foot inside the arc if it is between a and b (both dot products with the arc's chord ends positive)
        inside = ((np.cross(a[None], proj) * nrm[None]).sum(-1) >= 0) & ((np.cross(proj, b[None]) * nrm[None]).sum(-1) >= 0)
        ct = np.abs(np.arcsin(np.clip(s, -1, 1)))
        d = np.where(inside, ct, np.minimum(da, db))
        out[i0:i0 + 256] = d.min(1)
    return out * RKM


def fe_xy(lat, lon):
    r = (90 - np.asarray(lat)) * FE_MI
    t = np.asarray(lon) * D2R
    return r * np.sin(t), r * np.cos(t)


FAx, FAy = fe_xy([s['a'][0] for s in steps], [s['a'][1] for s in steps])
FBx, FBy = fe_xy([s['b'][0] for s in steps], [s['b'][1] for s in steps])


def dist_to_steps_flat_mi(lat, lon):
    """distance on the flat model's plane (mi) to the nearest step drawn as a straight segment between its flat-map ends"""
    px, py = fe_xy(lat, lon)
    out = np.empty(len(px))
    dx, dy = FBx - FAx, FBy - FAy
    l2 = np.maximum(dx * dx + dy * dy, 1e-9)
    for i0 in range(0, len(px), 256):
        X, Y = px[i0:i0 + 256, None], py[i0:i0 + 256, None]
        t = np.clip(((X - FAx) * dx + (Y - FAy) * dy) / l2, 0, 1)
        out[i0:i0 + 256] = np.hypot(X - FAx - t * dx, Y - FAy - t * dy).min(1)
    return out


# ---------------------------------------------------------------- LAND polygons from the app (land vs underwater)
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
m = re.search(r'\nconst LAND=(\[\[.*?\]\]);\n', html, re.S)
LAND = json.loads(m.group(1))


def in_land(lat, lon):
    lat = np.asarray(lat, float)
    lon = np.asarray(lon, float)
    inside = np.zeros(lat.shape, bool)
    for ring in LAND:
        xs = np.array(ring[0::2])
        ys = np.array(ring[1::2])
        if lon.size and (lat.max() < ys.min() - 1 or lat.min() > ys.max() + 1):
            continue
        x1, y1, x2, y2 = xs[:-1], ys[:-1], xs[1:], ys[1:]
        ok = np.abs(x2 - x1) < 180   # skip the seam-closing jump of a ring that runs all the way round (Antarctica)
        x1, y1, x2, y2 = x1[ok], y1[ok], x2[ok], y2[ok]
        for i0 in range(0, lat.size, 2048):
            Y = lat.ravel()[i0:i0 + 2048, None]
            X = lon.ravel()[i0:i0 + 2048, None]
            cond = (y1[None] > Y) != (y2[None] > Y)
            xc = x1[None] + (Y - y1[None]) * (x2[None] - x1[None]) / np.where(y2 == y1, 1e-12, y2 - y1)[None]
            cr = (cond & (X < xc)).sum(1) % 2 == 1
            inside.ravel()[i0:i0 + 2048] ^= cr
    return inside


mid_lat = np.array([(s['a'][0] + s['b'][0]) / 2 for s in steps])
mid_lon = np.array([(s['a'][1] + s['b'][1]) / 2 if abs(s['a'][1] - s['b'][1]) < 180 else s['a'][1] for s in steps])
land = in_land(mid_lat, mid_lon)
Ls = np.array([s['L'] for s in steps])
zs = np.array([s['z'] for s in steps])
land_km, sea_km = float(Ls[land].sum()), float(Ls[~land].sum())
agree = float(((zs > 0) == land).mean())
print(f'boundary: {NS} steps, {Ls.sum():.1f} km; on land {land_km:.0f} km, underwater {sea_km:.0f} km; '
      f'LAND test agrees with PB2002 ELEVATION>0 for {agree*100:.1f}% of steps')

# ---------------------------------------------------------------- trenches (published deepest points) + ETOPO readouts
# box = [west, east, south, north] (west > east wraps the 180° line); the trench line = PB2002 SUB steps inside the box
TR = [
    dict(id='mariana', name='Mariana Trench', deep='Challenger Deep', d=10924, pm=15, lat=11.369, lon=142.587, box=[140, 149, 10.5, 24.5],
         src='Bongiovanni, Stewart & Jamieson (2022), Geoscience Data Journal 9, 108–123 (multibeam, Five Deeps Expedition); location as listed by BGS'),
    dict(id='tonga', name='Tonga Trench', deep='Horizon Deep', d=10816, pm=16, lat=-23.270, lon=-174.740, box=[-178, -171, -26, -14.5],
         src='Bongiovanni et al. (2022) (multibeam); location from Jamieson, Giles & Stewart (2024), Marine Geophysical Research 45:17'),
    dict(id='kermadec', name='Kermadec Trench', deep='Scholl Deep', d=10011, pm=None, lat=-31.935, lon=-177.317, box=[178, -174, -37.5, -26],
         src='2021 multibeam value (Caladan Oceanic, unpublished) as given by Jamieson, Giles & Stewart (2024); the regional grid in that paper gives about 10,106 m',
         loc_note='location of the regional-grid deepest point (the 10,011 m multibeam value has no published coordinates)'),
    dict(id='philippine', name='Philippine Trench', deep='deepest point', d=10025, pm=None, lat=10.336, lon=126.665, box=[124, 130, 5, 15],
         src='Jamieson & Stewart (2021), Hadal zones of the Northwest Pacific Ocean, Progress in Oceanography (GMRT regional grid)'),
    dict(id='kuril', name='Kuril–Kamchatka Trench', deep='deepest point', d=9604, pm=None, lat=45.164, lon=152.680, box=[143, 165, 40.5, 56.5],
         src='Dreutter et al. (2020) multibeam survey, as given by Jamieson & Stewart (2021)'),
    dict(id='izu', name='Izu–Bonin Trench', deep='deepest point', d=9990, pm=None, lat=29.057, lon=142.847, box=[138, 146, 24.5, 35.5],
         src='Jamieson & Stewart (2021): about 9,990 m (a 10,011 m cell at 29.220° N 142.774° E is flagged as possibly spurious)'),
    dict(id='newbritain', name='New Britain–Bougainville Trench', deep='deepest point', d=8921, pm=None, lat=-6.186, lon=153.597, box=[146, 157, -8.5, -3.5],
         src='multibeam (Caladan Oceanic, unpublished) as given by Jamieson, Giles & Stewart (2024)'),
    dict(id='puertorico', name='Puerto Rico Trench', deep='Brownson Deep', d=8378, pm=5, lat=19.712, lon=-67.311, box=[-71, -62.5, 18.5, 21], cls=['SUB', 'OCB', 'OTF'],
         src='Bongiovanni et al. (2022) (multibeam); location as listed by BGS'),
    dict(id='sandwich', name='South Sandwich Trench', deep='Meteor Deep', d=8265, pm=13, lat=-55.230, lon=-26.173, box=[-31, -22, -61.5, -54],
         src='Bongiovanni et al. (2022) (multibeam); location as relocated by the Five Deeps survey, from Jamieson, Stewart, Weston & Bongiovanni, Hadal fauna of the South Sandwich Trench (Deep-Sea Research II, author manuscript); the older published spot was 55.67° S 25.92° W (Allaby 2009)'),
    dict(id='factorian', name='South Sandwich Trench (south of 60° S)', deep='Factorian Deep', d=7432, pm=13, lat=-60.479, lon=-25.542, box=None, line='sandwich',
         src='Bongiovanni et al. (2022) (multibeam; 7,432 ± 13 m in its abstract): deepest point of the Southern Ocean, named Factorian Deep by the expedition; location as listed by BGS and by Jamieson et al. (Deep-Sea Research II)'),
    dict(id='atacama', name='Peru–Chile (Atacama) Trench', deep='unnamed deep north of Richards Deep', d=8069, pm=8, lat=None, lon=None, box=[-82, -69, -45, -3],
         src='Caladan Oceanic press release, 24 Jan 2022 (8,069 ± 8 m); no coordinates published there, so the dot marks the deepest ETOPO cell along the trench'),
    dict(id='japan', name='Japan Trench', deep='deepest point', d=8046, pm=None, lat=36.065, lon=142.725, box=[140, 146, 34, 41],
         src='Jamieson & Stewart (2021) (GMRT regional grid)'),
    dict(id='aleutian', name='Aleutian Trench', deep='deepest point', d=7834, pm=None, lat=None, lon=None, box=[164, -145, 49, 60],
         src='Jamieson & Stewart (2021), Table 1 (no coordinates given), so the dot marks the deepest ETOPO cell along the trench'),
    dict(id='ryukyu', name='Ryukyu Trench', deep='deepest point', d=7447, pm=None, lat=24.880, lon=128.076, box=[122, 133, 22, 31.5],
         src='Jamieson & Stewart (2021) (GMRT regional grid)'),
    dict(id='java', name='Sunda (Java) Trench', deep='unnamed deep', d=7187, pm=13, lat=-11.129, lon=114.942, box=[90, 122, -13, 16],
         src='Bongiovanni et al. (2022) (multibeam): deepest point of the Indian Ocean; location from Jamieson, Giles & Stewart (2024)'),
]


def in_box(lat, lon, b):
    w, e, s, n = b
    okl = (lat >= s) & (lat <= n)
    return okl & (((lon >= w) & (lon <= e)) if w <= e else ((lon >= w) | (lon <= e)))


cls = np.array([s['c'] for s in steps])
for t in TR:
    b = t['box'] if t['box'] else next(x for x in TR if x['id'] == t['line'])['box']
    t['steps'] = [int(i) for i in np.nonzero(in_box(mid_lat, mid_lon, b) & np.isin(cls, t.get('cls', ['SUB'])))[0]]
    t['line_cls'] = sorted(set(cls[t['steps']].tolist()))
    t['km'] = round(float(Ls[t['steps']].sum()))

# ETOPO 2022 (the app's own files): 0.25° base grid and 5' tiles
base = np.asarray(Image.open(os.path.join(ROOT, 'etopo2022-0p25.png')), np.int32)
Z25 = ((base[:720] << 8) | base[720:]) - 32768
T5 = {}


def tile(k):
    if k in T5:
        return T5[k]
    nm = f'{80 - 10 * (k // 36)}_{-180 + 10 * (k % 36)}.png'
    p = os.path.join(ROOT, 'tiles', 'etopo5', nm)
    if not os.path.exists(p):
        T5[k] = None
        return None
    a = np.asarray(Image.open(p).convert('RGBA'), np.int32) if Image.open(p).mode not in ('L',) else np.asarray(Image.open(p), np.int32)
    if a.ndim == 3:
        a = a[..., 0]
    T5[k] = ((a[:120] << 8) | a[120:]) - 32768
    return T5[k]


def z5(j, i):
    i %= 4320
    if j < 0 or j > 2159:
        return None
    t = tile((j // 120) * 36 + i // 120)
    if t is None:
        return None
    v = int(t[j % 120, i % 120])
    return None if v == -32768 else v


def deepest_near(lat, lon, rad_deg):
    """deepest 0.25° and 5' cells whose centers are within rad_deg (great-circle) of the point"""
    best25, best5 = None, None
    for j in range(max(0, int((90 - lat - rad_deg - 1) * 4)), min(720, int((90 - lat + rad_deg + 1) * 4))):
        cl = 90 - (j + .5) / 4
        for i in range(1440):
            co = -180 + (i + .5) / 4
            if gc_deg(lat, lon, cl, co) <= rad_deg and (best25 is None or Z25[j, i] < best25[0]):
                best25 = (int(Z25[j, i]), cl, co)
    for j in range(max(0, int((90 - lat - rad_deg - 1) * 12)), min(2160, int((90 - lat + rad_deg + 1) * 12))):
        cl = 90 - (j + .5) / 12
        dl = (rad_deg + 1) / max(0.05, math.cos(cl * D2R))
        i0, i1 = int((lon - dl + 180) * 12), int((lon + dl + 180) * 12) + 1
        for i in range(i0, i1):
            co = ((i + .5) / 12) % 360 - 180
            if gc_deg(lat, lon, cl, co) <= rad_deg:
                v = z5(j, i)
                if v is not None and (best5 is None or v < best5[0]):
                    best5 = (v, cl, co)
    return best25, best5


def gc_deg(a1, o1, a2, o2):
    c = math.sin(a1 * D2R) * math.sin(a2 * D2R) + math.cos(a1 * D2R) * math.cos(a2 * D2R) * math.cos((o1 - o2) * D2R)
    return math.acos(max(-1, min(1, c))) / D2R


for t in TR:
    if t['lat'] is None:  # no published coordinates: deepest 5' cell within 1° of the trench's SUB steps
        best = None
        for si in t['steps']:
            la, lo = mid_lat[si], mid_lon[si]
            _, b5 = deepest_near(la, lo, 1.0)
            if b5 and (best is None or b5[0] < best[0]):
                best = b5
        t['lat'], t['lon'] = round(best[1], 3), round(best[2], 3)
        t['loc_note'] = 'deepest ETOPO 5′ cell within 1° (69 mi) of the trench line'
        if t['id'] == 'atacama':
            t['loc_note'] = ('near Richards Deep (the deepest ETOPO 5′ cell along the trench); the 8,069 m point is 77 nmi (143 km) north of Richards Deep, '
                             'coordinates not published')
    b25, b5 = deepest_near(t['lat'], t['lon'], 0.25)
    t['etopo25'] = b25[0] if b25 else None
    t['etopo5'] = b5[0] if b5 else None
    t['etopo5_at'] = [round(b5[1], 3), round(b5[2], 3)] if b5 else None
    print(f"{t['name']:<38} published {t['d']:>6} m   ETOPO 0.25° {t['etopo25']}  5′ {t['etopo5']}  steps {len(t['steps'])}  {t['km']} km")

# ---------------------------------------------------------------- ridges and rifts (labels snapped to the nearest divergent step)
RG = [
    ('Mid-Atlantic Ridge', 'spreading ridge', 25, -45), ('Reykjanes Ridge', 'spreading ridge', 59, -31),
    ('Iceland', 'ridge on land (rift zone)', 64.6, -17.5), ('Gakkel Ridge', 'spreading ridge', 86, 40),
    ('East Pacific Rise', 'spreading ridge', -15, -112), ('Pacific–Antarctic Ridge', 'spreading ridge', -60, -150),
    ('Chile Rise', 'spreading ridge', -40, -92), ('Galápagos Rift', 'spreading ridge', 2, -95),
    ('Juan de Fuca Ridge', 'spreading ridge', 46, -129.5), ('Southwest Indian Ridge', 'spreading ridge', -38, 45),
    ('Southeast Indian Ridge', 'spreading ridge', -47, 100), ('Central Indian Ridge', 'spreading ridge', -12, 66),
    ('Carlsberg Ridge', 'spreading ridge', 5, 62), ('Gulf of Aden Ridge', 'spreading ridge', 13, 49),
    ('Red Sea Rift', 'spreading ridge', 20, 38.5), ('East African Rift', 'continental rift', -5, 36),
    ('Baikal Rift', 'continental rift', 52.5, 106.5),
]
div = np.isin(cls, ['OSR', 'CRB'])
ridges = []
for nm, ty, la, lo in RG:
    d = np.array([gc_deg(la, lo, mid_lat[i], mid_lon[i]) if div[i] else 999 for i in range(NS)])
    i = int(d.argmin())
    if d[i] * 111.2 > 900:
        print('ridge label too far from any divergent step:', nm, round(d[i] * 111.2))
        continue
    ridges.append(dict(name=nm, type=ty, lat=round(float(mid_lat[i]), 2), lon=round(float(mid_lon[i]), 2), step=i, cls=steps[i]['c'],
                       land=bool(land[i]), v=steps[i]['v'], vdiv=steps[i]['vdiv']))

# ---------------------------------------------------------------- plates (names; hand-placed label points, inside each plate)
PN = {f['properties']['Code']: f['properties']['PlateName'] for f in json.load(open(os.path.join(HERE, 'src', 'PB2002_plates.json')))['features']}
PL = [('PA', 5, -150), ('NA', 52, -100), ('SA', -15, -55), ('EU', 56, 60), ('AF', 5, 15), ('AN', -75, 60), ('IN', 8, 75), ('AU', -25, 133),
      ('NZ', -20, -92), ('CO', 8, -94), ('CA', 15, -76), ('PS', 18, 134), ('AR', 23, 45), ('SO', -12, 48), ('JF', 45.5, -127), ('SC', -57.5, -45)]
plates = [dict(code=c, name=PN[c], lat=la, lon=lo) for c, la, lo in PL]

# ---------------------------------------------------------------- GPS stations
gps = []
for ln in open(os.path.join(HERE, 'jpl_gnss_igs14.tsv')):
    if ln.startswith('#') or not ln.strip():
        continue
    s_, la, lo, vn, sn, ve, se = ln.split('\t')
    gps.append(dict(id=s_, lat=float(la), lon=float(lo), vn=float(vn), sn=float(sn), ve=float(ve), se=float(se)))

# ---------------------------------------------------------------- ring test ("iron rivers")
rng = np.random.default_rng(20261226)
P = xyz(vlat, vlon)
dkm = dist_to_steps_km(P)
dfl = dist_to_steps_flat_mi(vlat, vlon)
TH_KM = [100, 250, 500]
TH_MI = [round(k / KM_MI) for k in TH_KM]   # 62, 155, 311 mi
real_km = [int((dkm <= t).sum()) for t in TH_KM]
real_fl = [int((dfl <= t).sum()) for t in TH_MI]
NT = 200
sh_km, sh_fl = [], []
for k in range(NT):           # ring-shuffle: every volcano keeps its distance from the pole (its "ring"), longitude drawn at random
    lo = rng.uniform(-180, 180, NV)
    d1 = dist_to_steps_km(xyz(vlat, lo))
    d2 = dist_to_steps_flat_mi(vlat, lo)
    sh_km.append([int((d1 <= t).sum()) for t in TH_KM])
    sh_fl.append([int((d2 <= t).sum()) for t in TH_MI])
sh_km, sh_fl = np.array(sh_km), np.array(sh_fl)


def stats(a):
    return dict(mean=round(float(a.mean()), 1), sd=round(float(a.std(ddof=1)), 1), max=int(a.max()), min=int(a.min()))


ring_km = [stats(sh_km[:, i]) for i in range(len(TH_KM))]
ring_fl = [stats(sh_fl[:, i]) for i in range(len(TH_MI))]
print('within', TH_KM, 'km of a boundary: real', real_km, ' ring-shuffled mean', [r['mean'] for r in ring_km], 'sd', [r['sd'] for r in ring_km], 'max', [r['max'] for r in ring_km])
print('flat plane within', TH_MI, 'mi: real', real_fl, ' ring-shuffled mean', [r['mean'] for r in ring_fl], 'max', [r['max'] for r in ring_fl])

far = dkm > TH_KM[1]
far_by = {g: int((far & (np.array([v['sg'] for v in vol]) == g)).sum()) for g in ('subduction', 'intraplate', 'rift', 'unknown')}
ki = next(i for i, v in enumerate(vol) if v['name'] == 'Kilauea')
kil_km = round(float(dkm[ki]))
print('farther than', TH_KM[1], 'km from a boundary:', int(far.sum()), far_by, '; Kilauea', kil_km, 'km')
# histogram of flat-model distance from the pole and band x longitude table
rmi = (90 - vlat) * FE_MI
HB = 250
hist = np.bincount((rmi // HB).astype(int), minlength=int(180 * FE_MI // HB) + 1).tolist()
BAND = 1000
NB, NSEC = int(math.ceil(180 * FE_MI / BAND)), 12
tab = np.zeros((NB, NSEC), int)
for r_, lo in zip(rmi, vlon):
    tab[min(NB - 1, int(r_ // BAND)), int(((lo + 180) % 360) // 30)] += 1
bands = []
for b in range(NB):
    n = int(tab[b].sum())
    if n == 0:
        bands.append(dict(n=0))
        continue
    e = n / NSEC
    chi = float(((tab[b] - e) ** 2 / e).sum())
    top3 = int(np.sort(tab[b])[-3:].sum())
    empty = int((tab[b] == 0).sum())
    # Monte-Carlo p-value (the χ² table is weak when a band expects few volcanoes per column): n volcanoes dropped evenly at random into 12 columns
    sim = rng.multinomial(n, [1 / NSEC] * NSEC, size=20000)
    csim = ((sim - e) ** 2 / e).sum(1)
    pmc = float(((csim >= chi - 1e-9).sum() + 1) / (len(csim) + 1))
    bands.append(dict(n=n, chi=round(chi, 1), top3=top3, empty=empty, p=pmc, exp=round(e, 2)))
# trenches and ridges: orientation against the rings on the flat map (0° = along a ring, 90° = straight out from the pole)


def ring_angle(i):
    ax, ay, bx, by = FAx[i], FAy[i], FBx[i], FBy[i]
    mx, my = (ax + bx) / 2, (ay + by) / 2
    dx, dy = bx - ax, by - ay
    rr = math.hypot(mx, my)
    ll = math.hypot(dx, dy)
    if rr == 0 or ll == 0:
        return None
    c = abs((dx * mx + dy * my) / (ll * rr))      # |cos| between the step and the radius from the pole
    return 90 - math.acos(min(1, c)) / D2R        # angle away from the ring direction


ang = np.array([ring_angle(i) if ring_angle(i) is not None else np.nan for i in range(NS)])
srm = ((90 - mid_lat) * FE_MI)


def orient(mask):
    m_ = mask & ~np.isnan(ang)
    w = Ls[m_]
    a = ang[m_]
    return dict(km=round(float(w.sum())), mean=round(float((a * w).sum() / w.sum()), 1), near=round(float(w[a <= 15].sum() / w.sum() * 100), 1),
                radial=round(float(w[a >= 75].sum() / w.sum() * 100), 1))


ori = dict(sub=orient(cls == 'SUB'), div=orient(np.isin(cls, ['OSR', 'CRB'])), all=orient(np.ones(NS, bool)))
print('orientation vs rings (length-weighted):', ori)
for t in TR:
    rr = srm[t['steps']]
    t['r'] = [int(rr.min()), int(rr.max())] if len(rr) else None
rspan = []
# Mid-Atlantic Ridge: OSR steps of the EU-NA, AF-NA and AF-SA boundaries in the Atlantic (50° W to 5° E, south of 80° N); East Pacific Rise: PA-NZ and PA-CO OSR steps
mar = np.isin(np.array([s['pb'] for s in steps]), ['EU-NA', 'NA-EU', 'AF-NA', 'NA-AF', 'AF-SA', 'SA-AF']) & (cls == 'OSR') & (mid_lon > -50) & (mid_lon < 5) & (mid_lat < 80)
epr = np.isin(np.array([s['pb'] for s in steps]), ['PA-NZ', 'NZ-PA', 'PA-CO', 'CO-PA']) & (cls == 'OSR')
for nm, mk in [('Mid-Atlantic Ridge', mar), ('East Pacific Rise', epr)]:
    rr = srm[mk]
    rspan.append(dict(name=nm, km=round(float(Ls[mk].sum())), r=[int(rr.min()), int(rr.max())], lat=[round(float(mid_lat[mk].min()), 1), round(float(mid_lat[mk].max()), 1)]))
print('ridge radial spans:', rspan)
# trench/ridge length histogram by flat radius (same 1,000 mi bands)
lenband = dict(sub=[0] * NB, div=[0] * NB)
for i in range(NS):
    b = min(NB - 1, int(srm[i] // BAND))
    if cls[i] == 'SUB':
        lenband['sub'][b] += Ls[i]
    elif cls[i] in ('OSR', 'CRB'):
        lenband['div'][b] += Ls[i]
lenband = {k: [round(x) for x in v] for k, v in lenband.items()}

# ---------------------------------------------------------------- write
r2 = lambda x: round(x, 2)
out = dict(
    _source=dict(
        volcanoes='Global Volcanism Program, 2025. Volcanoes of the World (v. 5.3.4; 31 Dec 2025). Distributed by Smithsonian Institution, compiled by Venzke, E. '
                  'Basic List of Holocene Volcanoes, downloaded 22 Mar 2026 07:18 (copy: github.com/jwilleke/volcano-lists @063f6ad). https://volcano.si.edu',
        volcanoes_terms='GVP Terms of Use (volcano.si.edu/gvp_termsofuse.cfm, read 26 Dec 2026): GVP content is CC0 unless otherwise indicated; GVP asks for acknowledgment and a link to volcano.si.edu. A newer release (VOTW 5.4.1, 15 Nov 2026) exists; volcano.si.edu could not be reached from the build workspace, so this is the 5.3.4 list.',
        plates='Bird, P. (2003), An updated digital model of plate boundaries, G-cubed 4(3), 1027, doi:10.1029/2001GC000252 (PB2002_steps). '
               'GeoJSON by Hugo Ahlenius, Nordpil (github.com/fraxen/tectonicplates), Open Data Commons Attribution License 1.0.',
        gps='JPL GNSS station velocities, IGS14, epoch 2026-01-01, sideshow.jpl.nasa.gov/post/tables/table2.html (stored copy 2026-12-07).',
        land='the app\'s LAND polygons (Natural Earth 110 m)', etopo='the app\'s ETOPO 2022 grids (NOAA NCEI, public domain)',
        built_by='tools/volcanoes/build.py', inputs={'xls': sha(XLS), 'steps': sha(os.path.join(HERE, 'src', 'PB2002_steps.json'))}),
    types=TYPES, sets=SETS,
    # volcano rows: [number, name, country, lat, lon, elevation m, type index, last known eruption text, recency class, tectonic setting index]
    v=[[v['n'], v['name'], v['ctry'], v['lat'], v['lon'], v['el'], idx(TYPES, v['type']), v['le'], v['rc'], idx(SETS, v['ts'])] for v in vol],
    cls=CLS,
    # step rows: [lat1, lon1, lat2, lon2, class index, length km, model relative velocity mm/yr, plate pair, on land 0/1]
    s=[[r2(s['a'][0]), r2(s['a'][1]), r2(s['b'][0]), r2(s['b'][1]), CLS.index(s['c']), round(s['L'], 1), s['v'], s['pb'], int(land[i])] for i, s in enumerate(steps)],
    trenches=[{k: t[k] for k in ('id', 'name', 'deep', 'd', 'pm', 'lat', 'lon', 'src', 'etopo25', 'etopo5', 'etopo5_at', 'km', 'r', 'steps', 'line_cls') if k in t} | ({'loc_note': t['loc_note']} if 'loc_note' in t else {}) for t in TR],
    ridges=ridges, plates=plates, gps=gps,
    totals=dict(steps=NS, km=round(float(Ls.sum())), land_km=round(land_km), sea_km=round(sea_km), elev_agree=round(agree * 100, 1),
                by_kind={k: dict(land=round(float(Ls[land & np.isin(cls, [c for c in CLS if KIND[c] == k])].sum())),
                                 sea=round(float(Ls[~land & np.isin(cls, [c for c in CLS if KIND[c] == k])].sum()))) for k in ('convergent', 'divergent', 'transform')}),
    ring=dict(n=NV, th_km=TH_KM, th_mi=TH_MI, real_km=real_km, real_fl=real_fl, ring_km=ring_km, ring_fl=ring_fl, trials=NT, seed=20261226,
              hist_bin_mi=HB, hist=hist, far=dict(n=int(far.sum()), by=far_by), kilauea_km=kil_km, mc_trials=20000, band_mi=BAND, table=tab.tolist(), bands=bands, orient=ori, ridge_spans=rspan, lenband=lenband),
)
json.dump(out, open(os.path.join(ROOT, 'data', 'volcanoes.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('wrote data/volcanoes.json', os.path.getsize(os.path.join(ROOT, 'data', 'volcanoes.json')), 'bytes;', NV, 'volcanoes')
