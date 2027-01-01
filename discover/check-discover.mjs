#!/usr/bin/env node
/* Checks /discover/ against the site's own data. No browser, no network, no dependencies.
 * Run after adding cards, films, maps or downloads: node discover/check-discover.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const html = read('discover/index.html');
const fail = [];
const num = (s) => Number(String(s).replace(/\D/g, ''));
const expect = (name, shown, real) => { if (num(shown ?? '') !== real) fail.push(`${name}: page says ${shown}, data says ${real}`); };
const stat = (name) => html.match(new RegExp(`data-stat="${name}">([\\d,]+)<`))?.[1];

// Totals, counted from the map entries themselves
const sum = { maps: 0, svgs: 0, navLinks: 0 };
const known = new Set();
for (const era of ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4']) {
  const { maps } = json(`map-atlas/${era}/data/catalog.json`);
  maps.forEach((m) => known.add(`${era}:${m.id}`));
  const real = {
    maps: maps.length,
    svgs: maps.reduce((a, m) => a + m.svgs.length, 0),
    navLinks: maps.reduce((a, m) => a + (m.navLinks || 0), 0),
  };
  const row = html.match(new RegExp(`<tr data-era="${era}"[^]*?</tr>`))[0];
  for (const k of Object.keys(sum)) {
    sum[k] += real[k];
    expect(`${era} ${k}`, row.match(new RegExp(`data-v="${k}">([\\d,]+)<`))?.[1], real[k]);
  }
  expect(`${era} bar`, row.match(/--w:(\d+)/)?.[1], real.maps);
}
for (const k of Object.keys(sum)) expect(k, stat(k), sum[k]);

// Downloads: one creation can have a ZIP per game
const zips = json('data/downloads.json');
expect('zips', stat('zips'), zips.length);
expect('creations', stat('creations'), new Set(zips.map((z) => path.basename(z.file).replace(/^[a-z]+\d*-/, '').replace(/-v[\d.]+\.zip$/, ''))).size);

// Count long-form films in the channel cache linked on public pages, excluding the automated feed.
// The cache can retain unlisted uploads. Check visibility on YouTube before adding any film.
const channelVideos = new Map(json('youtube/data/stats.json').videos.map((v) => [v.id, v]));
const idsIn = (text) => [...text.matchAll(/(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube-nocookie\.com\/embed\/)([\w-]{11})/g)].map((m) => m[1]);
const linked = new Set();
for (const [, loc] of read('sitemap.xml').matchAll(/<loc>https:\/\/bustacell\.github\.io\/(.*?)<\/loc>/g)) {
  if (loc === 'whats-new/') continue;
  const file = path.join(ROOT, loc, 'index.html');
  if (fs.existsSync(file)) idsIn(fs.readFileSync(file, 'utf8')).forEach((id) => linked.add(id));
}
expect('films', stat('films'), [...linked].filter((id) => channelVideos.has(id) && !channelVideos.get(id).isShort).length);
for (const id of new Set(idsIn(html))) if (!channelVideos.has(id)) fail.push(`film ${id} is missing from the channel cache`);

// Local links, anchors, pictures; cards; unique ids
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
if (new Set(ids).size !== ids.length) fail.push('duplicate id');
const pool = JSON.parse(html.match(/id="surprisePool">([^]*?)<\/script>/)[1]);
const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).concat(Object.values(pool).flat());
for (const ref of new Set(refs)) {
  const url = new URL(ref, 'http://local/discover/');
  if (url.host !== 'local') continue;
  for (const k of ['a', 'b']) if (url.searchParams.has(k) && !known.has(url.searchParams.get(k))) fail.push(`unknown map in ${ref}`);
  const file = path.join(ROOT, decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
  if (!fs.existsSync(file)) fail.push(`missing: ${ref}`);
  else if (url.hash && !fs.readFileSync(file, 'utf8').includes(`id="${url.hash.slice(1)}"`)) fail.push(`missing anchor: ${ref}`);
}
const kinds = ['investigation', 'film', 'comparison', 'download', 'map'];
for (const [card, attrs] of html.replace(/<!--[^]*?-->/g, '').matchAll(/<article ([^>]*)>[^]*?<\/article>/g)) {
  const id = attrs.match(/id="([^"]+)"/)?.[1];
  if (!id || !kinds.includes(attrs.match(/data-kind="([^"]+)"/)?.[1])) fail.push(`card ${id}: id or data-kind`);
  if (!/<h[23]><a /.test(card) || !/<img src="(?!https?:)[^"]+" alt="[^"]+"/.test(card)) fail.push(`card ${id}: linked heading or local picture with alt text`);
}

if (fail.length) { console.error(fail.map((f) => '✗ ' + f).join('\n')); process.exit(1); }
console.log(`OK: ${sum.maps} maps, ${sum.svgs} blueprints, ${sum.navLinks} navigation links, ${stat('films')} films, ${stat('creations')} creations, ${zips.length} ZIPs`);
