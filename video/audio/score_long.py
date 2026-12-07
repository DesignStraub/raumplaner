"""Raumplaner – langes Video: Musik und Geräusche, komplett synthetisch.
   python score_long.py OUT_DIR CUES.json   → music.wav, sfx.wav (48 kHz, Stereo)
   CUES.json schreibt render.mjs am Ende von `node render.mjs long` (out/long-cues.json):
   clicks (Mausklicks), chapters ([Name, Start]), cues.chap (Kapitelkarten), cues.flash (harte Schnitte), pops (Möbel ploppen), end.
Ruhiger Teppich (84 BPM, F – Am – Dm – B♭), im Intro mit Puls, in den Kapiteln leise Achtel-Plucks, unter der Stimme zurückhaltend."""
import sys, json, numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 48000
rng = np.random.default_rng(11)
OUT, CF = sys.argv[1], sys.argv[2]
C = json.load(open(CF))
OFF = 0.5                                 # Sprache beginnt bei 0,5 s
DUR = C['end']; N = int(SR * DUR)
CH = {n: t for n, t in C['chapters']}
P2 = CH['What’s in this video']; OUTRO = CH['Outro']
TITLE = 10.65 + OFF                       # „This is Raumplaner“
def T(d): return np.arange(int(SR * d)) / SR
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def add(buf, x, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR); x = x[:max(0, N - i)]
    if i < 0: x = x[-i:]; i = 0
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[0, i:i + len(x)] += x * gain * l * 1.414; buf[1, i:i + len(x)] += x * gain * r * 1.414
def env(n, a, r):
    e = np.ones(n); na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] = np.linspace(0, 1, na) ** 2
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp_sweep(x, f0, f1, q=1.2):
    f, t, Z = signal.stft(x, SR, nperseg=2048)
    fc = np.geomspace(f0, f1, Z.shape[1]); bw = fc / q
    Z *= np.exp(-0.5 * ((f[:, None] - fc[None, :]) / bw[None, :]) ** 2)
    return signal.istft(Z, SR, nperseg=2048)[1][:len(x)]
def saw(f, d, voices=3, det=0.1):
    t = T(d); out = np.zeros(len(t))
    for v in range(voices):
        fv = f * 2 ** ((v - (voices - 1) / 2) * det / 12)
        out += signal.sawtooth(2 * np.pi * fv * t + rng.random() * 6.28)
    return out / voices
def pad(notes, d, cut):
    x = sum(saw(hz(n), d) for n in notes) / len(notes)
    return lp(lp(x, cut, 2), cut * 1.5, 2) * env(len(x), min(1.2, d / 2), min(1.4, d / 2))
def pluck(n, d=1.6, bright=1.0):
    t = T(d); f = hz(n); x = np.zeros(len(t))
    for k, a in [(1, 1), (2, .45 * bright), (3, .22 * bright), (4, .12 * bright), (6, .05 * bright)]:
        x += a * np.sin(2 * np.pi * f * k * 1.0008 ** k * t) * np.exp(-t * (2.2 + k * 1.3))
    return x * np.minimum(1, t * 400)
def kick(g=1.0):
    t = T(0.5); f = 45 + 80 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 8) + 0.2 * hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 90)) * g
def hat(): t = T(0.05); return hp(rng.standard_normal(len(t)), 7000, 2) * np.exp(-t * 110)
def boom(d=3.2):
    t = T(d); f = 30 + 45 * np.exp(-t * 6); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 1.4) + lp(rng.standard_normal(len(t)), 900, 2) * np.exp(-t * 5) * 0.7) * np.minimum(1, t * 300)
def riser(d, f0=250, f1=7000):
    x = bp_sweep(rng.standard_normal(int(SR * d)), f0, f1, 2.0); t = T(d); x = x[:len(t)] * (t / d) ** 2.2
    return x / (np.abs(x).max() + 1e-9)
def whoosh(d=0.5, f0=400, f1=4000):
    x = bp_sweep(rng.standard_normal(int(SR * d)), f0, f1, 1.6); t = T(d)[:len(x)]
    e = np.sin(np.pi * t / d) ** 2
    return x * e / (np.abs(x * e).max() + 1e-9)
def tick():
    t = T(0.04); return hp(rng.standard_normal(len(t)), 3000, 4) * np.exp(-t * 200) * 0.5 + np.sin(2 * np.pi * 2100 * t) * np.exp(-t * 150) * 0.25
def shimmer(d=2.5):
    t = T(d); return sum(np.sin(2 * np.pi * hz(n) * t) * np.exp(-t * (1.2 + i * 0.3)) * np.minimum(1, t * 30) for i, n in enumerate([84, 88, 91, 96])) * 0.25
def reverb(x, dur=2.8, decay=0.6):
    n = int(SR * dur); t = np.arange(n) / SR; out = []
    for c in range(2):
        ir = rng.standard_normal(n) * np.exp(-t / decay); ir = lp(ir, 6000, 1); ir /= np.sqrt((ir ** 2).sum())
        out.append(signal.fftconvolve(x[c], ir)[:x.shape[1]])
    return np.array(out)

