/* Raumplaner – Regie für Trailer (16:9) und Short (9:16). Zielgruppe: Bauherren.
   Läuft in stage.html; render.mjs ruft pro Bild window.__frame(i) auf. */
'use strict';
const Q = new URLSearchParams(location.search);
const MODE = Q.get('mode') === 'short' ? 'short' : 'trailer';
const PORT = MODE === 'short';
const FPS = +(Q.get('fps') || 30);
const VW = innerWidth, VH = innerHeight;
document.body.classList.toggle('portrait', PORT);
const $ = s => document.querySelector(s);
const RT = window.__real || { setTimeout, raf: requestAnimationFrame };
const sleep = ms => new Promise(r => RT.setTimeout(r, ms));

/* ---------- Mathe ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = u => u * u * (3 - 2 * u);
const eio = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eout = u => 1 - Math.pow(1 - u, 3);
const eout5 = u => 1 - Math.pow(1 - u, 5);
const eback = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const V = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
function cr(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return p1.map((_, i) => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u3)); }
function spline(pts, u) {
  const n = pts.length; if (n === 1) return pts[0]; if (n === 2) return V(pts[0], pts[1], u);
  const x = clamp(u) * (n - 1), i = Math.min(n - 2, Math.floor(x)), f = x - i;
  return cr(pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n - 1, i + 2)], f);
}
// Stückweise Spur: [[t, wert], ...] mit weicher Interpolation
function track(keys) {
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b, e] = keys[i], u = (e || sm)((t - t0) / (t1 - t0 || 1));
      return typeof a === 'number' ? lerp(a, b, u) : V(a, b, u);
    }
    return keys[keys.length - 1][1];
  };
}

/* ---------- Zeitplan ---------- */
const EV = [], DUR = [];
const at = (t, fn) => EV.push({ t, fn });
const during = (a, b, fn) => DUR.push({ a, b, fn });
let evI = 0;

/* ---------- Texte ---------- */
const TX = [];
function text(html, css, cls = '', anim = {}) {
  const el = document.createElement('div'); el.className = 't ' + cls; el.innerHTML = html; Object.assign(el.style, css);
  $('#texts').append(el); const o = { el, ...anim }; TX.push(o); return o;
}
// in/out: Startzeiten; dauer di/do; y: Versatz; blur; sc: Skalierung
function cue(o, tin, tout, { di = 0.8, dout = 0.6, y = 26, blur = 10, sc = 0, track: sp = 0 } = {}) { Object.assign(o, { tin, tout, di, dout, y, blur, sc, sp }); return o; }
function drawTexts(t) {
  for (const o of TX) {
    if (o.tin == null) continue;
    const a = eout(seg(t, o.tin, o.tin + o.di)), b = sm(seg(t, o.tout, o.tout + o.dout)), v = a * (1 - b);
    if (v <= 0.001) { o.el.style.opacity = 0; continue; }
    const y = (1 - a) * o.y - b * o.y * 0.6, s = 1 + (1 - a) * o.sc + b * o.sc * 0.5, bl = (1 - a) * o.blur + b * o.blur;
    o.el.style.opacity = v;
    o.el.style.transform = `${o.el.dataset.base || ''} translateY(${y}px) scale(${s})`;
    o.el.style.filter = bl > 0.05 ? `blur(${bl}px)` : 'none';
    if (o.sp) o.el.style.letterSpacing = `${lerp(o.sp, o.spEnd ?? 0, eout5(seg(t, o.tin, o.tin + o.di * 2.2)))}em`;
    o.onFrame?.(t, v);
  }
}
const HEART_D = (() => { const x = new XMLHttpRequest(); x.open('GET', 'heart-path.txt', false); x.send(); return x.responseText.trim(); })();
const heartSVG = w => `<svg class="heart" viewBox="0 0 194.2 172.6" style="width:${w}px"><path fill="#E0002B" fill-rule="evenodd" d="${HEART_D}"/></svg>`;
const APP_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="#2997ff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/></svg>`;
function caption(no, title, desc, chips, pos) {
  const html = `<div class="no">${no ? `${no}<i></i>` : ''}</div><div class="ti">${title}</div>${desc ? `<div class="de">${desc}</div>` : ''}${chips ? `<div class="chips">${chips.map(c => `<b>${c}</b>`).join('')}</div>` : ''}`;
  return text(html, pos || (PORT ? { left: '56px', right: '56px', bottom: '230px' } : { left: '120px', bottom: '210px' }), 'cap');
}

/* ---------- Bühne ---------- */
const card = $('#card'), app = $('#app'), papp = $('#papp'), phone = $('#phone');
const AW = PORT ? 540 : 1920, AH = PORT ? 960 : 1080;
Object.assign(card.style, { width: AW + 'px', height: AH + 'px' }); app.width = AW; app.height = AH;
Object.assign(app.style, { width: AW + 'px', height: AH + 'px' });
const W = () => app.contentWindow, R = () => W().__rp, R2 = () => papp.contentWindow.__rp;
const cardT = { s: 1, rx: 0, ry: 0, x: 0, y: 0, rad: 0, op: 0, blur: 0, br: 1 };
function applyCard() {
  const c = cardT, sx = (VW - AW) / 2, sy = (VH - AH) / 2;
  card.style.transform = `translate(${sx + c.x}px,${sy + c.y}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) scale(${c.s})`;
  card.style.borderRadius = c.rad + 'px'; card.style.opacity = c.op;
  card.classList.toggle('win', c.rad > 0);
  card.style.filter = (c.blur > 0.05 || c.br !== 1) ? `blur(${c.blur}px) brightness(${c.br})` : (c.rad > 0 ? 'none' : 'saturate(1.14) contrast(1.05)');
  app.dataset.paused = c.op > 0.001 ? '0' : '1';
}
const phT = { s: 1, rx: 0, ry: 0, x: 0, y: 0, op: 0 };
function applyPhone() {
  const c = phT, pw = 418, ph = 872;
  phone.style.transform = `translate(${(VW - pw) / 2 + c.x}px,${(VH - ph) / 2 + c.y}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) scale(${c.s})`;
  phone.style.opacity = c.op; papp.dataset.paused = c.op > 0.001 ? '0' : '1';
}
const setCard = o => Object.assign(cardT, o), setPhone = o => Object.assign(phT, o);

