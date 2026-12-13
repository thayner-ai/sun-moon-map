import json, math, sys, numpy as np
from scipy.optimize import least_squares
D=json.load(open('/home/claude/sun-moon-map/data/sun-angles-tierA.json'))['rows']
def run(rows,label):
    lat=np.array([r['lat'] for r in rows]); z=np.array([r['angle_from_vertical_printed_deg'] for r in rows],float)
    dates=sorted(set(r['date'] for r in rows)); di=np.array([dates.index(r['date']) for r in rows]); nd=len(dates)
    rho=(90-lat)*111.195
    def rf(p):
        rd=p[:nd]; h=math.exp(p[nd]); return np.degrees(np.arctan2(rd[di]-rho,h))-z
    best=None
    for h0 in [500,3000,5000,10000,30000,100000,1e6]:
        o=least_squares(rf,np.r_[np.full(nd,90*111.195),math.log(h0)])
        if best is None or o.cost<best.cost: best=o
    rg=lambda p:(lat-p[di])-z
    og=least_squares(rg,np.zeros(nd))
    n=len(z); out={}
    for name,o,k in [('flat',best,nd+1),('globe',og,nd)]:
        r=o.fun; rss=float((r**2).sum())
        out[name]={'k':k,'rms_deg':math.sqrt(rss/n),'worst_deg':float(abs(r).max()),'worst_place':rows[int(abs(r).argmax())]['place']+' '+rows[int(abs(r).argmax())]['date'],'bic':n*math.log(rss/n)+k*math.log(n),'resid':[round(float(x),2) for x in r]}
    out['flat']['sun_height_km']=math.exp(best.x[nd]); out['flat']['sun_radius_km']=dict(zip(dates,[round(float(x)) for x in best.x[:nd]]))
    out['globe']['dec_deg']=dict(zip(dates,[round(float(x),3) for x in og.x]))
    out['n']=n; out['dates']=dates; out['places']=[r['place']+' '+r['date'] for r in rows]
    print(label,'n',n)
    for m in('flat','globe'): print(' ',m,{k:(round(v,3) if isinstance(v,float) else v) for k,v in out[m].items() if k!='resid'})
    return out
res={'rule':'tools/sunfit/RULE.md','all':run(D,'ALL'),
     'clean':run([r for r in D if not((r['place']=='Meier' and r['date']=='2023-09-22') or r['place']=='Rio de Janeiro')],'CLEAN')}
json.dump(res,open(sys.argv[1],'w'),indent=1)
