# -*- coding: utf-8 -*-
"""Assemble les données de Globe-Trotteur.
usage: python -I build.py <scratch> <projet>"""
import json, math, os, re, shutil, sys
SCR, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, os.path.join(SCR, 'scripts'))
from overrides import *

RAW = os.path.join(SCR, 'raw')
C = json.load(open(RAW + '/countries.json', encoding='utf-8'))
peaks = json.load(open(SCR + '/peaks_merged.json', encoding='utf-8'))
pops = json.load(open(SCR + '/pop_auto.json'))
wb = json.load(open(RAW + '/wb_pop.json', encoding='utf-8'))[1]
for d in wb:
    if d['countryiso3code'] == 'XKX' and d['value']: pops['UNK'] = d['value']
pops.update(POP)

# ------------------------------------------------------------ géométrie
topo = json.load(open(RAW + '/countries-10m.json'))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for a in topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(idx):
    out = []
    for i in idx:
        pts = arcs[i] if i >= 0 else arcs[~i][::-1]
        out.extend(pts if not out else pts[1:])
    return out
def polys(geom):
    if geom.get('type') == 'Polygon': return [[ring(r) for r in geom['arcs']]]
    if geom.get('type') == 'MultiPolygon': return [[ring(r) for r in p] for p in geom['arcs']]
    return []
byn = {c['ccn3']: c['cca3'] for c in C}
NAME2 = {'Kosovo': 'UNK', 'Somaliland': 'SOM', 'N. Cyprus': 'CYP', 'Cyprus U.N. Buffer Zone': 'CYP', 'Akrotiri': 'CYP',
         'Dhekelia': 'CYP', 'Baikonur': 'KAZ', 'USNB Guantanamo Bay': 'CUB', 'Siachen Glacier': 'IND', 'Indian Ocean Ter.': 'IOTER'}
G = {}
for g in topo['objects']['countries']['geometries']:
    k = byn.get(g.get('id')) or NAME2.get(g['properties']['name'])
    if not k: continue
    G.setdefault(k, []).extend(polys(g))
def pc(p):  # centroïde approx. (moyenne des sommets de l'anneau extérieur)
    r = p[0]; return (sum(a for a, b in r) / len(r), sum(b for a, b in r) / len(r))
def split(src, dst, test):
    keep, move = [], []
    for p in G.get(src, []):
        (move if test(*pc(p)) else keep).append(p)
    G[src] = keep; G.setdefault(dst, []).extend(move)
box = lambda x0, x1, y0, y1: (lambda x, y: x0 <= x <= x1 and y0 <= y <= y1)
split('FRA', 'GUF', box(-55, -51, 1, 7)); split('FRA', 'GLP', box(-62, -60.9, 15.8, 16.6))
split('FRA', 'MTQ', box(-61.3, -60.7, 14.3, 15)); split('FRA', 'REU', box(55, 56, -21.5, -20.7))
split('FRA', 'MYT', box(44.9, 45.4, -13.1, -12.5)); split('NOR', 'SJM', box(-10, 35, 70.5, 81.5))
split('NLD', 'BES', box(-69, -62, 11.5, 18)); split('NZL', 'TKL', box(-173, -170, -10, -8))
split('IOTER', 'CXR', box(105, 106, -11, -10)); split('IOTER', 'CCK', box(96, 97.5, -12.5, -11.5))
# le Vatican est écrasé par la quantification de la carte : contour approximatif tracé à la main
G['VAT'] = [[[(12.4459, 41.9031), (12.4485, 41.9011), (12.4513, 41.9002), (12.4541, 41.9003), (12.4577, 41.9017),
              (12.4579, 41.9032), (12.4549, 41.9058), (12.4528, 41.9074), (12.4476, 41.9076), (12.4459, 41.9065), (12.4459, 41.9031)]]]

def area(r):
    s = 0
    for i in range(len(r) - 1): s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]
    return abs(s) / 2
def dp(pts, tol):
    if len(pts) < 4: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop()
        ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1e-12
        md, mi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L if (dx or dy) else math.hypot(px - ax, py - ay)
            if d > md: md, mi = d, i
        if md > tol: keep[mi] = True; st.append((a, mi)); st.append((mi, b))
    return [p for p, k in zip(pts, keep) if k]

