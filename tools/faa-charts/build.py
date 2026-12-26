"""Build data/faa-charts.json: seven FAA VFR sectionals laid on one flat table with rigid moves only.
Sources: corners = FAA IAC 2 (21 Oct 2026) Table 1.3; projection = per-chart GeoTIFF parameters as copied in
chartbundle/charts mapserv/mapfiles/includes/sec.inc (edition 2023-11-30); band rule = IAC 2 Table 1.2; datum NAD83 (GRS 80).
Run: python3 -I tools/faa-charts/build.py  (from repo root)"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from lcc import LCC
SCALE=500000; IN_PER_M=1/0.0254; MI_PER_IN=SCALE*0.0254/1609.344   # 7.8914 statute mi per paper inch
FLAT_MI_PER_DEG=69.09
dm=lambda d,m=0: d+m/60
A,B=41+20/60,46+40/60; C,D=33+20/60,38+40/60
SHEETS={ # id: name, (lat1,lat2,lat0,lon0), corners SW,NW,SE,NE as (lat,lon) lon west-negative
 'SEA':('Seattle',(B,A,46.75,-121),[(dm(44,26),-125),(dm(49,1),-125),(dm(44,25),-dm(116,39)),(dm(48,59),-dm(116,39))]),
 'GTF':('Great Falls',(B,A,46+50/60,-113),[(dm(44,26),-117),(dm(49,1),-117),(dm(44,25),-dm(108,39)),(dm(48,59),-dm(108,17))]),
 'BIL':('Billings',(B,A,46.75,-105),[(dm(44,26),-109),(dm(49,1),-109),(dm(44,25),-dm(100,39)),(dm(48,59),-dm(100,17))]),
 'LMT':('Klamath Falls',(B,A,42+20/60,-121),[(40,-125),(dm(44,31),-125),(40,-dm(116,57)),(dm(44,30),-dm(116,39))]),
 'SLC':('Salt Lake City',(B,A,42.3,-113),[(40,-117),(dm(44,31),-117),(40,-dm(108,57)),(dm(44,30),-dm(108,39))]),
 'CYS':('Cheyenne',(B,A,42+16/60,-(104+59/60)),[(40,-109),(dm(44,31),-109),(40,-dm(100,57)),(dm(44,30),-dm(100,39))]),
 'DEN':('Denver',(D,C,37.5,-107.5),[(dm(35,35),-111),(dm(40,3),-111),(dm(35,35),-dm(103,57)),(dm(40,2),-dm(103,44))]),
}
# Note: chartbundle gives Cheyenne lon_0 = -104.983333 (= 104 deg 59 min) and lat_0 = 42.26667 (42 deg 16 min).
PROJ={k:LCC(*v[1]) for k,v in SHEETS.items()}
def paper(k,lat,lon):  # inches on the printed sheet, sheet's own frame (origin at its projection origin)
    x,y=PROJ[k].fwd(lat,lon); return (x*IN_PER_M/SCALE, y*IN_PER_M/SCALE)
def frange(a,b,step):
    n=int(round(abs(b-a)/step)); return [a+(b-a)*i/n for i in range(n+1)]
# shared lines (graticule ticks every 30'), each point lies on both sheets
SEAMS=[ # (sheetA, sheetB, kind, fixed value, from, to)
 ('LMT','SLC','mer',-117,40,44.5),('SLC','CYS','mer',-109,40,44.5),
 ('SEA','GTF','mer',-117,dm(44,30),dm(48,59)),('GTF','BIL','mer',-109,dm(44,30),dm(48,59)),
 ('LMT','SEA','par',dm(44,26),-125,-117),('SLC','GTF','par',dm(44,26),-117,-109),('CYS','BIL','par',dm(44,26),-109,-101),
 ('SLC','DEN','par',40,-111,-109),('CYS','DEN','par',40,-108.5,-104),
]
def seam_pts(s):
    a,b,kind,v,f,t=s
    if kind=='mer': return [(la,v) for la in frange(f,t,0.5 if (t-f)%0.5==0 else (t-f)/round((t-f)/0.5))]
    return [(v,lo) for lo in frange(f,t,0.5)]
# --- rigid least-squares layout (theta,tx,ty per sheet; SLC fixed)
ids=list(SHEETS); ref='SLC'; free=[k for k in ids if k!=ref]
def R(th): c,s=math.cos(th),math.sin(th); return np.array([[c,-s],[s,c]])
def apply(T,k,p): th,tx,ty=T[k]; return R(th)@np.array(p)+np.array([tx,ty])
def procrustes(P,Q):  # rigid map of Q onto P
    P,Q=np.array(P),np.array(Q); pc,qc=P.mean(0),Q.mean(0); H=(Q-qc).T@(P-pc)
    th=math.atan2(H[0,1]-H[1,0],H[0,0]+H[1,1]); t=pc-R(th)@qc; return th,t
def solve(seams,fixed):
    use=[k for k in ids if any(k in x[:2] for x in seams)]
    T={k:(0.0,0.0,0.0) for k in use}
    placed={fixed}; 
    while len(placed)<len(use):
        for s in seams:
            a,b=s[0],s[1]
            for x,y in ((a,b),(b,a)):
                if x in placed and y not in placed:
                    pts=seam_pts(s); P=[apply(T,x,paper(x,*q)) for q in pts]; Q=[paper(y,*q) for q in pts]
                    th,t=procrustes(P,Q); T[y]=(th,t[0],t[1]); placed.add(y)
    # Gauss-Newton refine
    fr=[k for k in use if k!=fixed]
    for it in range(30):
        res=[];J=[]
        for s in seams:
            for q in seam_pts(s):
                pa,pb=paper(s[0],*q),paper(s[1],*q)
                ra=apply(T,s[0],pa); rb=apply(T,s[1],pb); r=ra-rb
                for d in range(2):
                    row=np.zeros(3*len(fr))
                    for k,p,sg in ((s[0],pa,1),(s[1],pb,-1)):
                        if k==fixed: continue
                        i=fr.index(k); th=T[k][0]
                        dR=np.array([[-math.sin(th),-math.cos(th)],[math.cos(th),-math.sin(th)]])@np.array(p)
                        row[3*i]=sg*dR[d]; row[3*i+1+d]=sg
                    J.append(row); res.append(r[d])
        J=np.array(J);res=np.array(res); dx=np.linalg.lstsq(J,-res,rcond=None)[0]
        for i,k in enumerate(fr): T[k]=(T[k][0]+dx[3*i],T[k][1]+dx[3*i+1],T[k][2]+dx[3*i+2])
        if np.abs(dx).max()<1e-12: break
    return T
def seam_report(T,seams):
    out=[]
    for s in seams:
        g=[float(np.linalg.norm(apply(T,s[0],paper(s[0],*q))-apply(T,s[1],paper(s[1],*q)))) for q in seam_pts(s)]
        out.append({'a':s[0],'b':s[1],'kind':s[2],'v':s[3],'from':s[4],'to':s[5],'n':len(g),'max_in':max(g),'rms_in':math.sqrt(sum(x*x for x in g)/len(g))})
    return out
# Vincenty inverse on GRS80 (statute miles)
def vincenty(lat1,lon1,lat2,lon2):
    a=6378137.0;f=1/298.257222101;b=a*(1-f);L=math.radians(lon2-lon1)
    U1=math.atan((1-f)*math.tan(math.radians(lat1)));U2=math.atan((1-f)*math.tan(math.radians(lat2)));lam=L
    for _ in range(200):
        sl,cl=math.sin(lam),math.cos(lam)
        ss=math.hypot(math.cos(U2)*sl,math.cos(U1)*math.sin(U2)-math.sin(U1)*math.cos(U2)*cl)
        cs=math.sin(U1)*math.sin(U2)+math.cos(U1)*math.cos(U2)*cl;sg=math.atan2(ss,cs)
        sa=math.cos(U1)*math.cos(U2)*sl/ss;c2a=1-sa*sa;c2m=cs-2*math.sin(U1)*math.sin(U2)/c2a if c2a else 0
        Cc=f/16*c2a*(4+f*(4-3*c2a));lp=lam
        lam=L+(1-Cc)*f*sa*(sg+Cc*ss*(c2m+Cc*cs*(-1+2*c2m*c2m)))
        if abs(lam-lp)<1e-13:break
    u2=c2a*(a*a-b*b)/(b*b);Ak=1+u2/16384*(4096+u2*(-768+u2*(320-175*u2)));Bk=u2/1024*(256+u2*(-128+u2*(74-47*u2)))
    ds=Bk*ss*(c2m+Bk/4*(cs*(-1+2*c2m*c2m)-Bk/6*c2m*(-3+4*ss*ss)*(-3+4*c2m*c2m)))
    return b*Ak*(sg-ds)/1609.344
def flat_xy(lat,lon):  # app's flat model: r=(90-lat)*69.09 mi from the pole, angle = longitude
    r=(90-lat)*FLAT_MI_PER_DEG; t=math.radians(lon); return (r*math.sin(t), -r*math.cos(t))
def flat_d(p,q): a,b=flat_xy(*p),flat_xy(*q); return math.hypot(a[0]-b[0],a[1]-b[1])
def paper_d(k,p,q): a,b=paper(k,*p),paper(k,*q); return math.hypot(a[0]-b[0],a[1]-b[1])
# ---- run
T=solve(SEAMS,ref)
same=[s for s in SEAMS if 'DEN' not in s[:2]]
Tsame=solve(same,ref)
rep=seam_report(T,SEAMS); rep_same=seam_report(Tsame,same)
# Denver alone against the SLC+CYS pair (same-cone block fixed as found)
den=[s for s in SEAMS if 'DEN' in s[:2]]
P=[];Q=[]
for s in den:
    for q in seam_pts(s): P.append(apply(Tsame,s[0],paper(s[0],*q))); Q.append(paper('DEN',*q))
th,t=procrustes(P,Q); Tden=dict(Tsame); Tden['DEN']=(th,t[0],t[1]); rep_den=seam_report(Tden,den)
den_pts=[]
for s in den:
    for q in seam_pts(s):
        a=apply(Tden,s[0],paper(s[0],*q)); b=apply(Tden,'DEN',paper('DEN',*q)); den_pts.append({'lat':q[0],'lon':q[1],'dx':float(b[0]-a[0]),'dy':float(b[1]-a[1]),'d':float(np.linalg.norm(b-a))})
# outlines and graticule per sheet in its own paper frame
def outline(k):
    sw,nw,se,ne=SHEETS[k][2]
    pts=[paper(k,*sw),paper(k,*nw),paper(k,*ne)]   # west edge = meridian (straight), north = trim line (straight)
    pts+= [paper(k,*se)]                            # east = trim line (straight)
    pts+= [paper(k,se[0],lo) for lo in frange(se[1],sw[1],0.25)[1:]]  # south edge follows the parallel
    return pts
def grat(k):
    sw,nw,se,ne=SHEETS[k][2]; lines=[]
    la0,la1=math.ceil(sw[0]*2)/2,math.floor(max(nw[0],ne[0])*2)/2; lo0,lo1=math.ceil(sw[1]*2)/2,math.floor(max(se[1],ne[1])*2)/2
    la=la0
    while la<=la1+1e-9:
        lines.append({'t':'lat','v':la,'p':[paper(k,la,lo) for lo in frange(sw[1],min(se[1],ne[1]) if la<ne[0] else se[1],0.25)]}); la+=0.5
    lo=lo0
    while lo<=lo1+1e-9:
        lines.append({'t':'lon','v':lo,'p':[paper(k,sw[0] if lo<=se[1] else se[0],lo),paper(k,min(nw[0],ne[0]),lo)]}); lo+=0.5
    return lines
sheets_out={}
for k,(nm,(l1,l2,l0,lo0),cn) in SHEETS.items():
    p=PROJ[k]; sw,nw,se,ne=cn
    sheets_out[k]={'name':nm,'lat1':l1,'lat2':l2,'lat0':l0,'lon0':lo0,'n':p.n,'corners':cn,
      'outline':outline(k),'grat':grat(k),
      'fit':T[k],'fitSame':Tsame.get(k),
      'k_south':p.k(sw[0]),'k_north':p.k(nw[0]),'k_mid':p.k((sw[0]+nw[0])/2),
      'flat_outline':[flat_xy(*q) for q in (sw,nw,ne,se)],
      'wedge_deg':(1-p.n)*360}
# distance table on each sheet: main-body corners (whole degrees / half degrees)
def body(k):
    sw,nw,se,ne=SHEETS[k][2]
    s=round(sw[0]*2)/2 if k!='DEN' else 36.0; n=s+4.5 if k!='DEN' else 40.0
    w=sw[1]; e=w+8 if k!='DEN' else -104.0
    if k=='DEN': s=36.0
    return {'SW':(s,w),'SE':(s,e),'NW':(n,w),'NE':(n,e)}
dist=[]
for k in ids:
    b=body(k)
    for a_,c_,lab in (('SW','SE','south edge'),('NW','NE','north edge'),('SW','NW','west edge'),('SW','NE','diagonal')):
        p,q=b[a_],b[c_]
        pin=paper_d(k,p,q); dist.append({'sheet':k,'what':lab,'p':p,'q':q,'paper_in':pin,'ruler_mi':pin*MI_PER_IN,'globe_mi':vincenty(*p,*q),'flat_mi':flat_d(p,q)})
# 39th parallel on the Denver sheet: printed length per degree of longitude
den=PROJ['DEN']; per_deg_paper_in=den.rho(39)*den.n*math.radians(1)*IN_PER_M/SCALE
arc={'lat':39,'paper_in_per_deg':per_deg_paper_in,'ruler_mi_per_deg':per_deg_paper_in*MI_PER_IN,'k39':den.k(39),
     'ground_mi_per_deg_chart':per_deg_paper_in*MI_PER_IN/den.k(39)}
a=6378137.0;f=1/298.257222101;e2=f*(2-f);phi=math.radians(39);Nn=a/math.sqrt(1-e2*math.sin(phi)**2)
arc['globe_mi_per_deg']=Nn*math.cos(phi)*math.radians(1)/1609.344
arc['flat_mi_per_deg']=(90-39)*FLAT_MI_PER_DEG*math.radians(1)
amp=48+46/60; arc['amp_deg']=amp; arc['measured_km']=4225; arc['measured_mi']=2625
arc['globe_mi']=arc['globe_mi_per_deg']*amp; arc['flat_arc_mi']=arc['flat_mi_per_deg']*amp
arc['flat_chord_mi']=2*(90-39)*FLAT_MI_PER_DEG*math.sin(math.radians(amp/2))
out={'scale':SCALE,'mi_per_in':MI_PER_IN,'sheets':sheets_out,'seams':[{'a':s[0],'b':s[1],'kind':s[2],'v':s[3],'from':s[4],'to':s[5],'pts':[[q[0],q[1],*paper(s[0],*q),*paper(s[1],*q)] for q in seam_pts(s)]} for s in SEAMS],
     'report_all':rep,'report_same':rep_same,'report_den':rep_den,'den_pts':den_pts,'dist':dist,'arc39':arc}
def rnd(o):
    if isinstance(o,float): return round(o,6)
    if isinstance(o,(list,tuple)): return [rnd(x) for x in o]
    if isinstance(o,dict): return {k:rnd(v) for k,v in o.items()}
    if isinstance(o,np.floating): return round(float(o),6)
    return o
json.dump(rnd(out),open('data/faa-charts.json','w'),separators=(',',':'))
# console summary
print('mi per paper inch',MI_PER_IN)
for k,s in sheets_out.items(): print(k,s['name'],'n=%.6f wedge=%.2f deg k_s=%.5f k_n=%.5f'%(s['n'],s['wedge_deg'],s['k_south'],s['k_north']),'fit th=%.4f deg'%math.degrees(s['fit'][0]))
print('same-cone seams (6 sheets):');[print(' ',r['a'],r['b'],'max %.2e in'%r['max_in']) for r in rep_same]
print('Denver vs SLC+CYS:');[print(' ',r['a'],r['b'],'max %.4f in rms %.4f in'%(r['max_in'],r['rms_in'])) for r in rep_den]
for p in den_pts: print('   %.1f %.1f dx %.4f dy %.4f d %.4f in'%(p['lat'],p['lon'],p['dx'],p['dy'],p['d']))
print('all 7 joint:');[print(' ',r['a'],r['b'],'max %.4f in'%r['max_in']) for r in rep]
for d in dist: print(d['sheet'],d['what'],'paper %.3f in ruler %.1f globe %.1f flat %.1f'%(d['paper_in'],d['ruler_mi'],d['globe_mi'],d['flat_mi']))
print(json.dumps(rnd(arc),indent=0))
# ---- concentric parallels: printed radius of the 40N parallel on each cone (distance to the cone's apex on paper)
conc={}
for k in ('SLC','DEN'):
    p=PROJ[k]; r_in=p.rho(40)*IN_PER_M/SCALE
    conc[k]={'rho40_in':r_in,'rho40_mi':r_in*MI_PER_IN,'n':p.n,'conv_deg':p.n*(8 if k=='SLC' else 7)}
conc['flat40_mi']=(90-40)*FLAT_MI_PER_DEG
# sagitta of the 40N arc between 111W and 104W on each sheet
for k in ('SLC','DEN'):
    p=PROJ[k]; r=p.rho(40)*IN_PER_M/SCALE; half=math.radians(p.n*3.5); conc[k]['chord_in']=2*r*math.sin(half); conc[k]['sag_in']=r*(1-math.cos(half))
out['conc']=conc; json.dump(rnd(out),open('data/faa-charts.json','w'),separators=(',',':'))
print(json.dumps(rnd(conc),indent=0))