/* Sterne + Körnung (deterministisch) */
(function stars() {
  const c = $('#stars'), d = devicePixelRatio || 1; c.width = VW * d; c.height = VH * d; const x = c.getContext('2d'); x.scale(d, d);
  let s = 1234567; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < Math.round(VW * VH / 2200); i++) { const a = 0.15 + r() * 0.75, z = r() < 0.08 ? 1.7 : 0.5 + r() * 0.8; x.fillStyle = `rgba(235,242,255,${a})`; x.beginPath(); x.arc(r() * VW, r() * VH, z, 0, 6.283); x.fill(); }
  const g = x.createRadialGradient(VW / 2, VH * 0.6, 0, VW / 2, VH * 0.6, Math.max(VW, VH) * 0.55); g.addColorStop(0, 'rgba(224,0,43,.10)'); g.addColorStop(1, 'rgba(224,0,43,0)'); x.fillStyle = g; x.fillRect(0, 0, VW, VH);
})();
const GRAIN = (() => {
  const out = []; let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 6; k++) { const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d'), im = x.createImageData(480, 270);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); out.push(c); }
  const g = $('#grain'); g.width = 480; g.height = 270; return { g, x: g.getContext('2d'), out };
})();

/* ---------- App-Steuerung ---------- */
const CLEAN_CSS = `
body.vclean>header,body.vclean aside,body.vclean .floorbar,body.vclean .statusbar,body.vclean .mobilebar,body.vclean .zoombox,body.vclean #cine-title,body.vclean .cine-bar,body.vclean #cine-fade,body.vclean .walk-overlay,body.vclean .crosshair,body.vclean .draftbar,body.vclean #three-host>div{display:none!important}
#toast,#splash,#cine-title,.cine-bar,#cine-fade{display:none!important}
body.booting>header,body.booting>main{animation:none!important;opacity:1!important;transform:none!important}
.view.enter{animation:none!important}`;
async function bootApp(frame, w, h) {
  frame.src = '../index.html?debug';
  for (let i = 0; i < 400; i++) { await sleep(50); try { if (frame.contentWindow.__rp && frame.contentWindow.__vt) break; } catch {} }
  const win = frame.contentWindow, doc = win.document;
  const st = doc.createElement('style'); st.textContent = CLEAN_CSS; doc.head.append(st);
  doc.getElementById('splash')?.remove(); doc.body.classList.remove('booting');
  await new Promise(res => { const sc = doc.createElement('script'); sc.src = '/video/demo-state.js?' + Math.random(); sc.onload = res; doc.head.append(sc); });
  return win;
}
function pump(win, n = 3, dt = 16) { for (let i = 0; i < n; i++) win.__vt.step(dt); }
const clean = (on, win = W()) => win.document.body.classList.toggle('vclean', on);
function loadState(r, opts, then) {
  const win = r === R() ? W() : papp.contentWindow;
  const s = win.buildDemoState(opts || {});
  then?.(s);
  r.state = s;
  return s;
}
function threeReady(r) { r.T3.introDone = true; r.T3.fitted = true; r.T3.controls.maxPolarAngle = Math.PI * 0.99; r.T3.controls.minDistance = 0.1; r.T3.controls.maxDistance = 400; }
function cam(r, p, l, fov) {
  const T3 = r.T3; if (!T3?.camera) return;
  T3.fly = null; T3.fovAnim = null;
  T3.camera.position.set(p[0], p[1], p[2]); T3.controls.target.set(l[0], l[1], l[2]); T3.camera.lookAt(l[0], l[1], l[2]);
  if (fov) r.setFov(fov);
}
// Kamerafahrt über Stützpunkte (Positionen + Blickziele), u 0..1
function camPath(r, P, L, u, fov) { cam(r, spline(P, u), spline(L, u), fov); }
// Kreisbahn um ein Ziel
function orbit(r, c, rad, h, ang, fov) { cam(r, [c[0] + Math.sin(ang) * rad, c[1] + h, c[2] + Math.cos(ang) * rad], c, fov); }
const PK = PORT ? 1.55 : 1; // Hochformat: Kamera weiter weg
const FOVP = f => PORT ? f + 14 : f;
function grade(r) {
  const T3 = r?.T3; if (!T3?.renderer) return;
  if (!r.__sky && T3.skyDay?.image?.getContext) {
    const c = T3.skyDay.image, x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, c.height);
    [[0, '#3b6fb0'], [0.5, '#86b1dd'], [0.86, '#cfe0ee'], [1, '#e6eef3']].forEach(([t, col]) => g.addColorStop(t, col));
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); T3.skyDay.needsUpdate = true; r.__sky = true;
  }
  if (r.state.world.night) return;
  const inside = T3.walk.active || (!T3.whole && T3.cut != null);
  T3.renderer.toneMappingExposure = inside ? 1.05 : 1.22;
  T3.scene.fog.color.set('#bfd2e4'); T3.scene.fog.near = 70; T3.scene.fog.far = 320;
  T3.lights.hemi.color.set('#d9e7f7'); T3.lights.hemi.intensity = inside ? 0.8 : 0.9;
  const s = T3.sun; s.color.set('#ffe7c7'); s.intensity = 3.3;
  const tg = s.target.position; s.position.set(tg.x + 20, 17, tg.z + 15);
}
const roomOf = (r, fi, name) => r.state.floors[fi].rooms.find(x => x.name === name);
// Möbel einblenden (federnd)
const POPS = [];
function popItem(r, fi, item, t0) { at(t0, () => { r().state.floors[fi].items.push(item(r())); r().build3D(); POPS.push({ r, id: r().state.floors[fi].items.at(-1).id, t0 }); }); }
function drawPops(t) {
  for (const p of POPS) {
    const g = p.r().T3.itemGroups.get(p.id); if (!g) continue;
    const u = seg(t, p.t0, p.t0 + 0.6), s = Math.max(0.001, eback(u));
    g.scale.setScalar(s); g.position.y = (1 - eout(u)) * 0.9;
  }
}
// Zeiger in der App (Maus) bzw. Finger auf dem Handy
const cursor = $('#cursor'), ripple = $('#ripple'), pcur = $('.pcur');
const CUR = { x: -100, y: -100, show: 0, down: 0, clickT: -9, card: false };
function drawCursor(t) {
  const card = !PORT || CUR.card, target = card ? cursor : pcur;
  if (!card) { cursor.style.opacity = 0; pcur.style.left = CUR.x + 'px'; pcur.style.top = CUR.y + 'px'; pcur.style.opacity = CUR.show * (0.55 + CUR.down * 0.45); pcur.style.transform = `scale(${1 - CUR.down * 0.18})`; }
  else { cursor.style.transform = `translate(${CUR.x - 4}px,${CUR.y - 3}px) scale(${1 - CUR.down * 0.12})`; cursor.style.opacity = CUR.show; }
  const u = seg(t, CUR.clickT, CUR.clickT + 0.5);
  ripple.style.left = CUR.x + 'px'; ripple.style.top = CUR.y + 'px';
  ripple.style.opacity = card && u > 0 && u < 1 ? (1 - u) * 0.9 : 0; ripple.style.transform = `scale(${0.3 + eout(u) * 1.1})`;
  void target;
}
function ptr(win, type, wx, wy) {
  const cv = win.document.getElementById('plan'), rc = cv.getBoundingClientRect(), [sx, sy] = win.__rp.W2S(wx, wy);
  cv.dispatchEvent(new win.PointerEvent(type, { clientX: rc.left + sx, clientY: rc.top + sy, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true }));
  return [rc.left + sx, rc.top + sy];
}
const planXY = (win, wx, wy) => { const cv = win.document.getElementById('plan'), rc = cv.getBoundingClientRect(), [sx, sy] = win.__rp.W2S(wx, wy); return [rc.left + sx, rc.top + sy]; };
const elXY = (win, sel) => { const e = win.document.querySelector(sel); if (!e) return [0, 0]; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
// Ein Rechteck im Grundriss aufziehen: Zeiger hinfahren, drücken, ziehen, loslassen, benennen
function drawRect(getWin, t0, a, b, name, dur = 1.0) {
  let from = null, down = false, done = false;
  const rel = t0 + dur * 0.9;
  during(t0, rel, t => {
    if (done) return;
    const win = getWin(), u = seg(t, t0, t0 + dur);
    const pa = planXY(win, a[0], a[1]);
    if (u < 0.28) { from = from || [CUR.x, CUR.y]; const k = eio(u / 0.28); CUR.x = lerp(from[0], pa[0], k); CUR.y = lerp(from[1], pa[1], k); CUR.down = 0; return; }
    if (!down) { down = true; ptr(win, 'pointermove', a[0], a[1]); ptr(win, 'pointerdown', a[0], a[1]); CUR.down = 1; }
    const k = eio(clamp((u - 0.28) / 0.6)), wx = lerp(a[0], b[0], k), wy = lerp(a[1], b[1], k);
    const xy = ptr(win, 'pointermove', wx, wy); CUR.x = xy[0]; CUR.y = xy[1];
  });
  at(rel, () => { done = true; const win = getWin(); ptr(win, 'pointermove', b[0], b[1]); ptr(win, 'pointerup', b[0], b[1]); CUR.down = 0;
    const rs = win.__rp.state.floors[0].rooms, last = rs[rs.length - 1]; if (last) last.name = name; if (Q.has('dbg')) console.warn('rect', name, rs.length);
    win.__rp.renderPlanPanels(); win.__rp.requestPlanDraw(); });
}
function moveCursorTo(getXY, t0, t1) { let from = null; during(t0, t1, t => { from = from || [CUR.x, CUR.y]; const [x, y] = getXY(), k = eio(seg(t, t0, t1)); CUR.x = lerp(from[0], x, k); CUR.y = lerp(from[1], y, k); }); }
function click(t, fn) { at(t, () => { CUR.down = 1; CUR.clickT = t; }); at(t + 0.12, () => { CUR.down = 0; fn?.(); }); }

/* ---------- Spuren für Blende, Balken, Blitz ---------- */
let fadeK = [[0, 1]], barK = [[0, 0]], flashK = [[0, 0]], bgK = [[0, 0]];
const BAR = PORT ? 0 : Math.round((VH - VW / 2.39) / 2);

/* ---------- Gemeinsame Bausteine ---------- */
const EG = [
  ['Küche', [7, 0], [12, 3.5]], ['Lounge', [7, 6], [12, 9]], ['Diele', [4, 3.5], [9, 6]], ['Windfang', [9, 3.5], [12, 6]],
  ['Arbeitszimmer', [0, 6], [4, 9]], ['Hauswirtschaft', [4, 6], [7, 9]],
];
const LOUNGE_POPS = [
  r => ({ id: r.uid(), type: 'sofa', name: 'Sofa', x: 9.5, y: 6.5, rot: 0, color: '#6b7787' }),
  r => ({ id: r.uid(), type: 'teppich', name: 'Teppich', x: 9.5, y: 7.5, rot: 0, color: '#e7cf8a', w: 2.4, d: 1.8 }),
  r => ({ id: r.uid(), type: 'couchtisch', name: 'Couchtisch', x: 9.5, y: 7.6, rot: 0, color: '#c8a27a' }),
  r => ({ id: r.uid(), type: 'sessel', name: 'Sessel', x: 11.3, y: 8.1, rot: Math.PI / 2 * 1.4, color: '#a8754f' }),
  r => ({ id: r.uid(), type: 'lampe', name: 'Stehlampe', x: 7.5, y: 8.5, rot: 0, color: '#f3ead8' }),
  r => ({ id: r.uid(), type: 'pflanze', name: 'Pflanze', x: 11.55, y: 6.45, rot: 0, color: '#c8b8a6' }),
];
const stripLounge = s => { const f = s.floors[0]; f.items = f.items.filter(it => !(it.x > 7 && it.y > 6)); };
// Gehweg durchs Haus (Wohnen → Tür → Diele → Treppe → Galerie), nach Weglänge gleichmäßig abgetastet
const WALK = [[1.4, 4.66], [2.9, 4.66], [4.35, 4.66], [4.95, 4.5], [5.6, 4.3], [7.2, 4.3], [8.3, 4.34], [8.6, 4.85], [8.2, 5.4], [7.5, 5.55]];
const WALK_LUT = (() => { const pts = [], len = [0]; for (let i = 0; i <= 600; i++) { pts.push(spline(WALK, i / 600)); if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); } return { pts, len, L: len[600] }; })();
function walkAt(u) { // u = Anteil der Weglänge
  const { pts, len, L } = WALK_LUT, d = clamp(u) * L; let i = 1; while (i < 600 && len[i] < d) i++;
  const f = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
}
function walkScene(rf, t0, t1, from = 0, to = 1) {
  at(t0 - 0.02, () => { const r = rf(); r.state.activeFloor = 'fEG'; r.T3.whole = false; r.T3.sel = null; r.startWalk(); r.T3.walk.__init = false; });
  during(t0 - 0.02, t1, t => {
    const r = rf(), W2 = r.T3.walk, s = seg(t, t0, t1);
    // Startet schon in Bewegung, wird zum Ende hin ruhig
    const u = lerp(from, to, 0.45 * s + 0.55 * Math.sin(s * Math.PI / 2));
    const p = walkAt(u), q = walkAt(Math.min(1, u + 1.3 / WALK_LUT.L));
    let dx = q[0] - p[0], dz = q[1] - p[1];
    if (Math.hypot(dx, dz) < 1e-4) { dx = -Math.sin(W2.yaw); dz = -Math.cos(W2.yaw); }
    let yaw = Math.atan2(-dx, -dz);
    // Oben an der Treppe schon auf den letzten Stufen Richtung Galerie drehen (nie frontal auf die Außenwand)
    const turnTo = (tx, tz, k) => { if (k <= 0) return; const ty = Math.atan2(-(tx - p[0]), -(tz - p[1])); let d = ty - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += d * k; };
    turnTo(6.0, 6.6, sm(clamp((p[0] - 7.2) / 1.0)) * (1 - sm(seg(u, 0.88, 1))));
    turnTo(5.3, 4.7, sm(seg(u, 0.88, 1)));
    let dy = yaw - (W2.yaw ?? yaw); while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    if (!W2.__init) { W2.__init = true; W2.yaw = yaw; W2.pitch = -0.04; dy = 0; r.T3.camera.position.y = 1.62; W2.vy = 0; W2.ground = true; W2.floor = 0; }
    const climb = p[0] > 5.4 && p[0] < 7.6 && p[1] < 5.0;
    W2.yaw = (W2.yaw ?? yaw) + dy * 0.2; W2.pitch = lerp(W2.pitch || 0, u > 0.86 ? -0.3 : (climb ? 0.1 : -0.04), 0.06);
    r.T3.camera.position.x = p[0]; r.T3.camera.position.z = p[1];
    if (Q.has('dbg') && (t - t0) < 1.0) console.warn('walk', t.toFixed(2), u.toFixed(3), p.map(v => v.toFixed(2)).join(','), r.T3.camera.position.y.toFixed(2), W2.yaw.toFixed(2), W2.pitch.toFixed(2));
    r.setFov(PORT ? 76 : 68);
  });
  at(t1, () => { const r = rf(); if (r.T3.walk.active) r.stopWalk(); });
}

