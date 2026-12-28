// Pläne mit gefüllten Wänden (die meisten Anzeigen): Nur dicke Flächen im Wandton sind Wand. Möbel, Türbögen, Maßlinien und
// Texturen sind dünner oder anders getönt und fallen weg. Lücken in den Wänden (Türen, Fenster) werden überbrückt, die
// eingeschlossenen Flächen sind Räume. Sie wachsen bis zur Wandmitte und werden zu Vielecken mit gemeinsamen Kanten, auch schräg.

const integral = (g, w, h) => { const I = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } } return I; };
const summe = (I, w, x0, y0, x1, y1) => I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
function offen(m, w, h, k) { // nur behalten, was ein k×k-Quadrat fasst
  const I = integral(m, w, h), J = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y + k <= h; y++) for (let x = 0; x + k <= w; x++) if (summe(I, w, x, y, x + k, y + k) === k * k) J[y * w + x] = 1;
  const K = integral(J, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && summe(K, w, Math.max(0, x - k + 1), Math.max(0, y - k + 1), x + 1, y + 1) > 0) o[y * w + x] = 1;
  return o;
}
function dickeProPixel(m, w, h) { // kürzester und längster gerader Lauf durch jedes Pixel
  const a = new Uint16Array(w * h), b = new Uint16Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { if (!m[y * w + x]) { x++; continue; } let e = x; while (e < w && m[y * w + e]) e++; a.fill(e - x, y * w + x, y * w + e); x = e; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h;) { if (!m[y * w + x]) { y++; continue; } let e = y; while (e < h && m[e * w + x]) e++; for (let q = y; q < e; q++) b[q * w + x] = e - y; y = e; }
  return [a, b];
}
export function teile(m, w, h) { // zusammenhängende Flächen (4er-Nachbarschaft)
  const t = new Int32Array(w * h).fill(-1), out = [], st = [];
  for (let i = 0; i < w * h; i++) { if (!m[i] || t[i] >= 0) continue; const n = out.length, c = { n: 0, x0: w, x1: 0, y0: h, y1: 0 }; st.push(i); t[i] = n;
    while (st.length) { const k = st.pop(), x = k % w, y = (k - x) / w; c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x > 0 && m[k - 1] && t[k - 1] < 0) { t[k - 1] = n; st.push(k - 1); } if (x < w - 1 && m[k + 1] && t[k + 1] < 0) { t[k + 1] = n; st.push(k + 1); }
      if (y > 0 && m[k - w] && t[k - w] < 0) { t[k - w] = n; st.push(k - w); } if (y < h - 1 && m[k + w] && t[k + w] < 0) { t[k + w] = n; st.push(k + w); } }
    out.push(c); }
  return [t, out];
}

