/* UT99 Discord Directory — bustacell.github.io/discords/
 * Zero dependencies · Verified permanent invites · Automatic live Discord presence sync
 */
(() => {
  'use strict';

  const CACHE_KEY = 'ut99_discords_live_v2';
  const VIEW_KEY = 'ut99_discords_view_v1';
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
  const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // background re-sync while visible

  const CAT_LABELS = {
    core: 'Core & Dev',
    competitive: 'Competitive & PUGs',
    modes: 'Mode Specialist',
    casual: 'Casual & Nights',
    regional: 'Regional',
  };

  const CAT_COLORS = {
    core: '#52d3ff',
    competitive: '#f4b740',
    modes: '#a78bfa',
    casual: '#3ddc97',
    regional: '#ff9f56',
  };

  const state = {
    verifiedAt: '',
    servers: [],
    cat: 'all',
    region: 'all',
    query: '',
    sort: 'featured',
    view: 'cards',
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

  function getFilteredServers() {
    const q = state.query.trim().toLowerCase();
    const list = state.servers.filter((s) => {
      if (state.cat !== 'all' && s.category !== state.cat) return false;
      if (!matchRegion(s.region, state.region)) return false;
      if (q) {
        const hay = [
          s.name,
          s.region,
          CAT_LABELS[s.category] || s.category,
          s.summary,
          s.bestFor,
          s.inviteCode,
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
      // Default: Featured UT99-dedicated hubs first, then online activity
      const fa = a.featured ? 1 : 0;
      const fb = b.featured ? 1 : 0;
      if (fa !== fb) return fb - fa;
      const wa = a.franchiseWide ? 0 : 1;
      const wb = b.franchiseWide ? 0 : 1;
      if (wa !== wb) return wb - wa;
      return (b.online || 0) - (a.online || 0);
    });

    return list;
  }

  function updateCategoryMix(utOnly) {
    const bar = $('#catMixBar');
    const legend = $('#catMixLegend');
    if (!bar || !legend) return;

    const order = ['core', 'competitive', 'modes', 'casual', 'regional'];
    const sums = {};
    for (const k of order) sums[k] = 0;
    for (const s of utOnly) {
      if (sums[s.category] !== undefined) sums[s.category] += (s.online || 0);
    }
    const total = order.reduce((acc, k) => acc + sums[k], 0) || 1;

    bar.innerHTML = order
      .filter((k) => sums[k] > 0)
      .map((k) => {
        const pct = ((sums[k] / total) * 100).toFixed(2);
        return `<span class="tel-mix-seg" style="width:${pct}%;background:${CAT_COLORS[k]}" title="${esc(CAT_LABELS[k])}: ${fmtNum(sums[k])} online"></span>`;
      })
      .join('');

    legend.innerHTML = order
      .filter((k) => sums[k] > 0)
      .map((k) => `
        <button type="button" class="tel-mix-item" data-mix-cat="${k}" title="Filter by ${esc(CAT_LABELS[k])}">
          <span class="tel-mix-dot" style="background:${CAT_COLORS[k]}"></span>
          <span>${esc(CAT_LABELS[k].split(' ')[0])} ${fmtNum(sums[k])}</span>
        </button>
      `)
      .join('');

    // Also update live online badges inside the 4 Quick-Start mission cards
    for (const k of ['core', 'competitive', 'modes', 'casual']) {
      const el = document.querySelector(`[data-preset-online="${k}"]`);
      if (el) el.textContent = sums[k] > 0 ? `${fmtNum(sums[k])} online` : '';
    }
  }

  function updateActiveStrip(utOnly) {
    const wrap = $('#activeStripItems');
    if (!wrap) return;
    const top = [...utOnly]
      .sort((a, b) => (b.online || 0) - (a.online || 0))
      .slice(0, 4);

    wrap.innerHTML = top.map((s) => `
      <a class="active-chip" href="#${esc(s.slug)}" data-jump-slug="${esc(s.slug)}">
        ${s.icon ? `<img src="${esc(s.icon)}" alt="" width="22" height="22">` : ''}
        <span>${esc(s.name)}</span>
        <span class="active-chip-num">${fmtNum(s.online)}</span>
      </a>
    `).join('');
  }

  function updateHeroStats() {
    const utOnly = state.servers.filter((s) => !s.franchiseWide);
    const franchise = state.servers.filter((s) => s.franchiseWide);
    const utMembers = utOnly.reduce((sum, s) => sum + (s.members || 0), 0);
    const franchiseMembers = franchise.reduce((sum, s) => sum + (s.members || 0), 0);
    const utOnline = utOnly.reduce((sum, s) => sum + (s.online || 0), 0);
    const franchiseOnline = franchise.reduce((sum, s) => sum + (s.online || 0), 0);
    const totalOnline = utOnline + franchiseOnline;

    $('#statServers').textContent = state.servers.length;
    $('#statUtMembers').textContent = fmtNum(utMembers);
    $('#statFranchiseNote').textContent = franchiseMembers > 0
      ? `+${fmtCompact(franchiseMembers)} franchise hub`
      : 'Dedicated UT99 hubs';
    $('#statOnline').textContent = fmtNum(totalOnline);

    const splitEl = $('#statOnlineSplit');
    if (splitEl) {
      splitEl.textContent = franchiseOnline > 0
        ? `${fmtNum(utOnline)} in ${utOnly.length} UT99 hubs · ${fmtNum(franchiseOnline)} in franchise hub`
        : `Across ${state.servers.length} verified UT99 communities`;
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

    if (state.verifiedAt) {
      $('#verifiedStamp').textContent = `${state.servers.length} PERMANENT INVITES · SNAPSHOT ${state.verifiedAt.slice(0, 10)}`;
    }

    updateCategoryMix(utOnly);
    updateActiveStrip(utOnly);
    updateResultMeta();
  }

  function updateResultMeta() {
    const filtered = getFilteredServers();
    const filteredOnline = filtered.reduce((sum, s) => sum + (s.online || 0), 0);
    const el = $('#resultCount');
    if (el) {
      el.textContent = `Showing ${filtered.length} of ${state.servers.length} servers · ${fmtNum(filteredOnline)} online`;
    }
  }

  function updateCategoryCounts() {
    const counts = { all: state.servers.length, core: 0, competitive: 0, modes: 0, casual: 0, regional: 0 };
    for (const s of state.servers) {
      if (counts[s.category] !== undefined) counts[s.category]++;
    }
    $$('[data-count]').forEach((el) => {
      const k = el.getAttribute('data-count');
      if (counts[k] !== undefined) el.textContent = counts[k];
    });
  }

  function renderCards() {
    const grid = $('#serverGrid');
    const empty = $('#emptyState');
    const filtered = getFilteredServers();
    const qLower = state.query.trim().toLowerCase();

    updateResultMeta();
    const isFiltered = state.cat !== 'all' || state.region !== 'all' || state.query.trim() !== '';
    $('#btnResetFilters').hidden = !isFiltered;

    // Sync Quick-Start active state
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
    grid.innerHTML = filtered.map((s) => {
      const catLabel = CAT_LABELS[s.category] || s.category;
      const pct = activityPct(s);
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

      const franchiseBadge = s.franchiseWide
        ? `<span class="badge badge-franchise" title="Covers all Unreal Tournament titles with UT99 channels">All UT Titles</span>`
        : '';

      return `
        <article class="srv-card${s.featured ? ' featured' : ''}" id="${esc(s.slug)}" data-slug="${esc(s.slug)}">
          <div class="srv-head">
            <div class="srv-icon-wrap">${iconHtml}</div>
            <div class="srv-title-col">
              <div class="srv-title-row">
                <h3 class="srv-name">${esc(s.name)}</h3>
                <span class="badge badge-cat-${esc(s.category)}">${esc(catLabel)}</span>
                <span class="badge badge-region">${esc(s.region)}</span>
                ${franchiseBadge}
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
    }).join('');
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

  async function refreshLivePulse({ auto = false } = {}) {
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
    if (!auto && bar) bar.hidden = false;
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
          await new Promise((r) => setTimeout(r, 90));
        }
      }
    }

    // 3 polite parallel workers finish 20 invites in ~1.2s without tripping Discord rate limits
    await Promise.all([worker(), worker(), worker()]);

    state.liveRefreshing = false;

    if (ok > 0) {
      const now = Date.now();
      state.liveUpdated = true;
      state.liveSyncedAt = now;
      state.liveOkCount = ok;
      writeLiveCache(counts, now);
      updateHeroStats();

      // Only re-render grid order if user is explicitly sorting by live counts and not locked onto a hash target
      if (state.sort === 'online' || state.sort === 'members' || state.sort === 'ratio') {
        renderCards();
      }
    } else {
      updateHeroStats();
    }

    if (ico) ico.classList.remove('spin');
    if (label) label.textContent = ok > 0 ? 'Live ✓' : 'Refresh Live';
    if (btn) btn.disabled = false;

    if (!auto && bar) {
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

  function resetFilters() {
    state.cat = 'all';
    state.region = 'all';
    state.query = '';
    $('#searchInput').value = '';
    syncSearchChrome();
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
      const active = b.dataset.cat === cat;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderCards();
  }

  function setView(view) {
    state.view = view === 'compact' ? 'compact' : 'cards';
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

  function wireEvents() {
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
    $('#btnLivePulse').addEventListener('click', () => refreshLivePulse({ auto: false }));

    // Clicking category mix legend filters by that category
    $('#catMixLegend')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mix-cat]');
      if (!btn) return;
      selectCategory(state.cat === btn.dataset.mixCat ? 'all' : btn.dataset.mixCat);
      $('#directory').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Clicking a busiest-hub chip scrolls & highlights that card
    $('#activeStripItems')?.addEventListener('click', (e) => {
      const link = e.target.closest('[data-jump-slug]');
      if (!link) return;
      e.preventDefault();
      const slug = link.dataset.jumpSlug;
      history.replaceState(null, '', `#${slug}`);
      scrollToHashTarget(true);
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

    // Delegate Copy Invite & Mode Tag filter inside grid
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

    // Hash deep links (#gibblets, #oldunreal, etc.)
    window.addEventListener('hashchange', () => scrollToHashTarget(true));

    // Keep relative "Updated Xm ago" timestamp fresh and auto-refresh when tab becomes active after TTL
    setInterval(() => {
      if (state.liveUpdated && !state.liveRefreshing) {
        const pulseState = $('#statPulseState');
        if (pulseState) {
          const rel = fmtRelativeTime(state.liveSyncedAt);
          pulseState.textContent = rel ? `Live · ${rel}` : 'Live from Discord';
        }
        if (!document.hidden && Date.now() - state.liveSyncedAt >= AUTO_REFRESH_INTERVAL_MS) {
          refreshLivePulse({ auto: true });
        }
      }
    }, 30000);

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.servers.length && !state.liveRefreshing) {
        if (!state.liveSyncedAt || Date.now() - state.liveSyncedAt >= CACHE_TTL_MS) {
          refreshLivePulse({ auto: true });
        }
      }
    });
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
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    setTimeout(() => el.classList.remove('is-targeted'), 2600);
  }

  async function init() {
    try {
      const savedView = localStorage.getItem(VIEW_KEY);
      if (savedView === 'compact') {
        state.view = 'compact';
        $$('.view-btn').forEach((b) => {
          const on = b.dataset.view === 'compact';
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }
    } catch { /* ignore */ }

    wireEvents();

    try {
      const res = await fetch('data/servers.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.verifiedAt = data.verifiedAt || '';
      state.servers = Array.isArray(data.servers) ? data.servers : [];

      const hadFreshCache = applyLiveCache();
      updateCategoryCounts();
      updateHeroStats();
      renderCards();
      requestAnimationFrame(() => scrollToHashTarget(false));

      // Automatically sync fresh live counts from Discord on load if cache is absent/stale
      if (!hadFreshCache) {
        setTimeout(() => refreshLivePulse({ auto: true }), 250);
      } else {
        const label = $('#livePulseLabel');
        if (label) label.textContent = 'Live ✓';
      }
    } catch (err) {
      $('#serverGrid').innerHTML = `<div class="loading-state">Failed to load server directory (${esc(err.message)}).</div>`;
    }
  }

  init();
})();
