# Step 2: shape from distances only. No lat/lon, no globe, no plane is given to the fit.
import json, numpy as np, heapq
from scipy.optimize import minimize
from scipy.sparse.csgraph import shortest_path, connected_components
from scipy.sparse import csr_matrix
S=json.load(open('/home/claude/work/sites.json')); D=np.array(S['D']); N=len(D)
CAP=1500.0; K=8
# neighbor edges: K nearest within CAP km
E=set()
for i in range(N):
    o=np.argsort(D[i]); c=0
    for j in o[1:]:
        if D[i,j]>CAP: break
        E.add((min(i,j),max(i,j))); c+=1
        if c>=K: break
E=np.array(sorted(E)); w=D[E[:,0],E[:,1]]
G=csr_matrix((w,(E[:,0],E[:,1])),shape=(N,N)); nc,lab=connected_components(G,directed=False)
keep=np.where(lab==np.bincount(lab).argmax())[0]; dropped=[S['codes'][i] for i in range(N) if lab[i]!=lab[keep[0]]]
idx={int(k):n for n,k in enumerate(keep)}; n=len(keep)
E=np.array([[idx[a],idx[b]] for a,b in E if a in idx and b in idx]); w=D[keep][:,keep][E[:,0],E[:,1]]
G=csr_matrix((w,(E[:,0],E[:,1])),shape=(n,n)); SP=shortest_path(G,directed=False)
def cmds(Dm,dim):
    J=np.eye(len(Dm))-1/len(Dm); B=-.5*J@(Dm**2)@J; v,U=np.linalg.eigh(B); o=np.argsort(v)[::-1][:dim]
    return U[:,o]*np.sqrt(np.maximum(v[o],0)), v[np.argsort(v)[::-1][:5]]
def stress(dim,X0):
    def f(x):
        X=x.reshape(-1,dim); d=X[E[:,0]]-X[E[:,1]]; L=np.linalg.norm(d,axis=1)+1e-9; r=(L-w)/w
        g=np.zeros_like(X); c=(2*r/w/L)[:,None]*d; np.add.at(g,E[:,0],c); np.add.at(g,E[:,1],-c); return (r*r).sum(),g.ravel()
    best=None
    for X in X0:
        o=minimize(f,X.ravel(),jac=True,method='L-BFGS-B',options={'maxiter':20000,'maxfun':40000})
        if best is None or o.fun<best.fun: best=o
    X=best.x.reshape(-1,dim); L=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1); return X,(L-w)/w
rng=np.random.default_rng(1)
X3i,ev=cmds(SP,3); X2i,_=cmds(SP,2)
X3a,r3a=stress(3,[X3i]+[rng.normal(0,4000,(n,3)) for _ in range(2)])   # stage A: local edges only (flexible over ocean gaps)
STAGEA={'rms':float(np.sqrt((r3a**2).mean()))}

starts2=[X2i]+[rng.normal(0,4000,(n,2)) for _ in range(3)]
X2,r2=stress(2,starts2)
# intrinsic curvature: angle sum around each place from measured lengths only (law of cosines)
Dk=D[keep][:,keep]; nb=[[] for _ in range(n)]
for a,b in E: nb[a].append(b); nb[b].append(a)
defects=[]
for v in range(n):
    m=nb[v]
    if len(m)<5: continue
    # order neighbors around v using a local 2D layout made from the measured distances among v and its neighbors
    loc=[v]+m; Y,_=cmds(Dk[np.ix_(loc,loc)],2); Y-=Y[0]; ang=np.arctan2(Y[1:,1],Y[1:,0]); o=[m[i] for i in np.argsort(ang)]
    gaps=np.diff(np.sort(ang)); 
    if np.r_[gaps,2*np.pi-(np.sort(ang)[-1]-np.sort(ang)[0])].max()>np.pi*0.75: continue   # edge of the network (ocean gap): skip
    tot=0; area=0; ok=True
    for i in range(len(o)):
        p,q=o[i],o[(i+1)%len(o)]; a,b,c=Dk[v,p],Dk[v,q],Dk[p,q]
        cs=(a*a+b*b-c*c)/(2*a*b)
        if abs(cs)>1: ok=False; break
        t=np.arccos(cs); tot+=t; area+=0.5*a*b*np.sin(t)
    if not ok: continue
    dfc=2*np.pi-tot; defects.append((v,float(np.degrees(dfc)),float(area/3),float(np.sqrt(area/3/dfc)) if dfc>0 else None))
