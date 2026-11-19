import json, re, sys
RAW = sys.argv[1]
w = json.load(open(RAW + '/en_peaks.json', encoding='utf-8'))['parse']['wikitext']['*']
w = re.sub(r'<ref[^>]*/>', '', w)
w = re.sub(r'<ref[^>]*>.*?</ref>', '', w, flags=re.S)
w = re.sub(r'\{\{efn[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}', '', w)
w = re.sub(r'\{\{citation needed[^}]*\}\}', '', w)
tbl = w[w.find('{|'):]
rows = re.split(r'\n\|-[^\n]*', tbl)[1:]
def clean(s):
    s = re.sub(r'\[\[([^\]|]*)\|([^\]]*)\]\]', r'\2', s)
    s = re.sub(r'\[\[([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'\{\{[^}]*\}\}', '', s)
    s = re.sub(r"'''?", '', s)
    return re.sub(r'\s+', ' ', s).strip(' |')
en = {}
for r in rows:
    m = re.search(r'^\s*\|\s*\{\{([A-Z]{3})', r)
    if not m: continue
    code = m.group(1)
    parts = r.split('\n|')
    if len(parts) < 3: continue
    hp = parts[1] if not parts[1].startswith('{{') else parts[2]
    a = re.search(r'epi/moft\|(-?[\d.,]+)', hp)
    if not a: continue
    name = clean(hp.split('{{epi')[0])
    en[code] = {'p': name, 'a': round(float(a.group(1).replace(',', '')))}
print('EN', len(en))
fr = json.load(open(RAW + '/../peaks_auto.json', encoding='utf-8'))
for k, v in {'CPV': ('Pico do Fogo', 2829), 'MKD': ('Mont Korab', 2764), 'REU': ('Piton des Neiges', 3070), 'SJM': ('Newtontoppen', 1717)}.items():
    fr[k] = {'p': v[0], 'a': v[1]}
C = json.load(open(RAW + '/countries.json', encoding='utf-8'))
out = {}
for c in C:
    k = c['cca3']
    if k in fr: out[k] = dict(fr[k], s='fr')
    elif k in en: out[k] = dict(en[k], s='en')
    if k in fr and k in en and abs(fr[k]['a'] - en[k]['a']) > 150:
        print('DIFF', k, fr[k], en[k])
for c in C:
    k = c['cca3']
    if k not in out: print('MISSING', k, c['name']['common'])
    elif out[k]['s'] == 'en': print('EN-ONLY', k, c['translations']['fra']['common'], '|', out[k]['p'], out[k]['a'])
json.dump(out, open(RAW + '/../peaks_merged.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
