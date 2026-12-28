// Grundriss-Bild (Graustufen + erkannter Text) → Räume, Türen und Fenster in Metern.
// Prinzip: gerade Wandstücke messen, zu Linien ordnen, Tür-/Fensterlücken schließen, eingeschlossene Flächen sind Räume.
// Vier Lesarten laufen durch: gefüllte Wände (waende.mjs, auch schräg) und hier dicke Wände, Doppellinien und dünne Striche;
// die am besten zu den Beschriftungen passt, gewinnt.

import { massstabAus, planbereich, satteWaende } from './waende.mjs';

const RAUMWORT = /wohn|ess|koch|küche|kuche|kitchen|bad\b|bath|wc|toilet|dusch|flur|diele|gang|hall|schlaf|bed|kind|child|büro|buro|office|arbeit|zimmer|room|gast|abstell|hwr|hauswirt|keller|balkon|balcon|terras|loggia|garder|ankleide|studio|galerie|speis|vorrat|storage|technik|heizung|garage|treppe|stiege|eltern|gard\b|abst\b|kammer|hobby|sauna|patio|erker|entree|vorraum|living|dining|dress|windfang|empfang|lager/i;
const FLAECHE = /(?<![\p{L}\d.,])(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:qm|m{1,2}\s?[²2zг³=?*'"°]|m[^\s.,;:)\/m-](?![\p{L}\d]))/iu;
const MASS = /(\d{1,2}[.,]\d{1,2})\s*m?\s*[x×*]\s*(\d{1,2}[.,]\d{1,2})/i;
// Verlesene Raumnamen richten: „Wo nen“ → „Wohnen“, „Schlatzimmer“ → „Schlafzimmer“
const WOERTER = ['Wohnen', 'Wohnzimmer', 'Essen', 'Esszimmer', 'Kochen', 'Küche', 'Wohnküche', 'Bad', 'Badezimmer', 'Gäste-WC', 'Dusche', 'Flur', 'Diele', 'Schlafen', 'Schlafzimmer', 'Eltern', 'Kind', 'Kinderzimmer', 'Büro', 'Arbeiten', 'Arbeitszimmer', 'Zimmer', 'Gäste', 'Gästezimmer', 'Abstellraum', 'Hauswirtschaft', 'Hauswirtschaftsraum', 'Keller', 'Balkon', 'Terrasse', 'Loggia', 'Garderobe', 'Ankleide', 'Studio', 'Galerie', 'Speisekammer', 'Vorratsraum', 'Technik', 'Heizung', 'Garage', 'Windfang', 'Lager', 'Kitchen', 'Bedroom', 'Bathroom', 'Living room', 'Dining room', 'Hallway', 'Office', 'Storage'];
function abstand(a, b) { let v = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const z = [i]; for (let j = 1; j <= b.length; j++) z[j] = Math.min(z[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = z; } return v[b.length]; }
const richte = name => name.split(/(\s*[/&+]\s*)/).map(t => { const k = t.toLowerCase(); if (/^[ft]?lur$/.test(k)) return 'Flur'; if (k.length < 4 || /^\s*[/&+]/.test(t)) return t; let best = null; for (const w of WOERTER) { const d = abstand(k, w.toLowerCase()); if (d <= (w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0) && (!best || d < best[0])) best = [d, w]; } return best && best[0] ? best[1] : t; }).join('');
const zahl = s => parseFloat(s.replace(',', '.'));

export function beschriftungen(texte) {
  const namen = [], flaechen = []; let gesamt = null;
  for (const t of texte) {
    const cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, h = t.y1 - t.y0, f = t.t.match(FLAECHE) || t.t.match(/^\D{0,3}(\d{1,3}[.,]\d{1,2})\s*m\W*$/), d = t.t.match(MASS);
    let wort = t.t.replace(FLAECHE, ' ').replace(MASS, ' ').replace(/ca\.?|[^\p{L}\s/&.+-]/giu, ' ').replace(/\s+/g, ' ').replace(/^[\s./&+-]+|[\s/&+-]+$/g, '').trim(); wort = richte(wort);
    if (f && /wohnfl|gesamt|total|grundfl|nutzfl/i.test(t.t)) { gesamt = zahl(f[1]); continue; }
    if ((f || d) && !flaechen.some(q => Math.abs(q.m2 - (f ? zahl(f[1]) : zahl(d[1]) * zahl(d[2]))) < 0.01 && Math.abs(q.cx - cx) < h * 4 && Math.abs(q.cy - cy) < h * 2)) flaechen.push({ m2: f ? zahl(f[1]) : zahl(d[1]) * zahl(d[2]), cx, cy, h });
    if (wort.length >= 2 && /\p{L}{2}/u.test(wort) && wort.length < 30) namen.push({ name: wort.length > 3 && wort === wort.toUpperCase() ? wort.toLowerCase().replace(/(^|[\s/&-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : wort[0].toUpperCase() + wort.slice(1), sicher: RAUMWORT.test(wort), cx, cy, h });
  }
  const out = namen.map(n => ({ ...n, m2: null })), frei = new Set(flaechen);
  const paare = [];
  for (const n of out) for (const f of flaechen) { const dx = Math.abs(n.cx - f.cx), dy = f.cy - n.cy; if (dy > -n.h && dy < n.h * 4 && dx < n.h * 6) paare.push([dy ** 2 + dx ** 2 + (n.sicher ? 0 : 1e5), n, f]); }
  for (const [, n, f] of paare.sort((a, b) => a[0] - b[0])) if (n.m2 == null && frei.has(f)) { n.m2 = f.m2; frei.delete(f); }
  for (const f of frei) out.push({ name: null, sicher: false, m2: f.m2, cx: f.cx, cy: f.cy, h: f.h });
  return { marken: out.filter(n => (n.sicher || n.m2 != null) && !(n.m2 != null && (n.m2 < 0.5 || n.m2 > 400))), gesamt };
}

// Dunkle Pixel relativ zur Umgebung (verträgt Schatten auf abfotografierten Skizzen)
function schwarz(g, w, h) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  const r = Math.round(Math.max(w, h) / 20), m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), v = g[y * w + x];
      const mean = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
      if (v < 205 && (v < mean * 0.82 || v < 60)) m[y * w + x] = 1; } }
  return m;
}
// Für die Texterkennung im Browser: alles löschen, was zu groß für einen Buchstaben ist (Wände, Türbögen, Möbel)
export function nurText(g, w, h) {
  const S = Math.max(w, h), m = schwarz(g, w, h), t = new Uint8Array(w * h), o = new Uint8Array(w * h).fill(255), maxH = S * 0.034, maxB = S * 0.05, stapel = [];
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || t[i]) continue; const c = []; let x0 = w, x1 = 0, y0 = h, y1 = 0; stapel.push(i); t[i] = 1;
    while (stapel.length) { const k = stapel.pop(), x = k % w, y = (k - x) / w; c.push(k); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && m[q] && !t[q]) { t[q] = 1; stapel.push(q); } } }
    if (y1 - y0 > maxH || x1 - x0 > maxB || c.length < 3) continue;
    for (const k of c) for (const q of [k, k - 1, k + 1, k - w, k + w]) if (q >= 0 && q < w * h) o[q] = Math.min(o[q], g[q]); // Rand mitnehmen, damit die Buchstaben weich bleiben
  }
  return o;
}
// Zeichnung oder Foto? Pläne bestehen überwiegend aus glatter Fläche, auch abfotografiert mit Schatten
export function flaechenanteil(g, w, h) {
  let glatt = 0, n = 0; const r = 6;
  for (let y = r; y < h - r; y += 3) for (let x = r; x < w - r; x += 3) { const i = y * w + x, v = g[i]; n++; if (v > 90 && Math.abs(g[i - r] - v) < 7 && Math.abs(g[i + r] - v) < 7 && Math.abs(g[i - r * w] - v) < 7 && Math.abs(g[i + r * w] - v) < 7) glatt++; }
  return glatt / n;
}
// Möblierte Pläne haben Bodenmuster und Schatten, stehen aber auf einfarbigem Grund
export function randEinfarbig(g, w, h) {
  const r = Math.max(2, Math.round(Math.max(w, h) * 0.012)), H = new Float64Array(256); let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x >= r && x < w - r && y >= r && y < h - r) continue; H[g[y * w + x]]++; n++; }
  let b = 0; for (let t = 150; t < 256; t++) { let s = 0; for (let q = -4; q <= 4; q++) s += H[t + q] || 0; if (s > b) b = s; } return b / n;
}
export const istZeichnung = (g, w, h) => flaechenanteil(g, w, h) > 0.62 || randEinfarbig(g, w, h) > 0.8;
// Welche Räume blieben ohne Namen? Ausschnitte (Anteile des Bildes 0–1), um dort vergrößert nachzulesen
export function namenlos(plan, w, h) {
  const l = plan.lage; if (!l || Math.abs(plan.winkel || 0) > 0.3) return []; const b = l.bild || { x: 0, y: 0, f: 1 }, um = (v, a, o) => (l[a] + v / l.mpp) / b.f + o;
  return plan.raeume.filter(r => /^Raum( \d+)?$/.test(r.name)).map(r => { const X = r.punkte.map(p => um(p[0], 'x', b.x) / w), Y = r.punkte.map(p => um(p[1], 'y', b.y) / h); return [Math.max(0, Math.min(...X)), Math.max(0, Math.min(...Y)), Math.min(1, Math.max(...X)), Math.min(1, Math.max(...Y))]; })
    .filter(([a, c, d, e]) => (d - a) * w > 20 && (e - c) * h > 20).sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1])).slice(0, 7);
}
export const raumtext = t => RAUMWORT.test(t) || /\d+[.,]\d+\s*m/i.test(t);
export const bereich = ({ g, bunt, w, h }) => { const b = planbereich(g, bunt, w, h, schwarz(g, w, h)); return b && [b.x0 / w, b.y0 / h, b.x1 / w, b.y1 / h]; };
// Schieflage: bei der richtigen Drehung sammeln sich Wandpixel in wenigen Zeilen und Spalten
function schieflage(m, w, h) {
  const px = []; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (m[y * w + x]) px.push(x - w / 2, y - h / 2);
  const D = Math.ceil(Math.hypot(w, h)) + 4; let best = [0, -1];
  for (let a = -6; a <= 6.01; a += 0.25) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), A = new Float64Array(D), B = new Float64Array(D);
    for (let i = 0; i < px.length; i += 2) { A[Math.round((px[i] * c - px[i + 1] * s + D / 2) / 2)]++; B[Math.round((px[i] * s + px[i + 1] * c + D / 2) / 2)]++; }
    let q = 0; for (let i = 0; i < D; i++) q += A[i] ** 2 + B[i] ** 2;
    q *= 1 - Math.abs(a) * 0.002; if (q > best[1]) best = [a, q];
  }
  return best[0];
}
function drehe(g, w, h, a) {
  const c = Math.cos(-a * Math.PI / 180), s = Math.sin(-a * Math.PI / 180), o = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x - w / 2, Y = y - h / 2, u = X * c - Y * s + w / 2, v = X * s + Y * c + h / 2, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) continue; const fu = u - i, fv = v - j, k = j * w + i;
    o[y * w + x] = (g[k] * (1 - fu) + g[k + 1] * fu) * (1 - fv) + (g[k + w] * (1 - fu) + g[k + w + 1] * fu) * fv; }
  return o;
}
const transponiert = (m, w, h) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[x * h + y] = m[y * w + x]; return o; };
function laeufe(m, w, h) { // Länge des waagrechten Laufs, zu dem jedes Pixel gehört
  const o = new Uint16Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { if (!m[y * w + x]) { x++; continue; } let e = x; while (e < w && m[y * w + e]) e++; o.fill(e - x, y * w + x, y * w + e); x = e; }
  return o;
}
function verdickt(m, w, h, r) { // waagrecht um r verbreitern
  const o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let n = 0; for (let x = -r; x < w; x++) { if (x + r < w && m[y * w + x + r]) n++; if (x - r - 1 >= 0 && m[y * w + x - r - 1]) n--; if (x >= 0 && n > 0) o[y * w + x] = 1; } }
  return o;
}
function geschlossen(m, w, h, r) { // enge Doppellinien füllen (waagrecht und senkrecht getrennt)
  const eine = (m, w, h) => { const d = verdickt(m, w, h, r), inv = d.map(v => 1 - v), e = verdickt(inv, w, h, r); return e.map(v => 1 - v); };
  const a = eine(m, w, h), b = transponiert(eine(transponiert(m, w, h), h, w), h, w);
  return m.map((v, i) => v | a[i] | b[i]);
}
// Waagrechte Wandstücke: { a, b (Anfang/Ende), c (Lage), d (Dicke) }
function stuecke(m, w, h, minDicke, minLauf, minLen) {
  const v = transponiert(verdickt(transponiert(m, w, h), h, w, 1), h, w), L = laeufe(v, w, h), t = new Int32Array(w * h), out = [], stapel = [];
  for (let i = 0; i < w * h; i++) {
    if (t[i] || L[i] < minLauf) continue;
    let x0 = w, x1 = 0, n = 0, sy = 0; stapel.push(i); t[i] = 1;
    while (stapel.length) { const k = stapel.pop(), x = k % w, y = (k - x) / w; if (m[k]) { n++; sy += y; } if (x < x0) x0 = x; if (x > x1) x1 = x;
      for (const q of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (q >= 0 && q < w * h && !t[q] && L[q] >= minLauf) { t[q] = 1; stapel.push(q); } }
    const len = x1 - x0 + 1, d = n / len; if (len >= minLen && d >= minDicke && d < len) out.push({ a: x0, b: x1, c: sy / n, d });
  }
  return out;
}
function linien(st, tol) { // Stücke auf gleicher Höhe zusammenfassen
  const out = []; for (const s of [...st].sort((p, q) => p.c - q.c)) { const l = out.at(-1), len = s.b - s.a;
    if (l && s.c - l.c <= tol) { l.c = (l.c * l.n + s.c * len) / (l.n + len); l.d = (l.d * l.n + s.d * len) / (l.n + len); l.n += len; l.st.push(s); } else out.push({ c: s.c, d: s.d, n: len, st: [s] }); }
  return out;
}

function lesart(art, m, w, h, marken) {
  const S = Math.max(w, h), roh = m; if (art === 'doppel') m = geschlossen(m, w, h, Math.round(S * 0.009));
  const mt = transponiert(m, w, h), Lh = laeufe(m, w, h), Lv = transponiertLang(laeufe(mt, h, w), h, w);
  // Wandstärke in Pixeln
  const hist = new Float64Array(200); let summe = 0;
  for (let i = 0; i < w * h; i++) if (m[i]) { const a = Math.min(Lh[i], Lv[i]), b = Math.max(Lh[i], Lv[i]); if (b > S * 0.05 && a < S * 0.05) { hist[Math.min(199, a)]++; summe++; } }
  let T = 2, k = 0; for (let i = 199; i > 1; i--) { k += hist[i]; if (k > summe * 0.2) { T = i; break; } }
  const minD = art === 'strich' ? 1 : Math.max(3.5, T * 0.33), lauf = Math.max(S * 0.022, T * 1.35), tol = Math.max(S * 0.011, T * 0.7), minLen = S * (art === 'strich' ? 0.045 : 0.025);
  const H = linien(stuecke(m, w, h, minD, lauf, minLen), tol), V = linien(stuecke(mt, h, w, minD, lauf, minLen), tol);
  if (H.length < 2 || V.length < 2 || H.length > 90 || V.length > 90) return null;
  // Lücken schließen: Fenster (dünne Linien in der Lücke) dürfen lang sein, Türen kurz
  const hell = (senk, c, p, b) => { for (let q = Math.round(c - b); q <= c + b; q++) { const x = senk ? q : p, y = senk ? p : q; if (x >= 0 && y >= 0 && x < w && y < h && roh[y * w + x]) return false; } return true; };
  const zu = (L, Q, senk) => { for (const l of L) {
    const quer = Q.filter(q => q.st.some(s => s.a - tol <= l.c && s.b + tol >= l.c)), ecke = p => quer.some(q => Math.abs(q.c - p) < q.d / 2 + tol);
    const iv = l.st.map(s => [s.a, s.b, 1]).concat(quer.map(q => [q.c - q.d / 2, q.c + q.d / 2, 0])).sort((p, q) => p[0] - q[0]);
    const an = (p, q) => { const x = Math.round(senk ? l.c + q : p), y = Math.round(senk ? p : l.c + q); return x >= 0 && y >= 0 && x < w && y < h && roh[y * w + x] && !(Math.min(Lh[y * w + x], Lv[y * w + x]) >= Math.max(minD, T * 0.4) && T > 4); };
    // Türblatt: dünner Strich quer zur Wand, der an einem Ende der Lücke beginnt und etwa so lang ist wie sie
    const blatt = (p, g) => [-1, 1].some(r => { for (let v = -4; v <= 4; v++) { let n = 0, d = 0; for (let q = T * 0.6; q < g * 0.75; q++) { n++; if (an(p + v, r * q) || an(p + v + 1, r * q)) d++; } if (n > 5 && d / n > 0.85) return true; } return false; });
    const out = []; let e = null; l.schwach = [];
    for (const [a, b, s] of iv) {
      if (e) { const g = a - e.b; let ja = g <= 2;
        if (!ja && (s || e.s)) { let voll = 0, n = 0; for (let p = Math.ceil(e.b) + 1; p < a - 1; p += 2) { n++; if (!hell(senk, l.c, p, Math.max(T * 0.7, S * 0.012))) voll++; }
          if (n && voll / n > 0.85) ja = g < S * 0.35;
          else if (g < S * 0.13) { const G = Math.round(g); let d = 0; for (let p = Math.ceil(e.b) + 2; p < a - 2; p++) for (let q = -G; q <= G; q++) if (Math.abs(q) > T && an(p, q)) d++;
            const e0 = ecke(e.b), e1 = ecke(a); ja = true; // unsicher (Flur läuft hier vielleicht nur weiter): später nur trennen, wenn beide Seiten beschriftet sind
            if (!(blatt(e.b, g) || blatt(a, g) || (s && e.s && !e0 && !e1) || (d > g * 0.6 && ((s && !e1) || (e.s && !e0))))) l.schwach.push([e.b, a]); } }
        if (ja) { e.s = b < e.b ? e.s : s; e.b = Math.max(e.b, b); continue; }
        if (b <= e.b) continue; }
      e = { a, b, s }; out.push(e);
    }
    l.iv = out;
  } };
  zu(H, V, false); zu(V, H, true);
  const wand = (l, a, b) => { let s = 0; for (const i of l.iv) s += Math.max(0, Math.min(b, i.b) - Math.max(a, i.a)); return s > (b - a) * 0.55; }, schwach = (l, a, b) => { let s = 0; for (const i of l.schwach) s += Math.max(0, Math.min(b, i[1]) - Math.max(a, i[0])); return s > (b - a) * 0.4; };
  // Raster aus allen Linien; Zellen ohne Wand dazwischen gehören zusammen (Zelle 0/letzte = draußen)
  const nx = V.length + 1, ny = H.length + 1, id = (i, j) => j * nx + i, P = Array.from({ length: nx * ny }, (_, i) => i);
  const find = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; };
  const X = i => i < 0 ? 0 : i >= V.length ? w : V[i].c, Y = j => j < 0 ? 0 : j >= H.length ? h : H[j].c;
  const wv = (i, j) => wand(V[i], Y(j - 1), Y(j)), wh = (i, j) => wand(H[j], X(i - 1), X(i)); // Wand rechts bzw. unter Zelle
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (i < nx - 1 && (j === 0 || j === ny - 1 || !wv(i, j))) P[find(id(i, j))] = find(id(i + 1, j));
    if (j < ny - 1 && (i === 0 || i === nx - 1 || !wh(i, j))) P[find(id(i, j))] = find(id(i, j + 1));
  }
  const flaeche = r => { let a = 0; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) if (find(id(i, j)) === r) {
    let b = X(i) - X(i - 1), t = Y(j) - Y(j - 1); const l = find(id(i - 1, j)) !== r, re = find(id(i + 1, j)) !== r, o = find(id(i, j - 1)) !== r, u = find(id(i, j + 1)) !== r;
    b -= (l ? V[i - 1].d / 2 : 0) + (re ? V[i].d / 2 : 0); t -= (o ? H[j - 1].d / 2 : 0) + (u ? H[j].d / 2 : 0); a += Math.max(0, b) * Math.max(0, t); } return a; };
  const zelle = (x, y) => { let i = 0, j = 0; while (i < V.length && V[i].c < x) i++; while (j < H.length && H[j].c < y) j++; return id(i, j); };
  const raeume = () => { const o = new Map(), aus = find(0); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const r = find(id(i, j)); if (r !== aus && !o.has(r)) o.set(r, { r, marken: [], px: flaeche(r) }); } for (const b of marken) o.get(find(zelle(b.cx, b.cy)))?.marken.push(b); return o; };
  for (let neu = true; neu;) { neu = false; const R = raeume(), aus = find(0), leer = a => { a = find(a); return a !== aus && !R.get(a)?.marken.length; };
    const auf = (a, b) => { const p = find(a), q = find(b); if (p === q || p === aus || q === aus || !(leer(a) || leer(b))) return; P[p] = q; neu = true; };
    for (let j = 1; j < ny - 1 && !neu; j++) for (let i = 1; i < nx - 1 && !neu; i++) { if (i < nx - 2 && schwach(V[i], Y(j - 1), Y(j))) auf(id(i, j), id(i + 1, j)); if (!neu && j < ny - 2 && schwach(H[j], X(i - 1), X(i))) auf(id(i, j), id(i, j + 1)); } }
  // Splitter (Möbel, Schächte, Wandreste) dem Nachbarn mit der längsten gemeinsamen Grenze zuschlagen
  let R = raeume(); const gesamtPx = [...R.values()].reduce((s, r) => s + r.px, 0);
  for (let runde = 0; runde < 200; runde++) {
    const klein = [...R.values()].filter(r => !r.marken.length && r.px < gesamtPx * (marken.length > 2 ? 0.035 : 0.012)).sort((a, b) => a.px - b.px)[0]; if (!klein) break;
    const n = new Map(), add = (a, b, l) => { a = find(a); b = find(b); if (a === b) return; const o = a === klein.r ? b : b === klein.r ? a : -1; if (o >= 0) n.set(o, (n.get(o) || 0) + l); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (i < nx - 1) add(id(i, j), id(i + 1, j), Y(j) - Y(j - 1)); if (j < ny - 1) add(id(i, j), id(i, j + 1), X(i) - X(i - 1)); }
    const aus = find(0), ziel = [...n].sort((a, b) => b[1] - a[1])[0]; if (!ziel) break;
    P[klein.r] = ziel[0]; if (ziel[0] === aus) P[find(ziel[0])] = find(0);
    R = raeume();
  }
  const liste = [...R.values()].filter(r => r.px > gesamtPx * 0.004); if (!liste.length) return null;
  // Maßstab aus den m²-Angaben
  const mitM2 = liste.map(r => [r, r.marken.reduce((s, b) => s + (b.m2 || 0), 0)]).filter(([, m2]) => m2 > 0), mpp = massstabAus(mitM2);
  let punkte = art === 'doppel' ? -1.5 : 0; for (const r of liste) { const echte = r.marken.filter(b => b.sicher || b.m2 != null).length; punkte += echte ? 2 - (echte - 1) * 0.8 : -0.35; }
  if (mpp) for (const [r, m2] of mitM2) { const q = r.px * mpp * mpp / m2; punkte += 1.5 * (1 - Math.min(1, 3 * Math.abs(q - 1))) - (q < 0.6 || q > 1.7 ? 1.5 : 0); } // grober Widerspruch: Raum falsch geschnitten
  return { art, punkte, liste, find, id, nx, ny, X, Y, H, V, T, mpp, roh, m };
}
function transponiertLang(m, w, h) { const o = new Uint16Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[x * h + y] = m[y * w + x]; return o; }

