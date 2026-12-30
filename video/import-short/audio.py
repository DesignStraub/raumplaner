"""Musik + Geräusche fürs Import-Short, synthetisch (Klänge aus ../audio/score.py) → out/import/{music,sfx}.wav
   uv run --with numpy --with scipy python import-short/audio.py"""
import sys, os
from shots import *
V = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = open(V + '/audio/score.py').read().split('E8 = 0.385')[0]
sys.argv = ['x', V + '/out/import']; exec(src)
tA, tB, tC, tD, tE, tE2, tF, tG = 0, A, A + B, A + B + C, A + B + C + D, A + B + C + D + E1, A + B + C + D + E1 + E2, A + B + C + D + E1 + E2 + F; DUR = tG + G; N = int(SR * DUR)
W = lambda t: t
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
Dm, Bb, Fd, Cd, Gm, DM = [38, 57, 62, 65, 69, 76], [46, 53, 58, 62, 65, 69], [41, 53, 57, 60, 65, 72], [48, 55, 60, 62, 67, 74], [43, 55, 58, 62, 65, 70], [38, 50, 57, 62, 66, 69, 76]
ch = [(Dm, tA, tB, .13), (Bb, tB, tC, .13), (Gm, tC, tC + C * .55, .13), (Cd, tC + C * .55, tD, .15), (Fd, tD, tD + D / 2, .2), (Cd, tD + D / 2, tE, .2), (Bb, tE, tE2, .16), (Fd, tE2, tF, .16), (Gm, tF, tF + F / 2, .17), (Cd, tF + F / 2, tG, .18), (DM, tG, DUR, .22)]
for n, a, b, g in ch: x = pad(n, a, min(b + .9, DUR), g, 1100 if a < tD else 1900); add(mus, x, max(0, a - .2))
# Klavier: ruhiges Motiv, ab dem Bauen Achtel-Arpeggio
for t, n in [(.25, 74), (1.2, 77), (2.1, 76), (3.0, 69), (tB + .3, 70), (tB + 1.5, 74), (tB + 2.6, 77), (tB + 3.7, 81), (tC + .2, 79), (tC + 1.4, 77), (tC + 2.5, 76)]: add(mus, pluck(n, 2.6, .7), t, .17, -.15)
for n, a, b, g in ch[4:10]:
    k, e = 0, (b - a) / max(1, round((b - a) / .3125))
    while a + k * e < b - .02: add(mus, pluck(n[2:][[0, 2, 1, 3][k % 4]] + 12, 1.1, 1.0), a + k * e, .085 if a < tE else .06, (-.45, .45)[k % 2]); k += 1
for t, n in [(tE + .1, 82), (tE + 1.2, 81), (tE + 2.3, 77), (tE2 + .1, 84), (tE2 + 1.3, 81), (tE2 + 2.4, 79), (tF + .2, 82), (tF + 2.4, 84)]: add(mus, pluck(n, 2.6, .8), t, .14, .1)
t = tD
while t < tE - .1: add(mus, kick(.6), t, .9); t += .625
t = tF + 1.25
while t < tG - .1: add(mus, kick(.35), t, .8); t += .625
# Geräusche
add(sfx, whoosh(.8, 250, 2500), tB + .05, .1); sc_ = SCREEN
for q in ('choose', 'tapA', 'tapB', 'build'): add(sfx, tick(), tB + sc_[q], .55)
x = whoosh(sc_['scan1'] - sc_['scan0'], 700, 5200); add(sfx, x, tB + sc_['scan0'], .075)
for i, n in enumerate([74, 77, 81, 84, 86, 89]): add(sfx, pluck(n, .9, 1.3), tB + sc_['scan0'] + .2 + i * .22, .07, -.4 + i * .16)
add(sfx, pluck(81, 1.2, 1.4), tB + sc_['tapB'] + .08, .12); add(sfx, pluck(86, 1.4, 1.4), tB + sc_['tapB'] + .17, .12)
add(sfx, riser(1.3, 250, 6500), tD - 1.3, .15); add(sfx, boom(3.0), tD, .5)
for i in range(13): add(sfx, whoosh(.32, 200, 900), tD + (8 + i * 2.4) / FPS - .02, .05, -.6 + i * .1); add(sfx, kick(.25), tD + (8 + i * 2.4 + 12) / FPS, .28, -.6 + i * .1)
for i in range(35): u = tD + (52 + i * 1.05 + 6.5) / FPS; add(sfx, lp(rng.standard_normal(int(SR * .09)), 700) * np.exp(-T(.09) * 60), u, .3, rng.uniform(-.6, .6))
add(sfx, whoosh(.9, 2600, 250), tE - .35, .11); add(sfx, whoosh(.6, 1800, 300), tE2 - .2, .05)
add(sfx, whoosh(.55, 300, 1500), tF + .12, .12); add(sfx, boom(2.2), tF + (5 + 26 / 2.75) / FPS, .5)
for i in range(7): t = tF + (36 + i * 3) / FPS; add(sfx, tick(), t, .3, -.5 + i * .16); add(sfx, pluck([74, 77, 81, 84, 86, 89, 93][i], 1.4, .8), t, .06, -.5 + i * .16)
add(sfx, riser(1.2, 200, 7000), tG - 1.2, .12); add(sfx, boom(4.0), tG, .55); add(sfx, shimmer(3.0), tG + .3, .45)
mus = mus + reverb(mus) * .4; sfx = sfx + reverb(sfx, 2.2, .4) * .25
fade = np.ones(N); fl = int(SR * 1.1); fade[-fl:] = np.linspace(1, 0, fl) ** 1.6; fade[:2400] = np.linspace(0, 1, 2400); mus *= fade; sfx *= fade
from scipy.io import wavfile
for n, x in [('music', mus), ('sfx', sfx)]: wavfile.write(f'{OUT}/{n}.wav', SR, (x.T / np.abs(x).max() * .89 * 32767).astype(np.int16))
print('ok', DUR)
