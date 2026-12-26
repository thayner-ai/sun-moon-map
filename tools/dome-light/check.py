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
check("Sun / full Moon 10^((26.832-12.74)/2.5)", 10 ** ((26.832 - 12.74) / 2.5), 433311, 1)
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
 globe:L.scoreGlobe(A),
 low:(()=>{const M={...L.defaults(),kind:'black',...L.blackDefaults(),bLE:'low'};const g=L.lunarFlat(A,M),r=L.lunarCheck(A,M);return {Mp:g.Mp,o:L.LE26.obs.map(q=>L.feXY(q.lat,q.lon)),ratio:r.detail.ratio,near:L.lunarCheck(A,{...M,bLE:'near'}).detail.ratioP}})(),
 img:(()=>{const M={...L.defaults(),kind:'refl',...L.reflDefaults('apex')},s=L.subsolar(A,new Date(Date.UTC(2025,11,21,12))),G=L.reflGeom(M),S=L.reflSource(M,s),O=L.obs3(40.7128,-74.006),im=L.reflImages(M,S,O,G)[0];return {S,O,P:im.P,a:G.a,c:G.c}})(),
 dark:(()=>{const s=L.subsolar(A,new Date(Date.UTC(2027,5,21,12))),M={bR:8050};return {s,iou:L.dayNight(A,{...L.defaults(),kind:'black',...L.blackDefaults(),bR:8050},Date.UTC(2027,5,21,12),40).iou}})()};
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
# ---- Reflected Sun and Black sun (added 2026-12-26)
print("-- lunar eclipse Mar 3, 2026 (NASA/Espenak numbers)")
sdm = (15 + 37.0 / 60) / 60
kU, kP = 0.7018 / sdm, 1.2396 / sdm
check("umbra in Moon radii 0.7018 / 0.26028", kU, 2.6963, 0.0005)
check("penumbra in Moon radii 1.2396 / 0.26028", kP, 4.7625, 0.0005)
check("Moon's closest approach 2.696 + 1 - 2 x 1.15263 (Moon radii)", kU + 1 - 2 * 1.15263, 1.3911, 0.0005)
def tdut(t, dt=72.1):
    h, m, x = map(float, t.split(':')); v = h * 3600 + m * 60 + x - dt
    return f"{int(v // 3600):02d}:{int(v % 3600 // 60):02d}:{round(v % 60):02.0f}"
for td, ut in [("09:50:48.7", "09:49:37"), ("11:05:06.5", "11:03:54"), ("12:04:04.7", "12:02:53"), ("13:18:38.0", "13:17:26")]:
    got = tdut(td); fails += 0 if got == ut else 1; print(f"{'ok  ' if got == ut else 'FAIL'} TD {td} - 72.1 s = {got} (page {ut})")
