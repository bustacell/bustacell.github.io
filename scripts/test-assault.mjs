#!/usr/bin/env node
/**
 * Browser test of /assault/ (local Chrome over CDP, no dependencies).
 *   node scripts/test-assault.mjs [--shots=<folder>] [--only=desktop,mobile,calm,flat]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const shots = arg('shots'), only = arg('only')?.split(',') || ['desktop', 'mobile', 'calm', 'flat'];
if (shots) fs.mkdirSync(shots, { recursive: true });
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0; const failures = [];
const check = (n, ok, d = '') => { if (ok) passed++; else { failures.push(n); console.log(`  FAIL ${n} ${JSON.stringify(d)}`); } };

const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const chromePath = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
if (!chromePath) throw new Error('Chrome not found. Set CHROME_PATH.');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'assault-test-'));
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', '--mute-audio', '--no-first-run', '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const exited = new Promise(resolve => chrome.once('exit', resolve));
const pf = path.join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !fs.existsSync(pf); i++) await sleep(100); await sleep(150);
const [port, bp] = fs.readFileSync(pf, 'utf8').trim().split('\n');
const ws = new WebSocket(`ws://127.0.0.1:${port}${bp}`); await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const wait = new Map(), errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { const p = wait.get(m.id); wait.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && m.params.response.url.startsWith(base)) errors.push(`${m.params.response.status} ${m.params.response.url}`);
});
const send = (method, params = {}, sessionId) => new Promise((a, b) => { const id = ++seq; wait.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

async function tab(url, { w = 1440, h = 900, calm = false, flat = false } = {}) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, s); await send('Runtime.enable', {}, s); await send('Network.enable', {}, s);
  await send('Network.setBlockedURLs', { urls: ['*gc.zgo.at*', '*goatcounter*', '*youtube*'] }, s);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }, s);
  if (calm) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
  if (flat) await send('Page.addScriptToEvaluateOnNewDocument', { source: 'HTMLCanvasElement.prototype.getContext = () => null;' }, s);
  await send('Page.navigate', { url: base + url }, s);
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  const until = async (x, ms = 15000) => { const t = Date.now(); for (;;) { try { if (await ev(x)) return true; } catch {} if (Date.now() - t > ms) return false; await sleep(80); } };
  const shot = async (n, full) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85, captureBeyondViewport: !!full, ...(full ? { clip: { x: 0, y: 0, width: w, height: await ev('document.documentElement.scrollHeight'), scale: 1 } } : {}) }, s); if (shots) fs.writeFileSync(path.join(shots, `${n}.jpg`), Buffer.from(r.data, 'base64')); return r.data; };
  const key = async (k) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k }, s); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k }, s); };
  return { ev, until, shot, key, close: () => send('Target.closeTarget', { targetId }) };
}
const READY = `document.querySelector('#tour')?.dataset.state==='ready' && +document.querySelector('#tour').dataset.frames>2`;
const CLICK = (q) => `document.querySelector('${q}').click()`;
/* share of the picture that is not background, read from a fresh frame */
const LIT = `new Promise(r=>{const c=document.querySelector('#stageCanvas');requestAnimationFrame(()=>{dispatchEvent(new Event('x'));const k=document.createElement('canvas');k.width=96;k.height=60;const g=k.getContext('2d');createImageBitmap(c).then(b=>{g.drawImage(b,0,0,96,60);const d=g.getImageData(0,0,96,60).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>60)n++;r(n/5760)})})})`;
const CUES = { 'as-hispeed': ['void', 'wind', 'heli'], 'as-overlord': ['gun', 'double', 'both', 'briefing'], 'as-oceanfloor': ['down', 'flood'], 'as-guardia': ['names', 'tank'], 'as-mazon': ['guards'], 'as-rook': ['chains', 'escape'], 'as-frigate': ['wire', 'guard'] };

