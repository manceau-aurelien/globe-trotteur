import json, re, sys, unicodedata
RAW = sys.argv[1]
def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]', '', s)

C = json.load(open(RAW + '/countries.json', encoding='utf-8'))
byname = {}
for c in C:
    for k in [c['translations']['fra']['common'], c['translations']['fra']['official'], c['name']['common']]:
        byname[norm(k)] = c['cca3']

# ---- peaks
w = json.load(open(RAW + '/fr_peaks.json', encoding='utf-8'))['parse']['wikitext']['*']
w = re.sub(r'<ref[^>]*/>', '', w)
w = re.sub(r'<ref[^>]*>.*?</ref>', '', w, flags=re.S)
tbl = w[w.find('{|'):]
rows = tbl.split('|-')[1:]
peaks = {}
unmatched = []
def clean(s):
    s = re.sub(r'\[\[([^\]|]*)\|([^\]]*)\]\]', r'\2', s)
    s = re.sub(r'\[\[([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'\{\{[^}]*\}\}', '', s)
    s = re.sub(r"'''?", '', s)
    return re.sub(r'\s+', ' ', s).strip(' |')
for r in rows:
    m = re.search(r'\{\{([^}|]+)(\|[^}]*)?\}\}', r)
    a = re.search(r'formatnum:\s*(-?[\d ]+)', r)
    if not m or not a: continue
    name = m.group(1).strip()
    alt = int(a.group(1).replace(' ', ''))
    # peak cell = text between continent cell and altitude: take the cell before 'align="right" | {{formatnum'
    cells = re.split(r'\n\||\|\|', r)
    peak = ''
    for i, cell in enumerate(cells):
        if 'formatnum' in cell and i > 0:
            peak = clean(cells[i - 1]); break
    k = norm(name)
    code = byname.get(k)
    if not code: unmatched.append((name, peak, alt)); continue
    if code not in peaks: peaks[code] = {'p': peak, 'a': alt}
print('peaks matched', len(peaks))
for u in unmatched: print('UNMATCHED', u)
json.dump(peaks, open(RAW + '/../peaks_auto.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

# ---- population
wb = json.load(open(RAW + '/wb_pop.json', encoding='utf-8'))[1]
pop = {d['countryiso3code']: (d['value'], d['date']) for d in wb if d['value']}
codes = {c['cca3'] for c in C}
pp = {k: v[0] for k, v in pop.items() if k in codes}
print('pop matched', len(pp))
print('NO POP', sorted(codes - set(pp)))
print('NO PEAK', sorted(codes - set(peaks)))
json.dump(pp, open(RAW + '/../pop_auto.json', 'w'), indent=0)
