# Contest of shapes: each shape gets its own best placement of the places, its own best Sun/Moon positions,
# and one global light-bending curvature (kappa, 1/km; + bends rays toward the ground). Then every proof is scored.
import json, math, numpy as np, sys
from scipy.optimize import minimize
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import shortest_path
from geographiclib.geodesic import Geodesic
W='/home/claude/work/'
S=json.load(open(W+'sites.json')); H=json.load(open(W+'shape.json')); AN=json.load(open(W+'angles.json'));
keep=H['keep']; n=len(keep); codes=[S['codes'][i] for i in keep]; ci={c:i for i,c in enumerate(codes)}
D=np.array(S['D'])[np.ix_(keep,keep)]; E=np.array(H['E']); w=D[E[:,0],E[:,1]]
X3=np.array(H['X3']); R=H['sphere_R_km']
def stress_generic(param_to_X, p0, dist='chord'):
    def f(p):
        X=param_to_X(p); L=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1); r=(L-w)/w; return (r*r).sum()
    o=minimize(f,p0,method='L-BFGS-B',options={'maxiter':4000,'maxfun':400000}); return o.x
SH={}
LY=np.load(W+'layouts.npz')   # from layouts.py (converged, many starts)
Pp=LY['plane']; SH['plane']={'P':Pp,'N':np.tile([0,0,1.0],(n,1)),'Kfun':lambda i:0.0,'Rloc':lambda i:math.inf,'shape_k':0,'label':'Infinite plane'}
SH['free3d']=None  # filled below
Qm=np.c_[X3[:,0]**2,X3[:,1]**2,X3[:,2]**2,X3[:,0]*X3[:,1],X3[:,0]*X3[:,2],X3[:,1]*X3[:,2],X3]; qc=np.linalg.lstsq(Qm,np.ones(n),rcond=None)[0]
QA=np.array([[qc[0],qc[3]/2,qc[4]/2],[qc[3]/2,qc[1],qc[5]/2],[qc[4]/2,qc[5]/2,qc[2]]]); QB=qc[6:]
N3=2*X3@QA+QB; N3/=np.linalg.norm(N3,axis=1,keepdims=True); N3[(N3*X3).sum(1)<0]*=-1
# free 3D and hollow shell are scored on the same round surface (radius R), so both count one shape setting
SH['free3d']={'P':X3,'N':N3,'Kfun':lambda i:1/R**2,'Rloc':lambda i:R,'shape_k':1,'label':'Free 3D (fit-3d)'}
U3=X3/np.linalg.norm(X3,axis=1,keepdims=True); Ph=U3*R
SH['hollow']={'P':Ph,'N':-U3,'Kfun':lambda i:1/R**2,'Rloc':lambda i:-R,'shape_k':1,'label':'Hollow shell (inside)'}
Pb=LY['bowl']; fb=float(LY['bowl_f'])
Nb=np.c_[-Pb[:,0]/(2*fb),-Pb[:,1]/(2*fb),np.ones(n)]; Nb/=np.linalg.norm(Nb,axis=1,keepdims=True)
def Kb(i): r2=(Pb[i,:2]**2).sum(); return (1/(4*fb*fb))/(1+r2/(4*fb*fb))**2
SH['bowl']={'P':Pb,'N':Nb,'Kfun':Kb,'Rloc':lambda i:-1/math.sqrt(Kb(i)),'shape_k':1,'f':fb,'label':'Bowl (concave)'}
Pt=LY['torus']; r0=float(LY['tor_r0']); R0=float(LY['tor_R0']); php=LY['tor_ph']; thp=LY['tor_th']
Nt=np.c_[np.cos(php)*np.cos(thp),np.cos(php)*np.sin(thp),np.sin(php)]
def Kt(i): return math.cos(php[i])/(r0*(R0+r0*math.cos(php[i])))
SH['torus']={'P':Pt,'N':Nt,'Kfun':Kt,'Rloc':lambda i:(1/math.sqrt(Kt(i)) if Kt(i)>0 else math.inf),'shape_k':2,'R0':R0,'r0':r0,'label':'Torus (any hole size)'}
# dense-grid surface distance for the bowl and torus (shortest path over a fine mesh of the surface itself, 16 directions)
from scipy.sparse.csgraph import dijkstra
STEPS=[(1,0),(0,1),(1,1),(1,-1),(2,1),(1,2),(2,-1),(1,-2)]
def grid_graph(XYZ,shape,wrap):
    ny,nx=shape; idx=np.arange(ny*nx).reshape(ny,nx); I=[];J=[];L=[]
    for dy,dx in STEPS:
        a=idx; b=np.roll(np.roll(idx,-dy,0),-dx,1)
        mask=np.ones_like(idx,bool)
        if not wrap:
            if dy>0: mask[-dy:,:]=False
            if dx>0: mask[:,-dx:]=False
            if dx<0: mask[:,:(-dx)]=False
        a=a[mask];b=b[mask]; I.append(a);J.append(b);L.append(np.linalg.norm(XYZ[a]-XYZ[b],axis=1))
    I=np.concatenate(I);J=np.concatenate(J);L=np.concatenate(L)
    return csr_matrix((L,(I,J)),shape=(ny*nx,ny*nx))