function umriss(z, r) { // Zellen eines Raums → Eckpunkte der äußeren Kontur (Rasterindizes)
  const { nx, ny, find, id } = z, in_ = (i, j) => i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && find(id(i, j)) === r, nach = new Map();
  const e = (a, b) => { const k = a.join(); if (!nach.has(k)) nach.set(k, []); nach.get(k).push(b); };
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) if (in_(i, j)) { const l = i - 1, o = j - 1;
    if (!in_(i, j - 1)) e([l, o], [i, o]); if (!in_(i + 1, j)) e([i, o], [i, j]); if (!in_(i, j + 1)) e([i, j], [l, j]); if (!in_(i - 1, j)) e([l, j], [l, o]); }
  const ringe = [];
  while (nach.size) { const [k0, l0] = nach.entries().next().value, ring = []; let p = k0.split(',').map(Number), n = l0.shift(); if (!l0.length) nach.delete(k0);
    for (;;) { ring.push(p); const k = n.join(); if (k === k0) break; const l = nach.get(k); if (!l) break;
      const d = [n[0] - p[0], n[1] - p[1]]; let w = 0; if (l.length > 1) w = Math.max(0, l.findIndex(q => (q[0] - n[0]) * -d[1] + (q[1] - n[1]) * d[0] > 0)); // an Berührpunkten im Raum bleiben
      p = n; n = l.splice(w, 1)[0]; if (!l.length) nach.delete(k); }
    ringe.push(ring); }
  const A = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + z.X(p[0]) * z.Y(q[1]) - z.X(q[0]) * z.Y(p[1]); }, 0));
  const ring = ringe.sort((a, b) => A(b) - A(a))[0];
  return ring.filter((p, i) => { const a = ring.at(i - 1), b = ring[(i + 1) % ring.length]; return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1])); });
}

