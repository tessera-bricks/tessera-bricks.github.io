// Les vues fixes de la démo des formats : changer le relief en direct bloque la page plusieurs secondes.
// Site assemblé et servi, puis : node tools/scene-shots.mjs http://127.0.0.1:4321
// Écrit public/scene/ : add.jpg, relief-0..3.jpg et desert.json (le relief retenu, chargé par le viewer).
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const base = process.argv[2] ?? 'http://127.0.0.1:4321';
const out = new URL('../public/scene/', import.meta.url);
const desert = JSON.parse(readFileSync(new URL('../../runtime/model/defender-stage.json', import.meta.url)));
const RELIEF = [{}, { depth: 26 }, { depth: 26, shape: 1, floor_width: 10 }, { depth: 17, shape: 2, floor_width: 10, roughness: 3.2 }];
const variant = (change) => { const s = structuredClone(desert); Object.assign(s.ground.style.canyon, change);
  // sur l'anneau, les cascades tombent à plat sur le sol
  if (change.shape === 1) for (const w of Object.values(s.waterfalls)) w.enabled = false;
  return JSON.stringify(s); };
mkdirSync(out, { recursive: true });
writeFileSync(new URL('desert.json', out), variant(RELIEF[3]));

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=9336', `--user-data-dir=${mkdtempSync(tmpdir() + '/shots-')}`, 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) { await wait(200); try { target = (await (await fetch('http://127.0.0.1:9336/json')).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); pending.get(d.id)?.(d); };
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => {
  const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (d.result.exceptionDetails) throw new Error(d.result.exceptionDetails.exception.description);
};
await send('Emulation.setDeviceMetricsOverride', { width: 640, height: 360, deviceScaleFactor: 2, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: `${base}/docs/demarrer/installation/?backend=gl` });
await wait(2000);
await run(`(async () => {
  document.body.innerHTML = '<tessera-viewer src="/runtime/model/defender.mpd" ldraw="/runtime/model/ldraw" interactive="false" edges="false" style="position:fixed;inset:0;width:640px;height:360px"></tessera-viewer>';
  await import('/runtime/viewer/tessera-viewer.js');
  window.el = document.querySelector('tessera-viewer');
  await el.whenReady();
  window.home = await el.getCamera();
  el.shadowRoot.querySelector('.loader')?.remove();
})()`);
const shot = async (name, stage, d) => {
  await run(`(async () => {
    ${stage};
    await el.setCamera({ ...home, distance: home.distance * ${d}, yaw: 30, pitch: 17, fov: 48 });
  })()`);
  await wait(7000);
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  writeFileSync(new URL(name, out), Buffer.from(r.result.data, 'base64'));
  console.log(name);
};
await shot('add.jpg', `el.viewer.set_stage('none')`, 2.2);
for (const [i, change] of RELIEF.entries()) await shot(`relief-${i}.jpg`, `el.viewer.load_stage('desert', ${JSON.stringify(variant(change))})`, 3.1);
ws.close(); chrome.kill(); process.exit(0);
