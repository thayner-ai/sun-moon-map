#!/usr/bin/env python3
"""Independent recomputation of every number on earth-generator.html.
Run: python3 tools/earth-generator/check.py   (needs numpy + scipy)
Writes nothing; prints each value so it can be compared with the page."""
import json, math, os
import numpy as np
from scipy.special import jn_zeros, jnp_zeros, ellipk, ellipe

MI = 1.609344            # km per statute mile
FE_MI = 69.09            # app flat model: miles per degree from the North Pole
R_MI = 3958.8            # mean Earth radius, miles
RIM = 180 * FE_MI        # flat rim radius, miles
c = 299792.458           # km/s
eps0 = 8.8541878128e-12
out = {}
def p(k, v): out[k] = v; print(f"{k:42s} {v}")

# ---- areas -------------------------------------------------------------
A_g = 4 * math.pi * R_MI**2
A_f = math.pi * RIM**2
p("rim radius mi", RIM)
p("globe area M sq mi", A_g / 1e6)
p("flat area M sq mi", A_f / 1e6)
p("area ratio flat/globe", A_f / A_g)
p("dome hemisphere area M sq mi", 2 * math.pi * RIM**2 / 1e6)
p("1800 A x ratio (Eos)", 1800 * A_f / A_g)
p("1000 A x ratio", 1000 * A_f / A_g)
# global resistance from sourced V/I pairs
p("R = 280 kV / 1000 A (NAS p.215) ohm", 280e3 / 1000)
p("R = 250 kV / 1800 A (Eos) ohm", 250e3 / 1800)
p("flat R = 200 / ratio ohm", 200 / (A_f / A_g))
# storm sum (NAS 1986 p.215): 1500-2000 storms x 0.5-1.0 A
p("storm sum A (lo, hi)", (1500 * 0.5, 2000 * 1.0))
# J x area (globe vs flat) for J = 1, 2.5 pA/m2
Ag_m2 = A_g * (MI * 1e3)**2; Af_m2 = A_f * (MI * 1e3)**2
for J in (1e-12, 2.4e-12, 2.5e-12):
    p(f"J={J*1e12:.1f} pA/m2: globe A, flat A", (round(J * Ag_m2), round(J * Af_m2)))

# ---- capacitor at h --------------------------------------------------------
V = 250e3
R_m = R_MI * MI * 1e3
for h_km in (1, 5, 20, 60, 85):
    h = h_km * 1e3
    Cg = 4 * math.pi * eps0 * R_m * (R_m + h) / h
    Cf = eps0 * Af_m2 / h
    p(f"h={h_km} km C globe F, flat F", (round(Cg, 3), round(Cf, 3)))
    p(f"h={h_km} km energy globe GJ, flat GJ", (round(0.5 * Cg * V**2 / 1e9, 2), round(0.5 * Cf * V**2 / 1e9, 2)))

# ---- Io, TSS (just quoted) ---------------------------------------------------
p("Io P = 4e5 V x 3e6 A (TW)", 4e5 * 3e6 / 1e12)

# ---- Tesla's rule ---------------------------------------------------------------
D_polar = 12713.5   # km, polar diameter (2 x 6356.752 km, WGS84 b)
f1 = c / (4 * D_polar)
p("Tesla f (odd multiples) Hz", [round((2*k+1) * f1, 2) for k in range(5)])
p("Tesla wave speed 471,240 km/s / c", 471240 / c)

# ---- Schumann ------------------------------------------------------------------
meas = [7.8, 14.1, 20.3, 26.3, 32.5]
a_g = 6371.0
glob = [c / (2 * math.pi * a_g) * math.sqrt(n * (n + 1)) for n in range(1, 6)]
p("globe ideal Hz", [round(x, 2) for x in glob])
rat = lambda L: [round(x / L[0], 3) for x in L]
p("globe ideal ratios", rat(glob)); p("measured ratios", rat(meas))
a_f = RIM * MI
f0 = c / (2 * math.pi * a_f)
p("flat c/(2 pi a) Hz", f0)
def spectrum(zf, mmax=12, n=6):
    L = []
    for m in range(mmax):
        for i, z in enumerate(zf(m, n)):
            L.append((z * f0, m, i + 1))
    L.sort(); return L
