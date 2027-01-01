#!/usr/bin/env node
/**
 * Tests for /whats-new/ (scripts/build-news.mjs, whats-new/). No dependencies.
 *
 *   node scripts/test-news.mjs                 rules, feed, regeneration, links, page in headless Chrome
 *   node scripts/test-news.mjs --online        also asks YouTube: is each film public, is its date right
 *   node scripts/test-news.mjs --no-browser    without Chrome
 *   node scripts/test-news.mjs --only-browser  just the page in Chrome (can run next to --no-browser)
 *   node scripts/test-news.mjs --shots <dir>   also save pictures of the page
 *
 * Works on temporary copies and free ports; the site itself is only read.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as news from './build-news.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'build-news.mjs');
const args = process.argv.slice(2);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'news-test-'));
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const releases = JSON.parse(read('data/releases.json'));
const updates = JSON.parse(read('whats-new/updates.json'));
const clone = (v) => structuredClone(v);

let failed = 0;
const onlyBrowser = args.includes('--only-browser');
let inBrowser = false;
async function test(name, fn) {
  const start = performance.now();
  if (onlyBrowser && !inBrowser) return;
  try {
    await fn();
    const ms = performance.now() - start;
    console.log(`ok    ${name}${ms > 3000 ? ` (${(ms / 1000).toFixed(1)} s)` : ''}`);
  } catch (err) {
    failed++;
    console.log(`FAIL  ${name}\n      ${String(err.message).split('\n').slice(0, 12).join('\n      ')}`);
  }
}

/** Strict little XML reader: throws on anything that is not well-formed (enough for this feed). */
function parseXml(xml) {
  const bad = xml.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/);
  if (bad) throw new Error('forbidden control character');
  const decode = (s) => {
    if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i.test(s) || s.includes('<')) throw new Error(`unescaped text: ${s.slice(0, 80)}`);
    return s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  };
  const root = { name: '#doc', children: [], text: '' };
  const stack = [root];
  const re = /<\?xml[^>]*\?>|<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>|([^<]+)/y;
  let m;
  while (re.lastIndex < xml.length) {
    const at = re.lastIndex;
    m = re.exec(xml);
    if (!m) throw new Error(`not well-formed at ${at}: ${xml.slice(at, at + 80)}`);
    const top = stack.at(-1);
    if (m[5] !== undefined) top.text += decode(m[5]);
    else if (m[1]) {
      if (top.name !== m[2]) throw new Error(`</${m[2]}> closes <${top.name}>`);
      stack.pop();
    } else if (m[2]) {
      const attrs = Object.fromEntries([...m[3].matchAll(/([\w:.-]+)="([^"]*)"/g)].map((a) => [a[1], decode(a[2])]));
      const node = { name: m[2], attrs, children: [], text: '' };
      top.children.push(node);
      if (!m[4]) stack.push(node);
    }
  }
  if (stack.length !== 1 || root.children.length !== 1) throw new Error('unclosed or several root elements');
  return root.children[0];
}
const kids = (n, name) => n.children.filter((c) => c.name === name);
const kid = (n, name) => kids(n, name)[0]?.text;

