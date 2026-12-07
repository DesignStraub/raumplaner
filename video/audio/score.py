"""Raumplaner-Short: Musik und Geräusche, komplett synthetisch (keine Lizenzfragen).
   python score.py OUT_DIR [SCHNITTE]  → music.wav, sfx.wav (48 kHz, Stereo)
   SCHNITTE = window.SHORT_T als JSON (G,Z,D,E,B,X,A,END): alle Zeiten werden stückweise auf die neuen Schnitte verzogen
Takt: Achtel = 0,385 s (78 BPM). Alle Schnitte des Shorts liegen auf diesem Raster."""
import sys, numpy as np
from scipy import signal
import json
SR = 48000
rng = np.random.default_rng(7)
OUT = sys.argv[1]
OLD = [0, 3.3, 6.0, 8.7, 11.01, 14.81, 18.61, 21.03, 25.83]
CUT = json.loads(sys.argv[2]) if len(sys.argv) > 2 else None
NEW = [0] + [CUT[k] for k in 'G Z D E B X A END'.split()] if CUT else OLD
def W(t): return float(np.interp(t, OLD, NEW, left=t, right=NEW[-1] + t - OLD[-1]))   # alte Zeit → neue Zeit
DUR = NEW[-1]; N = int(SR * DUR)
def T(d): return np.arange(int(SR * d)) / SR
def hz(n): return 440 * 2 ** ((n - 69) / 12)            # MIDI → Hz
def add(buf, x, t0, gain=1.0, pan=0.0, anchor=None):
    t0 = W(anchor) + (t0 - anchor) if anchor is not None else W(t0)
    i = int(t0 * SR); x = x[:max(0, N - i)]
    if i < 0: x = x[-i:]; i = 0
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[0, i:i + len(x)] += x * gain * l * 1.414; buf[1, i:i + len(x)] += x * gain * r * 1.414
def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus; na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 2 * sus
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp_sweep(x, f0, f1, q=1.2):
    """Rauschen durch ein wanderndes Bandpassfilter (im Spektrum, Bild für Bild)"""
    f, t, Z = signal.stft(x, SR, nperseg=2048)
    fc = np.geomspace(f0, f1, Z.shape[1]); bw = fc / q
    Z *= np.exp(-0.5 * ((f[:, None] - fc[None, :]) / bw[None, :]) ** 2)
    return signal.istft(Z, SR, nperseg=2048)[1][:len(x)]
def saw(f, d, voices=3, det=0.12):
    t = T(d); out = np.zeros(len(t))
    for v in range(voices):
        fv = f * 2 ** ((v - (voices - 1) / 2) * det / 12); ph = rng.random() * 6.28
        for k in range(1, int(9000 / fv) + 1): out += np.sin(2 * np.pi * fv * k * t + ph * k) / k
    return out / voices
def pad(notes, t0, t1, gain, cut=1400):
    d = t1 - t0; x = sum(saw(hz(n), d) for n in notes) / len(notes)
    x = lp(x, cut, 2) * env(len(x), min(1.4, d / 2), min(1.6, d / 2))
    return x * gain
def pluck(n, d=1.6, bright=1.0):
    t = T(d); f = hz(n); x = np.zeros(len(t))
    for k, a in [(1, 1), (2, .45 * bright), (3, .22 * bright), (4, .12 * bright), (6, .05 * bright)]:
        x += a * np.sin(2 * np.pi * f * k * 1.0008 ** k * t) * np.exp(-t * (2.2 + k * 1.3))
    return x * np.minimum(1, t * 400)
def kick(g=1.0):
    t = T(0.55); f = 45 + 85 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 7.5) + 0.25 * hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 90)) * g
def boom(d=3.2):
    t = T(d); f = 30 + 45 * np.exp(-t * 6); ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 1.4)
    nz = lp(rng.standard_normal(len(t)), 900, 2) * np.exp(-t * 5) * 0.7
    return (body + nz) * np.minimum(1, t * 300)
def riser(d, f0=250, f1=7000):
    x = bp_sweep(rng.standard_normal(int(SR * d)), f0, f1, 2.0)
    t = T(d); x = x[:len(t)] * (t / d) ** 2.2
    tone = np.sin(2 * np.pi * np.cumsum(np.geomspace(110, 880, len(t))) / SR) * (t / d) ** 3 * 0.25
    return x / (np.abs(x).max() + 1e-9) + tone
def whoosh(d=0.5, f0=400, f1=4000):
    x = bp_sweep(rng.standard_normal(int(SR * d)), f0, f1, 1.6); t = T(d)[:len(x)]
    e = np.sin(np.pi * t / d) ** 2
    return x * e / (np.abs(x * e).max() + 1e-9)
def tick():
    t = T(0.05); return hp(rng.standard_normal(len(t)), 2500, 4) * np.exp(-t * 160) * 0.6 + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 120) * 0.3
def shimmer(d=2.5):
    t = T(d); x = sum(np.sin(2 * np.pi * hz(n) * t) * np.exp(-t * (1.2 + i * 0.3)) * np.minimum(1, t * 30) for i, n in enumerate([86, 90, 93, 98]))
    return x * 0.25
def reverb(x, dur=2.8, decay=0.55):
    n = int(SR * dur); t = np.arange(n) / SR
    out = []
    for c in range(2):
        ir = rng.standard_normal(n) * np.exp(-t / decay); ir = lp(ir, 6000, 1); ir /= np.sqrt((ir ** 2).sum())
        out.append(signal.fftconvolve(x[c], ir)[:x.shape[1]])
    return np.array(out)

