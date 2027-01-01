#!/usr/bin/env node
/**
 * Tests for /map-atlas/compare/. No dependencies; needs Node 22+ and Chrome (CHROME_PATH to override).
 *  1. core.js in Node against the data of all 433 maps
 *  2. the page in headless Chrome: loading, controls, link round trip, picker, export, mobile widths
 * Ports and the browser profile are picked at run time, so it can run next to other tests.
 * Usage: node scripts/test-compare.mjs [--part data|lab|picker|pairs|mobile] [--shots <dir>]
 * Without --part everything runs in one go. The parts are independent and can run at the same time.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ATLAS = path.join(ROOT, 'map-atlas');
const shotsArg = process.argv.indexOf('--shots');
const SHOTS = shotsArg > 0 ? path.resolve(process.argv[shotsArg + 1]) : null;
const partArg = process.argv.indexOf('--part');
const PART = partArg > 0 ? process.argv[partArg + 1] : null;
if (PART && !['data', 'lab', 'picker', 'pairs', 'mobile'].includes(PART)) throw new Error(`Unknown part ${PART}`);
const runs = (p) => !PART || PART === p;
const failures = [];
let passed = 0;
const ok = (cond, name, info = '') => {
  if (cond) passed++;
  else { failures.push(name); console.log(`FAIL ${name} ${info}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---------- 1. data ----------
await import(pathToFileURL(path.join(ATLAS, 'compare', 'core.js')));
const C = globalThis.CompareCore;
if (runs('data')) {
let maps = 0, noPaths = 0, slowest = 0;
const noRoute = [];
for (const era of Object.keys(C.ERAS)) {
  for (const m of json(path.join(ATLAS, era, 'data', 'catalog.json')).maps) {
    maps++;
    const ref = `${era}:${m.id}`;
    ok(C.parseRef(ref)?.id === m.id, `link form of ${ref}`);
    ok(fs.existsSync(path.join(ATLAS, era, 'data', 'm3d', `${m.id}.m3d.gz`)), `3D file of ${ref}`);
    const det = json(path.join(ATLAS, era, 'data', 'maps', `${m.id}.json`));
    const hs = C.heightStats(det, C.ERAS[era].upm);
    ok(hs && hs.spanM >= 0 && hs.mid80M <= hs.spanM + 1e-9, `height of ${ref}`);
    ok(Math.abs(hs.profile(Math.max(hs.spanM, 0.1)).reduce((a, b) => a + b, 0) - 1) < 1e-6, `height profile of ${ref}`);
    const t0 = process.cpuUsage(), w = C.walkStats(det, era);
    slowest = Math.max(slowest, process.cpuUsage(t0).user / 1000);
    if (!w.hasPaths) { noPaths++; ok(!w.spawnSpawn && !w.spawnWeapon && w.base?.walkM == null, `no invented distance on ${ref}`); }
    if (w.base && w.base.walkM == null) noRoute.push(ref);
    if (w.base?.walkM != null) ok(w.base.walkM >= w.base.straightM - 0.01, `route not shorter than straight line on ${ref}`);
    if (w.spawnSpawn) ok(w.spawnSpawn.m <= w.spawnSpawn.maxM && w.spawnSpawn.n <= w.spawnSpawn.of, `spawn pairs on ${ref}`);
    const sum = (c) => det.things.filter((t) => c.includes(t.c)).length;
    for (const g of C.diffItems(det, era, det, era)) {
      ok(g.a === g.b && g.a === g.items.reduce((n, i) => n + i.a, 0) && g.a === sum(g.c === 'spawn' ? ['spawn', 'start'] : [g.c]), `pickup counts of ${ref} (${g.c})`);
    }
  }
}
ok(maps === 433, '433 maps', maps);
for (const c of C.CLASSICS) for (const r of c.maps) { const { era, id } = C.parseRef(r); ok(fs.existsSync(path.join(ATLAS, era, 'data', 'maps', `${id}.json`)), `classic ${r}`); }
const s0 = C.parseState('?a=ut3:dm-deck&b=unreal:dmdeck16&view=plan&mode=overlay&scale=match&align=centre&yaw=33.5&pitch=61&zoom=2.5&px=.2&py=-.3&lo=10&hi=70&op=35&rot=-90&show=whs');
ok(JSON.stringify(C.parseState(C.stateToQuery(s0))) === JSON.stringify(s0), 'state survives a round trip');
const bad = C.parseState('?a=x&zoom=NaN&yaw=9999&pitch=&lo=80&hi=20&view=evil&op=-5');
ok(bad.zoom === 1 && bad.yaw === 180 && bad.pitch === 38 && bad.lo === 0 && bad.hi === 100 && bad.view === '3d' && bad.op === 0, 'broken link values', JSON.stringify(bad));
ok(C.parseRef('__proto__:x') === null && C.parseRef('ut99:../x') === null, 'unsafe references refused');
console.log(`[Data] ${maps} maps, ${noPaths} without bot paths, no route between bases: ${noRoute.join(', ') || 'none'}; slowest measurement ${slowest.toFixed(0)} ms CPU`);
}

// ---------- 2. page ----------
if (PART !== 'data') await pageTests();

async function pageTests() {
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gz': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let fp = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/map-atlas/compare/`;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'compare-test-'));
const chromePath = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
if (!chromePath) throw new Error('Chrome not found, set CHROME_PATH');
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let seq = 0;
  const pending = new Map(), errors = [];
  ws.addEventListener('close', () => {
    for (const { rej } of pending.values()) rej(new Error('Chrome closed during comparison test'));
    pending.clear();
  });
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
  });
  const send = (method, params = {}) => new Promise((res, rej) => { pending.set(++seq, { res, rej }); ws.send(JSON.stringify({ id: seq, method, params })); });
  const js = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
  };
  const size = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const ready = async (a, b) => {
    for (let i = 0; i < 200; i++) {
      if (await js(`!!window.COMPARE_LAB && COMPARE_LAB.ready()${a ? ` && COMPARE_LAB.state().a === ${JSON.stringify(a)}` : ''}${b ? ` && COMPARE_LAB.state().b === ${JSON.stringify(b)}` : ''}`).catch(() => false)) { await js('document.fonts.ready.then(() => 1)'); await sleep(250); return true; }
      await sleep(100);
    }
    return false;
  };
  const open = async (q, a, b) => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: base + q }); return ready(a, b); };
  const shot = async (name, full = false) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
    fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64'));
  };
  const key = async (k, code = k, mod = 0, text) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, modifiers: mod, ...(type === 'keyDown' && text ? { text } : {}), windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowDown: 40, ArrowLeft: 37, ArrowUp: 38 }[k] }); };
  const state = () => js('COMPARE_LAB.state()');
  // Share of stage pixels that differ from the plain background, per half
  const ink = () => js(`(() => { const c = document.getElementById('view'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = [0, 0];
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 190) n[(i / 4) % c.width < c.width / 2 ? 0 : 1]++; return n.map((v) => v / (c.width * c.height / 2)); })()`);

  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['*gc.zgo.at*'] });
  await size(1440, 900);

  const errorsSeen = () => ok(errors.length === 0, 'no script errors', errors.join(' | '));

  if (runs('lab')) {
  ok(await open('?a=ut99:ctf-face&b=ut4:ctf-face', 'ut99:ctf-face', 'ut4:ctf-face'), 'example link loads');
  ok(await js('COMPARE_LAB.has3d()'), '3D runs in the test browser');
  const i1 = await ink();
  ok(i1[0] > 0.02 && i1[1] > 0.02, 'both 3D maps are drawn', i1);
  const text = await js('document.getElementById("measBox").innerText');
  ok(/7,015 m²/.test(text) && /11,906 m²/.test(text), 'floor area from the catalogue', text.slice(0, 200));
  ok(/Flag to flag/.test(text) && /169 m/.test(text), 'UT99 flag route');
  ok(/194 m/.test(text), 'UT4 flag route');
  await shot('01-split-3d');

  // controls
  await js(`document.querySelector('input[name=mode][value=overlay]').click()`);
  ok(await js(`!document.querySelector('.only-overlay').hidden`), 'blend slider appears in overlay');
  await sleep(300); await shot('02-overlay-3d');
  const sum = () => js(`(() => { const c = document.getElementById('view'), d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] * 3 + d[i+1] * 5 + d[i+2] * 7) >>> 0; return h; })()`);
  const slide = (id, v) => js(`(() => { const r = document.getElementById('${id}'); r.value = ${v}; r.dispatchEvent(new Event('input', { bubbles: true })); return new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); })()`);
  for (const [id, v] of [['rOp', 20], ['rYaw', 40], ['rPitch', 70], ['rZoom', 60], ['rHi', 40], ['rLo', 10], ['rRot', 25]]) {
    const before = await sum();
    await slide(id, v);
    ok((await sum()) !== before, `${id} changes the picture`);
  }
  // link round trip
  const s1 = await state(), link = await js('COMPARE_LAB.link()'), pic1 = await js(`document.getElementById('view').toDataURL()`);
  await open(link.slice(link.indexOf('?')), s1.a, s1.b);
  const s2 = await state();
  ok(JSON.stringify(s1) === JSON.stringify(s2), 'link restores every setting', `${JSON.stringify(s1)} / ${JSON.stringify(s2)}`);
  await js(`window.__after = document.getElementById('view').toDataURL()`);
  const moved = await js(`(async () => { const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    const p = await px(${JSON.stringify(pic1)}), q = await px(window.__after); let n = p.length === q.length ? 0 : 1e9, box = [1e9, 1e9, 0, 0]; const w = document.getElementById('view').width;
    for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 24) { n++; const X = (i / 4) % w, Y = Math.floor(i / 4 / w); box = [Math.min(box[0], X), Math.min(box[1], Y), Math.max(box[2], X), Math.max(box[3], Y)]; } return [n, box]; })()`);
  ok(moved[0] < 50, 'link restores the same picture', JSON.stringify(moved));
  await js(`document.getElementById('btnReset').click()`);
  ok((await state()).hi === 100 && (await state()).zoom === 1, 'reset');

  // Capture the clipboard payload without touching the host clipboard.
  await js(`Object.defineProperty(navigator, 'clipboard', { value: {
    writeText: async text => { window.copiedUrl = text; }
  }}); true`);
  await js(`document.getElementById('btnShare').click()`); await sleep(200);
  ok(/Link copied/.test(await js(`document.getElementById('status').textContent`)), 'copy link', await js(`document.getElementById('status').textContent`));
  ok((await js('window.copiedUrl')) === (await js('COMPARE_LAB.link()')), 'clipboard receives the link');

  // keyboard on the stage
  await js(`document.getElementById('view').focus()`);
  const y0 = (await state()).yaw;
  await key('ArrowLeft'); await key('+', 'Equal', 0, '+'); await key('[', 'BracketLeft', 0, '['); await key('ArrowUp', 'ArrowUp', 8);
  const k = await state();
  ok(k.yaw === C.round('yaw', C.wrapDeg(y0 - 5)) && k.zoom > 1.1 && k.hi === 96 && (k.px !== 0 || k.py !== 0), 'stage keys', JSON.stringify(k));
  // mouse drag
  const box = await js(`(() => { const r = document.getElementById('view').getBoundingClientRect(); return [r.left + 300, r.top + 200]; })()`);
  for (const [type, dx] of [['mousePressed', 0], ['mouseMoved', 50], ['mouseReleased', 50]]) await send('Input.dispatchMouseEvent', { type, x: box[0] + dx, y: box[1], button: 'left', buttons: 1, clickCount: 1 });
  ok((await state()).yaw !== k.yaw, 'dragging rotates');

  const hashJump = await js(`(async () => {
    const table = document.querySelector('#measBox table');
    const yaw = document.getElementById('rYaw');
    yaw.value = 77;
    yaw.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('a[href="#measures"]').click();
    await new Promise(resolve => setTimeout(resolve, 400));
    return COMPARE_LAB.state().yaw === 77 && table === document.querySelector('#measBox table');
  })()`);
  ok(hashJump, 'section jumps preserve the pending camera state and measurements');

  const unavailable = await js(`(async () => {
    const original = window.fetch;
    window.fetch = (url, opts) => String(url).endsWith('/maps/dm-deck.json')
      ? Promise.resolve(new Response('', {status: 500})) : original(url, opts);
    history.pushState(null, '', '?a=ut99:ctf-face&b=ut3:dm-deck');
    dispatchEvent(new PopStateEvent('popstate'));
    await new Promise(resolve => setTimeout(resolve, 200));
    window.fetch = original;
    return !document.querySelector('#measBox[aria-busy=true], #measBox table, #profileBox *, #itemBox *')
      && document.querySelector('#measBox').textContent.includes('unavailable');
  })()`);
  ok(unavailable, 'failed loading clears stale results and busy state');
  ok(await open('?a=ut2004:as-glacier&b=ut99:ctf-face', 'ut2004:as-glacier', 'ut99:ctf-face') &&
    await js(`document.querySelector('#measBox').textContent.includes('60 of 327')`), 'large map spawn samples disclosed');
  const consistent = await js(`(async () => {
    const original = window.fetch;
    window.fetch = (url, opts) => String(url).includes('ut4/data/m3d/')
      ? Promise.resolve(new Response('', {status: 500})) : original(url, opts);
    history.pushState(null, '', '?a=ut2004:as-glacier&b=ut4:ctf-face&mode=overlay');
    dispatchEvent(new PopStateEvent('popstate'));
    const until = performance.now() + 10000;
    while (!COMPARE_LAB.sides.b?.meshFailed && performance.now() < until)
      await new Promise(resolve => setTimeout(resolve, 50));
    window.fetch = original;
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await frame();
    const view = document.getElementById('view');
    const fallback = view.toDataURL();
    const plan = document.querySelector('input[name=view]:not([value="3d"])');
    plan.click();
    await frame();
    return !!COMPARE_LAB.sides.b?.meshFailed && fallback === view.toDataURL();
  })()`);
  ok(consistent, 'if one overlay mesh fails both layers and grid match the floor plan');

  }

  if (runs('picker')) {
  await open('?a=ut99:ctf-face&b=ut4:ctf-face&mode=overlay', 'ut99:ctf-face', 'ut4:ctf-face');
  // picker by keyboard
  await js(`document.getElementById('inB').focus()`);
  await send('Input.insertText', { text: 'deck ut3' });
  ok(await js(`document.getElementById('inB').getAttribute('aria-expanded') === 'true' && !!document.getElementById(document.getElementById('inB').getAttribute('aria-activedescendant'))`), 'picker opens with an active option');
  await shot('03-picker');
  await key('Enter');
  ok(await ready(null, 'ut3:dm-deck'), 'picker sets map B');
  await js('history.back()');
  ok(await ready(null, 'ut4:ctf-face'), 'browser back returns to the previous pair');
  await js(`document.getElementById('btnSwap').click()`);
  ok(await ready('ut4:ctf-face', 'ut99:ctf-face'), 'swap');
  ok(await js(`(() => { const i = document.getElementById('inA'); i.focus(); i.click(); return document.querySelectorAll('#listA [role=option]').length; })()`) === 433, 'picker lists 433 maps');

  // showcase
  await js(`document.getElementById('facing-worlds').scrollIntoView()`);
  for (let i = 0; i < 50 && !(await js(`document.querySelectorAll('#genTable tbody tr').length`)); i++) await sleep(100);
  ok(await js(`document.querySelectorAll('#gens .gen').length === 5 && document.querySelectorAll('#genTable thead th').length === 5`), 'five generations');
  await shot('04-facing-worlds');
  await js(`document.querySelector('#gens button[data-set=b][data-ref="ut3:ctf-facingworlds"]').click()`);
  ok(await ready(null, 'ut3:ctf-facingworlds'), 'showcase button sets map B');

  // export
  const sheet = await js(`(() => { const c = COMPARE_LAB.paintSheet(); return [c.width, c.height, c.toDataURL('image/png')]; })()`);
  ok(sheet[0] === 1920 && sheet[1] === 1200 && sheet[2].length > 60000, 'export image', sheet[2].length);
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, '05-export.png'), Buffer.from(sheet[2].split(',')[1], 'base64'));
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
  await js(`document.getElementById('btnExport').click()`);
  const file = path.join(profile, 'compare-ut4-ctf-face-vs-ut3-ctf-facingworlds.png');
  for (let i = 0; i < 250 && !fs.existsSync(file); i++) await sleep(100);
  ok(fs.existsSync(file), 'export button downloads the PNG', `${await js(`document.getElementById('status').textContent`)} / ${fs.readdirSync(profile).filter((f) => /png|download/.test(f))}`);
  }

  if (runs('pairs')) {
  ok(await open('?a=ut4:ctf-dam&b=unreal:nalic', 'ut4:ctf-dam', 'unreal:nalic') && /do not join the two bases/.test(await js('document.getElementById("measBox").innerText')), 'a missing route is explained');

  // other pairs, plan view, maps without paths, the biggest map
  for (const [name, q, a, b] of [
    ['06-plan-split', '?a=unreal:dmdeck16&b=ut3:dm-deck&view=plan&show=whapso', 'unreal:dmdeck16', 'ut3:dm-deck'],
    ['07-plan-overlay', '?a=ut99:ctf-face&b=ut3:ctf-facingworlds&view=plan&mode=overlay&scale=match', 'ut99:ctf-face', 'ut3:ctf-facingworlds'],
    ['08-big', '?a=ut3:war-dusk&b=ut99:dm-deck16-2', 'ut3:war-dusk', 'ut99:dm-deck16-2'],
    ['09-campaign', '?a=unreal:nyleve&b=unreal:abyss', 'unreal:nyleve', 'unreal:abyss'],
  ]) {
    ok(await open(q, a, b), `${name} loads`);
    const v = await ink();
    ok(v[0] + v[1] > 0.01, `${name} is drawn`, v);
    await shot(name);
  }
  await js(`document.getElementById('measures').scrollIntoView()`); await sleep(200); await shot('10-measures');
  await open('?a=ut99:dm-deck16-2&b=ut4:dm-decktest'); await js(`document.getElementById('pickups').scrollIntoView()`); await sleep(200); await shot('11-pickups');

  const before = errors.length;
  ok(await open('?a=ut99:nope&b=%3Cimg%20src=x%3E', 'ut99:ctf-face', 'ut4:ctf-face') && /Not in the atlas/.test(await js(`document.getElementById('status').textContent`)), 'unknown maps fall back with a message');
  ok(errors.length === before, 'unknown maps raise no error');
  }

  if (runs('mobile')) {
  await open('?a=ut99:ctf-face&b=ut4:ctf-face');

  // names of controls, and mobile widths
  await send('Accessibility.enable');
  const ax = (await send('Accessibility.getFullAXTree')).nodes.filter((n) => !n.ignored && ['button', 'link', 'slider', 'combobox', 'radio', 'checkbox'].includes(n.role?.value) && !String(n.name?.value || '').trim());
  ok(ax.length === 0, 'every control has a name', JSON.stringify(ax.map((n) => n.role.value)));
  for (const w of [320, 375, 768, 1024]) {
    await size(w, 812, w < 800);
    await open('?a=ut99:ctf-face&b=ut4:ctf-face&mode=split');
    await js(`document.getElementById('facing-worlds').scrollIntoView()`); await sleep(500);
    const o = await js(`[document.documentElement.clientWidth, document.documentElement.scrollWidth, [...document.querySelectorAll('main button, main input:not([type=radio]), main select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length]`);
    ok(o[1] <= o[0] + 1 && o[2] === 0, `no overflow at ${w}px`, o);
    await js('scrollTo(0, 0)'); await sleep(200); await shot(`12-width-${w}`, false);
    if (w === 375) { await js(`document.getElementById('stage').scrollIntoView()`); await sleep(200); await shot('13-mobile-stage'); await js(`document.getElementById('measures').scrollIntoView()`); await sleep(200); await shot('14-mobile-measures'); }
  }
  }
  errorsSeen();
  await send('Browser.close').catch(() => {});
} finally {
  chrome.kill();
  server.close();
  await sleep(1500);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { console.log(`Could not remove ${profile}`); }
}
}

console.log(failures.length ? `\n${failures.length} failed, ${passed} passed` : `\nAll ${passed} checks passed`);
process.exit(failures.length ? 1 : 0);
