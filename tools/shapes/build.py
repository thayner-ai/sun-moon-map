# Merge the dimensions test, atlas and contest into data/shapes.json (plus unfolded-net layout for drawing).
import json, numpy as np
W='/home/claude/work/'
DA=json.load(open(W+'dims_atlas.json')); C=json.load(open(W+'contest.json')); H=json.load(open(W+'shape.json')); S=json.load(open(W+'sites.json'))
X2=np.array(H['X2']); flat_rms=H['edge_rms2']
net=[]
for p in DA['patches']:
    m=p['m']; Y=np.array(p['xy']); T=X2[m]
    Yc=Y-Y.mean(0); Tc=T-T.mean(0); U,s,Vt=np.linalg.svd(Yc.T@Tc); Rm=U@Vt
    if np.linalg.det(Rm)<0: U[:,-1]*=-1; Rm=U@Vt      # rotate only, never mirror or stretch: each patch keeps its measured size
    Z=Yc@Rm+T.mean(0); hull=[]
    from scipy.spatial import ConvexHull
    if len(m)>=3:
        try: hull=ConvexHull(Z).vertices.tolist()
        except Exception: hull=list(range(len(m)))
    net.append({'c':p['c'],'m':m,'xy':np.round(Z,0).tolist(),'hull':hull,'rms':p['rms']})
area=sum(d[2] for d in H['defects'])
out={'dims':DA['dims'],'flat_isomap_rms':flat_rms,'net':net,'atlas':{k:DA[k] for k in ['gap_total_deg','gap_n','gap_median','patch_rms_median','patch_rms_max','patch_n','patches_flat','size']},
     'fan_area_km2':area,'codes':[S['codes'][i] for i in H['keep']],'names':[S['names'][i] for i in H['keep']],'edges':H['E'],**C}
import math
def clean(x):
    if isinstance(x,float) and not math.isfinite(x): return None   # infinite radius (flat ground) is written as null
    if isinstance(x,dict): return {k:clean(v) for k,v in x.items()}
    if isinstance(x,list): return [clean(v) for v in x]
    return x
json.dump(clean(out),open('data/shapes.json','w'),separators=(',',':'),allow_nan=False)
print('ok',len(json.dumps(out))//1024,'KB','fan area',area)
