"""Génère les icônes PNG de l'application. usage : python -I icons.py <dossier icons>"""
import sys, math
from PIL import Image, ImageDraw
out = sys.argv[1]

def globe(d, c, k):
    d.ellipse([c - 170 * k, c - 170 * k, c + 170 * k, c + 170 * k], fill='#163b56', outline='#eadfbf', width=int(14 * k))
    d.ellipse([c - 70 * k, c - 170 * k, c + 70 * k, c + 170 * k], outline='#cfc6a9', width=int(10 * k))
    for y, w in ((0, 170), (-86, 146), (86, 146)):
        d.line([c - w * k, c + y * k, c + w * k, c + y * k], fill='#cfc6a9', width=int(10 * k))
    R = 212 * k
    for i in range(24):
        a0 = i * 2 * math.pi / 24; a1 = a0 + 2 * math.pi / 24 * 0.56
        d.arc([c - R, c - R, c + R, c + R], math.degrees(a0), math.degrees(a1), fill='#e4572e', width=int(16 * k))
    d.ellipse([c - 26 * k, c - 212 * k - 26 * k, c + 26 * k, c - 212 * k + 26 * k], fill='#e9c46a', outline='#ffffff', width=int(8 * k))

def make(size, maskable=False):
    S = 4 * size
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if maskable:   # fond plein, dessin réduit pour rester dans la zone sûre (80 %)
        d.rectangle([0, 0, S, S], fill='#0f2a3d'); globe(d, S / 2, S / 512 * 0.74)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=110 * S / 512, fill='#0f2a3d'); globe(d, S / 2, S / 512)
    name = f'icon-maskable-{size}.png' if maskable else f'icon-{size}.png'
    im.resize((size, size), Image.LANCZOS).save(f'{out}/{name}')

for s in (192, 512):
    make(s); make(s, True)
print('ok')
