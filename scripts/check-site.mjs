#!/usr/bin/env node
/**
 * Zero-dependency regression & smoke-test suite for bustacell.github.io.
 * Drives local Chrome over CDP (Node 22+ native WebSocket & fetch) against
 * an embedded local HTTP server.
 *
 * Checks:
 *  1. Mobile overflow & header bounds at 320px and 375px across all sitemap routes
 *  2. Zero uncaught JS exceptions on initial load
 *  3. Unified sidebar reachability, drawer focus management and Escape
 *  4. Home gateway, compact desktop scrolling and links to the main destinations
 *  5. Discord fragment deep-links (#gibblets) scroll to card after async JSON render
 *  6. Cached data/releases.json loads on /, /toolkit/, /toolkit/ut99/ without hitting api.github.com
 *  7. Map Atlas SVG catalog presence & LF-normalized byte sizes
 *  8. All 15 redirect stubs (bots/, bots/<era>/, sounds/, sounds/<era>/, audio/) point to unreal-observatory.github.io and preserve location.hash
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.gz': 'application/octet-stream',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.zip': 'application/zip',
};

const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const publicRoutes = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => {
  const { origin, pathname } = new URL(url);
  if (origin !== 'https://bustacell.github.io' || !pathname.endsWith('/')) {
    throw new Error('Unexpected public route: ' + url);
  }
  return pathname.slice(1);
});
const ROUTES = [...publicRoutes, 'insights/', 'youtube/'];
const destinations = ['discover/', 'whats-new/', 'map-atlas/compare/', 'gnomon/', 'assault/', 'showcase/'];

const REDIRECT_STUBS = [
  ['bots/index.html', 'https://unreal-observatory.github.io/bots/'],
  ['bots/unreal/index.html', 'https://unreal-observatory.github.io/bots/unreal/'],
  ['bots/ut99/index.html', 'https://unreal-observatory.github.io/bots/ut99/'],
  ['bots/ut2003/index.html', 'https://unreal-observatory.github.io/bots/ut2003/'],
  ['bots/ut2004/index.html', 'https://unreal-observatory.github.io/bots/ut2004/'],
  ['bots/ut3/index.html', 'https://unreal-observatory.github.io/bots/ut3/'],
  ['bots/ut4/index.html', 'https://unreal-observatory.github.io/bots/ut4/'],
  ['sounds/index.html', 'https://unreal-observatory.github.io/sounds/'],
  ['sounds/unreal/index.html', 'https://unreal-observatory.github.io/sounds/unreal/'],
  ['sounds/ut99/index.html', 'https://unreal-observatory.github.io/sounds/ut99/'],
  ['sounds/ut2003/index.html', 'https://unreal-observatory.github.io/sounds/ut2003/'],
  ['sounds/ut2004/index.html', 'https://unreal-observatory.github.io/sounds/ut2004/'],
  ['sounds/ut3/index.html', 'https://unreal-observatory.github.io/sounds/ut3/'],
  ['sounds/ut4/index.html', 'https://unreal-observatory.github.io/sounds/ut4/'],
  ['audio/index.html', 'https://unreal-observatory.github.io/sounds/'],
];

function checkRedirectStubs() {
  const issues = [];
  for (const [rel, target] of REDIRECT_STUBS) {
    const fp = path.join(ROOT, rel);
    if (!fs.existsSync(fp)) {
      issues.push(`Missing redirect stub: ${rel}`);
      continue;
    }
    const html = fs.readFileSync(fp, 'utf8');
    if (!html.includes(target)) issues.push(`${rel} does not reference target ${target}`);
    if (!html.includes('location.hash')) issues.push(`${rel} does not preserve location.hash`);
    if (!html.includes('noindex')) issues.push(`${rel} missing noindex meta`);
  }
  return { total: REDIRECT_STUBS.length, issues };
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Chrome binary not found. Set CHROME_PATH to run check-site.mjs.');
}

function checkCatalogSvgs() {
  const eras = ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4'];
  let checked = 0;
  let missing = 0;
  let sizeMismatch = 0;
  for (const era of eras) {
    const eraDir = path.join(ROOT, 'map-atlas', era);
    const mapsDir = path.join(eraDir, 'data', 'maps');
    if (!fs.existsSync(mapsDir)) continue;
    for (const f of fs.readdirSync(mapsDir)) {
      if (!f.endsWith('.json')) continue;
      const data = JSON.parse(fs.readFileSync(path.join(mapsDir, f), 'utf8'));
      for (const s of data.svgs || []) {
        checked++;
        const sp = path.join(eraDir, s.file);
        if (!fs.existsSync(sp)) {
          missing++;
          continue;
        }
        const buf = fs.readFileSync(sp);
        let crlf = 0;
        for (let i = 0; i < buf.length - 1; i++) {
          if (buf[i] === 13 && buf[i + 1] === 10) crlf++;
        }
        const lfBytes = buf.length - crlf;
        if (s.bytes !== lfBytes) sizeMismatch++;
      }
    }
  }
  return { checked, missing, sizeMismatch };
}

async function main() {
  const failures = [];
  execFileSync(process.execPath, ['discover/check-discover.mjs'], { cwd: ROOT, stdio: 'inherit' });
  execFileSync(process.execPath, ['scripts/build-news.mjs', '--check'], { cwd: ROOT, stdio: 'inherit' });
  for (const route of ['', ...destinations]) {
    if (!publicRoutes.includes(route)) failures.push('Missing sitemap route /' + route);
  }
  if (new Set(ROUTES).size !== ROUTES.length) failures.push('Duplicate or unlisted route in sitemap');
  for (const route of ROUTES) {
    if (!fs.existsSync(path.join(ROOT, route, 'index.html'))) failures.push('Missing page /' + route);
  }

  // 1. Static SVG catalog check
  const svgRes = checkCatalogSvgs();
  console.log(`[SVG] Checked ${svgRes.checked} files: missing=${svgRes.missing}, sizeMismatch=${svgRes.sizeMismatch}`);
  if (svgRes.missing > 0 || svgRes.sizeMismatch > 0) {
    failures.push(`SVG catalog issues: missing=${svgRes.missing}, sizeMismatch=${svgRes.sizeMismatch}`);
  }

  // 1b. Static redirect stubs check (15 stubs for moved Bots & Audio Observatory)
  const stubRes = checkRedirectStubs();
  console.log(`[Redirects] Verified ${stubRes.total - stubRes.issues.length}/${stubRes.total} redirect stubs -> unreal-observatory.github.io`);
  for (const issue of stubRes.issues) failures.push(`[Redirect] ${issue}`);

  // 2. Start local static server
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0]);
    let fp = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
    if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
    if (!fs.existsSync(fp)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fp).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(fp).pipe(res);
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const debugPort = 9240 + Math.floor(Math.random() * 500);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bustacell-smoke-'));

  const chrome = spawn(findChrome(), [
    '--headless=new',
    `--remote-debugging-port=${debugPort}`,
    '--no-sandbox',
    '--disable-gpu',
    '--mute-audio',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  let wsUrl;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!wsUrl) throw new Error('Failed to connect to headless Chrome');

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r));

  let seq = 0;
  const pending = new Map();
  const readyDocuments = new Set();
  const pageErrors = [];
  const ghApiHits = [];

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method === 'Page.lifecycleEvent' && msg.params.name === 'DOMContentLoaded') {
      readyDocuments.add(msg.params.loaderId);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params.exceptionDetails.text || 'Uncaught exception');
    } else if (msg.method === 'Network.requestWillBeSent') {
      const u = msg.params.request.url || '';
      if (u.includes('api.github.com')) ghApiHits.push(u);
    }
  });

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };

  await send('Page.enable');
  await send('Page.setLifecycleEventsEnabled', { enabled: true });
  // Page.navigate resolves at the start of navigation. Under load evaluating
  // against the previous document can report missing controls or lose the context.
  async function navigate(url) {
    const { loaderId, errorText } = await send('Page.navigate', { url });
    if (errorText) throw new Error(`${url}: ${errorText}`);
    const deadline = Date.now() + 20000;
    while (loaderId && !readyDocuments.has(loaderId)) {
      if (Date.now() >= deadline) throw new Error('Document never became ready: ' + url);
      await new Promise(resolve => setTimeout(resolve, 25));
    }
  }
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', {
    urls: ['*gc.zgo.at*', '*api.github.com*', '*fonts.googleapis.com*', '*i.ytimg.com*', '*discord.com*'],
  });

  try {
    // Exercise history on a fresh tab, before the mobile sweep fills Chrome's history limit.
    // Share a filtered search, expand all hits and restore both the filters and result count via Back.
    await navigate(baseUrl + '/map-atlas/?q=Redeemer&game=ut99&mode=CTF#search');
    await new Promise(resolve => setTimeout(resolve, 420));
    const searchCheck = await evalJs(`(async () => {
      const byId = id => document.getElementById(id);
      const results = () => document.querySelectorAll('#uniResults .uni-card');
      const until = async predicate => {
        const deadline = performance.now() + 10000;
        while (!predicate() && performance.now() < deadline) await new Promise(resolve => setTimeout(resolve, 50));
        return !!predicate();
      };
      if (!await until(() => results().length)) return { error: 'No initial results' };
      const filtered = () => byId('uniGame').value === 'ut99' && byId('uniMode').value === 'CTF'
        && byId('uniSearch').value === 'Redeemer' && results().length > 0
        && [...results()].every(a => a.href.includes('/ut99/#map=ctf-'));
      const shared = filtered();
      byId('uniReset').click();
      byId('uniMore').click();
      const all = results().length === 101 && new URL(location.href).searchParams.get('all') === '1';
      history.back();
      const limited = await until(() => results().length === 12);
      history.back();
      const restored = await until(filtered);
      history.forward();
      const forward = await until(() => results().length === 12 && !byId('uniGame').value && !byId('uniMode').value);
      return { shared, all, limited, restored, forward };
    })()`);
    console.log('[Atlas search]', searchCheck);
    if (!Object.values(searchCheck).every(v => v === true)) failures.push('[Atlas search] ' + JSON.stringify(searchCheck));

    // 3. Every public page and both unlisted dashboards at narrow phone widths.
    for (const width of [375, 320]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 812, deviceScaleFactor: 2, mobile: true });
      let okCount = 0;
      for (const route of ROUTES) {
        pageErrors.length = 0;
        await navigate(`${baseUrl}/${route}`);
        await new Promise((r) => setTimeout(r, 380));
        const res = await evalJs(`(() => {
          const vw = document.documentElement.clientWidth;
          const sw = document.documentElement.scrollWidth;
          const bsw = document.body.scrollWidth;
          const header = document.querySelector('header');
          const hdrOver = [];
          if (header) {
            for (const el of header.querySelectorAll('a,button')) {
              const st = getComputedStyle(el);
              if (st.display === 'none' || st.visibility === 'hidden') continue;
              const rect = el.getBoundingClientRect();
              if (rect.width > 0 && rect.right > vw + 1) hdrOver.push([el.className || el.id, Math.round(rect.right)]);
            }
          }
          const local = [...document.querySelectorAll('a[href],link[rel=stylesheet],script[src],img[src]')]
            .map(el => new URL(el.getAttribute('href') ?? el.getAttribute('src'), location.href))
            .filter(url => url.origin === location.origin)
            .map(url => decodeURIComponent(url.pathname));
          return { vw, sw, bsw, hdrOver, local: [...new Set(local)] };
        })()`);
        if (width === 375) {
          for (const url of res.local) {
            const file = path.join(ROOT, url, url.endsWith('/') ? 'index.html' : '');
            if (!fs.existsSync(file)) failures.push(`[Local link] /${route} → ${url}`);
          }
        }
        if (res.sw > res.vw + 1 || res.bsw > res.vw + 1 || res.hdrOver.length) {
          failures.push(`[Mobile ${width}px] /${route} overflow: sw=${res.sw}, bsw=${res.bsw}, hdr=${JSON.stringify(res.hdrOver)}`);
        } else {
          okCount++;
        }
        if (pageErrors.length) {
          failures.push(`[JS Error ${width}px] /${route}: ${pageErrors.join('; ')}`);
        }
      }
      console.log(`[Mobile ${width}px] ${okCount}/${ROUTES.length} routes passed with zero overflow`);
    }

    // 4. Desktop interactive checks: Zero-scroll Gateway, Collapsible Sidebar, Era Hubs, Insights Workspace, Releases Cache, Discord deep link
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    // 4a. Zero-scroll / Gateway checks
    ghApiHits.length = 0;
    await navigate(`${baseUrl}/`);
    await new Promise((r) => setTimeout(r, 600));
    const homeCheck = await evalJs(`(() => {
      const zeroScroll = document.documentElement.scrollHeight <= window.innerHeight + 2;
      const eraCardCount = document.querySelectorAll('[data-gw-era]').length;
      const hasToolkitHub = Boolean(document.querySelector('footer a[href="toolkit/"]'));
      const hasAtlasHub = Boolean(document.querySelector('footer a[href="map-atlas/"]'));
      const hasSisterLink = Boolean(document.querySelector('a[href="https://unreal-observatory.github.io/"]'));
      const hasLegacyWarp = Boolean(document.querySelector('[data-pnav-warp], #pnavDrawer, #pnavWarp'));
      const ut99Ver = document.querySelector('[data-era-ver="ut99"]')?.textContent?.trim() || '';
      const hasSidebar = Boolean(document.getElementById('siteSidebar'));
      return { zeroScroll, scrollH: document.documentElement.scrollHeight, winH: window.innerHeight, eraCardCount, hasToolkitHub, hasAtlasHub, hasSisterLink, hasLegacyWarp, ut99Ver, hasSidebar };
    })()`);
    console.log('[Home Gateway]', JSON.stringify(homeCheck));
    if (!homeCheck.zeroScroll) failures.push(`Home is not zero-scroll on 1440x900 (scrollH=${homeCheck.scrollH}, winH=${homeCheck.winH})`);
    if (homeCheck.eraCardCount !== 6) failures.push(`Home missing 6 era cards (count=${homeCheck.eraCardCount})`);
    if (!homeCheck.hasToolkitHub || !homeCheck.hasAtlasHub) failures.push('Home missing legacy /toolkit/ or /map-atlas/ footer links');
    if (!homeCheck.hasSisterLink) failures.push('Home missing Unreal Observatory sister-site link');
    if (homeCheck.hasLegacyWarp) failures.push('Home still contains legacy Warp/Portals trigger');
    if (!homeCheck.ut99Ver.startsWith('v')) failures.push(`Home release cache did not populate UT99 version (${homeCheck.ut99Ver})`);
    if (!homeCheck.hasSidebar) failures.push('Home missing unified #siteSidebar');
    if (ghApiHits.length) failures.push(`Home hit api.github.com despite cache: ${ghApiHits.join(', ')}`);

    // Verify that a tall two-column gateway and the collapsed rail both scroll on short desktops.
    await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 680, deviceScaleFactor: 1, mobile: false });
    const compact = await evalJs(`(async () => {
      const last = [...document.querySelectorAll('.gw-footer a')].at(-1);
      const rail = document.querySelector('.snav-body');
      const links = [...rail.querySelectorAll('.snav-link')];
      last.scrollIntoView({ block: 'end', behavior: 'instant' });
      rail.scrollTop = rail.scrollHeight;
      await new Promise(resolve => requestAnimationFrame(resolve));
      const visible = node => {
        const r = node.getBoundingClientRect();
        return r.height > 0 && r.bottom <= innerHeight + 1 && r.top >= 0 &&
          node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      };
      return { footer: visible(last), rail: visible(links.at(-1)), links: links.map(a => a.pathname) };
    })()`);
    if (!compact.footer || !compact.rail || !['/discover/', '/whats-new/', '/map-atlas/compare/'].every(u => compact.links.includes(u))) {
      failures.push('[Compact gateway] ' + JSON.stringify(compact));
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    // 4a-2. Unified sidebar and accessible link names, including nested destinations.
    await send('Accessibility.enable');
    for (const route of ['', 'ut99/', 'map-atlas/ut99/', ...destinations]) {
      await navigate(`${baseUrl}/${route}`);
      await new Promise((r) => setTimeout(r, 420));
      const beforeW = await evalJs(`Math.round(document.getElementById('siteSidebar')?.getBoundingClientRect().width || 0)`);
      const axTree = await send('Accessibility.getFullAXTree');
      const unnamedLinks = (axTree.nodes || []).filter(
        (n) => !n.ignored && n.role?.value === 'link' && (!n.name?.value || !String(n.name.value).trim())
      );
      if (unnamedLinks.length) {
        failures.push(`[A11y /${route}] Found ${unnamedLinks.length} links without accessible names in collapsed state`);
      }
      await evalJs(`document.getElementById('snavToggleBtn')?.click()`);
      await new Promise((r) => setTimeout(r, 320));
      const openState = await evalJs(`({
        expanded: document.getElementById('siteSidebar')?.classList.contains('is-expanded'),
        width: Math.round(document.getElementById('siteSidebar')?.getBoundingClientRect().width || 0),
        hasLegacyWarp: Boolean(document.querySelector('[data-pnav-warp]')),
        has50Caps: Boolean(document.querySelector('#siteSidebar a[href*="50-caps-one-race"]')),
      })`);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await new Promise((r) => setTimeout(r, 300));
      const closed = await evalJs(`!document.getElementById('siteSidebar')?.classList.contains('is-expanded')`);
      console.log(`[Sidebar /${route}]`, JSON.stringify({ beforeW, unnamedLinks: unnamedLinks.length, ...openState, closed }));
      if (beforeW < 55 || beforeW > 68) failures.push(`Sidebar collapsed width off on /${route}: ${beforeW}`);
      if (!openState.expanded || openState.width < 240) failures.push(`Sidebar did not expand cleanly on /${route}: ${JSON.stringify(openState)}`);
      if (openState.hasLegacyWarp) failures.push(`Legacy warp button still exists on /${route}`);
      if (!openState.has50Caps) failures.push(`Sidebar missing 50 Caps link on /${route}`);
      if (!closed) failures.push(`Sidebar did not collapse on Escape on /${route}`);
    }

    // 4a-2b. Homepage badge standardization & rapid hover/focus preview-switch regression test
    await navigate(`${baseUrl}/`);
    await new Promise((r) => setTimeout(r, 500));
    const homeSwitchRes = await evalJs(`(async () => {
      const badges = [...document.querySelectorAll('.gw-card .gwc-tag')].map((el) => el.textContent.trim());
      const ut99 = document.querySelector('[data-gw-era="ut99"]');
      const ut4 = document.querySelector('[data-gw-era="ut4"]');
      ut4.dispatchEvent(new Event('focus'));
      await new Promise((r) => setTimeout(r, 40));
      ut99.dispatchEvent(new Event('focus'));
      await new Promise((r) => setTimeout(r, 260));
      return {
        badges,
        activeArena: document.getElementById('gwLiveArena')?.textContent?.trim() || '',
        ut99Active: ut99.classList.contains('is-active'),
        ut4Active: ut4.classList.contains('is-active'),
      };
    })()`);
    console.log('[Home Preview Switch & Badges]', JSON.stringify(homeSwitchRes));
    if (JSON.stringify(homeSwitchRes.badges) !== JSON.stringify(['UE1', 'UE1', 'UE2', 'UE2', 'UE3', 'UE4'])) {
      failures.push(`Homepage badges not standardized to engine labels: ${JSON.stringify(homeSwitchRes.badges)}`);
    }
    if (!homeSwitchRes.activeArena.startsWith('UT99') || !homeSwitchRes.ut99Active || homeSwitchRes.ut4Active) {
      failures.push(`Homepage preview race regression: ${JSON.stringify(homeSwitchRes)}`);
    }

    // 4a-2c. Mobile drawer focus trap & background inertness check (375px)
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    await navigate(`${baseUrl}/ut99/`);
    await new Promise((r) => setTimeout(r, 450));
    const drawerTrapRes = await evalJs(`(() => {
      const aside = document.getElementById('siteSidebar');
      const closedInert = Boolean(aside?.inert);
      const opener = document.querySelector('[data-pnav-open]');
      opener?.click();
      const openModal = aside?.getAttribute('aria-modal') === 'true';
      const mainInert = Boolean(document.querySelector('main')?.inert);
      const focusInsideOnOpen = Boolean(aside?.contains(document.activeElement));
      // Simulate Shift+Tab from first focusable -> should wrap to last inside aside
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
      const focusAfterShiftTab = Boolean(aside?.contains(document.activeElement));
      // Simulate Tab from last focusable -> should wrap to first inside aside
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false, bubbles: true, cancelable: true }));
      const focusAfterTab = Boolean(aside?.contains(document.activeElement));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const mainRestored = !document.querySelector('main')?.inert;
      const closedAgainInert = Boolean(aside?.inert);
      return { closedInert, openModal, mainInert, focusInsideOnOpen, focusAfterShiftTab, focusAfterTab, mainRestored, closedAgainInert };
    })()`);
    console.log('[Mobile Drawer Focus Trap]', JSON.stringify(drawerTrapRes));
    if (Object.values(drawerTrapRes).some((v) => !v)) {
      failures.push(`Mobile drawer focus trap failed: ${JSON.stringify(drawerTrapRes)}`);
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    // 4a-3. Verify all 6 upgraded Era Showcase Hubs (/unreal/ .. /ut4/) + 3D CAD links + Show more + BR-Anubis soundtrack
    const inspect3dLinks = [];
    for (const era of ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4']) {
      pageErrors.length = 0;
      await navigate(`${baseUrl}/${era}/`);
      await new Promise((r) => setTimeout(r, 480));
      const eraRes = await evalJs(`({
        hasToolkit: Boolean(document.getElementById('toolkit')),
        hasAtlas: Boolean(document.getElementById('atlas')),
        hasCatalog: Boolean(document.getElementById('catalog')),
        hasTransPng: Boolean(document.getElementById('btnPlateTransPng')),
        hasRibbon: Boolean(document.querySelector('.era-ribbon')),
        hasShowcase: Boolean(document.getElementById('showcase')),
        termTitle: document.getElementById('termTitle')?.textContent?.trim() || '',
        inspectHref: document.getElementById('btnPlateInspect')?.getAttribute('href') || '',
        modCount: document.querySelectorAll('[data-mod-idx]').length,
        initialCards: document.querySelectorAll('#eraCatalogGrid .map-card').length,
        hasShowMore: Boolean(document.querySelector('#eraCatalogMoreBar [data-cat-more]')),
      })`);
      if (!eraRes.hasToolkit || !eraRes.hasAtlas || !eraRes.hasCatalog || !eraRes.hasTransPng || eraRes.hasRibbon) {
        failures.push(`[Era Hub /${era}/] layout check failed: ${JSON.stringify(eraRes)}`);
      }
      if (!eraRes.termTitle.startsWith('Example session')) {
        failures.push(`[Era Hub /${era}/] terminal missing 'Example session' label: ${eraRes.termTitle}`);
      }
      if (!eraRes.inspectHref.includes('&view=3dworld')) {
        failures.push(`[Era Hub /${era}/] Inspect in 3D CAD missing &view=3dworld: ${eraRes.inspectHref}`);
      } else {
        inspect3dLinks.push([era, new URL(eraRes.inspectHref, `${baseUrl}/${era}/`).href]);
      }
      if (!eraRes.hasShowMore || eraRes.initialCards !== 12) {
        failures.push(`[Era Hub /${era}/] catalog Show more missing or wrong initial count: ${JSON.stringify(eraRes)}`);
      } else if (era === 'ut99') {
        await evalJs(`document.querySelector('#eraCatalogMoreBar [data-cat-more="12"]')?.click()`);
        await new Promise((r) => setTimeout(r, 120));
        const afterCards = await evalJs(`document.querySelectorAll('#eraCatalogGrid .map-card').length`);
        if (afterCards !== 24) failures.push(`[Era Hub /ut99/] Show more did not expand 12 -> 24 (got ${afterCards})`);
      }
      if (era === 'ut99' && (!eraRes.hasShowcase || eraRes.modCount < 6)) {
        failures.push(`[Era Hub /ut99/] missing #showcase or 6 task skills (modCount=${eraRes.modCount})`);
      }
      // Verify EVERY module button displays its exact matching command in #termTitle (catches ordering mismatch)
      const modChecks = await evalJs(`(() => {
        const out = [];
        for (const btn of document.querySelectorAll('[data-mod-idx]')) {
          const cmd = btn.querySelector('.mod-cmd')?.textContent?.trim() || '';
          btn.click();
          const title = document.getElementById('termTitle')?.textContent?.trim() || '';
          out.push({ cmd, title, ok: title === 'Example session · ' + cmd });
        }
        return out;
      })()`);
      for (const mc of modChecks) {
        if (!mc.ok) failures.push(`[Era Hub /${era}/] module mismatch: clicked ${mc.cmd} -> got "${mc.title}"`);
      }
      if (era === 'ut99') {
        // Verify slow-network blueprint switching: actions disabled during load, race safe, and failure restores previous selection
        const plateRace = await evalJs(`(async () => {
          const origFetch = window.fetch.bind(window);
          let failNext = false;
          window.fetch = async (url, opts) => {
            if (failNext && String(url).includes('dm-phobos.json')) {
              await new Promise((r) => setTimeout(r, 40));
              return new Response('Not found', { status: 500 });
            }
            if (String(url).includes('dm-morpheus.json')) {
              await new Promise((r) => setTimeout(r, 180));
            }
            return origFetch(url, opts);
          };
          try {
            // 1. Slow switch Morpheus -> verify actions disabled while loading and click is blocked
            document.querySelector('[data-plate-map="dm-morpheus"]')?.click();
            await new Promise((r) => setTimeout(r, 25));
            const disabledDuringLoad =
              Boolean(document.getElementById('btnPlateTransPng')?.disabled) &&
              document.getElementById('btnPlateRawSvg')?.getAttribute('aria-disabled') === 'true' &&
              document.getElementById('btnPlateInspect')?.getAttribute('aria-disabled') === 'true';
            const rawClickEv = new MouseEvent('click', { bubbles: true, cancelable: true });
            document.getElementById('btnPlateRawSvg')?.dispatchEvent(rawClickEv);
            const rawBlockedDuringLoad = rawClickEv.defaultPrevented;

            // 2. Switch back to Deck16 before Morpheus finishes -> Deck16 must win and re-enable actions
            document.querySelector('[data-plate-map="dm-deck16-2"]')?.click();
            await new Promise((r) => setTimeout(r, 260));
            const deckWon =
              (document.getElementById('plateCode')?.textContent || '').includes('DECK16') &&
              (document.getElementById('btnPlateRawSvg')?.getAttribute('download') || '').includes('Deck16') &&
              Boolean(document.querySelector('[data-plate-map="dm-deck16-2"]')?.classList.contains('is-active')) &&
              !document.getElementById('btnPlateTransPng')?.disabled;

            // 3. Simulate failed fetch for dm-phobos -> must restore Deck16 active selection and re-enable actions
            failNext = true;
            document.querySelector('[data-plate-map="dm-phobos"]')?.click();
            await new Promise((r) => setTimeout(r, 120));
            const restoredOnFail =
              Boolean(document.querySelector('[data-plate-map="dm-deck16-2"]')?.classList.contains('is-active')) &&
              !document.getElementById('btnPlateTransPng')?.disabled;

            return { disabledDuringLoad, rawBlockedDuringLoad, deckWon, restoredOnFail };
          } finally {
            window.fetch = origFetch;
          }
        })()`);
        if (Object.values(plateRace).some((v) => !v)) {
          failures.push(`[Era Hub /ut99/] blueprint loading/race/rollback check failed: ${JSON.stringify(plateRace)}`);
        }
      }
      if (era === 'unreal') {
        const sheetsTxt = await evalJs(`document.getElementById('specSheets')?.textContent?.trim() || ''`);
        if (sheetsTxt !== '1 SVG Sheet') {
          failures.push(`[Era Hub /unreal/] expected "1 SVG Sheet" singularization, got "${sheetsTxt}"`);
        }
      }
      if (era === 'ut2003') {
        await evalJs(`document.querySelector('[data-plate-map="br-anubis"]')?.click()`);
        await new Promise((r) => setTimeout(r, 350));
        const brSound = await evalJs(`document.getElementById('specSound')?.textContent?.trim() || ''`);
        const brSong = JSON.parse(fs.readFileSync(path.join(ROOT, 'map-atlas/ut2003/data/catalog.json'), 'utf8')).maps.find((m) => m.id === 'br-anubis').song || '—';
        if (brSound !== brSong) failures.push(`[Era Hub /ut2003/] BR-Anubis soundtrack fallback bug still present: "${brSound}"`);
      }
      if (pageErrors.length) failures.push(`[Era Hub /${era}/] JS errors: ${pageErrors.join('; ')}`);
    }
    console.log('[Era Hubs] Verified all 6 era hubs, all 21 module buttons, slow blueprint switch race, Show more, and BR-Anubis soundtrack');

    // 4a-3c. Verify toolkit comparison matrix skills & UT3 FAQ consistency
    await navigate(`${baseUrl}/toolkit/`);
    await new Promise((r) => setTimeout(r, 450));
    const matrixCheck = await evalJs(`({
      ut99Agents: document.querySelector('[data-matrix-skills="ut99"]')?.textContent || '',
      ut3Agents: document.querySelector('[data-matrix-skills="ut3"]')?.textContent || '',
    })`);
    if (!matrixCheck.ut99Agents.includes('/bot-film') || !matrixCheck.ut99Agents.includes('/map-atlas')) {
      failures.push(`[Toolkit Matrix] UT99 missing /bot-film or /map-atlas: ${matrixCheck.ut99Agents}`);
    }
    if (!matrixCheck.ut3Agents.includes('/bot-film')) {
      failures.push(`[Toolkit Matrix] UT3 missing /bot-film: ${matrixCheck.ut3Agents}`);
    }
    console.log('[Toolkit Matrix] Verified UT99 and UT3 skills in comparison table');

    // Feature table: counts in the head match the ticks; picking a game marks one column; phones show one game only
    const tableRes = await evalJs(`(() => {
      const t = document.querySelector('.ft');
      const rows = [...t.querySelectorAll('tbody tr:not(.ft-group)')];
      const bad = [...t.querySelectorAll('thead th[data-g]')].filter((h) => {
        const n = rows.filter((r) => r.querySelector('td.has[data-g="' + h.dataset.g + '"]')).length;
        return h.querySelector('span').textContent !== n + ' of ' + rows.length;
      }).map((h) => h.dataset.g);
      document.querySelector('[data-ft="ut3"]').click();
      const on = [...t.querySelectorAll('tbody td.is-on')];
      return { bad, picked: on.length === rows.length && on.every((c) => c.dataset.g === 'ut3'), note: document.getElementById('ftNote').textContent };
    })()`);
    if (tableRes.bad.length || !tableRes.picked || !tableRes.note.includes('Only in UT3')) failures.push(`[Feature Table] ${JSON.stringify(tableRes)}`);
    // Prompt gallery: every medium exists, the filter leaves only its kind, every prompt can be copied
    const galleryRes = await evalJs(`(async () => {
      const cards = [...document.querySelectorAll('.ask-card')];
      const files = [...document.querySelectorAll('#gallery source, #gallery img, #gallery video[poster]')].map((e) => e.src || e.poster).filter(Boolean);
      const missing = [];
      for (const f of files) if (!(await fetch(f, { method: 'HEAD' })).ok) missing.push(f);
      document.querySelector('[data-ask="film"]').click();
      const films = cards.filter((c) => c.offsetHeight > 0);
      const filtered = films.length > 0 && films.every((c) => c.dataset.kind === 'film');
      document.querySelector('[data-ask="all"]').click();
      return { cards: cards.length, files: files.length, missing, filtered, copy: cards.every((c) => document.getElementById(c.querySelector('[data-copy]').dataset.copy)?.textContent.trim()) };
    })()`);
    if (galleryRes.cards < 12 || galleryRes.missing.length || !galleryRes.filtered || !galleryRes.copy) failures.push(`[Prompt Gallery] ${JSON.stringify(galleryRes)}`);
    console.log(`[Prompt Gallery] ${galleryRes.cards} cards, ${galleryRes.files} media files, filter and copy targets OK`);

    // Downloads: files, sizes, checksums, page text and data/downloads.json agree
    const dl = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/downloads.json'), 'utf8'));
    await navigate(`${baseUrl}/downloads/`);
    await new Promise((r) => setTimeout(r, 450));
    const dlRes = await evalJs(`(() => {
      const links = [...new Set([...document.querySelectorAll('a[href^="files/"]')].map((a) => a.getAttribute('href').slice(6)))];
      const sums = [...document.querySelectorAll('.dl-sum li')].map((l) => [l.querySelector('span').textContent, l.querySelector('code').textContent]);
      const filtered = ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4'].every((g) => {
        document.querySelector('[data-game="' + g + '"]').click();
        return [...document.querySelectorAll('.dl-card')].every((c) => (c.offsetHeight > 0) === c.dataset.games.split(' ').includes(g));
      });
      return { links, sums, filtered, active: document.querySelector('.snav-link[aria-current="page"]')?.textContent || '' };
    })()`);
    for (const d of dl) {
      const name = d.file.split('/').pop();
      const fp = path.join(ROOT, 'downloads/files', name);
      const buf = fs.existsSync(fp) ? fs.readFileSync(fp) : Buffer.alloc(0);
      const sha = createHash('sha256').update(buf).digest('hex');
      if (buf.length !== d.bytes || sha !== d.sha256) failures.push(`[Downloads] ${name}: file does not match data/downloads.json`);
      if (!dlRes.links.includes(name)) failures.push(`[Downloads] ${name}: no link on the page`);
      if (!dlRes.sums.some(([n, s]) => n === name && s === sha)) failures.push(`[Downloads] ${name}: checksum on the page is missing or wrong`);
    }
    if (dlRes.links.length !== dl.length || !dlRes.filtered || !dlRes.active.includes('Downloads')) failures.push(`[Downloads] page: ${JSON.stringify(dlRes)}`);
    console.log(`[Downloads] ${dl.length} files match their size, checksum and page`);

    // 4a-3b. Verify all 6 'Inspect in 3D CAD' deep links actually open 3D View and auto-scroll to #observatory
    for (const [era, href] of inspect3dLinks) {
      pageErrors.length = 0;
      await navigate(href);
      await new Promise((r) => setTimeout(r, 900));
      const deepRes = await evalJs(`(() => {
        const obs = document.getElementById('observatory');
        const rect = obs ? obs.getBoundingClientRect() : null;
        return {
          hash: window.location.hash,
          activeViewBtn: document.querySelector('#viewSwitch .seg-btn.active')?.dataset?.view || '',
          webglHidden: Boolean(document.getElementById('webgl3dCanvas')?.hidden),
          scrollY: Math.round(window.scrollY),
          obsTop: rect ? Math.round(rect.top) : null,
        };
      })()`);
      if (deepRes.activeViewBtn !== '3dworld' || deepRes.webglHidden || deepRes.scrollY <= 0) {
        failures.push(`[3D CAD Deep Link ${era}] failed: ${JSON.stringify(deepRes)}`);
      }
      if (pageErrors.length) failures.push(`[3D CAD Deep Link ${era}] JS errors: ${pageErrors.join('; ')}`);
    }
    console.log(`[3D CAD Deep Links] Verified all ${inspect3dLinks.length}/6 hubs open 3D View & scroll to viewer`);

    // 4a-4. Verify transparent PNG export controls exist across all 6 Map Atlases
    for (const era of ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4']) {
      await navigate(`${baseUrl}/map-atlas/${era}/`);
      await new Promise((r) => setTimeout(r, 420));
      const atlasCheck = await evalJs(`(() => ({
        floatTrans: Boolean(document.getElementById('btnSnapshotPngTrans')),
        inspTrans: Boolean(document.getElementById('btnExportTransPng')),
        svgBarTrans: Boolean(document.getElementById('btnDownloadSvgAsPngTransBar')),
        modalBgTrans: Boolean(document.querySelector('#expBgGroup [data-bg="transparent"]')),
        modalViewTrans: Boolean(document.getElementById('btnExpSingleViewPngTrans')),
      }))()`);
      if (!atlasCheck.floatTrans || !atlasCheck.inspTrans || !atlasCheck.svgBarTrans || !atlasCheck.modalBgTrans || !atlasCheck.modalViewTrans) {
        failures.push(`[Atlas Transparent PNG] /map-atlas/${era}/ missing control: ${JSON.stringify(atlasCheck)}`);
      }
    }
    console.log('[Atlas Transparent PNG] Verified all 5 transparent PNG controls across all 6 eras');

    // Check the channel guide without relying on third-party YouTube requests.
    pageErrors.length = 0;
    await navigate(`${baseUrl}/showcase/?game=UT99`);
    const guide = await evalJs(`(() => {
      const all = sel => [...document.querySelectorAll(sel)];
      const visible = () => all('#channels article:not([hidden])').length;
      const classic = visible();
      const search = document.querySelector('.filters input');
      search.value = '@UTBTnet';
      search.dispatchEvent(new Event('input'));
      const matches = visible();
      document.querySelector('#reset').click();
      const feature = document.querySelector('#feature');
      const first = feature.href;
      document.querySelector('.controls button:last-child').click();
      const changed = feature.href !== first;
      document.querySelector('.controls button:first-child').click();
      const chapters = all('#chapters a').map(a => document.querySelector(a.hash));
      const linked = chapters.every(card => {
        const scene = new URL(card.querySelector('.scene').href);
        const picks = card.querySelectorAll('.picks a');
        return picks.length === 3 && scene.searchParams.has('t') &&
          scene.searchParams.get('v') === new URL(picks[0].href).searchParams.get('v');
      });
      return { classic, matches, total: visible(), chapters: new Set(chapters).size,
        linked, controls: changed && feature.href === first };
    })()`);
    if (guide.classic !== 7 || guide.matches !== 1 || guide.total !== 10 ||
        guide.chapters !== 10 || !guide.linked || !guide.controls || pageErrors.length) {
      failures.push(`[Channel guide] ${JSON.stringify(guide)} ${pageErrors.join('; ')}`);
    }

    // 4a-5. /insights/ lists its pages by hand: every route here must be in its audit list
    const insSource = fs.readFileSync(path.join(ROOT, 'insights/app.js'), 'utf8');
    const notInInsights = ROUTES.filter((r) => !insSource.includes(`path: '/${r}'`));
    if (notInInsights.length) failures.push(`[Insights] pages missing in the audit list: ${notInInsights.join(', ')}`);

    // 4b. Overhauled /insights/ 5-view workspace & 6-Era Matrix verification
    ghApiHits.length = 0;
    pageErrors.length = 0;
    // Test unpublished pages with independent visit counts, without talking to live analytics.
    const fixture = await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
      if (location.pathname !== '/insights/') return;
      const original = window.fetch;
      const paths = [...${JSON.stringify(destinations)}, 'map-atlas/ut99/'];
      const hits = paths.map((path, i) => ({
        path: '/' + path + (i % 2 ? 'index.html' : '?from=local#test'),
        path_id: i + 1, count: i + 1, stats: [{day: '2027-01-01', daily: i + 1}]
      }));
      window.fetch = (input, ...args) => {
        const url = new URL(input, location.href);
        if (url.hostname !== 'bustacell.goatcounter.com') return original(input, ...args);
        return Promise.resolve(Response.json(url.pathname.endsWith('/hits') ? {hits} : {stats: []}));
      };
    })()` });
    await navigate(`${baseUrl}/insights/`);
    await send('Page.removeScriptToEvaluateOnNewDocument', fixture);
    await new Promise((r) => setTimeout(r, 650));
    const insViews = [];
    for (const v of ['overview', 'eras', 'audience', 'growth', 'audit']) {
      await evalJs(`document.querySelector('#viewNav [data-view="${v}"]')?.click()`);
      await new Promise((r) => setTimeout(r, 120));
      const active = await evalJs(`document.querySelector('[data-view-pane="${v}"]')?.classList.contains('is-active')`);
      insViews.push([v, active]);
      if (!active) failures.push(`/insights/ view switch failed for ${v}`);
    }
    const insCheck = await evalJs(`(async () => {
      const deadline = performance.now() + 12000;
      while ((!document.querySelector('#auditList .audit-row') || !document.querySelector('[data-other-scope]')) && performance.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      const count = key => {
        const select = document.getElementById('scopeSelect');
        select.value = key;
        select.dispatchEvent(new Event('change'));
        return Number(document.getElementById('kpiTotalValue').textContent);
      };
      const counts = {};
      for (const option of document.querySelectorAll('#featureScopes option')) {
        const path = document.querySelector('[data-other-scope="' + option.value + '"] span')?.textContent;
        if (path) counts[path.slice(1)] = count(option.value);
      }
      return {
      counts, atlas: count('atlas'), total: count('all'),
      rss: document.querySelector('#auditList').textContent.includes('+ RSS'),
      audited: [...document.querySelectorAll('#auditList a')].map(a => a.pathname.slice(1)),
      features: [...document.querySelectorAll('#featureScopes option')].map(o => {
        const card = document.querySelector('[data-other-scope="' + o.value + '"]');
        return card?.querySelector('span')?.textContent.slice(1);
      }),
      title: document.getElementById('viewHeading')?.textContent,
      auditBadge: document.getElementById('auditSummaryBadge')?.textContent,
      dlVal: document.getElementById('kpiDownloadsValue')?.textContent,
      };
    })()`);
    if (!insCheck.rss || insCheck.auditBadge !== ROUTES.length + '/' + ROUTES.length + ' PASS'
        || ROUTES.some(route => !insCheck.audited.includes(route))
        || destinations.some((route, i) => !insCheck.features.includes(route) || insCheck.counts[route] !== i + 1)
        || insCheck.atlas !== destinations.indexOf('map-atlas/compare/') + 1 + destinations.length + 1
        || insCheck.total !== (destinations.length + 1) * (destinations.length + 2) / 2) {
      failures.push('[Insights coverage] ' + JSON.stringify(insCheck));
    }
    console.log('[Insights Workspace]', JSON.stringify({ views: insViews.length, ...insCheck }));
    // A feed error must not hide a simultaneous page failure.
    const newsWarning = await evalJs(`(async () => {
      const original = window.fetch;
      window.fetch = (input, ...args) => {
        const path = new URL(input, location.href).pathname;
        if (path === '/whats-new/') return Promise.resolve(new Response('', {status: 503}));
        if (path === '/whats-new/feed.xml') return Promise.resolve(new Response('<broken>'));
        return original(input, ...args);
      };
      document.getElementById('btnReaudit').click();
      const deadline = performance.now() + 12000;
      while (performance.now() < deadline) {
        const row = document.querySelector('#auditList a[href="../whats-new/"]')?.closest('.audit-row');
        const warning = row?.querySelector('.audit-status.warn');
        if (warning) return warning.textContent;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      return 'timeout';
    })()`);
    if (newsWarning !== 'CHECK HTTP 503 + RSS') failures.push('[Insights news audit] ' + newsWarning);
    if (pageErrors.length) failures.push(`/insights/ JS errors: ${pageErrors.join('; ')}`);
    if (ghApiHits.length) failures.push(`/insights/ hit api.github.com on initial load: ${ghApiHits.join(', ')}`);

    // 4c. Discord deep link scroll test
    await navigate(`${baseUrl}/discords/#gibblets`);
    await new Promise((r) => setTimeout(r, 700));
    const discRes = await evalJs(`(() => {
      const el = document.getElementById('gibblets');
      const rect = el ? el.getBoundingClientRect() : null;
      return {
        hasId: Boolean(el),
        scrollY: Math.round(window.scrollY),
        inView: rect ? (rect.top >= 0 && rect.top < window.innerHeight) : false,
        onlineLabel: document.getElementById('statOnlineLabel')?.textContent?.trim() || '',
      };
    })()`);
    console.log('[Discords #gibblets]', JSON.stringify(discRes));
    if (!discRes.hasId || discRes.scrollY === 0 || !discRes.inView) {
      failures.push(`Discord deep link #gibblets failed: ${JSON.stringify(discRes)}`);
    }

    // 4d. Toolkit hub & UT99 page cached releases check (0 api.github.com calls)
    for (const route of ['toolkit/', 'toolkit/ut99/']) {
      ghApiHits.length = 0;
      await navigate(`${baseUrl}/${route}`);
      await new Promise((r) => setTimeout(r, 500));
      if (ghApiHits.length) failures.push(`/${route} hit api.github.com despite cache: ${ghApiHits.join(', ')}`);
    }
    console.log('[Releases Cache] /, /toolkit/, /toolkit/ut99/ resolved with 0 api.github.com calls');
  } finally {
    ws.close();
    chrome.kill();
    server.close();
    // On Windows Chrome's child processes release the profile files asynchronously.
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
    } catch (error) {
      console.warn('Chrome left a test profile at', userDataDir, error.code);
    }
  }

  if (failures.length) {
    console.error('\nFAILURES:');
    for (const f of failures) console.error(' - ' + f);
    process.exit(1);
  }
  console.log('\nALL SMOKE CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