def shape_of(code):
    P = G.get(code)
    if not P: return None
    main = max(P, key=lambda p: area(p[0]) * math.cos(math.radians(pc(p)[1])))
    lon0, lat0 = pc(main); cl = math.cos(math.radians(lat0))
    def prj(r): return [((x - 360 * round((x - lon0) / 360)) * cl, -y) for x, y in r]
    PP = [[prj(r) for r in p] for p in P]
    mi = P.index(main); m = PP[mi][0]
    bx0, bx1 = min(a for a, b in m), max(a for a, b in m); by0, by1 = min(b for a, b in m), max(b for a, b in m)
    diag = math.hypot(bx1 - bx0, by1 - by0); tot = sum(area(p[0]) for p in PP)
    kept = []
    for p in PP:
        cx = sum(a for a, b in p[0]) / len(p[0]); cy = sum(b for a, b in p[0]) / len(p[0])
        dx = max(bx0 - cx, 0, cx - bx1); dy = max(by0 - cy, 0, cy - by1)
        if p is PP[mi] or area(p[0]) >= 0.05 * tot or math.hypot(dx, dy) <= max(1.0, 0.5 * diag): kept.append(p)
    xs = [a for p in kept for a, b in p[0]]; ys = [b for p in kept for a, b in p[0]]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    S = 190 / max(x1 - x0, y1 - y0, 1e-9)
    W, H = (x1 - x0) * S, (y1 - y0) * S; ox, oy = (200 - W) / 2, (200 - H) / 2
    nr = sum(len(p) for p in kept)
    d = []
    for p in kept:
        for k, r in enumerate(p):
            q = [((a - x0) * S + ox, (b - y0) * S + oy) for a, b in r]
            s = dp(q, 0.45)
            pts = []
            for a, b in s:
                t = (round(a), round(b))
                if not pts or pts[-1] != t: pts.append(t)
            if len(set(pts)) >= 3:
                d.append('M' + 'L'.join(f'{a} {b}' for a, b in pts) + 'Z')
            elif k == 0 and nr <= 60:
                cx = sum(a for a, b in q) / len(q); cy = sum(b for a, b in q) / len(q)
                d.append(f'M{cx - 1.6:.1f} {cy:.1f}l1.6 -1.6l1.6 1.6l-1.6 1.6Z')
    return {'d': ''.join(d), 'w': round(W), 'h': round(H)}

def geo_of(code):
    out = []
    for p in G.get(code, []):
        r = dp(p[0], 0.08)
        pts = []
        for a, b in r:
            t = (round(a * 10), round(b * 10))
            if not pts or pts[-1] != t: pts.append(t)
        flat = [v for t in pts for v in t]
        out.append(flat if len(pts) >= 3 else flat[:2])
    return out

# ------------------------------------------------------------ pays
keep = [c for c in C if c['cca3'] not in EXCLUDE]
codes = {c['cca3'] for c in keep}
countries, shapes, geos, issues = [], {}, {}, []
for c in keep:
    k = c['cca3']
    name = NAME.get(k, c['translations']['fra']['common'])
    cap = CAP.get(k, c['capital'][0] if c['capital'] else name)
    pk = PEAK.get(k) or ((peaks[k]['p'], peaks[k]['a']) if k in peaks else None)
    pop = pops.get(k)
    sh = shape_of(k)
    if not pk: issues.append(('peak', k))
    if not pop: issues.append(('pop', k))
    if not sh or not sh['d']: issues.append(('shape', k))
    alts = set(ALT.get(k, []))
    for t in (c['translations']['fra']['common'], c['translations']['fra']['official']):
        if t != name and len(t) < 40: alts.add(t)
    capalt = set(CAP_ALT.get(k, []))
    if c['capital'] and c['capital'][0] != cap: capalt.add(c['capital'][0])
    reg = REGION_FIX.get(k, REGION.get(c['region'], 'Océanie'))
    tier = 1 if k in CLASSIQUES else (2 if c['unMember'] else 3)
    countries.append({
        'c': k, 'i': c['cca2'].lower(), 'n': name, 'na': sorted(alts), 'cap': cap, 'ca': sorted(capalt),
        'pop': int(pop or 0), 'km2': int(round(c['area'])), 'pk': pk[0] if pk else '', 'alt': int(pk[1]) if pk else 0,
        'nb': [b for b in c['borders'] if b in codes and {k, b} != {'LKA', 'IND'}], 'r': reg, 't': tier, 'un': bool(c['unMember']),
        'll': [round(c['latlng'][0], 2), round(c['latlng'][1], 2)],
    })
    if sh: shapes[k] = sh
    geos[k] = geo_of(k)