def bowl_grid():
    ext=np.abs(Pb[:,:2]).max()*1.15; g_=np.linspace(-ext,ext,601); xx,yy=np.meshgrid(g_,g_); XYZ=np.c_[xx.ravel(),yy.ravel(),(xx.ravel()**2+yy.ravel()**2)/(4*fb)]
    return XYZ,grid_graph(XYZ,xx.shape,False)
def torus_grid():
    th=np.linspace(-np.pi,np.pi,720,endpoint=False); ph=np.linspace(-np.pi,np.pi,360,endpoint=False); TT,PP=np.meshgrid(th,ph)
    XYZ=np.c_[((R0+r0*np.cos(PP))*np.cos(TT)).ravel(),((R0+r0*np.cos(PP))*np.sin(TT)).ravel(),(r0*np.sin(PP)).ravel()]
    return XYZ,grid_graph(XYZ,TT.shape,True)
GRID={}
# ---------- distances on each shape
def surf_dist(sh,i,j):
    P=SH[sh]['P']
    if sh in ('free3d','hollow'):
        a=P[i]/np.linalg.norm(P[i]); b=P[j]/np.linalg.norm(P[j]); return R*math.acos(np.clip(a@b,-1,1))
    if sh=='plane': return float(np.linalg.norm(P[i]-P[j]))
    # bowl, torus: shortest path over a fine mesh of the surface (about 1-3% long because the mesh allows 16 directions)
    if sh not in GRID: GRID[sh]=bowl_grid() if sh=='bowl' else torus_grid()
    XYZ,G=GRID[sh]; a_=int(np.argmin(np.linalg.norm(XYZ-P[i],axis=1))); b_=int(np.argmin(np.linalg.norm(XYZ-P[j],axis=1)))
    return float(dijkstra(G,directed=False,indices=a_)[b_])
out={'shapes':{}}
for k,sh in SH.items():
    P=sh['P']
    if k in ('free3d','hollow'):
        u=P/np.linalg.norm(P,axis=1,keepdims=True); L=R*np.arccos(np.clip((u[E[:,0]]*u[E[:,1]]).sum(1),-1,1))
    else: L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)
    r=(L-w)/w; rss=float((r*r).sum()); Ne=len(r); kk=2*n+sh['shape_k']
    sh['dist']={'rms':float(np.sqrt((r*r).mean())),'max':float(abs(r).max()),'bic':Ne*math.log(rss/Ne)+kk*math.log(Ne),'k':kk}
    print(k,sh['dist'],{x:sh[x] for x in ('f','R0','r0') if x in sh}); sys.stdout.flush()
# ---------- Sun fits with light bending
def alt_app(Sp,P,N,kap):
    d=Sp-P; L=np.linalg.norm(d,axis=1); g=np.arcsin(np.clip((d*N).sum(1)/L,-1,1)); b=np.arcsin(np.clip(kap*L/2,-1,1)); return np.degrees(g+b)