/** A copy of just the files the build needs. */
function siteCopy(name, change = {}) {
  const dir = path.join(temp, name);
  for (const rel of ['data/releases.json', 'whats-new/updates.json', 'whats-new/index.html', 'whats-new/feed.xml']) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), change[rel] ?? read(rel));
  }
  return dir;
}
const run = (dir, ...extra) => spawnSync(process.execPath, [SCRIPT, '--root', dir, ...extra], { encoding: 'utf8' });
const outputs = (dir) => ['whats-new/index.html', 'whats-new/feed.xml'].map((f) => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'));

/* ---------- rules ---------- */

const items = news.collect(releases, updates);
/** Just after the newest update, so these tests keep working as the list grows. */
const newest = new Date(Date.parse(items[0].date) + 1000).toISOString();

await test('every stable release is listed once, prereleases are not', () => {
  const expected = Object.values(releases.repos).flatMap((r) => r.releases).filter((r) => !r.prerelease).length;
  assert.equal(items.filter((i) => i.types[0] === 'release').length, expected);
  const data = clone(releases);
  data.repos.ut4.releases[0].prerelease = true;
  assert.equal(news.releaseItems(data).length, expected - 1);
});

await test('release notes: points, paragraphs, bold, links, cut-off text', () => {
  assert.deepEqual(news.releaseNotes("### What's new\r\n\r\n- **One:** a [link](https://x.y)\r\n- `two`\r\n  goes on\r\n\r\n### Download\r\n\r\n- not this"), ['One: a link', '`two` goes on']);
  assert.deepEqual(news.releaseNotes('First release.\n\n### Download\nzip'), ['First release.']);
  assert.deepEqual(news.releaseNotes(`- whole\n- ${'x'.repeat(1500)}`), ['whole']);
  assert.deepEqual(news.releaseNotes(null), []);
  for (const i of items) assert.ok(i.points.every((p) => p && !/\*\*|^#|\]\(/.test(p)), `${i.id}: ${i.points}`);
});

await test('order: newest first and independent of the input order', () => {
  for (let i = 1; i < items.length; i++) assert.ok(items[i - 1].date >= items[i].date, items[i].id);
  const turned = clone(updates);
  turned.updates.reverse();
  const data = clone(releases);
  for (const r of Object.values(data.repos)) r.releases.reverse();
  data.repos = Object.fromEntries(Object.entries(data.repos).reverse());
  assert.deepEqual(news.collect(data, turned).map((i) => i.id), items.map((i) => i.id));
});

await test('dates with a zone offset sort by the real moment', () => {
  const data = clone(updates);
  data.updates = [
    { ...data.updates[0], id: 'early', date: '2026-12-29T01:30:00+02:00' },
    { ...data.updates[0], id: 'late', date: '2026-12-29T00:00:00Z' },
  ];
  assert.deepEqual(news.curatedItems(data).sort(news.compareItems).map((i) => [i.id, i.date]), [['late', '2026-12-29T00:00:00Z'], ['early', '2026-12-28T23:30:00Z']]);
});

await test('bad entries are refused', () => {
  const cases = { id: 'Bad Id', date: '2026-12-29', types: ['release'], games: ['ut2007'], title: '', summary: undefined, source: '', links: [], image: 'http://x.y/a.jpg' };
  for (const [key, value] of Object.entries(cases)) {
    const data = clone(updates);
    data.updates[0][key] = value;
    assert.throws(() => news.curatedItems(data), undefined, `${key} accepted`);
  }
  for (const url of ['javascript:alert(1)', 'http://x.y/', '', '//x.y:99999']) {
    const data = clone(updates);
    data.updates[0].links = [{ label: 'x', url }];
    assert.throws(() => news.curatedItems(data), undefined, `${url} accepted`);
  }
  const twice = clone(updates);
  twice.updates.push(twice.updates[0]);
  assert.throws(() => news.collect(releases, twice), /used twice/);
  const empty = clone(releases);
  empty.repos.ut3.releases = [];
  assert.throws(() => news.collect(empty, updates), /no releases for ut3/);
});

await test('no update lies in the future', () => {
  const limit = new Date(Date.now() + 3600e3).toISOString();
  for (const i of items) assert.ok(i.date <= limit, `${i.id}: ${i.date}`);
});

/* ---------- feed ---------- */

function checkFeed(xml, source) {
  const rss = parseXml(xml);
  assert.equal(rss.name, 'rss');
  assert.equal(rss.attrs.version, '2.0');
  const channel = rss.children[0];
  for (const name of ['title', 'link', 'description', 'lastBuildDate']) assert.ok(kid(channel, name), `channel ${name}`);
  const self = kids(channel, 'atom:link')[0];
  assert.deepEqual([self.attrs.href, self.attrs.rel, self.attrs.type], [`${news.PAGE}feed.xml`, 'self', 'application/rss+xml']);
  const entries = kids(channel, 'item');
  assert.equal(entries.length, Math.min(news.FEED_LIMIT, source.length));
  assert.equal(new Set(entries.map((e) => kid(e, 'guid'))).size, entries.length);
  entries.forEach((e, n) => {
    assert.equal(kid(e, 'title'), source[n].title);
    assert.equal(kid(e, 'guid'), `${news.PAGE}#${source[n].id}`);
    assert.match(kid(e, 'link'), /^https:\/\//);
    assert.match(kid(e, 'pubDate'), /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/);
    assert.equal(new Date(kid(e, 'pubDate')).getTime(), new Date(source[n].date).getTime());
    assert.ok(kid(e, 'description'));
  });
  assert.equal(kid(channel, 'lastBuildDate'), kid(entries[0], 'pubDate'));
  return entries;
}

await test('feed.xml is valid RSS 2.0 in page order', () => checkFeed(read('whats-new/feed.xml'), items));

const NASTY = `<script>alert("1")</script> & 'two' ]]> \u0007 \uD83D\uDC04 \uD800 é`;
const NASTY_CLEAN = `<script>alert("1")</script> & 'two' ]]>  \uD83D\uDC04  é`;
const nastyUpdates = clone(updates);
nastyUpdates.updates[0] = { ...nastyUpdates.updates[0], date: newest, title: NASTY, summary: NASTY, links: [{ label: NASTY, url: 'https://example.org/?a=1&b="2"' }] };
const nastyItems = news.collect(releases, nastyUpdates);

await test('feed: markup, quotes, emoji and control characters are escaped', () => {
  const [first] = checkFeed(news.renderFeed(nastyItems), nastyItems.map((i) => (i.title === NASTY ? { ...i, title: NASTY_CLEAN } : i)));
  const html = kid(first, 'description');
  assert.ok(!html.includes('<'), 'description must stay text when a reader treats it as HTML');
  assert.equal(html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), NASTY_CLEAN);
});

await test('the XML check itself notices broken feeds', () => {
  for (const bad of ['<a>&</a>', '<a><b></a></b>', '<a>', '<a/><b/>', '<a>\u0001</a>', '<a x=1/>']) assert.throws(() => parseXml(bad), undefined, bad);
});

await test('feed.xml passes the system XML parser (Python)', () => {
  for (const exe of ['python3', 'python']) {
    const r = spawnSync(exe, ['-I', '-c', 'import sys,xml.dom.minidom as m;print(len(m.parse(sys.argv[1]).getElementsByTagName("item")))', path.join(ROOT, 'whats-new', 'feed.xml')], { encoding: 'utf8' });
    if (r.error || (r.status !== 0 && !/ExpatError/.test(r.stderr))) continue;
    assert.equal(r.status, 0, r.stderr);
    assert.equal(Number(r.stdout), Math.min(news.FEED_LIMIT, items.length));
    return;
  }
  console.log('      (no Python here, skipped)');
});

/* ---------- regeneration ---------- */

await test('the committed page and feed are up to date', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

await test('building again changes nothing; a new download count or fetch time neither', () => {
  const data = clone(releases);
  data.generatedAt = '2030-01-01T00:00:00.000Z';
  for (const r of Object.values(data.repos)) for (const rel of r.releases) for (const a of rel.assets) a.download_count += 7;
  const dir = siteCopy('again', { 'data/releases.json': JSON.stringify(data) });
  const before = outputs(dir);
  const times = fs.statSync(path.join(dir, 'whats-new/feed.xml')).mtimeMs;
  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(outputs(dir), before);
  assert.equal(fs.statSync(path.join(dir, 'whats-new/feed.xml')).mtimeMs, times);
});

await test('Windows line ends and another time zone give the same result', () => {
  const crlf = Object.fromEntries(['data/releases.json', 'whats-new/updates.json', 'whats-new/index.html'].map((f) => [f, read(f).replace(/\n/g, '\r\n')]));
  const dir = siteCopy('crlf', { ...crlf, 'whats-new/feed.xml': '' });
  execFileSync(process.execPath, [SCRIPT, '--root', dir], { env: { ...process.env, TZ: 'Pacific/Auckland', LANG: 'de_DE' } });
  assert.deepEqual(outputs(dir), [read('whats-new/index.html'), read('whats-new/feed.xml')]);
});

await test('a new release shows up in page and feed by itself', () => {
  const data = clone(releases);
  data.repos.ut99.releases.unshift({ ...data.repos.ut99.releases[0], tag_name: 'v99.0.0', published_at: newest });
  const dir = siteCopy('release', { 'data/releases.json': JSON.stringify(data) });
  assert.equal(run(dir, '--check').status, 1);
  assert.equal(run(dir).status, 0);
  for (const text of outputs(dir)) assert.ok(text.includes('UT99 AI Toolkit v99.0.0'));
});

await test('a broken updates.json writes nothing', () => {
  const broken = clone(updates);
  broken.updates[3].date = 'soon';
  const data = clone(releases);
  data.repos.ut99.releases[0].name = 'changed';
  for (const [n, text] of [JSON.stringify(broken), '{ not json'].entries()) {
    const dir = siteCopy(`broken${n}`, { 'whats-new/updates.json': text, 'data/releases.json': JSON.stringify(data) });
    const before = outputs(dir);
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /build-news:/);
    assert.deepEqual(outputs(dir), before);
  }
});

/* ---------- links ---------- */

const PENDING = ['discover/', 'map-atlas/compare/', 'gnomon/'];
await test('every local link and picture exists', () => {
  const html = read('whats-new/index.html');
  const missing = new Set();
  const waiting = new Set();
  for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = new URL(raw.replace(/&amp;/g, '&'), news.PAGE);
    if (url.origin + '/' !== news.SITE) continue;
    const rel = decodeURIComponent(url.pathname.slice(1));
    const file = path.join(ROOT, rel.endsWith('/') || !rel ? `${rel}index.html` : rel);
    if (!fs.existsSync(file)) (PENDING.includes(rel) ? waiting : missing).add(rel);
    else if (url.hash && !fs.readFileSync(file, 'utf8').includes(`id="${url.hash.slice(1)}"`)) missing.add(rel + url.hash);
  }
  for (const rel of waiting) console.log(`      WAITING: /${rel} is linked but not there yet`);
  assert.deepEqual([...missing], []);
});

/* ---------- YouTube ---------- */

if (args.includes('--online')) {
  const films = items.flatMap((i) => i.links.map((l) => ({ i, id: l.url.match(/youtube\.com\/watch\?v=([\w-]{11})/)?.[1] })).filter((f) => f.id));
  await test(`YouTube: all ${films.length} films are public and dated right`, async () => {
    const problems = await Promise.all(films.map(async ({ i, id }) => {
      const html = await (await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: { 'Accept-Language': 'en' } })).text();
      const status = html.match(/"playabilityStatus":\{"status":"(\w+)"/)?.[1];
      const unlisted = html.match(/"isUnlisted":(\w+)/)?.[1];
      const date = html.match(/"publishDate":"([^"]+)"/)?.[1];
      if (status !== 'OK' || unlisted !== 'false') return `${i.id}: status ${status}, unlisted ${unlisted}`;
      if (Math.abs(new Date(date) - new Date(i.date)) > 60e3) return `${i.id}: published ${date}, listed ${i.date}`;
      return '';
    }));
    assert.deepEqual(problems.filter(Boolean), []);
  });
}

