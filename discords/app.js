/* Unreal & Unreal Tournament Discord Hub — bustacell.github.io/discords/
 * Zero dependencies · Six Eras + Spin-Offs · Verified permanent invites · Live Discord presence sync
 */
(() => {
  'use strict';

  const CACHE_KEY = 'unreal_discords_live_v3';
  const VIEW_KEY = 'unreal_discords_view_v2';
  const CACHE_TTL_MS = 5 * 60 * 1000;

  const ERAS = [
    {
      id: 'all',
      code: 'ALL · 98–26',
      short: 'All Eras',
      name: 'All Unreal Eras',
      engine: 'UE1–UE4',
      accent: '#6c7aff',
      rgb: '108, 122, 255',
      hubHref: '../',
      hubLabel: 'Six Eras Home',
      guideKicker: 'MULTI-ERA ONLINE PLAY GUIDE',
      guideHtml: 'Epic Games retired the official legacy master servers, but <strong>every Unreal generation is actively playable online today</strong> via community patches: <strong>OldUnreal</strong> (Unreal v227, UT99 v469, UT2004 v3374), <strong>333networks</strong>, <strong>OpenSpy</strong> (UT3), and <strong>UT4UU / ut4ever</strong> (UT4).',
      guideJump: 'oldunreal',
      guideJumpLabel: 'Start at OldUnreal',
    },
    {
      id: 'unreal',
      code: '01 · 1998',
      short: 'Unreal',
      name: 'Unreal (1998) & Gold',
      engine: 'UE1',
      accent: '#7fe3c8',
      rgb: '127, 227, 200',
      hubHref: '../unreal/',
      hubLabel: 'Unreal Era Hub',
      guideKicker: 'PLAYING UNREAL (1998) & RETURN TO NA PALI TODAY',
      guideHtml: 'Grab the official <strong>OldUnreal v227</strong> community patch for modern Windows/Linux/macOS renderers, widescreen, and live <strong>333networks</strong> server browsing. Visit <strong>UnrealSP.org</strong> for co-op & single-player campaign packs.',
      guideJump: 'oldunreal',
      guideJumpLabel: 'OldUnreal v227',
    },
    {
      id: 'ut99',
      code: '02 · 1999',
      short: 'UT99',
      name: 'Unreal Tournament (1999)',
      engine: 'UE1',
      accent: '#f4b740',
      rgb: '244, 183, 64',
      hubHref: '../ut99/',
      hubLabel: 'UT99 Era Hub',
      guideKicker: 'PLAYING UT99 ONLINE TODAY',
      guideHtml: 'Install the Epic-authorized <strong>OldUnreal v469</strong> patch for raw mouse input, Vulkan/D3D11, widescreen HUD, and live master servers — then drop into <strong>PassionateGaming</strong>, <strong>PlayUnreal</strong>, <strong>UTBT</strong>, or <strong>FridayFragNights</strong>.',
      guideJump: 'oldunreal',
      guideJumpLabel: 'OldUnreal v469',
    },
    {
      id: 'ut2003',
      code: '03 · 2002',
      short: 'UT2003',
      name: 'Unreal Tournament 2003',
      engine: 'UE2',
      accent: '#b57dff',
      rgb: '181, 125, 255',
      hubHref: '../ut2003/',
      hubLabel: 'UT2003 Era Hub',
      guideKicker: 'PLAYING UT2003 ONLINE TODAY',
      guideHtml: 'Point your <code>UT2003.ini</code> master server to <strong>333networks</strong> to restore the in-game browser, and connect with UE2 veterans across the international <strong>UT2004 / UE2</strong> Discord hubs.',
      guideJump: '333networks',
      guideJumpLabel: '333networks Setup',
    },
    {
      id: 'ut2004',
      code: '04 · 2004',
      short: 'UT2004',
      name: 'Unreal Tournament 2004',
      engine: 'UE2',
      accent: '#38b6ff',
      rgb: '56, 182, 255',
      hubHref: '../ut2004/',
      hubLabel: 'UT2004 Era Hub',
      guideKicker: 'PLAYING UT2004 ONLINE TODAY',
      guideHtml: 'Install the modern <strong>OldUnreal UT2004 v3374</strong> patch (64-bit, modern OS & master server fixes) or configure <strong>333networks</strong> — then join <strong>Unreal Fight Club</strong> (NA TAM), <strong>The Usual Suspects</strong> (EU), <strong>Silly Hats Only</strong> (iCTF), or <strong>CEONSS</strong> (Onslaught).',
      guideJump: 'ut2004-fight-club',
      guideJumpLabel: 'Unreal Fight Club',
    },
    {
      id: 'ut3',
      code: '05 · 2007',
      short: 'UT3',
      name: 'Unreal Tournament 3',
      engine: 'UE3',
      accent: '#ff7b29',
      rgb: '255, 123, 41',
      hubHref: '../ut3/',
      hubLabel: 'UT3 Era Hub',
      guideKicker: 'PLAYING UT3 BLACK EDITION ONLINE TODAY',
      guideHtml: 'Update to <strong>Patch 2.1 + Titan Pack</strong> (included in Black Edition) and apply the community <strong>OpenSpy</strong> master server patch from <strong>The UT3 Hub</strong> or <strong>UT3 Ultimate EU Servers</strong> to restore live Warfare, vCTF, DM & TAM servers.',
      guideJump: 'ut3-hub',
      guideJumpLabel: 'The UT3 Hub',
    },
    {
      id: 'ut4',
      code: '06 · UE4',
      short: 'UT4',
      name: 'Unreal Tournament 4',
      engine: 'UE4',
      accent: '#2ee68a',
      rgb: '46, 230, 138',
      hubHref: '../ut4/',
      hubLabel: 'UT4 Era Hub',
      guideKicker: 'PLAYING UT4 ONLINE POST-SHUTDOWN',
      guideHtml: 'Download the community installer and <strong>UT4UU</strong> patch via <strong>ut4ever.org</strong> to connect to the community master server and live hubs — then queue daily PUGs in <strong>UTPugs</strong> (NA) or <strong>UnrealPUGs</strong> (EU).',
      guideJump: 'ut4uu',
      guideJumpLabel: 'UT4UU / ut4ever',
    },
    {
      id: 'spinoffs',
      code: 'SP · XMP/UC',
      short: 'Spin-Offs',
      name: 'Unreal II XMP & Championship',
      engine: 'UE2',
      accent: '#ff6b9d',
      rgb: '255, 107, 157',
      hubHref: '../',
      hubLabel: 'Six Eras Home',
      guideKicker: 'PLAYING UNREAL II: XMP & UNREAL CHAMPIONSHIP TODAY',
      guideHtml: 'Restore <strong>Unreal II: Expanded Multiplayer (XMP)</strong> via the <strong>XMP Community</strong> master server patch, or play <strong>Unreal Championship 1 &amp; 2</strong> on OG Xbox &amp; emulators over <strong>Insignia</strong> and XLink Kai.',
      guideJump: 'xmp-community',
      guideJumpLabel: 'XMP Community',
    },
  ];

  const ERA_MAP = Object.fromEntries(ERAS.map((e) => [e.id, e]));
  ERA_MAP.multi = {
    id: 'multi',
    code: 'CORE · ALL ERAS',
    short: 'Multi-Era',
    name: 'Multi-Era & Core Infrastructure',
    engine: 'UE1–UE4',
    accent: '#6c7aff',
    rgb: '108, 122, 255',
  };

  const GROUP_ORDER = ['multi', 'unreal', 'ut99', 'ut2004', 'ut3', 'ut4', 'spinoffs'];

  const CAT_LABELS = {
    core: 'Core & Patches',
    competitive: 'Competitive & PUGs',
    modes: 'Mode Specialist',
    casual: 'Casual & Nights',
    regional: 'Regional',
  };

  const state = {
    verifiedAt: '',
    servers: [],
    era: 'all',
    cat: 'all',
    region: 'all',
    query: '',
    sort: 'featured',
    view: 'cards', // 'cards' | 'grouped' | 'compact'
    liveRefreshing: false,
    liveUpdated: false,
    liveSyncedAt: 0,
    liveOkCount: 0,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtNum(n) {
    if (!Number.isFinite(n)) return '—';
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtCompact(n) {
    if (!Number.isFinite(n)) return '—';
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtRelativeTime(tsMs) {
    if (!tsMs) return '';
    const diffSec = Math.max(0, Math.round((Date.now() - tsMs) / 1000));
    if (diffSec < 30) return 'just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ago`;
  }

  function activityPct(s) {
    if (!s.members || !s.online) return 0;
    return Math.min(100, Math.round((s.online / s.members) * 100));
  }

  function monogram(name) {
    const words = String(name || 'UT').replace(/[^A-Za-z0-9\s]/g, ' ').trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || 'UT').slice(0, 2).toUpperCase();
  }

  function serverMatchesEra(s, eraId) {
    if (eraId === 'all') return true;
    return Array.isArray(s.eras) && s.eras.includes(eraId);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function matchRegion(serverRegion, filter) {
    if (filter === 'all') return true;
    const r = (serverRegion || '').toUpperCase();
    if (filter === 'Global') return r.includes('GLOBAL');
    if (filter === 'EU') return r.includes('EU');
    if (filter === 'NA') return r.includes('NA') || r.includes('SA') || r.includes('LATAM');
    if (filter === 'OCE') return r.includes('OCE') || r.includes('AU');
    if (filter === 'DACH') return r.includes('DACH') || r.includes('DE');
    return true;
  }

  function getEraScopedServers() {
    return state.servers.filter((s) => serverMatchesEra(s, state.era));
  }

  function getFilteredServers() {
    const q = state.query.trim().toLowerCase();
    const list = getEraScopedServers().filter((s) => {
      if (state.cat === 'casual_regional') {
        if (s.category !== 'casual' && s.category !== 'regional') return false;
      } else if (state.cat !== 'all' && s.category !== state.cat) {
        return false;
      }
      if (!matchRegion(s.region, state.region)) return false;
      if (q) {
        const eraNames = (s.eras || []).map((id) => {
          const e = ERA_MAP[id];
          return e ? `${id} ${e.short} ${e.name}` : id;
        });
        const hay = [
          s.name,
          s.region,
          CAT_LABELS[s.category] || s.category,
          s.summary,
          s.bestFor,
          s.inviteCode,
          ...eraNames,
          ...(s.modes || []),
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (state.sort === 'members') return (b.members || 0) - (a.members || 0);
      if (state.sort === 'online') return (b.online || 0) - (a.online || 0);
      if (state.sort === 'ratio') return activityPct(b) - activityPct(a) || (b.online || 0) - (a.online || 0);
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      // Featured: prioritize native servers of selected era, then featured dedicated hubs, then online activity
      if (state.era !== 'all') {
        const na = a.primaryEra === state.era ? 1 : 0;
        const nb = b.primaryEra === state.era ? 1 : 0;
        if (na !== nb) return nb - na;
      }
      const wa = a.franchiseWide ? 0 : 1;
      const wb = b.franchiseWide ? 0 : 1;
      if (wa !== wb) return wb - wa;
      const fa = a.featured ? 1 : 0;
      const fb = b.featured ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return (b.online || 0) - (a.online || 0);
    });

    return list;
  }

  function applyEraTheme() {
    const meta = ERA_MAP[state.era] || ERA_MAP.all;
    document.documentElement.style.setProperty('--era-accent', meta.accent);
    document.documentElement.style.setProperty('--era-rgb', meta.rgb);

    // Update contextual Era Play Guide banner
    const guide = $('#eraGuideBanner');
    if (guide) {
      const kicker = $('#eraGuideKicker');
      const text = $('#eraGuideText');
      const jumpBtn = $('#eraGuideJump');
      const hubLink = $('#eraGuideHub');
      if (kicker) kicker.textContent = meta.guideKicker;
      if (text) text.innerHTML = meta.guideHtml;
      if (jumpBtn) {
        jumpBtn.dataset.jumpSlug = meta.guideJump || 'oldunreal';
        jumpBtn.textContent = `${meta.guideJumpLabel || 'Jump to Hub'} ↓`;
      }
      if (hubLink) {
        hubLink.setAttribute('href', meta.hubHref || '../');
        hubLink.textContent = `${meta.hubLabel || 'Six Eras Home'} →`;
      }
    }

    // Update section heading & hero CTA dynamically
    const dirKicker = $('#dirKicker');
    const dirHeading = $('#dirHeading');
    const heroCta = $('#heroBrowseCta');
    const scopedCount = getEraScopedServers().length;
    if (dirKicker && dirHeading) {
      if (state.era === 'all') {
        dirKicker.textContent = 'COMPLETE UNREAL & UT DISCORD INDEX · 1998—2026';
        dirHeading.textContent = 'All Verified Communities';
      } else {
        dirKicker.textContent = `${meta.code} · ${meta.engine} GENERATION HUB`;
        dirHeading.textContent = `${meta.name} Discords`;
      }
    }
    if (heroCta && state.servers.length) {
      heroCta.textContent = state.era === 'all'
        ? `Browse All ${state.servers.length} Servers ↓`
        : `Browse ${scopedCount} ${meta.short} Servers ↓`;
    }
  }

  function updateEraDeck() {
    const grid = $('#eraGrid');
    if (!grid) return;

    const dedicated = state.servers.filter((s) => !s.franchiseWide);

    grid.innerHTML = ERAS.map((era) => {
      const matched = era.id === 'all'
        ? state.servers
        : state.servers.filter((s) => serverMatchesEra(s, era.id));
      const online = era.id === 'all'
        ? dedicated.reduce((acc, s) => acc + (s.online || 0), 0)
        : matched.filter((s) => !s.franchiseWide).reduce((acc, s) => acc + (s.online || 0), 0);
      const isActive = state.era === era.id;
      return `
        <button type="button"
                class="era-tile${isActive ? ' active' : ''}"
                data-era="${era.id}"
                aria-pressed="${isActive}"
                style="--ec:${era.accent};--ec-rgb:${era.rgb}">
          <span class="era-tile-top">
            <span class="era-tile-num">${esc(era.code)}</span>
            <span class="era-tile-eng">${esc(era.engine)}</span>
          </span>
          <span class="era-tile-name">${esc(era.short)}</span>
          <span class="era-tile-foot">
            <span>${matched.length} ${matched.length === 1 ? 'hub' : 'hubs'}</span>
            <span class="era-tile-online">${fmtNum(online)}</span>
          </span>
        </button>
      `;
    }).join('');
  }

  function updateEraSpectrum(dedicated) {
    const bar = $('#eraMixBar');
    const legend = $('#eraMixLegend');
    if (!bar || !legend) return;

    const buckets = ['multi', 'ut99', 'ut4', 'ut2004', 'ut3', 'unreal', 'spinoffs'];
    const sums = Object.fromEntries(buckets.map((k) => [k, 0]));
    for (const s of dedicated) {
      const k = sums[s.primaryEra] !== undefined ? s.primaryEra : 'multi';
      sums[k] += (s.online || 0);
    }
    const total = buckets.reduce((acc, k) => acc + sums[k], 0) || 1;

    bar.innerHTML = buckets
      .filter((k) => sums[k] > 0)
      .map((k) => {
        const meta = ERA_MAP[k] || ERA_MAP.multi;
        const pct = ((sums[k] / total) * 100).toFixed(2);
        const targetEra = k === 'multi' ? 'all' : k;
        return `<button type="button" class="tel-mix-seg" data-mix-era="${targetEra}" style="width:${pct}%;background:${meta.accent}" title="${esc(meta.short)}: ${fmtNum(sums[k])} online" aria-label="Filter by ${esc(meta.short)} (${fmtNum(sums[k])} online)"></button>`;
      })
      .join('');

    legend.innerHTML = buckets
      .filter((k) => sums[k] > 0)
      .map((k) => {
        const meta = ERA_MAP[k] || ERA_MAP.multi;
        const targetEra = k === 'multi' ? 'all' : k;
        const active = state.era === targetEra && k !== 'multi';
        return `
          <button type="button" class="tel-mix-item${active ? ' is-active' : ''}" data-mix-era="${targetEra}" title="Filter by ${esc(meta.name)}">
            <span class="tel-mix-dot" style="background:${meta.accent}"></span>
            <span>${esc(meta.short)} ${fmtNum(sums[k])}</span>
          </button>
        `;
      })
      .join('');

    // Update live online badges inside the 4 Quick-Start mission cards
    const catSums = { core: 0, competitive: 0, modes: 0, casual_regional: 0 };
    for (const s of dedicated) {
      if (s.category === 'casual' || s.category === 'regional') {
        catSums.casual_regional += (s.online || 0);
      } else if (catSums[s.category] !== undefined) {
        catSums[s.category] += (s.online || 0);
      }
    }
    for (const [k, val] of Object.entries(catSums)) {
      const el = document.querySelector(`[data-preset-online="${k}"]`);
      if (el) el.textContent = val > 0 ? `${fmtNum(val)} online` : '';
    }
  }

  function updateActiveStrip() {
    const wrap = $('#activeStripItems');
    const lbl = $('#activeStripLabelText');
    if (!wrap) return;

    const scoped = getEraScopedServers().filter((s) => !s.franchiseWide);
    const top = [...scoped]
      .sort((a, b) => (b.online || 0) - (a.online || 0))
      .slice(0, 5);

    if (lbl) {
      const meta = ERA_MAP[state.era] || ERA_MAP.all;
      lbl.textContent = state.era === 'all' ? 'BUSIEST ACROSS ALL ERAS' : `BUSIEST IN ${meta.short.toUpperCase()}`;
    }

    wrap.innerHTML = top.map((s) => {
      const em = ERA_MAP[s.primaryEra] || ERA_MAP.multi;
      return `
        <a class="active-chip" href="#${esc(s.slug)}" data-jump-slug="${esc(s.slug)}">
          ${s.icon ? `<img src="${esc(s.icon)}" alt="" width="22" height="22">` : ''}
          <span class="active-chip-era" style="background:${em.accent}" aria-hidden="true"></span>
          <span>${esc(s.name)}</span>
          <span class="active-chip-num">${fmtNum(s.online)}</span>
        </a>
      `;
    }).join('');
  }

  function updateHeroStats() {
    const dedicated = state.servers.filter((s) => !s.franchiseWide);
    const franchise = state.servers.filter((s) => s.franchiseWide);
    const dedMembers = dedicated.reduce((sum, s) => sum + (s.members || 0), 0);
    const franchiseMembers = franchise.reduce((sum, s) => sum + (s.members || 0), 0);
    const dedOnline = dedicated.reduce((sum, s) => sum + (s.online || 0), 0);
    const franchiseOnline = franchise.reduce((sum, s) => sum + (s.online || 0), 0);
    const totalOnline = dedOnline + franchiseOnline;

    const statServers = $('#statServers');
    const statMembers = $('#statUtMembers');
    const statFranchiseNote = $('#statFranchiseNote');
    const statOnline = $('#statOnline');
    if (statServers) statServers.textContent = state.servers.length;
    if (statMembers) statMembers.textContent = fmtNum(dedMembers);
    if (statFranchiseNote) {
      statFranchiseNote.textContent = franchiseMembers > 0
        ? `+${fmtCompact(franchiseMembers)} official hub`
        : 'Dedicated Unreal hubs';
    }
    if (statOnline) statOnline.textContent = fmtNum(totalOnline);

    const splitEl = $('#statOnlineSplit');
    if (splitEl) {
      splitEl.textContent = franchiseOnline > 0
        ? `${fmtNum(dedOnline)} in ${dedicated.length} dedicated hubs · ${fmtNum(franchiseOnline)} in official hub`
        : `Across ${state.servers.length} verified Unreal communities`;
    }

    const onlineLabel = $('#statOnlineLabel');
    if (onlineLabel) {
      onlineLabel.textContent = state.liveUpdated ? 'Online Right Now' : 'Online (Verified Snapshot)';
    }

    const pulseState = $('#statPulseState');
    const heroPill = $('#heroLivePill');
    const heroPillText = $('#heroLivePillText');
    const telBeacon = $('#telBeacon');
    const brandDot = $('#brandPulseDot');

    if (state.liveRefreshing) {
      if (pulseState) {
        pulseState.textContent = 'Syncing live…';
        pulseState.classList.remove('is-live');
      }
      if (heroPill) heroPill.classList.add('is-syncing');
      if (heroPillText) heroPillText.textContent = 'SYNCING LIVE COUNTS…';
      if (telBeacon) telBeacon.classList.add('is-syncing');
    } else if (state.liveUpdated) {
      const rel = fmtRelativeTime(state.liveSyncedAt);
      if (pulseState) {
        pulseState.textContent = rel ? `Live · ${rel}` : 'Live from Discord';
        pulseState.classList.add('is-live');
      }
      if (heroPill) heroPill.classList.remove('is-syncing');
      if (heroPillText) heroPillText.textContent = 'LIVE FROM DISCORD';
      if (telBeacon) telBeacon.classList.remove('is-syncing');
      if (brandDot) brandDot.classList.add('is-live');
    } else {
      const snapDate = state.verifiedAt ? state.verifiedAt.slice(0, 10) : '';
      if (pulseState) {
        pulseState.textContent = snapDate ? `Snapshot · ${snapDate}` : 'Verified snapshot';
        pulseState.classList.remove('is-live');
      }
      if (heroPill) heroPill.classList.remove('is-syncing');
      if (heroPillText) heroPillText.textContent = 'ALL INVITES VERIFIED';
      if (telBeacon) telBeacon.classList.remove('is-syncing');
    }

    const stamp = $('#verifiedStamp');
    if (stamp && state.verifiedAt) {
      stamp.textContent = `${state.servers.length} PERMANENT INVITES · 6 ERAS + SPIN-OFFS · SNAPSHOT ${state.verifiedAt.slice(0, 10)}`;
    }

    updateEraSpectrum(dedicated);
    updateEraDeck();
    updateActiveStrip();
    updateResultMeta();
  }

  function updateResultMeta() {
    const filtered = getFilteredServers();
    const scoped = getEraScopedServers();
    const filteredOnline = filtered.reduce((sum, s) => sum + (s.online || 0), 0);
    const el = $('#resultCount');
    if (el) {
      const meta = ERA_MAP[state.era] || ERA_MAP.all;
      const scopeSuffix = state.era === 'all' ? `${state.servers.length} servers` : `${scoped.length} ${meta.short} servers`;
      el.textContent = `Showing ${filtered.length} of ${scopeSuffix} · ${fmtNum(filteredOnline)} online`;
    }
  }

  function updateCategoryCounts() {
    const scoped = getEraScopedServers();
    const counts = { all: scoped.length, core: 0, competitive: 0, modes: 0, casual: 0, regional: 0 };
    for (const s of scoped) {
      if (counts[s.category] !== undefined) counts[s.category]++;
    }
    $$('[data-count]').forEach((el) => {
      const k = el.getAttribute('data-count');
      if (counts[k] !== undefined) el.textContent = counts[k];
    });
  }

  function renderEraPills(s) {
    if (s.franchiseWide) {
      return `<button type="button" class="badge badge-era" data-era-pick="all" style="--b-col:#6c7aff;--b-rgb:108,122,255" title="Covers all Unreal & Unreal Tournament titles">All Eras</button>`;
    }
    const list = Array.isArray(s.eras) && s.eras.length ? s.eras : [s.primaryEra || 'ut99'];
    // Display up to 3 compact era badges (or "Multi-Era" if >= 4)
    if (list.length >= 4) {
      return `<button type="button" class="badge badge-era" data-era-pick="all" style="--b-col:#6c7aff;--b-rgb:108,122,255" title="Supports ${esc(list.join(', '))}">Multi-Era</button>`;
    }
    return list.map((id) => {
      const meta = ERA_MAP[id] || ERA_MAP.multi;
      return `<button type="button" class="badge badge-era" data-era-pick="${esc(id)}" style="--b-col:${meta.accent};--b-rgb:${meta.rgb}" title="Filter by ${esc(meta.name)}">${esc(meta.short)}</button>`;
    }).join('');
  }

  function renderCardHtml(s, qLower) {
    const catLabel = CAT_LABELS[s.category] || s.category;
    const pct = activityPct(s);
    const cardEraMeta = ERA_MAP[s.primaryEra] || ERA_MAP.multi;
    const iconHtml = s.icon
      ? `<img class="srv-icon" src="${esc(s.icon)}" alt="${esc(s.name)} icon" width="54" height="54" loading="lazy">`
      : `<span class="srv-monogram" aria-hidden="true">${esc(monogram(s.name))}</span>`;

    const modesHtml = (s.modes || []).map((m) => {
      const matched = qLower && m.toLowerCase() === qLower;
      return `<button type="button" class="mode-chip${matched ? ' is-matched' : ''}" data-mode="${esc(m)}" title="Filter by ${esc(m)}">${esc(m)}</button>`;
    }).join('');

    const websiteHtml = s.website
      ? `<a class="btn btn-ghost btn-xs" href="${esc(s.website)}" target="_blank" rel="noopener" title="Open ${esc(s.name)} website">Site ↗</a>`
      : '';

    return `
      <article class="srv-card${s.featured ? ' featured' : ''}" id="${esc(s.slug)}" data-slug="${esc(s.slug)}" style="--card-era:${cardEraMeta.accent};--card-era-rgb:${cardEraMeta.rgb}">
        <div class="srv-head">
          <div class="srv-icon-wrap">${iconHtml}</div>
          <div class="srv-title-col">
            <div class="srv-title-row">
              <h3 class="srv-name">${esc(s.name)}</h3>
              ${renderEraPills(s)}
              <span class="badge badge-cat-${esc(s.category)}">${esc(catLabel)}</span>
              <span class="badge badge-region">${esc(s.region)}</span>
            </div>
            <div class="srv-metrics">
              <span class="metric-online" data-card-online>${fmtNum(s.online)} online</span>
              <span class="metric-members" data-card-members>${fmtNum(s.members)} members</span>
              <span class="metric-ratio" title="${pct}% of members currently online">
                <span class="ratio-track" aria-hidden="true"><span class="ratio-fill" data-card-ratio-bar style="width:${Math.min(100, pct * 2.5)}%"></span></span>
                <span data-card-ratio-txt>${pct}% active</span>
              </span>
            </div>
          </div>
        </div>

        <p class="srv-summary">${esc(s.summary)}</p>

        <p class="srv-best"><strong>Best for:</strong> ${esc(s.bestFor)}</p>

        <div class="srv-modes" aria-label="Game modes and focus">${modesHtml}</div>

        <div class="srv-foot">
          <div class="srv-foot-left">
            <button type="button" class="btn btn-ghost btn-xs" data-copy="${esc(s.inviteUrl)}" title="Copy invite link">Copy Invite</button>
            ${websiteHtml}
            <span class="srv-code-pill">discord.gg/${esc(s.inviteCode)}</span>
          </div>
          <div class="srv-foot-right">
            <a class="btn btn-blurple btn-join" href="${esc(s.inviteUrl)}" target="_blank" rel="noopener">
              Join Discord ↗
            </a>
          </div>
        </div>
      </article>`;
  }

  function renderCards() {
    const grid = $('#serverGrid');
    const empty = $('#emptyState');
    const filtered = getFilteredServers();
    const qLower = state.query.trim().toLowerCase();

    updateResultMeta();
    const isFiltered = state.era !== 'all' || state.cat !== 'all' || state.region !== 'all' || state.query.trim() !== '';
    $('#btnResetFilters').hidden = !isFiltered;

    $$('.qs-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.preset === state.cat);
    });

    grid.classList.toggle('is-compact', state.view === 'compact');

    if (!filtered.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    if (state.view === 'grouped' && state.era === 'all') {
      const htmlParts = [];
      for (const grpId of GROUP_ORDER) {
        const items = filtered.filter((s) => (s.primaryEra || 'multi') === grpId);
        if (!items.length) continue;
        const meta = ERA_MAP[grpId] || ERA_MAP.multi;
        const grpOnline = items.filter((s) => !s.franchiseWide).reduce((acc, s) => acc + (s.online || 0), 0);
        htmlParts.push(`
          <div class="era-group-header" style="--grp-accent:${meta.accent};--grp-rgb:${meta.rgb}">
            <div class="era-group-left">
              <span class="era-group-code">${esc(meta.code)}</span>
              <h3 class="era-group-title">${esc(meta.name)}</h3>
            </div>
            <span class="era-group-meta">${items.length} ${items.length === 1 ? 'hub' : 'hubs'}${grpOnline > 0 ? ` · ${fmtNum(grpOnline)} dedicated online` : ''}</span>
          </div>
        `);
        for (const s of items) {
          htmlParts.push(renderCardHtml(s, qLower));
        }
      }
      grid.innerHTML = htmlParts.join('');
      return;
    }

    grid.innerHTML = filtered.map((s) => renderCardHtml(s, qLower)).join('');
  }

  function updateCardNumbersInPlace(server) {
    const card = document.querySelector(`.srv-card[data-slug="${CSS.escape(server.slug)}"]`);
    if (!card) return;
    const onlineEl = card.querySelector('[data-card-online]');
    const membersEl = card.querySelector('[data-card-members]');
    const ratioBar = card.querySelector('[data-card-ratio-bar]');
    const ratioTxt = card.querySelector('[data-card-ratio-txt]');
    const pct = activityPct(server);

    if (onlineEl) {
      const nextTxt = `${fmtNum(server.online)} online`;
      if (onlineEl.textContent !== nextTxt) {
        onlineEl.textContent = nextTxt;
        onlineEl.classList.add('is-flash');
        setTimeout(() => onlineEl.classList.remove('is-flash'), 650);
      }
    }
    if (membersEl) membersEl.textContent = `${fmtNum(server.members)} members`;
    if (ratioBar) ratioBar.style.width = `${Math.min(100, pct * 2.5)}%`;
    if (ratioTxt) ratioTxt.textContent = `${pct}% active`;
  }

  function readLiveCache() {
    for (const store of [localStorage, sessionStorage]) {
      try {
        const raw = store.getItem(CACHE_KEY);
        if (!raw) continue;
        const cached = JSON.parse(raw);
        if (cached && cached.ts && Date.now() - cached.ts <= CACHE_TTL_MS && cached.counts) {
          return cached;
        }
      } catch { /* ignore storage restrictions */ }
    }
    return null;
  }

  function writeLiveCache(counts, ts) {
    const payload = JSON.stringify({ ts, counts });
    try { localStorage.setItem(CACHE_KEY, payload); } catch { /* ignore */ }
    try { sessionStorage.setItem(CACHE_KEY, payload); } catch { /* ignore */ }
  }

  function applyLiveCache() {
    const cached = readLiveCache();
    if (!cached) return false;
    let applied = 0;
    for (const s of state.servers) {
      const hit = cached.counts[s.inviteCode];
      if (hit && typeof hit.online === 'number' && typeof hit.members === 'number') {
        s.members = hit.members;
        s.online = hit.online;
        applied++;
      }
    }
    if (applied > 0) {
      state.liveUpdated = true;
      state.liveSyncedAt = cached.ts;
      state.liveOkCount = applied;
      return true;
    }
    return false;
  }

  let hideBarTimer = null;

  // Runs only when the visitor presses "Refresh Live"; the page itself shows the snapshot from the GitHub Action.
  async function refreshLivePulse() {
    if (state.liveRefreshing || !state.servers.length) return;
    state.liveRefreshing = true;
    clearTimeout(hideBarTimer);

    const btn = $('#btnLivePulse');
    const ico = btn?.querySelector('.pulse-ico');
    const label = $('#livePulseLabel');
    const bar = $('#pulseBar');
    const barText = $('#pulseBarText');
    const fill = $('#pulseProgressFill');

    if (btn) btn.disabled = true;
    if (ico) ico.classList.add('spin');
    if (label) label.textContent = 'Syncing…';
    if (bar) bar.hidden = false;
    if (fill) fill.style.width = '4%';
    updateHeroStats();

    const counts = {};
    let ok = 0;
    let done = 0;
    let rateLimited = false;
    const total = state.servers.length;
    let cursor = 0;

    async function fetchOne(s) {
      try {
        const res = await fetch(
          `https://discord.com/api/v10/invites/${encodeURIComponent(s.inviteCode)}?with_counts=true`,
          { cache: 'no-store' }
        );
        if (res.status === 429) {
          rateLimited = true;
          return;
        }
        if (res.ok) {
          const d = await res.json();
          if (typeof d.approximate_member_count === 'number') s.members = d.approximate_member_count;
          if (typeof d.approximate_presence_count === 'number') s.online = d.approximate_presence_count;
          counts[s.inviteCode] = { members: s.members, online: s.online };
          ok++;
          state.liveUpdated = true;
          state.liveSyncedAt = Date.now();
          updateCardNumbersInPlace(s);
          updateHeroStats();
        }
      } catch {
        // Ignore network/adblock error for single invite
      }
    }

    async function worker() {
      while (cursor < total && !rateLimited) {
        const idx = cursor++;
        const s = state.servers[idx];
        await fetchOne(s);
        done++;
        if (bar && !bar.hidden) {
          if (barText) barText.textContent = `Syncing live Discord presence (${done}/${total}) — ${s.name}…`;
          if (fill) fill.style.width = `${Math.round((done / total) * 100)}%`;
        }
        if (cursor < total && !rateLimited) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    }

    // Single polite sequential worker avoids triggering Discord's anonymous 429 invite rate limit
    await worker();

    state.liveRefreshing = false;

    if (ok > 0) {
      const now = Date.now();
      state.liveUpdated = true;
      state.liveSyncedAt = now;
      state.liveOkCount = ok;
      writeLiveCache(counts, now);
      updateHeroStats();

      if (state.sort === 'online' || state.sort === 'members' || state.sort === 'ratio') {
        renderCards();
      }
    } else {
      updateHeroStats();
    }

    if (ico) ico.classList.remove('spin');
    if (label) label.textContent = ok > 0 ? 'Live ✓' : 'Refresh Live';
    if (btn) btn.disabled = false;

    if (bar) {
      if (fill) fill.style.width = '100%';
      if (barText) {
        barText.textContent = rateLimited
          ? `Live pulse updated ${ok}/${total} servers (Discord rate limit reached; remaining servers show verified snapshot).`
          : (ok > 0
            ? `Live presence synced — updated real-time counts for ${ok}/${total} servers.`
            : `Could not reach discord.com from this browser — showing verified server snapshot.`);
      }
      if (ok > 0) {
        hideBarTimer = setTimeout(() => { bar.hidden = true; }, 4500);
      }
    }
  }

  function syncUrlEra(eraId) {
    try {
      const url = new URL(window.location.href);
      if (eraId && eraId !== 'all') {
        url.searchParams.set('era', eraId);
      } else {
        url.searchParams.delete('era');
      }
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch { /* ignore */ }
  }

  function selectEra(eraId, { updateUrl = true, scrollToDir = false } = {}) {
    const valid = ERAS.some((e) => e.id === eraId) ? eraId : 'all';
    state.era = valid;
    if (updateUrl) syncUrlEra(valid);
    applyEraTheme();
    updateEraDeck();
    updateActiveStrip();
    updateCategoryCounts();
    renderCards();
    if (scrollToDir) {
      $('#directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function resetFilters() {
    state.era = 'all';
    state.cat = 'all';
    state.region = 'all';
    state.query = '';
    $('#searchInput').value = '';
    syncSearchChrome();
    syncUrlEra('all');
    applyEraTheme();
    updateEraDeck();
    updateActiveStrip();
    updateCategoryCounts();
    $$('.cat-tab').forEach((b) => {
      const active = b.dataset.cat === 'all';
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    $$('.reg-pill').forEach((b) => b.classList.toggle('active', b.dataset.region === 'all'));
    renderCards();
  }

  function selectCategory(cat) {
    state.cat = cat;
    $$('.cat-tab').forEach((b) => {
      const active = b.dataset.cat === cat || (cat === 'casual_regional' && b.dataset.cat === 'casual');
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderCards();
  }

  function setView(view) {
    state.view = (view === 'compact' || view === 'grouped') ? view : 'cards';
    try { localStorage.setItem(VIEW_KEY, state.view); } catch { /* ignore */ }
    $$('.view-btn').forEach((b) => {
      const on = b.dataset.view === state.view;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderCards();
  }

  function syncSearchChrome() {
    const hasVal = Boolean($('#searchInput')?.value);
    const clearBtn = $('#btnClearSearch');
    const kbd = $('#searchKbd');
    if (clearBtn) clearBtn.hidden = !hasVal;
    if (kbd) kbd.hidden = hasVal;
  }

  function jumpToServer(slug) {
    if (!slug) return;
    history.replaceState(null, '', window.location.pathname + window.location.search + `#${slug}`);
    scrollToHashTarget(true);
  }

  function wireEvents() {
    // Era Generation Deck clicks
    $('#eraGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-era]');
      if (!btn) return;
      const picked = btn.dataset.era;
      selectEra(picked === state.era && picked !== 'all' ? 'all' : picked, { updateUrl: true });
    });

    // Spectrum bar & legend clicks
    $('#eraMixBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mix-era]');
      if (!btn) return;
      const target = btn.dataset.mixEra;
      selectEra(state.era === target ? 'all' : target, { updateUrl: true, scrollToDir: true });
    });
    $('#eraMixLegend')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mix-era]');
      if (!btn) return;
      const target = btn.dataset.mixEra;
      selectEra(state.era === target ? 'all' : target, { updateUrl: true, scrollToDir: true });
    });

    // Era Guide jump CTA
    $('#eraGuideJump')?.addEventListener('click', (e) => {
      const slug = e.currentTarget.dataset.jumpSlug;
      jumpToServer(slug);
    });

    $('#catTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-tab');
      if (!btn) return;
      selectCategory(btn.dataset.cat);
    });

    $('#regionPills').addEventListener('click', (e) => {
      const btn = e.target.closest('.reg-pill');
      if (!btn) return;
      state.region = btn.dataset.region;
      $$('.reg-pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderCards();
    });

    $('#searchInput').addEventListener('input', (e) => {
      state.query = e.target.value;
      syncSearchChrome();
      renderCards();
    });

    $('#btnClearSearch')?.addEventListener('click', () => {
      state.query = '';
      $('#searchInput').value = '';
      syncSearchChrome();
      renderCards();
      $('#searchInput').focus();
    });

    $('#sortSelect').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderCards();
    });

    $$('.view-btn').forEach((b) => {
      b.addEventListener('click', () => setView(b.dataset.view));
    });

    $('#btnResetFilters').addEventListener('click', resetFilters);
    $('#btnEmptyReset').addEventListener('click', resetFilters);
    $('#btnLivePulse').addEventListener('click', () => refreshLivePulse());

    // Busiest hubs strip jump
    $('#activeStripItems')?.addEventListener('click', (e) => {
      const link = e.target.closest('[data-jump-slug]');
      if (!link) return;
      e.preventDefault();
      jumpToServer(link.dataset.jumpSlug);
    });

    // Quick-start mission cards
    $$('.qs-card').forEach((card) => {
      card.addEventListener('click', () => {
        const preset = card.dataset.preset;
        state.region = 'all';
        state.query = '';
        $('#searchInput').value = '';
        syncSearchChrome();
        $$('.reg-pill').forEach((b) => b.classList.toggle('active', b.dataset.region === 'all'));
        selectCategory(state.cat === preset ? 'all' : preset);
        $('#directory').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // Delegate Copy Invite, Mode Tag, and Era Pill filter inside grid
    $('#serverGrid').addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        const link = copyBtn.getAttribute('data-copy');
        const orig = copyBtn.textContent;
        try {
          await navigator.clipboard.writeText(link);
          copyBtn.textContent = 'Copied ✓';
          copyBtn.classList.add('is-copied');
          setTimeout(() => {
            copyBtn.textContent = orig;
            copyBtn.classList.remove('is-copied');
          }, 1500);
          showToast(`Copied ${link}`);
        } catch {
          showToast(link);
        }
        return;
      }

      const eraBtn = e.target.closest('[data-era-pick]');
      if (eraBtn) {
        const picked = eraBtn.getAttribute('data-era-pick');
        selectEra(state.era === picked ? 'all' : picked, { updateUrl: true });
        return;
      }

      const modeBtn = e.target.closest('[data-mode]');
      if (modeBtn) {
        const m = modeBtn.getAttribute('data-mode');
        const next = state.query.trim().toLowerCase() === m.toLowerCase() ? '' : m;
        state.query = next;
        $('#searchInput').value = next;
        syncSearchChrome();
        renderCards();
      }
    });

    // Keyboard shortcut: "/" focuses search
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        $('#searchInput').focus();
      } else if (e.key === 'Escape' && document.activeElement === $('#searchInput')) {
        $('#searchInput').blur();
      }
    });

    // Hash deep links (#gibblets, #oldunreal, #ut4uu, etc.)
    window.addEventListener('hashchange', () => scrollToHashTarget(true));

    // Periodic relative timestamp update for manual live syncs (no background Discord API polling)
    setInterval(() => {
      if (state.liveUpdated && !state.liveRefreshing) {
        const pulseState = $('#statPulseState');
        if (pulseState) {
          const rel = fmtRelativeTime(state.liveSyncedAt);
          pulseState.textContent = rel ? `Live · ${rel}` : 'Live from Discord';
        }
      }
    }, 30000);
  }

  function scrollToHashTarget(smooth = false) {
    const raw = (window.location.hash || '').replace(/^#/, '').trim();
    if (!raw) return;
    const slug = decodeURIComponent(raw);
    const matchesServer = state.servers.some((s) => s.slug === slug);
    if (!matchesServer) return;

    let el = document.getElementById(slug);
    if (!el) {
      resetFilters();
      el = document.getElementById(slug);
    }
    if (!el) return;

    $$('.srv-card.is-targeted').forEach((c) => c.classList.remove('is-targeted'));
    el.classList.add('is-targeted');
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'center' });
    setTimeout(() => el.classList.remove('is-targeted'), 2600);
  }

  async function init() {
    try {
      const savedView = localStorage.getItem(VIEW_KEY);
      if (savedView === 'compact' || savedView === 'grouped') {
        state.view = savedView;
        $$('.view-btn').forEach((b) => {
          const on = b.dataset.view === state.view;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }
    } catch { /* ignore */ }

    // Support ?era=ut2004, ?era=ut3, ?era=ut4, ?era=unreal, ?era=ut99, ?era=ut2003, ?era=spinoffs
    try {
      const params = new URLSearchParams(window.location.search);
      const qEra = (params.get('era') || '').toLowerCase().trim();
      if (qEra && ERAS.some((e) => e.id === qEra)) {
        state.era = qEra;
      }
      const qSearch = params.get('q');
      if (qSearch) {
        state.query = qSearch;
        const inp = $('#searchInput');
        if (inp) inp.value = qSearch;
        syncSearchChrome();
      }
    } catch { /* ignore */ }

    applyEraTheme();
    wireEvents();

    try {
      const res = await fetch('data/servers.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.verifiedAt = data.verifiedAt || '';
      state.servers = Array.isArray(data.servers) ? data.servers : [];

      const hadFreshCache = applyLiveCache();
      applyEraTheme();
      updateCategoryCounts();
      updateHeroStats();
      renderCards();
      initMatcher();
      requestAnimationFrame(() => scrollToHashTarget(false));

      if (hadFreshCache) {
        const label = $('#livePulseLabel');
        if (label) label.textContent = 'Live ✓';
      }
    } catch (err) {
      // Keep pre-rendered SSR HTML intact if servers.json fails to fetch
      if (!$('#serverGrid .srv-card')) {
        $('#serverGrid').innerHTML = `<div class="loading-state">Failed to load server directory (${esc(err.message)}).</div>`;
      }
    }
  }

  /* ==================== 2-STEP SERVER MATCHER & PLAY IN 2026 ==================== */
  const PLAY_2026 = {
    unreal: {
      title: 'How to Play Unreal (1998) Online in 2026',
      steps: [
        '<strong>Patch with OldUnreal v227:</strong> Installs modern D3D11/Vulkan/OpenGL renderers, widescreen HUD & Windows/Linux/macOS fixes on top of Unreal Gold.',
        '<strong>Restore Live Server Browser:</strong> OldUnreal v227 ships ready for community master servers (<code>333networks</code>) for Co-op & classic DM.',
        '<strong>Grab Custom Campaigns:</strong> Check <strong>UnrealSP.org</strong> for single-player & Return to Na Pali co-op map packs.',
      ],
      links: [
        { label: 'OldUnreal.com ↗', href: 'https://www.oldunreal.com/', ext: true },
        { label: 'Unreal ’98 Era Hub →', href: '../unreal/' },
        { label: '103-Map Atlas →', href: '../map-atlas/unreal/' },
      ],
    },
    ut99: {
      title: 'How to Play UT99 Online in 2026',
      steps: [
        '<strong>Install OldUnreal Patch v469:</strong> Epic-authorized modern patch adding raw mouse input, Vulkan/D3D11, widescreen & security fixes.',
        '<strong>Browse Live Servers Instantly:</strong> v469 points straight to the active OldUnreal & <code>333networks</code> master servers — no manual INI edits needed.',
        '<strong>Jump Into Active Matches:</strong> Pick daily PUGs (<strong>PassionateGaming</strong> / <strong>PlayUnreal</strong>), <strong>UTBT</strong> speedruns, or <strong>FridayFragNights</strong>.',
      ],
      links: [
        { label: 'OldUnreal v469 ↗', href: 'https://www.oldunreal.com/', ext: true },
        { label: 'UT99 Era Hub →', href: '../ut99/' },
        { label: '64-Map Atlas →', href: '../map-atlas/ut99/' },
      ],
    },
    ut2003: {
      title: 'How to Play UT2003 Online in 2026',
      steps: [
        '<strong>Update to Patch 2225:</strong> Ensure your local UT2003 install is on the final official patch before joining servers.',
        '<strong>Point Master Server to 333networks:</strong> Update <code>[IpDrv.MasterServerLink]</code> in <code>UT2003.ini</code> via the <strong>333networks</strong> guide.',
        '<strong>Coordinate Matches:</strong> Most active UE2 players organize games across <strong>Unreal Fight Club</strong> & the <strong>UT2004 / UE2</strong> hubs.',
      ],
      links: [
        { label: '333networks Guide ↗', href: 'https://333networks.com/', ext: true },
        { label: 'UT2003 Era Hub →', href: '../ut2003/' },
        { label: '53-Map Atlas →', href: '../map-atlas/ut2003/' },
      ],
    },
    ut2004: {
      title: 'How to Play UT2004 Online in 2026',
      steps: [
        '<strong>Install OldUnreal UT2004 v3374:</strong> Modern 64-bit community patch with OS fixes, updated renderers, and live master server restoration.',
        '<strong>Backup Master Server:</strong> You can also add <code>333networks</code> or OpenSpy for full server browser coverage.',
        '<strong>Find Your Mode:</strong> <strong>Unreal Fight Club</strong> (NA TAM), <strong>The Usual Suspects</strong> (EU TAM/Freon), <strong>CEONSS</strong> (32p ONS), or <strong>Silly Hats Only</strong> (iCTF).',
      ],
      links: [
        { label: 'OldUnreal v3374 ↗', href: 'https://www.oldunreal.com/', ext: true },
        { label: 'UT2004 Era Hub →', href: '../ut2004/' },
        { label: '119-Map Atlas →', href: '../map-atlas/ut2004/' },
      ],
    },
    ut3: {
      title: 'How to Play UT3 Online in 2026',
      steps: [
        '<strong>Run Patch 2.1 + Titan Pack:</strong> Included automatically in UT3 Black Edition (required by virtually all live servers).',
        '<strong>Apply the OpenSpy Patch:</strong> Grab the 1-minute community OpenSpy / login fix pinned in <strong>The UT3 Hub</strong> to restore the server browser.',
        '<strong>Join Warfare &amp; vCTF Nights:</strong> Active EU &amp; NA games are organized in <strong>The UT3 Hub</strong> and <strong>UT3 Ultimate EU Servers</strong>.',
      ],
      links: [
        { label: 'UT3 Era Hub →', href: '../ut3/' },
        { label: '62-Map Atlas →', href: '../map-atlas/ut3/' },
      ],
    },
    ut4: {
      title: 'How to Play UT4 Online in 2026',
      steps: [
        '<strong>Download via ut4ever.org:</strong> Community installer bundles the final Pre-Alpha build + <strong>UT4UU</strong> (Unofficial Update) cleanly.',
        '<strong>Create a ut4ever Master Account:</strong> Replaces Epic’s retired backend so live Hubs, matchmaking & friends lists work again.',
        '<strong>Queue Hubs &amp; Daily PUGs:</strong> Hop into <strong>Unreal Carnage</strong> public hubs or daily Elim/CTF/Blitz PUGs in <strong>UTPugs</strong> (NA) &amp; <strong>UnrealPUGs</strong> (EU).',
      ],
      links: [
        { label: 'ut4ever.org ↗', href: 'https://www.ut4ever.org/', ext: true },
        { label: 'UT4 Era Hub →', href: '../ut4/' },
        { label: '32-Map Atlas →', href: '../map-atlas/ut4/' },
      ],
    },
    spinoffs: {
      title: 'How to Play XMP & Unreal Championship in 2026',
      steps: [
        '<strong>Unreal II: XMP (PC):</strong> Install the community master-server patch &amp; map packs pinned in <strong>XMP Community</strong>.',
        '<strong>Unreal Championship 1 &amp; 2 (Xbox):</strong> Play online on original Xbox or Xemu via <strong>Insignia</strong> (Xbox Live replacement) or <strong>XLink Kai</strong>.',
        '<strong>Scheduled Match Nights:</strong> Both scenes coordinate weekend lobbies directly in their dedicated Discord rooms.',
      ],
      links: [
        { label: 'Six Eras Home →', href: '../' },
        { label: 'Unreal Observatory ↗', href: 'https://unreal-observatory.github.io/', ext: true },
      ],
    },
  };

  function initMatcher() {
    const eraBox = $('#matcherEraPills');
    const goalBox = $('#matcherGoalPills');
    const resBox = $('#matcherResults');
    if (!eraBox || !goalBox || !resBox) return;

    let matchEra = (state.era && state.era !== 'all' && PLAY_2026[state.era]) ? state.era : 'ut99';
    let matchGoal = 'install';

    function scoreServer(s, era, goal) {
      if (s.franchiseWide) return -100;
      const inEra = Array.isArray(s.eras) && s.eras.includes(era);
      if (!inEra) return -100;
      let sc = s.primaryEra === era ? 35 : 18;
      const blob = `${s.name} ${s.summary} ${s.bestFor} ${(s.modes || []).join(' ')}`.toLowerCase();
      if (goal === 'install') {
        if (s.category === 'core') sc += 45;
        if (/patch|install|master|openspy|ut4uu|oldunreal|333networks|setup/.test(blob)) sc += 32;
      } else if (goal === 'pugs') {
        if (s.category === 'competitive') sc += 50;
        if (/pug|cup|ladder|tam|ictf|nwctf|elim|duel/.test(blob)) sc += 25;
      } else if (goal === 'casual') {
        if (s.category === 'casual') sc += 50;
        if (s.category === 'regional') sc += 28;
        if (/casual|beginner|frag night|public|vanilla|hub/.test(blob)) sc += 22;
      } else if (goal === 'modding') {
        if (/mapping|modding|unrealed|unrealscript|mutator|utcc|custom content|editor|engine dev/.test(blob)) sc += 62;
        if (s.category === 'core') sc += 16;
      } else if (goal === 'modes') {
        if (s.category === 'modes') sc += 52;
        if (/bunnytrack|speedrun|siege|assault|onslaught|monsterhunt|single player|co-op|xmp|championship/.test(blob)) sc += 28;
      }
      if (s.featured) sc += 8;
      sc += Math.min(18, Math.log10((s.online || 1) + 1) * 5);
      return sc;
    }

    function renderMatcher() {
      $$('[data-match-era]', eraBox).forEach((b) => {
        const on = b.dataset.matchEra === matchEra;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      $$('[data-match-goal]', goalBox).forEach((b) => {
        const on = b.dataset.matchGoal === matchGoal;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });

      const ranked = state.servers
        .map((s) => ({ s, sc: scoreServer(s, matchEra, matchGoal) }))
        .filter((x) => x.sc > 0)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, 3);

      resBox.innerHTML = ranked.map(({ s }) => {
        const ico = s.icon
          ? `<img class="m-pick-ico" src="${esc(s.icon)}" alt="" width="38" height="38" loading="lazy">`
          : `<span class="m-pick-ico" aria-hidden="true"></span>`;
        return `<div class="m-pick">
          <div class="m-pick-main">
            ${ico}
            <div class="m-pick-text">
              <div class="m-pick-top">
                <strong>${esc(s.name)}</strong>
                <span class="m-pick-online">${fmtNum(s.online)} online</span>
              </div>
              <p class="m-pick-why">${esc(s.bestFor || s.summary)}</p>
            </div>
          </div>
          <div class="m-pick-actions">
            <button type="button" class="btn btn-ghost btn-xs" data-match-jump="${esc(s.slug)}">Card ↓</button>
            <a class="btn btn-blurple btn-xs" href="${esc(s.inviteUrl)}" target="_blank" rel="noopener">Join ↗</a>
          </div>
        </div>`;
      }).join('') || `<p class="matcher-sub">No dedicated room matches yet — browse the full directory below.</p>`;

      // Update Play in 2026 panel
      const em = ERA_MAP[matchEra] || ERA_MAP.ut99;
      const g = PLAY_2026[matchEra] || PLAY_2026.ut99;
      const panel = $('#play2026Panel');
      if (panel) {
        panel.style.setProperty('--p26-col', em.accent);
        panel.style.setProperty('--p26-rgb', em.rgb);
        $('#p26Badge').textContent = `PLAY IN 2026 · ${em.short.toUpperCase()}`;
        $('#p26Title').textContent = g.title;
        $('#p26Steps').innerHTML = g.steps
          .map((txt, i) => `<li><span class="p26-n">${i + 1}</span><span>${txt}</span></li>`)
          .join('');
        $('#p26Links').innerHTML = g.links
          .map((l) => `<a class="btn btn-ghost btn-xs" href="${esc(l.href)}"${l.ext ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a>`)
          .join('');
      }
    }

    eraBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-match-era]');
      if (!b) return;
      matchEra = b.dataset.matchEra;
      renderMatcher();
    });
    goalBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-match-goal]');
      if (!b) return;
      matchGoal = b.dataset.matchGoal;
      renderMatcher();
    });
    resBox.addEventListener('click', (e) => {
      const j = e.target.closest('[data-match-jump]');
      if (!j) return;
      const slug = j.dataset.matchJump;
      window.location.hash = slug;
      scrollToHashTarget(true);
    });

    renderMatcher();
  }

  init();
})();
