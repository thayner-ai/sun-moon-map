#!/usr/bin/env python3
"""Build tiles/etopo5/*.png (the 🌊 Ocean floor layer's zoom-in detail) and check them against etopo2022-0p25.png.

Source data: NOAA NCEI ETOPO 2022 v1, 60 arc-second global relief (public domain, DOI 10.25921/fd45-gt74).
NCEI's servers are not reachable from the build workspace; the 5 arc-minute grid comes from a public reduction:
  B  github.com/rulke/mainland  data/elev.bin (commit 641a778, git blob ce06d43, MIT): ETOPO_2022_v1_60s_N90W180_bed.tif
     (bedrock), 5x5 block mean -> 4320 x 2160 Int16 meters, 5' cells (about 6 mi), north row first, west column first.
The base layer (etopo2022-0p25.png, tools/build-ocean-floor.py) is the ICE SURFACE grid from
  A  github.com/jangwonii/earth-3d-terrain  elevation.bin.gz (commit 65f84e6): 60 s surface, 15x15 block mean (0.25 deg).
No 5' copy of the surface grid was found (jangwonii only ships the 0.25 deg file), so the tiles use bedrock, and only where
bedrock equals surface: a 5' cell gets a value only if its 0.25 deg parent block of B (3x3 mean) is within 1 m of the base
(surface >= bedrock everywhere, so an equal block mean means no ice thicker than rounding anywhere in the block). Cells under
ice (Greenland, Antarctica, ice caps, ice shelves) are stored as the "no detail" code 0 and the app keeps the base there.

Check: every tile is decoded back from its PNG; for every 0.25 deg block that has detail, the 3x3 mean of the tile cells must
match etopo2022-0p25.png within 1 m (rounding). Independent of the ice mask: between 58 S and 58 N, B averaged 3x3 matches the
base within 1 m in every block (same check as build-ocean-floor.py).

Tiles: 10 x 10 deg, 120 x 120 cells, named {south}_{west}.png (e.g. 10_140.png covers 10-20 N, 140-150 E; -40_-180.png covers
40-30 S, 180-170 W). PNG: 8-bit grayscale 120 x 240; rows 0-119 = high byte, rows 120-239 = low byte of (meters + 32768),
north row first; value 0 (meters -32768) = no detail here (ice), use the base. Tiles with no detail at all are not written.
Usage: python3 build-ocean-tiles.py B_elev.bin etopo2022-0p25.png outdir
"""
import os, sys
import numpy as np
from PIL import Image

b5 = np.fromfile(sys.argv[1], '<i2').reshape(2160, 4320).astype(np.int32)
bi = np.asarray(Image.open(sys.argv[2])).astype(np.int32)
base = ((bi[:720] << 8) | bi[720:]) - 32768                                   # 720 x 1440 meters, ice surface
out = sys.argv[3]; os.makedirs(out, exist_ok=True)

par = np.rint(b5.reshape(720, 3, 1440, 3).mean(axis=(1, 3))).astype(np.int32)  # B at 0.25 deg
lat = 90 - (np.arange(720) + .5) / 4
d = np.abs(par - base)
assert d[np.abs(lat) < 58].max() <= 1, d[np.abs(lat) < 58].max()
print(f'independent check 58S-58N: max |B3x3 - base| = {d[np.abs(lat) < 58].max()} m over {(np.abs(lat) < 58).sum() * 1440} blocks')
ok = d <= 1                                                                   # 0.25 deg blocks with no ice
print(f'blocks with detail: {ok.sum()} of {ok.size} ({100 * ok.mean():.2f}%); ice blocks kept on base: {(~ok).sum()}')
mask5 = np.repeat(np.repeat(ok, 3, 0), 3, 1)
u = np.where(mask5, b5 + 32768, 0).astype(np.uint16)

n = tot = 0; sizes = []; idx = []
for tj in range(18):           # tile rows, north first
    for ti in range(36):
        s, w = 80 - 10 * tj, -180 + 10 * ti
        t = u[tj * 120:(tj + 1) * 120, ti * 120:(ti + 1) * 120]
        if not t.any(): continue
        img = np.vstack([(t >> 8).astype(np.uint8), (t & 255).astype(np.uint8)])
        fn = os.path.join(out, f'{s}_{w}.png'); Image.fromarray(img, 'L').save(fn, optimize=True)
        # round trip + check vs base
        r = np.asarray(Image.open(fn)).astype(np.int32); v = (r[:120] << 8) | r[120:]
        assert (v == t).all()
        m = (v - 32768).reshape(40, 3, 40, 3).mean(axis=(1, 3)); k = v.reshape(40, 3, 40, 3).min(axis=(1, 3)) > 0
        bb = base[tj * 40:(tj + 1) * 40, ti * 40:(ti + 1) * 40]
        assert (np.abs(np.rint(m) - bb)[k] <= 1).all(), fn
        sz = os.path.getsize(fn); sizes.append(sz); tot += sz; n += 1; idx.append(f'{s}_{w}')
print(f'tiles written: {n} of 648, total {tot} bytes ({tot / 1e6:.2f} MB), per tile min {min(sizes)} / median {int(np.median(sizes))} / max {max(sizes)} bytes')
print('all tiles round-trip exactly; every detail block matches the base within 1 m')
miss = [f'{80 - 10 * j}_{-180 + 10 * i}' for j in range(18) for i in range(36) if f'{80 - 10 * j}_{-180 + 10 * i}' not in idx]
print(f'not written ({len(miss)}, all ice; paste into NOTILE in 50-ocean.js):', ' '.join(miss))