// Wandmaske: häufigster Ton in länglichen, dicken Flächen
// Außenraum: vom Bildrand aus erreichbar, ohne durch Lücken bis 2·r (Türen, Fenster) ins Haus zu laufen
function draussen(a, b, w, h, r) {
  const f = 4, R = Math.ceil(r / f), P = R * 2 + 2, W = Math.ceil(w / f) + P * 2, H = Math.ceil(h / f) + P * 2, voll = new Uint8Array(W * H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] || b[y * w + x]) voll[((y >> 2) + P) * W + (x >> 2) + P] = 1;
  const eng = offenRand(voll, W, H, R).map(v => 1 - v), [t] = teile(eng, W, H), kern = eng.map((v, i) => t[i] === t[0] ? 1 : 0), nah = offenRand(kern, W, H, R + 1), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!a[i] && !b[i] && nah[((y >> 2) + P) * W + (x >> 2) + P]) o[i] = 1; } return o;
}
// Schraffur (Ziegel, Dachschrägen): mindestens vier gleichmäßige parallele Striche, waagrecht oder senkrecht, die am Rand des Plans liegen
export function schraffur(g, w, h) {
  const S = Math.max(w, h), weit = S * 0.03, roh = new Uint8Array(w * h);
  for (const quer of [0, 1]) { const N = quer ? h : w, M = quer ? w : h, at = quer ? (u, v) => u * w + v : (u, v) => v * w + u, zeile = new Uint8Array(w * h);
    for (let v = 0; v < M; v++) { // dunkelste Stellen zwischen zwei helleren, je Zeile
      const min = []; let ab = true, lo = 255, hi = 0, pos = 0; for (let u = 0; u < N; u++) { const x = g[at(u, v)]; if (ab) { if (x < lo) { lo = x; pos = u; } if (x > lo + 14) { min.push(pos); ab = false; hi = x; } } else { if (x > hi) hi = x; if (x < hi - 14) { ab = true; lo = x; pos = u; } } }
      for (let i = 0; i < min.length - 3;) { let j = i + 1, s = min[j] - min[i]; if (s > weit || s < 3) { i++; continue; } while (j + 1 < min.length) { const d = min[j + 1] - min[j], m = s / (j - i); if (d > weit || d < 3 || d > m * 2.1 || d < m * 0.45) break; s += d; j++; }
        if (j - i >= 3) for (let u = min[i]; u <= min[j]; u++) zeile[at(u, v)] = 1; i = j; } }
    // Die Striche laufen durch: die Helligkeit ändert sich nur in einer Richtung (auch schräg, an Gauben)
    const xx = new Float32Array(w * h), yy = new Float32Array(w * h), xy = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = g[i + 1] - g[i - 1], b = g[i + w] - g[i - w]; xx[i] = a * a; yy[i] = b * b; xy[i] = a * b; }
    const A = integral(xx, w, h), B = integral(yy, w, h), C = integral(xy, w, h), Z = integral(zeile, w, h), r = Math.max(4, Math.round(S * 0.008));
    for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) { const f = [x - r, y - r, x + r + 1, y + r + 1], n = (2 * r + 1) ** 2; if (summe(Z, w, ...f) < 0.7 * n) continue; const a = summe(A, w, ...f), b = summe(B, w, ...f); if (a + b > 70 * n && Math.hypot(a - b, 2 * summe(C, w, ...f)) > (a + b) * 0.6) roh[y * w + x] = 1; } }
  const q = Math.max(3, Math.round(S * 0.011)), zu = offen(verdichtet(roh, w, h, q), w, h, Math.max(5, Math.round(S * 0.009)));
  return zu;
}
export function wandmaske(g, bunt, w, h, dunkel, dach = null) {
  const S = Math.max(w, h); let kante = null;
  if (dach) { // Schraffur und Dachkante dürfen Wandton und Wandstärke nicht bestimmen
    const r = Math.max(4, Math.round(S * 0.014)), a = offenRand(draussen(dunkel, dach, w, h, S * 0.075), w, h, r), b = offenRand(dach, w, h, r); kante = a.map((v, i) => v && b[i] ? 1 : 0); dunkel = dunkel.map((v, i) => v && !dach[i] && !kante[i] ? 1 : 0); }
  const grob = offen(dunkel, w, h, Math.max(3, Math.round(S / 300))), [a, b] = dickeProPixel(grob, w, h), ton = new Float64Array(256), farb = new Float64Array(256), hist = new Float64Array(400);
  let n = 0; for (let i = 0; i < w * h; i++) if (grob[i]) { const k = Math.min(a[i], b[i]), l = Math.max(a[i], b[i]); if (l > S * 0.04 && k < S * 0.05 && l > k * 2.5) { ton[g[i]] += 1; n++; } }
  if (n < S * (dach ? 1 : 4)) return null;
  let best = 0, t0 = 0; for (let t = 0; t < 256; t++) { let s = 0; for (let q = -12; q <= 12; q++) s += ton[t + q] || 0; s *= 1 - t / 700; if (s > best) { best = s; t0 = t; } } // im Zweifel der dunklere Ton
  // Farbigkeit der Wand: farbige Möbel gleicher Helligkeit gehören nicht dazu
  let f0 = 0; if (bunt) { for (let i = 0; i < w * h; i++) if (grob[i] && Math.abs(g[i] - t0) <= 12) farb[bunt[i]]++; let b = 0; for (let t = 0; t < 256; t++) { let s = 0; for (let q = -5; q <= 5; q++) s += farb[t + q] || 0; if (s > b) { b = s; f0 = t; } } }
  const passt = i => !bunt || Math.abs(bunt[i] - f0) <= 20, m = new Uint8Array(w * h), unter = dach && new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if ((Math.abs(g[i] - t0) <= 24 || (t0 < 60 && g[i] < t0)) && passt(i)) { if (dach?.[i]) unter[i] = 1; else m[i] = 1; }
  const v = offen(m, w, h, Math.max(3, Math.round(S / 300))), [c, d] = dickeProPixel(v, w, h); let z = 0;
  for (let i = 0; i < w * h; i++) if (v[i] && !kante?.[i]) { const k = Math.min(c[i], d[i]), l = Math.max(c[i], d[i]); if (l > S * 0.04 && k < S * 0.05 && l > k * 2.5) { hist[Math.min(399, k)]++; z++; } }
  if (z < S * (dach ? 1 : 4)) return null;
  let T = 4, s = 0; for (let i = 399; i > 0; i--) { s += hist[i]; if (s > z * 0.35) { T = i; break; } }
  if (dach) { const a = offen(m.map((v, i) => v | unter[i]), w, h, Math.max(6, Math.round(T * 0.7))); for (let i = 0; i < w * h; i++) if (a[i] && unter[i]) m[i] = 1; } // dicke Wand unter der Schraffur bleibt Wand
  const fest = ohneMoebel(offen(m, w, h, Math.max(3, Math.round(T * 0.26))), w, h, T);
  // Dünnere Innenwände wirken durch die Bildauflösung heller: lange schmale Streifen, die an einer Wand beginnen, gehören dazu
  const k0 = Math.max(4, Math.round(T * 0.14)), l0 = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (g[i] > t0 - 24 && g[i] <= t0 + (255 - t0) * 0.48 && passt(i) && !dach?.[i]) l0[i] = 1;
  const lo = offen(l0, w, h, k0), nahe = offenRand(fest, w, h, Math.max(3, Math.round(T * 0.3))); for (let i = 0; i < w * h; i++) if (fest[i]) lo[i] = 0;
  { const [a, b] = dickeProPixel(lo, w, h), st = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (lo[i] && Math.min(a[i], b[i]) <= T * 0.6 && Math.max(a[i], b[i]) >= S * 0.05) st[i] = 1; // waagrechte und senkrechte Streifen auch dann, wenn Möbel daran stehen
    const [t, c] = teile(st, w, h), schon = new Uint8Array(c.length); for (let runde = 0; runde < 3; runde++) { const an = new Float64Array(c.length), nah = runde ? offenRand(fest, w, h, 3) : nahe; for (let i = 0; i < w * h; i++) if (t[i] >= 0 && nah[i]) an[t[i]]++; let neu = false;
      for (let i = 0; i < w * h; i++) { const k = t[i]; if (k < 0 || schon[k] === 2) continue; if (!schon[k]) { const q = c[k], l = Math.max(q.x1 - q.x0, q.y1 - q.y0); schon[k] = an[k] && an[k] < q.n * 0.4 && l > S * 0.06 && q.n / l > k0 * 0.9 ? 1 : 3; } if (schon[k] === 1) { fest[i] = 1; lo[i] = 0; neu = true; } } for (let k = 0; k < c.length; k++) schon[k] = schon[k] === 1 ? 2 : schon[k] === 3 ? 0 : schon[k]; if (!neu) break; } }
  const [t, c2] = teile(lo, w, h), an = new Float64Array(c2.length); for (let i = 0; i < w * h; i++) if (t[i] >= 0 && nahe[i]) an[t[i]]++;
  const gut = c2.map((q, i) => { const l = Math.hypot(q.x1 - q.x0, q.y1 - q.y0); return an[i] > 0 && l > S * 0.06 && q.n / l < T * 0.6 && q.n / l > k0 * 0.8 && an[i] < q.n * 0.35; });
  for (let i = 0; i < w * h; i++) if (t[i] >= 0 && gut[t[i]]) fest[i] = 1;
  if (!dach) {
    // Ohne erkannte Dachfläche: dichte Linienbündel am Rand des Plans (Fensterfronten, Brüstungen) als zweite Lesart
    const q = Math.max(3, Math.round(S * 0.0085)), D = verdichtet(dunkel, w, h, q), bund = offen(D, w, h, Math.max(5, Math.round(T * 0.7))); for (let i = 0; i < w * h; i++) if (fest[i]) bund[i] = 0;
    const frei = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) frei[i] = bund[i] || fest[i] || D[i] ? 0 : 1; for (let x = 0; x < w; x++) frei[x] = frei[(h - 1) * w + x] = 1; for (let y = 0; y < h; y++) frei[y * w] = frei[y * w + w - 1] = 1;
    const [ft] = teile(frei, w, h), aussen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (ft[i] === 0) aussen[i] = 1;
    const rand = offenRand(aussen, w, h, 4), [dt, dc] = teile(bund, w, h), ra = new Float64Array(dc.length), wa = new Float64Array(dc.length), tief = new Float64Array(dc.length); for (let i = 0; i < w * h; i++) if (dt[i] >= 0) { if (rand[i]) ra[dt[i]]++; if (nahe[i]) wa[dt[i]]++; if (dunkel[i]) tief[dt[i]]++; }
    const ja = dc.map((c, i) => { const l = Math.max(c.x1 - c.x0, c.y1 - c.y0), b = c.n / l; return l > S * 0.1 && wa[i] > 0 && ra[i] > l * 0.8 && b < S * 0.14 && tief[i] < c.n * 0.8; }); for (let i = 0; i < w * h; i++) if (dt[i] >= 0 && ja[dt[i]]) bund[i] = 2;
    if (!ja.some(Boolean)) return { m: fest, T, ton: t0 };
    return { m: fest, mitBund: fest.map((v, i) => v || bund[i] === 2 ? 1 : 0), T, ton: t0 };
  }
  // Schraffur zählt nur, wenn sie von außen an den Plan grenzt (nicht Treppen oder Heizkörper)
  const aussen = draussen(fest, dach, w, h, S * 0.075), rand = offenRand(aussen, w, h, Math.max(4, Math.round(S * 0.018)));
  // Die durchgehende Wand trennt: was dahinter im Zimmer noch blass schraffiert ist, bleibt Zimmer
  const sperre = verdichtet(fest, w, h, Math.max(4, Math.round(T * 0.9))), offenes = offen(dach.map((v, i) => v && !sperre[i] ? 1 : 0), w, h, Math.max(4, Math.round(S * 0.008)));
  const [dt, dc] = teile(offenes, w, h), ra = new Float64Array(dc.length); for (let i = 0; i < w * h; i++) if (dt[i] >= 0 && rand[i]) ra[dt[i]]++;
  const ja = dc.map((c, i) => { const l = Math.max(c.x1 - c.x0, c.y1 - c.y0); return l > S * 0.035 && ra[i] > l * 0.7; }), wieviel = dc.reduce((s, c, i) => s + (ja[i] ? c.n : 0), 0); if (wieviel < w * h * 0.015) return null; // ein paar Balkonfliesen sind kein Dach
  const kern = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (dt[i] >= 0 && ja[dt[i]]) kern[i] = 1;
  const glatt = verdichtet(kern, w, h, Math.round(S * 0.03)), schraeg = new Uint8Array(w * h); // Einkerbungen (Dachfenster, Möbel) begradigen
  for (let i = 0; i < w * h; i++) if (!fest[i] && (glatt[i] || (sperre[i] && dach[i]))) schraeg[i] = 1; for (let i = 0; i < w * h; i++) if (schraeg[i]) fest[i] = 1;
  { const r = Math.max(3, Math.round(T * 0.2)), zu = verdichtet(fest, w, h, r), nah = offenRand(schraeg, w, h, r * 2); for (let i = 0; i < w * h; i++) if (zu[i] && nah[i] && !fest[i]) schraeg[i] = fest[i] = 1; } // Ritzen zwischen Wand und Schraffur
  return { m: fest, dach: schraeg, T, ton: t0 };
}
const verdichtet = (m, w, h, r) => { const a = offenRand(m, w, h, r), n = a.map(v => 1 - v), b = offenRand(n, w, h, r); return b.map(v => 1 - v); };
const offenRand = (m, w, h, r) => { const I = integral(m, w, h), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (summe(I, w, Math.max(0, x - r), Math.max(0, y - r), Math.min(w, x + r + 1), Math.min(h, y + r + 1)) > 0) o[y * w + x] = 1; return o; };
// Einzelne dunkle Stücke: Wandpfeiler (volles Rechteck in Wandstärke) bleiben, alles andere Kleine und geschlossene Rahmen (Betten, Tische) fallen weg
function ohneMoebel(m, w, h, T) {
  const S = Math.max(w, h), [t, c] = teile(m, w, h), frei = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) frei[i] = m[i] ? 0 : 1;
  for (let x = 0; x < w; x++) frei[x] = frei[(h - 1) * w + x] = 1; for (let y = 0; y < h; y++) frei[y * w] = frei[y * w + w - 1] = 1;
  const [f, d] = teile(frei, w, h), ring = new Set(), ges = new Set(); for (let i = w; i < w * h; i++) if (f[i] > 0 && !ges.has(f[i])) { ges.add(f[i]); if (d[f[i]].n > T * T * 0.6 && t[i - w] >= 0) ring.add(t[i - w]); }
  const O = offen(m, w, h, Math.max(3, Math.round(T * 0.5))), kern = new Float64Array(c.length); for (let i = 0; i < w * h; i++) if (O[i]) kern[t[i]]++;
  const weg = c.map((q, i) => { const b = q.x1 - q.x0 + 1, k = q.y1 - q.y0 + 1, l = Math.max(b, k), s = Math.min(b, k); if (ring.has(i) && l < S * 0.24) return true; if (l > S * 0.11) return false; return !(q.n > b * k * 0.48 && kern[i] > q.n * 0.7 && s > T * 0.3 && s < T * 1.9 && l > T * 0.7); });
  for (let i = 0; i < w * h; i++) if (t[i] >= 0 && weg[t[i]]) m[i] = 0; return m;
}

