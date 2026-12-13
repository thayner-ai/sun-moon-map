# Median-targeted magnet fit (written by the Fable reviewer, 12/13/2026). Shows that the committed median rule can be met by a magnet that fits only half the observatories.
# Uses magnet.py's own placement, field() and IF() (everything above its "import sys" line; /tmp/rv2/m.py is a copy
# of tools/shapes/magnet.py with only the output path changed).
# Criterion: max(median|dI|/5 deg, median|F/Fobs-1|/0.10)   (the rule's own quantities; NOT the log ratio)
# Method: 400 random starts x least_squares (linear and soft_l1 loss) on magnet.py's residual, keep the start with
# the lowest criterion, then repeated Nelder-Mead on the criterion itself from the LS best and from that point.
import numpy as np, json, math, sys
src=open('/home/claude/sun-moon-map/tools/shapes/magnet.py').read()
exec(src.split("import sys\nrng=")[0])
from scipy.optimize import least_squares, minimize
SHAPE=sys.argv[1] if len(sys.argv)>1 else 'plane'
rng=np.random.default_rng(1)
P,place=surf(SHAPE); XU=[place(o) for o in obs]; X=np.array([a for a,b in XU]); UP=np.array([b for a,b in XU])
scale=np.median(np.linalg.norm(X-X.mean(0),axis=1))
def met(p):
    B=field(p[:3]*scale,p[3:],X); I,F=IF(B,UP); return np.median(abs(I-Iobs)),np.median(abs(F/Fobs-1))
def res(p):
    B=field(p[:3]*scale,p[3:],X); I,F=IF(B,UP); return np.r_[(I-Iobs)/5.0,np.log(np.maximum(F,1e-30)/Fobs)/0.10]
best=None; bestcrit=(9,None)
for t in range(400):
    c0=rng.normal(0,1,3)*rng.choice([0.3,1,3,10]); u=rng.normal(0,1,3); u/=np.linalg.norm(u)
    B=field(c0*scale,u,X); k=np.median(Fobs/np.linalg.norm(B,axis=1)); p0=np.r_[c0,u*k]
    for loss in ('linear','soft_l1'):
        try: o=least_squares(res,p0,x_scale='jac',loss=loss,max_nfev=3000)
        except Exception: continue
        a,b=met(o.x); cr=max(a/5,b/0.1)
        if cr<bestcrit[0]: bestcrit=(cr,o.x,a,b,loss)
        if loss=='linear' and (best is None or o.cost<best.cost): best=o
crit=lambda p:max(met(p)[0]/5,met(p)[1]/0.1)
bc=bestcrit; print('after LS stage: crit %.3f  I %.2f  F %.4f  (%s)'%(bc[0],bc[2],bc[3],bc[4]),flush=True)
for st in (best.x,bestcrit[1]):
    for rep in range(6):
        o=minimize(crit,st*(1+0.02*rng.normal(size=6)),method='Nelder-Mead',options={'maxiter':20000,'xatol':1e-9,'fatol':1e-10})
        if o.fun<bc[0]: bc=(o.fun,o.x)+met(o.x)
        st=bc[1]
p=bc[1]; c=p[:3]*scale; m=p[3:]
B=field(c,m,X); I,F=IF(B,UP); dI=I-Iobs; dF=F/Fobs-1
out={'shape':SHAPE,'criterion':'max(median|dI|/5, median|F/Fobs-1|/0.10)','scale_km':float(scale),
 'p_scaled':p.tolist(),'dipole_center_km':c.tolist(),'moment':m.tolist(),
 'units':'center in km in contest.json plane frame (z=0 is the plane); B=(3(m.rhat)rhat-m)/|r|^3 with r in km gives nT',
 'median_abs_dI_deg':float(np.median(abs(dI))),'median_abs_dF':float(np.median(abs(dF))),
 'median_abs_lnF':float(np.median(abs(np.log(F/Fobs)))),'max_abs_dI_deg':float(abs(dI).max()),'max_abs_dF':float(abs(dF).max()),
 'n_within_5deg':int((abs(dI)<=5).sum()),'n_within_10pct':int((abs(dF)<=0.1).sum()),
 'ls_cost_of_this_point':float(0.5*(res(p)**2).sum()),'ls_best_cost':float(best.cost),
 'per':[[obs[i]['c'],round(float(I[i]),2),round(float(dI[i]),2),round(float(dF[i])*100,2)] for i in range(len(obs))],
 'X_km':X.tolist(),'UP':UP.tolist()}
json.dump(out,open('/home/claude/work/medfit_%s.json'%SHAPE,'w'),indent=1)
print({k:out[k] for k in out if k not in('per','X_km','UP')})
