#!/usr/bin/env node
/**
 * Sync static SEO HTML (pre-rendered server cards + JSON-LD CollectionPage,
 * BreadcrumbList, ItemList, FAQPage) inside discords/index.html directly from
 * discords/data/servers.json so search engines index all 36 servers immediately
 * with zero client-side JS dependency and zero layout shift.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'discords', 'data', 'servers.json');
const HTML_PATH = path.join(ROOT, 'discords', 'index.html');

const ERA_META = {
  multi: { short: 'Multi-Era', name: 'Multi-Era & Core Infrastructure', accent: '#6c7aff', rgb: '108, 122, 255' },
  unreal: { short: 'Unreal', name: 'Unreal (1998) & Gold', accent: '#7fe3c8', rgb: '127, 227, 200' },
  ut99: { short: 'UT99', name: 'Unreal Tournament (1999)', accent: '#f4b740', rgb: '244, 183, 64' },
  ut2003: { short: 'UT2003', name: 'Unreal Tournament 2003', accent: '#b57dff', rgb: '181, 125, 255' },
  ut2004: { short: 'UT2004', name: 'Unreal Tournament 2004', accent: '#38b6ff', rgb: '56, 182, 255' },
  ut3: { short: 'UT3', name: 'Unreal Tournament 3', accent: '#ff7b29', rgb: '255, 123, 41' },
  ut4: { short: 'UT4', name: 'Unreal Tournament 4', accent: '#2ee68a', rgb: '46, 230, 138' },
  spinoffs: { short: 'Spin-Offs', name: 'Unreal II XMP & Championship', accent: '#ff6b9d', rgb: '255, 107, 157' },
};

const CAT_LABELS = {
  core: 'Core & Patches',
  competitive: 'Competitive & PUGs',
  modes: 'Mode Specialist',
  casual: 'Casual & Nights',
  regional: 'Regional',
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(n) {
  return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—';
}

function activityPct(s) {
  if (!s.members || !s.online) return 0;
  return Math.min(100, Math.round((s.online / s.members) * 100));
}

function renderEraPills(s) {
  if (s.franchiseWide) {
    return `<button type="button" class="badge badge-era" data-era-pick="all" style="--b-col:#6c7aff;--b-rgb:108,122,255" title="Covers all Unreal &amp; Unreal Tournament titles">All Eras</button>`;
  }
  const list = Array.isArray(s.eras) && s.eras.length ? s.eras : [s.primaryEra || 'ut99'];
  if (list.length >= 4) {
    return `<button type="button" class="badge badge-era" data-era-pick="all" style="--b-col:#6c7aff;--b-rgb:108,122,255" title="Supports ${esc(list.join(', '))}">Multi-Era</button>`;
  }
  return list.map((id) => {
    const m = ERA_META[id] || ERA_META.multi;
    return `<button type="button" class="badge badge-era" data-era-pick="${esc(id)}" style="--b-col:${m.accent};--b-rgb:${m.rgb}" title="Filter by ${esc(m.name)}">${esc(m.short)}</button>`;
  }).join('');
}

function renderServerCard(s) {
  const catLabel = CAT_LABELS[s.category] || s.category;
  const pct = activityPct(s);
  const cm = ERA_META[s.primaryEra] || ERA_META.multi;
  const iconHtml = s.icon
    ? `<img class="srv-icon" src="${esc(s.icon)}" alt="${esc(s.name)} icon" width="54" height="54" loading="lazy">`
    : `<span class="srv-monogram" aria-hidden="true">${esc((s.name || 'UT').slice(0, 2).toUpperCase())}</span>`;
  const modesHtml = (s.modes || [])
    .map((m) => `<button type="button" class="mode-chip" data-mode="${esc(m)}" title="Filter by ${esc(m)}">${esc(m)}</button>`)
    .join('');
  const websiteHtml = s.website
    ? `<a class="btn btn-ghost btn-xs" href="${esc(s.website)}" target="_blank" rel="noopener" title="Open ${esc(s.name)} website">Site ↗</a>`
    : '';

  return [
    `          <article class="srv-card${s.featured ? ' featured' : ''}" id="${esc(s.slug)}" data-slug="${esc(s.slug)}" style="--card-era:${cm.accent};--card-era-rgb:${cm.rgb}">`,
    `            <div class="srv-head">`,
    `              <div class="srv-icon-wrap">${iconHtml}</div>`,
    `              <div class="srv-title-col">`,
    `                <div class="srv-title-row">`,
    `                  <h3 class="srv-name">${esc(s.name)}</h3>`,
    `                  ${renderEraPills(s)}`,
    `                  <span class="badge badge-cat-${esc(s.category)}">${esc(catLabel)}</span>`,
    `                  <span class="badge badge-region">${esc(s.region)}</span>`,
    `                </div>`,
    `                <div class="srv-metrics">`,
    `                  <span class="metric-online" data-card-online>${fmtNum(s.online)} online</span>`,
    `                  <span class="metric-members" data-card-members>${fmtNum(s.members)} members</span>`,
    `                  <span class="metric-ratio" title="${pct}% of members currently online"><span class="ratio-track" aria-hidden="true"><span class="ratio-fill" data-card-ratio-bar style="width:${Math.min(100, pct * 2.5)}%"></span></span><span data-card-ratio-txt>${pct}% active</span></span>`,
    `                </div>`,
    `              </div>`,
    `            </div>`,
    `            <p class="srv-summary">${esc(s.summary)}</p>`,
    `            <p class="srv-best"><strong>Best for:</strong> ${esc(s.bestFor)}</p>`,
    `            <div class="srv-modes" aria-label="Game modes and focus">${modesHtml}</div>`,
    `            <div class="srv-foot">`,
    `              <div class="srv-foot-left"><button type="button" class="btn btn-ghost btn-xs" data-copy="${esc(s.inviteUrl)}" title="Copy invite link">Copy Invite</button>${websiteHtml}<span class="srv-code-pill">discord.gg/${esc(s.inviteCode)}</span></div>`,
    `              <div class="srv-foot-right"><a class="btn btn-blurple btn-join" href="${esc(s.inviteUrl)}" target="_blank" rel="noopener">Join Discord ↗</a></div>`,
    `            </div>`,
    `          </article>`,
  ].join('\n');
}

function buildJsonLd(data) {
  const servers = data.servers || [];
  const sorted = [...servers].sort((a, b) => {
    const wa = a.franchiseWide ? 0 : 1;
    const wb = b.franchiseWide ? 0 : 1;
    if (wa !== wb) return wb - wa;
    const fa = a.featured ? 1 : 0;
    const fb = b.featured ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return (b.online || 0) - (a.online || 0);
  });

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': 'https://bustacell.github.io/discords/#webpage',
        url: 'https://bustacell.github.io/discords/',
        name: `Unreal Tournament Discords — ${servers.length} Live-Verified Servers (Unreal, UT99, UT2004, UT3 & UT4)`,
        description: `Complete directory of ${servers.length} permanent-invite Unreal & Unreal Tournament Discord servers across Unreal (1998), UT99, UT2003, UT2004, UT3, UT4, Unreal II: XMP, and Unreal Championship.`,
        dateModified: data.verifiedAt || new Date().toISOString(),
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          name: 'bustacell · Six Eras of Unreal',
          url: 'https://bustacell.github.io/',
        },
        about: [
          { '@type': 'VideoGame', name: 'Unreal', datePublished: '1998' },
          { '@type': 'VideoGame', name: 'Unreal Tournament', alternateName: 'UT99', datePublished: '1999' },
          { '@type': 'VideoGame', name: 'Unreal Tournament 2003', alternateName: 'UT2003', datePublished: '2002' },
          { '@type': 'VideoGame', name: 'Unreal Tournament 2004', alternateName: 'UT2004', datePublished: '2004' },
          { '@type': 'VideoGame', name: 'Unreal Tournament 3', alternateName: 'UT3', datePublished: '2007' },
          { '@type': 'VideoGame', name: 'Unreal Tournament 4', alternateName: 'UT4' },
          { '@type': 'VideoGame', name: 'Unreal II: Expanded Multiplayer', alternateName: 'Unreal 2 XMP' },
          { '@type': 'VideoGame', name: 'Unreal Championship' },
        ],
        mainEntity: { '@id': 'https://bustacell.github.io/discords/#directory-list' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Six Eras of Unreal', item: 'https://bustacell.github.io/' },
          { '@type': 'ListItem', position: 2, name: 'Unreal Tournament Discords', item: 'https://bustacell.github.io/discords/' },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': 'https://bustacell.github.io/discords/#directory-list',
        name: 'Verified Unreal & Unreal Tournament Discord Servers',
        numberOfItems: sorted.length,
        itemListElement: sorted.map((s, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Organization',
            name: s.name,
            description: s.summary,
            url: `https://bustacell.github.io/discords/#${s.slug}`,
            sameAs: [s.inviteUrl, ...(s.website ? [s.website] : [])],
          },
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What are the best Unreal Tournament Discord servers to join first?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Start with OldUnreal for modern patches (Unreal v227, UT99 v469, UT2004 v3374), UT4UU for UT4 setup, The UT3 Hub for UT3 OpenSpy setup, and the Official UnrealTournament server for franchise-wide chat. For daily competitive play, join PassionateGaming or PlayUnreal (UT99), Unreal Fight Club or The Usual Suspects (UT2004), and UTPugs or UnrealPUGs (UT4).',
            },
          },
          {
            '@type': 'Question',
            name: 'Can you still play Unreal, UT99, UT2004, UT3, and UT4 online after Epic shut down the master servers?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Every Unreal generation remains actively playable online via community patches and master servers: OldUnreal (Unreal v227, UT99 v469, UT2004 v3374), 333networks (UE1/UE2 server browsers), OpenSpy (UT3 Black Edition), UT4UU / ut4ever (UT4), XMP Community (Unreal II: XMP), and Insignia / XLink Kai (Unreal Championship).',
            },
          },
          {
            '@type': 'Question',
            name: 'Are all Discord invite links in this directory permanent and verified?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Every server in this hub is checked against Discord’s public Invite API to confirm it uses a permanent, non-expiring invite, with online and member counts refreshed automatically.',
            },
          },
          {
            '@type': 'Question',
            name: 'How do I find beginner-friendly or mode-specific Unreal Tournament servers?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Select any Unreal era at the top of the directory and filter by category or search for modes such as BunnyTrack, Siege, Onslaught, TAM, iCTF, Assault, Blitz, Elimination, or MonsterHunt. Casual hubs like FridayFragNights, UT99 Meeting Place, The Frag Factory, and Unreal Carnage welcome returning and new players.',
            },
          },
        ],
      },
    ],
  };

  const json = JSON.stringify(graph, null, 2).replace(/<\/script/gi, '<\\/script');
  return `  <script type="application/ld+json">\n${json.split('\n').map((l) => '  ' + l).join('\n')}\n  </script>`;
}

export async function syncDiscordsSeo() {
  const data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  const servers = Array.isArray(data.servers) ? data.servers : [];
  const sorted = [...servers].sort((a, b) => {
    const wa = a.franchiseWide ? 0 : 1;
    const wb = b.franchiseWide ? 0 : 1;
    if (wa !== wb) return wb - wa;
    const fa = a.featured ? 1 : 0;
    const fb = b.featured ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return (b.online || 0) - (a.online || 0);
  });

  let html = await fs.readFile(HTML_PATH, 'utf8');

  const jsonLdBlock = buildJsonLd(data);
  html = html.replace(
    /<!-- SEO_JSONLD_START -->[\s\S]*?<!-- SEO_JSONLD_END -->/,
    `<!-- SEO_JSONLD_START -->\n${jsonLdBlock}\n  <!-- SEO_JSONLD_END -->`
  );

  const cardsBlock = sorted.map(renderServerCard).join('\n');
  html = html.replace(
    /<!-- SSR_CARDS_START -->[\s\S]*?<!-- SSR_CARDS_END -->/,
    `<!-- SSR_CARDS_START -->\n${cardsBlock}\n          <!-- SSR_CARDS_END -->`
  );

  await fs.writeFile(HTML_PATH, html, 'utf8');
  console.log(`Synced SEO JSON-LD & ${sorted.length} SSR cards into ${HTML_PATH}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncDiscordsSeo().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
