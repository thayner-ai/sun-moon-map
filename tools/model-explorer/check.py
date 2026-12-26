#!/usr/bin/env python3
"""Independent recomputation of the Model Explorer's key numbers, compared with
(1) the values printed on the pages already live (evidence.html, alt-maps.html, earth-generator.html, index.html) and
(2) what model-explorer.js computes (run through node).
Run: python3 tools/model-explorer/check.py   (needs numpy + scipy + node). Exit code 1 on any failure."""
import json, math, os, subprocess, sys
import numpy as np
from scipy.special import ellipk, ellipe, jn_zeros

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = math.pi / 180
R_KM, R_MI, FE, KM_MI = 6371.0, 3958.8, 69.09, 0.621371
fails = 0
def chk(name, got, want, tol):
    global fails
    ok = abs(got - want) <= tol
    fails += 0 if ok else 1
    print(f"{'ok ' if ok else 'FAIL'} {name:58s} {got:.6g}  (page {want}, tol {tol})")

# ---- JS side: run model-explorer.js in node and collect the same numbers
js = r"""
const X=require(process.argv[1]);const o={};
const SYD=[-33.9461,151.1772],SCL=[-33.393,-70.7858],LHR=[51.47,-0.4543];
o.flat_syd_scl=X.RULER.flat(SYD,SCL).mi;o.gc_syd_scl=X.RULER.gc(SYD,SCL).mi;o.sheet_syd_scl=X.RULER.sheet(SYD,SCL).mi;o.rings_syd_scl=X.RULER.rings(SYD,SCL).mi;
o.sheet_eq_r=X.sR(0);o.sheet_eq_m=X.mR(X.sR(0));o.sheet_lon_r=X.sR(51.5);o.sheet_lon_m=X.mR(X.sR(51.5));
o.t_eq=X.tR(X.aR(0));o.t_34=X.tR(X.aR(-34));o.t_60=X.tR(X.aR(-60));
o.alpha=X.ALPHA_LS;o.fe_sun=X.FE_SUN;o.fe_rise=X.FE_RISE;o.rim=X.RIM;
o.ring_boulder=X.ringDip(5200,1300,(90-40.14)*69.09);
o.pot=[0,2000,4000,6000,8000,10000,12000].map(r=>X.potField({a1:3500,a2:6500,d:600,pol:1},r).dip);
o.dip_boulder=X.dipoleDip(40.14,-105.233);
o.emf=X.faradayEMF(7.2921e-5,50e-6,X.RIM*1609.344);
o.circ=[60,30,0,-30,-60].map(l=>[X.circleMi(X.byId.globe,l).mi,X.circleMi(X.byId.flatpole,l).mi,X.circleMi(X.byId.rings,l).mi]);
console.log(JSON.stringify(o));"""
J = json.loads(subprocess.run(["node", "-e", js, os.path.join(ROOT, "model-explorer.js")], capture_output=True, text=True, check=True).stdout)

print("-- flat pole map (evidence.html, index.html)")
chk("equator ring 90 x 69.09 x sqrt2 = light reach (8,794 mi)", 90 * FE * math.sqrt(2), 8794, 0.5)
chk("JS FE_SUN", J["fe_sun"], 8794, 0)
chk("sunrise line 8,794 + 0.833 x 69.09 (8,852 mi)", J["fe_rise"], 8852, 0.5)
chk("rim 180 x 69.09 (12,436.2 mi)", J["rim"], 12436.2, 0.01)
def flat(a, b):
    r1, r2 = (90 - a[0]) * FE, (90 - b[0]) * FE
    return math.sqrt(r1 * r1 + r2 * r2 - 2 * r1 * r2 * math.cos((a[1] - b[1]) * D))
SYD, SCL = (-33.9461, 151.1772), (-33.393, -70.7858)
chk("SYD-SCL straight across the disk (Evidence T4: 15,956 mi)", flat(SYD, SCL), 15956, 1)
chk("  JS ruler", J["flat_syd_scl"], 15956, 1)
gc = R_MI * math.acos(math.sin(SYD[0]*D)*math.sin(SCL[0]*D) + math.cos(SYD[0]*D)*math.cos(SCL[0]*D)*math.cos((SYD[1]-SCL[1])*D))
chk("SYD-SCL great circle (Evidence T4: 7,047 mi)", gc, 7047, 1)
chk("  JS ruler", J["gc_syd_scl"], 7047, 1)