BEAT = 60 / 84; BAR = 4 * BEAT; E8 = BEAT / 2
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
# Akkorde: Fmaj9 – Am7 – Dm9 – B♭maj7(#11), Schluss auf F
PROG = [([41, 53, 57, 60, 64, 67], [65, 69, 72, 76]), ([45, 52, 57, 60, 64, 67], [64, 69, 72, 76]),
        ([38, 50, 57, 60, 64, 65], [62, 65, 69, 72]), ([46, 53, 57, 62, 64, 65], [62, 65, 69, 74])]
def chord_at(t): return PROG[int(t / BAR) % 4]
def level(t):
    """Grundlautstärke der Musik: Intro voll, Titel/Übersicht mittel, Kapitel leise, Outro wieder voller"""
    if t < TITLE: return 1.0
    if t < CH['Getting started']: return 0.8
    if t < OUTRO: return 0.62
    return 0.95
# Pads: ein Akkord je Takt, weich überblendet
t = 0.0
while t < DUR:
    notes, _ = chord_at(t); d = min(BAR + 1.2, DUR - t + 0.1)
    add(mus, pad(notes, d, 1100 if t < OUTRO else 1500), t, 0.13 * level(t))
    t += BAR
# Bass: Grundton auf jeder Halben
t = 0.0
while t < DUR - 0.2:
    root = chord_at(t)[0][0] - 12 + 12; x = np.sin(2 * np.pi * hz(root) * T(BEAT * 2)) * env(int(SR * BEAT * 2), 0.02, 0.6)
    add(mus, lp(x, 300), t, 0.16 * level(t)); t += BEAT * 2
# Plucks: Intro und Outro Achtel, in den Kapiteln Viertel (ruhiger unter der Stimme)
t = 0.0; k = 0
while t < DUR - 1.5:
    _, arp = chord_at(t)
    step = E8 if (t < TITLE or t >= OUTRO) else BEAT
    if not (TITLE - 0.4 < t < TITLE + 1.6):
        add(mus, pluck(arp[k % 4] + (12 if t < TITLE and k % 8 == 7 else 0), 1.1, 1.1), t, (0.07 if step == E8 else 0.05) * level(t), (-0.45, 0.45)[k % 2])
    k += 1; t += step
# Rhythmus: Puls im Intro und Outro, sehr leise Hats in den Kapiteln
t = BAR
while t < TITLE - 0.2: add(mus, kick(0.5), t, 1.0); t += BEAT
t = TITLE
while t < DUR - 1.2:
    inside = t >= CH['Getting started'] and t < OUTRO
    if t >= OUTRO: add(mus, kick(0.38), t, 1.0)
    add(mus, hat(), t + E8, 0.025 if inside else 0.035, 0.3)
    t += BEAT
# ---------- Effekte ----------
add(sfx, riser(1.6, 200, 8000), TITLE - 1.6, 0.18); add(sfx, boom(4.0), TITLE, 0.6); add(sfx, shimmer(3.0), TITLE + 0.3, 0.45)
add(sfx, whoosh(0.8, 2500, 300), P2 - 0.3, 0.08)                         # Übersicht: Unschärfe
for t in C['cues'].get('chap', []):                                      # Kapitelkarten
    add(sfx, whoosh(0.6, 300, 4500), t - 0.35, 0.12, 0.2); add(sfx, pluck(84, 1.8, 0.6), t + 0.05, 0.06); add(sfx, pluck(91, 1.8, 0.6), t + 0.12, 0.04, 0.3)
for t in C['cues'].get('flash', []): add(sfx, whoosh(0.4, 600, 5000), t - 0.2, 0.08)
for t in sorted(set(round(x, 2) for x in C['clicks'])): add(sfx, tick(), t, 0.22, 0.15)
for i, t in enumerate(sorted(C['pops'])): add(sfx, pluck([74, 77, 79, 81, 84, 86][i % 6], 0.7, 1.5), t + 0.05, 0.08, -0.4 + (i % 6) * 0.16)
add(sfx, riser(1.4, 200, 6000), OUTRO - 1.4, 0.1); add(sfx, boom(4.5), OUTRO, 0.45); add(sfx, shimmer(3.5), OUTRO + 0.4, 0.4)
# Schlussakkord F
add(mus, pad([41, 53, 57, 60, 64, 69, 72], 5.5, 1600), DUR - 5.6, 0.16)
add(mus, pluck(77, 3.5, 0.8), DUR - 5.4, 0.12)
# ---------- Raum, Blenden ----------
mus = mus + reverb(mus) * 0.35; sfx = sfx + reverb(sfx, 2.2, 0.4) * 0.2
fade = np.ones(N); fl = int(SR * 2.0); fade[-fl:] = np.linspace(1, 0, fl) ** 2
fi = int(SR * 0.05); fade[:fi] = np.linspace(0, 1, fi)
mus *= fade; sfx *= fade
for name, x in [('music', mus), ('sfx', sfx)]:
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    wavfile.write(f'{OUT}/{name}.wav', SR, (x.T * 32767).astype(np.int16))
print('ok', round(DUR, 2), 's,', len(C['clicks']), 'Klicks,', len(C['pops']), 'Pops,', len(C['cues'].get('chap', [])), 'Kapitel')