dd=np.array([d[1] for d in defects]); Rs=np.array([d[3] for d in defects if d[3]]); Rm=float(np.median(Rs))
# stage B: turn every measured surface distance into a straight-line distance using the curvature just measured, embed all pairs,
# then let the local edges alone pull the shape (removes the constant-curvature step wherever the local data disagree)
Dk_all=D[keep][:,keep]; CH=2*Rm*np.sin(np.minimum(Dk_all/(2*Rm),np.pi/2)); XB,evB=cmds(CH,3); STAGEA['evB']=evB.tolist()
# stage C: every pair up to 4,000 km, as straight lines. Converting a surface distance s to a straight line needs the curvature,
# but for s <= 4,000 km a 10 km error in that radius changes the straight line by only s^3/(12 R^3) x 10 km = 0.3 km, so this step
# barely depends on the radius used and makes the network rigid across the ocean gaps.
EL=np.array([(i,j) for i in range(n) for j in range(i+1,n) if Dk_all[i,j]<=4000]); wl=CH[EL[:,0],EL[:,1]]
E_loc,w_loc=E,w; E,w=EL,wl; XC,_=stress(3,[XB]); E,w=E_loc,w_loc; STAGEA['pairsC']=len(EL)
X3=XC; L=np.linalg.norm(X3[E[:,0]]-X3[E[:,1]],axis=1); r3=(L-w)/w   # residuals reported against the measured local edges
u,s_,vt=np.linalg.svd(X3-X3.mean(0)); plane_rms=float(s_[2]/np.sqrt(n))
A_=np.c_[2*X3,np.ones(n)]; b_=(X3**2).sum(1); sol=np.linalg.lstsq(A_,b_,rcond=None)[0]; C=sol[:3]; R=float(np.sqrt(sol[3]+C@C))
rad=np.linalg.norm(X3-C,axis=1); sph_rms=float(np.sqrt(((rad-R)**2).mean())); X3=X3-C
out={'cap_km':CAP,'k':K,'n_in':N,'n':n,'dropped':dropped,'edges':len(E),
 'keep':[int(k) for k in keep],'X3':np.round(X3,1).tolist(),'X2':np.round(X2-X2.mean(0),1).tolist(),
 'edge_rms3':float(np.sqrt((r3**2).mean())),'edge_rms2':float(np.sqrt((r2**2).mean())),'edge_max3':float(abs(r3).max()),'edge_max2':float(abs(r2).max()),
 'stageA':STAGEA,'edge_len_median':float(np.median(w)),'cmds_eig':ev.tolist(),
 'plane_rms_km':plane_rms,'sphere_R_km':R,'sphere_rms_km':sph_rms,
 'defects':[[int(v),round(a,4),round(ar,1),(round(r,1) if r else None)] for v,a,ar,r in defects],
 'defect_median_deg':float(np.median(dd)),'defect_n':len(dd),'R_from_defect_median':float(np.median(Rs)),'R_from_defect_iqr':[float(np.percentile(Rs,25)),float(np.percentile(Rs,75))],
 'E':E.tolist()}
json.dump(out,open('/home/claude/work/shape.json','w'))
for k in ['stageA','n','edges','dropped','edge_rms3','edge_rms2','edge_max3','edge_max2','edge_len_median','plane_rms_km','sphere_R_km','sphere_rms_km','defect_median_deg','defect_n','R_from_defect_median','R_from_defect_iqr','cmds_eig']: print(k,out[k])