print("-- flat + local Sun (dome-light defaults)")
chk("spotlight half-angle atan(8,794 / 3,000) deg", math.degrees(math.atan(8794 / 3000)), 71.2, 0.05)
chk("  JS ALPHA", J["alpha"], math.degrees(math.atan(8794 / 3000)), 1e-9)
chk("ground reach 3,000 x tan(alpha) (8,794 mi)", 3000 * math.tan(math.atan(8794 / 3000)), 8794, 1e-6)

print("-- stretchy-ruler sheet and rings (alt-maps.html / RULES.md)")
chk("sheet equator r = 2R tan 45 (12,742 km)", 2 * R_KM, 12742, 0.5)
chk("  JS", J["sheet_eq_r"], 12742, 0.5)
chk("sheet equator m (2.0)", J["sheet_eq_m"], 2.0, 1e-9)
rl = 2 * R_KM * math.tan(19.25 * D)
chk("sheet London r (alt-maps prints 4,449 km; 4,449.7)", rl, 4449, 1); chk("  JS", J["sheet_lon_r"], 4449, 1)
chk("sheet London m (1.12)", 1 + (rl / (2 * R_KM)) ** 2, 1.12, 0.005); chk("  JS", J["sheet_lon_m"], 1.12, 0.005)
for la, want, key in [(0, 0.64, "t_eq"), (-34, 0.38, "t_34"), (-60, 0.19, "t_60")]:
    r = (90 - la) * 111.195
    chk(f"rings t at {la} (alt-maps {want})", math.sin(r / R_KM) / (r / R_KM), want, 0.006); chk("  JS", J[key], want, 0.006)
chk("rings equator drawn length 2 pi x 10,008 km (62,881)", 2 * math.pi * 90 * 111.195, 62881, 3)
chk("SYD-SCL sheet ruler = globe (JS, mi)", J["sheet_syd_scl"], gc, gc * 0.002)
chk("SYD-SCL rings ruler = globe (JS, mi)", J["rings_syd_scl"], gc, gc * 0.002)
chk("inside-out Sun 6,371^2 / 149,597,871 (0.271 km)", R_KM ** 2 / 149597870.7, 0.271, 0.0005)
chk("inside-out Moon 6,371^2 / 384,400 (105.6 km)", R_KM ** 2 / 384400, 105.6, 0.05)

print("-- latitude circles (earth-generator.html s7)")
for (la, row) in zip([60, 30, 0, -30, -60], J["circ"]):
    g = 2 * math.pi * R_MI * math.cos(la * D); f = 2 * math.pi * (90 - la) * FE
    chk(f"globe circle {la}", row[0], g, 0.5); chk(f"flat circle {la}", row[1], f, 0.5)
    chk(f"rings true circle {la} = globe (6,371 km radius)", row[2], 2 * math.pi * R_KM * math.cos(la * D) * KM_MI, 0.5)

print("-- Biot-Savart (earth-generator.html s6) and the pot magnet")
def loop_py(a, d, rho):  # independent: scipy elliptic integrals, parameter m = k^2
    z = d; s2 = (a + rho) ** 2 + z * z; m = 4 * a * rho / s2; K, E = ellipk(m), ellipe(m); q = (a - rho) ** 2 + z * z; s = math.sqrt(s2)
    return (K + (a * a - rho * rho - z * z) / q * E) / s, z / rho * (-K + (a * a + rho * rho + z * z) / q * E) / s
bz, br = loop_py(5200, 1300, 49.86 * FE)
chk("ring dip at Boulder, a 5,200 d 1,300 (scipy vs JS)", J["ring_boulder"], math.degrees(math.atan2(bz, abs(br))), 1e-6)
# brute-force Biot-Savart: integrate dl x r over each loop numerically (no elliptic integrals)
def loop_num(a, d, rho, n=4000):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); dt = 2 * np.pi / n
    P = np.stack([a * np.cos(t), a * np.sin(t), np.full(n, -d)], 1); dl = np.stack([-a * np.sin(t), a * np.cos(t), np.zeros(n)], 1) * dt
    r = np.array([rho, 0, 0]) - P; B = np.cross(dl, r) / (np.linalg.norm(r, axis=1) ** 3)[:, None]; B = B.sum(0)
    return -B[2], B[0]  # down, out (unit current, factor mu0/4pi dropped)
