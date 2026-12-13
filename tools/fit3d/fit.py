# Step 4: place the Sun and Moon inside the fitted shape from measured angles only, then score every proof.
# Inputs: work/sites.json (step 1), work/shape.json (step 2), work/angles.json (step 3). Output: data/fit3d.json
import json, math, numpy as np
from scipy.optimize import minimize
from geographiclib.geodesic import Geodesic
W='/home/claude/work/'
S=json.load(open(W+'sites.json')); H=json.load(open(W+'shape.json')); AN=json.load(open(W+'angles.json'))
keep=H['keep']; X=np.array(H['X3']); n=len(X); R=H['sphere_R_km']; Rm=H['R_from_defect_median']
X[:,2]*=-1   # distances cannot tell a shape from its mirror image; flip one axis so it reads like ordinary maps (no distance or angle changes)
codes=[S['codes'][i] for i in keep]; ci={c:i for i,c in enumerate(codes)}
E=np.array(H['E']); nb=[[] for _ in range(n)]
for a,b in E: nb[a].append(b); nb[b].append(a)
# local "up": the direction the fitted surface faces at each place (neighbors' best plane), pointing away from the fitted center
# "up" at each place: the normal of one smooth surface fitted through ALL fitted places. A general quadric
# (a x^2+b y^2+c z^2+d xy+e xz+f yz+g x+h y+i z = 1) can be a plane, bowl, saddle, cylinder, ellipsoid or sphere: the data choose.
Qm=np.c_[X[:,0]**2,X[:,1]**2,X[:,2]**2,X[:,0]*X[:,1],X[:,0]*X[:,2],X[:,1]*X[:,2],X]; qc=np.linalg.lstsq(Qm,np.ones(n),rcond=None)[0]
QA=np.array([[qc[0],qc[3]/2,qc[4]/2],[qc[3]/2,qc[1],qc[5]/2],[qc[4]/2,qc[5]/2,qc[2]]]); QB=qc[6:]
def qnorm(P):
    gr=2*P@QA+QB; gr=gr/np.linalg.norm(gr,axis=-1,keepdims=True); return gr
NRM=qnorm(X); NRM[(NRM*X).sum(1)<0]*=-1
ev_,evec_=np.linalg.eigh(QA); ctr=-np.linalg.solve(2*QA,QB); kk=1+ctr@QA@ctr
QUAD={'eig':ev_.tolist(),'semi_axes_km':[float(math.sqrt(kk/e)) if e>0 else None for e in ev_],'center_offset_km':float(np.linalg.norm(ctr)),
      'resid_km':float(np.sqrt(((Qm@qc-1)**2).mean()))}
def alt_pred(Sp,idx=None):
    P=X if idx is None else X[idx]; Nn=NRM if idx is None else NRM[idx]; d=Sp-P
    return np.degrees(np.arcsin(np.clip((d*Nn).sum(1)/np.linalg.norm(d,axis=1),-1,1)))
def unit(a,b): return np.array([math.cos(a)*math.cos(b),math.cos(a)*math.sin(b),math.sin(a)])
def fit_point(obs,hmax=None,rfix=None):
    m=obs>5; idx=np.where(m)[0]; o=obs[m]
    top=idx[np.argmax(o)]; d0=X[top]/np.linalg.norm(X[top]); a0,b0=math.asin(d0[2]),math.atan2(d0[1],d0[0])
    def mk(p):
        if rfix is not None: r=rfix
        elif hmax is not None: r=R+p[2]
        else: r=math.exp(p[2])
        return r*unit(p[0],p[1])
    def f(p): return ((alt_pred(mk(p),idx)-o)**2).mean()
    best=None
    if rfix is not None: inits=[[a0,b0,0]]
    elif hmax is not None: inits=[[a0,b0,h] for h in np.linspace(1,hmax,6)]
    else: inits=[[a0,b0,math.log(r)] for r in np.logspace(math.log10(R+50),9.5,15)]
    for p0 in inits:
        bnds=[(-1.6,1.6),(-7,7),(0,0) if rfix is not None else ((1,hmax) if hmax is not None else (math.log(R*0.5),23))]
        r_=minimize(f,p0,method='L-BFGS-B',bounds=bnds)
        if best is None or r_.fun<best.fun: best=r_
    Sp=mk(best.x); res=alt_pred(Sp,idx)-o
    return Sp,float(np.sqrt((res**2).mean())),float(np.abs(res).max()),len(idx)
