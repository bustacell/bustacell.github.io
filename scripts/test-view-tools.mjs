#!/usr/bin/env node
/**
 * Browser test of map-atlas/view-tools.js in all six viewers (local Chrome over CDP, no dependencies).
 * Every shared link is opened in a fresh tab, reloaded, and compared by state and by picture.
 *
 *   node scripts/test-view-tools.mjs [--only=ut99,ut4,favorites] [--shots=<folder>]
 *
 * The parts (six games and favorites) are independent and can run as separate processes at the same time.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const shotDir = arg('shots');
const GAMES = {
  unreal: { map: 'dmriot', other: 'dmariza', oldView: 'xray' },
  ut99: { map: 'ctf-face', other: 'dm-conveyor', oldView: '3dworld' },
  ut2003: { map: 'br-canyon', other: 'dm-plunge', oldView: '3d' },
  ut2004: { map: 'ons-adara', other: 'br-canyon', oldView: 'svg' },
  ut3: { map: 'dm-gateway', other: 'vctf-sandstorm', oldView: '3d' },
  ut4: { map: 'ctf-dam', other: 'ctf-quick', oldView: '3dworld' },
};
const PARTS = arg('only')?.split(',') || [...Object.keys(GAMES), 'favorites'];
const ONLY = PARTS.filter((p) => GAMES[p]);
const VIEWS = ['blueprint', '3dworld', '3d', 'xray', 'svg'];
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const began = Date.now();
const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed++;
  else {
    failures.push(`${name}${detail === '' ? '' : `: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`);
    console.log(`  FAIL ${failures.at(-1)}`);
  }
}

// ---------- Server and browser ----------
const server = http.createServer((req, res) => {
  let fp = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'view-tools-'));
const chromePath = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && fs.existsSync(p));
if (!chromePath) throw new Error('Chrome not found. Set CHROME_PATH.');
const chrome = spawn(chromePath, [
  '--headless=new', '--remote-debugging-port=0', '--mute-audio', '--no-first-run',
  '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });
const portFile = path.join(profile, 'DevToolsActivePort');
for (let i = 0; i < 400 && !fs.existsSync(portFile); i++) await sleep(100);
await sleep(100);
const [port, browserPath] = fs.readFileSync(portFile, 'utf8').trim().split('\n');

const ws = new WebSocket(`ws://127.0.0.1:${port}${browserPath}`);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0;
const pending = new Map();
const errors = [];
ws.addEventListener('close', () => {
  for (const { rej } of pending.values()) rej(new Error('Chrome closed during viewer tests'));
  pending.clear();
});
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) p.rej(new Error(m.error.message)); else p.res(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push(m.params.args.map((a) => a.description || a.value).join(' '));
  }
});
const cdp = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

// Gives the test the viewer's own objects, which live inside app.js
const PROBE = `(() => {
  let real;
  Object.defineProperty(window, 'UTViewTools', {
    configurable: true,
    get: () => real,
    set(v) { const raf = window.requestAnimationFrame.bind(window); let held = [];
      window.requestAnimationFrame = (f) => (window.__idle ? held.push(f) : raf(f));
      window.__wake = () => { window.__idle = false; held.splice(0).forEach((f) => raf(f)); };
      const mount = v.mount; v.mount = (app) => { window.__app = app; return mount(app); }; real = v; },
  });
})();`;

class Tab {
  static async open(url, { width = 1100, height = 760, mobile = false, block = '', context } = {}) {
    const tab = new Tab();
    tab.context = context;
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId: context });
    tab.targetId = targetId;
    tab.session = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await tab.send('Page.enable');
    await tab.send('Runtime.enable');
    await tab.send('Network.enable');
    await tab.send('Network.setBlockedURLs', { urls: ['*gc.zgo.at*', '*fonts.g*', '*ytimg.com*'] });
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE + block });
    await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    if (mobile) await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await tab.goto(url);
    return tab;
  }
  send(method, params) { return cdp(method, params, this.session); }
  async goto(url) { await this.send('Page.navigate', { url }); await this.ready(); }
  async reload() { await this.js('window.__app = null'); await this.send('Page.reload'); await this.ready(); }
  idle(on = true) { return this.js(on ? 'window.__idle = true' : 'window.__wake()'); }
  close() { return cdp('Target.closeTarget', { targetId: this.targetId }); }
  async js(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.exception?.description}\n  in ${expression.slice(0, 200)}`);
    return r.result.value;
  }
  async until(expression, what, ms = 30000) {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) {
      if (await this.js(expression).catch(() => false)) return true;
    }
    throw new Error(`Timeout: ${what || expression}`);
  }
  async ready() {
    await this.until(`(() => { const a = window.__app; if (!a) return false; const s = a.state;
      return s.detail?.id === s.activeId && document.querySelector('#stageLoading').hidden
        && (s.view !== '3dworld' || a.map3d.mapId === s.activeId); })()`, 'viewer ready');
    await sleep(350);
  }
  click(sel) { return this.js(`document.querySelector(${JSON.stringify(sel)}).click()`); }
  async key(key, modifiers = 0) {
    const code = { Tab: 9, Escape: 27, Enter: 13 }[key] || key.toUpperCase().charCodeAt(0);
    const text = key === 'Enter' ? '\r' : key.length === 1 ? key : undefined;
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, text, modifiers });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code, modifiers });
    await sleep(40);
  }
  async mouse(points, wheel = 0) {
    await this.js(`document.querySelector('#canvasWrap').scrollIntoView({ block: 'center', behavior: 'instant' })`);
    // The viewer scrolls smoothly after loading: aim only once the stage stands still
    await this.js(`(async () => {
      const top = () => document.querySelector('#canvasWrap').getBoundingClientRect().top;
      for (let last = NaN, still = 0, i = 0; still < 4 && i < 60; i++) {
        still = top() === last ? still + 1 : 0;
        last = top();
        await new Promise((r) => setTimeout(r, 40));
      }
      document.querySelector('#canvasWrap').scrollIntoView({ block: 'center', behavior: 'instant' });
    })()`);
    await sleep(40);
    const r = await this.js(`(() => { const r = document.querySelector('#canvasWrap').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
    const at = ([x, y]) => ({ x: r[0] + r[2] * x, y: r[1] + r[3] * y });
    if (wheel) await this.send('Input.dispatchMouseEvent', { type: 'mouseWheel', ...at(points[0]), deltaX: 0, deltaY: wheel });
    else {
      await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...at(points[0]), button: 'left', clickCount: 1 });
      for (const p of points.slice(1)) await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at(p), button: 'left', buttons: 1 });
      await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at(points.at(-1)), button: 'left', clickCount: 1 });
    }
    await sleep(60);
  }
  async shareLink() {
    await this.js(`navigator.clipboard.writeText = async (t) => { window.__copied = t; }; window.__copied = null`);
    await this.click('#btnShareView');
    await this.until('window.__copied', 'link copied', 4000);
    return this.js('window.__copied');
  }
  async shot(name) {
    if (!shotDir) return;
    fs.mkdirSync(shotDir, { recursive: true });
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(shotDir, `${name}.png`), Buffer.from(data, 'base64'));
  }
  // Everything a visitor can see of the view, camera measured as what is in the middle of the stage
  view() {
    return this.js(`(() => {
      const { state: s, map3d: m, get2DTransform } = window.__app;
      const r = document.querySelector('#canvasWrap').getBoundingClientRect();
      const on = (root) => [...document.querySelectorAll(root + ' .active')].map((e) => e.textContent.trim());
      const near = (a) => a.map((n) => Math.round(n * 1000) / 1000);
      const img = document.querySelector('#officialSvgImg');
      const unit = Math.min(r.width, r.height), turn = Math.PI * 2;
      const tf = get2DTransform(s.detail, r.width, r.height);
      const cam = {
        blueprint: () => [...tf.toWorld(r.width / 2, r.height / 2).map((n) => n / 1000), s.zoom2d],
        '3dworld': () => [m.yaw % turn, m.pitch, m.dist, ...m.target],
        '3d': () => [s.yaw % turn, s.pitch, s.zoom3d, s.pan3dX / unit, s.pan3dY / unit],
        svg: () => [s.svgZoom, s.svgPanX / img.offsetWidth, s.svgPanY / img.offsetHeight],
        xray: () => [],
      }[s.view]();
      return {
        cam: near(cam), map: s.activeId, view: s.view, floor: s.activeLevel, layers: { ...s.layers }, palette: s.palette,
        bots: s.liveBots, sweep: s.radarSweep, explode: s.explode, axis: s.xrayAxis, links: s.xrayPaths, arcs: s.xrayArcs,
        sheet: s.svgSheetIdx, style: m.style, cut: m.cutaway, roofs: m.showRoofs, ping: s.pingLabel,
        route: [s.routeMode, s.routeStart, s.routeEnd, s.routePath?.distUU ?? null], ruler: [s.rulerMode ?? false, s.rulerA ?? null, s.rulerB ?? null],
        setup: s.activeOnsSetup ?? null, moves: s.activeMoveKind ?? null,
        ui: { view: on('#viewSwitch'), chips: on('#layerChips'), floors: on('#levelStack'), panel: on('.ctx-panel:not([hidden])').filter((t) => !/Auto-Orbit/.test(t)) },
      };
    })()`);
  }
  // Small grey picture of the stage
  picture() {
    return this.js(`(async () => {
      for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); // drawn after the last change
      const c = document.createElement('canvas'); c.width = 96; c.height = 48;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#000'; g.fillRect(0, 0, 96, 48);
      const v = window.__app.state.view;
      const box = document.querySelector('#canvasWrap').getBoundingClientRect();
      if (v === '3dworld') g.drawImage(document.querySelector('#webgl3dCanvas'), 0, 0, 96, 48);
      if (v === 'svg') {
        const i = document.querySelector('#officialSvgImg'), r = i.getBoundingClientRect(), kx = 96 / box.width, ky = 48 / box.height;
        g.drawImage(i, (r.left - box.left) * kx, (r.top - box.top) * ky, r.width * kx, r.height * ky);
      } else g.drawImage(document.querySelector('#stageCanvas'), 0, 0, 96, 48);
      const d = g.getImageData(0, 0, 96, 48).data, out = [];
      for (let i = 0; i < d.length; i += 4) out.push(d[i] + d[i + 1] + d[i + 2]);
      return out;
    })()`);
  }
}
const difference = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
const newContext = async () => (await cdp('Target.createBrowserContext')).browserContextId;
function sameView(a, b) {
  const wrong = [];
  for (const k of Object.keys(a)) {
    if (k === 'cam') {
      if (a.cam.length !== b.cam.length || a.cam.some((n, i) => Math.abs(n - b.cam[i]) > 0.0021)) wrong.push(`cam ${a.cam} / ${b.cam}`);
    } else if (k === 'ruler') {
      const [x, y] = [a, b].map((v) => v.ruler.flat().map(Number));
      if (x.length !== y.length || x.some((n, i) => Math.abs(n - y[i]) > 0.1)) wrong.push(`ruler ${x} / ${y}`);
    } else if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) wrong.push(`${k} ${JSON.stringify(a[k])} / ${JSON.stringify(b[k])}`);
  }
  return wrong.join('; ');
}

// ---------- Scenarios ----------
// Changes the view the way a visitor does: real mouse input and the page's own buttons
async function arrange(tab, view) {
  await tab.click(`#viewSwitch [data-view="${view}"]`);
  await tab.ready();
  const floors = await tab.js('window.__app.state.detail.levels.length');
  if (floors > 1) await tab.click('#levelStack [data-lev="1"]');
  if (view === 'svg') {
    await tab.mouse([[0.5, 0.5]], -120);
    await tab.mouse([[0.5, 0.5]], -120);
    await tab.mouse([[0.5, 0.5], [0.55, 0.52], [0.62, 0.58]]);
    return;
  }
  await tab.click('#layerChips [data-layer="weapons"]');
  await tab.click('#layerChips [data-layer="ammo"]');
  const bots = { blueprint: '#btnBotsToggle2d', '3dworld': '#btnBotsToggleWorld', '3d': '#btnBotsToggle3d' }[view];
  if (bots && await tab.js('window.__app.state.liveBots')) await tab.click(bots);
  if (view === 'blueprint') await tab.click('#paletteGroup [data-pal="thermal"]');
  if (view === '3d' || view === '3dworld') {
    if (await tab.js('window.__app.state.autoOrbit')) await tab.click(view === '3d' ? '#btnAutoOrbit' : '#btnAutoOrbitWorld');
  }
  if (view === '3dworld') {
    await tab.click('#world3dStyleGroup [data-style="2"]');
    await tab.click('#btn3dCutaway');
    await tab.click('#btn3dRoofs');
  }
  if (view === '3d') await tab.js(`(() => { const s = document.querySelector('#explodeSlider'); s.value = 180; s.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  if (view === 'xray') {
    await tab.click('#xrayAxisGroup [data-axis="y"]');
    await tab.click('#btnXrayArcs');
  }
  if (view !== 'xray') {
    await tab.mouse([[0.5, 0.5]], -120);
    await tab.mouse([[0.5, 0.5]], -120);
    await tab.mouse([[0.45, 0.5], [0.5, 0.53], [0.57, 0.6]]);
  }
}

// The sections use separate tabs and profiles, so they can run side by side
async function testGame(era) {
  console.log(`[${era}]`);
  await Promise.all([testViews(era, VIEWS.slice(0, 2)), testViews(era, VIEWS.slice(2)), testPage(era)]);
}

// 1. Complete views, each opened in a fresh profile, then reloaded
async function testViews(era, views) {
  const { map } = GAMES[era];
  const page = `${base}/map-atlas/${era}/`;
  for (const view of views) {
    const name = `${era} ${view}`;
    const a = await Tab.open(`${page}#map=${map}`, { context: await newContext() });
    await a.click(`#viewSwitch [data-view="${view}"]`);
    await a.ready();
    const plain = await a.picture();
    await arrange(a, view);
    const link = await a.shareLink();
    await sleep(120);
    const [before, pictureA] = [await a.view(), await a.picture()];
    check(`${name} address bar shows the shared link`, (await a.js('location.href')) === link);
    if (view === 'blueprint' || view === '3dworld') await a.shot(`${era}-${view}-sender`);

    await a.close();

    const b = await Tab.open(link, { context: await newContext() });
    const after = await b.view();
    const pictureB = await b.picture();
    check(`${name} restored in a fresh tab`, !sameView(before, after), sameView(before, after));
    const change = difference(pictureA, plain);
    const error = difference(pictureA, pictureB);
    check(`${name} looks the same`, change > 1 && error < change * 0.35, { change, error });
    check(`${name} keeps its link after loading`, (await b.js('location.href')) === link);
    if (view === 'blueprint' || view === '3dworld') await b.shot(`${era}-${view}-receiver`);

    await b.reload();
    check(`${name} survives reload`, !sameView(before, await b.view()), sameView(before, await b.view()));
    const again = await b.shareLink();
    check(`${name} re-shared link is stable`, close(link, again), `${link} / ${again}`);
    await b.close();

    // The same link on a phone keeps the middle of the picture
    if (view !== 'xray') {
      const phone = await Tab.open(link, { width: 390, height: 844, mobile: true, context: await newContext() });
      const p = await phone.view();
      check(`${name} same camera on a phone`, !sameView({ cam: before.cam }, { cam: p.cam }), sameView({ cam: before.cam }, { cam: p.cam }));
      await phone.close();
    }
  }
}

async function testPage(era) {
  const { map, other, oldView } = GAMES[era];
  const page = `${base}/map-atlas/${era}/`;

  // 2. Route, ruler, ping and per-game options; then switching views in an open page
  const context = await newContext();
  const t = await Tab.open(`${page}#map=${map}`, { context });
  await t.click('#btnRouteTool');
  await t.mouse([[0.35, 0.45]]);
  await t.mouse([[0.65, 0.6]]);
  await t.click('#manifestChips [data-ping]');
  if (await t.js(`Boolean(window.__app.state.detail.linkSetups?.length > 1)`)) await t.click('#onsSetupPills [data-ons-idx="1"]');
  if (era === 'ut4') await t.click('#ut4MovesPills .pill-btn:nth-child(2)');
  const routed = await t.view();
  check(`${era} route was traced`, routed.route[2] !== null && Boolean(routed.ping), routed.route);
  const routeLink = await t.shareLink();
  await t.idle();
  const r = await Tab.open(routeLink, { context: await newContext() });
  check(`${era} route, ping and game options restored`, !sameView(routed, await r.view()), sameView(routed, await r.view()));

  let rulerLink = null;
  await r.idle();
  await t.idle(false);
  if (await t.js(`Boolean(document.querySelector('#btnRulerTool'))`)) {
    await t.click('#btnRulerTool');
    await t.mouse([[0.3, 0.4]]);
    await t.mouse([[0.7, 0.5]]);
    const ruled = await t.view();
    rulerLink = await t.shareLink();
    await t.idle();
    await r.idle(false);
    await r.js(`location.href = ${JSON.stringify(rulerLink)}`);
    await r.until(`window.__app.state.rulerB`, 'ruler');
    check(`${era} ruler restored in the open page`, ruled.ruler[2] !== null && !sameView(ruled, await r.view()), sameView(ruled, await r.view()));
    await r.idle();
  }

  // 3. Shared link opened inside a page that shows another map, and an orbiting 3D camera
  await t.goto(`${page}?x#map=${other}&view=3dworld`);
  const orbit = await t.shareLink();
  await t.close();
  await r.idle(false);
  const sent = new URLSearchParams(orbit.split('#')[1]).get('cam').split('_').map(Number);
  await r.js(`location.href = ${JSON.stringify(orbit.replace('?x', ''))}`);
  await sleep(300);
  await r.ready();
  await sleep(500);
  const got = await r.view();
  check(`${era} orbiting 3D view stands still at the shared angle`, got.map === other && Math.abs(got.cam[0] - sent[0]) < 0.002 && Math.abs(got.cam[2] - sent[2]) < 0.002, { got: got.cam, sent });

  // 4. The link follows later changes, and goes back to the short form on another map
  await r.click('#viewSwitch [data-view="blueprint"]');
  await r.click('#layerChips [data-layer="spawns"]');
  await r.until(`!new URLSearchParams(location.hash.slice(1)).get('layers')?.split('_').includes('spawns') && location.hash.includes('v=1')`, 'link follows', 8000).catch(() => {});
  const followed = new URLSearchParams((await r.js('location.hash')).slice(1));
  check(`${era} link follows view and layers`, followed.get('view') === 'blueprint' && !followed.get('layers').split('_').includes('spawns') && followed.get('v') === '1', followed.toString());
  await r.js(`(() => { const s = document.querySelector('#quickMapSelect'); s.value = '${map}'; s.dispatchEvent(new Event('change')); })()`);
  await r.ready();
  await sleep(600);
  check(`${era} short link on another map`, (await r.js('location.hash')) === `#map=${map}`, await r.js('location.hash'));
  await r.close();

  // 5. Old links and damaged links
  const o = await Tab.open(`${page}#map=${other}&view=${oldView}`, { context: await newContext() });
  let v = await o.view();
  check(`${era} old map and view link`, v.map === other && v.view === oldView && v.floor === -1 && (await o.js('location.hash')) === `#map=${other}&view=${oldView}`, [v.map, v.view]);
  await o.js(`location.hash = '#${map}'`);
  await sleep(200); await o.ready();
  v = await o.view();
  check(`${era} old bare link`, v.map === map && v.view === oldView, [v.map, v.view]);
  await o.goto(`${page}?y#map=${map}&view=blueprint&v=1&floor=99&layers=none_evil&pal=<b>&cam=NaN_1_2&route=99999999_1&ruler=1_2&ping=nope&setup=-1&moves=x&sheet=900`);
  v = await o.view();
  check(`${era} damaged link falls back safely`, v.map === map && v.floor === -1 && v.palette === 'atlas' && v.ping === null && !v.route[0] && v.sheet === 0 && Object.values(v.layers).every((x) => !x), v);
  await o.goto(`${page}?z#map=no-such-map&view=3d&v=1&layers=none&floor=1`);
  v = await o.view();
  check(`${era} unknown map shows the default map untouched`, v.map !== 'no-such-map' && v.layers.floors, [v.map, v.layers]);

  // 6. Viewer basics still work: reset, zoom buttons, snapshot and export dialog
  await o.goto(`${page}?w#map=${map}`);
  const start = await o.view();
  await o.click('#btnZoomIn');
  const zoomed = await o.view();
  await o.click('#btnResetView');
  check(`${era} zoom and reset`, zoomed.cam[2] > start.cam[2] && !sameView(start, await o.view()), sameView(start, await o.view()));
  const files = await o.js(`(async () => {
    const names = []; HTMLAnchorElement.prototype.click = function () { if (this.download) names.push(this.download); };
    document.querySelector('#btnSnapshotPng').click();
    document.querySelector('#btnExportMapQuick').click();
    const open = !document.querySelector('#exportModal').hidden;
    document.querySelector('#btnStartExport').click();
    for (let i = 0; i < 100 && names.length < 2; i++) await new Promise((r) => setTimeout(r, 100));
    document.querySelector('#btnCloseExport').click();
    return { names, open };
  })()`);
  // One map with one sheet downloads as plain SVG, more than one file as ZIP
  check(`${era} snapshot and export`, files.open && files.names.some((n) => n.endsWith('.png')) && files.names.some((n) => /\.(zip|svg)$/.test(n)), files);

  // 7. Compare and report links
  const links = await o.js(`(() => {
    document.querySelector('#btnReportMap').click();
    const get = (id) => document.querySelector(id).href;
    return { compare: get('#linkCompare'), wrong: get('#linkReportIncorrect'), missing: get('#linkReportMissing'), name: window.__app.state.detail.name };
  })()`);
  check(`${era} compare link`, links.compare === `${base}/map-atlas/compare/?a=${era}:${map}`, links.compare);
  const wrong = new URL(links.wrong);
  const inner = wrong.searchParams.get('body').match(/https:\/\/bustacell\.github\.io\S+/)?.[0] || '';
  check(`${era} incorrect-map report`, wrong.origin + wrong.pathname === 'https://github.com/bustacell/bustacell.github.io/issues/new'
    && wrong.searchParams.get('title').includes(links.name) && inner.startsWith(`https://bustacell.github.io/map-atlas/${era}/#map=${map}&`) && !links.wrong.includes('127.0.0.1'), links.wrong);
  check(`${era} missing-map report`, new URL(links.missing).searchParams.get('title').includes('missing map'), links.missing);
  await o.shot(`${era}-report`);
  await o.close();
}

function close(a, b) {
  const [x, y] = [a, b].map((u) => Object.fromEntries(new URLSearchParams(u.split('#')[1])));
  return Object.keys({ ...x, ...y }).every((k) => x[k] === y[k]
    || (['cam', 'ruler'].includes(k) && x[k]?.split('_').every((n, i) => Math.abs(n - y[k].split('_')[i]) < 0.15)));
}

async function testFavorites() {
  console.log('[favorites]');
  const context = await newContext();
  const eras = Object.keys(GAMES);
  let t;
  for (const era of eras) {
    if (t) await t.goto(`${base}/map-atlas/${era}/#map=${GAMES[era].map}`);
    else t = await Tab.open(`${base}/map-atlas/${era}/#map=${GAMES[era].map}`, { context });
    await t.click('#btnFavorite');
    check(`${era} favorite is pressed`, (await t.js(`document.querySelector('#btnFavorite').getAttribute('aria-pressed')`)) === 'true');
  }
  await t.reload();
  check('favorites survive reload', (await t.js(`document.querySelector('#favoritesCount').textContent`)) === '6');

  // Follow the public entry point, including its relative path and fragment.
  await t.send('Page.navigate', { url: `${base}/map-atlas/#search` });
  const savedMaps = '#search a[href$="#favorites"]';
  await t.until(`document.querySelector('${savedMaps}') !== null`, 'Saved maps link on the Atlas hub');
  await t.click(savedMaps);
  await t.ready();
  const state = await t.js(`({ open: document.querySelector('#favoritesDialog').open, hash: location.hash,
    items: [...document.querySelectorAll('.vt-favs a')].map((a) => a.getAttribute('href')), heads: document.querySelectorAll('.vt-favs').length,
    label: document.querySelector('#' + document.querySelector('#favoritesDialog').getAttribute('aria-labelledby')).textContent })`);
  check('#favorites opens the list on load', state.open && state.hash === '#favorites' && state.label === 'My favorites', state);
  check('list covers all six games', state.heads === 6 && eras.every((e) => state.items.includes(`../${e}/#map=${GAMES[e].map}`)), state.items);
  await t.shot('favorites');
  await t.key('Tab');
  const zoomBefore = (await t.view()).cam;
  await t.key('r'); await t.key('-');
  check('typing in the list leaves the map alone', JSON.stringify(zoomBefore) === JSON.stringify((await t.view()).cam));
  const order = [];
  for (let i = 0; i < 16; i++) {
    await t.key('Tab');
    order.push(await t.js(`document.activeElement === document.body || Boolean(document.activeElement.closest('#favoritesDialog'))`));
  }
  check('Tab stays in the dialog', order.every(Boolean), order);
  await t.key('Escape');
  check('Escape closes the list and restores the map link', await t.js(`!document.querySelector('#favoritesDialog').open && location.hash.startsWith('#map=')`), await t.js('location.hash'));

  await t.js(`location.hash = '#favorites'`);
  await t.until(`document.querySelector('#favoritesDialog').open`, 'favorites by hash', 3000);
  await t.click('#favoritesDialog a[href*="ut99"]');
  await sleep(300); await t.ready();
  check('favorite of the same game opens', (await t.view()).map === GAMES.ut99.map && !(await t.js(`document.querySelector('#favoritesDialog').open`)));
  await t.js(`document.querySelector('#btnFavoritesList').focus()`);
  await t.key('Enter');
  check('list opens by keyboard', await t.js(`document.querySelector('#favoritesDialog').open`));
  await t.click('#favoritesDialog a[href*="ut4"]');
  await t.until(`location.pathname.includes('/ut4/') && window.__app`, 'other game');
  await t.ready();
  check('favorite of another game opens', (await t.view()).map === GAMES.ut4.map);

  // Removal, second tab
  const second = await Tab.open(`${base}/map-atlas/ut99/#map=${GAMES.ut99.map}`, { context });
  await t.click('#btnFavoritesList');
  await t.js(`(() => { const b = document.querySelector('[data-fav-era="ut99"]'); b.focus(); b.click(); })()`);
  check('remove moves focus to the next entry', (await t.js(`document.activeElement.dataset.favEra`)) === 'ut2003', await t.js(`document.activeElement.outerHTML.slice(0, 120)`));
  await sleep(200);
  check('other tab notices the removal', (await second.js(`document.querySelector('#btnFavorite').getAttribute('aria-pressed') + document.querySelector('#favoritesCount').textContent`)) === 'false5');
  for (let i = 0; i < 5; i++) await t.js(`document.querySelector('[data-fav-id]').click()`);
  check('empty list explains itself', await t.js(`document.querySelector('#favoritesDialog').textContent.includes('No favorites yet') && document.activeElement.matches('[data-vt-close]')`));

  // Damaged and hostile storage
  await second.js(`localStorage.setItem('utMapAtlas.favorites.v1', '{broken')`);
  await second.reload();
  check('broken storage is ignored', (await second.js(`document.querySelector('#favoritesCount').textContent`)) === '0');
  await second.js(`localStorage.setItem('utMapAtlas.favorites.v1', JSON.stringify([null, { era: 'constructor', id: 'x' }, { era: 'ut3', id: '"><img src=x onerror=alert(1)>', name: '<img src=x>' }]))`);
  await second.reload();
  await second.click('#btnFavoritesList');
  check('stored text is not run as HTML', await second.js(`!document.querySelector('#favoritesDialog img') && document.querySelectorAll('.vt-favs li').length === 1`));
  await second.close();
  await t.close();

  const blocked = await Tab.open(`${base}/map-atlas/ut99/`, { context: await newContext(), block: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });` });
  await blocked.click('#btnFavorite');
  await blocked.click('#btnFavoritesList');
  check('works without storage and says so', await blocked.js(`document.querySelectorAll('.vt-favs li').length === 1 && document.querySelector('.vt-note').textContent.includes('blocks storage')`));
  await blocked.click('#favoritesDialog [data-vt-close]');
  await blocked.js(`navigator.clipboard.writeText = () => Promise.reject(new Error('denied'))`);
  await blocked.click('#btnShareView');
  await sleep(200);
  check('without clipboard the link is shown to copy', await blocked.js(`document.querySelector('#shareDialog').open && document.querySelector('#shareLink').value === location.href && document.activeElement.id === 'shareLink'`));
  await blocked.close();
}

async function testPhone() {
  console.log('[phone]');
  for (const era of ONLY) {
    for (const width of [390, 320]) {
      const t = await Tab.open(`${base}/map-atlas/${era}/#map=${GAMES[era].map}`, { width, height: 800, mobile: true, context: await newContext() });
      const m = await t.js(`(() => {
        const bar = document.querySelector('#viewTools'); bar.scrollIntoView({ block: 'center', behavior: 'instant' });
        const w = document.documentElement.clientWidth;
        return { over: document.documentElement.scrollWidth - w, small: [...bar.querySelectorAll('.vt-btn')].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.right > w; }).length };
      })()`);
      check(`${era} ${width}px toolbar fits, targets are 44px`, m.over <= 1 && m.small === 0, m);
      if (width === 390) await t.shot(`${era}-phone`);
      await t.click('#btnReportMap');
      const d = await t.js(`(() => { const r = document.querySelector('#reportDialog').getBoundingClientRect(); return [r.left, innerWidth - r.right, r.top]; })()`);
      check(`${era} ${width}px dialog fits`, d.every((n) => n >= 0), d);
      if (width === 320 && era === 'ut99') await t.shot('report-320');
      await t.close();
    }
  }
}

let code = 1;
try {
  for (const era of ONLY) await testGame(era);
  if (PARTS.includes('favorites')) await testFavorites();
  await testPhone();
  check('no page errors', errors.length === 0, errors.slice(0, 5));
  console.log(`\n${passed} passed, ${failures.length} failed, ${Math.round((Date.now() - began) / 1000)} s`);
  for (const f of failures) console.log(`- ${f}`);
  code = failures.length ? 1 : 0;
} catch (err) {
  console.error('Test stopped:', err, errors.slice(0, 5));
} finally {
  const gone = new Promise((r) => chrome.once('exit', r));
  await cdp('Browser.close').catch(() => {});
  server.closeAllConnections();
  server.close();
  await Promise.race([gone, sleep(5000)]);
  await sleep(300);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch (err) { console.warn(`Could not delete ${profile}: ${err.code}`); }
}
process.exit(code);
