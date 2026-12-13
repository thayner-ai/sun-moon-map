# Step 1: pick places and measure every pairwise distance.
# Places: airports from the airportsdata package (github.com/mborsetti/airportsdata, version 20261207, compiled from
# OurAirports and other public lists), one per equal-area cell, plus every Antarctic airfield, plus the named measurement sites.
# Distances: WGS84 geodesics (geographiclib). Tier B (derived from published coordinates, which come from geodetic survey).
# Coordinates are used ONLY to (a) look up distances and (b) ask the ephemeris what angle a person there would measure.
# The fit itself never sees a latitude or longitude.
import json, math, airportsdata
from geographiclib.geodesic import Geodesic
A = airportsdata.load('ICAO')
named = [  # code, name, lat, lon, source
 ('CAUDE','Caude, Spain (ESA CESAR stick)',40+27/60+33.46/3600,-(3+52/60+31.28/3600),'https://cesar.esa.int/upload/201808/eratosthenescaude21mar2018_v2_03apr2018.pdf'),
 ('GRANADA','Granada, Spain (ESA CESAR stick)',37+10/60+36.62/3600,-(3+35/60+54.30/3600),'same CESAR PDF'),
 ('OSTIA','Ostia, Italy (Sigismondi sunset timing)',41.735,12.282,'https://arxiv.org/pdf/1106.2201'),
 ('DUNLOP','Dunlop, Scotland (Thorn horizon dip)',55.7064,-4.5275,'https://doi.org/10.1017/S037346330002097X'),
 ('BURJ','Burj Khalifa, Dubai',25.1972,55.2744,'corrected-map.html'),
 ('VOSTOK','Vostok Station',-(78+27/60+52/3600),106+50/60+14/3600,'https://en.wikipedia.org/wiki/Vostok_Station'),
]
must = ['YSSY','SCEL','FAOR','YPPH','NZAA','SAEZ','EGLL','SABE','FACT','KLGA','RJTT','KDEN','HECA','HELX','GMMN','LEMG','LFPG','PANC','UHMA','PHNL','NZCH','YMHB','SAWH','FIMP','FJDG','NTAA','SCIP','NFFN']
must += [k for k,v in A.items() if v['lat']<-60 and k not in ('AAXX','NZWD','NZIR')]   # Antarctic fields (drop duplicates of the same base)
pts = {}
for k in must:
    v=A[k]; pts[k]=(v['name'],v['lat'],v['lon'],'airportsdata '+k)
# equal-area cells: 6 deg bands, cell width 6/cos(lat) deg; first airport with an IATA code in each cell
cells={}
for k,v in sorted(A.items()):
    if not v.get('iata'): continue
    la,lo=v['lat'],v['lon']; b=int((la+90)//6); w=6/max(math.cos(math.radians((b*6-87))),0.12)
    c=(b,int((lo+180)//w))
    if c not in cells: cells[c]=k
for c,k in cells.items():
    if k not in pts:
        v=A[k]; pts[k]=(v['name'],v['lat'],v['lon'],'airportsdata '+k)
for code,n,la,lo,s in named: pts[code]=(n,la,lo,s)
codes=list(pts)
g=Geodesic.WGS84; N=len(codes); D=[[0.0]*N for _ in range(N)]
for i in range(N):
    for j in range(i+1,N):
        a,b=pts[codes[i]],pts[codes[j]]
        D[i][j]=D[j][i]=g.Inverse(a[1],a[2],b[1],b[2])['s12']/1000
json.dump({'codes':codes,'names':[pts[c][0] for c in codes],'lat':[pts[c][1] for c in codes],'lon':[pts[c][2] for c in codes],
           'src':[pts[c][3] for c in codes],'D':[[round(x,3) for x in r] for r in D]},open('/home/claude/work/sites.json','w'))
print(N,'places')
