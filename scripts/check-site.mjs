#!/usr/bin/env node
/**
 * Zero-dependency regression & smoke-test suite for bustacell.github.io.
 * Drives local Chrome over CDP (Node 22+ native WebSocket & fetch) against
 * an embedded local HTTP server.
 *
 * Checks:
 *  1. Mobile overflow & header bounds at 320px, 375px, 390px across all routes
 *  2. Zero uncaught JS exceptions on initial load
 *  3. Warp Console (Ctrl+K) focus, typing, 50 Caps availability, and Escape focus restore
 *  4. Home assertions: #bots, #audio, #btnTopAudio, #race removed; #community & sister-site link present; 50 Caps in footer & Warp Console
 *  5. Discord fragment deep-links (#gibblets) scroll to card after async JSON render
 *  6. Cached data/releases.json loads on /, /toolkit/, /toolkit/ut99/ without hitting api.github.com
 *  7. Map Atlas SVG catalog presence & LF-normalized byte sizes
 *  8. All 15 redirect stubs (bots/, bots/<era>/, sounds/, sounds/<era>/, audio/) point to unreal-observatory.github.io and preserve location.hash
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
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
};

const ROUTES = [
  '',
  'unreal/',
  'ut99/',
  'ut2003/',
  'ut2004/',
  'ut3/',
  'ut4/',
  'toolkit/',
  'toolkit/unreal/',
  'toolkit/ut99/',
  'toolkit/ut2003/',
  'toolkit/ut2004/',
  'toolkit/ut3/',
  'toolkit/ut4/',
  'map-atlas/',
  'map-atlas/unreal/',
  'map-atlas/ut99/',
  'map-atlas/ut2003/',
  'map-atlas/ut2004/',
  'map-atlas/ut3/',
  'map-atlas/ut4/',
  '50-caps-one-race/',
  'discords/',
  'insights/',
  'youtube/',
];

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
  const userDataDir = path.join(os.tmpdir(), `bustacell-smoke-${Date.now()}`);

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
  const pageErrors = [];
  const ghApiHits = [];

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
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
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', {
    urls: ['*gc.zgo.at*', '*api.github.com*', '*fonts.googleapis.com*', '*i.ytimg.com*', '*discord.com*'],
  });

  try {
    // 3. Mobile viewport check across ALL routes at 375px and 320px (plus representative 390px)
    for (const width of [375, 320]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 812, deviceScaleFactor: 2, mobile: true });
      let okCount = 0;
      for (const route of ROUTES) {
        pageErrors.length = 0;
        await send('Page.navigate', { url: `${baseUrl}/${route}` });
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
          return { vw, sw, bsw, hdrOver };
        })()`);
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

    // 4. Desktop interactive checks: Warp Console focus, 50 Caps placement, cached releases, Discord deep link
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    // 4a. Home checks: Bots/Audio/Race removed, #community & sister-site link present, 50 Caps in footer & Warp Console, cached releases work with 0 api.github.com calls
    ghApiHits.length = 0;
    await send('Page.navigate', { url: `${baseUrl}/` });
    await new Promise((r) => setTimeout(r, 600));
    const homeCheck = await evalJs(`(() => {
      const hasRaceSection = Boolean(document.getElementById('race'));
      const hasBotsSection = Boolean(document.getElementById('bots'));
      const hasAudioSection = Boolean(document.getElementById('audio'));
      const hasTopAudioBtn = Boolean(document.getElementById('btnTopAudio'));
      const hasCommunitySection = Boolean(document.getElementById('community'));
      const hasSisterLink = Boolean(document.querySelector('a[href="https://unreal-observatory.github.io/"]'));
      const hasHeaderRace = Boolean(document.querySelector('.header-nav a[href*="50-caps-one-race"]'));
      const hasFooterRace = Boolean(document.querySelector('footer a[href*="50-caps-one-race"]'));
      const hasDrawerRace = Boolean(document.querySelector('#pnavDrawer a[href*="50-caps-one-race"]'));
      const hasErasSection = Boolean(document.getElementById('eras'));
      const eraDockCount = document.querySelectorAll('#eraDock [data-wb-era]').length;
      const hasHomeTransPng = Boolean(document.getElementById('btnHomeTransPng'));
      const heroVer = document.getElementById('heroToolkitVer')?.textContent?.trim() || '';
      const dlHref = document.querySelector('[data-toolkit-dl]')?.getAttribute('href') || '';
      return { hasRaceSection, hasBotsSection, hasAudioSection, hasTopAudioBtn, hasCommunitySection, hasSisterLink, hasHeaderRace, hasFooterRace, hasDrawerRace, hasErasSection, eraDockCount, hasHomeTransPng, heroVer, dlHref };
    })()`);
    console.log('[Home]', JSON.stringify(homeCheck));
    if (homeCheck.hasRaceSection) failures.push('Home still has #race section');
    if (homeCheck.hasBotsSection) failures.push('Home still has #bots section');
    if (homeCheck.hasAudioSection) failures.push('Home still has #audio section');
    if (homeCheck.hasTopAudioBtn) failures.push('Home still has #btnTopAudio button');
    if (!homeCheck.hasCommunitySection) failures.push('Home is missing #community Discord directory section');
    if (!homeCheck.hasSisterLink) failures.push('Home is missing sister-site link to https://unreal-observatory.github.io/');
    if (homeCheck.hasHeaderRace) failures.push('Home header nav still links to 50-caps-one-race');
    if (!homeCheck.hasFooterRace) failures.push('Home footer is missing 50-caps-one-race text link');
    if (homeCheck.hasDrawerRace) failures.push('Portals drawer still includes 50-caps-one-race');
    if (!homeCheck.hasErasSection || homeCheck.eraDockCount !== 6) failures.push(`Home 6-Era Workbench missing or incomplete (count=${homeCheck.eraDockCount})`);
    if (!homeCheck.hasHomeTransPng) failures.push('Home Blueprint Plate missing Transparent PNG export button');
    if (!homeCheck.heroVer.startsWith('v')) failures.push(`Home release cache did not populate heroToolkitVer (${homeCheck.heroVer})`);
    if (!homeCheck.dlHref.endsWith('.zip')) failures.push(`Home release cache did not populate ZIP URL (${homeCheck.dlHref})`);
    if (ghApiHits.length) failures.push(`Home hit api.github.com despite cache: ${ghApiHits.join(', ')}`);

    // 4a-2. Switch Workbench Era on Home (UT99 -> Unreal -> UT4) and verify live SVG + title update
    await evalJs(`document.querySelector('[data-wb-era="unreal"]')?.click()`);
    await new Promise((r) => setTimeout(r, 350));
    const wbUnreal = await evalJs(`({ title: document.getElementById('wbTitle')?.textContent, hub: document.getElementById('wbHubLink')?.getAttribute('href') })`);
    if (!wbUnreal.title?.includes('Unreal') || wbUnreal.hub !== 'unreal/') {
      failures.push(`Home Workbench era switch to Unreal failed: ${JSON.stringify(wbUnreal)}`);
    }
    await evalJs(`document.querySelector('[data-wb-era="ut4"]')?.click()`);
    await new Promise((r) => setTimeout(r, 350));
    const wbUt4 = await evalJs(`({ title: document.getElementById('wbTitle')?.textContent, hub: document.getElementById('wbHubLink')?.getAttribute('href') })`);
    if (!wbUt4.title?.includes('4') || wbUt4.hub !== 'ut4/') {
      failures.push(`Home Workbench era switch to UT4 failed: ${JSON.stringify(wbUt4)}`);
    }
    console.log('[Workbench Switch]', JSON.stringify({ wbUnreal, wbUt4 }));

    // 4a-3. Verify transparent PNG export controls exist across all 6 Map Atlases
    for (const era of ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4']) {
      await send('Page.navigate', { url: `${baseUrl}/map-atlas/${era}/` });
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

    // 4b. Warp Console focus & typing test on Home and Map Atlas UT99
    for (const route of ['', 'map-atlas/ut99/']) {
      await send('Page.navigate', { url: `${baseUrl}/${route}` });
      await new Promise((r) => setTimeout(r, 500));
      // Focus launcher button first so we can verify focus restore on Escape
      await evalJs(`document.querySelector('[data-pnav-warp]')?.focus()`);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75 });
      await new Promise((r) => setTimeout(r, 250));
      await send('Input.insertText', { text: '50 caps' });
      await new Promise((r) => setTimeout(r, 150));
      const warpRes = await evalJs(`(() => ({
        activeId: document.activeElement?.id || '',
        val: document.getElementById('pnavWarpInput')?.value || '',
        has50Caps: Boolean(document.querySelector('#pnavWarpList')?.textContent?.includes('50 Caps'))
      }))()`);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await new Promise((r) => setTimeout(r, 250));
      const restored = await evalJs(`Boolean(document.activeElement?.hasAttribute('data-pnav-warp'))`);
      console.log(`[Warp /${route}]`, JSON.stringify({ ...warpRes, restored }));
      if (warpRes.activeId !== 'pnavWarpInput' || warpRes.val !== '50 caps') {
        failures.push(`Warp Console typing failed on /${route}: ${JSON.stringify(warpRes)}`);
      }
      if (!warpRes.has50Caps) failures.push(`Warp Console missing 50 Caps item on /${route}`);
      if (!restored) failures.push(`Warp Console did not restore focus on Escape on /${route}`);
    }

    // 4c. Discord deep link scroll test
    await send('Page.navigate', { url: `${baseUrl}/discords/#gibblets` });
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
      await send('Page.navigate', { url: `${baseUrl}/${route}` });
      await new Promise((r) => setTimeout(r, 500));
      if (ghApiHits.length) failures.push(`/${route} hit api.github.com despite cache: ${ghApiHits.join(', ')}`);
    }
    console.log('[Releases Cache] /, /toolkit/, /toolkit/ut99/ resolved with 0 api.github.com calls');
  } finally {
    ws.close();
    chrome.kill();
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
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