/* ---------- Blaupause als Bogen auf der Bühne ---------- */
const BPIMG = {}, BPT = { op: 0, k: 'eg', s: 1, rx: 0, ry: 0, rz: 0, x: 0, y: 0, wipe: 1, glow: 0 };
const setBP = o => Object.assign(BPT, o);
function applyBP() {
  const w = $('#bpwrap'), sh = $('#bpsheet'), im = $('#bp'); w.style.opacity = BPT.op; if (BPT.op <= 0.001) return;
  const src = BPIMG[BPT.k]; if (src && im.dataset.k !== BPT.k) { im.src = src.url; im.width = src.w; im.height = src.h; im.dataset.k = BPT.k; Object.assign(sh.style, { width: src.w + 'px', height: src.h + 'px', marginLeft: -src.w / 2 + 'px', marginTop: -src.h / 2 + 'px' }); }
  sh.style.transform = `translate(${BPT.x}px,${BPT.y}px) rotateX(${BPT.rx}deg) rotateY(${BPT.ry}deg) rotateZ(${BPT.rz}deg) scale(${BPT.s})`;
  im.style.clipPath = BPT.wipe >= 0.999 ? 'none' : `inset(0 ${(1 - BPT.wipe) * 100}% 0 0)`;
  const sc = $('#bpscan'); sc.style.left = (BPT.wipe * 100) + '%'; sc.style.opacity = BPT.wipe > 0.001 && BPT.wipe < 0.999 ? 1 : 0;
  sh.style.boxShadow = `0 60px 160px rgba(0,0,0,.65), 0 0 ${80 * BPT.glow}px rgba(80,160,255,${0.5 * BPT.glow})`;
}
async function makeBlueprints() {
  const r = R(); loadState(r, { roof: 'flach' }); pump(W(), 3);
  for (const [k, opt, pxm] of [['eg', { floors: 'cur', furn: true, dims: true }, 80], ['all', { floors: 'all', furn: true, dims: true }, 80]]) {
    const cv = r.blueprintCanvas(opt, pxm), url = cv.toDataURL('image/png'), img = new Image(); img.src = url; await img.decode();
    BPIMG[k] = { url, w: cv.width, h: cv.height };
  }
}
const cine = (html, top, t0, t1, cls = '') => cue(text(html, { top }, 'center cine ' + cls), t0, t1, { di: 1.1, dout: 0.7, y: 12, blur: 12 });

