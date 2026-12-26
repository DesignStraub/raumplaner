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
    const v = seite.getViewport({ scale: 1 }); return { w: v.width, h: v.height, male: (c, w) => seite.render({ canvasContext: c, canvas: c.canvas, viewport: seite.getViewport({ scale: w / v.width }) }).promise };
  }
  let b; try { b = await createImageBitmap(datei, { imageOrientation: 'from-image' }); } catch { throw new Error('Dieses Bildformat kann der Browser nicht lesen. Bitte als JPG oder PNG speichern.'); }
  return { w: b.width, h: b.height, male: (c, w, h) => c.drawImage(b, 0, 0, w, h), zu: () => b.close() };
}
async function grau(bild, seite) {
  const f = seite / Math.max(bild.w, bild.h), w = Math.max(1, Math.round(bild.w * f)), h = Math.max(1, Math.round(bild.h * f)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; await bild.male(x, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  return { g, w, h };
}
let leser = null;
const texter = () => leser ||= import(TESSERACT).then(async m => { const w = await (m.default || m).createWorker('deu', 1); await w.setParameters({ tessedit_pageseg_mode: '11' }); return w; }).catch(e => { leser = null; throw e; });
async function zeilen(w, g, b, h) {
  const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'), I = x.createImageData(b, h);
  for (let i = 0; i < g.length; i++) { I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = g[i]; I.data[i * 4 + 3] = 255; } x.putImageData(I, 0, 0);
  const { data } = await w.recognize(c, {}, { blocks: true, text: false });
  return (data.blocks || []).flatMap(k => k.paragraphs.flatMap(p => p.lines)).map(l => ({ t: l.text.trim(), s: l.confidence, ...l.bbox })).filter(l => l.s >= 45 && /[\p{L}\d]/u.test(l.t));
}
async function lies(bild, max) { // einmal nur die Buchstaben, einmal das ganze Bild; je Stelle gewinnt die sicherere Lesung
  const w = await texter(), k = await grau(bild, max), sauber = await rechne('nurText', k.g, k.w, k.h), out = await zeilen(w, sauber, k.w, k.h);
  for (const z of await zeilen(w, k.g, k.w, k.h)) { if (z.s < 75) continue; const i = out.findIndex(o => o.x0 < z.x1 && o.x1 > z.x0 && o.y0 < z.y1 && o.y1 > z.y0); if (i < 0) out.push(z); else if (z.s > out[i].s && z.t.length >= out[i].t.length) out[i] = z; }
  return { texte: out, w: k.w };
}
export async function leseBild(datei, { art = null } = {}) {
  const bild = await oeffne(datei);
  try {
    const k = await grau(bild, 1200);
    if (art !== 'plan' && !await rechne('istZeichnung', k.g, k.w, k.h)) return { art: 'nichts', grund: 'foto' };
    const handy = matchMedia('(pointer: coarse)').matches; let texte = [], ohneText = false;
    try { const r = await lies(bild, handy ? 1800 : 2400), f = k.w / r.w; texte = r.texte.map(t => ({ t: t.t, x0: t.x0 * f, x1: t.x1 * f, y0: t.y0 * f, y1: t.y1 * f })); }
    catch (e) { console.warn('Texterkennung:', e); ohneText = true; }
    const plan = await rechne('lesePlan', { ...k, texte }, {});
    if (!plan.raeume.length) return { art: 'nichts', grund: 'keine-raeume' };
    if (ohneText) plan.hinweise.push({ art: 'ohne-text' });
    return { art: 'plan', ...plan };
  } finally { bild.zu?.(); }
}
export async function fertig() { // Speicher freigeben, wenn der Dialog zugeht
  arbeiter?.terminate(); arbeiter = null; const l = leser; leser = null; try { (await l)?.terminate(); } catch { /* war nie bereit */ }
}