def daylen(alts,step=10):
    up=alts>-0.833; t=0.0
    for k in range(len(alts)):
        a,b=alts[k],alts[(k+1)%len(alts)]
        if a>-0.833 and b>-0.833: t+=step
        elif (a>-0.833)!=(b>-0.833): f=(a+0.833)/(a-b); t+=step*(f if a>-0.833 else 1-f)
    return t
FITS={'free':dict(),'h10000':dict(hmax=10000.0),'h100':dict(hmax=100.0)}
out={'R_fit':R,'quadric':QUAD}
# ---- Sun, Dec 21 2025, every 10 min
dec=AN['dec2025']; tracks={k:[] for k in FITS}; rows=[]
for row in dec:
    o=np.array(row['Sun']['alt']); r={'utc':row['utc'][11:16]}
    for k,kw in FITS.items():
        Sp,rms,mx,m=fit_point(o,**kw); tracks[k].append(Sp); r[k]=[round(float(np.linalg.norm(Sp)-R),1),round(rms,3),round(mx,2)]
    r['n']=m; rows.append(r)
out['sun_dec']=rows
# distance profile: how close can the Sun be and still match the angles? (every 2 h; Sun direction free, distance fixed)
HS=[100,1000,4800,10000,30000,1e5,3e5,1e6,3e6,1e7,3e7,1.496e8]; prof=[]
for t in range(0,144,12):
    o=np.array(dec[t]['Sun']['alt']); prof.append({'utc':dec[t]['utc'][11:16],'n':int((o>5).sum()),'rms':[round(fit_point(o,rfix=R+h)[1],3) for h in HS]})
def hmin_of(rms):
    for k in range(len(HS)):
        if rms[k]<=0.5:
            if k==0: return HS[0]
            a,b=math.log(HS[k-1]),math.log(HS[k]); f=(rms[k-1]-0.5)/(rms[k-1]-rms[k]); return math.exp(a+f*(b-a))
    return None
for p_ in prof: p_['hmin']=round(hmin_of(p_['rms']),0)
HMIN=max(p_['hmin'] for p_ in prof)
out['profile']={'h':HS,'rows':prof,'hmin':HMIN}
FITS_SIZE={'closest':dict(rfix=R+HMIN),'h10000':dict(hmax=10000.0),'h100':dict(hmax=100.0)}
# day lengths
city={'Sydney':('YSSY','14:24:46'),'Buenos Aires':('SABE','14:28:51'),'Cape Town':('FACT','14:25:06'),'New York':('KLGA','9:15:16'),'Tokyo':('RJTT','9:44')}
dl=[]
for nm,(c,pub) in city.items():
    i=ci[c]; eph=daylen(np.array([row['Sun']['alt'][i] for row in dec])); r={'city':nm,'code':c,'pub':pub,'eph':round(eph,1)}
    for k in FITS: r[k]=round(daylen(np.array([alt_pred(Sp,[i])[0] for Sp in tracks[k]])),1)
    dl.append(r)
out['daylen']=dl
# sun track for drawing (every 30 min)
out['sun_track']={k:[np.round(v,0).tolist() for v in tracks[k][::3]] for k in FITS}
# ---- Sun size, Ostia Feb 2 2011 (Sigismondi): ratio sunset / noon
feb=AN['feb2011']; io=ci['OSTIA']; sz={}
for k,kw in FITS_SIZE.items():
    tr=[fit_point(np.array(r['Sun']['alt']),**kw)[0] for r in feb]
    al=np.array([alt_pred(Sp,[io])[0] for Sp in tr]); dist=np.array([np.linalg.norm(Sp-X[io]) for Sp in tr])
    noon=int(np.argmax(al)); pm=[j for j in range(noon,len(al)-1) if al[j]>0>=al[j+1]]
    if pm: j=pm[0]; f=al[j]/(al[j]-al[j+1]); dset=dist[j]+f*(dist[j+1]-dist[j]); sz[k]={'noon_alt':round(float(al[noon]),2),'d_noon':round(float(dist[noon]),0),'d_set':round(float(dset),0),'ratio':round(float(dist[noon]/dset),4),'set_utc':feb[j]['utc'][11:16]}
    else: sz[k]={'noon_alt':round(float(al[noon]),2),'ratio':None,'note':'no sunset: the fitted Sun never drops below Ostia’s horizon'}
