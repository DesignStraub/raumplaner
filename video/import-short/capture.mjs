// Nimmt den echten Bild-Import der App am Handy auf (englisch) und speichert das gebaute Haus als GLB für Blender.
//   node video/import-short/capture.mjs     → video/out/import/{ui/*.png, plan.png, haus.glb, dach.glb, haus.json}
import puppeteer from '../node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), out = path.join(root, 'video/out/import'); fs.mkdirSync(out + '/ui', { recursive: true });
execFileSync('python3', [here + '/plan.py', out + '/plan.svg']);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 120000, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars'] });
const page = await browser.newPage(); page.on('pageerror', e => console.log('[err]', e.message));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('rp-gfx', JSON.stringify({ mode: 'high' })); localStorage.setItem('rp-theme', 'light'); localStorage.setItem('rp-lang', 'en'); localStorage.setItem('rp-guide', 'done'); } catch {} });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?debug&lang=en`); await page.waitForFunction('window.__rp', { timeout: 30000 });
const sleep = ms => new Promise(r => setTimeout(r, ms)), shot = n => page.screenshot({ path: `${out}/ui/${n}.png` });
await page.evaluate(() => { document.getElementById('splash')?.remove(); document.body.classList.remove('booting'); });
const plan = await page.evaluate(async () => { const i = new Image(); i.src = '/video/out/import/plan.svg'; await i.decode(); const c = document.createElement('canvas'); c.width = 1600; c.height = 1500; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/png'); });
fs.writeFileSync(out + '/plan.png', Buffer.from(plan.split(',')[1], 'base64'));
await page.evaluate(() => __rp.openPicDialog()); await sleep(600); await shot('01-leer');
await page.evaluate(async () => { const b = await (await fetch('/video/out/import/plan.png')).blob(); __rp.addPics([new File([b], 'floorplan.png', { type: 'image/png' })]); }); await sleep(350); await shot('02-liest');
await page.waitForFunction(() => __rp.PIC.list[0].state === 'done' || __rp.PIC.list[0].state === 'error', { timeout: 60000 }); await sleep(500);
console.log(await page.evaluate(() => { const p = __rp.PIC.list[0], q = p.result; return JSON.stringify([p.error, q?.massstab, q?.raeume?.map(x => x.name + ' ' + x.m2 + '/' + x.m2Plan), q?.oeffnungen?.map(o => [o.typ, o.x, o.y, o.breite, o.aussen])]); }));
await shot('03-fertig');
await page.evaluate(() => document.querySelector('[data-g=form]').click()); await sleep(900); await page.evaluate(() => document.activeElement?.blur()); await shot('04-raeume');
// dieselbe Ansicht nur mit dem Bild, für die Scan-Linie im Video
await page.evaluate(() => { const st = document.createElement('style'); st.id = 'nur-bild'; st.textContent = '#pic-edit .stage *:not(image){visibility:hidden}#pic-edit .stage image{visibility:visible;opacity:1!important}'; document.head.append(st); }); await sleep(150); await shot('04a-bild'); await page.evaluate(() => document.getElementById('nur-bild').remove());
const mitte = n => page.evaluate(n => { const e = [...document.querySelectorAll('#pic-edit polygon')].find(x => x.getAttribute('aria-label') === n), r = e.getBoundingClientRect(); return [r.x + r.width * 0.5, r.y + r.height * 0.72]; }, n);
const a = await mitte('Living'), b = await mitte('Kitchen'); fs.writeFileSync(out + '/tipps.json', JSON.stringify({ a, b, w: 390, h: 844 }));
await page.touchscreen.tap(...a); await sleep(300); await shot('05-gewaehlt'); await page.touchscreen.tap(...b); await sleep(300); await shot('06-verbunden');
await page.evaluate(() => document.querySelector('#pic-edit [data-g=ok]').click()); await sleep(300); await shot('07-liste');
await page.evaluate(() => document.querySelector('#pic-dlg [data-g=go]').click()); await sleep(1200); await shot('08-plan');
// Der Wechsel von Handy auf Desktop lädt die Seite neu, deshalb zuerst umschalten und das Haus mitnehmen
const haus = await page.evaluate(() => JSON.stringify(__rp.state));
await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
await sleep(1500); await page.waitForFunction('window.__rp', { timeout: 30000 }); await page.evaluate(h => { __rp.state = JSON.parse(h); }, haus);
// 3D: eingerichtetes Haus ohne Dach und einmal mit Dach
// Für die Kamera noch etwas umgestellt (alles Möbel aus dem Katalog der App)
await page.evaluate(() => { const R = __rp, s = R.state, f = s.floors[0], D = Math.PI / 2, I = (type, x, y, rot = 0, color, ex = {}) => ({ id: R.uid(), type, name: R.FURN[type].name, x, y, rot, color: color || R.FURN[type].color, ...ex });
  f.items = f.items.filter(i => i.y > 5.14).concat([
    I('ecksofa', 2.6, 0.75, 0, '#b9b2a6'), I('teppich', 2.6, 2.3, 0, '#d8cbb4', { w: 2.9, d: 2.0 }), I('couchtisch', 2.6, 2.35, 0), I('tv', 2.4, 4.82, Math.PI, '#2f3135'), I('sessel', 4.55, 2.5, D * 1.1, '#b5673f'), I('lampe', 0.45, 3.9), I('pflanze', 0.5, 0.5), I('pflanze', 4.55, 0.5), I('regal', 0.3, 4.6, Math.PI),
    I('teppich', 6.35, 2.0, D, '#b9a58a', { w: 2.8, d: 1.9 }), I('esstisch', 6.35, 2.0, D, '#a57a50'), I('stuhl', 5.8, 1.55, -D), I('stuhl', 5.8, 2.45, -D), I('stuhl', 6.9, 1.55, D), I('stuhl', 6.9, 2.45, D),
    I('kueche', 9.1, 0.44, 0), I('kuehlschrank', 10.9, 0.46, 0), I('kuecheninsel', 9.2, 2.3, 0, '#2f3b45'), I('barhocker', 8.7, 3.05), I('barhocker', 9.7, 3.05), I('sideboard', 8.6, 4.8, Math.PI, '#8a6a4a'), I('pflanze', 10.8, 4.6),
    I('teppich', 2.1, 7.6, 0, '#c9b49a', { w: 2.4, d: 1.3 })]);
  s.world.roof = { ...s.world.roof, type: 'sattel', pitch: 35, knee: 0.4, attic: true, spec: { tex: 'anthrazit', color: '#3c3f44' } }; R.state = s; });
const glb = async (name, js) => { const r = await page.evaluate(async (js) => { const R = __rp; await (0, eval)(`(async R=>{${js}})`)(R); await new Promise(s => setTimeout(s, 2500));
    const { GLTFExporter } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js'); const T = R.THREE, w = R.T3.world;
    w.traverse(o => { const u = o.userData || {}; o.name = u.kind ? `${u.kind}_${u.id || ''}` : o.name || (o.isMesh ? 'mesh' : 'grp'); });
    const info = []; w.traverse(o => { if (o.isMesh && info.length < 400) info.push([o.name, o.parent?.name, Array.isArray(o.material) ? o.material.length : o.material.type, o.visible]); });
    const alt = []; w.traverse(o => { alt.push([o, o.userData]); o.userData = {}; });
    const buf = await new GLTFExporter().parseAsync(w, { binary: true, onlyVisible: true, maxTextureSize: 1024 }); alt.forEach(([o, u]) => { o.userData = u; });
    let s = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return { b: btoa(s), info, un: R.T3.unplaced.length }; }, js);
  fs.writeFileSync(`${out}/${name}.glb`, Buffer.from(r.b, 'base64')); console.log(name, 'nicht gesetzt:', r.un, (r.b.length * 0.75 / 1e6).toFixed(1) + ' MB'); return r.info; };
const info = await glb('haus', "R.state.world.env='none'; R.setMode('3d'); await new Promise(s=>setTimeout(s,4000)); R.setWhole(false)");
fs.writeFileSync(out + '/haus.json', JSON.stringify({ state: await page.evaluate(() => __rp.state), info })); await shot('09-3d');
await glb('dach', "R.setWhole(true); await new Promise(s=>setTimeout(s,800))"); await shot('10-dach');
await browser.close(); server.close(); console.log('fertig');
