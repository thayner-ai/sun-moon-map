#!/usr/bin/env python3
"""Build data/lightning-lisotd.json for the Schumann resonance layer (index.html, plugin 75-schumann.js).

Input: NASA LIS/OTD 0.5 Degree High Resolution Full Climatology (HRFC), LISOTD_HRFC_V2.3.2015.nc
  (Cecil, D. J., 2015: LIS/OTD Gridded Lightning Climatology Data Collection, Version 2.3.2015.
   NASA GHRC DAAC, doi:10.5067/LIS/LIS-OTD/DATA311. NASA data: no use restrictions.)
  The copy used was fetched from a public GitHub course repository (bausteine-der-datenanalyse/
  m-einlesen-strukturierter-datensaetze, skript/01-daten/), because GHRC is not reachable from the build machine;
  its HRFC_COM_FR / HRFC_AREA variables match the published 46 fl/s total; not checked byte-for-byte against GHRC (that copy only adds one extra variable).
Land mask: the app's own LAND polygons (Natural Earth 110 m), read from index.html.

Output (2.5 degree cells, 144 x 72, row 0 = 90N..87.5N, column 0 = 180W..177.5W):
  land[k], ocean[k]: annual-mean flash rate in the cell over land / over water, in units of 1e-5 flashes per second
  (sum of the 0.5 degree HRFC cells, classified by their center point).
Usage: python3 -I tools/schumann/build-lightning.py LISOTD_HRFC_V2.3.2015.nc index.html data/lightning-lisotd.json
"""
import sys, json, re
import numpy as np, h5py
from matplotlib.path import Path

nc, html, out = sys.argv[1:4]
f = h5py.File(nc, 'r')
FR = np.array(f['HRFC_COM_FR'], dtype=np.float64)   # flashes / km^2 / yr, (360 lat, 720 lon)
AR = np.array(f['HRFC_AREA'], dtype=np.float64)     # km^2
lat = np.array(f['Latitude'], dtype=np.float64); lon = np.array(f['Longitude'], dtype=np.float64)
YEAR_S = 365.25 * 86400
rate = FR * AR / YEAR_S                              # flashes / s per 0.5 deg cell
print('lat', lat[0], lat[-1], 'lon', lon[0], lon[-1])
print('global total (fl/s): %.2f' % rate.sum())

src = open(html, encoding='utf-8').read()
m = re.search(r'^const LAND=(\[.*?\]);$', src, re.M)
LAND = json.loads(m.group(1))
LL = np.array(np.meshgrid(lon, lat)).reshape(2, -1).T   # (lon, lat) pairs, row-major over (lat, lon)
inside = np.zeros(len(LL), bool)
for ring in LAND:
    a = np.array(ring).reshape(-1, 2)
    bb = (LL[:, 0] >= a[:, 0].min()) & (LL[:, 0] <= a[:, 0].max()) & (LL[:, 1] >= a[:, 1].min()) & (LL[:, 1] <= a[:, 1].max())
    if not bb.any(): continue
    hit = Path(a).contains_points(LL[bb])
    idx = np.where(bb)[0]
    inside[idx[hit]] ^= True                          # even-odd, same rule as the app's pip()
land = inside.reshape(len(lat), len(lon))
print('land share of flashes: %.3f' % (rate[land].sum() / rate.sum()))

# to 2.5 deg, north row first
order = np.argsort(-lat); rate = rate[order]; land = land[order]; AR = AR[order]
lonorder = np.argsort(lon); rate = rate[:, lonorder]; land = land[:, lonorder]; AR = AR[:, lonorder]
def agg(a): return a.reshape(72, 5, 144, 5).sum(axis=(1, 3))
L = agg(np.where(land, rate, 0)); O = agg(np.where(land, 0, rate)); A = agg(AR)
S = 1e5
res = {
  'about': 'Annual-mean lightning flash rate per 2.5 degree cell (land and water separately), from NASA LIS/OTD HRFC V2.3.2015 (Cecil 2015, doi:10.5067/LIS/LIS-OTD/DATA311; NASA data, no use restrictions). Built by tools/schumann/build-lightning.py.',
  'units': 'land, ocean: 1e-5 flashes per second per cell',
  'grid': {'d': 2.5, 'nlon': 144, 'nlat': 72, 'north': 90, 'west': -180},
  'total_fl_s': round(float(rate.sum()), 3),
  'land': [int(round(v)) for v in (L * S).ravel()],
  'ocean': [int(round(v)) for v in (O * S).ravel()],
}
json.dump(res, open(out, 'w'), separators=(',', ':'))
print('cells with land flashes', int((L > 0).sum()), 'max cell fl/s %.4f' % (L + O).max(), 'written', out)