ephd=np.array([r['Sun']['dist'][io] for r in feb]); eal=np.array([r['Sun']['alt'][io] for r in feb]); en=int(np.argmax(eal))
sz['eph']={'d_noon':int(ephd[en]),'ratio':round(float(ephd[en]/ephd[[j for j in range(en,143) if eal[j]>0>=eal[j+1]][0]]),6)}
out['size_ostia']=sz
# ---- Mar 21 2018 noon, CESAR sticks (Tier A): predicted altitude at Caude and Granada from the Sun fitted to all places at 12:20 UTC
m18=AN['mar2018']; cz=[]
for k,kw in FITS.items():
    vals={}
    for site in ['CAUDE','GRANADA']:
        i=ci[site]; best=-99
        for r in m18:
            Sp=fit_point(np.array(r['Sun']['alt']),**kw)[0]; best=max(best,alt_pred(Sp,[i])[0])
        vals[site]=round(float(best),2)
    cz.append([k,vals])
out['cesar']={'measured':{'CAUDE':[49.30,50.00],'GRANADA':[52.86]},'fits':cz}
# Tier A only: the three stick readings alone, local Sun over a flat patch vs far Sun: shown as arithmetic on the page
# ---- Same-instant size, Sun and Moon, Aug 2 2027 10:05 UTC: highest vs lowest place
aug=AN['aug2027']; j=21
same={}
for body in ['Sun','Moon']:
    o=np.array(aug[j][body]['alt']); dd=np.array(aug[j][body]['dist']); m=np.where(o>5)[0]; hi,lo=m[np.argmax(o[m])],m[np.argmin(o[m])]
    r={'utc':aug[j]['utc'][11:16],'hi':[codes[hi],round(float(o[hi]),1)],'lo':[codes[lo],round(float(o[lo]),1)],'eph':round(float(dd[lo]/dd[hi]),5)}
    for k,kw in (FITS_SIZE if body=='Sun' else FITS).items():
        Sp=fit_point(o,**kw)[0]; r[k]=round(float(np.linalg.norm(Sp-X[lo])/np.linalg.norm(Sp-X[hi])),4)
    same[body]=r
out['same_instant']=same
# ---- Eclipse Aug 2 2027: Sun and Moon fitted every 5 min, shadow = line Sun->Moon hitting the fitted surface
EC=json.load(open('data/eclipse-2027-08-02.json')); cen={c[0]:(c[1],c[2]) for c in EC['center']}
g=Geodesic.WGS84; LAT=[S['lat'][i] for i in keep]; LON=[S['lon'][i] for i in keep]
def place(la,lo):  # put a labeled spot into the fitted shape from its measured distances to the nearest fitted places
    ds=np.array([g.Inverse(la,lo,LAT[i],LON[i])['s12']/1000 for i in range(n)]); o=np.argsort(ds)[:8]
    ch=2*Rm*np.sin(ds[o]/(2*Rm)); x0=X[o].mean(0); x0=x0/np.linalg.norm(x0)*R
    r_=minimize(lambda x:((np.linalg.norm(X[o]-x,axis=1)-ch)**2).sum(),x0); return r_.x
def hit(Sp,Mp):
    d=Mp-Sp; d/=np.linalg.norm(d); b=Mp@d; c=Mp@Mp-R*R; disc=b*b-c
    if disc<0: return None
    t=-b-math.sqrt(disc); return Mp+t*d if t>0 else None
ecl=[]
for r in aug:
    t=r['utc'][11:16]; mm=int(t[:2])*60+int(t[3:]); 
    if mm not in cen: continue
    C=place(*cen[mm]); e={'utc':t,'center':[cen[mm][0],cen[mm][1]],'C':[round(v) for v in C]}
    for k,kw in FITS.items():
        Sp,rs,_,_=fit_point(np.array(r['Sun']['alt']),**kw); Mp,rmo,_,_=fit_point(np.array(r['Moon']['alt']),**kw)
        p=hit(Sp,Mp); e[k+'_hit']=None if p is None else [round(v) for v in p]
        e[k]={'moon_h':round(float(np.linalg.norm(Mp)-R),0),'moon_rms':round(rmo,3),'miss_km':None if p is None else round(float(np.linalg.norm(p-C)),1)}
    ecl.append(e)
out['eclipse']=ecl
# ---- curvature at the elevation sites (intrinsic, from the angle sums)
dmap={d[0]:d for d in H['defects']}
def localR(code):
    i=ci[code]; Dk=np.array(S['D'])[np.ix_(keep,keep)]; near=[v for v in dmap if Dk[i,v]<1500 and dmap[v][3]]
    return float(np.median([dmap[v][3] for v in near])),len(near)
el={}
for code in ['DUNLOP','BURJ']:
    rl,nn=localR(code); el[code]={'R':round(rl,1),'n':nn}
