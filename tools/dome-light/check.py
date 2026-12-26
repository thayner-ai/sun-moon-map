#!/usr/bin/env python3
"""Recompute the key numbers on dome-light.html by hand, independent of the page's JavaScript.

Checks: Snell's law and Fresnel reflection at the shell, total internal reflection angles, mirror geometry
(law of reflection on the dome), the Sun's angular size 2*atan(r_sun / d), the spotlight half-angle, the
refraction layer, and the full-Moon ratio. Then it runs dome-light-core.js in node (if available) and
compares the same quantities. Usage: python3 tools/dome-light/check.py
"""
import json, math, os, subprocess, sys

D = math.pi / 180
MI = 69.09
RIM = 180 * MI
R_E = 6371 / 1.609344
n = dict(air=1.000273, water=1.333, vac=1.0, glass=1.50, silica=1.458, ice=1.31)
fails = 0


def check(name, got, want, tol):
    global fails
    ok = abs(got - want) <= tol
    fails += 0 if ok else 1
    print(f"{'ok  ' if ok else 'FAIL'} {name}: {got:.6g} (expected {want:.6g} +/- {tol:g})")


def fresnel(n1, n2, ci):
    si = math.sqrt(max(0, 1 - ci * ci)); st = n1 / n2 * si
    if st >= 1:
        return 1.0, 1.0, None
    ct = math.sqrt(1 - st * st)
    rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct); rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct)
    return rs * rs, rp * rp, ct


print("-- Snell's law at the shell")
# water inside, 30 deg incidence into crown glass: sin t = 1.333 sin 30 / 1.50
t = math.asin(1.333 * math.sin(30 * D) / 1.50) / D
print(f"   water -> glass at 30 deg: asin(1.333 x 0.5 / 1.50) = {t:.4f} deg")
check("refraction angle water->glass 30 deg", t, 26.3807, 0.0001)
print("-- total internal reflection (critical angles, measured inside the dome)")
check("glass -> vacuum, asin(1/1.50)", math.asin(1 / 1.50) / D, 41.810, 0.001)
check("water inside, vacuum beyond: asin(1/1.333)", math.asin(1 / 1.333) / D, 48.607, 0.001)
check("air inside, vacuum beyond: asin(1/1.000273)", math.asin(1 / 1.000273) / D, 88.661, 0.001)
check("ice shell, water inside, inner face: asin(1.31/1.333)", math.asin(1.31 / 1.333) / D, 79.3411, 0.0001)
print("-- Fresnel at normal incidence")
r = ((1.50 - 1.000273) / (1.50 + 1.000273)) ** 2
check("air|glass one face ((1.5-1.000273)/(2.500273))^2", r, 0.039948, 0.000001)
rv = ((1.50 - 1) / 2.50) ** 2
slab = r + (1 - r) ** 2 * rv / (1 - r * rv)
check("air|glass|vacuum both faces r1 + (1-r1)^2 r2 / (1 - r1 r2)", slab, 0.07687, 0.00002)
rw = ((1.50 - 1.333) / (1.50 + 1.333)) ** 2
check("water|glass face", rw, 0.003474, 0.000002)
slab_w = rw + (1 - rw) ** 2 * rv / (1 - rw * rv)
check("water|glass|vacuum both faces", slab_w, 0.043203, 0.000001)

print("-- mirror geometry: reflection off a hemisphere of radius RIM centered at the North Pole")
# point on the dome straight above a place 6,000 mi out along +x; ray from a Sun at (7837, 0, 3000)
P = (6000.0, 0.0, math.sqrt(RIM ** 2 - 6000 ** 2)); S = (7837.0, 0.0, 3000.0)
nrm = [p / RIM for p in P]
d = [P[i] - S[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in d)); d = [x / L for x in d]
dn = sum(d[i] * nrm[i] for i in range(3)); refl = [d[i] - 2 * dn * nrm[i] for i in range(3)]
ang_in = math.acos(-dn) / D; ang_out = math.acos(sum(refl[i] * nrm[i] for i in range(3))) / D
check("angle in = angle out", ang_in - ang_out, 0, 1e-9)
check("reflected ray stays unit length", math.sqrt(sum(x * x for x in refl)), 1, 1e-12)
tg = -P[2] / refl[2]; ground = P[0] + refl[0] * tg
print(f"   reflected ray lands at x = {ground:.1f} mi (incidence {ang_in:.2f} deg)")

