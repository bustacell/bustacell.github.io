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

const SKILL_ORDER = [
  'frag-movie',
  'blender-studio',
  'mapgen',
  'map-gen',
  'ut-mod',
  'bot-film',
  'map-atlas',
  'start',
];

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': headers['User-Agent'] } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

function titleCaseSlug(slug) {
  return slug
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function parseSkillMarkdown(dirName, md) {
  let name = dirName;
  let rawDesc = '';
  const fm = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fm) {
    const body = fm[1];
    const nm = body.match(/^name:\s*(.+)$/m);
    if (nm) name = nm[1].trim().replace(/^["']|["']$/g, '');
    const dm = body.match(/^description:\s*(.+)$/m);
    if (dm) rawDesc = dm[1].trim().replace(/^["']|["']$/g, '');
  }

  // Extract first H1 heading and strip trailing "(UT99 AI Toolkit)" qualifier
  let title = '';
  const h1 = md.match(/^#\s+(.+)$/m);
  if (h1) {
    title = h1[1].trim().replace(/\s*\([^)]*AI Toolkit[^)]*\)\s*$/i, '').trim();
  }
  if (!title) title = titleCaseSlug(name);

  // Trim agent-routing instructions ("Use when...", "For movies from ...") for clean public feature copy
  let summary = rawDesc
    .replace(/\s+Use when\b[\s\S]*$/i, '')
    .replace(/\s+For movies from\b[\s\S]*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (summary && !/[.!?]$/.test(summary)) summary += '.';

  return {
    id: name,
    cmd: `/${name}`,
    title,
    summary,
    isStart: name === 'start',
  };
}

async function fetchRepoSkills(slug, ref) {
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  let entries = [];
  try {
    const res = await fetchJson(`https://api.github.com/repos/${slug}/contents/.claude/skills${query}`);
    entries = Array.isArray(res) ? res.filter((e) => e.type === 'dir') : [];
  } catch {
    return [];
  }

  const branchRef = ref || 'main';
  const skills = await Promise.all(
    entries.map(async (dir) => {
      try {
        const md = await fetchText(
          `https://raw.githubusercontent.com/${slug}/${encodeURIComponent(branchRef)}/.claude/skills/${encodeURIComponent(dir.name)}/SKILL.md`
        );
        return parseSkillMarkdown(dir.name, md);
      } catch {
        return {
          id: dir.name,
          cmd: `/${dir.name}`,
          title: titleCaseSlug(dir.name),
          summary: '',
          isStart: dir.name === 'start',
        };
      }
    })
  );

  return skills.sort((a, b) => {
    const ia = SKILL_ORDER.indexOf(a.id);
    const ib = SKILL_ORDER.indexOf(b.id);
    if (ia !== -1 || ib !== -1) {
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    }
    return a.id.localeCompare(b.id);
  });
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

  const skills = await fetchRepoSkills(slug, top ? top.tag_name : repo.default_branch);
  const taskSkillCount = skills.filter((s) => !s.isStart).length;
  const hasStartSkill = skills.some((s) => s.isStart);
  const skillsSummary = taskSkillCount
    ? `${taskSkillCount} task ${taskSkillCount === 1 ? 'skill' : 'skills'}${hasStartSkill ? ' + /start' : ''}`
    : '';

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
    taskSkillCount,
    hasStartSkill,
    skillsSummary,
    skills,
    releases,
  };
}

async function main() {
  const repos = {};
  for (const [key, slug] of Object.entries(REPOS)) {
    repos[key] = await fetchRepoManifest(key, slug);
    console.log(
      `${key.padEnd(7)} ${repos[key].latestTag.padEnd(8)} releases=${String(repos[key].releaseCount).padEnd(3)} dls=${String(repos[key].totalDownloads).padEnd(4)} skills=[${repos[key].skills.map((s) => s.cmd).join(', ')}]`
    );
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
