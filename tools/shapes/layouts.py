# Best placement of the places on each candidate shape, fitted to the measured neighbor distances.
# Fixes after review: exact/sparse Jacobians (fits run to convergence) and many starts per shape.
# Starting layouts include "unfoldings" of the free 3D fit around 8 different places. That only picks where the
# optimizer starts; every place then moves freely on the candidate shape. No latitude or longitude is used.
import json, math, numpy as np, time
from scipy.optimize import minimize, least_squares
from scipy.sparse import lil_matrix
W='/home/claude/work/'
S=json.load(open(W+'sites.json')); H=json.load(open(W+'shape.json'))
keep=H['keep']; n=len(keep); codes=[S['codes'][i] for i in keep]; ci={c:i for i,c in enumerate(codes)}
D=np.array(S['D'])[np.ix_(keep,keep)]; E=np.array(H['E']); w=D[E[:,0],E[:,1]]; m=len(E)
X3=np.array(H['X3']); R=H['sphere_R_km']; U=X3/np.linalg.norm(X3,axis=1,keepdims=True)
CENT=[c for c in ['KDEN','UHMA','SCEL','RJTT','GMMN','NZCH','FIMP','VOSTOK'] if c in ci]
def rmsof(X): L=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1); r=(L-w)/w; return float(np.sqrt((r*r).mean())),float(abs(r).max())
def azi(cname,f0=None):
    c=U[ci[cname]]; ang=np.arccos(np.clip(U@c,-1,1)); e1=np.cross(c,[0,0,1.0]); e1/=np.linalg.norm(e1); e2=np.cross(c,e1); az=np.arctan2(U@e2,U@e1)
    if f0 is None: r=R*ang
    else:
        rr=np.linspace(0,80000,8001); s=np.concatenate([[0],np.cumsum(np.sqrt(1+((rr[1:]+rr[:-1])/2/(2*f0))**2)*np.diff(rr))]); r=np.interp(R*ang,s,rr)
    return np.c_[r*np.cos(az),r*np.sin(az)]
def stress2(X0):
    def f(x):
        X=x.reshape(-1,2); d=X[E[:,0]]-X[E[:,1]]; L=np.linalg.norm(d,axis=1)+1e-9; r=(L-w)/w
        g=np.zeros_like(X); c=(2*r/w/L)[:,None]*d; np.add.at(g,E[:,0],c); np.add.at(g,E[:,1],-c); return (r*r).sum(),g.ravel()
    o=minimize(f,X0.ravel(),jac=True,method='L-BFGS-B',options={'maxiter':50000,'maxfun':100000}); return o.x.reshape(-1,2),o.message
def sparsity(per,glob):
    A=lil_matrix((m,n*per+glob),dtype=int)
    for e,(i,j) in enumerate(E):
        for q in range(per): A[e,i*per+q]=1; A[e,j*per+q]=1
        for g_ in range(glob): A[e,n*per+g_]=1
    return A
LOG={}
# ---- plane
t=time.time(); best=None
for name,X0 in [('isomap',np.array(H['X2']))]+[('unfold@'+c,azi(c)) for c in CENT]:
    X,msg=stress2(X0); r=rmsof(np.c_[X,np.zeros(n)])
    print('plane',name,r,msg,flush=True)
    if best is None or r[0]<best[0][0]: best=(r,X,name)
LOG['plane']={'rms':best[0],'start':best[2],'secs':round(time.time()-t)}; Pplane=np.c_[best[1],np.zeros(n)]
# ---- bowl (concave paraboloid z = r^2/4f)
def bowlX(p): xy=p[:-1].reshape(-1,2); f=math.exp(min(p[-1],30)); return np.c_[xy,(xy**2).sum(1)/(4*f)]
def resb(p): X=bowlX(p); return (np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)-w)/w
Ab=sparsity(2,1); t=time.time(); best=None
for c in CENT[:4]:
    for f0 in [1500,2500,5000,15000,1e5]:
        o=least_squares(resb,np.r_[azi(c,f0).ravel(),math.log(f0)],jac_sparsity=Ab,method='trf',x_scale='jac',max_nfev=400)
        r=rmsof(bowlX(o.x)); print('bowl',c,f0,r,'f',round(math.exp(o.x[-1])),o.status,o.nfev,round(time.time()-t),flush=True)
        if best is None or r[0]<best[0][0]: best=(r,o.x,f'unfold@{c}, f0={f0:g}',o.status)
pb=best[1]; LOG['bowl']={'rms':best[0],'start':best[2],'status':int(best[3]),'f':math.exp(pb[-1])}; Pbowl=bowlX(pb)
# ---- torus (ring: R0 >= r0), people on the outside
def torX(p):
    th=p[0:2*n:2]; ph=p[1:2*n:2]; r0=math.exp(min(p[-2],30)); R0=r0+math.exp(min(p[-1],30))
    return np.c_[(R0+r0*np.cos(ph))*np.cos(th),(R0+r0*np.cos(ph))*np.sin(th),r0*np.sin(ph)]
def rest(p): X=torX(p); return (np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)-w)/w
At=sparsity(2,2); t=time.time(); best=None; starts=[]
rng=np.random.default_rng(3)
for axis in [np.array([0,0,1.0]),np.array([1.0,0,0]),np.array([0,1.0,0])]:
    a=axis; b=np.cross(a,[0.3,0.5,0.8]); b/=np.linalg.norm(b); c_=np.cross(a,b)
    th=np.arctan2(U@c_,U@b); lat=np.arcsin(np.clip(U@a,-1,1))
    for mode,ph in [('outer half',lat),('whole tube',2*lat)]:
        for r0,gap in [(3000,200),(6000,3000)]: starts.append((f'axis {axis.tolist()}, {mode}, r0={r0}',th,ph,r0,gap))
Pp=Pplane[:,:2]
for big in [3e4,1e5]:   # nearly flat: places on a tiny patch of a huge torus
    starts.append((f'near-flat r0={big:g}',Pp[:,0]/(2*big),Pp[:,1]/big,big,big))
for name,th,ph,r0,gap in starts:
    p0=np.empty(2*n+2); p0[0:2*n:2]=th; p0[1:2*n:2]=ph; p0[-2]=math.log(r0); p0[-1]=math.log(gap)
    o=least_squares(rest,p0,jac_sparsity=At,method='trf',x_scale='jac',max_nfev=400)
    r=rmsof(torX(o.x)); r0f=math.exp(o.x[-2]); R0f=r0f+math.exp(o.x[-1]); print('torus',name,r,'r0',round(r0f),'R0',round(R0f),o.status,o.nfev,round(time.time()-t),flush=True)
    if best is None or r[0]<best[0][0]: best=(r,o.x,name,o.status)
pt=best[1]; LOG['torus']={'rms':best[0],'start':best[2],'status':int(best[3]),'r0':math.exp(pt[-2]),'R0':math.exp(pt[-2])+math.exp(pt[-1])}
np.savez(W+'layouts.npz',plane=Pplane,bowl=Pbowl,bowl_f=LOG['bowl']['f'],torus=torX(pt),tor_th=pt[0:2*n:2],tor_ph=pt[1:2*n:2],tor_r0=LOG['torus']['r0'],tor_R0=LOG['torus']['R0'])
json.dump(LOG,open(W+'layouts_log.json','w'),indent=1); print(LOG)
