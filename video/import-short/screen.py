"""Handy-Bildschirm fürs Import-Short: echte App-Aufnahmen → Bildfolge out/import/screen/s0001.jpg … (24 B/s)
   uv run --with pillow --with numpy python import-short/screen.py"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, json, os
from shots import B, C, SCREEN as T, FPS
R = 'out/import'; O = f'{R}/screen'; os.makedirs(O, exist_ok=True)
for f in os.listdir(O): os.remove(f'{O}/{f}')
W, H = 1170, 2532; K = 3
im = {k: Image.open(f'{R}/ui/{n}.png').convert('RGB') for k, n in dict(leer='01-leer', liest='02-liest', bild='04a-bild', raum='04-raeume', wahl='05-gewaehlt', eins='06-verbunden', liste='07-liste', plan='08-plan').items()}
tp = json.load(open(f'{R}/tipps.json'))
SEQ = [(0, 'leer'), (T['read'], 'liest'), (T['open'], 'bild'), (T['tapA'] + .06, 'wahl'), (T['tapB'] + .06, 'eins'), (T['list'], 'liste')]
TAPS = [(T['choose'], (195, 373)), (T['tapA'], tp['a']), (T['tapB'], tp['b']), (T['build'], (304, 768))]
s = lambda x: max(0., min(1., x)) ** 2 * (3 - 2 * max(0., min(1., x)))
def bild(t):
    i = max(k for k, (a, _) in enumerate(SEQ) if a <= t); a, n = SEQ[i]
    x = im[n]
    if n == 'bild':       # Scan-Linie deckt die erkannten Räume auf
        y0, y1 = 205 * K, 575 * K; p = s((t - T['scan0']) / (T['scan1'] - T['scan0'])); y = int(y0 + (y1 - y0) * p); x = x.copy()
        if p > 0: x.paste(im['raum'].crop((0, 0, W, y)), (0, 0))
        if p >= 1: x = im['raum'].copy()
        elif p > 0:
            g = Image.new('L', (W, H), 0); d = ImageDraw.Draw(g); d.rectangle([30 * K, y - 60, W - 30 * K, y], fill=70); d.rectangle([30 * K, y - 5, W - 30 * K, y + 5], fill=255)
            g = g.filter(ImageFilter.GaussianBlur(9)); x = Image.composite(Image.new('RGB', (W, H), (20, 130, 255)), x, g)
    if i and t - a < .22: x = Image.blend(bild(a - 1e-4) if SEQ[i-1][1] != 'bild' else im['raum'], x, s((t - a) / .22))
    return x
for f in range(round((B + C) * FPS)):
    t = f / FPS; x = bild(t).copy()
    for tt, (cx, cy) in TAPS:
        u = t - tt + .12
        if 0 <= u < .6:
            g = Image.new('L', (W, H), 0); d = ImageDraw.Draw(g); r = (16 + 22 * s(u / .5)) * K; a = 150 * (1 - s((u - .15) / .45)); d.ellipse([cx*K - r, cy*K - r, cx*K + r, cy*K + r], fill=int(a))
            x = Image.composite(Image.new('RGB', (W, H), (10, 100, 235)), x, g.filter(ImageFilter.GaussianBlur(3)))
    x.save(f'{O}/s{f + 1:04d}.jpg', quality=93)
print('ok', f + 1)