def unit(a,b): return np.array([math.cos(a)*math.cos(b),math.cos(a)*math.sin(b),math.sin(a)])
def fit_sun(k,obs,kap):
    sh=SH[k]; P,N=sh['P'],sh['N']; m=obs>5; idx=np.where(m)[0]; o=obs[m]
    if len(idx)<4: return None,99,len(idx)
    top=idx[np.argmax(o)]; best=None
    def ok(Sp):
        if k=='plane': return Sp[2]>0
        if k=='hollow': return np.linalg.norm(Sp)<R
        if k=='bowl': return True
        return True
    for t in [10,100,1000,5000,2e4,1e5,1e6,1e8]:
        if k=='hollow' and t>2*R: continue
        d0=N[top]; a0,b0=math.asin(np.clip(d0[2],-1,1)),math.atan2(d0[1],d0[0])
        def mk(p): return P[top]+math.exp(min(p[2],25.0))*unit(p[0],p[1])
        def f(p):
            Sp=mk(p); pen=0 if ok(Sp) else 1e4
            return ((alt_app(Sp,P[idx],N[idx],kap)-o)**2).mean()+pen
        r_=minimize(f,[a0,b0,math.log(t)],method='Nelder-Mead',options={'xatol':1e-7,'fatol':1e-9,'maxiter':3000})
        r_=minimize(f,r_.x,method='L-BFGS-B')
        if best is None or r_.fun<best[1]: best=(mk(r_.x),r_.fun)
    Sp=best[0]; res=alt_app(Sp,P[idx],N[idx],kap)-o
    return Sp,float(np.sqrt((res**2).mean())),len(idx)
dec=AN['dec2025']; hourly=list(range(0,144,6)); half=list(range(0,144,3))
KAP=[0,1/1e5,-1/1e5,1/3e4,-1/3e4,1/1e4,-1/1e4,1/6371,-1/6371,1/3000,-1/3000,1/1500,-1/1500]
for k,sh in SH.items():
    grid=[]
    for kap in KAP:
        rm=[fit_sun(k,np.array(dec[t]['Sun']['alt']),kap)[1] for t in hourly]; grid.append([kap,float(np.sqrt(np.mean(np.square(rm))))])
    kb=min(grid,key=lambda g:g[1])[0]
    # refine kappa around the best grid value
    cand=[kb*s for s in (0.5,0.75,1.25,1.5)] if kb!=0 else [1/3e5,-1/3e5]
    for kap in cand:
        rm=[fit_sun(k,np.array(dec[t]['Sun']['alt']),kap)[1] for t in hourly]; grid.append([kap,float(np.sqrt(np.mean(np.square(rm))))])
    kb=min(grid,key=lambda g:g[1])[0]; sh['kappa']=kb; sh['kgrid']=sorted(grid)
    trk=[];rows=[]; rss=0; No=0
    for t in half:
        o=np.array(dec[t]['Sun']['alt']); Sp,rms,m=fit_sun(k,o,kb); trk.append(Sp); rows.append([dec[t]['utc'][11:16],round(rms,3),m]); rss+=rms**2*m; No+=m
    sh['sun_rows']=rows; sh['track']=trk
    sh['sun']={'rms_med':float(np.median([r[1] for r in rows])),'rms_max':float(max(r[1] for r in rows)),'n_pass':sum(r[1]<=0.5 for r in rows),'n':len(rows),
               'bic':No*math.log(rss/No)+(3*len(rows)+1)*math.log(No),'k':3*len(rows)+1}
    print(k,'kappa',kb,sh['sun']); sys.stdout.flush()
# ---------- other proofs
def daylen(alts,step):
    t=0.0
    for q in range(len(alts)):
        a,b=alts[q],alts[(q+1)%len(alts)]
        if a>-0.833 and b>-0.833: t+=step
        elif (a>-0.833)!=(b>-0.833): fr=(a+0.833)/(a-b); t+=step*(fr if a>-0.833 else 1-fr)
    return t