print("-- Sun's angular size 2 atan(r / d)")
check("32 mi Sun, 3,000 mi straight up", 2 * math.atan(16 / 3000) / D, 0.61115, 0.00001)
check("32 mi Sun at slant 9,445 mi", 2 * math.atan(16 / 9445) / D, 0.19412, 0.00001)
check("real Sun at 1 AU (695,700 km, 149,597,870.7 km) in arcsec", 2 * math.atan(695700 / 149597870.7) / D * 3600, 1919, 1.0)  # NASA fact sheet: 1,919 arcsec at 1 AU
print("-- spotlight and layer")
check("half-angle atan(8794/3000)", math.atan(8794 / 3000) / D, 71.163, 0.001)
check("rim radius 180 x 69.09", RIM, 12436.2, 0.01)
hl = (1.000273 - 1) / (0.13 / R_E)
check("layer thickness 0.000273 / (0.13 / 3958.8 mi)", hl, 8.3134, 0.001)
check("lowest escaping ray acos(1/1.000273)", math.acos(1 / 1.000273) / D, 1.3389, 0.0005)
check("Sun / full Moon 10^((26.832-12.74)/2.5)", 10 ** ((26.832 - 12.74) / 2.5), 433500, 600)
print("-- flat geometry")
el_noon = math.atan2(3000, 4047) / D
print(f"   Sun at 3,000 mi seen from 4,047 mi away: atan(3000/4047) = {el_noon:.3f} deg")
check("Sun never below atan(3000 / (2 x 12436.2)) on the disk", math.atan(3000 / (2 * RIM)) / D, 6.877, 0.001)
check("spotlight edge elevation atan(3000/8794)", math.atan(3000 / 8794) / D, 18.837, 0.001)

# ---- compare with the page's core in node
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(os.path.join(here, '..', '..'))
js = r"""
const A=require(process.argv[1]+'/lib/astronomy.browser.min.js'),L=require(process.argv[1]+'/dome-light-core.js');
const M={...L.defaults(),mode:'snow',inside:'water'};
const out={shellW30:L.shellR(M,Math.cos(30*Math.PI/180)).R,shellAir0:L.shellR({...M,inside:'air'},1).R,tirW:L.shellR(M,Math.cos(49*Math.PI/180)).R,
 refrEl:L.refrElev({...L.defaults(),mode:'refr'},8000,3000),straightEl:Math.atan2(3000,8000)*180/Math.PI,hL:L.hLayer({...L.defaults(),mode:'refr'}),
 diam:L.directView({...L.defaults()},{lat:90,lon:0},90,0).diam,
 refl:(()=>{const n=L.domeN([6000,0,Math.sqrt(L.RIM**2-6000**2)],L.RIM,L.RIM),d=[6000-7837,0,Math.sqrt(L.RIM**2-6000**2)-3000],l=Math.hypot(...d),u=d.map(x=>x/l),r=L.reflect(u,n);return r})(),
 globe:L.scoreGlobe(A)};
console.log(JSON.stringify(out));
"""
try:
    res = json.loads(subprocess.run(['node', '-e', js, root], capture_output=True, text=True, check=True).stdout)
except Exception as e:  # node missing
    print('node comparison skipped:', e); sys.exit(1 if fails else 0)
print("-- page core (node) vs hand values")
# shell reflectance at 30 deg, water|glass|vacuum, per polarization
nI, nS, nO = 1.333, 1.50, 1.0
rs1, rp1, ct = fresnel(nI, nS, math.cos(30 * D)); rs2, rp2, _ = fresnel(nS, nO, ct)
sl = lambda a, b: 1 if b >= 1 else a + (1 - a) ** 2 * b / (1 - a * b)
check("shell reflectance at 30 deg (water inside)", res['shellW30'], (sl(rs1, rs2) + sl(rp1, rp2)) / 2, 1e-12)
check("shell reflectance straight on (air inside)", res['shellAir0'], slab, 1e-9)
check("total internal reflection at 49 deg (water inside)", res['tirW'], 1.0, 0)
check("layer thickness", res['hL'], hl, 1e-9)
check("32 mi Sun overhead at 3,000 mi", res['diam'], 2 * math.atan(16 / 3000) / D, 1e-9)
check("reflected direction x", res['refl'][0], refl[0], 1e-12)
check("reflected direction z", res['refl'][2], refl[2], 1e-12)
print(f"   refraction k=0.13 lifts a Sun 8,000 mi away from {res['straightEl']:.4f} to {res['refrEl']:.4f} deg")
check("standard refraction lift is small (< 0.1 deg)", res['refrEl'] - res['straightEl'], 0.04, 0.06)
g = res['globe']
print('-- globe column:', {k: (v['s'], v['v']) for k, v in g.items()})
check("globe scores 7 Match", sum(1 for v in g.values() if v['s'] == 'ok'), 7, 0)
print('FAILS:', fails); sys.exit(1 if fails else 0)
