# Combined map data: fit-3d places (measured-distance 3D shape) + best-fit plane positions + layers.
# Off-network items (coastlines, school sites, observatories) are placed with their published coordinates,
# carried into the fit's frame by the best rotation between the places' published coordinates and their fitted positions.
import json, math, re, numpy as np
F=json.load(open('data/fit3d.json')); B=json.load(open('data/bestplane.json')); S=json.load(open('data/shapes.json'))
A=json.load(open('data/sun-angles-tierA.json')); M=json.load(open('data/magnetic-observatories.json'))
geo={p[0]:(p[2],p[3]) for p in B['places']}; pl={p[0]:(p[4],p[5]) for p in B['places']}
codes=[p['c'] for p in F['places']]; X=np.array([p['x'] for p in F['places']],float)
u=lambda la,lo:np.array([math.cos(math.radians(la))*math.cos(math.radians(lo)),math.cos(math.radians(la))*math.sin(math.radians(lo)),math.sin(math.radians(la))])
G=np.array([u(*geo[c]) for c in codes]); R=float(np.median(np.linalg.norm(X,axis=1)))
H=(G*R).T@X; Uu,_,Vt=np.linalg.svd(H); d=np.sign(np.linalg.det(Vt.T@Uu.T)); Rot=Vt.T@np.diag([1,1,d])@Uu.T   # geo-unit -> fit frame
res=np.linalg.norm(X-(G*R)@Rot.T,axis=1)
P2=np.array([pl[c] for c in codes],float)
Xg=X@Rot   # fitted shape turned so north is +z (rotation only; distances unchanged)
# turn (and if needed mirror) the best-fit plane to best match the shape seen from above the north
A2=Xg[:,:2]-Xg[:,:2].mean(0); B2=P2-P2.mean(0); U2,_,V2=np.linalg.svd(B2.T@A2); R2=U2@V2; P2=B2@R2
# measured length per edge (shapes.json edge_km is in the same 2,449-edge order as fit3d edges)
E=F['edges']; ek=S['edge_km']; assert len(E)==len(ek)
put=lambda la,lo:[round(float(v)) for v in u(la,lo)*R]
src=open('corrected-map.html').read(); land=json.loads(re.search(r'const LAND=(\[.*?\]);',src).group(1))
L3=[]
for p in land:
    q=np.array(p,float).reshape(-1,2); q=q[::3] if len(q)>60 else q
    if len(q)<4: continue
    L3.append([c for la_lo in q for c in put(la_lo[1],la_lo[0])])
out={'R_km':R,'rotation_rms_km':float(np.sqrt((res**2).mean())),
 'places':[[c,round(float(Xg[i,0]),1),round(float(Xg[i,1]),1),round(float(Xg[i,2]),1),round(float(P2[i,0]),1),round(float(P2[i,1]),1),geo[c][0],geo[c][1]] for i,c in enumerate(codes)],
 'edges':[[int(a),int(b),round(float(k),1)] for (a,b),k in zip(E,ek)],
 'land':L3,
 'flights':[[f['a'],f['b'],min(f['out'],f['back']),round(f['geo'],1)] for f in F['flights']],
 'schools':[[r['place'],r['date'],r['lat'],r['lon_used'],r['sun_altitude_deg']]+put(r['lat'],r['lon_used']) for r in A['rows']],
 'obs':[[o['c'],o['n'],round(o['la'],3),round(((o['lo']+180)%360)-180,3),round(o['I'],1),round(o['D'],1)]+put(o['la'],((o['lo']+180)%360)-180) for o in S['magnet']['obs']],
 'dims':S['dims'],'atlas':{k:S['atlas'][k] for k in ('gap_total_deg','gap_n','patch_n','patch_rms_median')}}
json.dump(out,open('data/onemap.json','w'))
print('R',round(R),'rotation rms km',round(out['rotation_rms_km'],1),'land polys',len(L3),'size KB',len(open('data/onemap.json').read())//1024)
