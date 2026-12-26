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

# =====================================================================================
# ---- View D: Faraday-disk Earth ------------------------------------------------------
# =====================================================================================
import sys, re
sys.path.insert(0, here)
from wmm import field as wmm_field
print("\n---- View D: Faraday-disk Earth ----")
OMEGA = 7.2921151467064e-5      # rad/s, IERS nominal angular velocity (sidereal)
p("omega check 2 pi / stellar day 86164.098903691 s (= IERS omega_N)", 2 * math.pi / 86164.098903691)
a_m = RIM * MI * 1e3
p("rim a km", a_m / 1e3)
def emf_uniform(B): return 0.5 * OMEGA * B * a_m**2
p("uniform B=4e-5 T: EMF V", emf_uniform(4e-5))
for B in (2.5e-5, 6.5e-5): p(f"uniform B={B:g} T: EMF V", emf_uniform(B))
# WMM2025 Z along meridians at 2027.0, sea level, every 1 deg; zonal mean over 72 longitudes
YEAR = 2027.0
LATS = list(range(90, -91, -1))
MERID = {"105W": -105.0, "0E": 0.0, "75E": 75.0, "180E": 180.0}
prof = {k: [wmm_field(la, lo, 0.0, YEAR)[2] for la in LATS] for k, lo in MERID.items()}
zon = []; nonax = []
for la in LATS:
    zs = [wmm_field(la, lo, 0.0, YEAR)[2] for lo in range(-180, 180, 5)]
    m_ = sum(zs) / len(zs); zon.append(m_); nonax.append(max(abs(z - m_) for z in zs))
prof["zonal"] = zon
p("max non-axisymmetric |Z - zonal mean| nT (and lat)", (round(max(nonax)), LATS[nonax.index(max(nonax))]))
r_of = lambda la: (90 - la) * FE_MI * MI * 1e3   # metres from the pole on the flat map
def emf_profile(lats, Z, r0=0.0, r1=None):
    """omega * integral Z(r) r dr (trapezoid), Z in nT, between radii r0..r1 (m)"""
    r1 = a_m if r1 is None else r1
    pts = sorted((r_of(la), z * 1e-9) for la, z in zip(lats, Z))
    rs = np.array([q[0] for q in pts]); zs = np.array([q[1] for q in pts])
    grid = np.linspace(r0, r1, 20001)
    zi = np.interp(grid, rs, zs)                    # holds end values outside the data range
    return OMEGA * np.trapezoid(zi * grid, grid)
for k in prof:
    p(f"WMM {k}: hub-to-rim EMF V", round(emf_profile(LATS, prof[k])))
    p(f"WMM {k}: Z at pole, 0, rim nT", (round(prof[k][0]), round(prof[k][90]), round(prof[k][-1])))
# split: northern part (pole..equator) and southern part
p("WMM zonal: EMF pole->equator V, equator->rim V",
  (round(emf_profile(LATS, zon, 0, r_of(0))), round(emf_profile(LATS, zon, r_of(0), a_m))))
# observatory Z (Evidence Test 12 data), placed at flat radii; ends held flat [Guessing]
oZ = [r[4][0][2] for r in obs]; oL = [r[2] for r in obs]
p("observatories: hub-to-rim EMF V", round(emf_profile(oL, oZ)))
p("observatories: part beyond last station (MAW -67.6) V", round(emf_profile(oL, oZ, r_of(min(oL)), a_m)))
p("observatory radius range mi", (round((90 - max(oL)) * FE_MI), round((90 - min(oL)) * FE_MI)))
# equivalent uniform B for zonal profile
p("equivalent uniform B (zonal) nT", emf_profile(LATS, zon) / (0.5 * OMEGA * a_m**2) * 1e9)

# load / internal resistance example (slider defaults on the page)
def disk_R(rho, t, r_hub=1e3): return rho * math.log(a_m / r_hub) / (2 * math.pi * t)
for rho, t in ((0.25, 4000), (1000, 10000)):
    p(f"disk R_int rho={rho} ohm-m t={t} m hub 1 km (ohm)", disk_R(rho, t))
E0 = emf_uniform(4e-5)
for RL in (1.0, 100.0, 1e4):
    Ri = disk_R(0.25, 4000); I = E0 / (Ri + RL)
    p(f"B=40uT, R_load={RL:g}, R_int(sea 4 km): I A, P_load W", (I, I * I * RL))

# ---- corotation (globe) ----
p("dipole-only corotation surface potential omega*|g10|*R^2 V (Maus: 88 kV)",
  OMEGA * 29351.8e-9 * (6371.2e3) ** 2)
p("corotation 91.5 kV / L at L=4, 5 (kV)", (91.5 / 4, 91.5 / 5))

# ---- cables: lab-frame potential a rotating flat disk would carry between the ends ----
# latitudes of cable ends: approximate town coordinates [Likely]
CAB = [  # name, lat1, lat2, length km, measured |E| or limit mV/km, kind
    ("Suva - Bamfield", -18.14, 48.83, 9660, 0.03, "limit"),
    ("Suva - Auckland", -18.14, -36.85, 2250, 0.1, "limit"),
    ("Tuckerton - Lands End (quiet)", 39.60, 50.07, 4471, 0.028 + 0.063, "value"),
    ("Point Arena - Hanauma Bay (Ap<5)", 38.95, 21.27, 4050, 0.183 + 0.056, "value")]
for name, l1, l2, L, Emeas, kind in CAB:
    Vm = Emeas * 1e-3 * L
    r1, r2 = sorted((r_of(l1), r_of(l2)))
    Vlab_flat = abs(emf_profile(LATS, zon, r1, r2))
    Vuni = 0.5 * OMEGA * 4e-5 * (r2**2 - r1**2)
    th1, th2 = math.radians(90 - l1), math.radians(90 - l2)
    Vlab_globe = abs(88e3 * (math.sin(th1)**2 - math.sin(th2)**2))
    p(f"cable {name}: measured V ({kind}), flat lab V (WMM zonal), flat lab V (40 uT), globe lab V (Maus 88 kV sin^2)",
      (round(Vm, 3), round(Vlab_flat), round(Vuni), round(Vlab_globe)))
    p(f"cable {name}: flat lab / measured (orders of magnitude)", round(math.log10(Vlab_flat / Vm), 1))
p("TAT-8 Mar 1989: 700 V / 0.12 V/km -> implied length km", 700 / 0.12)

# ---- page consistency: embedded WMM table must match this recomputation ----
html = open(os.path.join(here, '..', '..', 'earth-generator.html'), encoding='utf-8').read()
m_ = re.search(r"const ZPROF=(\{.*?\});", html, re.S)
if m_:
    emb = json.loads(m_.group(1))
    worst = max(abs(emb[k][i] - round(prof[k][i])) for k in prof for i in range(len(LATS)))
    p("embedded ZPROF vs recomputed, worst |diff| nT", worst)
    if worst > 1: print("FAIL: embedded ZPROF out of date")
else:
    print("ZPROF not embedded yet")
