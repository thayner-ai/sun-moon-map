# One-magnet test: can a single magnetic dipole explain the 32 observatory readings on each shape?
# Scored with dip angle I and strength F only (they need just the shape's "up"). Declination is reported, not scored.
import json, math, numpy as np
from scipy.optimize import least_squares, minimize
from geographiclib.geodesic import Geodesic
W='/home/claude/work/'
S=json.load(open(W+'sites.json')); H=json.load(open(W+'shape.json')); C=json.load(open(W+'contest.json'))
OBS=json.load(open('/home/claude/sun-moon-map/data/magnetic-observatories.json'))['rows']
keep=H['keep']; n=len(keep); LAT=[S['lat'][i] for i in keep]; LON=[S['lon'][i] for i in keep]
R=C['R']; Rm=H['R_from_defect_median']; g=Geodesic.WGS84
LY=np.load(W+'layouts.npz'); fb=float(LY['bowl_f']); r0=float(LY['tor_r0']); R0=float(LY['tor_R0'])
obs=[]
for code,name,la,lo,rows in OBS:
    Hm,Dm,Zm,_=[sum(x)/3 for x in zip(*rows)]
    obs.append({'c':code,'n':name,'la':la,'lo':lo,'H':Hm,'D':Dm/60,'Z':Zm,'I':math.degrees(math.atan2(Zm,Hm)),'F':math.hypot(Hm,Zm)})
# distances from each observatory to the 8 nearest fitted places (Tier B: from published coordinates)
for o in obs:
    ds=np.array([g.Inverse(o['la'],o['lo'] if o['lo']<=180 else o['lo']-360,LAT[i],LON[i])['s12']/1000 for i in range(n)]); k=np.argsort(ds)[:8]
    o['nb']=k; o['d']=ds[k]
def surf(shape):
    P=np.array(C['shapes'][shape]['P'],float)
    if shape in ('free3d','hollow'):
        def place(o):
            ch=2*Rm*np.sin(o['d']/(2*Rm)); x0=P[o['nb']].mean(0); x0*=R/np.linalg.norm(x0)
            x=minimize(lambda x:((np.linalg.norm(P[o['nb']]-x,axis=1)-ch)**2).sum(),x0).x; x*=R/np.linalg.norm(x)
            u=x/R; return x,(u if shape=='free3d' else -u)
    elif shape=='plane':
        def place(o):
            x=minimize(lambda q:((np.linalg.norm(P[o['nb'],:2]-q,axis=1)-o['d'])**2).sum(),P[o['nb'],:2].mean(0)).x
            return np.r_[x,0.0],np.array([0,0,1.0])
    elif shape=='bowl':
        def place(o):
            X=lambda q:np.r_[q,(q@q)/(4*fb)]
            q=minimize(lambda q:((np.linalg.norm(P[o['nb']]-X(q),axis=1)-o['d'])**2).sum(),P[o['nb'],:2].mean(0)).x
            nv=np.r_[-q/(2*fb),1.0]; return X(q),nv/np.linalg.norm(nv)
    else:
        def place(o):
            th0=np.arctan2(P[o['nb'],1],P[o['nb'],0]); rho=np.hypot(P[o['nb'],0],P[o['nb'],1]); ph0=np.arctan2(P[o['nb'],2],rho-R0)
            X=lambda p:np.array([(R0+r0*math.cos(p[1]))*math.cos(p[0]),(R0+r0*math.cos(p[1]))*math.sin(p[0]),r0*math.sin(p[1])])
            p=minimize(lambda p:((np.linalg.norm(P[o['nb']]-X(p),axis=1)-o['d'])**2).sum(),[math.atan2(np.sin(th0).mean(),np.cos(th0).mean()),math.atan2(np.sin(ph0).mean(),np.cos(ph0).mean())]).x
            return X(p),np.array([math.cos(p[1])*math.cos(p[0]),math.cos(p[1])*math.sin(p[0]),math.sin(p[1])])
    return P,place
def field(c,m,x):
    r=x-c; L=np.linalg.norm(r,axis=1,keepdims=True); rh=r/L; return (3*(rh*m).sum(1,keepdims=True)*rh-m)/L**3
def IF(B,up):
    Z=-(B*up).sum(1); Ht=np.linalg.norm(B+Z[:,None]*up,axis=1); return np.degrees(np.arctan2(Z,Ht)),np.linalg.norm(B,axis=1)