# shadow object on the Sun-Moon line, flat Sun and Moon both 32 mi wide: umbra r_u = r_b + (r_b - r_s) k, penumbra r_p = r_b + (r_s + r_b) k, k = d2/d1
rs = rm = 16.0; ru = kU * rm; rp_t = kP * rm
k = 0.95 / 0.05; rb = (ru + rs * k) / (1 + k); rp = rb + (rs + rb) * k
print(f"   close to the Sun (5%): k = {k:.3f}, body radius {rb:.2f} mi, penumbra {rp:.1f} mi = {rp / rm:.2f} Moon radii")
check("near: penumbra in Moon radii", rp / rm, 40.70, 0.01)
kf = (rp_t - ru) / (2 * rs); qf = 1 / (1 + kf); rbf = (ru + rs * kf) / (1 + kf)
check("fit: k = (4.762 - 2.696) x 16 / 32", kf, 1.0331, 0.0005)
check("fit: body radius", rbf, 29.33, 0.02)
check("fit: puts it this fraction of the way from the Sun", qf, 0.4919, 0.0005)
print("-- Aug 2, 2027: body under the Sun sized to the disk path width W at Luxor: D = (W + 32 k) / (1 + k), k = h / (H - h)")
check("W = 177 mi, h = 1,500, H = 3,000", (177 + 32 * 1.0) / 2, 104.5, 0.01)
g = res['globe']
print('-- globe column:', {k: (v['s'], v['v']) for k, v in g.items()})
print("-- Rowbotham's low body: one body in front of the Moon for Price, Utah and Ho Chi Minh City at once")
lw = res['low']; h, H = 1000.0, 3000.0; f = h / H; Mp = lw['Mp']
P = [[o[0] * (1 - f) + Mp[0] * f, o[1] * (1 - f) + Mp[1] * f] for o in lw['o']]
sep = math.dist(P[0], P[1]); ratio = 1 + sep / (2 * 16 * f)
print(f"   sight lines {sep:,.0f} mi apart at {h:,.0f} mi up -> edge radius {ratio:.1f} Moon radii")
check("low body edge radius (hand vs page)", res['low']['ratio'], ratio, 1e-6)
check("near penumbra (hand vs page)", res['low']['near'], rp / rm, 1e-6)
print("-- a Reflected Sun image: law of reflection at the found dome point (New York, Dec 21 2025 12:00 UT)")
im = res['img']; Pp, Sv, Ov, aa, cc = im['P'], im['S'], im['O'], im['a'], im['c']
nn = [Pp[0] / aa ** 2, Pp[1] / aa ** 2, Pp[2] / cc ** 2]; ln = math.sqrt(sum(x * x for x in nn)); nn = [-x / ln for x in nn]  # inward
u = [Sv[i] - Pp[i] for i in range(3)]; lu = math.sqrt(sum(x * x for x in u)); u = [x / lu for x in u]
w = [Ov[i] - Pp[i] for i in range(3)]; lw_ = math.sqrt(sum(x * x for x in w)); w = [x / lw_ for x in w]
ai = math.acos(sum(u[i] * nn[i] for i in range(3))) / D; ao = math.acos(sum(w[i] * nn[i] for i in range(3))) / D
cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
print(f"   incidence {ai:.6f} deg, reflection {ao:.6f} deg")
check("angle in = angle out", ai - ao, 0, 1e-4)
check("normal lies in the plane of the two rays", sum(cr[i] * nn[i] for i in range(3)) / math.sqrt(sum(x * x for x in cr)), 0, 1e-4)
print("-- black sun dark circle vs the globe night, Jun 21 2027 12:00 UT, by hand on a 40 x 40 grid")
sv = res['dark']['s']; sd = sv['lat']; sl = sv['lon']; aq = (-sd, ((sl + 360) % 360) - 180)
def fe(lat, lon):
    r = (90 - lat) * MI; return r * math.sin(lon * D), r * math.cos(lon * D)
qx, qy = fe(*aq); both = either = 0
for j in range(40):
    for i in range(40):
        x = -RIM + (i + 0.5) * 2 * RIM / 40; y = -RIM + (j + 0.5) * 2 * RIM / 40; r = math.hypot(x, y)
        if r >= RIM: continue
        la = 90 - r / MI; lo = math.atan2(x, y) / D
        gn = math.sin(la * D) * math.sin(sd * D) + math.cos(la * D) * math.cos(sd * D) * math.cos((lo - sl) * D) < math.sin(-0.833 * D)
        m = math.hypot(x - qx, y - qy) <= 8050
        both += gn and m; either += gn or m
print(f"   overlap {both} / {either} = {both / either:.4f}")
check("dark-circle overlap (hand vs page)", res['dark']['iou'], both / either, 1e-9)
check("globe scores 9 Match on T1-T9", sum(1 for k, v in g.items() if v['s'] == 'ok' and k != 'T10'), 9, 0)
print('FAILS:', fails); sys.exit(1 if fails else 0)
