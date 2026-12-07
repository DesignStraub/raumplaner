// Debug: App mit Vorzeigehaus laden und Ansichten fotografieren.
//   node _shot.mjs OUTPREFIX 'optsJSON' '[[px,py,pz,tx,ty,tz,fov?],...]'
//   opts: alles für buildDemoState, dazu cut (Wandschnitt), whole (ganzes Haus), strip (Lounge leer), vw/vh (Fenstergröße), lang, night
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [out, optsS, viewsS] = process.argv.slice(2);
const opts = JSON.parse(optsS || '{}');
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: opts.vw || 1000, height: opts.vh || 700 });
page.on('pageerror', e => console.log('[err]', e.message));
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('rp-gfx', JSON.stringify({ mode: 'high' })); localStorage.setItem('rp-theme', 'light'); } catch {} });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?debug&lang=${opts.lang || 'de'}`);
await page.waitForFunction('window.__rp', { timeout: 30000 });
await page.addScriptTag({ url: '/video/demo-state.js' });
const info = await page.evaluate(o => {
  document.getElementById('splash')?.remove(); document.body.classList.remove('booting');
  if (o.clean) { const st = document.createElement('style'); st.textContent = 'body>header,aside,.floorbar,.statusbar,.mobilebar,.zoombox,#toast,.cine-bar{display:none!important} main{inset:0!important}'; document.head.append(st); }
  const r = window.__rp, s = window.buildDemoState(o);
  if (o.strip) { const f = s.floors[0]; f.items = f.items.filter(it => !(it.x > 7 && it.y > 6)); }
  r.state = s;
  const rf = r.state.floors.find(f => f.roof); let dropped = [];
  if (rf) { dropped = rf.items.filter(it => r.itemRoofClash(it, rf)).map(it => it.type); rf.items = rf.items.filter(it => !r.itemRoofClash(it, rf)); }
  r.setMode('3d'); r.T3.introDone = true; r.setWhole(o.whole !== false); if (o.cut !== undefined) r.T3.cut = o.cut; r.build3D();
  return { dropped, unplaced: (r.T3.unplaced || []).map(u => u.o.name + ': ' + u.reason) };
}, opts);
console.log(JSON.stringify(info));
await new Promise(r => setTimeout(r, 2500));
let i = 0;
for (const v of JSON.parse(viewsS)) {
  await page.evaluate(v => { const r = window.__rp, T3 = r.T3; T3.fly = null; T3.camera.position.set(v[0], v[1], v[2]); T3.controls.target.set(v[3], v[4], v[5]); if (v[6]) r.setFov(v[6]); T3.controls.update(); T3.dirty = true; }, v);
  await new Promise(r => setTimeout(r, 900));
  await page.screenshot({ path: `${out}-${i++}.png` });
}
await browser.close(); server.close();