const PARTS = {
  async desktop() {
    const t = await tab('/assault/'); await t.until(`document.querySelector('#tour').dataset.ready`);
    check('title', (await t.ev('document.title')).includes('Assault')); check('film links', await t.ev(`document.querySelectorAll('a[href^="https://www.youtube.com/watch?v=MybWXW3sUiw"]').length>=4`));
    if (shots) await t.shot('hero');
    await t.ev(`document.querySelector('#tour').scrollIntoView({behavior:'instant'})`); check('first map draws', await t.until(READY));
    for (const [m, cues] of Object.entries(CUES)) for (const c of cues) {
      await t.ev(CLICK(`#mapTabs [data-map="${m}"]`)); await t.ev(CLICK(`#cueList [data-cue="${c}"]`));
      const ok = await t.until(`${READY} && location.hash.includes('map=${m}&cue=${c}')`); await sleep(2100);
      check(`${m} ${c} opens`, ok, await t.ev('location.hash'));
      check(`${m} ${c} atlas link`, await t.ev(`document.querySelector('#atlasLink').getAttribute('href')==='../map-atlas/ut99/#map=${m}'`));
      const before = await t.shot(`d-${m}-${c}`);
      if (await t.ev(`!!document.querySelector('#cueRange')`)) { await t.ev(`{const i=document.querySelector('#cueRange');i.value=1000;i.dispatchEvent(new Event('input'))}`); await sleep(350); const after = await t.shot(`d-${m}-${c}-end`); check(`${m} ${c} slider changes the picture`, before !== after); check(`${m} ${c} slider in address`, await t.until(`location.hash.includes('v=1')`, 1500)); }
      if (await t.ev(`!!document.querySelector('#cueToggle')`)) { const a = await t.ev(`document.querySelector('#cueToggle').textContent`); await t.ev(CLICK('#cueToggle')); await sleep(450); await t.shot(`d-${m}-${c}-on`); check(`${m} ${c} toggle`, a !== await t.ev(`document.querySelector('#cueToggle').textContent`) && await t.until(`location.hash.includes('on=1')`, 1500)); }
    }
    await t.ev(CLICK('[data-map="as-mazon"]')); await t.until(READY); check('reactor posts do not answer', (await t.ev(`document.querySelector('#cueFacts').textContent`)).includes('0 of 29'));
    await t.ev(CLICK('[data-pick="crystal"]')); check('crystal posts answer', (await t.ev(`document.querySelector('#cueFacts').textContent`)).includes('5 of 29'));
    await t.ev(CLICK('[data-map="as-oceanfloor"]')); await t.until(READY); await t.ev(CLICK('[data-cue="flood"]')); await t.ev(CLICK('#cuePlay')); check('play runs to the end', await t.until(`document.querySelector('#cueRange').value==='1000'`, 14000)); check('water ends at 6 degrees', (await t.ev(`document.querySelector('#cueFacts').textContent`)).includes('Tilt now: 6°'));
    await sleep(300); await t.ev(`document.querySelector('#stageCanvas').focus()`); await t.key('ArrowLeft'); await t.key('+'); check('keys move the view and the address', await t.until(`location.hash.includes('cam=')`, 2000));
    const link = await t.ev('location.hash'), b = await tab(`/assault/${link}`); check('shared link opens', await b.until(READY)); await sleep(500); check('shared link keeps the state', await b.ev('location.hash') === link && await b.ev(`document.querySelector('#cueRange').value==='1000'`), [link, await b.ev('location.hash')]); await b.shot('d-shared'); await b.close();
    const bad = await tab('/assault/#map=nope&cue=x&cam=1,2'); await bad.ev(`document.querySelector('#tour').scrollIntoView({behavior:'instant'})`); check('bad link falls back', await bad.until(READY)); await bad.close();
    await t.ev(CLICK('[data-jump][href*="briefing"]')); check('evidence link opens the boat', await t.until(`document.querySelector('#mapName').textContent==='AS-Overlord' && location.hash.includes('briefing')`));
    await t.ev(`document.querySelector('#evidence').scrollIntoView({behavior:'instant'})`); await sleep(1300); const f = await t.ev(`document.querySelector('#tour').dataset.frames`); await sleep(500); check('no drawing off screen', f === await t.ev(`document.querySelector('#tour').dataset.frames`)); await t.shot('evidence');
    const local = await t.ev(`[...new Set([...document.querySelectorAll('a[href],img[src],link[href],script[src]')].map(e=>e.href||e.src))].filter(u=>u.startsWith(location.origin)).map(u=>u.split('#')[0])`); for (const u of new Set(local)) check(`link ${u}`, (await fetch(u)).ok);
    await t.close();
  },
  async mobile() {
    for (const w of [320, 390, 820]) {
      const t = await tab('/assault/', { w, h: w > 700 ? 1100 : 720 }); await t.until(`document.querySelector('#tour').dataset.ready`); await t.shot(`m${w}-hero`); await t.ev(`document.querySelector('#tour').scrollIntoView({behavior:'instant'})`); await t.until(READY);
      for (const [m, cues] of Object.entries(CUES)) for (const c of cues) { await t.ev(CLICK(`[data-map="${m}"]`)); await t.ev(CLICK(`[data-cue="${c}"]`)); await t.until(READY);
        const over = await t.ev(`(()=>{const w=document.documentElement.clientWidth;return [document.documentElement.scrollWidth-w,...[...document.querySelectorAll('main *')].filter(e=>!e.closest('.as-labels,.vh,.as-hero-img,.as-table thead')&&e.getBoundingClientRect().width&&(e.getBoundingClientRect().right>w+1||e.getBoundingClientRect().left<-1)).map(e=>e.className||e.id||e.tagName)]})()`); check(`${w}px ${m} ${c} fits`, over.length === 1 && over[0] <= 0, over); if (shots && w === 320) { await sleep(1800); await t.shot(`m-${m}-${c}`); } }
      const small = await t.ev(`[...document.querySelectorAll('#tour button, #tour a')].filter(e=>e.offsetHeight&&e.offsetHeight<36).map(e=>e.textContent)`); check(`${w}px tap targets`, !small.length, small);
      if (shots) { await sleep(1800); await t.shot(`m${w}-page`, true); }; await t.close();
    }
  },
  async calm() {
    const t = await tab('/assault/#map=as-hispeed&cue=void', { calm: true }); await t.until(READY); await sleep(500); const f = await t.ev(`document.querySelector('#tour').dataset.frames`); await sleep(700);
    const f2 = await t.ev(`document.querySelector('#tour').dataset.frames`); const on = await t.ev(`document.querySelector('#cueToggle').dataset.on`); console.log('  calm start', f, f2, on);
    await t.ev(CLICK('[data-map="as-oceanfloor"]')); await t.until(READY); await t.ev(CLICK('[data-cue="flood"]')); await t.ev(CLICK('#cuePlay')); check('calm: play jumps to the end', await t.ev(`document.querySelector('#cueRange').value==='1000'`)); await sleep(500);
    const a = await t.ev(`document.querySelector('#tour').dataset.frames`); await sleep(700); check('calm: nothing moves by itself', a === await t.ev(`document.querySelector('#tour').dataset.frames`));
    await t.ev(CLICK('[data-map="as-hispeed"]')); await t.until(READY); await sleep(400); const c = await t.ev(`document.querySelector('#tour').dataset.frames`); await sleep(600); check('calm: canyon starts stopped', c === await t.ev(`document.querySelector('#tour').dataset.frames`)); await t.close();
  },
  async flat() {
    const t = await tab('/assault/#map=as-overlord&cue=briefing', { flat: true }); check('no WebGL: still and text', await t.until(`document.querySelector('#tour').dataset.state==='flat' && document.querySelector('#filmStill').src.includes('briefing') && document.querySelector('#cueText').textContent.includes('mspeech')`)); check('no WebGL: still fills the stage, no dead controls', await t.ev(`document.querySelector('.as-view #filmStill').offsetWidth>500 && !document.querySelector('#cueControls').offsetHeight && !document.querySelector('#zoomIn').offsetHeight`)); await sleep(400); await t.shot('flat'); await t.close();
  },
};
try { for (const p of only) { console.log(p); await PARTS[p](); } check('no page errors', !errors.length, errors); }
finally {
  // Give Chrome a chance to release its Windows profile locks before forcing exit.
  if (ws.readyState === WebSocket.OPEN) send('Browser.close').catch(() => {});
  await Promise.race([exited, sleep(5000)]);
  if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill();
  server.close();
  try {
    await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
  } catch (error) {
    console.warn('Chrome left a test profile at', profile, error.code);
  }
}
console.log(`${passed} passed, ${failures.length} failed`); process.exit(failures.length ? 1 : 0);
