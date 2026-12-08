/* Raumplaner – langes Tutorial (nur Englisch), 16:9.
   Bühne 1280×720, gerendert mit Faktor 1,5 → 1920×1080 (die App-Oberfläche bleibt so auf YouTube lesbar).
   Alle Zeiten folgen der Sprachaufnahme audio/vo/vo-long-en.mp3: VA = Satzanfänge darin (aus den Pausen ermittelt),
   die Stimme startet im Video bei LV.OFF. Läuft vor director.js; nutzt dessen Helfer erst beim Aufruf von longVideo(). */
'use strict';
const LV = { OFF: 0.5, VO: 221.13, TAIL: 4.2 };
const VA = {
  p0: 0.0, watch: 1.77, in3d: 4.38, roof: 5.52, furn: 6.41, bp: 7.99,
  p1: 10.65, free: 12.01, browser: 12.92, account: 14.64,
  p2: 16.45, ov1: 20.06, ov2: 21.53, ov3: 23.4, ov4: 25.38, ov5: 29.0, ov6: 31.92, ov7: 33.76, ov8: 35.08, ov9: 36.56,
  p3: 39.05, open: 40.48, tpl: 42.26, like: 43.84, scratch: 46.37, begin: 49.38,
  p4: 54.48, drag: 56.37, poly: 59.62, snap: 63.88, names: 65.56, two: 69.2, remove: 71.37, thick: 73.48,
  p5: 77.12, add: 80.65, choose: 85.49, glazing: 87.86, shutters: 90.27, passage: 93.16, fit: 99.24,
  p6: 102.98, level: 106.22, copy: 107.69, empty: 109.38, ghost: 111.3, stairs: 115.23, cellar: 119.71,
  p7: 123.63, gable: 124.95, hip: 125.64, lean: 126.15, sw: 127.71, pitch: 129.02, ridge: 130.19, tiles: 131.73, green: 133.51, solar: 134.18, attic: 136.84, attic2: 139.07, balcony: 143.19, warn: 148.64, warn2: 151.91,
  p8: 155.13, catalog: 156.38, sofa: 157.72, table: 158.9, bed: 159.83, move: 160.71, rotate: 161.58, fits: 162.74, floors: 165.25,
  p9: 168.17, walkm: 169.89, hall: 173.3, living: 174.44, balc: 175.79, feel: 177.78,
  p10: 181.83, plot: 182.8, size: 184.44, path: 185.84, terrace: 187.75, trees: 188.8, raised: 190.59, shed: 191.83, day: 193.48, evening: 195.48,
  p11: 197.5, export: 198.61, shop: 201.39, save: 203.53, device: 206.27, works: 208.62,
  p12: 210.38, nosign: 212.67, link: 214.46, tell: 216.03, next: 217.71,
};
const LCH = [['01', 'Getting started', 'p3'], ['02', 'Draw the floor plan', 'p4'], ['03', 'Doors & windows', 'p5'], ['04', 'Levels, stairs & basement', 'p6'],
  ['05', 'Roof & balcony', 'p7'], ['06', 'Furnish', 'p8'], ['07', 'Walk through', 'p9'], ['08', 'Plot & garden', 'p10'], ['09', 'Take it with you', 'p11']];
const LCSS = `
body.long #cursor{width:24px;height:24px}
body.long .lg-call span{display:inline-block;font:600 17px/1 -apple-system,BlinkMacSystemFont,sans-serif;padding:11px 20px;border-radius:999px;background:rgba(22,22,24,.86);color:#fff;box-shadow:0 10px 34px rgba(0,0,0,.28);letter-spacing:.005em}
body.long .lg-call span i{font-style:normal;color:#64b5ff;margin-right:8px}
body.long .lg-chap .no{font:600 15px/1 -apple-system,sans-serif;letter-spacing:.34em;color:#64b5ff}
body.long .lg-chap .ti{font:700 56px/1.05 -apple-system,"SF Pro Display",sans-serif;letter-spacing:-.035em;margin-top:14px;color:#fff}
body.long .mega{font-size:118px}
body.long .lg-sub{font:400 25px/1.3 -apple-system,sans-serif;color:rgba(245,245,247,.9)}
body.long .lg-chips{display:flex;justify-content:center;gap:12px}
body.long .lg-chips b{font:500 19px/1 -apple-system,sans-serif;padding:11px 18px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);opacity:0}
body.long .lg-ov1 .k{font:600 15px/1 -apple-system,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#64b5ff;margin-bottom:12px}
body.long .lg-ov1 .w{font:700 46px/1.1 -apple-system,"SF Pro Display",sans-serif;letter-spacing:-.02em;color:#fff;text-shadow:0 2px 24px rgba(0,0,0,.55);min-height:52px}
body.long .lg-ov{left:300px;width:680px}
body.long .lg-ov h2{font:700 44px/1 -apple-system,"SF Pro Display",sans-serif;letter-spacing:-.03em;margin:0 0 26px;color:#fff}
body.long .lg-ov .row{display:flex;align-items:baseline;gap:22px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.1);opacity:0;transition:none}
body.long .lg-ov .row .n{font:600 15px/1 -apple-system,sans-serif;letter-spacing:.2em;color:#64b5ff;width:34px}
body.long .lg-ov .row .tt{font:600 25px/1.1 -apple-system,sans-serif;color:#fff;flex:1}
body.long .lg-ov .row .m{font:500 18px/1 ui-monospace,"SF Mono",monospace;color:rgba(255,255,255,.6)}
body.long .lg-end .lg-url{font:500 26px/1 -apple-system,sans-serif;color:#fff}
body.long .lg-end .lg-q{font:500 22px/1.3 -apple-system,sans-serif;color:rgba(255,255,255,.88)}
`;
const LT = k => VA[k] + LV.OFF;
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
window.LONG_CHAPTERS = () => [['Intro', 0], ['What’s in this video', LT('p2')], ...LCH.map(c => [c[1], LT(c[2])]), ['Outro', LT('p12')]];