closed = spectrum(lambda m, n: jn_zeros(m, n))
openr = spectrum(lambda m, n: jnp_zeros(m, n) if m > 0 else jnp_zeros(0, n))
def first5(L):
    out_, last = [], -1
    for f, m, i in L:
        if f - last > 0.05: out_.append((round(f, 2), m, i)); last = f
        if len(out_) == 5: break
    return out_
TOL = 0.10
def score(name, F):
    r = rat(F); mr = rat(meas)
    dev = [round((r[i] / mr[i] - 1) * 100, 1) for i in range(1, 5)]
    absd = [round((F[i] / meas[i] - 1) * 100, 1) for i in range(5)]
    ok = all(abs(d) <= TOL * 100 for d in dev)
    p(name + " Hz", [round(x, 2) for x in F]); p(name + " ratios", r)
    p(name + " ratio dev % (modes 2-5)", dev); p(name + " abs dev %", absd)
    p(name + " verdict (+-10% ratios)", "Match" if ok else "Miss")
score("globe ideal", glob)
c5 = first5(closed); o5 = first5(openr)
p("closed rim first 5 (Hz,m,n)", c5); p("open rim first 5 (Hz,m,n)", o5)
score("flat closed rim all m", [x[0] for x in c5])
score("flat open rim all m", [x[0] for x in o5])
score("flat closed rim m=0 only", list(jn_zeros(0, 5) * f0))
score("flat open rim m=0 only", list(jnp_zeros(0, 5) * f0))

# tolerance sweep, scale fit, second measured set
MODELS = {"globe ideal": glob, "closed all m": [x[0] for x in c5], "open all m": [x[0] for x in o5],
          "closed m=0": list(jn_zeros(0, 5) * f0), "open m=0": list(jnp_zeros(0, 5) * f0)}
meas2 = [7.83, 14.3, 20.8, 27.3, 33.8]   # BBC Sky at Night (unattributed)
for setname, M in (("set1", meas), ("set2", meas2)):
    for k, F in MODELS.items():
        F = np.array(F, float); Mm = np.array(M)
        dev = [(F[i] / F[0]) / (Mm[i] / Mm[0]) * 100 - 100 for i in range(1, 5)]
        mx = max(abs(d) for d in dev)
        s_ = (F * Mm).sum() / (F * F).sum(); rms = np.sqrt(np.mean(((s_ * F - Mm) / Mm) ** 2)) * 100
        p(f"{setname} {k}: ratio dev %, pass at 3/5/10/20, scale, rms%",
          ([round(d, 1) for d in dev], [mx <= t for t in (3, 5, 10, 20)], round(s_, 3), round(rms, 1)))

# ---- latitude circles --------------------------------------------------------
for lat in (60, 40, 0, -30, -45):
    g = 2 * math.pi * R_MI * math.cos(math.radians(lat))
    f = 2 * math.pi * (90 - lat) * FE_MI
    p(f"circ lat {lat}: globe, flat, ratio", (round(g), round(f), round(f / g, 2)))

# ---- magnetic: Sq share, poles -------------------------------------------------
p("Sq share of 25k-65k nT (10 nT..100 nT)", (10/65000*100, 100/25000*100))
lat1, lon1, lat2, lon2 = map(math.radians, (85.762, 139.298, -63.851, 135.078))
ang = math.degrees(math.acos(math.sin(lat1)*math.sin(lat2)+math.cos(lat1)*math.cos(lat2)*math.cos(lon1-lon2)))
p("angle between dip poles deg (180 = antipodal)", ang)
p("flat distance N dip pole from center mi", (90-85.762)*FE_MI)
p("flat distance S dip pole from center mi", (90+63.851)*FE_MI)

