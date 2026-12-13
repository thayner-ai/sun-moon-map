# Dimensions test and shape-free atlas. Inputs: work/sites.json, work/shape.json (neighbor edges, measured surface distances).
import json, numpy as np, math
from scipy.optimize import minimize
W='/home/claude/work/'
S=json.load(open(W+'sites.json')); H=json.load(open(W+'shape.json')); keep=H['keep']
D=np.array(S['D'])[np.ix_(keep,keep)]; E=np.array(H['E']); w=D[E[:,0],E[:,1]]; n=len(keep)
def stress(X0,E=E,w=w):
    dim=X0.shape[1]
    def f(x):
        X=x.reshape(-1,dim); d=X[E[:,0]]-X[E[:,1]]; L=np.linalg.norm(d,axis=1)+1e-9; r=(L-w)/w
        g=np.zeros_like(X); c=(2*r/w/L)[:,None]*d; np.add.at(g,E[:,0],c); np.add.at(g,E[:,1],-c); return (r*r).sum(),g.ravel()
    o=minimize(f,X0.ravel(),jac=True,method='L-BFGS-B',options={'maxiter':30000,'maxfun':60000}); X=o.x.reshape(-1,dim)
    L=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1); return X,(L-w)/w
rng=np.random.default_rng(7); dims=[]
X3ref=np.array(H['X3'])
import os
PREV=json.load(open(W+'dims_atlas.json')) if os.path.exists(W+'dims_atlas.json') else None
PREV=None
for dim in [2,3,4,5]:
    best=None
    for s in range(4):
        X0=rng.normal(0,5000,(n,dim))
        if dim>2 and best is not None: pass
        X,r=stress(X0)
        rms=float(np.sqrt((r**2).mean()))
        if best is None or rms<best[0]: best=(rms,float(abs(r).max()),X)
    rand=(best[0],best[1]); seed='random'
    # also start from the best lower-dimension result padded with small noise (so a higher dimension is never worse by bad luck)
    if dims:
        Xp=np.c_[dims[-1]['X'],np.zeros((n,dim-dims[-1]['X'].shape[1]))]; X,r=stress(Xp); rms=float(np.sqrt((r**2).mean()))
        if rms<best[0]: best=(rms,float(abs(r).max()),X); seed='best %dD result + a zero extra axis'%(dim-1)
    if dim==3:
        X,r=stress(X3ref); rms=float(np.sqrt((r**2).mean()))
        if rms<best[0]: best=(rms,float(abs(r).max()),X); seed='fit-3d result'
    Xc=best[2]-best[2].mean(0); sv=np.linalg.svd(Xc,compute_uv=False)
    dims.append({'dim':dim,'rms':best[0],'max':best[1],'rand_rms':rand[0],'rand_max':rand[1],'seed':seed,'sv':(sv/sv[0]).tolist(),'X':best[2]})
    print(dim,best[0],best[1],(sv/sv[0]).round(4))
# atlas: patches around evenly spaced centers; each laid flat by its own distances (all pairs inside the patch)
def cmds(Dm,dim=2):
    J=np.eye(len(Dm))-1/len(Dm); B=-.5*J@(Dm**2)@J; v,U=np.linalg.eigh(B); o=np.argsort(v)[::-1][:dim]; return U[:,o]*np.sqrt(np.maximum(v[o],0))
centers=[]; left=set(range(n))
order=list(rng.permutation(n))
for i in order:   # greedy: a new center whenever no center is within 1,100 km
    if all(D[i,c]>900 for c in centers): centers.append(i)
patches=[]
for c in centers:
    mem=[j for j in range(n) if D[c,j]<=750]
    if len(mem)<4: continue
    Dm=D[np.ix_(mem,mem)]; Y=cmds(Dm)
    iu=np.triu_indices(len(mem),1); dm=Dm[iu]; ok=dm>0
    # refine the flat layout on all in-patch pairs
    Ep=np.c_[iu[0],iu[1]][ok]; wp=dm[ok]; Y,r=stress(Y,Ep,wp)
    rms=float(np.sqrt((r**2).mean()))
    patches.append({'c':int(c),'m':[int(x) for x in mem],'xy':np.round(Y-Y[0],1).tolist(),'rms':rms,'max':float(abs(r).max())})
# how big can a piece get and still lie flat? (patch radius vs flat-layout error)
size=[]
for rad in [300,750,1500,3000,5000]:
    rr=[]
    for c in centers[:25]:
        mem=[j for j in range(n) if D[c,j]<=rad]
        if len(mem)<5: continue
        Dm=D[np.ix_(mem,mem)]; Y=cmds(Dm); iu=np.triu_indices(len(mem),1); dm=Dm[iu]; ok=dm>0
        Y,r=stress(Y,np.c_[iu[0],iu[1]][ok],dm[ok]); rr.append(float(np.sqrt((r**2).mean())))
    size.append([rad,float(np.median(rr)),len(rr)]); print('size',rad,np.median(rr),len(rr))
# gap angle at each center: angles around the center to its neighbors from measured lengths (same as fit-3d proof 2)
dm_=json.load(open(W+'shape.json'))['defects']; gaps=[d[1] for d in dm_]
out={'dims':PREV['dims'] if PREV else [{k:v for k,v in d.items() if k!='X'} for d in dims],'flat2d':PREV['flat2d'] if PREV else np.round(dims[0]['X']-dims[0]['X'].mean(0),0).tolist(),
 'patches':patches,'gap_total_deg':float(sum(gaps)),'gap_n':len(gaps),'gap_median':float(np.median(gaps)),
 'patch_rms_median':float(np.median([p['rms'] for p in patches])),'patch_rms_max':float(max(p['rms'] for p in patches)),'patch_n':len(patches),
 'patches_flat':sum(p['rms']<=0.005 for p in patches),'size':size}
json.dump(out,open(W+'dims_atlas.json','w'))
print({k:out[k] for k in ['gap_total_deg','gap_n','gap_median','patch_rms_median','patch_rms_max','patch_n','patches_flat']})
