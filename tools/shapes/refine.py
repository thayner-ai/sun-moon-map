# Continue the best bowl or torus fit from layouts.py until the optimizer reports convergence (or 4,000 evaluations).
import sys, json, math, numpy as np
sys.argv=sys.argv; which=sys.argv[1]
src=open('/home/claude/sun-moon-map/tools/shapes/layouts.py').read()
head=src[:src.index('LOG={}')]; exec(head)
LY=dict(np.load(W+'layouts.npz'))
if which=='bowl':
    def bowlX(p): xy=p[:-1].reshape(-1,2); f=math.exp(min(p[-1],30)); return np.c_[xy,(xy**2).sum(1)/(4*f)]
    def res(p): X=bowlX(p); return (np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)-w)/w
    p0=np.r_[LY['bowl'][:,:2].ravel(),math.log(float(LY['bowl_f']))]; A=sparsity(2,1); tox=bowlX
else:
    def torX(p):
        th=p[0:2*n:2]; ph=p[1:2*n:2]; r0=math.exp(min(p[-2],30)); R0=r0+math.exp(min(p[-1],30))
        return np.c_[(R0+r0*np.cos(ph))*np.cos(th),(R0+r0*np.cos(ph))*np.sin(th),r0*np.sin(ph)]
    def res(p): X=torX(p); return (np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)-w)/w
    p0=np.empty(2*n+2); p0[0:2*n:2]=LY['tor_th']; p0[1:2*n:2]=LY['tor_ph']; r0=float(LY['tor_r0']); R0=float(LY['tor_R0']); p0[-2]=math.log(r0); p0[-1]=math.log(max(R0-r0,1e-6)); A=sparsity(2,2); tox=torX
o=least_squares(res,p0,jac_sparsity=A,method='trf',x_scale='jac',max_nfev=4000,ftol=1e-12,xtol=1e-12)
r=rmsof(tox(o.x)); print(which,r,o.status,o.message,o.nfev,flush=True)
np.save(W+f'refined_{which}.npy',o.x); json.dump({'rms':r,'status':int(o.status),'message':o.message,'nfev':int(o.nfev)},open(W+f'refined_{which}.json','w'))
# write the refined layout back so contest.py uses it
LY=dict(np.load(W+'layouts.npz'))
if which=='bowl': LY['bowl']=bowlX(o.x); LY['bowl_f']=math.exp(o.x[-1])
else:
    LY['torus']=torX(o.x); LY['tor_th']=o.x[0:2*n:2]; LY['tor_ph']=o.x[1:2*n:2]; LY['tor_r0']=math.exp(o.x[-2]); LY['tor_R0']=math.exp(o.x[-2])+math.exp(o.x[-1])
np.savez(W+'layouts.npz',**LY)
