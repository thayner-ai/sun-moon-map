import json, math, sys, numpy as np
from scipy.optimize import least_squares
D=json.load(open('/home/claude/sun-moon-map/data/sun-angles-tierA.json'))['rows']
BASE=json.load(open('/home/claude/sun-moon-map/data/sunfit.json'))
def prep(rows):
    lat=np.array([r['lat'] for r in rows]); z=np.radians([r['angle_from_vertical_printed_deg'] for r in rows])
    dates=sorted(set(r['date'] for r in rows)); di=np.array([dates.index(r['date']) for r in rows])
    return (90-lat)*111.195, z, di, len(dates)
def score(res,k):
    n=len(res); rss=float((np.degrees(res)**2).sum()); return {'k':k,'rms_deg':math.sqrt(rss/n),'worst_deg':float(np.degrees(abs(res)).max()),'bic':n*math.log(rss/n)+k*math.log(n)}
PG=np.linspace(-40000,40000,8001)
def dome_pred(p,rho,di,nd):
    H=math.exp(min(p[0],30.0)); f=math.exp(min(p[1],30.0)); rd=p[3:3+nd]
    zd=lambda x:H-x**2/(4*f)
    zs=zd(rd)-math.exp(p[2])          # source below the dome
    out=np.empty(len(rho))
    zg=zd(PG); slope=-PG/(2*f)
    nx,nz=slope,-np.ones_like(PG); nn=np.hypot(nx,nz); nx/=nn; nz/=nn   # downward-facing normal
    for i in range(len(rho)):
        sx,sz=rd[di[i]],zs[di[i]]
        if zg.min()<0 and False: pass
        ax,az=sx-PG,sz-zg; bx,bz=rho[i]-PG,0-zg
        la=np.hypot(ax,az); lb=np.hypot(bx,bz)
        # reflection condition: (a/|a| + b/|b|) parallel to normal  <=> cross with normal = 0
        cx=ax/la+bx/lb; cz=az/la+bz/lb
        g=cx*nz-cz*nx
        ok=(zg>0)&(az<0)&(bz<0)    # dome above both ends
        s=np.where(ok[:-1]&ok[1:]&(np.sign(g[:-1])!=np.sign(g[1:])))[0]
        if len(s)==0: out[i]=np.nan; continue
        t=g[s]/(g[s]-g[s+1]); px=PG[s]+t*(PG[s+1]-PG[s]); pz=zd(px)
        L=np.hypot(sx-px,sz-pz)+np.hypot(rho[i]-px,pz)
        j=np.argmin(L); out[i]=math.atan2(px[j]-rho[i],pz[j])
    return out
def fit_dome(rho,z,di,nd,rng):
    def r(p):
        pr=dome_pred(p,rho,di,nd); return np.where(np.isnan(pr),math.pi/2,pr-z)
    best=None
    for H0 in [3000,6000,12000,30000]:
        for f0 in [2000,8000,30000,1e5,1e6]:
            for zs0 in [500,2000,5000]:
                p0=np.r_[math.log(H0),math.log(f0),math.log(zs0),np.full(nd,10000.0)+rng.normal(0,500,nd)]
                try: o=least_squares(r,p0,diff_step=1e-4,max_nfev=400)
                except Exception: continue
                if best is None or o.cost<best.cost: best=o
    return best,r(best.x)
def fit_lens(rho,z,di,nd,nb):
    def r(p):
        rd=p[:nd]; h=math.exp(min(p[nd],30.0)); a=p[nd+1:]
        zg=np.arctan2(rd[di]-rho,h); terms=[zg,zg*abs(zg),zg**3][:nb]
        return zg+sum(ai*t for ai,t in zip(a,terms))-z
    best=None
    for h0 in [500,2000,5000,10000,30000,1e5,1e6,1e7]:
        for a0 in [-0.5,0,0.5]:
            o=least_squares(r,np.r_[np.full(nd,10000.0),math.log(h0),np.full(nb,a0)])
            if best is None or o.cost<best.cost: best=o
    return best,r(best.x)
out={'rule':'tools/sunfit/RULE_OPTICS.md'}
rng=np.random.default_rng(3)
for label,rows in [('all',D),('clean',[r for r in D if not((r['place']=='Meier' and r['date']=='2023-09-22') or r['place']=='Rio de Janeiro')])]:
    rho,z,di,nd=prep(rows); res={}
    o,rr=fit_dome(rho,z,di,nd,rng); s=score(rr,3+nd); s.update(H_km=math.exp(o.x[0]),f_km=math.exp(o.x[1]),source_below_dome_km=math.exp(o.x[2]),source_radius_km=[round(float(x)) for x in o.x[3:]]); res['dome_mirror']=s
    for nb in (1,2,3):
        o,rr=fit_lens(rho,z,di,nd,nb); s=score(rr,nd+1+nb); s.update(h_km=math.exp(min(o.x[nd],30.0)),bend=[round(float(x),4) for x in o.x[nd+1:]]); res[f'lens_{nb}']=s
    fl=BASE[label]['flat']; h=fl['sun_height_km']/1.609344
    ratio=math.sqrt(4047**2+h**2)/math.sqrt(8852**2+h**2)
    res['projected_image']={'k':5,'rms_deg':fl['rms_deg'],'bic':fl['bic'],'image_height_mi':h,'ostia_sunset_to_noon_size_ratio':ratio,'measured_ratio':1.011}
    res['flat_local_sun']={k:fl[k] for k in ('k','rms_deg','bic')}; res['globe']={k:BASE[label]['globe'][k] for k in ('k','rms_deg','bic')}
    out[label]=res
    print(label)
    for m,v in res.items(): print(' ',m,{k:(round(x,3) if isinstance(x,float) else x) for k,x in v.items()})
json.dump(out,open(sys.argv[1],'w'),indent=1)