out={'obs':[{k:(v if not isinstance(v,np.ndarray) else None) for k,v in o.items() if k not in ('nb','d')} for o in obs],'shapes':{}}
Iobs=np.array([o['I'] for o in obs]); Fobs=np.array([o['F'] for o in obs])
import sys
rng=np.random.default_rng(int(sys.argv[1]) if len(sys.argv)>1 else 5)
for shape in ['plane','free3d','hollow','bowl','torus']:
    P,place=surf(shape); XU=[place(o) for o in obs]; X=np.array([a for a,b in XU]); UP=np.array([b for a,b in XU])
    scale=np.median(np.linalg.norm(X-X.mean(0),axis=1))
    def res(p,pin=None):
        c=pin if pin is not None else p[:3]*scale; m=p[-3:]
        B=field(c,m,X); I,F=IF(B,UP); return np.r_[(I-Iobs)/5.0,np.log(np.maximum(F,1e-30)/Fobs)/0.10]
    best=None
    cands=[X.mean(0)/scale, (X.mean(0)-UP.mean(0)*scale*0.5)/scale, np.zeros(3)]+[rng.normal(0,1,3) for _ in range(20)]
    for c0 in cands:
        for _ in range(3):
            u=rng.normal(0,1,3); u/=np.linalg.norm(u)
            # pick the moment size that matches the median strength for this start
            B=field(c0*scale,u,X); k=np.median(Fobs/np.linalg.norm(B,axis=1)); p0=np.r_[c0,u*k]
            try: o=least_squares(res,p0,x_scale='jac',max_nfev=6000,ftol=1e-12,xtol=1e-12,gtol=1e-12)
            except Exception: continue
            if best is None or o.cost<best.cost: best=o
    p=best.x; c=p[:3]*scale; m=p[3:]; B=field(c,m,X); I,F=IF(B,UP)
    dI=I-Iobs; dF=F/Fobs-1
    r={'dI_med':float(np.median(abs(dI))),'dF_med':float(np.median(abs(dF))),'dI_max':float(abs(dI).max()),'dF_max':float(abs(dF).max()),
       'pass':bool(np.median(abs(dI))<=5 and np.median(abs(dF))<=0.10),'ls_cost':float(best.cost),'rms_dI':float(np.sqrt((dI**2).mean())),'rms_dF':float(np.sqrt((dF**2).mean())),'n5':int((abs(dI)<=5).sum()),'n10':int((abs(dF)<=0.10).sum()),'dipole_c':c.round(0).tolist(),'dipole_depth':None,
       'per':[[obs[i]['c'],round(float(I[i]),1),round(float(dI[i]),1),round(float(dF[i])*100,1)] for i in range(len(obs))],'X':X.round(0).tolist()}
    if shape in ('free3d','hollow'):
        r['dipole_from_center_km']=float(np.linalg.norm(c))
        pin=np.zeros(3); o2=least_squares(lambda q:res(np.r_[0,0,0,q],pin=pin),m,x_scale='jac',max_nfev=3000)
        B=field(pin,o2.x,X); I2,F2=IF(B,UP); r['pinned']={'dI_med':float(np.median(abs(I2-Iobs))),'dF_med':float(np.median(abs(F2/Fobs-1)))}
        # tilt of the fitted magnet against the fitted Sun's daily axis (both from this shape's own fits)
        tr=np.array(C['shapes'][shape]['track'],float); tr=tr/np.linalg.norm(tr,axis=1,keepdims=True); tc=tr-tr.mean(0); ax=np.linalg.svd(tc)[2][2]   # directions only: the far Sun's distance is not pinned down
        r['tilt_deg']=float(math.degrees(math.acos(min(1,abs(ax@(m/np.linalg.norm(m)))))))   # tilt of the free (best-fit) magnet
    else:
        # depth of the magnet below the nearest place (negative = above the surface)
        dmin=np.argmin(np.linalg.norm(X-c,axis=1)); r['dipole_depth']=float(-(c-X[dmin])@UP[dmin])
    # declination (reported, not scored): north = the shape's own Sun-circle axis laid flat at each observatory.
    # Distances can't tell a shape from its mirror image, and the axis has two ends, so all 4 choices are tried and the best is reported.
    tr=np.array(C['shapes'][shape]['track'],float)
    if shape=='free3d': tr=tr/np.linalg.norm(tr,axis=1,keepdims=True)
    ax=np.linalg.svd(tr-tr.mean(0))[2][2]; Dobs=np.array([o['D'] for o in obs]); dres=[]
    nt=ax[None,:]-(UP@ax)[:,None]*UP; ok=np.linalg.norm(nt,axis=1)>0.05
    if ok.sum()>=len(obs)//2:
        nt=nt/np.maximum(np.linalg.norm(nt,axis=1,keepdims=True),1e-12)
        for sn in (1,-1):
            for ch in (1,-1):
                N_=sn*nt; E_=ch*np.cross(N_,UP); Dp=np.degrees(np.arctan2((B*E_).sum(1),(B*N_).sum(1)))
                dd=(Dp-Dobs+180)%360-180; dres.append(float(np.median(abs(dd[ok]))))
        r['dD_med']=min(dres); r['dD_options']=dres; r['dD_n']=int(ok.sum())
    else: r['dD_med']=None; r['dD_note']='the Sun-circle axis stands straight up, so it gives no north direction'
    out['shapes'][shape]=r
    print(shape,{k:r[k] for k in ('dI_med','dF_med','dI_max','dF_max','pass')},r.get('pinned'),r.get('tilt_deg'),r.get('dipole_depth'),r.get('dipole_from_center_km'),flush=True)
json.dump(out,open(W+'magnet.json','w'))