// Wo im Bild ist der Plan? (Logos, Titel und leerer Rand kosten sonst Auflösung)
export function planbereich(g, bunt, w, h, dunkel) {
  let D = schraffur(g, w, h), n = 0; for (const v of D) n += v; if (n < w * h * 0.02) D = null; // kleine Muster (Fliesen, Treppen) gehören nicht zum Umriss
  const W = (D && wandmaske(g, bunt, w, h, dunkel, D)) || wandmaske(g, bunt, w, h, dunkel); if (!W) return null;
  const S = Math.max(w, h), f = 4, a = Math.ceil(w / f), b = Math.ceil(h / f), r = Math.round(S * 0.03 / f), k = new Uint8Array(a * b); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 2) * a + (x >> 2); if (D?.[i]) k[j] ||= 2; else if (W.m[i]) k[j] = 1; }
  const I = integral(k, a, b), d = new Uint8Array(a * b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) if (summe(I, a, Math.max(0, x - r), Math.max(0, y - r), Math.min(a, x + r + 1), Math.min(b, y + r + 1)) > 0) d[y * a + x] = 1;
  const [t, c] = teile(d, a, b), voll = new Float64Array(c.length); for (let i = 0; i < a * b; i++) if (k[i] === 1) voll[t[i]]++;
  const g0 = c.map((q, i) => ({ x0: q.x0 + r, y0: q.y0 + r, x1: q.x1 - r + 1, y1: q.y1 - r + 1, v: voll[i] })).map(q => ({ ...q, A: Math.max(1, q.x1 - q.x0) * Math.max(1, q.y1 - q.y0) })).filter(q => q.v / q.A < 0.55);
  const gr = Math.max(0, ...g0.map(q => q.A)), ok = g0.filter(q => q.A > gr * 0.3); if (!ok.length || gr < a * b * 0.01) return null;
  const x0 = Math.min(...ok.map(q => q.x0)) * f, y0 = Math.min(...ok.map(q => q.y0)) * f, x1 = Math.max(...ok.map(q => q.x1)) * f, y1 = Math.max(...ok.map(q => q.y1)) * f, rand = Math.max(x1 - x0, y1 - y0) * 0.05;
  return { x0: Math.max(0, Math.round(x0 - rand)), y0: Math.max(0, Math.round(y0 - rand)), x1: Math.min(w, Math.round(x1 + rand)), y1: Math.min(h, Math.round(y1 + rand)) };
}