/* Wände wachsen aus dem Plan (Draufsicht → Schwenk) */
function riseScene(r, t0, t1, P, L, fovA, fovB) {
  at(t0, () => { CUR.show = 0; setBP({ op: 0 }); setPhone({ op: 0 }); loadState(r(), { roof: 'flach' }); clean(true); r().setMode('3d'); threeReady(r()); r().setWhole(false); r().T3.cut = 0.05; r().build3D(); setCard({ op: 1, s: 1, rx: 0, ry: 0, x: 0, y: 0, rad: 0, blur: 0, br: 1 }); });
  during(t0, t0 + 3.4, t => { const u = eio(seg(t, t0 + 0.3, Math.min(t0 + 3.2, t1 - 0.3))); r().T3.cut = u >= 0.999 ? null : lerp(0.05, 2.75, u); r().build3D(); });
  during(t0, t1, t => camPath(r(), P, L, eio(seg(t, t0, t1)), lerp(fovA, fovB, seg(t, t0, t1))));
}
/* Dachformen im Wechsel */
const ROOFS = [['flach', false, 'anthrazit'], ['sattel', true, 'anthrazit'], ['walm', true, 'ziegel'], ['pult', true, 'anthrazit']];
function roofScene(r, t0, t1, c, rad, h, a0, a1, fov, types = ROOFS) {
  const n = types.length, d = (t1 - t0) / n;
  types.forEach(([roof, rf, tex], i) => {
    at(t0 + i * d, () => { loadState(r(), { roof, roofFloor: rf, roofTex: tex }); if (!i) { r().setMode('3d'); threeReady(r()); } r().setWhole(true); clean(true); setCard({ op: 1, s: 1, rx: 0, ry: 0, x: 0, y: 0, rad: 0, blur: 0, br: 1 }); setBP({ op: 0 }); });
    if (i) flashK.push([t0 + i * d - 0.06, 0], [t0 + i * d, 0.28, eout], [t0 + i * d + 0.3, 0]);
  });
  during(t0, t1, t => { const u = seg(t, t0, t1); orbit(r(), c, lerp(rad, rad * 1.05, u), lerp(h, h * 1.25, sm(u)), lerp(a0, a1, u), fov); });
}
/* Einrichten: Möbel ploppen auf, Böden und Wände wechseln */
function furnishScene(r, t0, t1, P, L, fov) {
  at(t0, () => { loadState(r(), { roof: 'flach' }, stripLounge); clean(true); r().setWhole(false); r().T3.cut = 1.5; r().build3D(); setCard({ op: 1, s: 1, rx: 0, ry: 0, x: 0, y: 0, rad: 0, blur: 0, br: 1 }); setBP({ op: 0 }); });
  during(t0, t1, t => camPath(r(), P, L, sm(seg(t, t0, t1)), fov));
  LOUNGE_POPS.forEach((f, i) => popItem(r, 0, f, t0 + 0.6 + i * 0.3));
  const swap = (t, fn) => at(t, () => { fn(roomOf(r(), 0, 'Lounge')); r().build3D(); });
  const s0 = t0 + 2.9, st = (t1 - 0.6 - s0) / 5;
  swap(s0, x => { x.floor = { tex: 'marmor', color: '#eceae4' }; });
  swap(s0 + st, x => { x.floor = { tex: 'teppich', color: '#6f7d8c' }; });
  swap(s0 + st * 2, x => { x.floor = { tex: 'parkett', color: '#9a6438' }; });
  swap(s0 + st * 3, x => { x.wallSpec = { tex: 'farbe', color: '#cfdccb' }; });
  swap(s0 + st * 4, x => { x.wallSpec = { tex: 'holz', color: '#b27c4c' }; });
}

