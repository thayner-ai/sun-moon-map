import json, numpy as np
from scipy.optimize import least_squares
T=1.949036
D=json.load(open('data/meridian-arcs.json'))['arcs']
def deg(x): return x[0]+x[1]/60+x[2]/3600
rows=[]
for a in D:
    L=a['length']*(2 if a['unit']=='double toise' else 1)*T
    amp=a.get('amp_deg') or deg(a['amp_dms']); lat=a.get('mean_lat') if 'mean_lat' in a else deg(a['mean_lat_dms'])
    rows.append((a['id'],lat,L/amp))
def run(ids):
    R=[r for r in rows if r[0] in ids]; phi=np.radians([r[1] for r in R]); y=np.array([r[2] for r in R]); n=len(y)
    def ell(p,ph): a,e2=p; return np.pi/180*a*(1-e2)/(1-e2*np.sin(ph)**2)**1.5
    s=least_squares(lambda p: (p[0]-y)/y,[y.mean()]); rs=np.sum(s.fun**2)
    e=least_squares(lambda p: (ell(p,phi)-y)/y,[6.37e6,0.0067]); re=np.sum(e.fun**2)
    bic=lambda rss,k: n*np.log(rss/n)+k*np.log(n)
    f=1-np.sqrt(1-e.x[1])
    loo_s=[];loo_e=[]
    for i in range(n):
        m=np.arange(n)!=i
        s1=least_squares(lambda p:(p[0]-y[m])/y[m],[y.mean()]).x[0]; loo_s.append((s1-y[i])/y[i])
        e1=least_squares(lambda p:(ell(p,phi[m])-y[m])/y[m],[6.37e6,0.0067]).x; loo_e.append((ell(e1,phi[i:i+1])[0]-y[i])/y[i])
    rng=np.random.default_rng(1); fb=[]
    for _ in range(4000):
        k=rng.integers(0,n,n)
        if len(set(np.round(phi[k],3)))<3: continue
        try: p=least_squares(lambda p:(ell(p,phi[k])-y[k])/y[k],[6.37e6,0.0067]).x; fb.append(1-np.sqrt(1-p[1]))
        except Exception: pass
    fb=np.array(fb)
    return {'n':n,'arcs':[[r[0],round(r[1],3),round(r[2],1)] for r in R],
            'sphere':{'deg_m':float(s.x[0]),'R_km':float(s.x[0]*180/np.pi/1000),'rms_pct':float(np.sqrt(rs/n)*100),'bic':float(bic(rs,1)),'loo_rms_pct':float(np.sqrt(np.mean(np.square(loo_s)))*100)},
            'ellipsoid':{'a_km':float(e.x[0]/1000),'e2':float(e.x[1]),'f':float(f),'inv_f':float(1/f) if f!=0 else None,'rms_pct':float(np.sqrt(re/n)*100),'bic':float(bic(re,2)),'loo_rms_pct':float(np.sqrt(np.mean(np.square(loo_e)))*100),
                         'f_boot_95':[float(np.percentile(fb,2.5)),float(np.percentile(fb,97.5))],'boot_n':int(len(fb))},
            'residual_pct_sphere':[round(float(v)*100,3) for v in s.fun],'residual_pct_ellipsoid':[round(float(v)*100,3) for v in e.fun]}
allids=[r[0] for r in rows]
out={'per_degree_m':[[r[0],round(r[1],3),round(r[2],1)] for r in rows],
     'main':run(allids),'no_maupertuis':run([i for i in allids if i!='maupertuis']),'one_lapland_svanberg':run([i for i in allids if i not in('maupertuis','selander')]),
     'wgs84_inv_f':298.257223563}
json.dump(out,open('data/meridian-arcs-fit.json','w'),indent=1)
for k in ('main','no_maupertuis','one_lapland_svanberg'):
    o=out[k];print(k,'n',o['n'],'| sphere rms %.3f%% bic %.1f loo %.3f%%'%(o['sphere']['rms_pct'],o['sphere']['bic'],o['sphere']['loo_rms_pct']),
      '| ellipsoid rms %.3f%% bic %.1f loo %.3f%% 1/f %.0f  f95 [%.5f, %.5f]'%(o['ellipsoid']['rms_pct'],o['ellipsoid']['bic'],o['ellipsoid']['loo_rms_pct'],o['ellipsoid']['inv_f'],*o['ellipsoid']['f_boot_95']))
for r in rows: print(r[0],round(r[1],2),round(r[2],1))
