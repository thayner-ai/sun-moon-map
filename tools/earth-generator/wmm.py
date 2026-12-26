"""Minimal WMM2025 synthesis (Schmidt semi-normalized, geodetic input) for check.py.
Reads WMM2025.COF next to this file. Returns X, Y, Z (nT; Z down positive)."""
import math, os
A_WGS, F_WGS = 6378.137, 1 / 298.257223563
B_WGS = A_WGS * (1 - F_WGS)
RE = 6371.2
def load(path=None):
    path = path or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'WMM2025.COF')
    g, h, dg, dh = {}, {}, {}, {}
    with open(path) as f:
        epoch = float(f.readline().split()[0])
        for line in f:
            p = line.split()
            if len(p) != 6: continue
            n, m = int(p[0]), int(p[1])
            g[n, m], h[n, m], dg[n, m], dh[n, m] = map(float, p[2:])
    return epoch, g, h, dg, dh
_C = load()
def field(lat, lon, alt_km=0.0, year=2027.0):
    epoch, g, h, dg, dh = _C
    t = year - epoch
    phi, lam = math.radians(lat), math.radians(lon)
    a2, b2 = A_WGS**2, B_WGS**2
    # geodetic -> geocentric spherical
    e2 = 1 - b2 / a2
    Rc = A_WGS / math.sqrt(1 - e2 * math.sin(phi)**2)
    p = (Rc + alt_km) * math.cos(phi); z = (Rc * (1 - e2) + alt_km) * math.sin(phi)
    r = math.hypot(p, z); phc = math.asin(z / r)
    N = 12
    th = math.pi / 2 - phc; ct, st = math.cos(th), math.sin(th)
    # Schmidt semi-normalized P(n,m)(cos th) via scipy (Condon-Shortley phase removed); dP/dth by central difference
    from scipy.special import lpmv
    def schmidt(theta):
        c = math.cos(theta); P = [[0.0] * (N + 1) for _ in range(N + 1)]
        for n in range(N + 1):
            for m in range(n + 1):
                k = 1.0 if m == 0 else math.sqrt(2 * math.factorial(n - m) / math.factorial(n + m))
                P[n][m] = k * (-1) ** m * lpmv(m, n, c)
        return P
    P = schmidt(th); e = 1e-6; Pa, Pb = schmidt(th + e), schmidt(th - e)
    dP = [[(Pa[n][m] - Pb[n][m]) / (2 * e) for m in range(N + 1)] for n in range(N + 1)]
    Br = Bt = Bp = 0.0
    for n in range(1, N + 1):
        ar = (RE / r) ** (n + 2)
        for m in range(0, n + 1):
            gg = g[n, m] + t * dg[n, m]; hh = h[n, m] + t * dh[n, m]
            cm, sm = math.cos(m * lam), math.sin(m * lam)
            Br += ar * (n + 1) * (gg * cm + hh * sm) * P[n][m]
            Bt -= ar * (gg * cm + hh * sm) * dP[n][m]
            Bp += ar * m * (gg * sm - hh * cm) * P[n][m] / (st if st > 1e-10 else 1e-10)
    Xc, Yc, Zc = -Bt, Bp, -Br
    psi = phc - phi  # rotate to geodetic (WMM report: angle phi_c - phi)
    X = Xc * math.cos(psi) - Zc * math.sin(psi)
    Z = Xc * math.sin(psi) + Zc * math.cos(psi)
    return X, Yc, Z
if __name__ == '__main__':
    T = [(2025.0, 0, 80, 0, 6521.6, 145.9, 54791.5), (2025.0, 0, 0, 120, 39677.8, -109.6, -10580.2),
         (2025.0, 0, -80, 240, 6117.5, 15751.9, -52022.5), (2025.0, 100, 80, 0, 6216.0, 92.4, 52598.8),
         (2025.0, 100, 0, 120, 37688.6, -96.2, -10152.1), (2025.0, 100, -80, 240, 5907.6, 14780.3, -49540.7),
         (2027.5, 0, 80, 0, 6500.8, 294.5, 54869.4), (2027.5, 0, 0, 120, 39701.6, -167.4, -10381.8),
         (2027.5, 0, -80, 240, 6200.7, 15730.3, -51783.7), (2027.5, 100, 80, 0, 6196.7, 233.8, 52670.5),
         (2027.5, 100, 0, 120, 37711.5, -148.7, -9969.8), (2027.5, 100, -80, 240, 5984.0, 14760.1, -49317.7)]
    worst = 0
    for t, hk, la, lo, X, Y, Z in T:
        x, y, z = field(la, lo, hk, t); worst = max(worst, abs(x - X), abs(y - Y), abs(z - Z))
    print('WMM2025 NOAA test rows: worst |dX,dY,dZ| nT =', round(worst, 3), 'PASS' if worst < 0.06 else 'FAIL')