/* =========================================================
   TRAILER 16:9 – Zielgruppe: Bauherren
   ========================================================= */
function trailer() {
  const r = R;
  bgK = [[0, 1]];
  barK = [[0, BAR]];
  fadeK = [[0, 1], [0.8, 0], [6.4, 0], [6.9, 1], [7.0, 1], [7.6, 0]];
  flashK = [[0, 0]];
  // ---------- 1. Kalte Eröffnung ----------
  cine('Ein Haus baut man meist nur einmal.', '470px', 0.9, 3.4);
  cine('Also plant es, <b>bevor</b> der erste Stein gesetzt wird.', '470px', 3.7, 6.3);

  // ---------- 2. Blaupause zeichnet sich ----------
  at(7.0, () => { setCard({ op: 0 }); setBP({ op: 1, k: 'eg', wipe: 0, glow: 0 }); });
  during(7.0, 13.2, t => { const u = seg(t, 7.0, 13.2);
    setBP({ wipe: eio(seg(t, 7.2, 10.6)), s: lerp(0.5, 0.66, sm(u)), rx: lerp(34, 0, eout(u)), rz: lerp(-7, 0, eout(u)), y: lerp(40, 0, eout(u)), glow: seg(t, 11.8, 13.2) }); });
  cine('Vom ersten Strich …', '150px', 8.0, 10.6, 'small');
  cine('… bis zum fertigen Haus.', '150px', 10.8, 13.0, 'small');
  flashK.push([13.05, 0], [13.2, 1, eout], [13.75, 0]);

  // ---------- 3. Wände wachsen in 3D ----------
  riseScene(r, 13.2, 19.0, [[6, 24, 4.6], [5, 20, 9], [-1, 12, 16], [-5, 7.5, 15]], [[6, 0, 4.5], [6, 0.2, 4.5], [6, 0.8, 4.5], [6.4, 1.1, 4.4]], 40, 46);
  cine('Ein Klick – und aus Linien werden Wände.', '780px', 15.4, 18.5, 'small');
  fadeK.push([18.6, 0], [19.0, 1], [19.15, 1], [19.8, 0]);

  // ---------- 4. Titel über dem fertigen Haus ----------
  at(19.1, () => { loadState(r(), { roof: 'sattel', roofFloor: true, roofTex: 'anthrazit' }); r().setWhole(true); clean(true); });
  during(19.1, 25.0, t => orbit(r(), [6, 3.6, 4.5], lerp(30, 24, sm(seg(t, 19.1, 25))), lerp(9, 5, sm(seg(t, 19.1, 25))), lerp(0.25, 0.95, seg(t, 19.1, 25)), 40));
  const ttl = text(`Raum<span>planer</span>`, { top: '330px' }, 'center mega'); cue(ttl, 20.2, 24.3, { di: 1.4, y: 0, blur: 18, sc: 0.06, track: 0.12 }); ttl.spEnd = -0.045;
  cue(text('Euer Haus in 3D. Bevor es gebaut wird.', { top: '505px' }, 'center sub'), 21.2, 24.3, { di: 1.0 });
  fadeK.push([24.6, 0], [25.0, 1], [25.1, 1], [25.6, 0]);

  // ---------- 5. Grundriss zeichnen ----------
  const G = 25.05;
  at(G, () => {
    loadState(r(), {}, s => { s.floors = [s.floors[0]]; Object.assign(s.floors[0], { rooms: [], openings: [], items: [] }); });
    clean(false); r().setMode('plan'); W().document.querySelector('[data-tool2d="select"]').click();
    setCard({ s: 0.66, rx: 5, ry: -17, x: 270, y: 10, rad: 18 }); CUR.x = 1000; CUR.y = 1180; CUR.show = 1;
  });
  at(G + 0.08, () => { const P = r().P; P.scale = 66; const cv = W().document.getElementById('plan'); P.ox = (cv.clientWidth - 12 * 66) / 2; P.oy = (cv.clientHeight - 9 * 66) / 2 + 10; r().requestPlanDraw(); });
  during(G, G + 9.0, t => { const u = sm(seg(t, G, G + 9)); setCard({ ry: lerp(-17, -9, u), s: lerp(0.66, 0.69, u), x: lerp(270, 245, u) }); });
  moveCursorTo(() => elXY(W(), '[data-tool2d="rect"]'), G + 0.4, G + 1.1); click(G + 1.15, () => W().document.querySelector('[data-tool2d="rect"]').click());
  EG.forEach(([n, a, b], i) => drawRect(W, G + 1.5 + i * 0.95, a, b, n, 0.95));
  at(G + 7.4, () => { const f = r().state.floors[0]; f.rooms.unshift({ id: r().uid(), name: 'Wohnen & Essen', points: [[0, 0], [7, 0], [7, 3.5], [4, 3.5], [4, 6], [0, 6]], floor: null, wallSpec: null }); r().renderPlanPanels(); r().requestPlanDraw(); });
  moveCursorTo(() => elXY(W(), '#go3d'), G + 7.7, G + 8.5); click(G + 8.6);
  cue(caption('01', 'Grundriss<br>zeichnen', 'Raum für Raum, auf den Zentimeter. Mit Türen, Fenstern und Treppen.', null, { left: '110px', top: '330px', width: '520px' }), G + 0.5, G + 8.6, { di: 1.0 });
  fadeK.push([G + 8.7, 0], [G + 9.0, 1], [G + 9.1, 1], [G + 9.5, 0]);

  // ---------- 6. Vom Keller bis zum Dach ----------
  const D = 34.1;
  at(D, () => { CUR.show = 0; });
  roofScene(r, D, D + 8.0, [6, 3.4, 4.5], 24, 4.2, 1.15, 2.05, 40);
  cue(caption('02', 'Vom Keller<br>bis zum Dach', null, ['Stockwerke', 'Keller', 'Treppen', 'Satteldach', 'Walmdach', 'Pultdach']), D + 0.6, D + 7.5);
  fadeK.push([D + 7.8, 0], [D + 8.0, 0.9], [D + 8.3, 0]);

  // ---------- 7. Einrichten ----------
  const E = 42.1;
  furnishScene(r, E, E + 8.4, [[2.5, 6.4, 13.5], [6.5, 5.6, 13.2], [10.5, 5.0, 12.4]], [[7.5, 0.4, 5.5], [9.0, 0.4, 6.4], [9.8, 0.3, 7.0]], 44);
  cue(caption('03', 'Einrichten', 'Möbel stellen, Böden und Wände gestalten. Passt das Sofa? Ihr seht es sofort.'), E + 0.5, E + 7.9);
  fadeK.push([E + 8.2, 0], [E + 8.4, 1], [E + 8.75, 0]);

  // ---------- 8. Begehen ----------
  const B = 50.5;
  at(B - 0.05, () => { loadState(r(), { roof: 'flach' }); r().setWhole(false); r().T3.cut = null; });
  walkScene(r, B, B + 8.6);
  cue(caption('04', 'Durchs Haus gehen', 'Wie fühlt sich die Diele an? Wie hoch ist die Treppe? Erlebt es, bevor es steht.'), B + 0.7, B + 8.0);
  fadeK.push([B + 8.4, 0], [B + 8.6, 1], [B + 9.0, 0]);

  // ---------- 9. Grundstück, Garten, Licht ----------
  const L = 59.1;
  at(L, () => { loadState(r(), { roof: 'sattel', roofFloor: true, roofTex: 'anthrazit' }); r().setWhole(true); });
  during(L, L + 3.2, t => orbit(r(), [6, 1.5, 4.5], lerp(34, 30, seg(t, L, L + 3.2)), lerp(17, 13, seg(t, L, L + 3.2)), lerp(1.3, 0.85, seg(t, L, L + 3.2)), 42));
  at(L + 3.2, () => { loadState(r(), { roof: 'sattel', roofFloor: true, roofTex: 'anthrazit', night: true }); r().setWhole(true); });
  during(L + 3.2, L + 6.6, t => orbit(r(), [6, 2.5, 4.5], lerp(30, 25, seg(t, L + 3.2, L + 6.6)), lerp(9, 6.5, seg(t, L + 3.2, L + 6.6)), lerp(-0.5, -0.15, seg(t, L + 3.2, L + 6.6)), 40));
  flashK.push([L + 3.12, 0], [L + 3.2, 0.35, eout], [L + 3.5, 0]);
  cue(caption('05', 'Grundstück & Licht', 'Garten, Wege, Nachbarschaft – bei Tag und am Abend.'), L + 0.5, L + 6.1);
  fadeK.push([L + 6.3, 0], [L + 6.6, 1], [L + 6.75, 1], [L + 7.2, 0]);

  // ---------- 10. Blaupause exportieren ----------
  const X = 65.8;
  at(X, () => { setCard({ op: 0 }); setBP({ op: 1, k: 'all', wipe: 1, glow: 0 }); });
  during(X, X + 6.6, t => { const u = seg(t, X, X + 6.6);
    setBP({ s: lerp(0.38, 0.44, sm(u)), rx: lerp(52, 16, eout5(seg(t, X, X + 2.2))), ry: lerp(-14, -6, sm(u)), rz: lerp(-10, -3, eout5(seg(t, X, X + 2.2))), x: lerp(420, 300, sm(u)), y: lerp(260, 40, eout5(seg(t, X, X + 2.2))), glow: 0.4 * sm(seg(t, X + 1.5, X + 3)) }); });
  cue(caption('06', 'Blaupause<br>exportieren', 'Euer Plan zum Mitnehmen – fürs Gespräch mit Architekt, Bauträger und Handwerkern.', null, { left: '110px', top: '330px', width: '560px' }), X + 0.6, X + 6.1);
  fadeK.push([X + 6.3, 0], [X + 6.6, 1], [X + 6.7, 1], [X + 7.1, 0]);

  // ---------- 11. Überall ----------
  const U = 72.45;
  at(U, () => {
    setBP({ op: 0 }); loadState(r(), { roof: 'sattel', roofFloor: true }); clean(false); r().setWhole(true); r().build3D();
    setCard({ op: 1, s: 0.56, rx: 4, ry: 16, x: -300, y: 30, rad: 18, blur: 0, br: 1 }); setPhone({ op: 1, s: 0.86, x: 560, y: 30, ry: -16, rx: 3 });
    loadState(R2(), { roof: 'sattel', roofFloor: true }); R2().setMode('3d'); threeReady(R2()); R2().setWhole(true); papp.contentWindow.document.body.classList.remove('vclean');
  });
  during(U, U + 6.0, t => { const u = seg(t, U, U + 6);
    setCard({ ry: lerp(16, 10, sm(u)), x: lerp(-300, -290, u) }); setPhone({ ry: lerp(-16, -9, sm(u)) });
    orbit(r(), [6, 2.6, 4.5], 26, 9, lerp(0.4, 0.9, u), 42); orbit(R2(), [6, 2.8, 4.5], 34, 12, lerp(0.9, 0.4, u), 46); });
  at(U + 6.0, () => setPhone({ op: 0 }));
  cue(text('<span class="chips" style="justify-content:center;display:flex;gap:14px"><b>Kostenlos</b><b>Ohne Anmeldung</b><b>Eure Daten bleiben bei euch</b></span>', { bottom: '165px' }, 'center'), U + 0.8, U + 5.6);
  cine('Am Rechner, am Tablet und am Handy.', '160px', U + 0.3, U + 5.6, 'small');
  fadeK.push([U + 5.7, 0], [U + 6.1, 1], [U + 6.2, 1], [U + 7.0, 0]);

  // ---------- 12. Abspann ----------
  const A = U + 6.1;
  at(A, () => { setCard({ op: 1, s: 1.04, rx: 0, ry: 0, x: 0, y: 0, rad: 0, blur: 5, br: 0.4 }); clean(true); loadState(r(), { roof: 'sattel', roofFloor: true, night: true }); r().setWhole(true); });
  during(A, A + 8, t => orbit(r(), [6, 2.4, 4.5], 30, 9, lerp(0.3, 0.75, seg(t, A, A + 8)), 40));
  endCard(A + 0.5);
  fadeK.push([A + 7.0, 0], [A + 8.0, 1]);
  return A + 8.0;
}

