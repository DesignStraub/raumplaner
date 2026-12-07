// Debug: App mit Vorzeigehaus laden und Ansichten fotografieren. node _shot.mjs OUTPREFIX 'optsJSON' 'views JSON [[px,py,pz,tx,ty,tz],...]'
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [out, optsS, viewsS] = process.argv.slice(2);
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: 1000, height: 700 });
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?debug`);
await page.waitForFunction('window.__rp', { timeout: 30000 });
await page.addScriptTag({ url: '/video/demo-state.js' });
await page.evaluate(o => { document.getElementById('splash')?.remove(); document.body.classList.remove('booting'); const r = window.__rp; r.state = window.buildDemoState(o); r.setMode('3d'); r.T3.introDone = true; r.setWhole(true); }, JSON.parse(optsS || '{}'));
await new Promise(r => setTimeout(r, 2500));
let i = 0;
for (const v of JSON.parse(viewsS)) {
  await page.evaluate(v => { const T3 = window.__rp.T3; T3.fly = null; T3.camera.position.set(v[0], v[1], v[2]); T3.controls.target.set(v[3], v[4], v[5]); T3.controls.update(); T3.dirty = true; }, v);
  await new Promise(r => setTimeout(r, 700));
  await page.screenshot({ path: `${out}-${i++}.png` });
}
await browser.close(); server.close();