function longVideo() {
  const r = R, doc = () => W().document, tr = s => (W().tr ? W().tr(s) : s);
  document.body.classList.add('long');
  const st = document.createElement('style'); st.textContent = LCSS; document.head.append(st);
  { const s2 = doc().createElement('style'); s2.textContent = 'html body.showtoast:not(.vclean) #toast{display:block!important}'; doc().head.append(s2); } // Meldungen der App nur, wo sie etwas erklären (toastOn)
  $('#grain').style.display = 'none'; $('#vign').style.display = 'none'; $('#stars').style.opacity = 0.35;
  $('#bg').style.background = 'radial-gradient(120% 90% at 50% 40%,#1c1c1e 0%,#0a0a0b 55%,#000 100%)';
  bgK = [[0, 1]]; fadeK = [[0, 1], [0.35, 0]]; flashK = [[0, 0]];
  window.CLICKS = []; const CFADE = []; window.LONG_CUES = { chap: [], flash: [] };

  /* ---------- Bausteine ---------- */
  const UI = { op: 1, s: 1, rx: 0, ry: 0, x: 0, y: 0, rad: 0, blur: 0, br: 1 };
  const $a = sel => doc().querySelector(sel);
  const xyOf = q => { const e = typeof q === 'function' ? q() : $a(q); if (!e) return null; if (Array.isArray(e)) return e; const b = e.getBoundingClientRect(); if (!b.width) return null; return [b.left + b.width / 2, b.top + b.height / 2]; };
  const moveTo = (getXY, t0, t1) => { let from = null; during(t0, t1, t => { const p = getXY(); if (!p) return; from = from || [CUR.x, CUR.y]; const k = eio(seg(t, t0, t1)); CUR.x = lerp(from[0], p[0], k); CUR.y = lerp(from[1], p[1], k); }); };
  const press = (t, fn) => { window.CLICKS.push(t); click(t, fn); };
  // Zeiger zu einem Element, dann klicken (fn statt echtem Klick möglich)
  const tap = (q, t, fn, mv = 0.5) => { moveTo(() => xyOf(q), t - mv, t); press(t, fn || (() => { const e = typeof q === 'function' ? q() : $a(q); e?.click(); })); };
  const hover = (q, t0, t1) => moveTo(() => xyOf(q), t0, t1);
  const setVal = (sel, v, ev = 'change') => { const e = $a(sel); if (!e) { console.warn('fehlt', sel); return; } e.value = v; e.dispatchEvent(new (W().Event)(ev, { bubbles: true })); };
  const byText = (sel, txt) => () => [...doc().querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(txt));
  const callout = (html, t0, t1) => cue(text(`<span>${html}</span>`, { bottom: '92px' }, 'center lg-call'), t0, t1, { di: 0.35, dout: 0.3, y: 10, blur: 4 });
  const uiShot = (t0, fn) => at(t0, () => { setBP({ op: 0 }); setPhone({ op: 0 }); setCard({ ...UI }); clean(false); CUR.card = true; FX.aperture = 0; fn?.(); });
  const cleanShot = (t0, fn) => at(t0, () => { setBP({ op: 0 }); setPhone({ op: 0 }); setCard({ ...UI }); clean(true); CUR.show = 0; fn?.(); });
  const plan = () => doc().getElementById('plan');
  const fitPlanTo = (x0, y0, x1, y1, pad = 70) => { const P = r().P, cv = plan(), w = cv.clientWidth, h = cv.clientHeight, s = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0)); P.scale = s; P.ox = (w - (x1 - x0) * s) / 2 - x0 * s; P.oy = (h - (y1 - y0) * s) / 2 - y0 * s; r().requestPlanDraw(); };
  const pXY = (x, y) => () => planXY(W(), x, y);
  // Rechteck im Plan ziehen (Räume, Balkon, Terrasse …): hinfahren, drücken, ziehen, loslassen
  function dragPlan(t0, a, b, dur, after) {
    let from = null, down = false, done = false; const rel = t0 + dur * 0.92;
    during(t0, rel, t => {
      if (done) return; const win = W(), u = seg(t, t0, t0 + dur), pa = planXY(win, a[0], a[1]);
      if (u < 0.3) { from = from || [CUR.x, CUR.y]; const k = eio(u / 0.3); CUR.x = lerp(from[0], pa[0], k); CUR.y = lerp(from[1], pa[1], k); CUR.down = 0; return; }
      if (!down) { down = true; ptr(win, 'pointermove', a[0], a[1]); ptr(win, 'pointerdown', a[0], a[1]); CUR.down = 1; window.CLICKS.push(t); }
      const k = eio(clamp((u - 0.3) / 0.6)), xy = ptr(win, 'pointermove', lerp(a[0], b[0], k), lerp(a[1], b[1], k)); CUR.x = xy[0]; CUR.y = xy[1];
    });
    at(rel, () => { done = true; const win = W(); ptr(win, 'pointermove', b[0], b[1]); ptr(win, 'pointerup', b[0], b[1]); CUR.down = 0; after?.(); });
  }
  // Ein Punkt im Plan antippen (Vieleck-Ecken, Raum wählen)
  function tapPlan(t, x, y, mv = 0.45) { moveTo(pXY(x, y), t - mv, t); at(t, () => { const win = W(); ptr(win, 'pointermove', x, y); ptr(win, 'pointerdown', x, y); CUR.down = 1; CUR.clickT = t; window.CLICKS.push(t); }); at(t + 0.1, () => { ptr(W(), 'pointerup', x, y); CUR.down = 0; }); }
  const lastRoom = (fi = 0) => r().state.floors[fi].rooms.at(-1);
  const nameLast = (name, fi) => () => { const x = lastRoom(fi); if (x) x.name = tr(name); r().renderPlanPanels(); r().requestPlanDraw(); };
  // 3D-Punkt → Bildschirm (App-Koordinaten)
  function w2s(p) { const T3 = r().T3, v = T3.camera.position.clone().set(p[0], p[1], p[2]).project(T3.camera), b = T3.renderer.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }
  const camK = (P, L, fov) => (t0, t1, ease = sm) => during(t0, t1, t => camPath(r(), P, L, ease(seg(t, t0, t1)), fov));
  // Kapitel-Zwischentitel: App kurz unscharf, Nummer + Titel
  function chapterCard(i, t0) {
    const [no, title] = LCH[i];
    during(t0, t0 + 1.75, t => { const k = 1 - sm(seg(t, t0 + 1.0, t0 + 1.7)); setCard({ blur: 12 * k, br: 1 - 0.62 * k }); });
    cue(text(`<div class="no">CHAPTER ${no}</div><div class="ti">${title}</div>`, { top: '292px' }, 'center lg-chap'), t0 + 0.02, t0 + 1.1, { di: 0.45, dout: 0.45, y: 14, blur: 8 });
    at(t0, () => { CUR.show = 0; }); at(t0 + 1.35, () => { CUR.show = 1; });
    CFADE.push([t0 - 0.16, 0], [t0, 0.7], [t0 + 0.25, 0]); window.LONG_CUES.chap.push(t0);
  }
  const toastOn = (t0, t1) => { at(t0, () => doc().body.classList.add('showtoast')); at(t1, () => doc().body.classList.remove('showtoast')); };
  const flashCut = t => (window.LONG_CUES.flash.push(t), flashK.push([t - 0.05, 0], [t, 0.3, eout], [t + 0.3, 0]));

  /* ---------- Zustände ---------- */
  // Vorzeigehaus aufräumen: keine Pflanze in Türschwüngen (Diele 4.4/5.6, Lounge 4.5/6.6)
  const tidy = s => { s.floors[0].items = s.floors[0].items.filter(it => !(it.type === 'pflanze' && ((Math.abs(it.x - 4.4) < 0.05 && Math.abs(it.y - 5.6) < 0.05) || (Math.abs(it.x - 4.5) < 0.05 && Math.abs(it.y - 6.6) < 0.05)))); return s; };
  // Möbel im Dachgeschoss, die bei Sattel/Walm/Pult (beide Firstrichtungen, ab 30°) durchs Dach stoßen würden, gar nicht erst zeigen
  function roofSafe(rr) {
    const st = rr.state, rf = st.floors.find(f => f.roof); if (!rf) return;
    const R0 = st.world.roof, keep = { type: R0.type, turn: R0.turn, pitch: R0.pitch };
    rf.items = rf.items.filter(it => { for (const type of ['sattel', 'walm', 'pult']) for (const turn of [false, true]) { R0.type = type; R0.turn = turn; R0.pitch = Math.min(keep.pitch, 30); if (rr.itemRoofClash(it, rf)) return false; } return true; });
    Object.assign(R0, keep);
  }
  const GARDEN = () => [
    { type: 'terrace', x: 8.0, y: 10.7, w: 6.0, d: 3.0, mat: 'holz' },
    { type: 'tree', x: -5.5, y: 13.5, mat: 'obst' }, { type: 'tree', x: 18.5, y: 14.5, mat: 'laub' }, { type: 'tree', x: -6, y: -4.5, mat: 'nadel' },
    { type: 'pond', x: 1.0, y: 13.6, w: 3.2, d: 2.0 },
    { type: 'raised', x: 16.5, y: 9.6, w: 2.4, d: 1.0 }, { type: 'raised', x: 16.5, y: 11.4, w: 2.4, d: 1.0 },
    { type: 'shed', x: -5.0, y: 5.5, w: 3.0, d: 2.5, rot: Math.PI / 2, mat: 'grau', roof: 'pult', rmat: 'pappe' },
    { type: 'path', pts: [[20.5, 4.75], [12.3, 4.75]], width: 1.4, mat: 'platten' },
  ];
  const withGarden = (s, list = GARDEN()) => { s.garden = list.map(g => r().normGarden(g)).filter(Boolean); s.world.access = { on: false, side: 'e', pos: 0.5 }; return s; };
  const demo = (o = {}, then) => { const s = loadState(r(), { roof: 'sattel', roofFloor: true, roofTex: 'anthrazit', ...o }, s => { tidy(s); then?.(s); }); roofSafe(r()); r().build3D(); return s; };
  const go3D = () => { r().setMode('3d'); threeReady(r()); };

  // Vorschaubild (YouTube-Thumbnail): eingerichtetes Erdgeschoss im Schnitt, Abendlicht, große Schrift links
  const TH = { pos: [-4.5, 12.0, 19.5], look: [2.0, 0.3, 5.0], fov: 37 };
  if (Q.has('thumb')) {
    fadeK = [[0, 0]]; $('#stars').style.opacity = 0;
    cleanShot(0, () => { LOOK = 'golden'; SUN = [30, 8.5, -22]; demo(); go3D(); r().setWhole(false); r().state.activeFloor = 'fEG'; r().T3.cut = 1.5; r().build3D(); setCard({ br: 1.05 }); Object.assign(FX, { focus: [7, 0.8, 5], aperture: 0.00012 }); });
    during(0, 2, () => cam(r(), TH.pos, TH.look, TH.fov));
    const sh = document.createElement('div'); sh.style.cssText = 'position:absolute;inset:0;z-index:5;pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.78) 0%,rgba(0,0,0,.55) 34%,rgba(0,0,0,0) 58%)'; $('#bar-b').after(sh);
    const tx = document.createElement('div'); tx.className = 'lg-thumb';
    tx.innerHTML = `<div class="k">Free · Full tutorial</div><div class="h">Plan your<br>home <em>in 3D</em></div><div class="s">From floor plan to walk-through</div>`;
    $('#bar-b').after(tx);
    const s3 = document.createElement('style'); s3.textContent = `
      .lg-thumb{position:absolute;left:64px;top:190px;width:600px;z-index:6;color:#fff;font-family:-apple-system,"SF Pro Display",sans-serif}
      .lg-thumb .k{display:inline-block;font:700 20px/1 -apple-system,sans-serif;letter-spacing:.16em;text-transform:uppercase;background:#0a84ff;padding:11px 16px;border-radius:10px;box-shadow:0 8px 30px rgba(10,132,255,.45)}
      .lg-thumb .h{font-weight:800;font-size:96px;line-height:.98;letter-spacing:-.045em;margin-top:26px;text-shadow:0 4px 34px rgba(0,0,0,.6)}
      .lg-thumb .h em{font-style:normal;color:#ffcf6b}
      .lg-thumb .s{font:500 30px/1.25 -apple-system,sans-serif;margin-top:24px;color:rgba(255,255,255,.92);text-shadow:0 2px 18px rgba(0,0,0,.6)}`;
    document.head.append(s3);
    return 2;
  }

  /* =================== EINLEITUNG =================== */
  // a) Striche im Plan (Fenster leicht gekippt)
  const t0 = LT('p0');
  at(t0, () => { LOOK = 'golden'; SUN = [30, 8.5, -22]; loadState(r(), {}, s => { s.floors = [s.floors[0]]; Object.assign(s.floors[0], { rooms: [], openings: [], items: [] }); });
    clean(false); r().setMode('plan'); setCard({ ...UI, s: 0.9, rx: 6, ry: -11, x: 24, y: 4, rad: 14 }); CUR.card = true; CUR.x = 820; CUR.y = 560; CUR.show = 1; $a('[data-tool2d="rect"]')?.click(); });
  at(t0 + 0.04, () => fitPlanTo(0, 0, 12, 9, 60));
  during(t0, LT('watch') + 0.1, t => setCard({ ry: lerp(-11, -6, sm(seg(t, t0, LT('watch')))) }));
  [['Küche', [7, 0], [12, 3.5]], ['Lounge', [4, 6], [12, 9]], ['Arbeitszimmer', [0, 6], [4, 9]]].forEach(([n, a, b], i) => dragPlan(t0 + 0.15 + i * 0.55, a, b, 0.55, nameLast(n)));
  // b) Wände wachsen
  flashCut(LT('watch'));
  riseScene(r, LT('watch'), LT('roof'), [[6, 24, 4.6], [5, 20, 9], [-1, 12, 16], [-5, 7.5, 15]], [[6, 0, 4.5], [6, 0.2, 4.5], [6, 0.8, 4.5], [6.4, 1.1, 4.4]], 40, 46);
  // c) mit Dach (Abendsonne)
  flashCut(LT('roof'));
  cleanShot(LT('roof'), () => { demo(); go3D(); r().setWhole(true); Object.assign(FX, { focus: [6, 3, 4.5], aperture: 0.0003 }); });
  during(LT('roof'), LT('furn'), t => orbit(r(), [6, 3.2, 4.5], 27, 6.5, lerp(0.55, 0.75, seg(t, LT('roof'), LT('furn'))), 38));
  // d) Möbel ploppen
  const tF = LT('furn'), tG = (LT('furn') + LT('bp')) / 2;
  flashCut(tF);
  cleanShot(tF, () => { loadState(r(), { roof: 'flach' }, s => { tidy(s); stripLounge(s); }); go3D(); r().setWhole(false); r().T3.cut = 1.5; r().build3D(); SUN = [16, 15, -14]; Object.assign(FX, { focus: [9.1, 0.5, 7.3], aperture: 0.0004 }); });
  during(tF, tG, t => camPath(r(), [[13.5, 7.6, 14.6], [12.4, 6.6, 13.2]], [[8.9, 0.5, 7.2], [9.1, 0.4, 7.4]], seg(t, tF, tG), 42));
  LOUNGE_POPS.forEach((f, i) => popItem(r, 0, f, tF + 0.05 + i * 0.1));
  // e) Garten
  flashCut(tG);
  cleanShot(tG, () => { SUN = [30, 8.5, -22]; demo({}, s => withGarden(s)); go3D(); r().setWhole(true); Object.assign(FX, { focus: [6, 2, 6], aperture: 0.0002 }); });
  during(tG, LT('bp'), t => orbit(r(), [6, 1.5, 7], 34, 13, lerp(0.15, 0.3, seg(t, tG, LT('bp'))), 40));
  // f) Blaupause
  at(LT('bp'), () => { setCard({ op: 0 }); FX.aperture = 0; setBP({ op: 1, k: 'all', wipe: 0, glow: 0 }); });
  during(LT('bp'), LT('p1'), t => { const X = LT('bp'), u = seg(t, X, LT('p1'));
    setBP({ wipe: eio(seg(t, X + 0.05, X + 1.3)), s: lerp(0.3, 0.34, sm(u)), rx: lerp(48, 14, eout5(seg(t, X, X + 1.6))), rz: lerp(-9, -3, eout5(seg(t, X, X + 1.6))), ry: lerp(-6, 3, sm(u)), y: lerp(160, 20, eout5(seg(t, X, X + 1.6))), x: 0, glow: 0.5 * sm(seg(t, X + 0.9, X + 1.9)) }); });
  fadeK.push([LT('p1') - 0.3, 0], [LT('p1'), 1], [LT('p1') + 0.05, 1], [LT('p1') + 0.5, 0]);

  /* =================== TITEL =================== */
  const tT = LT('p1');
  cleanShot(tT, () => { setBP({ op: 0 }); demo({}, s => withGarden(s)); go3D(); r().setWhole(true); setCard({ br: 0.78 }); Object.assign(FX, { focus: [6, 3, 4.5], aperture: 0.0003 }); });
  during(tT, LT('p2'), t => orbit(r(), [6, 6.2, 4.5], lerp(31, 26, sm(seg(t, tT, LT('p2')))), lerp(8, 5.5, sm(seg(t, tT, LT('p2')))), lerp(0.2, 0.75, seg(t, tT, LT('p2'))), 38));
  { const ttl = text(`Raum<span>planer</span>`, { top: '120px' }, 'center mega'); cue(ttl, tT + 0.1, LT('p2') - 0.5, { di: 1.3, y: 0, blur: 16, sc: 0.06, track: 0.12 }); ttl.spEnd = -0.045; }
  { const chips = text(`<div class="lg-chips"><b>Free</b><b>Runs in your browser</b><b>No account</b></div>`, { top: '272px' }, 'center');
    cue(chips, LT('free') - 0.1, LT('p2') - 0.5, { di: 0.2, y: 0, blur: 0 });
    const ts = [LT('free'), LT('browser'), LT('account')];
    chips.onFrame = t => chips.el.querySelectorAll('b').forEach((b, i) => { const u = eout(seg(t, ts[i], ts[i] + 0.45)); b.style.opacity = u; b.style.transform = `translateY(${(1 - u) * 12}px)`; }); }
  fadeK.push([LT('p2') - 0.4, 0], [LT('p2'), 1], [LT('p2') + 0.05, 1], [LT('p2') + 0.5, 0]);

  /* =================== ÜBERSICHT =================== */
  const tO = LT('p2');
  // Zu jedem Stichwort eine kurze Einstellung von dem, was gerade genannt wird (filmisch: Balken, Abendlicht, Tiefenunschärfe, langsame Fahrten)
  const O = k => LT(k), dip = t => fadeK.push([t - 0.14, 0], [t, 0.8], [t + 0.16, 0]);
  cleanShot(tO, () => { LOOK = 'golden'; SUN = [30, 8.5, -22]; demo({}, s => withGarden(s)); go3D(); r().setWhole(true); setCard({ br: 0.8 }); Object.assign(FX, { focus: [6, 2.5, 4.5], aperture: 0.00025 }); });
  during(tO, O('ov1'), t => orbit(r(), [6, 3.0, 4.5], 26, 7, lerp(1.0, 1.35, seg(t, tO, O('ov1'))), 40));
  // 1 Get started: Vorlage im Grundriss, Blatt leicht gekippt
  dip(O('ov1'));
  cleanShot(O('ov1'), () => { loadState(r(), {}, s => { s.floors = [s.floors[0]]; const f = s.floors[0]; f.rooms = r().roomsFromTemplate('haus'); f.openings = []; f.items = []; }); r().setMode('plan'); r().setLayer('house'); FX.aperture = 0; setCard({ s: 0.92, rx: 18, ry: -8, rad: 14, br: 1 }); });
  at(O('ov1') + 0.03, () => fitPlanTo(-1, -1, 13, 10, 50));
  during(O('ov1'), O('ov2'), t => { const u = sm(seg(t, O('ov1'), O('ov2'))); setCard({ s: lerp(0.9, 0.98, u), rx: lerp(18, 12, u), ry: lerp(-8, -3, u) }); });
  // 2 Floor plan: Räume entstehen im Plan
  dip(O('ov2'));
  cleanShot(O('ov2'), () => { loadState(r(), {}, s => { s.floors = [s.floors[0]]; Object.assign(s.floors[0], { rooms: [], openings: [], items: [] }); }); r().setMode('plan'); r().setLayer('house'); $a('[data-tool2d="rect"]')?.click(); setCard({ s: 0.95, rx: 8, ry: 9, rad: 14, br: 1 }); CUR.card = true; CUR.show = 1; CUR.x = 760; CUR.y = 420; });
  at(O('ov2') + 0.03, () => fitPlanTo(0, 0, 12, 9, 60));
  during(O('ov2'), O('ov3'), t => setCard({ ry: lerp(9, 4, sm(seg(t, O('ov2'), O('ov3')))) }));
  [['Wohnzimmer', [0, 0], [5, 4]], ['Küche', [5, 0], [9, 4]], ['Schlafzimmer', [0, 4], [4, 7.5]]].forEach(([n, a, b], i) => dragPlan(O('ov2') + 0.1 + i * 0.55, a, b, 0.5, nameLast(n)));
  at(O('ov3') - 0.05, () => { CUR.show = 0; CUR.card = false; });
  // 3 Doors & windows: Glastüren zum Garten, nah, Abendsonne
  dip(O('ov3'));
  cleanShot(O('ov3'), () => { setCard({ ...UI }); LOOK = 'golden'; SUN = [8, 9, 26]; demo({}, s => withGarden(s)); go3D(); r().setWhole(true); r().build3D(); Object.assign(FX, { focus: [8.6, 1.3, 9.0], aperture: 0.0005 }); });
  during(O('ov3'), O('ov4'), t => { const u = sm(seg(t, O('ov3'), O('ov4'))); cam(r(), [lerp(12.5, 11.0, u), lerp(1.5, 1.7, u), lerp(14.0, 12.6, u)], [lerp(8.2, 8.6, u), 1.4, 9.0], 38); });
  // 4 Levels & stairs: Schnitt durchs Erdgeschoss, Treppe von oben
  dip(O('ov4'));
  cleanShot(O('ov4'), () => { LOOK = 'golden'; SUN = [30, 8.5, -22]; demo(); go3D(); r().setWhole(false); r().state.activeFloor = 'fEG'; r().T3.cut = 1.5; r().build3D(); Object.assign(FX, { focus: [7, 0.8, 4.4], aperture: 0.00035 }); });
  during(O('ov4'), O('ov5'), t => camPath(r(), [[12.5, 8.5, -1.5], [11.0, 7.0, 0.2]], [[7.0, 0.6, 4.4], [7.2, 0.6, 4.6]], seg(t, O('ov4'), O('ov5')), 40));
  // 5 Roof & balcony: Balkon im Abendlicht
  dip(O('ov5'));
  cleanShot(O('ov5'), () => { LOOK = 'golden'; SUN = [8, 9, 26]; demo({}, s => withGarden(s)); go3D(); r().state.activeFloor = 'fEG'; r().setWhole(true); r().build3D(); Object.assign(FX, { focus: [2.5, 3.6, 9.6], aperture: 0.0003 }); });
  during(O('ov5'), O('ov6'), t => { const u = sm(seg(t, O('ov5'), O('ov6'))); cam(r(), [lerp(9.0, 5.0, u), lerp(5.6, 5.0, u), lerp(21.0, 19.0, u)], [lerp(4.0, 3.0, u), lerp(4.4, 4.0, u), 9.4], 40); });
  // 6 Furnish: Lounge von oben, Möbel scharf
  dip(O('ov6'));
  cleanShot(O('ov6'), () => { LOOK = 'golden'; SUN = [16, 15, -14]; loadState(r(), { roof: 'flach' }, s => tidy(s)); go3D(); r().setWhole(false); r().state.activeFloor = 'fEG'; r().T3.cut = 1.5; r().build3D(); Object.assign(FX, { focus: [9.0, 0.5, 7.4], aperture: 0.0005 }); });
  during(O('ov6'), O('ov7'), t => camPath(r(), [[12.6, 4.6, 12.4], [11.6, 4.0, 11.6]], [[8.8, 0.4, 7.3], [9.1, 0.4, 7.5]], seg(t, O('ov6'), O('ov7')), 40));
  // 7 Walk through: auf Augenhöhe durch die Lounge
  dip(O('ov7'));
  cleanShot(O('ov7'), () => { LOOK = 'golden'; SUN = [16, 15, -14]; demo(); go3D(); r().setWhole(false); r().state.activeFloor = 'fEG'; r().T3.cut = null; r().T3.sel = null; r().build3D(); r().startWalk(); FX.aperture = 0; });
  during(O('ov7'), O('ov8') - 0.02, t => { const u = sm(seg(t, O('ov7') - 0.4, O('ov8') + 0.4)), W2 = r().T3.walk, px = lerp(5.2, 6.8, u), pz = lerp(7.3, 7.6, u);
    W2.yaw = Math.atan2(-(lerp(9.5, 11.0, u) - px), -(lerp(7.6, 7.9, u) - pz)); W2.pitch = -0.06; r().T3.camera.position.set(px, 1.62, pz); W2.vy = 0; W2.ground = true; r().setFov(72); });
  at(O('ov8') - 0.02, () => { if (r().T3.walk.active) r().stopWalk(); });
  // 8 Garden: tief über den Rasen, Teich und Bäume
  dip(O('ov8'));
  cleanShot(O('ov8'), () => { LOOK = 'golden'; SUN = [30, 8.5, -22]; demo({}, s => withGarden(s)); go3D(); r().setWhole(true); r().build3D(); Object.assign(FX, { focus: [1.0, 0.3, 13.6], aperture: 0.0004 }); });
  during(O('ov8'), O('ov9'), t => { const u = sm(seg(t, O('ov8'), O('ov9'))); cam(r(), [lerp(-4.0, -1.5, u), lerp(2.2, 1.9, u), lerp(20.5, 19.5, u)], [lerp(2.0, 3.5, u), 1.2, 11.0], 42); });
  // 9 Take it with you: Bauplan
  dip(O('ov9'));
  at(O('ov9'), () => { setCard({ op: 0 }); FX.aperture = 0; setBP({ op: 1, k: 'all', wipe: 0, glow: 0 }); });
  during(O('ov9'), LT('p3'), t => { const X = O('ov9'), u = seg(t, X, LT('p3'));
    setBP({ wipe: eio(seg(t, X + 0.05, X + 1.1)), s: lerp(0.3, 0.33, sm(u)), rx: lerp(40, 16, eout5(seg(t, X, X + 1.5))), rz: lerp(-7, -3, eout5(seg(t, X, X + 1.5))), ry: lerp(-5, 3, sm(u)), y: lerp(120, 10, eout5(seg(t, X, X + 1.5))), x: 0, glow: 0.5 * sm(seg(t, X + 0.8, X + 1.8)) }); });
  at(LT('p3') - 0.02, () => setBP({ op: 0 }));
  // Kino-Balken und Vignette für Einleitung, Titel und Übersicht
  barK = [[0, 72], [LT('p3') - 0.45, 72], [LT('p3') + 0.05, 0]];
  // weicher dunkler Verlauf unten, damit das Stichwort auf hellen Bildern lesbar bleibt
  { const g = document.createElement('div'); g.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:260px;background:linear-gradient(to top,rgba(0,0,0,.62),rgba(0,0,0,0));z-index:25;opacity:0;pointer-events:none';
    $('#bar-b').parentElement.append(g); during(tO, LT('p3') + 0.2, t => { g.style.opacity = sm(seg(t, tO, tO + 0.6)) * (1 - sm(seg(t, LT('p3') - 0.6, LT('p3')))); }); }
  at(0, () => { $('#vign').style.display = ''; $('#vign').style.opacity = 0.75; }); at(LT('p3'), () => { $('#vign').style.display = 'none'; });
  // Übersicht schlicht: nur ein Stichwort zur Zeit, wechselt mit der Stimme
  { const WORDS = ['Get started', 'Floor plan', 'Doors & windows', 'Levels & stairs', 'Roof & balcony', 'Furnish', 'Walk through', 'Garden', 'Take it with you'];
    const ov = text(`<div class="k">In this video</div><div class="w"></div>`, { top: '520px' }, 'center lg-ov1');
    cue(ov, tO + 0.2, LT('p3') - 0.55, { di: 0.6, y: 10, blur: 6 });
    const ts = ['ov1', 'ov2', 'ov3', 'ov4', 'ov5', 'ov6', 'ov7', 'ov8', 'ov9'].map(LT); let last = -2;
    ov.onFrame = t => { let i = -1; ts.forEach((x, j) => { if (t >= x - 0.1) i = j; }); const w = ov.el.querySelector('.w');
      if (i !== last) { w.textContent = i < 0 ? '' : WORDS[i]; last = i; }
      const u = i < 0 ? 0 : eout(seg(t, ts[i] - 0.1, ts[i] + 0.3)); w.style.opacity = u; w.style.transform = `translateY(${(1 - u) * 10}px)`; }; }
  fadeK.push([LT('p3') - 0.45, 0], [LT('p3') - 0.05, 1], [LT('p3') + 0.05, 1], [LT('p3') + 0.4, 0]);

  /* =================== 01 GETTING STARTED =================== */
  const c1 = LT('p3');
  uiShot(c1, () => { LOOK = 'day'; loadState(r(), {}, s => { s.floors = [s.floors[0]]; const f = s.floors[0]; f.rooms = r().roomsFromTemplate('wohnung'); f.openings = []; f.items = []; s.name = tr('Mein Zuhause'); f.name = tr('Erdgeschoss'); }); r().setMode('plan'); r().setLayer('house'); $a('[data-tool2d="select"]')?.click(); $a('[data-ptab="floors"]')?.click(); CUR.x = 640; CUR.y = 420; });
  at(c1 + 0.05, () => fitPlanTo(0, 0, 10, 8, 60));
  chapterCard(0, c1);
  hover(pXY(2.7, 2.2), LT('open'), LT('open') + 0.8); hover(pXY(7.7, 1.5), LT('open') + 0.9, LT('tpl') - 0.4);
  tap('[data-ptab="tpl"]', LT('tpl') + 0.55);
  hover('#tpl', LT('like') - 0.3, LT('like') + 0.2);
  at(LT('like') + 0.3, () => setVal('#tpl', 'apartment')); at(LT('like') + 1.3, () => setVal('#tpl', 'haus'));
  callout('<i>Templates</i>Apartment · Family house · Empty', LT('like'), LT('scratch') + 2.6);
  at(LT('scratch') + 0.3, () => setVal('#tpl', 'leer'));
  at(LT('begin') + 0.25, () => setVal('#tpl', 'haus'));
  tap('#tpl-load', LT('begin') + 1.0); toastOn(LT('begin') + 1.0, LT('begin') + 3.6);
  at(LT('begin') + 1.25, () => fitPlanTo(0, 0, 12, 9, 60));
  hover(pXY(3.0, 2.5), LT('begin') + 1.6, LT('begin') + 2.6); hover(pXY(9.5, 7.5), LT('begin') + 2.8, LT('p4') - 0.4);

  /* =================== 02 FLOOR PLAN =================== */
  const c2 = LT('p4');
  uiShot(c2, () => { loadState(r(), {}, s => { s.floors = [s.floors[0]]; Object.assign(s.floors[0], { rooms: [], openings: [], items: [], name: tr('Erdgeschoss') }); s.name = tr('Mein Zuhause'); });
    r().setMode('plan'); r().setLayer('house'); $a('[data-ptab="floors"]')?.click(); $a('[data-tool2d="select"]')?.click(); CUR.x = 640; CUR.y = 420; });
  at(c2 + 0.05, () => fitPlanTo(-0.5, -0.5, 9.5, 8, 70));
  chapterCard(1, c2);
  tap('[data-tool2d="rect"]', LT('drag') - 0.25);
  dragPlan(LT('drag') + 0.05, [0, 0], [5, 4], 1.3, nameLast('Wohnzimmer'));
  callout('<i>Rectangle</i>drag to draw a room', LT('drag'), LT('poly') - 0.2);
  tap('[data-tool2d="poly"]', LT('poly') + 0.4);
  const K = [[5, 0], [9, 0], [9, 2.5], [7.5, 4], [5, 4]];
  K.forEach((p, i) => tapPlan(LT('poly') + 1.0 + i * 0.5, p[0], p[1], 0.38));
  tapPlan(LT('poly') + 1.0 + K.length * 0.5, K[0][0], K[0][1], 0.38);   // zurück zur ersten Ecke schließt den Raum
  at(LT('poly') + 1.35 + K.length * 0.5, () => { const x = lastRoom(); if (x && x.points.length === 5) nameLast('Küche')(); else console.warn('Vieleck nicht geschlossen', x?.points?.length); });
  callout('<i>Polygon</i>click corner by corner', LT('poly') + 0.3, LT('snap') - 0.1);
  tap('[data-tool2d="rect"]', LT('snap') + 0.15, null, 0.4);
  dragPlan(LT('snap') + 0.3, [0, 4], [4, 7.5], 1.1, nameLast('Schlafzimmer'));
  dragPlan(LT('names') - 0.1, [4, 4], [6.5, 7.5], 1.1, nameLast('Bad'));
  callout('<i>Grid</i>everything snaps into place', LT('snap') + 0.2, LT('names'));
  callout('<i>Live</i>name and size for every room', LT('names') + 0.1, LT('two') - 0.2);
  hover(pXY(2.5, 2.0), LT('names') + 1.3, LT('names') + 2.0); hover(pXY(7.0, 1.6), LT('names') + 2.2, LT('two') - 0.6);
  tap('[data-tool2d="select"]', LT('two') - 0.1, null, 0.45);
  tapPlan(LT('two') + 0.75, 2.4, 2.6);
  const iwOpen = () => { const it = [...doc().querySelectorAll('#room-editor .item, .item')].find(e => e.querySelector('[data-iw]') && e.textContent.includes(tr('Küche'))); return it?.querySelector('[data-v="open"]'); };
  hover(iwOpen, LT('two') + 1.2, LT('remove') + 0.2);
  tap(iwOpen, LT('remove') + 0.45, null, 0.25); toastOn(LT('remove') + 0.4, LT('thick') - 0.1);
  callout('<i>Open plan</i>remove the wall between two rooms', LT('remove') + 0.3, LT('thick') - 0.15);
  tap('[data-ptab="defaults"]', LT('thick') + 0.4);
  hover('#def-thick', LT('thick') + 0.75, LT('thick') + 1.25);
  at(LT('thick') + 1.4, () => setVal('#def-thick', '24'));
  tap('[data-ptab="floors"]', LT('thick') + 1.9, null, 0.35);
  at(LT('thick') + 2.2, () => $a('#def-height')?.scrollIntoView({ block: 'center' }));
  hover('#def-height', LT('thick') + 2.4, LT('thick') + 2.9);
  at(LT('thick') + 3.0, () => setVal('#def-height', '2.75'));
  callout('<i>Defaults</i>wall thickness · ceiling height', LT('thick') + 0.4, LT('p5') - 0.2);

  /* =================== 03 DOORS & WINDOWS =================== */
  const c3 = LT('p5');
  chapterCard(2, c3);
  // Zwischentitel noch über dem Plan; dann „Build the 3D world“
  tap('#go3d', c3 + 1.55, () => {
    loadState(r(), { roof: 'flach' }, s => { tidy(s); s.floors = [s.floors[0]]; const f = s.floors[0];
      f.items = f.items.filter(it => !(it.x < 4 && it.y > 6) && !(it.x < 6 && it.y > 6.9 && it.x > 4)); // Arbeitszimmer leer, Lounge-Westwand frei: dort kommen Tür und Fenster hin
      f.openings = f.openings.filter(o => !(o.type === 'window' && o.x < 0.01 && o.y > 6)); });
    go3D(); r().setWhole(false); r().T3.cut = 0.05; r().build3D(); });
  const C3a = [[-7.5, 10.5, 15.5], [-6.6, 9.2, 14.2]], L3a = [[2.6, 0.4, 6.4], [2.6, 0.5, 6.8]];
  during(c3 + 1.7, LT('add') + 4.2, t => { const u = eio(seg(t, c3 + 1.75, c3 + 3.1)); const c = u >= 0.999 ? 1.5 : lerp(0.05, 1.5, u); if (c !== r().T3.cut) { r().T3.cut = c; r().build3D(); } camPath(r(), C3a, L3a, sm(seg(t, c3 + 1.7, LT('add') + 4.2)), 42); });
  callout('<i>One click</i>Build the 3D world', c3 + 1.5, LT('add') - 0.2);
  const addOp = o => () => { const f = r().state.floors[0], wl = r().computeWalls(f.rooms).find(w => o.wall(w)); if (!wl) { console.warn('Wand fehlt'); return; }
    const pos = Math.abs((o.at[0] - wl.a[0]) * wl.u[0] + (o.at[1] - wl.a[1]) * wl.u[1]);
    const op = { id: r().uid(), type: o.type, name: tr(o.name), x: +(wl.a[0] + wl.u[0] * pos).toFixed(3), y: +(wl.a[1] + wl.u[1] * pos).toFixed(3), dir: [...wl.u], width: o.width, height: o.height, sill: o.sill, face: o.face, hingeVec: [-wl.u[0], -wl.u[1]], open: false };
    f.openings.push(op); o.ref.id = op.id; r().build3D(); };
  const DOOR = { ref: {}, type: 'door', name: 'Tür', at: [4, 6.6], width: 0.9, height: 2.1, sill: 0, face: [1, 0], wall: w => w.a[0] === 4 && w.b[0] === 4 && Math.min(w.a[1], w.b[1]) === 6 };
  const WIN = { ref: {}, type: 'window', name: 'Fenster', at: [0, 7.5], width: 1.4, height: 1.35, sill: 0.9, face: [-1, 0], wall: w => w.a[0] === 0 && w.b[0] === 0 && Math.min(w.a[1], w.b[1]) === 6 };
  tap('[data-tool3d="door"]', LT('add') + 0.3);
  tap(() => ({ getBoundingClientRect: () => { const [x, y] = w2s([4, 1.0, 6.6]); return { left: x, top: y, width: 1, height: 1 }; } }), LT('add') + 1.3, addOp(DOOR), 0.6);
  tap('[data-tool3d="window"]', LT('add') + 2.1);
  tap(() => ({ getBoundingClientRect: () => { const [x, y] = w2s([0, 1.3, 7.5]); return { left: x, top: y, width: 1, height: 1 }; } }), LT('add') + 3.1, addOp(WIN), 0.6);
  callout('<i>Door · Window</i>click on a wall', LT('add') + 0.3, LT('choose') - 0.2);
  // Fenster wählen, Kamera nach draußen davor
  at(LT('choose') - 0.6, () => { $a('[data-tool3d="select"]')?.click(); r().T3.cut = null; r().setSel({ kind: 'opening', id: WIN.ref.id }); });
  const C3b = [[-6.2, 2.6, 10.4], [-5.2, 2.2, 9.0]], L3b = [[0, 1.4, 7.4], [0, 1.45, 7.5]];
  during(LT('choose') - 0.6, LT('passage'), t => camPath(r(), C3b, L3b, sm(seg(t, LT('choose') - 0.6, LT('passage'))), 40));
  hover('#p-style', LT('choose') + 0.1, LT('choose') + 0.5);
  at(LT('choose') + 0.6, () => setVal('#p-style', 'dreh')); at(LT('choose') + 1.4, () => setVal('#p-style', 'zwei'));
  at(LT('glazing') + 0.15, () => setVal('#p-style', 'fest')); at(LT('glazing') + 1.2, () => setVal('#p-style', 'sprossen'));
  callout('<i>Window type</i>casement · double · fixed · glazing bars', LT('choose'), LT('shutters') - 0.1);
  hover('#p-shade', LT('shutters') + 0.05, LT('shutters') + 0.45);
  at(LT('shutters') + 0.6, () => setVal('#p-shade', 'rollladen')); at(LT('shutters') + 1.7, () => setVal('#p-shade', 'raffstore'));
  callout('<i>Sun protection</i>roller shutters · blinds', LT('shutters') + 0.1, LT('passage') - 0.1);
  // Durchgang zwischen Wohnen und Küche
  const KDOOR = { id: null };
  at(LT('passage') - 0.05, () => { r().T3.cut = null; const f = r().state.floors[0]; const d = f.openings.find(o => o.type === 'door' && Math.abs(o.x - 7) < 0.05 && o.y < 3.5); KDOOR.id = d?.id; if (d) r().setSel({ kind: 'opening', id: d.id }); r().build3D(); });
  const C3c = [[3.0, 1.75, 2.3], [3.5, 1.7, 2.1]], L3c = [[7, 1.25, 1.7], [7, 1.3, 1.7]];
  during(LT('passage') - 0.05, LT('fit') + 3.6, t => camPath(r(), C3c, L3c, sm(seg(t, LT('passage'), LT('fit') + 3.6)), 52));
  tap('#p-kind [data-v="passage"]', LT('passage') + 1.25);
  hover('#p-shape', LT('passage') + 2.0, LT('passage') + 2.6);
  at(LT('passage') + 3.3, () => setVal('#p-shape', 'round')); at(LT('passage') + 4.6, () => setVal('#p-shape', 'pointed'));
  callout('<i>Passage</i>round arch · pointed arch', LT('passage') + 1.2, LT('fit') - 0.1);
  hover('#p-w', LT('fit') + 0.2, LT('fit') + 0.8);
  at(LT('fit') + 1.0, () => setVal('#p-w', '600')); toastOn(LT('fit') + 0.9, LT('p6') - 0.1);
  callout('<i>Checks</i>Raumplaner tells you what doesn’t fit', LT('fit') + 0.4, LT('p6') - 0.2);

  /* =================== 04 LEVELS =================== */
  const c4 = LT('p6');
  uiShot(c4, () => { loadState(r(), { roof: 'flach' }, s => { tidy(s); s.floors = [s.floors[0]]; }); r().setMode('plan'); r().setLayer('house'); $a('[data-tool2d="select"]')?.click(); $a('[data-ptab="floors"]')?.click(); CUR.x = 640; CUR.y = 420; });
  at(c4 + 0.05, () => fitPlanTo(0, 0, 12, 9, 60));
  chapterCard(3, c4);
  tap('#floor-add', LT('level') + 0.35);
  hover('#floor-dlg .choice[value="copy"]', LT('copy') + 0.05, LT('copy') + 0.55);
  hover('#floor-dlg .choice[value="stairs"]', LT('empty') + 0.05, LT('empty') + 0.5);
  tap('#floor-dlg .choice[value="stairs"]', LT('empty') + 1.0, null, 0.2);
  at(LT('empty') + 1.1, () => fitPlanTo(0, 0, 12, 9, 60));
  callout('<i>Guide</i>the level below shows through', LT('ghost'), LT('stairs') - 0.15);
  at(LT('ghost') + 0.4, () => $a('[data-tool2d="rect"]')?.click());
  const fiNew = () => r().state.floors.findIndex(f => f.id === r().state.activeFloor);
  let nR = 0; const cntR = () => { nR = r().state.floors[fiNew()]?.rooms.length || 0; };
  const nameNew = nm => () => { const f = r().state.floors[fiNew()]; if (f && f.rooms.length > nR) f.rooms.at(-1).name = tr(nm); else console.error('> room not created: ' + nm); r().renderPlanPanels(); r().requestPlanDraw(); };
  at(LT('ghost') + 0.45, cntR); dragPlan(LT('ghost') + 0.5, [0, 0], [4, 3.5], 1.3, nameNew('Schlafzimmer'));
  at(LT('ghost') + 1.85, cntR); dragPlan(LT('ghost') + 1.9, [7, 0], [12, 3.5], 1.3, nameNew('Bad'));
  at(LT('stairs') - 0.1, () => $a('[data-tool2d="select"]')?.click());
  hover(pXY(7.0, 4.3), LT('stairs') + 0.2, LT('stairs') + 1.0);
  callout('<i>Stairs</i>the stairwell opening is cut automatically', LT('stairs') + 0.2, LT('cellar') - 0.15);
  tap('#floor-add', LT('cellar') + 0.4);
  tap('#floor-dlg-where [data-v="cellar"]', LT('cellar') + 1.1, null, 0.4);
  tap('#floor-dlg .choice[value="stairs"]', LT('cellar') + 2.3, null, 0.45);
  callout('<i>Basement</i>goes under the house', LT('cellar') + 1.1, LT('p7') - 0.15);

  /* =================== 05 ROOF & BALCONY =================== */
  const c5 = LT('p7');
  const noBalcony = s => { const og = s.floors[1]; og.balconies = []; og.openings = og.openings.filter(o => o.name !== tr('Balkontür')); };
  uiShot(c5, () => { LOOK = 'day'; demo({}, noBalcony); go3D(); r().setWhole(true); $a('[data-ptab="house"]')?.click(); CUR.x = 1000; CUR.y = 300; });
  chapterCard(4, c5);
  during(c5, LT('attic') - 0.02, t => orbit(r(), [6, 3.0, 4.5], 27, 8.5, lerp(0.95, 1.55, seg(t, c5, LT('attic'))), 40));
  const roofBtn = v => `[data-seg="roof"] [data-v="${v}"]`;
  tap(roofBtn('sattel'), LT('gable') + 0.1, null, 0.6); tap(roofBtn('walm'), LT('hip') + 0.1, null, 0.3); tap(roofBtn('pult'), LT('lean') + 0.15, null, 0.3);
  tap(roofBtn('flach'), LT('lean') + 0.85, null, 0.3); tap(roofBtn('sattel'), LT('sw') + 0.45, null, 0.4);
  callout('<i>Roof shape</i>gable · hip · lean-to · flat', LT('gable'), LT('pitch') - 0.1);
  hover('[data-range="pitch"]', LT('pitch') - 0.1, LT('pitch') + 0.25);
  during(LT('pitch') + 0.3, LT('ridge') + 0.1, t => { const u = seg(t, LT('pitch') + 0.3, LT('ridge') + 0.1), v = Math.round(u < 0.6 ? lerp(30, 44, sm(u / 0.6)) : lerp(44, 36, sm((u - 0.6) / 0.4))); const e = $a('[data-range="pitch"]'); if (e && +e.value !== v) setVal('[data-range="pitch"]', v, 'input'); });
  tap('[data-act="turn"]', LT('ridge') + 0.45, null, 0.35); tap('[data-act="turn"]', LT('ridge') + 1.25, null, 0.2);
  callout('<i>Pitch</i>and ridge direction', LT('pitch'), LT('tiles') - 0.1);
  const roofTex = tex => () => { const R0 = r().state.world.roof; R0.spec = { tex, color: { ziegel: '#a5442f', schiefer: '#4a5058', reet: '#9c8558', gruen: '#4f6b3a', solar: '#1d2a44', anthrazit: '#3c3f44' }[tex] }; r().build3D(); r().renderHouse?.(); };
  hover('[data-slot="roof"]', LT('tiles') - 0.1, LT('tiles') + 0.3);
  [['ziegel', LT('tiles') + 0.3], ['schiefer', LT('tiles') + 0.85], ['reet', LT('tiles') + 1.35], ['gruen', LT('green') + 0.25], ['solar', LT('solar') + 0.3]].forEach(([k, t]) => { at(t, roofTex(k)); at(t, () => { CUR.clickT = t; window.CLICKS.push(t); }); });
  callout('<i>Roofing</i>tiles · slate · thatch · green roof · solar', LT('tiles'), LT('attic') - 0.1);
  // Wohnen unterm Dach: Blick ins Kinderzimmer unter der Schräge
  flashCut(LT('attic'));
  cleanShot(LT('attic'), () => { roofTex('anthrazit')(); demo({}, noBalcony); go3D(); r().setWhole(false); r().state.activeFloor = 'fOG'; r().T3.cut = null; r().build3D(); r().startWalk(); });
  const ogY = (x, z) => { const s = r().walkSurfaces(x, z) || []; const v = s.filter(h => h > 1.5 && h < 4).sort((a, b) => b - a)[0]; return (v ?? 2.95) + 1.62; };
  const look = (px, pz, tx, ty, tz) => { const W2 = r().T3.walk, y = ogY(px, pz); W2.yaw = Math.atan2(-(tx - px), -(tz - pz)); W2.pitch = Math.atan2(ty - y, Math.hypot(tx - px, tz - pz)); r().T3.camera.position.set(px, y, pz); W2.vy = 0; W2.ground = true; };
  during(LT('attic'), LT('balcony') - 0.02, t => { const u = sm(seg(t, LT('attic') - 0.5, LT('balcony') + 0.3)); look(lerp(4.0, 3.4, u), lerp(8.4, 7.6, u), lerp(-0.5, -0.2, u), 3.9, lerp(5.6, 6.2, u)); r().setFov(80); });
  callout('<i>Attic storey</i>the sloped ceiling is part of the room', LT('attic2'), LT('balcony') - 0.2);
  at(LT('balcony') - 0.02, () => { if (r().T3.walk.active) r().stopWalk(); });
  // Balkon im Plan aufziehen → App setzt die verglaste Balkontür selbst
  uiShot(LT('balcony'), () => { demo({}, noBalcony); r().state.activeFloor = 'fOG'; r().setMode('plan'); r().setLayer('house'); r().setActiveFloor('fOG', true); $a('[data-ptab="floors"]')?.click(); CUR.show = 1; CUR.x = 700; CUR.y = 300; });
  at(LT('balcony') + 0.05, () => fitPlanTo(-0.5, 0, 12.5, 11, 50));
  flashCut(LT('balcony'));
  tap('[data-tool2d="balcony"]', LT('balcony') + 0.6);
  dragPlan(LT('balcony') + 1.0, [0.4, 9.05], [4.6, 10.55], 1.3); toastOn(LT('balcony') + 1.9, LT('balcony') + 3.3);
  callout('<i>Balcony</i>gets a glass door automatically', LT('balcony') + 1.2, LT('balcony') + 3.7);
  const tB3 = LT('balcony') + 3.3;
  flashCut(tB3);
  cleanShot(tB3, () => { LOOK = 'golden'; SUN = [8, 9, 26]; r().setMode('3d'); threeReady(r()); r().state.activeFloor = 'fEG'; r().setWhole(true); r().build3D(); Object.assign(FX, { focus: [2.5, 3.6, 9.6], aperture: 0.0003 }); });
  during(tB3, LT('warn') - 0.02, t => { const u = sm(seg(t, tB3, LT('warn'))); cam(r(), [lerp(5.5, 3.6, u), lerp(4.6, 4.3, u), lerp(19.5, 17.5, u)], [2.4, 3.9, 9.4], 42); });
  // Warnung: Schrank unter der Schräge
  const WARD = { id: null };
  uiShot(LT('warn'), () => { LOOK = 'day'; SUN = [30, 8.5, -22]; demo(); go3D(); r().state.activeFloor = 'fOG'; r().setWhole(false); r().T3.cut = null;
    const og = r().state.floors[1], it = { id: r().uid(), type: 'schrank', name: tr(r().FURN.schrank.name), x: 0.32, y: 2.2, rot: Math.PI / 2, color: '#efece6', w: 1.6 }; og.items.push(it); WARD.id = it.id; r().build3D(); r().setSel({ kind: 'item', id: it.id }); });
  flashCut(LT('warn'));
  during(LT('warn'), LT('p8') - 0.02, t => { const u = sm(seg(t, LT('warn'), LT('p8'))); cam(r(), [lerp(6.4, 6.0, u), lerp(9.5, 8.8, u), lerp(8.6, 7.8, u)], [1.2, 3.4, 2.4], 44); });
  hover(() => [...doc().querySelectorAll('#props .warntxt, #props .warnbox, #props .hint.warntxt')][0], LT('warn') + 0.6, LT('warn') + 1.3);
  callout('<i>Warning</i>shows what hits the roof', LT('warn2'), LT('p8') - 0.2);

  /* =================== 06 FURNISH =================== */
  const c6 = LT('p8');
  uiShot(c6, () => { LOOK = 'day'; SUN = [16, 15, -14]; loadState(r(), { roof: 'flach' }, s => { tidy(s); stripLounge(s); }); go3D(); r().setWhole(false); r().state.activeFloor = 'fEG'; r().T3.cut = 1.5; r().build3D(); $a('[data-ptab="edit"]')?.click(); CUR.x = 700; CUR.y = 360; });
  chapterCard(5, c6);
  during(c6, LT('bed') - 0.02, t => camPath(r(), [[12.6, 7.4, 13.8], [11.8, 6.6, 12.9]], [[8.6, 0.5, 7.1], [8.9, 0.4, 7.4]], sm(seg(t, c6, LT('bed'))), 46));
  tap('[data-ptab="add"]', LT('catalog') + 0.4);
  const tile = name => byText('#catalog-box .catalog button', tr(name));
  tap(tile('Sofa'), LT('sofa') + 0.35, () => {}, 0.45); popItem(r, 0, LOUNGE_POPS[0], LT('sofa') + 0.5);
  tap(tile('Couchtisch'), LT('table') + 0.3, () => {}, 0.45); popItem(r, 0, LOUNGE_POPS[1], LT('table') + 0.42); popItem(r, 0, LOUNGE_POPS[2], LT('table') + 0.5);
  // Bett im Schlafzimmer oben
  const BED = { id: null };
  at(LT('bed') - 0.02, () => { const og = r().state.floors[1]; og.items = og.items.filter(it => !(it.x < 5 && it.y < 4.5)); r().state.activeFloor = 'fOG'; r().T3.cut = 1.5; r().build3D(); r().renderFloorUI?.(); });
  flashCut(LT('bed'));
  during(LT('bed'), LT('floors') + 3.0, t => camPath(r(), [[6.6, 9.4, 9.0], [6.0, 8.6, 8.2]], [[2.3, 2.9, 2.4], [2.4, 2.9, 2.5]], sm(seg(t, LT('bed'), LT('floors') + 3)), 46));
  tap(byText('#catalog-box [data-cat]', tr('Schlafen')), LT('bed') + 0.05, null, 0.3);
  tap(tile('Doppelbett'), LT('bed') + 0.55, () => { const og = r().state.floors[1], it = { id: r().uid(), type: 'bett', name: tr(r().FURN.bett.name), x: 2.6, y: 2.0, rot: Math.PI / 2, color: '#8a6a4a' }; og.items.push(it); BED.id = it.id; r().build3D(); POPS.push({ r, id: it.id, t0: LT('bed') + 0.67 }); r().setSel({ kind: 'item', id: it.id }); }, 0.35);
  // Verschieben: Bett an die Wand, dann drehen
  const bedAt = () => r().state.floors[1].items.find(i => i.id === BED.id);
  moveTo(() => w2s([2.6, 3.4, 2.0]), LT('move') - 0.05, LT('move') + 0.25);
  at(LT('move') + 0.27, () => { CUR.down = 1; window.CLICKS.push(LT('move') + 0.27); });
  during(LT('move') + 0.3, LT('rotate') - 0.05, t => { const it = bedAt(); if (!it) return; const u = eio(seg(t, LT('move') + 0.3, LT('rotate') - 0.1)); it.x = lerp(2.6, 2.5, u); it.y = lerp(2.0, 3.3, u); r().build3D(); const p = w2s([it.x, 3.4, it.y]); CUR.x = p[0]; CUR.y = p[1]; });
  at(LT('rotate') - 0.04, () => { CUR.down = 0; });
  tap('#props [data-rot="90"]', LT('rotate') + 0.45, null, 0.4);
  callout('<i>Furniture</i>drag to move · rotate in 90° or 15° steps', LT('move'), LT('fits') + 0.2);
  [['nachttisch', 1.35, 4.2], ['nachttisch', 3.65, 4.2]].forEach(([ty, x, y], i) => popItem(r, 1, rr => ({ id: rr.uid(), type: ty, name: tr(rr.FURN[ty].name), x, y, rot: Math.PI, color: rr.FURN[ty].color }), LT('fits') + 0.15 + i * 0.3));
  popItem(r, 1, rr => ({ id: rr.uid(), type: 'teppich', name: tr(rr.FURN.teppich.name), x: 2.5, y: 2.0, rot: 0, color: '#c9b49a', w: 2.4, d: 1.4 }), LT('fits') + 0.8);
  // Böden und Wände
  const bedroom = () => r().state.floors[1].rooms.find(x => x.name === tr('Schlafzimmer'));
  at(LT('floors') - 0.05, () => { const b = bedroom(); if (b) r().setSel({ kind: 'floor', roomId: b.id }); $a('[data-ptab="edit"]')?.click(); });
  hover('#props', LT('floors') + 0.1, LT('floors') + 0.5);
  const swapB = (t, fn) => at(t, () => { const b = bedroom(); if (!b) return; fn(b); r().build3D(); r().setSel({ kind: 'floor', roomId: b.id }); CUR.clickT = t; window.CLICKS.push(t); });
  swapB(LT('floors') + 0.6, b => { b.floor = { tex: 'teppich', color: '#8a96a3' }; });
  swapB(LT('floors') + 1.3, b => { b.floor = { tex: 'parkett', color: '#c19a6b' }; });
  swapB(LT('floors') + 2.0, b => { b.wallSpec = { tex: 'farbe', color: '#cfdccb' }; });
  callout('<i>Materials</i>floors and wall colours per room', LT('floors') + 0.2, LT('p9') - 0.2);

  /* =================== 07 WALK THROUGH =================== */
  const c7 = LT('p9');
  const openBalDoor = s => { const d = s.floors[1].openings.find(o => o.name === tr('Balkontür')); if (d) d.open = true; };
  uiShot(c7, () => { LOOK = 'day'; SUN = [20, 17, 15]; demo({}, openBalDoor); go3D(); r().setWhole(false); r().state.activeFloor = 'fEG'; r().T3.cut = 1.5; r().build3D(); CUR.x = 900; CUR.y = 300; });
  chapterCard(6, c7);
  during(c7, LT('walkm') - 0.3, t => camPath(r(), [[17.5, 9.5, 8.0], [16.0, 7.0, 6.6]], [[9.5, 0.8, 4.7], [10.2, 1.0, 4.8]], sm(seg(t, c7, LT('walkm'))), 44));
  tap('[data-tool3d="walk"]', LT('walkm') - 0.4);
  // Gang: Windfang → Diele → Tür → Lounge (Augenhöhe 1,62 m)
  const PATH7 = [[11.3, 4.75], [10.1, 4.75], [9.0, 4.85], [7.9, 5.3], [5.8, 5.4], [4.75, 5.55], [4.7, 6.4], [5.4, 7.2], [6.3, 7.5]];
  const T7a = LT('walkm') - 0.25, T7b = LT('balc') - 0.02;
  at(T7a, () => { r().T3.cut = null; r().state.activeFloor = 'fEG'; r().T3.sel = null; r().build3D(); r().startWalk(); });
  during(T7a, T7b, t => { const W2 = r().T3.walk, u = 0.08 + 0.92 * sm(seg(t, T7a - 1.2, T7b + 0.4)) , p = spline(PATH7, u), q = spline(PATH7, Math.min(1, u + 0.07));
    let yaw = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); if (u > 0.9) { const ty = Math.atan2(-(10 - p[0]), -(7.2 - p[1])); let d = ty - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += d * sm(seg(u, 0.9, 1)); }
    let dy = yaw - (W2.__y ?? yaw); while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; W2.__y = (W2.__y ?? yaw) + dy * 0.25; W2.yaw = W2.__y; W2.pitch = -0.05;
    r().T3.camera.position.set(p[0], 1.62, p[1]); W2.vy = 0; W2.ground = true; r().setFov(74);
    // Türen auf dem Weg rechtzeitig öffnen (die App öffnet sonst erst, wenn man direkt davorsteht)
    for (const d of r().T3.doors || []) { const v = d.pivot.parent.getWorldPosition(new (W().THREE?.Vector3 || d.pivot.position.constructor)()); const dx = p[0] - v.x, dz = p[1] - v.z;
      if (Math.abs(v.y) > 1.5 || Math.hypot(dx, dz) > 2.6) continue; if (d.open < 0.02) d.sgn = dx * d.o.face[0] + dz * d.o.face[1] > 0 ? -1 : 1; d.open = 1; } });
  callout('<i>Walk mode</i>W A S D · mouse to look around', LT('walkm'), LT('hall') - 0.1);
  at(T7b, () => { if (r().T3.walk.active) r().stopWalk(); });
  // Raus auf den Balkon (Kinderzimmer oben, Glastür offen)
  flashCut(LT('balc'));
  cleanShot(LT('balc'), () => { LOOK = 'golden'; SUN = [8, 9, 26]; demo({}, openBalDoor); go3D(); r().setWhole(false); r().state.activeFloor = 'fOG'; r().T3.cut = null; r().build3D(); r().startWalk(); });
  during(LT('balc'), LT('p10') - 0.35, t => { const u = sm(seg(t, LT('balc') - 0.3, LT('feel') + 0.8)), px = 2.5, pz = lerp(7.3, 10.05, u), W2 = r().T3.walk, y = ogY(px, pz);
    const pan = sm(seg(t, LT('feel'), LT('p10'))); W2.yaw = Math.PI + lerp(0, 0.35, pan); W2.pitch = lerp(-0.05, -0.14, pan);   // Blick nach Süden in den Garten
    r().T3.camera.position.set(px, y, pz); W2.vy = 0; W2.ground = true; r().setFov(78); });
  at(LT('p10') - 0.3, () => { if (r().T3.walk.active) r().stopWalk(); });
  fadeK.push([LT('p10') - 0.35, 0], [LT('p10') - 0.05, 1], [LT('p10') + 0.05, 1], [LT('p10') + 0.35, 0]);

  /* =================== 08 PLOT & GARDEN =================== */
  const c8 = LT('p10');
  uiShot(c8, () => { LOOK = 'day'; SUN = [30, 8.5, -22]; demo({}, s => withGarden(s, [])); go3D(); r().setWhole(true); $a('[data-ptab="env"]')?.click(); CUR.x = 900; CUR.y = 300; });
  chapterCard(7, c8);
  during(c8, LT('plot') + 0.8, t => orbit(r(), [6, 2, 6], 36, 16, lerp(0.4, 0.5, seg(t, c8, LT('plot') + 0.8)), 42));
  tap('[data-act="site"]', LT('plot') + 0.7);
  at(LT('plot') + 0.85, () => fitPlanTo(-10, -10, 22, 19, 40));
  const G = GARDEN(), add = (i, t) => at(t, () => { const g = r().normGarden(G[i]); if (g) { r().state.garden.push(g); r().requestPlanDraw(); r().renderPlanPanels(); } });
  hover('#plot-w', LT('size') + 0.0, LT('size') + 0.35);
  at(LT('size') + 0.45, () => setVal('#plot-w', '32')); at(LT('size') + 0.95, () => setVal('#plot-d', '30'));
  at(LT('size') + 1.0, () => fitPlanTo(-10, -10, 22, 21, 40));
  callout('<i>Plot</i>size and boundary', LT('size'), LT('path') - 0.1);
  const tool = k => `[data-tool2d="${k}"]`;
  tap(tool('path'), LT('path') + 0.3);
  moveTo(pXY(20.5, 4.75), LT('path') + 0.45, LT('path') + 0.85); at(LT('path') + 0.9, () => { CUR.down = 1; window.CLICKS.push(LT('path') + 0.9); });
  moveTo(pXY(12.3, 4.75), LT('path') + 0.95, LT('path') + 1.6); at(LT('path') + 1.62, () => { CUR.down = 0; }); add(8, LT('path') + 1.6);
  tap(tool('terrace'), LT('terrace') + 0.15, null, 0.3);
  dragPlan(LT('terrace') + 0.2, [5.0, 9.2], [11.0, 12.2], 0.75, () => {}); add(0, LT('terrace') + 0.9);
  tap(tool('tree'), LT('trees') + 0.1, null, 0.25);
  [[1, 0.45], [2, 0.75], [3, 1.05]].forEach(([i, dt]) => { tapPlan(LT('trees') + dt, G[i].x, G[i].y, 0.25); add(i, LT('trees') + dt + 0.05); });
  tap(tool('pond'), LT('trees') + 1.3, null, 0.2);
  dragPlan(LT('trees') + 1.35, [-0.6, 12.6], [2.6, 14.6], 0.6, () => {}); add(4, LT('trees') + 1.9);
  tap(tool('raised'), LT('raised') + 0.1, null, 0.25);
  dragPlan(LT('raised') + 0.15, [15.3, 9.1], [17.7, 10.1], 0.5, () => {}); add(5, LT('raised') + 0.62);
  dragPlan(LT('raised') + 0.7, [15.3, 10.9], [17.7, 11.9], 0.45, () => {}); add(6, LT('raised') + 1.12);
  tap(tool('shed'), LT('shed') + 0.15, null, 0.3);
  tapPlan(LT('shed') + 0.7, -5, 5.5, 0.4); add(7, LT('shed') + 0.75);
  callout('<i>Garden</i>path · terrace · trees · pond · raised beds · shed', LT('path') + 0.1, LT('day') - 0.1);
  // Tag → Abend
  flashCut(LT('day'));
  uiShot(LT('day'), () => { $a(tool('select'))?.click(); r().setLayer('house'); go3D(); r().setWhole(true); r().build3D(); $a('[data-ptab="view"]')?.click(); CUR.x = 1000; CUR.y = 200; });
  during(LT('day'), LT('p11') - 0.02, t => orbit(r(), [5, 1.5, 6.5], lerp(33, 30, seg(t, LT('day'), LT('p11'))), lerp(12, 9, seg(t, LT('day'), LT('p11'))), lerp(0.05, 0.45, seg(t, LT('day'), LT('p11'))), 42));
  tap('[data-seg="time"] [data-v="night"]', LT('evening') + 0.3, null, 0.6);
  callout('<i>Time of day</i>day · night', LT('evening'), LT('p11') - 0.15);

  /* =================== 09 TAKE IT WITH YOU =================== */
  const c9 = LT('p11');
  uiShot(c9, () => { LOOK = 'day'; demo({}, s => withGarden(s)); go3D(); r().setWhole(true); r().state.world.night = false; r().build3D(); $a('[data-ptab="edit"]')?.click(); CUR.x = 900; CUR.y = 300; });
  chapterCard(8, c9);
  during(c9, LT('device') + 0.1, t => orbit(r(), [6, 3, 4.5], 28, 8, lerp(0.7, 1.0, seg(t, c9, LT('device'))), 40));
  tap('#btn-menu', LT('export') + 0.2); tap('#m-blueprint', LT('export') + 0.75, null, 0.35);
  tap('#bp-floors [data-v="all"]', LT('export') + 1.8, null, 0.45);
  callout('<i>Blueprint</i>with all dimensions, as an image', LT('export') + 0.3, LT('shop') - 0.1);
  at(LT('shop') - 0.05, () => { $a('#bp-dlg')?.close(); });
  tap('#btn-menu', LT('shop') + 0.25, null, 0.35); tap('#m-shop', LT('shop') + 0.75, null, 0.3);
  callout('<i>Shopping list</i>find similar furniture in shops', LT('shop') + 0.3, LT('save') - 0.1);
  at(LT('save') - 0.05, () => { $a('#shop-dlg')?.close(); });
  tap('#btn-menu', LT('save') + 0.3, null, 0.35); hover('#m-export', LT('save') + 0.75, LT('save') + 1.1);
  callout('<i>Project file</i>save it and open it again any time', LT('save') + 0.4, LT('device') - 0.1);
  at(LT('device') - 0.1, () => { const m = $a('#menu-pop'); if (m && !m.hidden) $a('#btn-menu')?.click(); });
  callout('<i>Private</i>your plans stay on your device', LT('device') + 0.1, LT('works') - 0.1);
  // Rechner + Handy
  at(LT('works'), () => { CUR.show = 0; setCard({ op: 1, s: 0.6, rx: 4, ry: 14, x: -190, y: 10, rad: 14, blur: 0, br: 1 });
    loadState(R2(), { roof: 'sattel', roofFloor: true }); R2().setMode('3d'); threeReady(R2()); R2().setWhole(true); papp.contentWindow.document.body.classList.remove('vclean');
    setPhone({ op: 1, s: 0.56, x: 340, y: 0, ry: -14, rx: 3 }); });
  during(LT('works'), LT('p12'), t => { const u = seg(t, LT('works'), LT('p12')); setCard({ ry: lerp(14, 9, sm(u)) }); setPhone({ ry: lerp(-14, -8, sm(u)) });
    orbit(r(), [6, 2.6, 4.5], 26, 9, lerp(0.4, 0.8, u), 42); orbit(R2(), [6, 2.8, 4.5], 34, 12, lerp(0.9, 0.5, u), 46); });
  cue(text('<span class="lg-sub">Computer · tablet · phone</span>', { top: '612px' }, 'center'), LT('works') + 0.3, LT('p12') - 0.3, { di: 0.6, y: 10, blur: 8 });
  fadeK.push([LT('p12') - 0.35, 0], [LT('p12') - 0.05, 1], [LT('p12') + 0.05, 1], [LT('p12') + 0.5, 0]);

  /* =================== ABSPANN =================== */
  const tA = LT('p12'), END = LV.OFF + LV.VO + LV.TAIL;
  at(tA, () => { setPhone({ op: 0 }); CUR.show = 0; setCard({ ...UI, s: 1.03, blur: 5, br: 0.42 }); clean(true); LOOK = 'day'; loadState(r(), { roof: 'sattel', roofFloor: true, night: true }, s => withGarden(s)); r().setWhole(true); r().build3D(); });
  during(tA, END, t => orbit(r(), [6, 2.4, 6], 31, 9, lerp(0.25, 0.7, seg(t, tA, END)), 40));
  { const lg = text(`<span class="applogo">${APP_ICON}<span class="mega" style="font-size:96px">Raum<span>planer</span></span></span>`, { top: '170px' }, 'center');
    lg.el.querySelector('svg').style.width = '92px'; lg.el.querySelector('svg').style.height = '92px'; cue(lg, tA + 0.2, 999, { di: 1.2, blur: 16, sc: 0.06 }); }
  cue(text('<span class="lg-sub">Plan first. Then build.</span>', { top: '300px' }, 'center lg-end'), tA + 0.9, 999, { di: 1.0, y: 12, blur: 10 });
  cue(text('<div class="lg-chips"><b style="opacity:1">Free</b><b style="opacity:1">No sign-up</b></div>', { top: '356px' }, 'center'), LT('nosign'), 999, { di: 0.6, y: 10, blur: 6 });
  cue(text('<span class="lg-url">designstraub.github.io/raumplaner</span>', { top: '420px' }, 'center lg-end'), LT('link'), 999, { di: 0.8, y: 10, blur: 8 });
  cue(text('<span class="lg-q">What should I build next? Tell me in the comments.</span>', { top: '482px' }, 'center lg-end'), LT('tell') + 0.2, 999, { di: 0.8, y: 10, blur: 8 });
  cue(text(`${heartSVG(38)}<div class="eyebrow" style="margin-top:10px;font-size:12px">OneHumanity Labs</div>`, { top: '560px' }, 'center'), LT('next') + 0.6, 999, { di: 1.0 });
  fadeK.push([END - 1.0, 0], [END, 1]);
  // Zwischentitel-Blenden nur, wo nicht schon eine Blende liegt; alle Spuren zeitlich sortieren
  for (let i = 0; i < CFADE.length; i += 3) if (!fadeK.some(k => Math.abs(k[0] - CFADE[i + 1][0]) < 0.7)) fadeK.push(CFADE[i], CFADE[i + 1], CFADE[i + 2]);
  fadeK.sort((a, b) => a[0] - b[0]); flashK.sort((a, b) => a[0] - b[0]);
  window.LONG_T = { OFF: LV.OFF, END, chapters: window.LONG_CHAPTERS() };
  console.log('LONG_T ' + JSON.stringify(window.LONG_T));
  return END;
}