/* ---------- Abspann ---------- */
function endCard(t0) {
  const y0 = PORT ? 280 : 250;
  const lg = text(`<span class="applogo">${APP_ICON}<span class="mega" style="font-size:${PORT ? 62 : 120}px">Raum<span>planer</span></span></span>`, { top: y0 + 'px' }, 'center'); if (PORT) { lg.el.querySelector('svg').style.width = '70px'; lg.el.querySelector('svg').style.height = '70px'; lg.el.querySelector('.applogo').style.gap = '14px'; } cue(lg, t0, 999, { di: 1.2, blur: 16, sc: 0.06 });
  cue(text('Erst planen. Dann bauen.', { top: (y0 + (PORT ? 105 : 175)) + 'px' }, 'center cine' + (PORT ? ' small' : '')), t0 + 0.8, 999, { di: 1.1, y: 12, blur: 12 });
  cue(text(`<span class="url" style="${PORT ? 'font-size:22px' : ''}">designstraub.github.io/raumplaner</span>`, { top: (y0 + (PORT ? 175 : 265)) + 'px' }, 'center'), t0 + 1.5, 999);
  cue(text(`${heartSVG(PORT ? 44 : 54)}<div class="eyebrow" style="margin-top:14px;font-size:${PORT ? 13 : 15}px">OneHumanity Labs</div>`, { top: (y0 + (PORT ? 260 : 360)) + 'px' }, 'center'), t0 + 2.2, 999, { di: 1.2 });
}

