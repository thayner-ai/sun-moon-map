# Best-fit plane map: the shapes-contest plane layout (fitted to measured distances only), drawn with coastlines and stretch.
# Coastlines are placed between the fitted airports by smooth interpolation (thin-plate spline from each airport's
# published coordinates to its fitted plane position); they are drawing aids, not measurements.
import json, math, re, numpy as np
from scipy.interpolate import RBFInterpolator
W='/home/claude/work/'; OUT='/home/claude/sun-moon-map/data/bestplane.json'
C=json.load(open(W+'contest.json')); H=json.load(open(W+'shape.json')); S=json.load(open(W+'sites.json'))
k=H['keep']; P=np.array(C['shapes']['plane']['P'],float)[:,:2]; D=np.array(S['D'],float)[np.ix_(k,k)]
lat=np.array([S['lat'][i] for i in k]); lon=np.array([S['lon'][i] for i in k]); code=[S['codes'][i] for i in k]; name=[S['names'][i] for i in k]
u=lambda la,lo:np.c_[np.cos(np.radians(la))*np.cos(np.radians(lo)),np.cos(np.radians(la))*np.sin(np.radians(lo)),np.sin(np.radians(la))]
U=u(lat,lon)
# handedness: match the orientation seen from outside the globe (London -> Tokyo -> Sydney)
ix=[code.index(c) for c in ('EGLL','RJTT','YSSY')]
tri=np.dot(np.cross(U[ix[1]]-U[ix[0]],U[ix[2]]-U[ix[0]]),U[ix].mean(0))
a=P[ix[1]]-P[ix[0]]; b=P[ix[2]]-P[ix[0]]
if np.sign(a[0]*b[1]-a[1]*b[0])!=np.sign(tri): P[:,0]*=-1
# rotate so the direction from the southernmost to the northernmost place points up
n,s=int(np.argmax(lat)),int(np.argmin(lat)); v=P[n]-P[s]; ang=math.atan2(v[0],v[1])
R=np.array([[math.cos(ang),-math.sin(ang)],[math.sin(ang),math.cos(ang)]]); P=(P-P.mean(0))@R.T
# stretch at each place: median of (plane distance / measured distance) to neighbors within 1,500 km
PD=np.linalg.norm(P[:,None]-P[None],axis=2); st=[]
for i in range(len(k)):
    m=(D[i]>0)&(D[i]<=1500); st.append(float(np.median(PD[i,m]/D[i,m])) if m.sum()>=3 else None)
# coastlines
src=open('/home/claude/sun-moon-map/corrected-map.html').read(); land=json.loads(re.search(r'const LAND=(\[.*?\]);',src).group(1))
f=RBFInterpolator(U,P,kernel='thin_plate_spline',smoothing=1.0)
polys=[]
for p in land:
    q=np.array(p,float).reshape(-1,2); q=q[::2] if len(q)>40 else q
    V=u(q[:,1],q[:,0]); near=np.arccos(np.clip(V@U.T,-1,1)).min(1)*6371<=700
    XY=f(V); cur=[]
    for ok,xy in zip(near,XY):
        if ok: cur+= [round(float(xy[0])),round(float(xy[1]))]
        elif len(cur)>=6: polys.append(cur); cur=[]
        else: cur=[]
    if len(cur)>=6: polys.append(cur)
AP={'SYD':'YSSY','SCL':'SCEL','JNB':'FAOR','PER':'YPPH','AKL':'NZAA','EZE':'SAEZ','LHR':'EGLL'}
FL=[['SYD','SCL',770],['JNB','PER',580],['AKL','EZE',720],['JNB','SYD',715],['LHR','PER',1005]]
fl=[]
for a,b,mins in FL:
    i,j=code.index(AP[a]),code.index(AP[b]); pd=float(PD[i,j]); md=float(D[i,j])
    fl.append({'a':a,'b':b,'block_min':mins,'plane_km':pd,'measured_km':md,'plane_mph':pd*0.621371/(mins/60),'measured_mph':md*0.621371/(mins/60)})
edges=[(i,j) for i in range(len(k)) for j in range(i+1,len(k)) if 0<D[i,j]<=1500]
err=np.array([PD[i,j]/D[i,j]-1 for i,j in edges])
out={'method':'shapes contest plane layout (fitted to measured neighbor distances only; tools/shapes/layouts.py); coastlines interpolated between fitted airports',
 'edge_rms_pct':float(np.sqrt((err**2).mean())*100),'edge_n':len(edges),
 'places':[[code[i],name[i],round(float(lat[i]),3),round(float(lon[i]),3),round(float(P[i,0])),round(float(P[i,1])),None if st[i] is None else round(st[i],4)] for i in range(len(k))],
 'land':polys,'flights':fl}
json.dump(out,open(OUT,'w'))
print('edges',len(edges),'rms %',round(out['edge_rms_pct'],3),'polys',len(polys))
for x in fl: print(x['a'],x['b'],round(x['plane_km']),round(x['measured_km']),round(x['plane_mph']),round(x['measured_mph']))
s2=[x for x in st if x]; print('stretch min/median/max',round(min(s2),3),round(float(np.median(s2)),3),round(max(s2),3))
