import json, numpy as np
from scipy.optimize import minimize
d=json.load(open('../video/onemap.json'))
pl=d['places']; la=np.array([p[6] for p in pl]); lo=np.array([p[7] for p in pl]); E=np.array([[a,b] for a,b,_ in d['edges']]); KM=np.array([k for *_,k in d['edges']])
def cont(a,o):
    if a<-60: return 5                                   # Antarctica
    if o<-30 and (a<12 or (a<13 and o>-85)): return 1 if o>-92 else 4   # South America (or south Pacific -> Oceania)
    if o<-30: return 0 if a>=0 or o>-120 else 4          # North America; south Pacific islands -> Oceania
    if o>110 and a<-8: return 4                          # Oceania
    if -20<=o<=52 and a<37 and not (a>12 and o>35): return 3   # Africa
    return 2                                             # Europe-Asia
C=np.array([cont(a,o) for a,o in zip(la,lo)]); names=['N America','S America','Europe-Asia','Africa','Oceania','Antarctica']
r=(90-la)*111.195; th=np.radians(lo)
def xy(ang):
    t=th+np.r_[ang[:2],0,ang[2:]][C]; return np.c_[r*np.cos(t),r*np.sin(t)]
south=(la[E[:,0]]<0)&(la[E[:,1]]<0)
def err(ang):
    P=xy(ang); return np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)/KM-1
def obj(ang): e=err(ang)[south]; return np.sqrt((e**2).mean())
rng=np.random.default_rng(3); best=None
for _ in range(400):
    o=minimize(obj,rng.uniform(-np.pi,np.pi,5),method='Nelder-Mead',options={'maxiter':4000,'xatol':1e-6,'fatol':1e-9})
    if best is None or o.fun<best.fun: best=o
def report(ang,label):
    e=err(ang); s=e[south]
    return {'label':label,'south_n':int(south.sum()),'south_within2':int((abs(s)<=.02).sum()),'south_rms_pct':float(np.sqrt((s**2).mean())*100),
            'all_within2':int((abs(e)<=.02).sum()),'all_rms_pct':float(np.sqrt((e**2).mean())*100)}
A0=report(np.zeros(5),'no turning'); A1=report(best.x,'continents turned')
idx={p[0]:i for i,p in enumerate(pl)}; fl=[]
for a,b,mins,_ in d['flights'][:4]:
    out=[]
    for ang in (np.zeros(5),best.x):
        P=xy(ang); out.append(round(float(np.linalg.norm(P[idx[a]]-P[idx[b]])*0.621371/(mins/60))))
    fl.append([a,b,mins]+out)
res={'counts':{names[k]:int((C==k).sum()) for k in range(6)},'angles_deg':dict(zip(['N America','S America','Africa','Oceania','Antarctica'],np.degrees(best.x).round(1).tolist())),
     'no_turn':A0,'turned':A1,'flights_mph_noturn_turned':fl}
json.dump(res,open('../../data/rotate-continents.json','w'),indent=1); print(json.dumps(res,indent=1))
