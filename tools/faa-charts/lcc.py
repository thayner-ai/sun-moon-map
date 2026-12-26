"""Lambert Conformal Conic, 2 standard parallels, on an ellipsoid (Snyder 1987, eqs 15-1..15-11; EPSG method 9802)."""
import math
GRS80=(6378137.0,1/298.257222101)
def _e(ell):
    a,f=ell; return a, math.sqrt(f*(2-f))
def _m(p,e): return math.cos(p)/math.sqrt(1-(e*math.sin(p))**2)
def _t(p,e): s=e*math.sin(p); return math.tan(math.pi/4-p/2)/((1-s)/(1+s))**(e/2)
class LCC:
    def __init__(s,lat1,lat2,lat0,lon0,ell=GRS80,x0=0.0,y0=0.0):
        s.a,s.e=_e(ell); r=math.radians
        p1,p2,p0=r(lat1),r(lat2),r(lat0); s.l0=r(lon0); s.x0,s.y0=x0,y0
        m1,m2=_m(p1,s.e),_m(p2,s.e); t1,t2,t0=_t(p1,s.e),_t(p2,s.e),_t(p0,s.e)
        s.n=(math.log(m1)-math.log(m2))/(math.log(t1)-math.log(t2)) if abs(p1-p2)>1e-12 else math.sin(p1)
        s.F=m1/(s.n*t1**s.n); s.rho0=s.a*s.F*t0**s.n
    def rho(s,lat): return s.a*s.F*_t(math.radians(lat),s.e)**s.n
    def fwd(s,lat,lon):
        rho=s.rho(lat); th=s.n*(math.radians(lon)-s.l0)
        return s.x0+rho*math.sin(th), s.y0+s.rho0-rho*math.cos(th)
    def k(s,lat):
        p=math.radians(lat); return s.rho(lat)*s.n/(s.a*_m(p,s.e))
if __name__=='__main__':
    # EPSG Guidance Note 7-2 worked example (method 9802): NAD27 Texas South Central, Clarke 1866
    ft=0.3048006096012192
    p=LCC(28+23/60,30+17/60,27+50/60,-99,ell=(6378206.4,1/294.9786982),x0=2000000*ft)
    x,y=p.fwd(28.5,-96)
    print('E ft',x/ft,'(EPSG 2963503.91)','N ft',y/ft,'(EPSG 254759.80)')
