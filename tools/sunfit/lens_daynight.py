import json, math, sys
K=111.195
DEC={'2025-12-21':-23.439,'2011-02-02':-16.775,'2009-08-11':15.059}
r=lambda d:(90-DEC[d])*K; rho=lambda lat:(90-lat)*K
def D_for_hours(lat,d,hours):
    a=math.radians(hours/24*180); R=r(d); p=rho(lat)
    return math.sqrt(R*R+p*p-2*R*p*math.cos(a))
out={'rule':'tools/sunfit/RULE_LENS_DAYNIGHT.md','constraints':{}}
c=out['constraints']
c['McMurdo_24h_Dec21']={'need':'D >=','km':rho(-77.85)+r('2025-12-21')}
c['Vostok_22.9h_Dec']={'need':'D >=','km':D_for_hours(-78.464,'2025-12-21',22.9)}
c['Ostia_sunset_2011-02-02']={'need':'D <','km':rho(41.735)+r('2011-02-02')}
c['Ostia_sunset_2009-08-11']={'need':'D <','km':rho(41.735)+r('2009-08-11')}
lo=max(v['km'] for v in c.values() if v['need']=='D >='); hi=min(v['km'] for v in c.values() if v['need']=='D <')
out['D_lower_km']=lo; out['D_upper_km']=hi; out['one_D_satisfies_all']=lo<hi
O=json.load(open('/home/claude/sun-moon-map/data/sunfit-optics.json'))
out['size']={}
for lab in ('all','clean'):
    L=O[lab]['lens_1']; h=L['h_km']; a=L['bend'][0]; zset=math.radians(90/(1+a)); Dset=h*math.tan(zset)
    dnoon=abs(r('2011-02-02')-rho(41.735))
    ratio=math.sqrt(dnoon**2+h**2)/math.sqrt(Dset**2+h**2)
    out['size'][lab]={'h_km':h,'bend':a,'z_set_deg':math.degrees(zset),'D_km':Dset,'noon_horiz_km':dnoon,'size_ratio':ratio,'measured':1.011,'within_3pct':abs(ratio/1.011-1)<=0.03}
json.dump(out,open(sys.argv[1],'w'),indent=1); print(json.dumps(out,indent=1))
