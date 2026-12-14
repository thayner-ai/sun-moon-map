# Held-out magnetism test. Rules: RULE_DIP.md (written before this ran).
import json, math, sys, numpy as np
from scipy.optimize import least_squares
src=open('/home/claude/sun-moon-map/tools/shapes/magnet.py').read()
setup=src[:src.index("out={'obs'")]          # reuse the exact data loading and per-shape placement
exec(setup)
Iobs=np.array([o['I'] for o in obs]); Fobs=np.array([o['F'] for o in obs])
def fieldK(p,X,scale):
    B=np.zeros_like(X)
    for k in range(len(p)//6): B+=field(p[6*k:6*k+3]*scale,p[6*k+3:6*k+6],X)
    return B
def fit(X,UP,I,F,K,scale,rng,warm=None):
    def res(p):
        Ii,Fi=IF(fieldK(p,X,scale),UP); return np.r_[(Ii-I)/5.0,np.log(np.maximum(Fi,1e-30)/F)/0.10]
    best=None
    starts=[]
    if warm is not None:
        for _ in range(4):
            c=rng.normal(0,.6,3)+X.mean(0)/scale*.5;u=rng.normal(0,1,3);u*=np.linalg.norm(warm[3:6])*0.1/np.linalg.norm(u);starts.append(np.r_[warm,c,u])
    for s in range(24):
        c0=[X.mean(0)/scale*(0.3 if s%2 else 1.0)+rng.normal(0,.6,3) for _ in range(K)]
        p0=[]
        for c in c0:
            u=rng.normal(0,1,3); u/=np.linalg.norm(u); p0+=list(c)+list(u)
        p0=np.array(p0); B=fieldK(p0,X,scale); k=np.median(F/np.linalg.norm(B,axis=1))
        for j in range(K): p0[6*j+3:6*j+6]*=k
        starts.append(p0)
    for p0 in starts:
        try: o=least_squares(res,p0,x_scale='jac',max_nfev=4000)
        except Exception: continue
        if best is None or o.cost<best.cost: best=o
    return best.x
out={}
for shape in sys.argv[1:]:
    P,place=surf(shape); XU=[place(o) for o in obs]; X=np.array([a for a,b in XU]); UP=np.array([b for a,b in XU])
    scale=np.median(np.linalg.norm(X-X.mean(0),axis=1)); out[shape]={}
    W1={}
    for K in (1,2):
        rng=np.random.default_rng(7); pI=[];pF=[]
        for i in range(len(obs)):
            m=np.arange(len(obs))!=i
            p=fit(X[m],UP[m],Iobs[m],Fobs[m],K,scale,rng,warm=W1.get(i) if K==2 else None)
            if K==1: W1[i]=p
            Ii,Fi=IF(fieldK(p,X[i:i+1],scale),UP[i:i+1]); pI.append(Ii[0]);pF.append(Fi[0])
        dI=np.array(pI)-Iobs; dF=np.array(pF)/Fobs-1
        out[shape][K]={'rms_dI':float(np.sqrt((dI**2).mean())),'med_dI':float(np.median(abs(dI))),'rms_dF':float(np.sqrt((dF**2).mean())),
                       'per':[[obs[i]['c'],round(float(dI[i]),1),round(float(dF[i])*100,1)] for i in range(len(obs))]}
        print(shape,K,round(out[shape][K]['rms_dI'],1),'deg',round(out[shape][K]['rms_dF']*100,1),'%',flush=True)
json.dump(out,open(f'/tmp/loo_{sys.argv[1]}.json','w'))