E8 = 0.385  # Achtel
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
# ---------- Akkorde (d-Moll → B → F → C → Auflösung D-Dur) ----------
D_m9 = [50, 57, 62, 65, 69, 76]; Bb = [46, 53, 58, 62, 65, 69]; F = [41, 53, 57, 60, 65, 72]; C = [48, 55, 60, 62, 67, 74]; Gm = [43, 55, 58, 62, 65, 70]; Dmaj = [38, 50, 57, 62, 66, 69, 76]
for notes, a, b, g in [(D_m9, 0.0, 3.6, .16), (Bb, 3.3, 6.2, .15), (F, 6.0, 8.8, .16), (C, 8.7, 11.2, .16), (Gm, 11.0, 15.0, .13), (Bb, 14.8, 18.8, .12), (C, 18.6, 21.2, .15), (Dmaj, 21.0, 25.8, .2)]:
    add(mus, pad(notes, W(a), W(b), g, 1200 if a < 6 else 1700), a, 1.0, 0)
# ---------- Klaviertöne ----------
for t, n in [(0.3, 74), (1.7, 69), (2.3, 72), (3.35, 70), (4.55, 74), (5.3, 77)]:
    add(mus, pluck(n, 2.2, 0.8), t, 0.16, -0.2 + 0.1 * (n % 3))
# Arpeggio ab 3D (Achtel), mit Akkordwechsel
arp = {6.0: [65, 69, 72, 77], 8.7: [67, 72, 74, 79], 11.0: [67, 70, 74, 77], 14.8: [65, 70, 74, 77], 18.6: [67, 72, 76, 79]}
for st, en in [(6.0, 14.8), (18.6, 21.0)]:
    k = 0; t = st
    while t < en - 0.05:
        key = max(x for x in arp if x <= t + 1e-6); notes = arp[key]
        add(mus, pluck(notes[k % 4], 0.9, 1.2), t, 0.075 if t < 11 else 0.06, (-0.5, 0.5)[k % 2]); k += 1; t += E8
# Durchlaufen: ruhige Klaviertöne
for t, n in [(14.85, 74), (15.6, 77), (16.4, 81), (17.2, 79), (17.95, 74)]:
    add(mus, pluck(n, 2.4, 0.7), t, 0.14, 0)
# Möbel ploppen: aufsteigende Töne
for i, n in enumerate([74, 77, 79, 81, 84, 86]):
    kp = max((NEW[5] - NEW[4]) / 3.8, 0.75)   # wie popItem im Director
    add(sfx, pluck(n, 0.7, 1.5), 11.01 + (0.25 + i * 0.2) * kp + 0.05, 0.09, -0.4 + i * 0.16, anchor=11.01)
# ---------- Rhythmus ----------
t = 6.0
while t < 14.7:
    add(mus, kick(0.55 if t < 11 else 0.32), t, 1.0); t += 2 * E8
t = 18.6
while t < 20.9:
    add(mus, kick(0.4), t, 1.0); t += 2 * E8
for st, en in [(3.3, 6.0), (6.0, 11.0), (18.6, 21.0)]:   # leise Ticks auf den Achteln
    t = st
    while t < en - 0.05:
        add(mus, hp(rng.standard_normal(int(SR * .04)), 7000, 2) * np.exp(-T(.04) * 120), t, 0.03, 0.3); t += E8
# ---------- Effekte ----------
add(sfx, riser(1.4), 6.0 - 1.4, 0.16, anchor=6.0); add(sfx, boom(3.0), 6.0, 0.55)
for t in [8.7, 9.47, 10.23]: add(sfx, kick(0.7), t, 0.8); add(sfx, whoosh(0.35, 600, 5000), t - 0.12, 0.07, anchor=t)
add(sfx, whoosh(0.55, 300, 4500), 8.7 - 0.38, 0.14, -0.3, anchor=8.7); add(sfx, whoosh(0.5, 300, 4000), 11.01 - 0.3, 0.12, 0.3, anchor=11.01)
add(sfx, whoosh(0.7, 2000, 300), 14.81 - 0.25, 0.08, anchor=14.81); add(sfx, whoosh(1.1, 300, 6000), 18.6 + 0.05, 0.07)  # Abtauchen in den Raum, Scan der Blaupause
add(sfx, riser(1.6, 200, 8000), 21.03 - 1.6, 0.18, anchor=21.03); add(sfx, boom(4.5), 21.03, 0.7); add(sfx, shimmer(3.0), 21.5, 0.5)
for t in [3.3 + 0.12, 3.3 + 0.7, 3.3 + 2.62]: add(sfx, tick(), t, 0.25, 0.1)      # Tipps aufs Handy
# ---------- Raum, Blenden ----------
mus = mus + reverb(mus) * 0.35; sfx = sfx + reverb(sfx, 2.2, 0.4) * 0.22
fade = np.ones(N); fl = int(SR * 0.9); fade[-fl:] = np.linspace(1, 0, fl) ** 2
fi = int(SR * 0.08); fade[:fi] = np.linspace(0, 1, fi)
mus *= fade; sfx *= fade
from scipy.io import wavfile
for name, x in [('music', mus), ('sfx', sfx)]:
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    wavfile.write(f'{OUT}/{name}.wav', SR, (x.T * 32767).astype(np.int16))
print('ok')
