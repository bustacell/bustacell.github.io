#!/usr/bin/env node
/**
 * Accumulate GitHub "Traffic" (git clones + page views) for the public AI Toolkit repos
 * into data/traffic.json.
 *
 * GitHub only exposes the trailing 14 days and requires push access, so the default
 * Actions GITHUB_TOKEN cannot read it. Provide a token via TRAFFIC_TOKEN (fine-grained PAT
 * with "Administration: read" on the toolkit repos, or a classic PAT with `repo`).
 * Daily rows are merged by timestamp so history grows beyond 14 days.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '..', 'data', 'traffic.json');

const REPOS = {
  unreal: 'bustacell/unreal-ai-toolkit',
  ut99: 'bustacell/ut99-ai-toolkit',
  ut2003: 'bustacell/ut2003-ai-toolkit',
  ut2004: 'bustacell/ut2004-ai-toolkit',
  ut3: 'bustacell/ut3-ai-toolkit',
  ut4: 'bustacell/ut4-ai-toolkit',
};

const token = process.env.TRAFFIC_TOKEN || process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No TRAFFIC_TOKEN set; skipping traffic update.');
  process.exit(0);
}
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'bustacell.github.io-traffic-cache',
  Authorization: `Bearer ${token}`,
};

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

function merge(existing, fresh) {
  const map = new Map((existing || []).map((d) => [d.t, d]));
  for (const d of fresh || []) map.set(d.timestamp.slice(0, 10), { t: d.timestamp.slice(0, 10), c: d.count, u: d.uniques });
  return [...map.values()].sort((a, b) => a.t.localeCompare(b.t));
}

let prev = { repos: {} };
try {
  prev = JSON.parse(await fs.readFile(OUT_PATH, 'utf8'));
} catch {}

const out = { updatedAt: new Date().toISOString(), repos: {} };
let failures = 0;
for (const [id, slug] of Object.entries(REPOS)) {
  const old = prev.repos?.[id] || {};
  try {
    const [clones, views] = await Promise.all([
      fetchJson(`https://api.github.com/repos/${slug}/traffic/clones?per=day`),
      fetchJson(`https://api.github.com/repos/${slug}/traffic/views?per=day`),
    ]);
    out.repos[id] = {
      slug,
      clones: merge(old.clones, clones.clones),
      views: merge(old.views, views.views),
    };
  } catch (e) {
    failures++;
    console.warn(`WARN ${id}: ${e.message}`);
    if (old.clones) out.repos[id] = old;
  }
}

if (failures === Object.keys(REPOS).length) {
  console.error('All traffic fetches failed (token lacks push/admin access?). Leaving file untouched.');
  process.exit(1);
}

await fs.writeFile(OUT_PATH, JSON.stringify(out) + '\n');
console.log(`Wrote ${OUT_PATH}`);