function winkel(m, w, h) { // Richtungen der Wandkanten (0–90°), immer mit 0
  const H = new Float64Array(90), I = integral(m, w, h), r = 3; let n = 0;
  for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) { const i = y * w + x; if (m[i] === m[i + 1] && m[i] === m[i + w]) continue;
    const gx = summe(I, w, x + 1, y - r, x + r + 1, y + r + 1) - summe(I, w, x - r, y - r, x, y + r + 1), gy = summe(I, w, x - r, y + 1, x + r + 1, y + r + 1) - summe(I, w, x - r, y - r, x + r + 1, y); if (gx * gx + gy * gy < 60) continue;
    H[(Math.round(Math.atan2(gy, gx) * 180 / Math.PI) + 360) % 90]++; n++; }
  const G = Array.from(H, (_, i) => { let s = 0; for (let q = -2; q <= 2; q++) s += H[(i + q + 90) % 90]; return s; }), out = [0], nah = (a, b) => { const d = Math.abs(a - b) % 90; return Math.min(d, 90 - d); };
  for (const i of [...G.keys()].sort((a, b) => G[b] - G[a])) { if (out.length > 4 || G[i] < n * 0.035) break; if (out.every(o => nah(o, i) > 7)) out.push(i); }
  return out;
}

export function satteWaende(g, bunt, w, h, dunkel, marken) {
  const D = schraffur(g, w, h), A = wandmaske(g, bunt, w, h, dunkel), B = D.includes(1) && wandmaske(g, bunt, w, h, dunkel, D);
  return [A, B || (A?.mitBund && { ...A, m: A.mitBund })].filter(Boolean).map(W => { const r = raeumeAus(W.m, W.T, g, w, h, marken, W.dach); if (r && W.dach) { let n = 0; for (const v of W.dach) n += v; if (n > w * h * 0.06) r.punkte += 4; } return r; }).filter(Boolean).sort((a, b) => b.punkte - a.punkte)[0] || null;
}
function raeumeAus(m, T, g, w, h, marken, dach) {
  const S = Math.max(w, h);
  const I = integral(g, w, h), fein = new Uint8Array(w * h), R = Math.round(S / 45); // auch blasse Linien (Fenster, Türbögen)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(w, x + R + 1), y1 = Math.min(h, y + R + 1), v = g[y * w + x]; if (v < summe(I, w, x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0)) * 0.94 || v < 120) fein[y * w + x] = 1; }
  const da = (f, x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h && f[y * w + x]; };
  const tuerMax = S * 0.13, blattMax = S * 0.19, fensterMax = S * 0.36, bruecken = [], reserve = [];
  // Türblatt oder Türbogen an einem Ende der Lücke
  const tuer = (p, q, streng) => { const G = Math.hypot(q[0] - p[0], q[1] - p[1]), al = Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (const [c, r] of [[p, al], [q, al + Math.PI]]) for (const s of [-1, 1]) {
      let voll = 0, alle = 0; for (let f = 0.3; f < 0.8; f += 0.07) for (let k = 12; k < 80; k += 6) { const u = r + s * k * Math.PI / 180; alle++; if (da(fein, c[0] + Math.cos(u) * G * f, c[1] + Math.sin(u) * G * f)) voll++; } if (voll > alle * 0.4) continue; // Muster oder Möbel, kein Türbogen
      for (let f = 0.84; f <= 1.13; f += 0.02) { let n = 0, d = 0; for (let k = 14; k <= 76; k += 2) { n++; const u = r + s * k * Math.PI / 180, x = c[0] + Math.cos(u) * G * f, y = c[1] + Math.sin(u) * G * f; if (!da(m, x, y) && da(fein, x, y)) d++; } if (d / n > (streng ? 0.84 : 0.72)) return true; } if (streng) continue;
      for (let k = 25; k <= 96; k += 1.5) for (const v of [-T * 0.3, 0, T * 0.3]) { let n = 0, d = 0; const u = r + s * k * Math.PI / 180; for (let l = T * 0.9; l < G * 0.64; l += 1.5) { n++; const x = c[0] + Math.cos(r) * v + Math.cos(u) * l, y = c[1] + Math.sin(r) * v + Math.sin(u) * l; if (!da(m, x, y) && da(fein, x, y)) d++; } if (n > 6 && d / n > 0.86) return true; } }
    return false; };
  const amDach = p => { if (!dach) return false; const r = Math.max(3, Math.round(T * 0.25)); let a = 0, b = 0; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { if (da(dach, p[0] + u, p[1] + v)) a++; else if (da(m, p[0] + u, p[1] + v)) b++; } return a > b * 2; };
  const mb = Math.max(4, T * 0.3), D = Math.ceil(Math.hypot(w, h)) + 2;
  for (const w0 of winkel(m, w, h)) for (const gr of [w0, w0 + 90]) {
    const c = Math.cos(gr * Math.PI / 180), s = Math.sin(gr * Math.PI / 180), gerade = gr % 90 === 0, N = gr === 0 ? w : gr === 90 ? h : D, M = gr === 0 ? h : gr === 90 ? w : D;
    const zu = gr === 0 ? (u, v) => [u, v] : gr === 90 ? (u, v) => [v, u] : (u, v) => [(u - D / 2) * c - (v - D / 2) * s + w / 2, (u - D / 2) * s + (v - D / 2) * c + h / 2];
    const Q = new Uint8Array(N * M); for (let v = 0; v < M; v++) for (let u = 0; u < N; u++) { const [x, y] = zu(u, v); if (gerade ? m[y * w + x] : da(m, x, y)) Q[v * N + u] = 1; }
    const L = new Uint8Array(N * M), quer = dickeProPixel(Q, N, M)[1], art = new Map(), minLauf = v => gerade ? Math.max(mb * 1.6, v * 1.25) : Math.max(T * 1.9, v * 1.6);
    for (let v = 0; v < M; v++) { let e = -1, eA = 0; for (let u = 0; u < N;) { if (!Q[v * N + u]) { u++; continue; } let f = u; while (f < N && Q[v * N + f]) f++;
      if (e >= 0 && u - e > 2 && u - e <= fensterMax) { const da_ = quer[v * N + e - 1], db = quer[v * N + u], la = e - eA, lb = f - u, A = da_ < T * 2 && la >= minLauf(da_), B = db < T * 2 && lb >= minLauf(db);
        if (A || B) for (let q = e; q < u; q++) L[v * N + q] = (A ? 1 : 0) + (B ? 2 : 0); }
      e = f; eA = u; u = f; } }
    const [t, teil] = teile(L, N, M), sp = teil.map(() => []); // je Lücke: Zeilen mit Anfang und Ende
    for (let v = 0; v < M; v++) for (let u = 0; u < N;) { const k = t[v * N + u]; if (k < 0) { u++; continue; } let f = u, z = 0; while (f < N && t[v * N + f] === k) { z |= L[v * N + f]; f++; } sp[k].push([v, u, f, z]); u = f; }
    const gruppen = sp.flatMap(z => { const g = []; for (const r of z) { const k = g.find(q => Math.abs(q.at(-1)[1] - r[1]) < T * 0.5 && Math.abs(q.at(-1)[2] - r[2]) < T * 0.5 && r[0] - q.at(-1)[0] < 4); if (k) k.push(r); else g.push([r]); } return g; });
    for (const zeilen of gruppen) { if (zeilen.length < mb * 0.8) continue; zeilen.sort((a, b) => (a[2] - a[1]) - (b[2] - b[1])); const med = zeilen[zeilen.length >> 1], G = med[2] - med[1]; const gut = zeilen.filter(z => Math.abs(z[1] - med[1]) < T * 0.6 && Math.abs(z[2] - med[2]) < T * 0.6); if (gut.length < mb * 0.8) continue;
      const v0 = Math.min(...gut.map(z => z[0])), v1 = Math.max(...gut.map(z => z[0])) + 1, dick = v1 - v0; if (dick > T * 2.2 || G < T * 0.25) continue; const vm = (v0 + v1 - 1) / 2, beide = gut.filter(z => z[3] === 3).length > gut.length * 0.5;
      let voll = 0, n = 0; for (let u = med[1] + 2; u < med[2] - 2; u++) { n++; for (let v = v0; v < v1; v++) { const [x, y] = zu(u, v); if (da(fein, x, y)) { voll++; break; } } }
      const p = zu(med[1], vm), q = zu(med[2] - 1, vm), blatt = G < blattMax && G > T * 0.6 && tuer(p, q, dach && !beide), linien = n > 0 && voll / n > 0.85;
      if (amDach(p) || amDach(q)) { if (gerade && beide && G <= tuerMax) bruecken.push({ p, q, G, dick, beide, blatt: false, linien: false, schwach: false, fuell: true }); else if (gerade && G < S * 0.36) reserve.push({ p, q, G, dick, beide, blatt: false, linien, schwach: false, fuell: true }); continue; } // Lücken in der Dachfläche schließen, aber keine Tür daraus machen
      const aussen = [-1, 1].some(r => [0.25, 0.5, 0.75].every(a => { for (let v = vm + r * (dick / 2 + 2); v >= 0 && v < M; v += r * 2) { const [x, y] = zu(med[1] + G * a, v); if (x < 0 || y < 0 || x >= w || y >= h) return true; if (da(m, x, y)) return false; } return true; })); // eine Seite liegt frei: Fenster in der Außenwand
      if (G > tuerMax && !blatt && !(beide && (linien || aussen)) && !(aussen && linien)) { if (G < S * 0.36) reserve.push({ p, q, G, dick, beide, blatt, linien, schwach: false }); continue; }
      bruecken.push({ p, q, G, dick, beide, blatt, linien, schwach: !blatt && !beide && !(linien && G > T) && G > T * 0.8 }); } }
  // Türen an schrägen Ecken: von jeder freien Wandecke aus nach einer Lücke mit Türblatt oder Türbogen suchen
  { const r = Math.max(3, Math.round(T * 0.45)), J = integral(m, w, h), voll = (2 * r + 1) ** 2, ecken = [];
    for (let y = r; y < h - r; y++) for (let x = r; x < w - r; x++) { const i = y * w + x; if (!m[i] || (m[i - 1] && m[i + 1] && m[i - w] && m[i + w])) continue; const a = summe(J, w, x - r, y - r, x + r + 1, y + r + 1) / voll; if (a < 0.4 && !dach?.[i]) ecken.push([a, x, y]); }
    const E = []; for (const e of ecken.sort((a, b) => a[0] - b[0])) if (E.every(o => Math.hypot(o[1] - e[1], o[2] - e[2]) > r * 1.3) && !bruecken.some(b => [b.p, b.q].some(p => Math.hypot(p[0] - e[1], p[1] - e[2]) < T * 1.1))) E.push(e);
    for (const [, x, y] of E.slice(0, 160)) { let best = null; for (let k = 0; k < 360; k += 7.5) { const c = Math.cos(k * Math.PI / 180), s = Math.sin(k * Math.PI / 180); let l = 2; if (da(m, x + c * 3, y + s * 3)) continue; while (l < blattMax && !da(m, x + c * l, y + s * l)) l++; if (l >= blattMax || l < S * 0.035 || (best && l >= best.G)) continue; const p = [x, y], q = [x + c * l, y + s * l]; if (!amDach(q) && tuer(p, q, true)) best = { p, q, G: l }; }
      if (best) bruecken.push({ ...best, dick: 5, beide: false, blatt: true, linien: false, schwach: false }); } }
  // Doppelte (gleiche Lücke unter zwei Winkeln): die kürzere behalten
  bruecken.sort((a, b) => a.G - b.G); const br = []; for (const b of bruecken) { const x = (b.p[0] + b.q[0]) / 2, y = (b.p[1] + b.q[1]) / 2; if (!br.some(o => { const u = x - (o.p[0] + o.q[0]) / 2, v = y - (o.p[1] + o.q[1]) / 2; return Math.hypot(u, v) < Math.max(T * 0.6, o.G * 0.3) && (!dach || Math.abs(u * (o.q[1] - o.p[1]) - v * (o.q[0] - o.p[0])) / (o.G || 1) < T * 0.9); })) br.push(b); }
  // Kleine Einzelstücke zählen nur als Wand, wenn auf mindestens zwei Seiten eine Lücke anschließt (Pfeiler zwischen Fenstern)
  { const [t, c] = teile(m, w, h), klein = c.map(q => Math.max(q.x1 - q.x0, q.y1 - q.y0) < S * 0.11), an = p => { for (let r = 0; r < 6; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const x = Math.round(p[0]) + u, y = Math.round(p[1]) + v; if (x >= 0 && y >= 0 && x < w && y < h && t[y * w + x] >= 0) return t[y * w + x]; } return -1; };
    for (const b of br) b.t = [an(b.p), an(b.q)]; for (let neu = true; neu;) { neu = false; const zahl = new Map(); for (const b of br) for (const k of b.t) zahl.set(k, (zahl.get(k) || 0) + 1); for (let i = br.length - 1; i >= 0; i--) if (br[i].t.some(k => k >= 0 && klein[k] && zahl.get(k) < 2)) { br.splice(i, 1); neu = true; } } }
  const strich = (f, b, wert) => { const G = Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1]) || 1, ux = (b.q[0] - b.p[0]) / G, uy = (b.q[1] - b.p[1]) / G; for (let l = -2; l <= G + 2; l += 0.5) for (let v = -b.dick / 2; v <= b.dick / 2; v += 0.5) { const x = Math.round(b.p[0] + ux * l - uy * v), y = Math.round(b.p[1] + uy * l + ux * v); if (x >= 0 && y >= 0 && x < w && y < h) f[y * w + x] = wert; } };
  const raeume = liste => { const f = new Uint8Array(w * h); f.set(m); for (const b of liste) strich(f, b, 1); for (let i = 0; i < w * h; i++) f[i] = f[i] ? 0 : 1;
    for (let x = 0; x < w; x++) f[x] = f[(h - 1) * w + x] = 1; for (let y = 0; y < h; y++) f[y * w] = f[y * w + w - 1] = 1; const [t, c] = teile(f, w, h); for (const k of c) k.marken = [];
    for (const b of marken) { let k = -1; for (let r = 0; r < T * 2 && k < 0; r += 2) for (const [u, v] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const x = Math.round(b.cx + u), y = Math.round(b.cy + v); if (x >= 0 && y >= 0 && x < w && y < h && t[y * w + x] >= 0) { k = t[y * w + x]; break; } } if (k >= 0) c[k].marken.push(b); }
    return { t, c }; };
  // Unsichere Lücken nur schließen, wenn danach beide Seiten eine Beschriftung haben
  let aktiv = br, z; const seite = (z, b) => { const G = b.G || 1, nx = -(b.q[1] - b.p[1]) / G, ny = (b.q[0] - b.p[0]) / G, mx = (b.p[0] + b.q[0]) / 2, my = (b.p[1] + b.q[1]) / 2; return [-1, 1].map(s => { for (let r = b.dick / 2 + 2; r < b.dick / 2 + T * 1.5; r += 1) { const x = Math.round(mx + nx * r * s), y = Math.round(my + ny * r * s); if (x < 0 || y < 0 || x >= w || y >= h) return 0; const k = z.t[y * w + x]; if (k >= 0) return k; } return -1; }); };
  for (let runde = 0; runde < 12; runde++) { z = raeume(aktiv); const weg = aktiv.find(b => { if (!b.schwach) return false; const [p, q] = seite(z, b); return p >= 0 && q >= 0 && p !== q && p !== 0 && q !== 0 && !(z.c[p].marken.length && z.c[q].marken.length) && !(marken.length <= 2 && Math.min(z.c[p].n, z.c[q].n) > w * h * 0.02); }); if (!weg) break; aktiv = aktiv.filter(b => b !== weg); }
  // Reste vor einer Tür (das Türblatt wurde für zwei Lücken gehalten): zum beschrifteten Nachbarn
  if (marken.length > 2) for (let runde = 0; runde < 8; runde++) { const ges = z.c.reduce((s, c, i) => s + (i ? c.n : 0), 0), an = aktiv.map(b => seite(z, b)), rest = z.c.findIndex((c, i) => i > 0 && !c.marken.length && c.n < ges * 0.045 && an.filter(([p, q]) => p !== q && (p === i || q === i)).length > 1); if (rest < 0) break;
    const k = aktiv.map((b, i) => [b, an[i]]).filter(([b, [p, q]]) => !b.beide && (p === rest || q === rest) && p > 0 && q > 0 && z.c[p === rest ? q : p].marken.length).sort((a, b) => b[0].G - a[0].G)[0]; if (!k) break; aktiv = aktiv.filter(b => b !== k[0]); z = raeume(aktiv); }
  const m2 = c => { const l = c.marken.filter(b => b.m2 > 0); return l.length === 1 ? l[0].m2 : 0; }, schief = (a, b) => { const x = m2(a), y = m2(b); return x && y ? Math.abs(Math.log(a.n / b.n / (x / y))) : 0; };
  // Zwei Beschriftungen in einem Raum: an der kürzesten freien Lücke trennen, die beide Seiten sauber teilt (z. B. offene Küche)
  { const drin = c => c.marken.filter(b => b.sicher && !/balkon|balcon|terras|loggia|garten|patio/i.test(b.name || '')).length; let versuche = 0; // ein beschrifteter Raum steht offen: die eine Lücke suchen, die ihn schließt
    for (const b of [...reserve].sort((a, b) => a.G - b.G)) { if (!(drin(z.c[0]) || marken.length <= 2) || versuche > 24) break; const s = seite(z, b); if (s[0] !== 0 || s[1] !== 0) continue; versuche++; const n = raeume([...aktiv, b]); if (seite(n, b).some(k => k > 0 && (drin(n.c[k]) || (marken.length <= 2 && n.c[k].n > w * h * 0.03)))) { aktiv = [...aktiv, b]; z = n; br.push(b); } } }
  { const echte = c => c.marken.filter((b, i, l) => b.sicher || (b.m2 != null && l.every((o, j) => j === i || Math.hypot(o.cx - b.cx, o.cy - b.cy) > S * 0.1))).length, plan = reserve.filter(b => b.G < S * 0.27 && !aktiv.includes(b)).concat(br.filter(b => !aktiv.includes(b))).sort((a, b) => a.G - b.G); let versuche = 0;
    for (let neu = true; neu;) { neu = false; let best = null; // stehen m² dabei, gewinnt die Lücke, deren Teile am besten dazu passen
      for (const b of plan) { if (!z.c.some((c, i) => i > 0 && echte(c) > 1) || versuche > 50) break; if (aktiv.includes(b)) continue; const s = seite(z, b), k = s[0]; if (k <= 0 || s[1] !== k || echte(z.c[k]) < 2) continue; versuche++;
        const n = raeume([...aktiv, b]), [p, q] = seite(n, b); if (!(p > 0 && q > 0 && p !== q && echte(n.c[p]) && echte(n.c[q]) && Math.min(n.c[p].n, n.c[q].n) > z.c[k].n * 0.06)) continue;
        const f = schief(n.c[p], n.c[q]); if (f < 0.35 && (!best || f < best.f)) best = { f, b, n }; if (best && best.f === 0) break; }
      if (best) { aktiv = [...aktiv, best.b]; z = best.n; if (!br.includes(best.b)) br.push(best.b); neu = true; } } }
  // Ein Raum ist laut m² zu klein geraten und nebenan liegt ein namenloses Stück: gehört zusammen (Trennung quer durchs Zimmer)
  for (let runde = 0; runde < 8; runde++) { const l = z.c.map((c, i) => i > 0 && m2(c) ? [{ px: c.n }, m2(c)] : null).filter(Boolean), mp = l.length > 1 ? massstabAus(l) : null; if (!mp) break; const fehl = (n, a) => Math.abs(Math.log(n * mp * mp / a)); let best = null, bw = 0.08;
    for (const b of aktiv) { const [p, q] = seite(z, b); if (p <= 0 || q <= 0 || p === q) continue; for (const [r, u] of [[p, q], [q, p]]) { const a = m2(z.c[r]); if (!a || z.c[u].marken.length || z.c[r].n * mp * mp > a * 0.9) continue; const g = fehl(z.c[r].n, a) - fehl(z.c[r].n + z.c[u].n, a); if (g > bw) { bw = g; best = [r, u]; } } }
    if (!best) break; aktiv = aktiv.filter(b => { const s = seite(z, b); return !(s.includes(best[0]) && s.includes(best[1])); }); z = raeume(aktiv); }
  const drinnen = z.c.map((c, i) => i).filter(i => i > 0), gesamt = drinnen.reduce((s, i) => s + z.c[i].n, 0); if (!gesamt || gesamt < w * h * 0.04) return null;
  const gilt = z.c.map((c, i) => i === 0 || (c.n > gesamt * (c.marken.some(b => b.sicher) ? 0.004 : 0.012) && Math.min(c.x1 - c.x0, c.y1 - c.y0) > T * 0.9));
  // Räume wachsen gleichmäßig bis zur Wandmitte
  const t = z.t; for (let i = 0; i < w * h; i++) if (t[i] >= 0 && !gilt[t[i]]) t[i] = -1;
  if (dach) { // die Dachfläche selbst liegt außerhalb: nur ein wandstarker Streifen am Raum bleibt Wand
    const innen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (t[i] > 0) innen[i] = 1; const nah = offenRand(innen, w, h, Math.max(3, Math.round(T * 0.9))); for (let i = 0; i < w * h; i++) if (dach[i] && !nah[i] && t[i] < 0) t[i] = 0; }
  const px = z.c.map(c => c.n), abst = new Float32Array(w * h).fill(1e9), eimer = [[]]; for (let i = 0; i < w * h; i++) if (t[i] >= 0) { abst[i] = 0; const x = i % w; if ((x > 0 && t[i - 1] < 0) || (x < w - 1 && t[i + 1] < 0) || (i >= w && t[i - w] < 0) || (i < w * h - w && t[i + w] < 0)) eimer[0].push(i); }
  for (let e = 0; e < eimer.length; e++) for (const i of eimer[e] || []) { if (Math.round(abst[i] * 3) !== e) continue; const x = i % w, y = (i - x) / w; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if ((!u && !v) || X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X, d = abst[i] + (u && v ? 4 / 3 : 1); if (d < abst[k] - 1e-4) { abst[k] = d; t[k] = t[i]; (eimer[Math.round(d * 3)] ||= []).push(k); } } }
  const poly = vielecke(t, w, h, T, S); if (!poly.size) return null;
  const liste = [...poly].map(([r, punkte]) => ({ r, punkte, px: px[r], marken: z.c[r].marken }));
  // Wie viel der Grenzen ist wirklich Wand? (Unsinn aussortieren)
  const oeff = []; for (const b of aktiv) { const [p, q] = seite(z, b); if (b.fuell || p < 0 || q < 0 || p === q || !(poly.has(p) || poly.has(q)) || b.G < T * 0.5) continue; oeff.push({ ...b, r: [p, q], aussen: p === 0 || q === 0, bogen: tuer(b.p, b.q, true) }); }
  const mitM2 = liste.map(r => [r, r.marken.reduce((s, b) => s + (b.m2 || 0), 0)]).filter(([, a]) => a > 0), mpp = massstabAus(mitM2);
  let punkte = 0; for (const r of liste) { const e = r.marken.filter(b => b.sicher || b.m2 != null).length; punkte += e ? 2 - (e - 1) * 0.8 : marken.length > 2 ? -0.35 : -0.05; }
  { let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0; const zeile = new Int32Array(h * 2); for (let y = 0; y < h; y++) { zeile[y * 2] = w; for (let x = 0; x < w; x++) if (m[y * w + x] && !dach?.[y * w + x]) { if (x < zeile[y * 2]) zeile[y * 2] = x; zeile[y * 2 + 1] = x; } n += Math.max(0, zeile[y * 2 + 1] - zeile[y * 2]); } punkte += 5 * Math.min(1, gesamt / Math.max(1, n)); } // Anteil der umschlossenen Fläche: offene Räume kosten
  if (mpp) for (const [r, a] of mitM2) { const k = r.px * mpp * mpp / a; punkte += 1.5 * (1 - Math.min(1, 3 * Math.abs(k - 1))) - (k < 0.6 || k > 1.7 ? 1.5 : 0); }
  return { art: 'satt', gesamt, punkte, liste, oeff, T, mpp, t };
}

