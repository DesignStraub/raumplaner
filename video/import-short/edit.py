"""Schnitt, Farbe, Untertitel, Ton → out/import/short.mp4   (Aufruf aus video/)
   uv run --with pillow --with numpy --with scipy python import-short/edit.py [--quelle DIR] [--still 1.5,9] [--vo audio/vo/vo-import-en.mp3]"""
import sys, os, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from shots import *
arg = lambda k, d=None: sys.argv[sys.argv.index('--' + k) + 1] if '--' + k in sys.argv else d
Q = arg('quelle', 'out/import/r'); W, H = 1080, 1920; f1 = lambda s, w=680: ImageFont.truetype(f'blender/fonts/SF-{w}.ttf', s)
LIST = [(s, i + 1) for s in ('A', 'BC', 'D', 'E1', 'E2', 'F', 'G') for i in range(round(SHOTS[s] * FPS))]
CAPS = [(.25, 1.95, 'This is just\na floor plan.'), (2.0, 3.95, 'A flat picture,\nfrom a listing.'), (4.45, 6.1, 'Drop it into\nRaumplaner…'), (6.15, 8.45, '…and it finds\nthe rooms for you.'), (8.5, 9.45, 'Want an\nopen kitchen?'), (9.5, 10.45, 'Tap two rooms.'), (10.5, 11.75, 'The wall is gone.'), (11.8, 12.95, 'Now press build…'), (13.0, 17.5, '…and watch your plan\nbecome a home.'),
        (17.85, 19.35, 'Step inside.'), (19.4, 21.15, 'Feel the space.'), (21.35, 24.65, 'Catch the\nevening light…'), (25.4, 29.1, '…before a single\nbrick is laid.')]
s01 = lambda x: max(0., min(1., x)) ** 2 * (3 - 2 * max(0., min(1., x)))
def textbild(txt, size, w=680, fill=(255, 255, 255)):
    L = Image.new('L', (W, 420), 0); d = ImageDraw.Draw(L); d.multiline_text((W / 2, 210), txt, font=f1(size, w), fill=255, anchor='mm', align='center', spacing=10); return L
CB = [textbild(c[2], 82) for c in CAPS]; SUB = textbild('Free. No sign-up.\nRight in your browser.', 54, 400); URL = textbild('Link in the description', 40, 680)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); vig = 1 - .30 * np.clip(((xx / W - .5) ** 2 * 1.5 + (yy / H - .5) ** 2 * 1.25) * 1.9, 0, 1) ** 1.3; vig = vig[..., None]
top = (1 - .38 * np.clip(1 - np.abs(yy - 330) / 420, 0, 1) ** 1.2)[..., None]
def lade(s, i): return Image.open(f'{Q}/{s}/f{i:04d}.png')
def legen(im, L, y, a, dy=0):
    if a <= 0: return im
    M = Image.new('L', (W, H), 0); M.paste(L, (0, int(y + dy) - 210)); sh = M.filter(ImageFilter.GaussianBlur(16)).point(lambda v: min(255, int(v * 1.5 * a * .75))); im = Image.composite(Image.new('RGB', (W, H), (8, 6, 5)), im, sh); return Image.composite(Image.new('RGB', (W, H), (255, 252, 246)), im, M.point(lambda v: int(v * a)))
def bild(k):
    s, i = LIST[k]; t = k / FPS
    if s == 'G':
        u = i / FPS; b = lade('F', round(F * FPS)).convert('RGB').resize((W, H), Image.LANCZOS); g = s01(u / .7); b = b.filter(ImageFilter.GaussianBlur(26 * g + .01)); im = Image.fromarray((np.asarray(b) * (1 - .72 * g)).astype(np.uint8))
        l = lade('G', i).convert('RGBA').resize((W, H), Image.LANCZOS); l = ImageChops.offset(l, 0, -120); im.paste(l, (0, 0), l)
    else: im = lade(s, i).convert('RGB').resize((W, H), Image.LANCZOS)
    x = np.asarray(im).astype(np.float32) / 255
    # Glanz um helle Stellen
    kl = im.resize((W // 4, H // 4), Image.BILINEAR); h = np.clip((np.asarray(kl).astype(np.float32) / 255 - (.62 if s == 'F' else .8)) * 2.2, 0, 1) * (.0 if s == 'BC' else 1); gl = Image.fromarray((h * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(16)).resize((W, H), Image.BILINEAR)
    x = 1 - (1 - x) * (1 - np.asarray(gl).astype(np.float32) / 255 * np.array([1, .86, .66], np.float32) * (.5 if s == 'F' else .22))
    # Farbe: Tiefen leicht kühl, Lichter warm, etwas mehr Kontrast
    l = x.mean(-1, keepdims=True); x = x + (1 - l) ** 3 * np.array([-.008, 0, .014], np.float32) + l ** 2 * np.array([.012, .002, -.014], np.float32); x = np.clip(x, 0, 1); x = x + (x * x * (3 - 2 * x) - x) * .22; l = x.mean(-1, keepdims=True); x = l + (x - l) * 1.07
    c = [(n, a, b) for n, (a, b, _) in enumerate(CAPS) if a <= t < b]; x = x * (1.07 if s in ('A', 'BC', 'D') else 1) * vig * (top if s != 'G' else 1)
    im = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8))
    for n, a, b in c: e = s01((t - a) / .2) * s01((b - t) / .12); im = legen(im, CB[n], 205 if 6.1 < a < 12.9 else 330, e, 22 * (1 - s01((t - a) / .28)))
    if s == 'G': im = legen(im, SUB, 1130, s01((u - .95) / .4), 20 * (1 - s01((u - .95) / .5))); im = legen(im, URL, 1290, .9 * s01((u - 1.4) / .4))
    if k < 6: im = Image.blend(Image.new('RGB', (W, H)), im, s01((k + 3) / 8))
    return im
if arg('still'):
    for t in arg('still').split(','): bild(int(float(t) * FPS)).save(f'out/import/still-{float(t):05.2f}.jpg', quality=92)
    sys.exit()
VO = arg('vo'); O = arg('out', 'out/import/short.mp4'); inp = ['-i', 'out/import/music.wav', '-i', 'out/import/sfx.wav']; ac = '[1:a]volume=0.9[m];[2:a]volume=0.75[f];'
if VO: inp += ['-i', VO]; ac = '[3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=300|300,volume=1.15,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,asplit[v1][v2];[1:a]volume=0.62[m0];[m0][v1]sidechaincompress=threshold=0.04:ratio=6:attack=15:release=350[m];[2:a]volume=0.7[f];'
ac += ('[m][f][v2]amix=inputs=3' if VO else '[m][f]amix=inputs=2') + ':normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=9[a];[0:v]noise=alls=3:allf=t,format=yuv420p[v]'
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', *inp, '-filter_complex', ac, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-tune', 'film', '-maxrate', '40M', '-bufsize', '80M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', str(len(LIST) / FPS), O], stdin=subprocess.PIPE)
with ThreadPoolExecutor(6) as ex:
    for a in range(0, len(LIST), 24):
        for im in ex.map(bild, range(a, min(a + 24, len(LIST)))): ff.stdin.write(im.tobytes())
ff.stdin.close(); print('fertig', ff.wait(), O)