a1, a2, d = 3500, 6500, 600; a3 = math.sqrt(a2 ** 2 + a1 ** 2)
for rho, got in zip([0, 2000, 4000, 6000, 8000, 10000, 12000], J["pot"]):
    zt = rt = 0
    for a, w in [(a1, 1), (a2, 1), (a3, -1)]:
        z1, r1 = loop_num(a, d, max(rho, 1e-3)); zt += w * z1; rt += w * r1
    # sign convention: the JS loop current (as in earth-generator.html) points the field down at the center, the numeric ccw loop points it up;
    # pol = +1 in JS is "field down at the center" (an S face up), so compare with the numeric result for the opposite current
    chk(f"pot magnet dip at rho {rho} mi (numeric Biot-Savart)", got, math.degrees(math.atan2(-zt, abs(rt))), 0.05)
chk("pot magnet: a3 = sqrt(a2^2 + a1^2) equal-area ring", math.pi * (a3 ** 2 - a2 ** 2), math.pi * a1 ** 2, 1e-3)


print("-- 32 observatories (EVIDENCE-SOURCES.md: tilted dipole RMS 8.6 deg, best one ring 9.7 deg)")
O = json.load(open(os.path.join(ROOT, "data", "magnetic-observatories.json")))["rows"]
obs = [(r[2], r[3], math.degrees(math.atan2(r[4][0][2], r[4][0][0]))) for r in O]
def tdip(la, lo):
    lm = math.asin(math.sin(la*D)*math.sin(80.85*D) + math.cos(la*D)*math.cos(80.85*D)*math.cos((lo+72.76)*D)); return math.degrees(math.atan(2*math.tan(lm)))
rms_t = math.sqrt(sum((tdip(a, b) - I) ** 2 for a, b, I in obs) / len(obs))
chk("tilted dipole RMS vs 32 observatories", rms_t, 8.6, 0.05)
def rdip(rho):
    z, r = loop_py(5200, 1300, rho); return math.degrees(math.atan2(z, abs(r)))
rms_r = math.sqrt(sum((rdip((90 - a) * FE) - I) ** 2 for a, b, I in obs) / len(obs))
chk("one ring (a 5,200, d 1,300) RMS vs 32 observatories", rms_r, 9.7, 0.05)

print("-- dipole and Faraday disk")
lm = math.asin(math.sin(40.14*D)*math.sin(80.85*D) + math.cos(40.14*D)*math.cos(80.85*D)*math.cos((-105.233+72.76)*D))
chk("tilted dipole dip at Boulder", J["dip_boulder"], math.degrees(math.atan(2 * math.tan(lm))), 1e-6)
a_m = 180 * FE * 1609.344
emf = 0.5 * 7.2921e-5 * 50e-6 * a_m ** 2
chk("Faraday disk EMF, 1/sidereal day, 50 uT, rim (V)", J["emf"], emf, 1e-3)
print(f"     = 0.5 x 7.2921e-5 x 5e-5 x ({a_m:,.0f} m)^2 = {emf/1e3:,.1f} kV")

print("-- cavity (earth-generator.html s8)")
F0 = 299792.458 / (2 * math.pi * 180 * FE * 1.609344)
chk("flat cavity scale c / (2 pi a) (2.384 Hz)", F0, 2.384, 0.0005)
chk("closed rim first mode j01 x F0 (5.73 Hz)", jn_zeros(0, 1)[0] * F0, 5.73, 0.005)
S = json.load(open(os.path.join(ROOT, "data", "model-scores.json")))
glob = S["cavity"][0]
chk("globe ideal f1 = c/(2 pi 6371) x sqrt2 (Hz)", glob["freqs"][0], 299792.458 / (2 * math.pi * 6371) * math.sqrt(2), 0.006)
print(f"\n{'ALL OK' if not fails else str(fails)+' FAILED'}")
sys.exit(1 if fails else 0)