# ---- ring current Biot-Savart ---------------------------------------------------
def ring(a, d, rho):
    """field of a ring (radius a, depth d) at surface points rho; units of mu0 I/(2 pi). returns (Bdown, Bh outward)"""
    z = d  # observer is height d above ring plane
    rho = np.maximum(rho, 1e-9)
    k2 = 4 * a * rho / ((a + rho)**2 + z**2)
    K, E = ellipk(k2), ellipe(k2)
    s = np.sqrt((a + rho)**2 + z**2)
    Bz = (K + (a*a - rho*rho - z*z) / ((a - rho)**2 + z*z) * E) / s
    Br = z / rho * (-K + (a*a + rho*rho + z*z) / ((a - rho)**2 + z*z) * E) / s
    return Bz, Br   # Bz up for counterclockwise current; take current so field points down at center
def dip(a, d, rho):
    Bz, Br = ring(a, d, rho)
    # choose sign: Z down positive = Bz (field down at the center), horizontal = Br points... magnitude
    return np.degrees(np.arctan2(Bz, np.abs(Br)))
here = os.path.dirname(os.path.abspath(__file__))
obs = json.load(open(os.path.join(here, '..', '..', 'data', 'magnetic-observatories.json')))['rows']
lat = np.array([r[2] for r in obs]); H = np.array([r[4][0][0] for r in obs]); Z = np.array([r[4][0][2] for r in obs])
I_meas = np.degrees(np.arctan2(Z, H)); rho = (90 - lat) * FE_MI
p("observatories", len(obs))
best = None
for a in np.arange(3000, 12001, 50):
    for d in np.arange(100, 6001, 50):
        rms = float(np.sqrt(np.mean((dip(a, d, rho) - I_meas)**2)))
        if best is None or rms < best[0]: best = (rms, a, d)
p("best ring (rms deg, radius mi, depth mi)", tuple(round(x, 1) for x in best))
r2 = np.linspace(0, RIM, 20001)
dd = dip(best[1], best[2], r2)
zero = r2[np.argmax(dd < 0)]
p("best ring: dip-0 circle radius mi, as latitude", (round(zero), round(90 - zero / FE_MI, 1)))
p("best ring: dip at rim", round(float(dd[-1]), 1))
p("best ring: min dip and where (mi)", (round(float(dd.min()), 1), round(float(r2[dd.argmin()]))))
# axial dipole on the globe: tan I = 2 tan(lat)
I_dip = np.degrees(np.arctan(2 * np.tan(np.radians(lat))))
p("axial dipole rms deg", float(np.sqrt(np.mean((I_dip - I_meas)**2))))
for a, d in ((6000, 1000), (8000, 2000)):
    p(f"ring a={a} d={d} rms", float(np.sqrt(np.mean((dip(a, d, rho) - I_meas)**2))))

# ---- dome as the plate (hemisphere over the rim, an assumption) -------------------
for name, la in (("Darwin", -12.45), ("Davis", -68.58)):
    r = (90 - la) * FE_MI
    p(f"hemisphere dome gap over {name} mi (km)", (round(math.sqrt(RIM**2 - r**2)), round(math.sqrt(RIM**2 - r**2) * MI)))
p("bessel zeros j(m,1..3) m=0..5", [[round(x, 4) for x in jn_zeros(m, 3)] for m in range(6)])
p("bessel zeros j'(m,1..3) m=0..5", [[round(x, 4) for x in jnp_zeros(m, 3)] for m in range(6)])

# tilted dipole (2025 geomagnetic pole 80.85N 72.76W, NCEI) vs observatory dips
lon = np.radians(np.array([r[3] for r in obs])); la = np.radians(lat)
pl, plo = np.radians(80.85), np.radians(-72.76)
lm = np.arcsin(np.sin(la) * np.sin(pl) + np.cos(la) * np.cos(pl) * np.cos(lon - plo))
p("tilted dipole rms deg", float(np.sqrt(np.mean((np.degrees(np.arctan(2 * np.tan(lm))) - I_meas) ** 2))))
