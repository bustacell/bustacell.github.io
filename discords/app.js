/* UT99 Discord Directory — bustacell.github.io/discords/
 * Zero dependencies · Verified permanent invites · Live CORS Discord invite pulse
 */
(() => {
  'use strict';

  const CACHE_KEY = 'ut99_discords_live_v1';
  const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

  const CAT_LABELS = {
    core: 'Core & Dev',
    competitive: 'Competitive & PUGs',
    modes: 'Mode Specialist',
    casual: 'Casual & Nights',
    regional: 'Regional',
  };

  const state = {
    verifiedAt: '',
    servers: [],
    cat: 'all',
    region: 'all',
    query: '',
    sort: 'featured',
    liveRefreshing: false,
    liveUpdated: false,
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
    return n.toLocaleString('en-US');
  }

  function fmtCompact(n) {
    if (!Number.isFinite(n)) return '—';
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return n.toLocaleString('en-US');
  }

  function monogram(name) {
    const words = String(name || 'UT').replace(/[^A-Za-z0-9\s]/g, ' ').trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || 'UT').slice(0, 2).toUpperCase();
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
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

  function updateHeroStats() {
    const utOnly = state.servers.filter((s) => !s.franchiseWide);
    const franchise = state.servers.filter((s) => s.franchiseWide);
    const utMembers = utOnly.reduce((sum, s) => sum + (s.members || 0), 0);
    const franchiseMembers = franchise.reduce((sum, s) => sum + (s.members || 0), 0);
    const totalOnline = state.servers.reduce((sum, s) => sum + (s.online || 0), 0);

    $('#statServers').textContent = state.servers.length;
    $('#statUtMembers').textContent = fmtNum(utMembers);
    $('#statFranchiseNote').textContent = franchiseMembers > 0
      ? `+${fmtCompact(franchiseMembers)} franchise hub`
      : 'Dedicated UT99 hubs';
    $('#statOnline').textContent = fmtNum(totalOnline);
    const onlineLabel = $('#statOnlineLabel');
    if (onlineLabel) {
      onlineLabel.textContent = state.liveUpdated ? 'Online Right Now' : 'Online (Snapshot)';
    }
    $('#statPulseState').textContent = state.liveUpdated
      ? 'Live from Discord just now'
      : (state.verifiedAt ? `Verified ${state.verifiedAt.slice(0, 10)}` : 'Verified snapshot');

    if (state.verifiedAt) {
      $('#verifiedStamp').textContent = `PERMANENT INVITES · VERIFIED ${state.verifiedAt.slice(0, 10)}`;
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

    $('#resultCount').textContent = `Showing ${filtered.length} of ${state.servers.length} servers`;
    const isFiltered = state.cat !== 'all' || state.region !== 'all' || state.query.trim() !== '';
    $('#btnResetFilters').hidden = !isFiltered;

    // Sync Quick-Start active state
    $$('.qs-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.preset === state.cat);
    });

    if (!filtered.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    grid.innerHTML = filtered.map((s) => {
      const catLabel = CAT_LABELS[s.category] || s.category;
      const iconHtml = s.icon
        ? `<img class="srv-icon" src="${esc(s.icon)}" alt="${esc(s.name)} icon" width="54" height="54" loading="lazy">`
        : `<span class="srv-monogram" aria-hidden="true">${esc(monogram(s.name))}</span>`;

      const modesHtml = (s.modes || []).map((m) =>
        `<button type="button" class="mode-chip" data-mode="${esc(m)}" title="Filter by ${esc(m)}">${esc(m)}</button>`
      ).join('');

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
                <span class="metric-online">${fmtNum(s.online)} online</span>
                <span class="metric-members">${fmtNum(s.members)} members</span>
                <span class="metric-code">discord.gg/${esc(s.inviteCode)}</span>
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

  function applyLiveCache() {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return false;
      const cached = JSON.parse(raw);
      if (!cached || Date.now() - cached.ts > CACHE_TTL_MS) return false;
      let applied = 0;
      for (const s of state.servers) {
        const hit = cached.counts?.[s.inviteCode];
        if (hit) {
          s.members = hit.members;
          s.online = hit.online;
          applied++;
        }
      }
      if (applied > 0) {
        state.liveUpdated = true;
        return true;
      }
    } catch { /* ignore storage issues */ }
    return false;
  }

  async function refreshLivePulse() {
    if (state.liveRefreshing || !state.servers.length) return;
    state.liveRefreshing = true;

    const btn = $('#btnLivePulse');
    const ico = btn.querySelector('.pulse-ico');
    const label = $('#livePulseLabel');
    const bar = $('#pulseBar');
    const barText = $('#pulseBarText');

    btn.disabled = true;
    ico.classList.add('spin');
    label.textContent = 'Syncing…';
    bar.hidden = false;

    const counts = {};
    let ok = 0;
    let rateLimited = false;

    for (let i = 0; i < state.servers.length; i++) {
      const s = state.servers[i];
      barText.textContent = `Polling live Discord counts (${i + 1}/${state.servers.length}) — ${s.name}…`;
      try {
        const res = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(s.inviteCode)}?with_counts=true`);
        if (res.status === 429) {
          rateLimited = true;
          break;
        }
        if (res.ok) {
          const d = await res.json();
          if (typeof d.approximate_member_count === 'number') s.members = d.approximate_member_count;
          if (typeof d.approximate_presence_count === 'number') s.online = d.approximate_presence_count;
          counts[s.inviteCode] = { members: s.members, online: s.online };
          ok++;
        }
      } catch {
        // Ignore network/adblock error for single invite
      }
      await new Promise((r) => setTimeout(r, 180));
    }

    if (ok > 0) {
      state.liveUpdated = true;
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), counts }));
      } catch { /* ignore */ }
      updateHeroStats();
      renderCards();
    }

    barText.textContent = rateLimited
      ? `Live pulse updated ${ok}/${state.servers.length} servers (Discord rate-limit reached; remaining servers show verified snapshot).`
      : (ok > 0
        ? `Live pulse complete — updated real-time counts for ${ok}/${state.servers.length} servers.`
        : `Could not reach discord.com directly from this browser — showing verified snapshot.`);

    ico.classList.remove('spin');
    label.textContent = ok > 0 ? 'Live ✓' : 'Live Pulse';
    btn.disabled = false;
    state.liveRefreshing = false;
  }

  function resetFilters() {
    state.cat = 'all';
    state.region = 'all';
    state.query = '';
    $('#searchInput').value = '';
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
      renderCards();
    });

    $('#sortSelect').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderCards();
    });

    $('#btnResetFilters').addEventListener('click', resetFilters);
    $('#btnEmptyReset').addEventListener('click', resetFilters);
    $('#btnLivePulse').addEventListener('click', refreshLivePulse);

    // Quick-start mission cards
    $$('.qs-card').forEach((card) => {
      card.addEventListener('click', () => {
        const preset = card.dataset.preset;
        state.region = 'all';
        state.query = '';
        $('#searchInput').value = '';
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
        try {
          await navigator.clipboard.writeText(link);
          showToast(`Copied ${link}`);
        } catch {
          showToast(link);
        }
        return;
      }

      const modeBtn = e.target.closest('[data-mode]');
      if (modeBtn) {
        const m = modeBtn.getAttribute('data-mode');
        state.query = m;
        $('#searchInput').value = m;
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
  }

  function scrollToHashTarget(smooth = false) {
    const raw = (window.location.hash || '').replace(/^#/, '').trim();
    if (!raw) return;
    const slug = decodeURIComponent(raw);
    const matchesServer = state.servers.some((s) => s.slug === slug);
    if (!matchesServer) return;

    let el = document.getElementById(slug);
    if (!el) {
      // Server may be hidden by active filters — reset filters so target is visible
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
    wireEvents();
    try {
      const res = await fetch('data/servers.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.verifiedAt = data.verifiedAt || '';
      state.servers = Array.isArray(data.servers) ? data.servers : [];
      applyLiveCache();
      updateCategoryCounts();
      updateHeroStats();
      renderCards();
      requestAnimationFrame(() => scrollToHashTarget(false));
    } catch (err) {
      $('#serverGrid').innerHTML = `<div class="loading-state">Failed to load server directory (${esc(err.message)}).</div>`;
    }
  }

  init();
})();