/* =========================================================
   SHORT 9:16
   ========================================================= */
function short() {
  const r = R;
  bgK = [[0, 1]];
  fadeK = [[0, 1], [0.4, 0]];
  flashK = [[0, 0]];
  const capS = (title, t0, t1, chips = null, top = '70px') => { const c = caption('', title, null, chips, { left: '40px', right: '40px', top }); c.el.querySelector('.ti').style.fontSize = '44px'; return cue(c, t0, t1); };
  const UI = { op: 1, s: 0.8, rx: 0, ry: 0, x: 0, y: 34, rad: 26, blur: 0, br: 1 }; // App als Handy-Bildschirm, Platz für Titel darüber
  const tap = (sel, t0, t1, fn) => { moveCursorTo(() => elXY(W(), sel), t0, t1); click(t1 + 0.05, fn || (() => W().document.querySelector(sel)?.click())); };

  // 1) Hook: fertiges Haus am Abend
  at(0, () => { setCard({ op: 1, s: 1, rad: 0 }); clean(true); loadState(r(), { roof: 'sattel', roofFloor: true, night: true }); r().setMode('3d'); threeReady(r()); r().setWhole(true); });
  during(0, 3.1, t => orbit(r(), [6, 2.5, 4.5], lerp(36, 31, sm(seg(t, 0, 3.1))), lerp(12, 9, seg(t, 0, 3.1)), lerp(-0.6, -0.3, seg(t, 0, 3.1)), 62));
  cue(text('Ihr baut?', { top: '200px' }, 'center mega'), 0.15, 2.7, { di: 0.6, blur: 14, sc: 0.08 });
  cue(text('Plant erst hier.', { top: '305px', color: '#2997ff', fontSize: '64px' }, 'center mega'), 0.8, 2.7, { di: 0.6, blur: 14, sc: 0.08 });
  fadeK.push([2.85, 0], [3.05, 1], [3.1, 1], [3.35, 0]);

  // 2) Grundriss am Handy zeichnen → ein Tipp auf 3D
  const G = 3.1;
  at(G, () => {
    loadState(r(), {}, s => { s.floors = [s.floors[0]]; Object.assign(s.floors[0], { rooms: [], openings: [], items: [] }); });
    clean(false); r().setMode('plan'); setCard(UI); CUR.card = true; CUR.x = 300; CUR.y = 980; CUR.show = 1;
  });
  at(G + 0.06, () => { const P = r().P, cv = W().document.getElementById('plan'); P.scale = 40; P.ox = (cv.clientWidth - 12 * 40) / 2; P.oy = (cv.clientHeight - 9 * 40) / 2 - 30; r().requestPlanDraw(); });
  tap('#m-draw', G + 0.15, G + 0.55);
  tap('[data-mtool="rect"]', G + 0.7, G + 1.0);
  EG.slice(0, 4).forEach(([n, a, b], i) => drawRect(W, G + 1.15 + i * 0.62, a, b, n, 0.62));
  at(G + 3.7, () => { const f = r().state.floors[0], add = (name, points) => f.rooms.push({ id: r().uid(), name, points, floor: null, wallSpec: null });
    add('Wohnen & Essen', [[0, 0], [7, 0], [7, 3.5], [4, 3.5], [4, 6], [0, 6]]); add('Arbeitszimmer', [[0, 6], [4, 6], [4, 9], [0, 9]]); add('Hauswirtschaft', [[4, 6], [7, 6], [7, 9], [4, 9]]);
    r().renderPlanPanels(); r().requestPlanDraw(); });
  tap('#m-go3d', G + 3.8, G + 4.3, () => {});
  capS('Grundriss zeichnen', G + 0.2, G + 4.4, null, '22px');
  flashK.push([G + 4.4, 0], [G + 4.5, 1, eout], [G + 4.95, 0]);

  // 3) … zu 3D: Wände wachsen
  const Z = G + 4.5;
  at(Z, () => { CUR.show = 0; CUR.card = false; });
  riseScene(r, Z, Z + 2.6, [[6, 34, 4.6], [4, 27, 13], [-2, 17, 23]], [[6, 0, 4.5], [6, 0.4, 4.5], [6, 0.8, 4.5]], 56, 62);
  capS('Ein Tipp: 3D', Z + 0.4, Z + 2.4);
  fadeK.push([Z + 2.4, 0], [Z + 2.6, 0.9], [Z + 2.85, 0]);

  // 4) Dachformen
  const D = Z + 2.6;
  roofScene(r, D, D + 3.0, [6, 3.4, 4.5], 30, 8, 0.15, 0.7, 60, [ROOFS[1], ROOFS[2], ROOFS[0]]);
  capS('Jede Dachform', D + 0.2, D + 2.8, ['Satteldach', 'Walmdach', 'Flachdach']);
  fadeK.push([D + 2.8, 0], [D + 3.0, 0.9], [D + 3.25, 0]);

  // 5) Einrichten
  const E = D + 3.0;
  furnishScene(r, E, E + 4.2, [[8.0, 9.5, 17.5], [10.5, 8.5, 16.5]], [[9.2, 0.3, 6.6], [9.6, 0.3, 7.0]], 62);
  capS('Einrichten', E + 0.3, E + 3.9, ['Möbel', 'Böden', 'Farben']);
  fadeK.push([E + 4.0, 0], [E + 4.2, 1], [E + 4.45, 0]);

  // 6) Begehen
  const B = E + 4.2;
  at(B - 0.05, () => { loadState(r(), { roof: 'flach' }); r().setWhole(false); r().T3.cut = null; });
  walkScene(r, B, B + 4.0, 0.3, 1);
  capS('Durchlaufen –<br>bevor es steht', B + 0.3, B + 3.7);
  fadeK.push([B + 3.8, 0], [B + 4.0, 1], [B + 4.1, 1], [B + 4.35, 0]);

  // 7) Blaupause: Menü → Blaupause exportieren → Dialog mit Vorschau
  const X = B + 4.05;
  at(X, () => { setBP({ op: 0 }); loadState(r(), { roof: 'sattel', roofFloor: true }); clean(false); r().setMode('3d'); r().setWhole(true); setCard(UI); CUR.card = true; CUR.x = 300; CUR.y = 700; CUR.show = 1; });
  during(X, X + 3.0, t => orbit(r(), [6, 2.6, 4.5], 40, 14, lerp(0.35, 0.6, seg(t, X, X + 3)), 58));
  tap('#btn-menu', X + 0.15, X + 0.5);
  tap('#m-blueprint', X + 0.65, X + 1.0);
  moveCursorTo(() => elXY(W(), '#bp-save'), X + 1.6, X + 2.1); click(X + 2.15);
  capS('Als Blaupause<br>exportieren', X + 0.2, X + 2.8, null, '10px');
  flashK.push([X + 2.75, 0], [X + 2.9, 0.8, eout], [X + 3.3, 0]);
  // … und als Bogen auf die Bühne
  const S = X + 2.9;
  at(S, () => { const d = W().document.getElementById('bp-dlg'); try { d.close(); } catch {} CUR.show = 0; CUR.card = false; setCard({ op: 0 }); setBP({ op: 1, k: 'all', wipe: 1, glow: 0 }); });
  during(S, S + 1.9, t => { setBP({ s: lerp(0.17, 0.2, sm(seg(t, S, S + 1.9))), rx: lerp(50, 14, eout5(seg(t, S, S + 1.4))), rz: lerp(-12, -4, eout5(seg(t, S, S + 1.4))), y: lerp(220, 60, eout5(seg(t, S, S + 1.4))), glow: 0.4 * sm(seg(t, S + 0.6, S + 1.6)) }); });
  cue(text('Für Architekt und Bauträger.', { top: '230px' }, 'center cine small'), S + 0.2, S + 1.7, { di: 0.7, y: 10, blur: 10 });
  fadeK.push([S + 1.7, 0], [S + 1.9, 1], [S + 2.0, 1], [S + 2.3, 0]);

  // 8) Abspann
  const A = S + 1.95;
  at(A, () => { setBP({ op: 0 }); setCard({ op: 1, s: 1.04, rx: 0, ry: 0, x: 0, y: 0, rad: 0, blur: 4, br: 0.4 }); clean(true); loadState(r(), { roof: 'sattel', roofFloor: true, night: true }); r().setWhole(true); });
  during(A, A + 5.2, t => orbit(r(), [6, 2.5, 4.5], 32, 10, lerp(0.3, 0.55, seg(t, A, A + 5.2)), 60));
  endCard(A + 0.2);
  cue(text('<span class="pill" style="font-size:16px;padding:10px 18px">Kostenlos · ohne Anmeldung · auch am Handy</span>', { top: '760px' }, 'center'), A + 1.6, 999);
  fadeK.push([A + 4.5, 0], [A + 5.2, 1]);
  window.SHORT_T = { G, Z, D, E, B, X, S, A };
  return A + 5.2;
}

