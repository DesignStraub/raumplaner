// Bild-Import ganz ohne Server: Der Plan wird auf dem Gerät gelesen. Nur die Texterkennung selbst (Tesseract) und bei PDFs
// der PDF-Leser kommen beim ersten Mal vom CDN; das Bild verlässt das Gerät nicht.
const CDN = 'https://cdn.jsdelivr.net/npm/', TESSERACT = CDN + 'tesseract.js@7.0.0/dist/tesseract.esm.min.js', PDF = CDN + 'pdfjs-dist@6.5.438/build/';

let arbeiter = null, nr = 0; const offen = new Map();
function rechne(was, ...args) {
  if (!arbeiter) {
    arbeiter = new Worker(new URL('./plan-worker.mjs', import.meta.url), { type: 'module' });
    arbeiter.onmessage = ({ data }) => { const p = offen.get(data.id); offen.delete(data.id); data.fehler ? p.nein(new Error(data.fehler)) : p.ok(data.ok); };
    arbeiter.onerror = () => { for (const p of offen.values()) p.nein(new Error('Die Erkennung konnte nicht starten.')); offen.clear(); arbeiter = null; };
  }
  return new Promise((ok, nein) => { offen.set(++nr, { ok, nein }); arbeiter.postMessage({ id: nr, was, args }); });
}
async function oeffne(datei) { // → { w, h, male(ctx, w, h) }
  if (/pdf$/i.test(datei.type) || /\.pdf$/i.test(datei.name || '')) {
    let pdf; try { pdf = await import(PDF + 'pdf.min.mjs'); } catch { throw new Error('Der PDF-Leser konnte nicht geladen werden. Bist du online?'); }
    pdf.GlobalWorkerOptions.workerSrc = PDF + 'pdf.worker.min.mjs';
    let seite; try { seite = await (await pdf.getDocument({ data: await datei.arrayBuffer() }).promise).getPage(1); } catch { throw new Error('Das PDF ließ sich nicht lesen.'); }
    const v = seite.getViewport({ scale: 1 }); return { pdf: true, w: v.width, h: v.height, male: (c, w, h, x = 0, y = 0) => seite.render({ canvasContext: c, canvas: c.canvas, viewport: seite.getViewport({ scale: w / v.width, offsetX: x, offsetY: y }) }).promise };
  }
  let b; try { b = await createImageBitmap(datei, { imageOrientation: 'from-image' }); } catch { throw new Error('Dieses Bildformat kann der Browser nicht lesen. Bitte als JPG oder PNG speichern.'); }
  return { w: b.width, h: b.height, male: (c, w, h, x = 0, y = 0) => c.drawImage(b, x, y, w, h), zu: () => b.close() };
}
async function ansicht(bild) { // PDFs kann die Seite nicht direkt anzeigen: Bild zum Unterlegen
  const f = 1400 / Math.max(bild.w, bild.h), c = document.createElement('canvas'); c.width = Math.round(bild.w * f); c.height = Math.round(bild.h * f); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  await bild.male(x, c.width, c.height); return new Promise(ok => c.toBlob(ok, 'image/png'));
}
async function grau(bild, seite, [x0, y0, x1, y1] = [0, 0, 1, 1]) { // auf Wunsch nur ein Ausschnitt (Anteile 0–1)
  const f = seite / Math.max(bild.w * (x1 - x0), bild.h * (y1 - y0)), W = Math.max(1, Math.round(bild.w * f)), H = Math.max(1, Math.round(bild.h * f)), w = Math.max(1, Math.round(W * (x1 - x0))), h = Math.max(1, Math.round(H * (y1 - y0))), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; await bild.male(x, W, H, -x0 * W, -y0 * H);
  const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), bunt = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i++) { const r = d[i * 4], n = d[i * 4 + 1], b = d[i * 4 + 2]; g[i] = 0.299 * r + 0.587 * n + 0.114 * b; bunt[i] = Math.max(r, n, b) - Math.min(r, n, b); }
  return { g, bunt, w, h };
}
let leser = null;
const texter = () => leser ||= import(TESSERACT).then(async m => { const w = await (m.default || m).createWorker('deu', 1); await w.setParameters({ tessedit_pageseg_mode: '11' }); return w; }).catch(e => { leser = null; throw e; });
async function zeilen(w, g, b, h) {
  const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'), I = x.createImageData(b, h);
  for (let i = 0; i < g.length; i++) { I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = g[i]; I.data[i * 4 + 3] = 255; } x.putImageData(I, 0, 0);
  const { data } = await w.recognize(c, {}, { blocks: true, text: false });
  return (data.blocks || []).flatMap(k => k.paragraphs.flatMap(p => p.lines)).map(l => ({ t: l.text.trim(), s: l.confidence, ...l.bbox })).filter(l => l.s >= 45 && /[\p{L}\d]/u.test(l.t));
}
const gleich = (a, b) => { const x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), y = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return x > 0 && y > 0 && x * y > 0.35 * Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)); }; // dieselbe Textstelle?
async function lies(bild, max, teil, schnell) { // einmal nur die Buchstaben, einmal das ganze Bild; je Stelle gewinnt die sicherere Lesung
  const w = await texter(), k = await grau(bild, max, teil), sauber = await rechne('nurText', k.g, k.w, k.h), out = await zeilen(w, sauber, k.w, k.h);
  if (!schnell) for (const z of await zeilen(w, k.g, k.w, k.h)) { if (z.s < 75) continue; const i = out.findIndex(o => o.x0 < z.x1 && o.x1 > z.x0 && o.y0 < z.y1 && o.y1 > z.y0); if (i < 0) out.push(z); else if (z.s > out[i].s && z.t.length >= out[i].t.length) out[i] = z; }
  return { texte: out, w: k.w };
}
export async function leseBild(datei, { art = null } = {}) {
  const bild = await oeffne(datei);
  try {
    let k = await grau(bild, 1200); const teil = await rechne('bereich', k) || [0, 0, 1, 1], fein = Math.max(bild.w, bild.h);
    if (art !== 'plan' && !await rechne('istZeichnung', k.g, k.w, k.h)) return { art: 'nichts', grund: 'foto' };
    if (fein > 1300) k = await grau(bild, Math.min(2000, fein));
    const handy = matchMedia('(pointer: coarse)').matches; let texte = [], ohneText = false, setze;
    try { // der Plan selbst in hoher Auflösung, der Rest (Titel, Geschoss, Wohnfläche) grob
      setze = (r, [x0, y0, x1, y1]) => { const f = k.w * (x1 - x0) / r.w; return r.texte.map(t => ({ t: t.t, x0: x0 * k.w + t.x0 * f, x1: x0 * k.w + t.x1 * f, y0: y0 * k.h + t.y0 * f, y1: y0 * k.h + t.y1 * f })); };
      texte = setze(await lies(bild, Math.round(Math.min(handy ? 1800 : 2400, Math.max(1400, 3 * Math.max(bild.w * (teil[2] - teil[0]), bild.h * (teil[3] - teil[1]))))), teil), teil);
      if ((teil[2] - teil[0]) * (teil[3] - teil[1]) < 0.9) { const ganz = [0, 0, 1, 1]; texte.push(...setze(await lies(bild, 1500, ganz, true), ganz).filter(t => { const x = (t.x0 + t.x1) / 2 / k.w, y = (t.y0 + t.y1) / 2 / k.h; return x < teil[0] || x > teil[2] || y < teil[1] || y > teil[3]; })); }
    }
    catch (e) { console.warn('Texterkennung:', e); ohneText = true; }
    let plan = await rechne('lesePlan', { ...k, texte }, {});
    if (!ohneText && plan.raeume.length) try { // Räume ohne Namen einzeln vergrößert nachlesen
      const neu = [], ab = performance.now(); for (const t of await rechne('namenlos', plan, k.w, k.h)) { if (performance.now() - ab > (handy ? 4000 : 5000)) break;
        for (const z of setze(await lies(bild, Math.round(Math.min(1300, Math.max(500, 4 * Math.max(bild.w * (t[2] - t[0]), bild.h * (t[3] - t[1]))))), t), t)) if (z.x0 > (t[0] + 0.004) * k.w && z.x1 < (t[2] - 0.004) * k.w && await rechne('raumtext', z.t) && !texte.concat(neu).some(o => gleich(o, z) && o.t.length >= z.t.length)) neu.push(z); }
      if (neu.length) { const alt = texte.filter(o => !neu.some(z => gleich(o, z))), p = await rechne('lesePlan', { ...k, texte: [...alt, ...neu] }, {}); if (p.raeume.length && p.punkte >= plan.punkte) plan = p; }
    } catch (e) { console.warn('Nachlesen:', e); }
    if (!plan.raeume.length) return { art: 'nichts', grund: 'keine-raeume' };
    if (ohneText) plan.hinweise.push({ art: 'ohne-text' });
    return { art: 'plan', ...plan, ...(bild.pdf ? { ansicht: await ansicht(bild).catch(() => null) } : {}) };
  } finally { bild.zu?.(); }
}
export async function fertig() { // Speicher freigeben, wenn der Dialog zugeht
  arbeiter?.terminate(); arbeiter = null; const l = leser; leser = null; try { (await l)?.terminate(); } catch { /* war nie bereit */ }
}
