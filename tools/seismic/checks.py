#!/usr/bin/env python3
"""Extra checks for Evidence Test 17, appended to data/seismic.json as 'checks'.
Run after build.py. Needs obspy (TauP, ak135)."""
import json, os, math
from obspy.taup import TauPyModel
HERE = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(HERE, '..', '..', 'data', 'seismic.json')
D = json.load(open(P)); fg, ff = D['fit']['g'], D['fit']['f']
M = TauPyModel('ak135')
NAME = {'P':'P','Pd':'P','Pdif':'Pdiff','Pdiff':'Pdiff','PKPdf':'PKIKP','PKiKP':'PKiKP','PKPbc':'PKP','PKPab':'PKP'}
FAM = ['p','P','Pdiff','PKP','PKIKP','PKiKP']
def corr(a, b):
    n=len(a); ma=sum(a)/n; mb=sum(b)/n
    sab=sum((x-ma)*(y-mb) for x,y in zip(a,b)); sa=math.sqrt(sum((x-ma)**2 for x in a)); sb=math.sqrt(sum((y-mb)**2 for y in b))
    return sab/(sa*sb)
out = {}
for q in D['quakes']:
    S = [dict(zip(D['station_fields'], s)) for s in q['stations']]
    dirF = [s for s in S if s['direct'] and s['lat'] > -89]; shF = [s for s in S if not s['direct'] and s['lat'] > -89]
    dirG = [s for s in S if s['direct']]; shG = [s for s in S if not s['direct']]
    c = {}
    # globe margin
    c['g_wrong_at_zero_tol'] = sum(1 for s in dirG if s['globe_deg'] > fg) + sum(1 for s in shG if s['globe_deg'] < fg)
    c['g_margin_deg'] = round(min([fg + 3 - s['globe_deg'] for s in dirG] + [s['globe_deg'] - (fg - 3) for s in shG]), 3)
    c['g_min_tol_to_pass'] = round(max([s['globe_deg'] - fg for s in dirG] + [fg - s['globe_deg'] for s in shG] + [0]), 3)
    # flat tolerance sweep
    for name, t in (('t207', 207.3), ('t2146', round(3/fg*ff, 1)), ('t1000', 1000.0)):
        c['f_wrong_' + name] = sum(1 for s in dirF if s['flat_mi'] > ff + t) + sum(1 for s in shF if s['flat_mi'] < ff - t)
    c['tol_scaled_mi'] = round(3/fg*ff, 1)
    wrong = [s for s in dirF if s['flat_mi'] > ff + 207.3]
    c['f_wrong_under90'] = sum(1 for s in wrong if s['globe_deg'] < 90)
    # travel times: ak135 time of the named phase at NEIC distance + NEIC residual (direct P stations)
    T = []
    for s in dirF:
        ph = NAME.get(s['phase'].strip('()'), 'P')
        arr = M.get_travel_times(source_depth_in_km=q['depth'], distance_in_degree=s['globe_deg'], phase_list=(['p','P'] if ph=='P' else [ph]))
        if not arr:
            arr = M.get_travel_times(source_depth_in_km=q['depth'], distance_in_degree=s['globe_deg'], phase_list=FAM)
        if not arr: continue
        T.append((s['flat_mi'], s['globe_deg'], float(min(a.time for a in arr)) + s['residual_s'], s['code']))
    T.sort()
    n_out = 0; worst = 0; run_max = -1e9
    for f, g, t, code in T:          # sorted by flat distance: a station "out of order" if it arrives >60 s before some nearer one
        if run_max - t > 60: n_out += 1; worst = max(worst, run_max - t)
        run_max = max(run_max, t)
    c['tt_n'] = len(T); c['tt_out60'] = n_out; c['tt_worst_s'] = round(float(worst), 1)
    c['tt_corr_globe'] = round(float(corr([x[1] for x in T], [x[2] for x in T])), 3)
    c['tt_corr_flat'] = round(float(corr([x[0] for x in T], [x[2] for x in T])), 3)
    out[q['id']] = c
    print(q['id'], c)
# station coordinates: back-computed positions vs GEOFON published coordinates (GE network, ref/geofon_GE.txt)
import statistics
ref = {}
for l in open(os.path.join(HERE, 'ref', 'geofon_GE.txt')):
    if l.startswith('#'): continue
    c, a, b = l.strip().split('|'); ref[c] = (float(a), float(b))
def km(a, b, c, e):
    p1, p2 = math.radians(a), math.radians(c)
    return 6371*math.acos(min(1, math.sin(p1)*math.sin(p2) + math.cos(p1)*math.cos(p2)*math.cos(math.radians(e-b))))
sep = [(q['id'], s[0], km(s[3], s[4], *ref[s[0].split('.')[-1]])) for q in D['quakes'] for s in q['stations'] if s[0].split('.')[-1] in ref]
out['coords'] = dict(n=len(sep), median_km=round(statistics.median(x[2] for x in sep), 1),
                     max_km=round(max(x[2] for x in sep), 1), max_at=max(sep, key=lambda x: x[2])[:2])
print('coords', out['coords'])
D['checks'] = out
json.dump(D, open(P, 'w'), separators=(',', ':'))