// Maßstab, dem die meisten m²-Angaben zustimmen (einzelne Lesefehler zählen nicht)
export function massstabAus(paare) {
  const q = paare.map(([r, a]) => [Math.sqrt(a / r.px), Math.sqrt(r.px)]); let best = null, bw = 0;
  for (const [k] of q) { const da = q.filter(([l]) => Math.abs(l / k - 1) < 0.07), g = da.reduce((s, [, x]) => s + x, 0) * da.length; if (g > bw) { bw = g; const s = da.map(d => d[0]).sort((a, b) => a - b); best = s[s.length >> 1]; } }
  return best;
}

// Flächenkarte → Vielecke mit gemeinsamen Eckpunkten; fast gerade Kanten werden waagrecht/senkrecht ausgerichtet
function vielecke(t, w, h, T, S) {
  const L = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : Math.max(0, t[y * w + x]), W = w + 1, knoten = new Map();
  const grad = (x, y) => { const a = L(x - 1, y - 1), b = L(x, y - 1), c = L(x - 1, y), d = L(x, y); return (a !== b) + (c !== d) + (a !== c) + (b !== d); };
  const ringe = new Map(); // Rand jedes Raums als Gitterpunkte, Raum liegt rechts
  const start = new Map(); for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const d = L(x, y), b = L(x, y - 1), c = L(x - 1, y); const e = (r, von, nach) => { if (!r) return; let k = start.get(r); if (!k) start.set(r, k = new Map()); if (!k.has(von)) k.set(von, []); k.get(von).push(nach); };
    if (d !== b) { e(d, y * W + x, y * W + x + 1); e(b, y * W + x + 1, y * W + x); } if (d !== c) { e(c, y * W + x, (y + 1) * W + x); e(d, (y + 1) * W + x, y * W + x); } }
  for (const [r, k] of start) { let best = null, bA = 0; while (k.size) { const [s, l] = k.entries().next().value, ring = [s]; let p = l.pop(); if (!l.length) k.delete(s); while (p !== s) { ring.push(p); const n = k.get(p); if (!n) break; p = n.pop(); if (!n.length) k.delete(ring.at(-1)); }
      let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += (a % W) * Math.floor(b / W) - (b % W) * Math.floor(a / W); } if (Math.abs(A) > bA) { bA = Math.abs(A); best = ring; } } if (best) ringe.set(r, best); }
  // Bögen zwischen Knoten (Punkte mit drei oder mehr Räumen) nur einmal vereinfachen
  const tol = Math.max(3, T * 0.42), boegen = new Map(), pt = p => [p % W, Math.floor(p / W)];
  const dp = l => { const halt = new Set([0, l.length - 1]), st = [[0, l.length - 1]]; while (st.length) { const [a, b] = st.pop(), p = pt(l[a]), q = pt(l[b]), G = Math.hypot(q[0] - p[0], q[1] - p[1]); let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const c = pt(l[i]), d = G < 1 ? Math.hypot(c[0] - p[0], c[1] - p[1]) : Math.abs((q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0])) / G; if (d > m) { m = d; k = i; } } if (m > tol) { halt.add(k); st.push([a, k], [k, b]); } } return [...halt].sort((a, b) => a - b).map(i => l[i]); };
  const bogen = l => { const r = l[0] > l.at(-1) || (l[0] === l.at(-1) && l[1] > l.at(-2)) ? [...l].reverse() : l, key = r[0] + ',' + r[1] + ',' + r.at(-1); if (!boegen.has(key)) { let v; if (r[0] === r.at(-1)) { let f = 0, m = -1; const a = pt(r[0]); r.forEach((p, i) => { const b = pt(p), d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > m) { m = d; f = i; } }); v = [...dp(r.slice(0, f + 1)), ...dp(r.slice(f)).slice(1)]; } else v = dp(r); boegen.set(key, v); } const v = boegen.get(key); return r === l ? v : [...v].reverse(); };
  const roh = new Map(); for (const [r, ring] of ringe) { let s = ring.findIndex(p => grad(p % W, Math.floor(p / W)) > 2); let l; if (s < 0) { // Raum mit nur einem Nachbarn: an einer Ecke beginnen
      let m = 1e9; ring.forEach((p, i) => { const [x, y] = pt(p); if (x + y < m) { m = x + y; s = i; } }); } l = [...ring.slice(s), ...ring.slice(0, s), ring[s]]; const out = []; let a = 0; for (let i = 1; i < l.length; i++) if (i === l.length - 1 || grad(l[i] % W, Math.floor(l[i] / W)) > 2) { const v = bogen(l.slice(a, i + 1)); out.push(...v.slice(0, -1)); a = i; } roh.set(r, out); }
  // Ausrichten: Punkte einer fast waagrechten Kante teilen sich die y-Koordinate, nahe Linien fallen zusammen
  const ids = [...new Set([...roh.values()].flat())], nr = new Map(ids.map((p, i) => [p, i])); const achse = k => { const P = ids.map((_, i) => i), f = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }, gew = new Float64Array(ids.length).fill(0.01);
    for (const l of roh.values()) for (let i = 0; i < l.length; i++) { const a = pt(l[i]), b = pt(l[(i + 1) % l.length]), dx = Math.abs(a[1 - k] - b[1 - k]), dy = Math.abs(a[k] - b[k]); if (dy <= dx * 0.14 || (dx < T * 0.9 && dy < T * 0.45)) { const p = nr.get(l[i]), q = nr.get(l[(i + 1) % l.length]); gew[p] += dx; gew[q] += dx; P[f(p)] = f(q); } }
    const gr = new Map(); ids.forEach((p, i) => { const r = f(i); let q = gr.get(r); if (!q) gr.set(r, q = { s: 0, g: 0 }); q.s += pt(p)[k] * gew[i]; q.g += gew[i]; }); const sort = [...gr.values()].filter(q => q.g > T * 2).sort((a, b) => a.s / a.g - b.s / b.g); let e = null; for (const q of sort) { const c = q.s / q.g; if (e && c - e.c < Math.max(T * 0.4, S * 0.006)) { e.l.push(q); const g = e.l.reduce((s, v) => s + v.g, 0); e.c = e.l.reduce((s, v) => s + v.s, 0) / g; } else e = { c, l: [q] }; for (const v of e.l) v.c = e.c; }
    return ids.map((p, i) => { const q = gr.get(f(i)); return q.c ?? q.s / q.g; }); };
  const xs = achse(0), ys = achse(1), out = new Map();
  for (const [r, l] of roh) { let p = l.map(i => [xs[nr.get(i)], ys[nr.get(i)]]); for (let neu = true; neu && p.length > 3;) { neu = false; p = p.filter((q, i) => { if (neu) return true; const a = p.at(i - 1), b = p[(i + 1) % p.length], G = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.hypot(a[0] - q[0], a[1] - q[1]) < 1.5 || G < 0.5 || Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / G < 0.8) { neu = true; return false; } return true; }); } if (p.length >= 3) out.set(r, p); }
  return out;
}
