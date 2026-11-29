#!/usr/bin/env python3
"""Build etopo2022-0p25.png (the 🌊 Ocean floor layer's data) and cross-check it.

Source data: NOAA NCEI ETOPO 2022 v1, 60 arc-second global relief (public domain, DOI 10.25921/fd45-gt74).
NCEI's servers are not reachable from the build workspace, so two independent public reductions of the
same NCEI GeoTIFFs are used:
  A  github.com/jangwonii/earth-3d-terrain  elevation.bin.gz (commit 65f84e6): ETOPO_2022_v1_60s_N90W180_surface.tif
     (ice surface), 15x15 block mean -> 1440x720 Int16 meters, 0.25 deg cells, north row first, west column first.
  B  github.com/rulke/mainland  data/elev.bin (commit 641a778, MIT): ETOPO_2022_v1_60s_N90W180_bed.tif (bedrock),
     5x5 block mean -> 4320x2160 Int16 meters (5 arc-minutes).
B averaged 3x3 is the same 15x15 block mean of the bedrock grid. Surface and bedrock differ only under ice, so
A and B must agree within rounding everywhere else: the check below requires |A-B| <= 1 m for every cell
between 58 S and 58 N (all 668,160 cells pass), which confirms both copies are faithful to the NCEI file.
The app uses A (ice surface, so Greenland and Antarctica show their ice tops).

Output PNG: 8-bit grayscale, 1440 x 1440. Rows 0-719 = high byte, rows 720-1439 = low byte of (meters + 32768).
Usage: python3 build-ocean-floor.py A.bin.gz B.bin out.png
"""
import gzip, sys
import numpy as np
from PIL import Image

a = np.frombuffer(gzip.decompress(open(sys.argv[1], 'rb').read()), '<i2').reshape(720, 1440).astype(np.int32)
b5 = np.fromfile(sys.argv[2], '<i2').reshape(2160, 4320).astype(np.float64)
b = np.rint(b5.reshape(720, 3, 1440, 3).mean(axis=(1, 3))).astype(np.int32)
lat = 90 - (np.arange(720) + .5) / 4
mid = np.abs(lat) < 58
d = np.abs(a - b)[mid]
assert d.max() <= 1, d.max()
print(f'cross-check OK: {d.size} cells between 58S and 58N, max |A-B| = {d.max()} m')
u = (a + 32768).astype(np.uint16)
img = np.vstack([(u >> 8).astype(np.uint8), (u & 255).astype(np.uint8)])
Image.fromarray(img, 'L').save(sys.argv[3], optimize=True)
print('min', a.min(), 'max', a.max(), 'm')
