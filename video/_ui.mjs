// Debug: App in 1920×1080 mit sichtbarer Oberfläche laden, Schritte ausführen, nach jedem Schritt fotografieren.
//   node _ui.mjs OUTPREFIX steps.json      steps = [{ js: "...", wait: ms, shot: true }]
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [out, stepsF] = process.argv.slice(2);
const steps = JSON.parse(fs.readFileSync(stepsF, 'utf8'));
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: +(process.env.VW||1280), height: +(process.env.VH||720) });
page.on('pageerror', e => console.log('[err]', e.message));
page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('>')) console.log('[log]', m.text().slice(0, 400)); });
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('rp-gfx', JSON.stringify({ mode: 'high' })); localStorage.setItem('rp-theme', 'light'); localStorage.setItem('rp-lang', 'en'); localStorage.setItem('rp-guide', 'done'); } catch {} });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?debug&lang=en`);
await page.waitForFunction('window.__rp', { timeout: 30000 });
await page.addScriptTag({ url: '/video/demo-state.js' });
await page.evaluate(() => { document.getElementById('splash')?.remove(); document.body.classList.remove('booting'); });
let i = 0;
for (const s of steps) {
  if (s.js) { try { const v = await page.evaluate(s.js); if (v !== undefined) console.log(`#${i}`, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { console.log(`#${i} FEHLER`, e.message.slice(0, 300)); } }
  await new Promise(r => setTimeout(r, s.wait ?? 700));
  if (s.shot !== false) await page.screenshot({ path: `${out}-${String(i).padStart(2, '0')}.png` });
  i++;
}
await browser.close(); server.close();