city={'Sydney':('YSSY','14:24:46'),'Buenos Aires':('SABE','14:28:51'),'Cape Town':('FACT','14:25:06'),'New York':('KLGA','9:15:16'),'Tokyo':('RJTT','9:44')}
toMin=lambda s:sum(float(x)*m for x,m in zip(s.split(':'),[60,1,1/60]))
dm={d[0]:d for d in H['defects']}
g=Geodesic.WGS84
def nearest(la,lo): return int(np.argmin([g.Inverse(la,lo,S['lat'][i],S['lon'][i])['s12'] for i in keep]))
iB=nearest(51.80,10.62); iDun=ci['DUNLOP']; iBurj=ci['BURJ']
fl=[('YSSY','SCEL',770,900),('FAOR','YPPH',580,670),('NZAA','SAEZ',720,880),('YSSY','FAOR',870,715),('YPPH','EGLL',1070,1005)]
m18=AN['mar2018']; aug=AN['aug2027'][21]; KATM=0.13/6371
for k,sh in SH.items():
    P,N,kap=sh['P'],sh['N'],sh['kappa']; res={}
    # angle sums
    pred=np.array([sh['Kfun'](v)*d[2]*180/math.pi for v,d in dm.items()]); meas=np.array([d[1] for d in dm.values()])
    res['angles']={'rms':float(np.sqrt(((pred-meas)**2).mean())),'pred_med':float(np.median(pred)),'meas_med':float(np.median(meas))}
    KB=sh['Kfun'](iB); res['gauss']={'R':(1/math.sqrt(KB) if KB>0 else None)}
    res['flights']=[]
    for a,b,to,bk in fl:
        d=surf_dist(k,ci[a],ci[b]); h=(to+bk)/60; res['flights'].append([a,b,round(d,1),round(2*d/h/1.609344,1)])
    # CESAR
    cz={}
    for site in ['CAUDE','GRANADA']:
        i=ci[site]; best=-99
        for r in m18:
            Sp=fit_sun(k,np.array(r['Sun']['alt']),kap)[0]
            if Sp is not None: best=max(best,float(alt_app(Sp,P[[i]],N[[i]],kap)[0]))
        cz[site]=round(best,2)
    res['cesar']=cz
    # day length
    res['daylen']={}
    for nm,(c,pub) in city.items():
        i=ci[c]; al=np.array([alt_app(Sp,P[[i]],N[[i]],kap)[0] for Sp in sh['track']]); res['daylen'][nm]=[round(daylen(al,30),1),pub]
    # dip and Burj: total ray curvature = kappa (shape's own light law) + standard refraction
    def dip(hkm,i):
        Rl=sh['Rloc'](i); c=(0 if Rl==math.inf else 1/Rl)-kap-KATM
        return math.degrees(math.sqrt(2*hkm*c))*60 if c>0 else 0.0
    rate=.25*math.cos(math.radians(25.2))
    res['dip']={'dunlop':round(dip(0.1469136,iDun),2),'burj452':round(dip(.452,iBurj)/60/rate,2),'burj828':round(dip(.828,iBurj)/60/rate,2),'Rd':sh['Rloc'](iDun),'Rb':sh['Rloc'](iBurj)}
    # same-instant size, Aug 2 2027 10:05
    sz={}
    for body in ['Sun','Moon']:
        o=np.array(aug[body]['alt']); dd=np.array(aug[body]['dist']); mm=np.where(o>5)[0]; hi,lo=mm[np.argmax(o[mm])],mm[np.argmin(o[mm])]
        Sp=fit_sun(k,o,kap)[0]; sz[body]={'eph':float(dd[lo]/dd[hi]),'fit':float(np.linalg.norm(Sp-P[lo])/np.linalg.norm(Sp-P[hi])),'h':float(np.linalg.norm(Sp-P[hi]))}
    res['size']=sz
    sh['res']=res
    print(k,json.dumps(res)); sys.stdout.flush()
# ---------- write
o={'R':R,'shapes':{}}
for k,sh in SH.items():
    P=sh['P']; o['shapes'][k]={'label':sh['label'],'kappa':sh['kappa'],'kgrid':sh['kgrid'],'dist':sh['dist'],'sun':sh['sun'],'sun_rows':sh['sun_rows'],'res':sh['res'],
      'P':np.round(P,0).tolist(),'track':[np.round(t,0).tolist() for t in sh['track']],
      'params':{x:sh[x] for x in ('f','R0','r0') if x in sh}}
json.dump(o,open(W+'contest.json','w'),separators=(',',':'))