/* ---------- Ablauf ---------- */
let DURATION = 0, fadeF, barF, flashF, bgF;
async function setup() {
  const jobs = [bootApp(app, AW, AH), bootApp(papp, 390, 844)];
  await Promise.all(jobs);
  for (const f of [app, papp]) { const win = f.contentWindow; pump(win, 4); win.__rp.state = win.buildDemoState({}); win.__rp.setMode('3d'); threeReady(win.__rp); pump(win, 30); }
  await makeBlueprints();
  DURATION = MODE === 'short' ? short() : trailer();
  EV.sort((a, b) => a.t - b.t);
  fadeF = track(fadeK); barF = track(barK); flashF = track(flashK); bgF = track(bgK);
  setCard({ op: 0 }); applyCard(); applyPhone(); applyBP();
  window.DURATION = DURATION; window.FRAMES = Math.round(DURATION * FPS);
  window.stageReady = true;
}
let lastT = -1;
window.__frame = i => {
  const t = i / FPS;
  while (evI < EV.length && EV[evI].t <= t) { try { EV[evI].fn(); } catch (e) { console.error('Ereignis', EV[evI].t, e); } evI++; }
  for (const d of DUR) if (t >= d.a && t < d.b) { try { d.fn(t); } catch (e) { console.error('Spur', d.a, e); } }
  try { grade(R()); grade(R2()); } catch {}
  drawPops(t); drawTexts(t); drawCursor(t);
  applyCard(); applyPhone(); applyBP();
  $('#fade').style.opacity = fadeF(t); $('#flash').style.opacity = flashF(t);
  const bh = barF(t); $('#bar-t').style.height = bh + 'px'; $('#bar-b').style.height = bh + 'px';
  $('#bg').style.opacity = bgF(t); $('#stars').style.transform = `scale(${1 + t * 0.004})`;
  GRAIN.x.drawImage(GRAIN.out[i % GRAIN.out.length], 0, 0);
  window.__vt.step(1000 / FPS);
  lastT = t;
  return t;
};
setup().catch(e => { console.error(e); window.stageError = String(e && e.stack || e); });