/* ---------- page ---------- */

const chromePath = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && fs.existsSync(p));

async function browserTests() {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
  const nastyPage = news.fillPage(read('whats-new/index.html'), nastyItems);
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname.slice(1));
    if (rel === 'nasty/') return res.writeHead(200, { 'Content-Type': types['.html'] }).end(nastyPage);
    let file = path.join(ROOT, rel);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const profile = path.join(temp, 'chrome');
  const chrome = spawn(chromePath, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  const until = async (what, fn, ms = 15000) => {
    for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50))) {
      const v = await Promise.resolve().then(fn).catch(() => null);
      if (v) return v;
    }
    throw new Error(`timeout: ${what}`);
  };
  let ws;
  try {
    const port = await until('Chrome', () => fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
    const page = await until('tab', async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'));
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let seq = 0;
    const waiting = new Map();
    const errors = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id) {
        const { ok, no } = waiting.get(m.id) || {};
        if (!ok) return;
        waiting.delete(m.id);
        if (m.error) no(new Error(m.error.message)); else ok(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    };
    ws.onclose = () => { for (const { no } of waiting.values()) no(new Error('Chrome closed the connection')); };
    const send = (method, params = {}) => new Promise((ok, no) => {
      const id = ++seq;
      const timer = setTimeout(() => no(new Error(`timeout: ${method}`)), 20000);
      const end = (fn) => (v) => { clearTimeout(timer); fn(v); };
      waiting.set(id, { ok: end(ok), no: end(no) });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const js = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const size = (width, height = 900) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    const open = async (rel) => {
      const target = base + rel;
      await send('Page.navigate', { url: 'about:blank' });
      await until('blank page', () => js('location.href === "about:blank"'));
      await send('Page.navigate', { url: target });
      await until(rel, () => js('location.href !== "about:blank" && document.readyState !== "loading" && !!document.querySelector(".snav")'));
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: ['*gc.zgo.at*', ...(args.includes('--shots') ? [] : ['*i.ytimg.com*', '*fonts.g*'])] });

    const view = `(() => ({
      query: location.search, status: document.getElementById('status').textContent,
      ids: [...document.querySelectorAll('.wn-item')].filter((e) => e.getClientRects().length).map((e) => e.id),
      emptyGroups: [...document.querySelectorAll('.wn-day,.wn-month')].filter((e) => e.getClientRects().length && ![...e.querySelectorAll('.wn-item')].some((i) => i.getClientRects().length)).length,
      pressed: [...document.querySelectorAll('.wn-group [aria-pressed=true]')].map((b) => b.dataset.type || b.dataset.game),
      empty: document.getElementById('empty').getClientRects().length > 0,
      reset: document.getElementById('reset').getClientRects().length > 0 }))()`;
    const click = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
    const expected = (type, game) => items.filter((i) => (type === 'all' || i.types.includes(type)) && (game === 'all' || i.games.includes(game))).map((i) => i.id);

    await test('page: everything in order, nothing filtered', async () => {
      await size(1280);
      await open('whats-new/');
      const v = await js(view);
      assert.deepEqual(v.ids, expected('all', 'all'));
      assert.deepEqual([v.status, v.reset, v.empty, v.query], [`${items.length} updates`, false, false, '']);
    });
    await test('page: each filter, alone and combined, matches the data', async () => {
      for (const type of ['all', ...Object.keys(news.TYPES)]) {
        for (const game of ['all', ...Object.keys(news.GAMES)]) {
          await click(`button[data-type=${type}]`);
          await click(`button[data-game=${game}]`);
          const v = await js(view);
          const want = expected(type, game);
          assert.deepEqual(v.ids, want, `${type} ${game}`);
          assert.deepEqual(v.pressed, [type, game]);
          assert.equal(v.emptyGroups, 0);
          assert.equal(v.empty, want.length === 0);
          const q = new URLSearchParams(v.query);
          assert.deepEqual([q.get('type') ?? 'all', q.get('game') ?? 'all'], [type, game]);
        }
      }
    });
    await test('page: shared address, back, reset, wrong values', async () => {
      await open('whats-new/?type=film&game=ut99');
      assert.deepEqual((await js(view)).ids, expected('film', 'ut99'));
      await click('button[data-type=atlas]');
      assert.deepEqual((await js(view)).ids, expected('atlas', 'ut99'));
      await js('history.back()');
      await until('back', async () => (await js(view)).pressed[0] === 'film');
      assert.deepEqual((await js(view)).ids, expected('film', 'ut99'));
      await click('#reset');
      const v = await js(view);
      assert.deepEqual([v.ids.length, v.query], [items.length, '']);
      await open('whats-new/?type=%3Cb%3E&game=quake');
      assert.deepEqual((await js(view)).pressed, ['all', 'all']);
    });
    await test('page: a link to one update opens it, even against the filter', async () => {
      const id = items.find((i) => i.types[0] === 'atlas').id;
      await open(`whats-new/?type=film#${id}`);
      const r = await js(`(() => { const b = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect(); return { top: b.top, h: b.height, hash: location.hash, q: location.search }; })()`);
      assert.ok(r.h > 0 && r.top >= 60 && r.top < 300, JSON.stringify(r));
      assert.deepEqual([r.hash, r.q], [`#${id}`, '']);
    });
    await test('page: no sideways scrolling from 320 to 1920 px, controls are reachable', async () => {
      await open('whats-new/');
      for (const width of [320, 375, 768, 959, 1280, 1920]) {
        await size(width);
        await js('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
        const r = await js(`(() => { const w = document.documentElement.clientWidth; return { over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - w,
          out: [...document.querySelectorAll('main *, header.nav *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > w + 1 || b.left < -1); }).map((e) => e.className || e.tagName).slice(0, 5),
          small: [...document.querySelectorAll('.wn-filter button')].filter((b) => b.getClientRects().length && b.offsetHeight < 32).length }; })()`);
        assert.ok(r.over <= 1 && !r.out.length && !r.small, `${width}px: ${JSON.stringify(r)}`);
      }
    });
    await test('page: links and buttons have names, ids are unique, headings in order', async () => {
      await size(1280);
      await open('whats-new/');
      await send('Accessibility.enable');
      const tree = (await send('Accessibility.getFullAXTree')).nodes.filter((n) => !n.ignored && ['link', 'button'].includes(n.role?.value));
      assert.equal(tree.filter((n) => !n.name?.value?.trim()).length, 0);
      const r = await js(`(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); const h = [...document.querySelectorAll('main h1,main h2,main h3,main h4')].map((e) => +e.tagName[1]);
        return { twice: ids.filter((x, i) => ids.indexOf(x) !== i), jumps: h.filter((n, i) => i && n > h[i - 1] + 1).length, h1: h.filter((n) => n === 1).length }; })()`);
      assert.deepEqual(r, { twice: [], jumps: 0, h1: 1 });
    });
    await test('page: hostile text stays text', async () => {
      await open('nasty/');
      const r = await js(`(() => { const h = document.querySelector('.wn-item h4'); return { text: h.textContent, kids: h.querySelectorAll('script').length, href: h.firstElementChild.href }; })()`);
      assert.deepEqual(r, { text: NASTY_CLEAN, kids: 0, href: 'https://example.org/?a=1&b=%222%22' });
    });
    await test('page: without JavaScript the full list is there and the filter is not', async () => {
      await send('Emulation.setScriptExecutionDisabled', { value: true });
      await send('Page.navigate', { url: `${base}whats-new/` });
      await until('no-js page', () => js('location.pathname === "/whats-new/" && document.readyState === "complete"'));
      const r = await js(`({ n: [...document.querySelectorAll('.wn-item')].filter((e) => e.getClientRects().length).length, filter: document.querySelector('.wn-filter').getClientRects().length })`);
      await send('Emulation.setScriptExecutionDisabled', { value: false });
      assert.deepEqual(r, { n: items.length, filter: 0 });
    });
    await test('feed.xml is accepted by Chrome\'s XML parser', async () => {
      await open('whats-new/');
      const r = await js(`fetch('feed.xml').then((r) => r.text()).then((t) => { const d = new DOMParser().parseFromString(t, 'application/xml'); return { err: d.querySelectorAll('parsererror').length, n: d.querySelectorAll('item').length }; })`);
      assert.deepEqual(r, { err: 0, n: Math.min(news.FEED_LIMIT, items.length) });
    });
    await test('page: no script errors in any of these views', () => assert.deepEqual(errors, []));

    if (args.includes('--shots')) {
      const dir = path.resolve(args[args.indexOf('--shots') + 1]);
      fs.mkdirSync(dir, { recursive: true });
      for (const [name, width, height, rel] of [['desktop', 1440, 1000, ''], ['desktop-2', 1440, 1400, '#downloads-aishrine'], ['atlas', 1440, 1400, '?type=atlas'], ['mobile', 390, 844, ''], ['mobile-film', 390, 1500, '?type=film']]) {
        await size(width, height);
        await open(`whats-new/${rel}`);
        await new Promise((r) => setTimeout(r, 1500));
        fs.writeFileSync(path.join(dir, `${name}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
      }
    }
  } finally {
    // Ask Chrome to close itself: killing it can leave helper processes that lock the profile.
    const gone = new Promise((r) => (chrome.exitCode === null ? chrome.once('exit', r) : r()));
    ws?.close();
    try {
      const [port, route] = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n');
      const control = new WebSocket(`ws://127.0.0.1:${port}${route.trim()}`);
      control.onerror = () => chrome.kill();
      control.onopen = () => control.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    } catch {
      chrome.kill();
    }
    await Promise.race([gone, new Promise((r) => setTimeout(r, 8000))]);
    if (chrome.exitCode === null) chrome.kill();
    server.closeAllConnections();
    server.close();
  }
}

try {
  if (args.includes('--no-browser')) console.log('      page tests skipped (--no-browser)');
  else if (!chromePath) { failed++; console.log('FAIL  Chrome not found: set CHROME_PATH or use --no-browser'); }
  else { inBrowser = true; await browserTests(); }
} catch (err) {
  failed++;
  console.log(`FAIL  browser: ${err.stack}`);
} finally {
  // Chrome may hold its profile for a moment after it ends.
  for (let n = 0; n < 20 && fs.existsSync(temp); n++) {
    try { fs.rmSync(temp, { recursive: true, force: true }); } catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  if (fs.existsSync(temp)) console.log(`      could not remove ${temp}`);
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
