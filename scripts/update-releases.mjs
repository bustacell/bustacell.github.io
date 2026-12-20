#!/usr/bin/env node
/**
 * Fetch latest repository metadata & release manifests for all 6 Unreal AI Toolkits
 * and write a compact static snapshot to data/releases.json.
 *
 * Uses GITHUB_TOKEN when available (GitHub Actions provides it automatically),
 * eliminating anonymous per-visitor GitHub API 403 rate limits on the live site.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '..', 'data', 'releases.json');

const REPOS = {
  unreal: 'bustacell/unreal-ai-toolkit',
  ut99: 'bustacell/ut99-ai-toolkit',
  ut2003: 'bustacell/ut2003-ai-toolkit',
  ut2004: 'bustacell/ut2004-ai-toolkit',
  ut3: 'bustacell/ut3-ai-toolkit',
  ut4: 'bustacell/ut4-ai-toolkit',
};

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'bustacell.github.io-release-cache',
};
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function fetchRepoManifest(key, slug) {
  const [repo, rawReleases] = await Promise.all([
    fetchJson(`https://api.github.com/repos/${slug}`),
    fetchJson(`https://api.github.com/repos/${slug}/releases?per_page=100`),
  ]);

  const releases = (Array.isArray(rawReleases) ? rawReleases : [])
    .filter((r) => !r.draft)
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
    .map((r) => ({
      tag_name: r.tag_name,
      name: r.name || r.tag_name,
      published_at: r.published_at,
      html_url: r.html_url,
      prerelease: Boolean(r.prerelease),
      body: (r.body || '').slice(0, 1400),
      assets: (r.assets || []).map((a) => ({
        name: a.name,
        browser_download_url: a.browser_download_url,
        size: a.size || 0,
        download_count: a.download_count || 0,
      })),
    }));

  const pub = releases.filter((r) => !r.prerelease);
  const top = pub[0] || releases[0] || null;
  const topZip = top ? top.assets.find((a) => a.name.endsWith('.zip')) : null;
  const totalDownloads = releases.reduce(
    (sum, r) => sum + r.assets.reduce((s, a) => s + (a.download_count || 0), 0),
    0
  );

  return {
    slug,
    repo: {
      stargazers_count: repo.stargazers_count || 0,
      forks_count: repo.forks_count || 0,
      open_issues_count: repo.open_issues_count || 0,
      pushed_at: repo.pushed_at || '',
    },
    latestTag: top ? top.tag_name : '',
    zipUrl: topZip ? topZip.browser_download_url : `https://github.com/${slug}/releases/latest`,
    zipSize: topZip ? topZip.size : 0,
    publishedAt: top ? top.published_at : '',
    totalDownloads,
    releaseCount: pub.length || releases.length,
    releases,
  };
}

async function main() {
  const repos = {};
  for (const [key, slug] of Object.entries(REPOS)) {
    repos[key] = await fetchRepoManifest(key, slug);
    console.log(`${key.padEnd(7)} ${repos[key].latestTag.padEnd(8)} releases=${repos[key].releaseCount} dls=${repos[key].totalDownloads}`);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    repos,
  };

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