out['elev']=el
# ---- flights: surface distance on the fitted shape, and straight distance on the best flat fit
X2=np.array(H['X2']); fl=[]
for a,b,to,back in [('YSSY','SCEL',770,900),('FAOR','YPPH',580,670),('NZAA','SAEZ',720,880),('YSSY','FAOR',870,715),('YPPH','EGLL',1070,1005)]:
    i,j=ci[a],ci[b]; ang=math.acos(np.clip(X[i]@X[j]/np.linalg.norm(X[i])/np.linalg.norm(X[j]),-1,1))
    fl.append({'a':a,'b':b,'out':to,'back':back,'d3':round(R*ang,1),'d2':round(float(np.linalg.norm(X2[i]-X2[j])),1),'geo':round(np.array(S['D'])[keep[i],keep[j]],1)})
out['flights']=fl
# ---- per-place data for drawing
out['places']=[{'c':codes[i],'n':S['names'][keep[i]],'x':[round(v) for v in X[i]],'src':S['src'][keep[i]]} for i in range(n)]
out['edges']=H['E']; out['flat_xy']=[[round(v) for v in p] for p in X2]
for k in ['n','edges','dropped','edge_rms3','edge_rms2','edge_max3','edge_max2','edge_len_median','plane_rms_km','sphere_R_km','sphere_rms_km','defect_median_deg','defect_n','R_from_defect_median','R_from_defect_iqr','cmds_eig','stageA','cap_km','k','n_in']:
    out['shape_'+k]=H[k] if k!='edges' else len(H['E'])
out['defect_hist']=np.histogram([d[1] for d in H['defects']],bins=np.arange(0,1.65,0.05))[0].tolist()
json.dump(out,open('data/fit3d.json','w'),separators=(',',':'))
print(json.dumps({k:out[k] for k in ['daylen','size_ostia','cesar','same_instant','elev','flights']},indent=0))
import statistics
for k in FITS: print(k,'median rms',statistics.median(r[k][1] for r in rows),'median h',statistics.median(r[k][0] for r in rows))
print(out['profile']);print(out['size_ostia'],out['same_instant']);print([ (e['utc'],e['free']['miss_km']) for e in ecl])
# ---- worked example of the angle sum: Denver
iv=ci['KDEN']; Dk=np.array(S['D'])[np.ix_(keep,keep)]; m=nb[iv]
def cm(Dm):
    J=np.eye(len(Dm))-1/len(Dm); B=-.5*J@(Dm**2)@J; v,U=np.linalg.eigh(B); o=np.argsort(v)[::-1][:2]; return U[:,o]*np.sqrt(np.maximum(v[o],0))
loc=[iv]+m; Y=cm(Dk[np.ix_(loc,loc)]); Y-=Y[0]; o=[m[i] for i in np.argsort(np.arctan2(Y[1:,1],Y[1:,0]))]
fan=[]
for i in range(len(o)):
    p_,q=o[i],o[(i+1)%len(o)]; a,b,c=Dk[iv,p_],Dk[iv,q],Dk[p_,q]; t=math.degrees(math.acos((a*a+b*b-c*c)/(2*a*b)))
    fan.append([codes[p_],codes[q],round(a,1),round(b,1),round(c,1),round(t,4),round(0.5*a*b*math.sin(math.radians(t)),0)])
out['fan']={'at':'KDEN','tri':fan}
# ---- Gauss's surveyed triangle (Tier A): measured angles and one measured side (Jordan, Handbuch der Vermessungskunde)
dms=lambda d,m,s_:d+m/60+s_/3600
sph={'Inselsberg':dms(40,39,30.380),'Hohehagen':dms(86,13,58.840),'Brocken':dms(53,6,45.630)}
exc=sum(sph.values())-180; b_=105.97285   # km, side Inselsberg-Brocken (opposite Hohehagen)
pl={k:v-exc/3 for k,v in sph.items()}; rd=math.radians
area=b_**2*math.sin(rd(pl['Inselsberg']))*math.sin(rd(pl['Brocken']))/(2*math.sin(rd(pl['Hohehagen'])))
er=rd(exc); Rg=math.sqrt(area/er); lo_=math.sqrt(area/rd(exc+0.67/3600)); hi_=math.sqrt(area/rd(exc-0.67/3600))
ig=ci.get('EDDV') # Hannover airport, nearest fitted place, if sampled
out['gauss']={'angles':sph,'excess_arcsec':round(exc*3600,3),'side_km':b_,'area_km2':round(area,1),'R':round(Rg,0),'R_range':[round(lo_,0),round(hi_,0)]}
json.dump(out,open('data/fit3d.json','w'),separators=(',',':'))
print(out['gauss'])
