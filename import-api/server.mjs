#!/usr/bin/env node
// Bild-Import für den Raumplaner: kleiner Server nur für diesen Rechner (127.0.0.1), ohne weitere Pakete.
// Liefert die App unter http://localhost:8790 aus und liest Bilder unter POST /api/import. Bilder verlassen den Rechner nicht.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { lesePlan } from './plan.mjs';
import { leseFoto, bildmodell } from './foto.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url)), PORT = +process.env.PORT || 8790, start = promisify(execFile), MAX = 25 * 1024 * 1024;
const CACHE = path.join(HIER, '.cache'), QUELLE = path.join(HIER, 'sehen.swift'), SEHEN = path.join(CACHE, 'sehen');

async function vorbereiten() { // Bildleser einmal übersetzen und das Texterkennungsmodell vorwärmen (erster Aufruf dauert bis zu einer Minute)
  if (process.platform !== 'darwin') throw new Error('Der Bildleser nutzt die Texterkennung von macOS und läuft daher nur auf dem Mac.');
  fs.mkdirSync(CACHE, { recursive: true });
  if (!fs.existsSync(SEHEN) || fs.statSync(SEHEN).mtimeMs < fs.statSync(QUELLE).mtimeMs) {
    console.log('Bildleser wird eingerichtet (nur beim ersten Start) …');
    await start('swiftc', ['-O', QUELLE, '-o', SEHEN]).catch(e => { throw new Error('swiftc fehlt oder schlägt fehl. Einmal „xcode-select --install“ ausführen. ' + (e.stderr || '').slice(0, 300)); });
  }
  const probe = path.join(CACHE, 'probe.pgm'); fs.writeFileSync(probe, Buffer.concat([Buffer.from('P5\n64 64\n255\n'), Buffer.alloc(4096, 255)]));
  await sehen(probe);
}
async function sehen(datei) {
  const n = path.join(os.tmpdir(), 'raumplaner-' + randomUUID()), raw = n + '.raw', jpg = n + '.jpg';
  try { const { stdout } = await start(SEHEN, [datei, raw, jpg], { maxBuffer: 8e6, timeout: 120000 }); const j = JSON.parse(stdout), d = new Uint8Array(fs.readFileSync(raw)), n = j.w * j.h; return { ...j, g: d.subarray(0, n), bunt: d.subarray(n), jpg: fs.readFileSync(jpg) }; }
  catch (e) { throw Object.assign(new Error((e.stderr || '').trim() || 'Das Bild ließ sich nicht lesen.'), { status: 422 }); }
  finally { for (const f of [raw, jpg]) fs.rmSync(f, { force: true }); }
}
let bereit = null, reihe = Promise.resolve();
async function importiere(daten, { art, wohnflaeche }) {
  await bereit; const datei = path.join(os.tmpdir(), 'raumplaner-' + randomUUID());
  try {
    fs.writeFileSync(datei, daten, { mode: 0o600 }); const b = await sehen(datei);
    const plan = art === 'foto' ? null : lesePlan(b, { wohnflaeche });
    // Die meisten Räume beschriftet: sicher ein Grundriss, das Bildmodell ist dann nicht nötig
    const benannt = plan ? plan.raeume.filter(r => r.erkannt || r.m2Plan).length : 0, sicher = benannt > 1 && benannt >= plan.raeume.length * 0.6;
    if (plan && (art === 'plan' || sicher)) return plan.raeume.length ? { art: 'plan', ...plan } : { art: 'nichts', grund: 'keine-raeume' };
    const f = await leseFoto(b.jpg);
    if (f.fehler) return plan?.raeume.length > 1 && plan.raeume.length < 25 && plan.punkte > -4 ? { art: 'plan', ...plan } : { art: 'nichts', grund: f.fehler };
    if (f.art === 'grundriss') return plan?.raeume.length ? { art: 'plan', ...plan } : { art: 'nichts', grund: 'keine-raeume' };
    return f.art === 'raumfoto' || art === 'foto' ? { ...f, art: 'foto' } : { art: 'nichts', grund: f.art };
  } finally { fs.rmSync(datei, { force: true }); }
}

const antwort = (res, status, o) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(JSON.stringify(o)); };
const koerper = req => new Promise((ok, nein) => { const t = []; let n = 0; req.on('data', d => { n += d.length; if (n > MAX) { nein(Object.assign(new Error('Das Bild ist größer als 25 MB.'), { status: 413 })); req.resume(); } else t.push(d); }); req.on('end', () => ok(Buffer.concat(t))); req.on('error', nein); });
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]), EIGEN = new Set([...HOSTS].map(h => 'http://' + h));
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

http.createServer(async (req, res) => {
  try {
    // Fremde Webseiten sollen den Dienst nicht benutzen können (Host und Origin müssen von hier sein)
    if (!HOSTS.has(req.headers.host) || (req.headers.origin && !EIGEN.has(req.headers.origin))) return antwort(res, 403, { fehler: 'Nur von diesem Rechner erreichbar.' });
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/status') { const m = await bildmodell(); return antwort(res, 200, { ok: true, dienst: 'raumplaner-import', fotos: m.ok, modell: m.modell || null, grund: m.grund || null }); }
    if (url.pathname === '/api/import') {
      if (req.method !== 'POST') return antwort(res, 405, { fehler: 'Bitte POST verwenden.' });
      if (!/^(image\/|application\/(pdf|octet-stream))/.test(req.headers['content-type'] || '')) return antwort(res, 415, { fehler: 'Bitte ein Bild oder PDF schicken.' });
      const daten = await koerper(req); if (!daten.length) return antwort(res, 400, { fehler: 'Kein Bild angekommen.' });
      const m2 = parseFloat((url.searchParams.get('wohnflaeche') || '').replace(',', '.')), art = url.searchParams.get('art');
      const lauf = reihe.then(() => importiere(daten, { art, wohnflaeche: m2 > 5 && m2 < 2000 ? m2 : null })); reihe = lauf.catch(() => {}); // Bilder nacheinander, damit der Speicher reicht
      return antwort(res, 200, await lauf);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return antwort(res, 405, { fehler: 'Nicht erlaubt.' });
    const p = url.pathname === '/' ? '/index.html' : url.pathname;
    if (p !== '/index.html' && !/^\/video\/[\w-]+\.js$|^\/import-api\/(plan|plan-worker|browser|waende)\.mjs$/.test(p)) return antwort(res, 404, { fehler: 'Nicht gefunden.' });
    const inhalt = fs.readFileSync(path.join(HIER, '..', p)); res.writeHead(200, { 'content-type': TYP[path.extname(p)], 'cache-control': 'no-store' }); res.end(req.method === 'HEAD' ? '' : inhalt);
  } catch (e) { if (!e.status) console.error(e); if (!res.headersSent) antwort(res, e.status || 500, { fehler: e.message }); }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} ist belegt – läuft der Import schon?` : e.message); process.exit(1); })
  .listen(PORT, '127.0.0.1', async () => {
    console.log(`Raumplaner mit Bild-Import: http://localhost:${PORT}`); bereit = vorbereiten(); bereit.catch(() => {});
    try { await bereit; } catch (e) { console.error(e.message); return; }
    const m = await bildmodell(); console.log(m.ok ? `Bereit. Raumfotos liest ${m.modell}.` : m.grund === 'ollama' ? 'Bereit für Grundrisse. Für Raumfotos zusätzlich Ollama starten.' : 'Bereit für Grundrisse. Für Raumfotos fehlt ein Bildmodell, z. B.: ollama pull gemma4:e4b');
  });