// „1. Obergeschoss“, „EG“, „Kellergeschoss“ … aus der Beschriftung (für mehrere Pläne eines Hauses)
function geschoss(texte) {
  for (const { t } of texte) {
    if (/keller|untergeschoss|\b(KG|UG)\b|basement/i.test(t) && !/raum/i.test(t)) return -1;
    if (/erdgeschoss|\bEG\b|ground floor/i.test(t)) return 0;
    if (/dachgeschoss|\bDG\b|attic/i.test(t)) return 9;
    const m = t.match(/(?:(\d)\s*\.?\s*)?(?:obergeschoss|OG\b)/i); if (m) return m[1] ? +m[1] : 1;
  }
  return null;
}

// Auf den Plan zuschneiden und auf einheitliche Größe bringen
function zuschnitt(g, bunt, w, h, texte, seite = 1200) {
  const f0 = Math.min(1, seite / Math.max(w, h)), k = f0 < 1 ? skaliert(g, w, h, 0, 0, w, h, f0) : { g, w, h }, b = planbereich(k.g, bunt && (f0 < 1 ? skaliert(bunt, w, h, 0, 0, w, h, f0).g : bunt), k.w, k.h, schwarz(k.g, k.w, k.h)) || { x0: 0, y0: 0, x1: k.w, y1: k.h };
  const x0 = b.x0 / f0, y0 = b.y0 / f0, x1 = Math.min(w, b.x1 / f0), y1 = Math.min(h, b.y1 / f0), f = Math.min(4, seite / Math.max(x1 - x0, y1 - y0));
  const u = v => (v - x0) * f, v = q => (q - y0) * f; return { ...skaliert(g, w, h, x0, y0, x1, y1, f), bunt: bunt && skaliert(bunt, w, h, x0, y0, x1, y1, f).g, f, x0, y0, texte: texte.map(t => ({ ...t, x0: u(t.x0), x1: u(t.x1), y0: v(t.y0), y1: v(t.y1) })) };
}
function skaliert(g, w, h, x0, y0, x1, y1, f) {
  const W = Math.max(1, Math.round((x1 - x0) * f)), H = Math.max(1, Math.round((y1 - y0) * f)), o = new Uint8Array(W * H), n = Math.max(1, Math.round(1 / f));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const X = Math.min(w - 1.001, Math.max(0, x0 + (x + (a + 0.5) / n) / f - 0.5)), Y = Math.min(h - 1.001, Math.max(0, y0 + (y + (b + 0.5) / n) / f - 0.5)), i = X | 0, j = Y | 0, u = X - i, v = Y - j, k = j * w + i; s += (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + w] * (1 - u) + g[k + w + 1] * u) * v; } o[y * W + x] = s / (n * n); }
  return { g: o, w: W, h: H };
}
// Beschriftungen je Raum mit Ort in Metern: Teilt man den Raum später, behält jeder Teil seinen Namen
const orte = (r, mpp, x0, y0) => r.marken.filter(b => (b.name && b.sicher) || b.m2).map(b => ({ name: b.sicher ? b.name || '' : '', m2: b.m2 || null, x: Math.round((b.cx - x0) * mpp * 100) / 100, y: Math.round((b.cy - y0) * mpp * 100) / 100 }));
const UEBLICH = [[/wohn|living/i, 23], [/schlaf|eltern|bedroom/i, 14.5], [/kind|gast|gäste|büro|arbeit|office|zimmer|room/i, 12], [/küche|koch|kitchen/i, 9], [/^wc|gäste-wc|toilet/i, 2], [/bad|bath|dusch/i, 5.5], [/flur|diele|hall/i, 7.5]];
// Ergebnis der gefüllten Wände in Meter umrechnen
function ausSatt(z, { wohnflaeche, gesamt, texte, winkel, w, h, alle, marken }) {
  const S = Math.max(w, h), hinweise = [], ges = z.liste.reduce((s, r) => s + r.px, 0), ganz = wohnflaeche || gesamt; let mpp = z.mpp, quelle = 'm2';
  if (!mpp && ganz) { mpp = Math.sqrt(ganz / ges); quelle = 'gesamt'; }
  if (!mpp) { // ohne Angaben: übliche Türbreite, übliche Raumgrößen und Wandstärke abwägen (der mittlere Wert zählt)
    const mitte = l => l.sort((a, b) => a - b)[l.length >> 1], t = z.oeff.filter(o => !o.aussen && (o.bogen || (o.blatt && !o.linien)) && o.G > S * 0.03).map(o => o.G), s = [];
    const art = z.liste.flatMap(r => { const n = r.marken.filter(b => b.sicher && b.name); if (n.length !== 1) return []; const u = UEBLICH.find(([re]) => re.test(n[0].name)); return u ? [Math.sqrt(u[1] / r.px)] : []; });
    if (t.length > 1) s.push(0.88 / mitte(t)); if (art.length > 1) s.push(mitte(art)); s.push(0.32 / z.T); s.sort((a, b) => a - b); mpp = s.length === 2 ? Math.sqrt(s[0] * s[1]) : s[s.length >> 1]; if (s.length === 1) mpp = Math.sqrt(75 / ges); quelle = 'ueblich';
  }
  const alleP = z.liste.flatMap(r => r.punkte), x0 = Math.min(...alleP.map(p => p[0])), y0 = Math.min(...alleP.map(p => p[1])), r2 = v => Math.round(v * 100) / 100, M = v => Math.round(v * mpp * 50) / 50; let nr = 0;
  const nummer = new Map(z.liste.map((r, i) => [r.r, i]));
  const raeume = z.liste.map(r => { const s = [...r.marken].sort((a, b) => b.sicher - a.sicher), namen = [...new Set(s.filter(b => b.name && b.sicher).map(b => b.name))], name = namen.length ? namen.slice(0, 3).join(' / ') : s.find(b => b.name)?.name || `Raum ${++nr}`, soll = r.marken.reduce((a, b) => a + (b.m2 || 0), 0) || null, ist = r.px * mpp * mpp;
    if (soll && Math.abs(ist / soll - 1) > 0.12) hinweise.push({ art: 'flaeche', raum: name, soll: r2(soll), ist: Math.round(ist * 10) / 10 }); if (namen.length > 1) hinweise.push({ art: 'zusammen', raum: name });
    return { name, erkannt: !!namen.length, m2: Math.round(ist * 10) / 10, m2Plan: soll, marken: orte(r, mpp, x0, y0), punkte: r.punkte.map(p => [M(p[0] - x0), M(p[1] - y0)]) }; });
  const oeffnungen = []; for (const o of z.oeff) { const mx = (o.p[0] + o.q[0]) / 2, my = (o.p[1] + o.q[1]) / 2; let best = null; // auf die nächste passende Raumkante setzen
    for (const r of z.liste) if (o.r.includes(r.r)) r.punkte.forEach((a, i) => { const b = r.punkte[(i + 1) % r.punkte.length], G = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / G, uy = (b[1] - a[1]) / G; if (Math.abs(ux * (o.q[0] - o.p[0]) + uy * (o.q[1] - o.p[1])) < o.G * 0.9) return; const l = Math.max(0, Math.min(G, (mx - a[0]) * ux + (my - a[1]) * uy)), x = a[0] + ux * l, y = a[1] + uy * l, d = Math.hypot(x - mx, y - my); if (!best || d < best.d - 0.5) best = { d, x, y, r: ux < -0.001 || (Math.abs(ux) <= 0.001 && uy < 0) ? [-ux, -uy] : [ux, uy] }; });
    const b = o.G * mpp; if (!best || best.d > z.T * 1.6 || b < 0.4) continue; const kammer = o.r.some(r => /bad|wc|dusch|kind|schlaf|eltern|küche|koch|büro|arbeit/i.test(raeume[nummer.get(r)]?.name || '')), typ = o.aussen ? ((o.linien || kammer ? o.bogen && !(kammer && o.linien) : o.blatt) && b < 1.6 ? 'tuer' : 'fenster') : b > 1.2 && !o.blatt ? 'durchgang' : b > 1.6 ? 'durchgang' : 'tuer'; if (typ === 'tuer' && b < 0.5) continue;
    oeffnungen.push({ typ, x: r2((best.x - x0) * mpp), y: r2((best.y - y0) * mpp), richtung: best.r.map(v => Math.round(v * 1e4) / 1e4), breite: r2(Math.min(b, 4)), aussen: o.aussen, raeume: o.r.map(r => nummer.get(r) ?? null) }); }
  if (quelle !== 'm2') hinweise.push({ art: 'massstab', quelle });
  return { raeume, oeffnungen, wandstaerke: r2(Math.min(0.3, Math.max(0.1, z.T * mpp * 0.6))), massstab: quelle, lesart: 'satt', andere: alle.map(a => `${a.art} ${a.punkte.toFixed(1)}`), punkte: Math.round(z.punkte * 10) / 10, marken: marken.length, geschoss: geschoss(texte), winkel, lage: { x: x0, y: y0, mpp, w, h }, hinweise };
}