# frontières symétriques
idx = {x['c']: x for x in countries}
for x in countries:
    for b in x['nb']:
        if x['c'] not in idx[b]['nb']: issues.append(('asym', x['c'], b)); idx[b]['nb'].append(x['c'])
countries.sort(key=lambda x: x['n'])

# ------------------------------------------------------------ carte du plateau (terres, Natural Earth I)
land = json.load(open(RAW + '/land-50m.json'))
sx, sy = land['transform']['scale']; tx, ty = land['transform']['translate']
arcs = []
for a in land['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ne(lon, lat):
    l, p = math.radians(lon), math.radians(lat); p2 = p * p; p4 = p2 * p2
    x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    return x, y
SC = 1000 / (2 * ne(180, 0)[0]); TOP = ne(0, 84)[1]
def mp(lon, lat):
    x, y = ne(lon, lat); return ((x + ne(180, 0)[0]) * SC, (TOP - y) * SC)
landd = []
for g in land['objects']['land']['geometries']:
    for p in polys(g):
        r = p[0]
        if max(b for a, b in r) < -58: continue
        # anneau qui franchit la ligne de changement de date : on le « déroule »
        # puis on le dessine aussi décalé de 360° (la partie hors carte est coupée)
        u = [r[0]]
        for a, b in r[1:]:
            pa = u[-1][0]
            while a - pa > 180: a -= 360
            while a - pa < -180: a += 360
            u.append((a, b))
        copies = [u]
        if max(a for a, b in u) > 180: copies.append([(a - 360, b) for a, b in u])
        if min(a for a, b in u) < -180: copies.append([(a + 360, b) for a, b in u])
        for cp in copies:
            q = dp([mp(a, max(b, -60)) for a, b in cp], 0.6)
            pts = []
            for a, b in q:
                t = (round(a, 1), round(b, 1))
                if not pts or pts[-1] != t: pts.append(t)
            if len(pts) >= 3 and area(pts) > 1.5:
                landd.append('M' + 'L'.join(f'{a:g} {b:g}' for a, b in pts) + 'Z')
H = mp(0, -60)[1]

# ------------------------------------------------------------ écriture
os.makedirs(OUT + '/data', exist_ok=True)
def js(name, obj, fn):
    with open(OUT + '/data/' + fn, 'w', encoding='utf-8') as f:
        f.write(f'/* généré par build.py — ne pas modifier à la main */\nself.{name} = ' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
js('COUNTRIES', countries, 'countries.js')
js('SHAPES', shapes, 'shapes.js')
js('GEO', geos, 'geo.js')
js('WORLD', {'w': 1000, 'h': round(H, 1), 'top': TOP, 'sc': SC, 'd': ''.join(landd)}, 'world.js')
fd = OUT + '/flags'; os.makedirs(fd, exist_ok=True)
for x in countries:
    src = os.path.join(SCR, 'rawflags', x['i'] + '.svg')
    if os.path.exists(src): shutil.copyfile(src, os.path.join(fd, x['i'] + '.svg'))
    else: issues.append(('flag', x['c']))
print('pays', len(countries), 'classiques', sum(1 for x in countries if x['t'] == 1), 'onu', sum(1 for x in countries if x['un']))
for i in issues: print('ISSUE', i)
for f in os.listdir(OUT + '/data'): print(f, os.path.getsize(OUT + '/data/' + f))
