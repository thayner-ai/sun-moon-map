# Carry each coastline vertex (published coordinates) onto the flat sheet and the south cap
# with a local weighted affine fit to nearby measured places (Gaussian weights, sigma 600 km).
import json, numpy as np
d=json.load(open('onemap.json')); c=json.load(open('cap.json'))
P3=np.array([p[1:4] for p in d['places']]); P2=np.array([p[4:6] for p in d['places']])
CI=np.array(c['idx']); CY=np.array(c['cap'])
def warp(v, src, dst, maxd):
    u=v/np.linalg.norm(v); e=np.cross([0,0,1],u); e=e/np.linalg.norm(e) if np.linalg.norm(e)>1e-9 else np.array([1.,0,0]); n=np.cross(u,e)
    dd=np.linalg.norm(src-v,axis=1); k=np.argsort(dd)[:12]
    if dd[k[0]]>maxd: return None
    w=np.exp(-(dd[k]/600)**2/2)+1e-6; X=np.c_[np.ones(len(k)),(src[k]-v)@e,(src[k]-v)@n]
    sw=np.sqrt(w)[:,None]; A,*_=np.linalg.lstsq(X*sw,dst[k]*sw,rcond=None); return A[0]
L2=[];LC=[]
for p in d['land']:
    a=np.array(p).reshape(-1,3)
    L2.append([round(float(x),1) for v in a for x in warp(v,P3,P2,1e9)])
    q=[]
    for v in a:
        r=warp(v,P3[CI],CY,900); q.extend([None,None,None] if r is None else [round(float(x),1) for x in r])
    LC.append(q)
d['land2']=L2; c['land']=LC
json.dump(d,open('onemap.json','w'),separators=(',',':')); json.dump(c,open('cap.json','w'),separators=(',',':'))
print('ok', sum(x is not None for p in LC for x in p[::3]),'cap verts kept')