export function lesePlan(bild, { wohnflaeche = null } = {}) {
  const alleTexte = bild.texte, k = zuschnitt(bild.g, bild.bunt, bild.w, bild.h, bild.texte), { w, h } = k; let { g, bunt, texte } = k;
  let m = schwarz(g, w, h); const winkel = schieflage(m, w, h);
  if (Math.abs(winkel) >= 0.5) { g = drehe(g, w, h, winkel); bunt &&= drehe(bunt, w, h, winkel); m = schwarz(g, w, h);
    const c = Math.cos(winkel * Math.PI / 180), s = Math.sin(winkel * Math.PI / 180);
    texte = texte.map(t => { const X = (t.x0 + t.x1) / 2 - w / 2, Y = (t.y0 + t.y1) / 2 - h / 2, x = X * c - Y * s + w / 2, y = X * s + Y * c + h / 2, b = (t.x1 - t.x0) / 2, k = (t.y1 - t.y0) / 2; return { ...t, x0: x - b, x1: x + b, y0: y - k, y1: y + k }; }); }
  const satt = satteWaende(g, bunt, w, h, m, beschriftungen(texte).marken);
  for (const t of texte) for (let y = Math.max(0, Math.floor(t.y0) - 2); y < Math.min(h, t.y1 + 2); y++) for (let x = Math.max(0, Math.floor(t.x0) - 2); x < Math.min(w, t.x1 + 2); x++) m[y * w + x] = 0;
  const { marken, gesamt } = beschriftungen(texte);
  const alle = ['dick', 'doppel', 'strich'].map(a => lesart(a, m, w, h, marken)).filter(Boolean).sort((a, b) => b.punkte - a.punkte), z = alle[0];
  if (satt && satt.liste.length > 1 && satt.punkte + (satt.T < 10 ? -5 : satt.gesamt > 0.7 * (z?.liste.reduce((s, r) => s + r.px, 0) ?? 0) ? 10 : 3) >= (z?.punkte ?? -99)) { const p = ausSatt(satt, { wohnflaeche, gesamt, texte: alleTexte, winkel, w, h, alle: [satt, ...alle], marken }); p.lage.bild = { x: k.x0, y: k.y0, f: k.f, w: bild.w, h: bild.h }; return p; }
  if (!z) return { raeume: [], oeffnungen: [], marken: marken.length, hinweise: [] };
  const hinweise = [], S = Math.max(w, h), { find, id, nx, ny, X, Y, H, V, T } = z, drin = new Set(z.liste.map(r => r.r));
  // Türen und Fenster: entlang jeder Raumgrenze den Querschnitt ansehen (leer = Tür, mehrere dünne Linien = Fenster)
  const gefuellt = alle.some(a => a.art === 'dick' && a.T > 8 && a.punkte > z.punkte * 0.6 - 2);
  const roh = z.roh, band = Math.max(T * 0.75, S * 0.011), funde = [];
  const profil = (senk, c, p) => { let n = 0, d = 0, v = 0, m = 0, u = 0; for (let q = Math.round(c - band); q <= c + band; q++) { const x = senk ? q : p, y = senk ? p : q, k = x >= 0 && y >= 0 && x < w && y < h ? roh[y * w + x] : 0; if (k) { d++; if (!v) n++; u++; if (u > m) m = u; } else u = 0; v = k; } return [n, d, m]; };
  const kanten = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) { const a = find(id(i, j)), b = find(id(i + 1, j)); if (a !== b && (drin.has(a) || drin.has(b))) kanten.push({ senk: true, l: V[i], c: V[i].c, a: Y(j - 1), b: Y(j), r: [a, b] }); }
  for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = find(id(i, j)), b = find(id(i, j + 1)); if (a !== b && (drin.has(a) || drin.has(b))) kanten.push({ senk: false, l: H[j], c: H[j].c, a: X(i - 1), b: X(i), r: [a, b] }); }
  const lauf = []; for (const k of kanten) { const v = lauf.at(-1); if (v && v.l === k.l && v.r[0] === k.r[0] && v.r[1] === k.r[1] && Math.abs(v.b - k.a) < 1) v.b = k.b; else lauf.push({ ...k }); }
  for (const k of lauf) { const eigen = k.l.st.filter(s => s.b > k.a && s.a < k.b), lage = p => (eigen.find(s => p >= s.a && p <= s.b) || eigen.sort((s, t) => Math.min(Math.abs(s.a - p), Math.abs(s.b - p)) - Math.min(Math.abs(t.a - p), Math.abs(t.b - p)))[0] || k.l);
    k.prof = []; for (let p = Math.ceil(k.a + T * 0.6); p <= k.b - T * 0.6; p++) { const s = lage(p); k.prof.push([p, ...profil(k.senk, s.c, p), s.d]); } }
  const zn = [0, 0, 0, 0, 0, 0]; for (const k of lauf) for (const [, n] of k.prof) if (n) zn[Math.min(5, n)]++;
  const normal = z.art === 'doppel' ? zn.indexOf(Math.max(...zn)) : 1;
  for (const k of lauf) { const kl = k.prof.map(([p, n, d, dick, soll]) => [p, d === 0 ? 't' : gefuellt ? (dick < soll * 0.6 ? 'f' : 'w') : n > normal ? 'f' : 'w']); // steht die Wand in voller Dicke da, sind weitere Linien Möbel
    let e = null; const fertig = () => { if (e) funde.push({ k, a: e.a, b: e.b, art: e.t > (e.b - e.a) * 0.4 ? 't' : 'f' }); e = null; };
    for (const [p, c] of kl) { if (c === 'w') { if (e && p - e.b > S * 0.004 + 1) fertig(); } else { e ||= { a: p, b: p, t: 0 }; e.b = p; if (c === 't') e.t++; } } fertig(); }
  // Maßstab: m²-Angaben > Gesamtfläche > übliche Türbreite
  const pxGes = z.liste.reduce((s, r) => s + r.px, 0), ganz = wohnflaeche || gesamt; let mpp = z.mpp, quelle = 'm2';
  if (!mpp && ganz) { mpp = Math.sqrt(ganz / pxGes); quelle = 'gesamt'; }
  if (!mpp) { const t = funde.filter(f => f.art === 't').map(f => f.b - f.a).filter(l => l > S * 0.02 && l < S * 0.15).sort((a, b) => a - b); if (t.length > 1) { mpp = 0.88 / t[t.length >> 1]; quelle = 'tueren'; } }
  if (!mpp) { mpp = Math.sqrt(80 / pxGes); quelle = 'geschaetzt'; }
  const ecken = z.liste.map(r => [r, umriss(z, r.r)]), x0 = Math.min(...ecken.flatMap(([, u]) => u.map(p => X(p[0])))), y0 = Math.min(...ecken.flatMap(([, u]) => u.map(p => Y(p[1])))), M = v => Math.round(v * mpp * 20) / 20, r2 = v => Math.round(v * 100) / 100, mx = i => M(X(i) - x0), my = j => M(Y(j) - y0);
  let nr = 0; const raeume = z.liste.map(r => {
    const s = [...r.marken].sort((a, b) => b.sicher - a.sicher), namen = [...new Set(s.filter(b => b.name && b.sicher).map(b => b.name))], name = namen.length ? namen.slice(0, 3).join(' / ') : s.find(b => b.name)?.name || `Raum ${++nr}`;
    const soll = r.marken.reduce((a, b) => a + (b.m2 || 0), 0) || null, ist = r.px * mpp * mpp;
    if (soll && Math.abs(ist / soll - 1) > 0.12) hinweise.push({ art: 'flaeche', raum: name, soll: r2(soll), ist: Math.round(ist * 10) / 10 });
    if (namen.length > 1) hinweise.push({ art: 'zusammen', raum: name });
    return { r: r.r, name, erkannt: !!namen.length, m2: Math.round(ist * 10) / 10, m2Plan: soll, marken: orte(r, mpp, x0, y0), punkte: ecken.find(e => e[0] === r)[1].map(([i, j]) => [mx(i), my(j)]) }; }).filter(r => r.punkte.length >= 4);
  const nummer = new Map(raeume.map((r, i) => [r.r, i])), oeffnungen = [];
  for (const f of funde) {
    const b = (f.b - f.a + 1) * mpp, aussen = !drin.has(f.k.r[0]) || !drin.has(f.k.r[1]), mitte = (f.a + f.b) / 2; if (b < (f.art === 'f' ? 0.4 : 0.55)) continue;
    const typ = f.art === 'f' && aussen ? 'fenster' : b > 1.15 && !aussen ? 'durchgang' : 'tuer'; if (f.art === 'f' && !aussen && (b > 1.3 || !gefuellt)) continue; if (typ === 'tuer' && b > 2.6) continue;
    const linie = f.k.senk ? mx(V.indexOf(f.k.l)) : my(H.indexOf(f.k.l)), l = r2(((f.k.senk ? mitte - y0 : mitte - x0)) * mpp);
    oeffnungen.push({ typ, x: f.k.senk ? linie : l, y: f.k.senk ? l : linie, richtung: f.k.senk ? [0, 1] : [1, 0], breite: r2(Math.min(b, 4)), aussen, raeume: f.k.r.map(r => nummer.get(r) ?? null) });
  }
  if (quelle !== 'm2') hinweise.push({ art: 'massstab', quelle });
  const dicke = [...H, ...V].map(l => [l.d * mpp, l.n]).sort((a, b) => a[0] - b[0]), halb = dicke.reduce((s, d) => s + d[1], 0) / 2; let s = 0, wd = 0.15; for (const [d, n] of dicke) { s += n; if (s >= halb) { wd = d; break; } }
  return { raeume: raeume.map(({ r, ...x }) => x), oeffnungen, wandstaerke: r2(Math.min(0.3, Math.max(0.1, wd))), massstab: quelle, lesart: z.art, andere: alle.map(a => `${a.art} ${a.punkte.toFixed(1)}`), punkte: Math.round(z.punkte * 10) / 10, marken: marken.length, geschoss: geschoss(alleTexte), winkel, lage: { x: x0, y: y0, mpp, w, h, bild: { x: k.x0, y: k.y0, f: k.f, w: bild.w, h: bild.h } }, hinweise };
}
