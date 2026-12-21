#!/usr/bin/env node
/**
 * Refresh live member & online presence counts in discords/data/servers.json
 * directly from Discord's public Invite API (?with_counts=true).
 *
 * Run locally or on a schedule via .github/workflows/update-discord-stats.yml
 * so visitors always get fresh counts on initial load even before client-side
 * live pulse runs (or if their browser blocks discord.com).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncDiscordsSeo } from './sync-discords-seo.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '..', 'discords', 'data', 'servers.json');

const HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'bustacell.github.io-discord-pulse/1.0 (+https://bustacell.github.io/discords/)',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchInvite(code, attempt = 0) {
  const url = `https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`;
  const res = await fetch(url, { headers: HEADERS });

  if (res.status === 429 && attempt < 3) {
    let waitMs = 1500;
    try {
      const body = await res.json();
      if (typeof body?.retry_after === 'number') {
        waitMs = Math.ceil(body.retry_after * 1000) + 250;
      }
    } catch {
      const hdr = Number(res.headers.get('retry-after'));
      if (Number.isFinite(hdr) && hdr > 0) waitMs = Math.ceil(hdr * 1000) + 250;
    }
    waitMs = Math.min(waitMs, 15000);
    console.warn(`  [429] ${code} — waiting ${waitMs}ms before retry ${attempt + 1}`);
    await sleep(waitMs);
    return fetchInvite(code, attempt + 1);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function main() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const data = JSON.parse(raw);
  const servers = Array.isArray(data.servers) ? data.servers : [];

  let updated = 0;
  let failed = 0;
  let totalOnlineBefore = 0;
  let totalOnlineAfter = 0;

  for (const s of servers) {
    const prevOnline = s.online || 0;
    const prevMembers = s.members || 0;
    totalOnlineBefore += prevOnline;

    try {
      const d = await fetchInvite(s.inviteCode);
      const nextMembers = typeof d.approximate_member_count === 'number' ? d.approximate_member_count : prevMembers;
      const nextOnline = typeof d.approximate_presence_count === 'number' ? d.approximate_presence_count : prevOnline;
      s.members = nextMembers;
      s.online = nextOnline;
      updated++;
      const delta = nextOnline - prevOnline;
      const deltaStr = delta === 0 ? '±0' : (delta > 0 ? `+${delta}` : String(delta));
      console.log(
        `  OK   ${s.name.padEnd(32)} online=${String(nextOnline).padStart(5)} (${deltaStr.padStart(5)})  members=${nextMembers}`
      );
    } catch (err) {
      failed++;
      console.warn(`  WARN ${s.name.padEnd(32)} kept snapshot (${err.message})`);
    }

    totalOnlineAfter += s.online || 0;
    await sleep(280);
  }

  console.log(`\nSummary: updated=${updated}/${servers.length}, failed=${failed}, online ${totalOnlineBefore} -> ${totalOnlineAfter}`);

  if (updated < Math.ceil(servers.length * 0.5)) {
    throw new Error(`Too few servers updated (${updated}/${servers.length}); aborting write to preserve existing snapshot.`);
  }

  data.verifiedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  data.serverCount = servers.length;

  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${DATA_PATH} (verifiedAt=${data.verifiedAt})`);
  await syncDiscordsSeo();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
