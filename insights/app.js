/* bustacell Telemetry & Insights Workspace (/insights/)
 * Clean 5-view executive architecture: Overview · 6-Era Matrix · Audience & Geo · Releases & Sources · Site Audit
 * Live GoatCounter read-only API + cached/live GitHub Releases + YouTube snapshot + Natural Earth SVG Choropleth
 */
(() => {
  'use strict';

  const GC_BASE = 'https://bustacell.goatcounter.com';
  const DEFAULT_TOKEN = 'x78uub73lyqjkgkbwkq51fss13xj4qxkvkc4k20xt8b2df8o5f';

  const ERAS = [
    { id: 'unreal', name: 'Unreal',  year: '1998', repo: 'bustacell/unreal-ai-toolkit', color: '#7fe3c8' },
    { id: 'ut99',   name: 'UT99',    year: '1999', repo: 'bustacell/ut99-ai-toolkit',   color: '#f4b740' },
    { id: 'ut2003', name: 'UT2003',  year: '2002', repo: 'bustacell/ut2003-ai-toolkit', color: '#b57dff' },
    { id: 'ut2004', name: 'UT2004',  year: '2004', repo: 'bustacell/ut2004-ai-toolkit', color: '#38b6ff' },
    { id: 'ut3',    name: 'UT3',     year: '2007', repo: 'bustacell/ut3-ai-toolkit',    color: '#ff7b29' },
    { id: 'ut4',    name: 'UT4',     year: 'UE4',  repo: 'bustacell/ut4-ai-toolkit',    color: '#2ee68a' },
  ];
  const ERA_IDS = ERAS.map((e) => e.id);
  const GH_REPOS = Object.fromEntries(ERAS.map((e) => [e.id, e.repo]));

  // The comparison lab is also part of the aggregate Atlas scope.
  const FEATURES = [
    { key: 'discover', name: 'Unreal Discoveries', path: '/discover/' },
    { key: 'news', name: 'What’s new', path: '/whats-new/' },
    { key: 'atlas:compare', name: 'Comparison Lab', path: '/map-atlas/compare/' },
    { key: 'gnomon', name: 'CTF-Gnomon', path: '/gnomon/' },
    { key: 'assault', name: 'Assault backstage', path: '/assault/' },
    { key: 'showcase', name: 'Unreal Channels', path: '/showcase/' },
  ];
  const featureForPath = (p) => FEATURES.find(f => p === f.path.slice(0, -1) || p.startsWith(f.path));
  const SCOPE_LABELS = {
    ...Object.fromEntries(FEATURES.map(f => [f.key, f.name])),
    all: 'All Tracked Properties',
    main: 'Gateway Home (/)',
    eras: 'All 6 Era Hubs',
    toolkit: 'All AI Toolkits',
    atlas: 'All Map Atlases',
    downloads: 'Downloads',
    discords: 'Unreal Discords',
    race: '50 Caps, One Race',
    ghost: 'Ghost Coordinates',
    youtube: 'YouTube Stats',
    insights: 'Insights',
    bots: 'Bot Observatory (Sister)',
    sounds: 'Audio Observatory (Sister)',
    'era:unreal': 'Unreal (1998) — Combined',
    'era:ut99': 'UT99 (1999) — Combined',
    'era:ut2003': 'UT2003 (2002) — Combined',
    'era:ut2004': 'UT2004 (2004) — Combined',
    'era:ut3': 'UT3 (2007) — Combined',
    'era:ut4': 'UT4 (UE4) — Combined',
  };

  const VIEW_TITLES = {
    overview: 'Overview',
    eras: '6-Era Matrix',
    audience: 'Audience & Geo',
    growth: 'Releases & Sources',
    audit: 'Site Audit',
  };

  const AUDIT_TARGETS = [
    { name: 'Gateway Home',          path: '/',                  url: '../',                  expectTracked: true },
    ...FEATURES.map(({ name, path }) => ({ name, path, url: '..' + path, expectTracked: true })),
    { name: 'Unreal Era Hub',        path: '/unreal/',           url: '../unreal/',           expectTracked: true },
    { name: 'UT99 Era Hub',          path: '/ut99/',             url: '../ut99/',             expectTracked: true },
    { name: 'UT2003 Era Hub',        path: '/ut2003/',           url: '../ut2003/',           expectTracked: true },
    { name: 'UT2004 Era Hub',        path: '/ut2004/',           url: '../ut2004/',           expectTracked: true },
    { name: 'UT3 Era Hub',           path: '/ut3/',              url: '../ut3/',              expectTracked: true },
    { name: 'UT4 Era Hub',           path: '/ut4/',              url: '../ut4/',              expectTracked: true },
    { name: 'AI Toolkits Hub',       path: '/toolkit/',          url: '../toolkit/',          expectTracked: true },
    { name: 'Unreal AI Toolkit',     path: '/toolkit/unreal/',   url: '../toolkit/unreal/',   expectTracked: true },
    { name: 'UT99 AI Toolkit',       path: '/toolkit/ut99/',     url: '../toolkit/ut99/',     expectTracked: true },
    { name: 'UT2003 AI Toolkit',     path: '/toolkit/ut2003/',   url: '../toolkit/ut2003/',   expectTracked: true },
    { name: 'UT2004 AI Toolkit',     path: '/toolkit/ut2004/',   url: '../toolkit/ut2004/',   expectTracked: true },
    { name: 'UT3 AI Toolkit',        path: '/toolkit/ut3/',      url: '../toolkit/ut3/',      expectTracked: true },
    { name: 'UT4 AI Toolkit',        path: '/toolkit/ut4/',      url: '../toolkit/ut4/',      expectTracked: true },
    { name: 'Map Atlas Hub',         path: '/map-atlas/',        url: '../map-atlas/',        expectTracked: true },
    { name: 'Unreal Map Atlas',      path: '/map-atlas/unreal/', url: '../map-atlas/unreal/', expectTracked: true },
    { name: 'UT99 Map Atlas',        path: '/map-atlas/ut99/',   url: '../map-atlas/ut99/',   expectTracked: true },
    { name: 'UT2003 Map Atlas',      path: '/map-atlas/ut2003/', url: '../map-atlas/ut2003/', expectTracked: true },
    { name: 'UT2004 Map Atlas',      path: '/map-atlas/ut2004/', url: '../map-atlas/ut2004/', expectTracked: true },
    { name: 'UT3 Map Atlas',         path: '/map-atlas/ut3/',    url: '../map-atlas/ut3/',    expectTracked: true },
    { name: 'UT4 Map Atlas',         path: '/map-atlas/ut4/',    url: '../map-atlas/ut4/',    expectTracked: true },
    { name: 'Downloads',             path: '/downloads/',        url: '../downloads/',        expectTracked: true },
    { name: 'Unreal Discords',       path: '/discords/',         url: '../discords/',         expectTracked: true },
    { name: '50 Caps, One Race',     path: '/50-caps-one-race/', url: '../50-caps-one-race/', expectTracked: true },
    { name: 'Ghost Coordinates',     path: '/ghost-coordinates/',url: '../ghost-coordinates/',expectTracked: true },
    { name: 'YouTube Telemetry',     path: '/youtube/',          url: '../youtube/',          expectTracked: true, expectNoIndex: true },
    { name: 'Insights Workspace',    path: '/insights/',         url: './',                   expectTracked: true, expectNoIndex: true },
  ];

  const state = {
    view: 'overview',
    range: '30d',
    scope: 'all',
    chartSplit: 'site',   // 'site' | 'eras' | 'total'
    chartGran: 'auto',    // 'auto' | 'daily' | 'cumulative'
    tzMode: 'local',
    refTab: 'sources',
    techTab: 'systems',
    ghRepoTab: 'all',
    countrySearch: '',
    selectedCountry: null,

    rangeWindow: null,
    buckets: null,
    scopedStats: { locations: [], toprefs: [], browsers: [], systems: [], sizes: [], languages: [] },
    github: null,
    youtube: null,
    auditResults: [],
    cache: new Map(),
    syncSeq: 0,
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n) => (n == null || Number.isNaN(n)) ? '—' : Math.round(n).toLocaleString('en-US');
  const fmtPct = (v, tot) => !tot ? '0%' : ((v / tot) * 100 >= 10 ? Math.round((v / tot) * 100) + '%' : ((v / tot) * 100).toFixed(1) + '%');

  function isoToFlag(code) {
    if (!code || code.length !== 2) return '🌐';
    const up = code.toUpperCase();
    if (!/^[A-Z]{2}$/.test(up)) return '🌐';
    return String.fromCodePoint(0x1f1e6 + up.charCodeAt(0) - 65, 0x1f1e6 + up.charCodeAt(1) - 65);
  }

  function normalizePath(rawPath) {
    let p = String(rawPath || '/').trim().toLowerCase().split('?')[0].split('#')[0];
    if (!p.startsWith('/')) p = '/' + p;
    return p.replace(/\/index\.html?$/, '/');
  }

  function classifyPath(rawPath) {
    const p = normalizePath(rawPath);
    if (p === '/' || p === '') return 'main';
    for (const id of ERA_IDS) {
      if (p === '/' + id || p.startsWith('/' + id + '/')) return 'eras';
    }
    if (p === '/toolkit' || p.startsWith('/toolkit/') || p === '/toolkits' || p.startsWith('/toolkits/') || p === '/ut99-ai-toolkit' || p.startsWith('/ut99-ai-toolkit/') || p === '/start' || p.startsWith('/start/')) return 'toolkit';
    if (p === '/map-atlas' || p.startsWith('/map-atlas/')) return 'atlas';
    const feature = featureForPath(p);
    if (feature) return feature.key;
    if (p === '/50-caps-one-race' || p.startsWith('/50-caps-one-race/')) return 'race';
    if (p === '/ghost-coordinates' || p.startsWith('/ghost-coordinates/')) return 'ghost';
    if (p === '/downloads' || p.startsWith('/downloads/')) return 'downloads';
    if (p === '/discords' || p.startsWith('/discords/')) return 'discords';
    if (p === '/youtube' || p.startsWith('/youtube/')) return 'youtube';
    if (p === '/insights' || p.startsWith('/insights/')) return 'insights';
    if (p === '/bots' || p.startsWith('/bots/')) return 'bots';
    if (p === '/sounds' || p.startsWith('/sounds/') || p === '/audio' || p.startsWith('/audio/')) return 'sounds';
    return 'other';
  }

  function classifySubPath(rawPath) {
    const p = normalizePath(rawPath);
    if (featureForPath(p)?.key === 'atlas:compare') return 'atlas:compare';
    for (const id of ERA_IDS) {
      if (p === '/' + id || p.startsWith('/' + id + '/')) return `eras:${id}`;
      if (p === '/toolkit/' + id || p.startsWith('/toolkit/' + id + '/')) return `toolkit:${id}`;
      if (p === '/map-atlas/' + id || p.startsWith('/map-atlas/' + id + '/')) return `atlas:${id}`;
      if (p === '/bots/' + id || p.startsWith('/bots/' + id + '/')) return `bots:${id}`;
      if (p === '/sounds/' + id || p.startsWith('/sounds/' + id + '/')) return `sounds:${id}`;
    }
    if (p === '/ut99-ai-toolkit' || p.startsWith('/ut99-ai-toolkit/')) return 'toolkit:ut99';
    if (p === '/toolkit' || p === '/toolkit/' || p === '/toolkits' || p === '/toolkits/' || p === '/start' || p === '/start/') return 'toolkit:hub';
    if (p === '/map-atlas' || p === '/map-atlas/') return 'atlas:hub';
    if (p === '/bots' || p === '/bots/') return 'bots:hub';
    if (p === '/sounds' || p === '/sounds/' || p === '/audio' || p === '/audio/') return 'sounds:hub';
    return null;
  }

  function extractEraFromSub(subKey) {
    if (!subKey) return null;
    const [, suffix] = subKey.split(':');
    return ERA_IDS.includes(suffix) ? suffix : null;
  }

  function computeRangeWindow(rangeKey) {
    const now = new Date();
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours() + 1, 0, 0, 0));
    const msHour = 3600 * 1000;
    const msDay = 24 * msHour;
    let start;
    if (rangeKey === '24h') start = new Date(end.getTime() - 24 * msHour);
    else if (rangeKey === '7d') start = new Date(end.getTime() - 7 * msDay);
    else if (rangeKey === '30d') start = new Date(end.getTime() - 30 * msDay);
    else if (rangeKey === '90d') start = new Date(end.getTime() - 90 * msDay);
    else if (rangeKey === '1y') start = new Date(end.getTime() - 365 * msDay);
    else start = new Date(Date.UTC(2026, 10, 1, 0, 0, 0));
    const fmtIso = (d) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    return { start: fmtIso(start), end: fmtIso(end), startDate: start, endDate: end };
  }

  function setStatus(mode, label) {
    const pulse = $('#statusPulse');
    if (pulse) pulse.className = 'brand-pulse' + (mode ? ' ' + mode : '');
    if ($('#statusLabel')) $('#statusLabel').textContent = label;
  }

  function showNotice(msg, kind = 'err') {
    const el = $('#noticeBar');
    if (!el) return;
    if (!msg) { el.hidden = true; return; }
    el.className = 'notice-bar' + (kind === 'info' ? ' info' : '');
    el.innerHTML = msg;
    el.hidden = false;
  }

  /* =========================================================================
   * POLITE RATE-LIMITED GOATCOUNTER API CLIENT
   * ========================================================================= */
  let gcQueue = Promise.resolve();
  let lastGcCall = 0;

  function gcFetch(endpoint, params = {}) {
    const url = new URL(GC_BASE + '/api/v0' + endpoint);
    Object.entries(params).forEach(([k, v]) => {
      if (v == null || v === '') return;
      if (Array.isArray(v)) v.forEach((item) => url.searchParams.append(k, String(item)));
      else url.searchParams.set(k, String(v));
    });
    const cacheKey = url.toString();
    if (state.cache.has(cacheKey)) return Promise.resolve(state.cache.get(cacheKey));

    const run = async (attempt = 0) => {
      const wait = Math.max(0, 620 - (Date.now() - lastGcCall));
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      lastGcCall = Date.now();
      let res;
      try {
        res = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            Authorization: 'Bearer ' + DEFAULT_TOKEN,
            'Content-Type': 'application/json',
          },
        });
      } catch (netErr) {
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1250 * (attempt + 1)));
          lastGcCall = Date.now();
          return run(attempt + 1);
        }
        throw netErr;
      }
      if (res.status === 429 && attempt < 2) {
        const reset = Number(res.headers.get('X-Rate-Limit-Reset')) || 1.3;
        await new Promise((r) => setTimeout(r, Math.min(3500, Math.max(1100, reset * 1000))));
        lastGcCall = Date.now();
        return run(attempt + 1);
      }
      if (!res.ok) {
        const err = new Error(`GoatCounter HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      const data = await res.json();
      state.cache.set(cacheKey, data);
      return data;
    };

    const task = gcQueue.then(() => run(), () => run());
    gcQueue = task.catch(() => {});
    return task;
  }

  /* =========================================================================
   * BUCKET & 6-ERA ROLLUP AGGREGATION
   * ========================================================================= */
  function buildBuckets(hitsData, totalData) {
    const daySet = new Set();
    const hits = (hitsData && hitsData.hits) || [];
    hits.forEach((h) => (h.stats || []).forEach((s) => daySet.add(s.day)));
    ((totalData && totalData.stats) || []).forEach((s) => daySet.add(s.day));
    const days = [...daySet].sort();
    const dayIndex = new Map(days.map((d, i) => [d, i]));

    const mkBucket = (key) => ({
      key,
      count: 0,
      pathIds: [],
      rawPaths: [],
      daily: days.map((d) => ({ day: d, count: 0, hourly: new Array(24).fill(0) })),
    });

    const addHit = (b, h) => {
      b.count += (h.count || 0);
      if (h.path_id != null && !b.pathIds.includes(h.path_id)) b.pathIds.push(h.path_id);
      b.rawPaths.push(h);
      (h.stats || []).forEach((st) => {
        const idx = dayIndex.get(st.day);
        if (idx == null) return;
        const slot = b.daily[idx];
        slot.count += (st.daily || 0);
        if (Array.isArray(st.hourly)) {
          for (let hr = 0; hr < 24; hr++) slot.hourly[hr] += (st.hourly[hr] || 0);
        }
      });
    };

    const keys = ['main', 'eras', 'toolkit', 'atlas', 'race', 'ghost', 'downloads', 'discords', 'youtube', 'insights', 'bots', 'sounds', 'other', 'total', 'mainSite', 'sisterSite'];
    const buckets = {};
    for (const { key } of FEATURES) if (!key.includes(':')) keys.push(key);
    keys.forEach((k) => { buckets[k] = mkBucket(k); });
    buckets.subs = {};
    buckets.eraRollups = {};

    for (const id of ERA_IDS) {
      buckets.eraRollups[id] = mkBucket(`era:${id}`);
      for (const prefix of ['eras', 'toolkit', 'atlas', 'bots', 'sounds']) {
        buckets.subs[`${prefix}:${id}`] = mkBucket(`${prefix}:${id}`);
      }
    }
    for (const hub of ['toolkit:hub', 'atlas:hub', 'atlas:compare', 'bots:hub', 'sounds:hub']) {
      buckets.subs[hub] = mkBucket(hub);
    }

    hits.forEach((h) => {
      if (h.event) return;
      const key = classifyPath(h.path);
      addHit(buckets[key], h);
      if (key === 'bots' || key === 'sounds') addHit(buckets.sisterSite, h);
      else addHit(buckets.mainSite, h);

      const subKey = classifySubPath(h.path);
      if (subKey && buckets.subs[subKey]) {
        addHit(buckets.subs[subKey], h);
        const eraId = extractEraFromSub(subKey);
        if (eraId) addHit(buckets.eraRollups[eraId], h);
      }
    });

    if (totalData && Array.isArray(totalData.stats) && totalData.stats.length) {
      buckets.total.count = totalData.total || 0;
      totalData.stats.forEach((st) => {
        const idx = dayIndex.get(st.day);
        if (idx == null) return;
        const slot = buckets.total.daily[idx];
        slot.count = st.daily || 0;
        if (Array.isArray(st.hourly)) {
          for (let hr = 0; hr < 24; hr++) slot.hourly[hr] = st.hourly[hr] || 0;
        }
      });
    } else {
      buckets.total.count = buckets.mainSite.count + buckets.sisterSite.count;
      days.forEach((_, idx) => {
        const t = buckets.total.daily[idx];
        t.count = buckets.mainSite.daily[idx].count + buckets.sisterSite.daily[idx].count;
        for (let hr = 0; hr < 24; hr++) {
          t.hourly[hr] = buckets.mainSite.daily[idx].hourly[hr] + buckets.sisterSite.daily[idx].hourly[hr];
        }
      });
    }

    buckets.days = days;
    buckets.rawHits = hits;
    return buckets;
  }

  function getScopeBucket(scope = state.scope) {
    if (!state.buckets) return null;
    if (scope === 'all') return state.buckets.total;
    if (scope.startsWith('era:')) return state.buckets.eraRollups[scope.slice(4)] || null;
    if (state.buckets[scope]) return state.buckets[scope];
    if (state.buckets.subs[scope]) return state.buckets.subs[scope];
    return state.buckets.total;
  }

  function getScopeLabel(scope = state.scope) {
    if (SCOPE_LABELS[scope]) return SCOPE_LABELS[scope];
    return scope;
  }

  function computeHalfDelta(dailyArr) {
    if (!dailyArr || dailyArr.length < 2) return null;
    const mid = Math.floor(dailyArr.length / 2);
    const first = dailyArr.slice(0, mid).reduce((s, x) => s + x.count, 0);
    const second = dailyArr.slice(mid).reduce((s, x) => s + x.count, 0);
    if (first === 0 && second === 0) return { pct: 0, text: '0%', cls: '' };
    if (first === 0 && second > 0) return { pct: 100, text: 'NEW', cls: 'up' };
    const pct = Math.round(((second - first) / first) * 100);
    return { pct, text: (pct >= 0 ? '+' : '') + pct + '%', cls: pct > 3 ? 'up' : pct < -3 ? 'down' : '' };
  }

  function getPeakDay(dailyArr) {
    if (!dailyArr || !dailyArr.length) return null;
    let best = dailyArr[0];
    for (const d of dailyArr) if (d.count > best.count) best = d;
    return best.count > 0 ? best : null;
  }

  /* =========================================================================
   * RENDER: OVERVIEW (KPIs, CLEAN TIMELINE, SITE SPLIT, SIGNALS)
   * ========================================================================= */
  function renderOverview() {
    const b = state.buckets;
    const active = getScopeBucket();

    if (!b || !active) return;

    $('#kpiTotalLabel').textContent = state.scope === 'all' ? 'TOTAL VISITS' : getScopeLabel().toUpperCase();
    $('#kpiTotalValue').textContent = fmtNum(active.count);
    const delta = computeHalfDelta(active.daily);
    const deltaEl = $('#kpiDelta');
    deltaEl.textContent = delta ? delta.text : '—';
    deltaEl.className = 'delta-badge ' + (delta ? delta.cls : '');

    const daysCount = Math.max(1, active.daily.length);
    const avg = active.count / daysCount;
    const peak = getPeakDay(active.daily);
    $('#kpiTotalSub').textContent = `${daysCount}d window · ${fmtNum(b.rawHits.length)} active paths`;
    $('#kpiVelocityValue').textContent = (avg >= 10 ? Math.round(avg) : avg.toFixed(1)) + ' / day';
    $('#kpiPeakTag').textContent = peak ? `PEAK ${fmtNum(peak.count)}` : 'PEAK';
    $('#kpiVelocitySub').textContent = peak ? `Best day: ${peak.day}` : 'No peak recorded yet';

    const locs = (state.scopedStats.locations || []).filter((l) => l.count > 0);
    $('#kpiCountriesValue').textContent = fmtNum(locs.length);
    if (locs.length) {
      const top = [...locs].sort((a, z) => z.count - a.count)[0];
      $('#kpiTopCountryTag').textContent = `${isoToFlag(top.id)} ${top.id}`;
      $('#kpiCountriesSub').textContent = `Top: ${top.name || top.id} (${fmtNum(top.count)})`;
    } else {
      $('#kpiTopCountryTag').textContent = 'TOP';
      $('#kpiCountriesSub').textContent = 'Loading geo stats…';
    }

    // Site Split
    const mainC = b.mainSite.count;
    const obsC = b.sisterSite.count;
    const totSplit = Math.max(1, mainC + obsC);
    $('#smMain').style.width = ((mainC / totSplit) * 100).toFixed(1) + '%';
    $('#smObs').style.width = ((obsC / totSplit) * 100).toFixed(1) + '%';
    $('#smMainVal').textContent = `${fmtNum(mainC)} (${fmtPct(mainC, totSplit)})`;
    $('#smObsVal').textContent = `${fmtNum(obsC)} (${fmtPct(obsC, totSplit)})`;

    // Top Sections list
    const sections = [
      { key: 'main',     label: 'Gateway Home (/)',          count: b.main.count,     cls: '' },
      { key: 'eras',     label: '6 Era Hubs (/<era>/)',      count: b.eras.count,     cls: 'fill-green' },
      { key: 'toolkit',  label: 'AI Toolkits (/toolkit/*)',  count: b.toolkit.count,  cls: '' },
      { key: 'atlas',    label: 'Map Atlas (/map-atlas/*)',  count: b.atlas.count,    cls: 'fill-cyan' },
      { key: 'downloads',label: 'Downloads (/downloads/)',   count: b.downloads.count,cls: 'fill-green' },
      { key: 'discords', label: 'Unreal Discords (/discords/)',count: b.discords.count, cls: 'fill-cyan' },
      { key: 'race',     label: '50 Caps, One Race',         count: b.race.count,     cls: '' },
      { key: 'ghost',    label: 'Ghost Coordinates',         count: b.ghost.count,    cls: '' },
      ...FEATURES.filter(f => !f.key.includes(':')).map(({ key, name }) => ({
        key, label: name, count: b[key].count, cls: 'fill-cyan',
      })),
      { key: 'bots',     label: 'Sister · Bot Observatory',  count: b.bots.count,     cls: 'fill-obs' },
      { key: 'sounds',   label: 'Sister · Audio Observatory',count: b.sounds.count,   cls: 'fill-obs' },
    ].sort((a, z) => z.count - a.count);

    const maxSec = Math.max(1, sections[0].count);
    $('#topSectionsList').innerHTML = sections
      .map(
        (s) => `<div class="bar-row is-clickable" data-pick-scope="${s.key}">
          <div class="bar-fill ${s.cls}" style="width:${((s.count / maxSec) * 100).toFixed(1)}%"></div>
          <div class="bar-label"><span class="name">${esc(s.label)}</span></div>
          <div class="bar-val">${fmtNum(s.count)} <small>${fmtPct(s.count, totSplit)}</small></div>
        </div>`
      )
      .join('');

    $$('#topSectionsList [data-pick-scope]').forEach((row) =>
      row.addEventListener('click', () => setScope(row.dataset.pickScope))
    );

    renderTimeline();
    renderSignals();
  }

  function renderTimeline() {
    const svg = $('#timelineSvg');
    const empty = $('#chartEmpty');
    const legendEl = $('#chartLegend');
    const b = state.buckets;
    if (!b || !b.days.length) {
      svg.innerHTML = '';
      empty.style.display = 'flex';
      empty.textContent = 'No visit data for this window.';
      return;
    }
    empty.style.display = 'none';

    let seriesList = [];
    if (state.scope !== 'all') {
      const sb = getScopeBucket();
      seriesList = [{ label: getScopeLabel(), color: '#f4b740', daily: sb.daily }];
    } else if (state.chartSplit === 'total') {
      seriesList = [{ label: 'Total Tracked', color: '#f4b740', daily: b.total.daily }];
    } else if (state.chartSplit === 'eras') {
      seriesList = ERAS.map((e) => ({
        label: e.name,
        color: e.color,
        daily: b.eraRollups[e.id].daily,
      }));
    } else {
      seriesList = [
        { label: 'Total', color: '#eef1f7', daily: b.total.daily },
        { label: 'bustacell.github.io', color: '#f4b740', daily: b.mainSite.daily },
        { label: 'Sister Observatory', color: '#ff8c38', daily: b.sisterSite.daily },
      ];
    }

    const labels = b.days;
    const isCumul = state.chartGran === 'cumulative';
    const computed = seriesList.map((s) => {
      let acc = 0;
      const vals = s.daily.map((d) => {
        acc += d.count;
        return isCumul ? acc : d.count;
      });
      return { ...s, vals };
    });

    legendEl.innerHTML = computed
      .map((s) => {
        const sum = s.daily.reduce((a, x) => a + x.count, 0);
        return `<span class="legend-item"><i class="legend-swatch" style="background:${s.color}"></i>${esc(s.label)} <b>${fmtNum(sum)}</b></span>`;
      })
      .join('');

    const W = 1000, H = 280, padL = 44, padR = 14, padT = 16, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxV = Math.max(1, ...computed.flatMap((s) => s.vals));
    const n = labels.length;
    const xAt = (i) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const yAt = (v) => padT + plotH - (v / maxV) * plotH;

    let parts = [];
    for (let g = 0; g <= 4; g++) {
      const y = padT + (plotH * g) / 4;
      const val = Math.round(maxV * (1 - g / 4));
      parts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.06)"/>`);
      parts.push(`<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#738099" font-family="JetBrains Mono" font-size="10">${val}</text>`);
    }

    const step = Math.max(1, Math.ceil(n / 7));
    for (let i = 0; i < n; i += step) {
      parts.push(`<text x="${xAt(i)}" y="${H - 8}" text-anchor="middle" fill="#738099" font-family="JetBrains Mono" font-size="10">${labels[i].slice(5)}</text>`);
    }

    computed.forEach((s, idx) => {
      const pts = s.vals.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
      if (idx === 0 && computed.length <= 3) {
        const area = `M ${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} L ${pts.replace(/ /g, ' L ')} L ${xAt(n - 1).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
        parts.push(`<path d="${area}" fill="${s.color}" fill-opacity="0.08"/>`);
      }
      parts.push(`<polyline fill="none" stroke="${s.color}" stroke-width="${idx === 0 ? 2.4 : 1.9}" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/>`);
    });

    parts.push(`<line id="chartHoverRule" x1="-10" y1="${padT}" x2="-10" y2="${padT + plotH}" stroke="rgba(255,255,255,0.22)" stroke-dasharray="3 3" visibility="hidden"/>`);
    svg.innerHTML = parts.join('');

    const stage = $('#chartStage');
    const tip = $('#chartTooltip');
    const rule = $('#chartHoverRule', svg);
    stage.onmousemove = (ev) => {
      const r = stage.getBoundingClientRect();
      const relX = ((ev.clientX - r.left) / r.width) * W;
      const idx = Math.max(0, Math.min(n - 1, Math.round(((relX - padL) / plotW) * Math.max(1, n - 1))));
      const cx = xAt(idx);
      rule.setAttribute('x1', cx);
      rule.setAttribute('x2', cx);
      rule.setAttribute('visibility', 'visible');

      tip.innerHTML = `<div class="tt-date">${labels[idx]}</div>` +
        computed.map((s) => `<div class="tt-row"><span class="tt-k"><i class="tt-dot" style="background:${s.color}"></i>${esc(s.label)}</span><b>${fmtNum(s.vals[idx])}</b></div>`).join('');
      tip.hidden = false;
      const tipLeft = ev.clientX - r.left + 14;
      tip.style.left = (tipLeft + 170 > r.width ? Math.max(8, ev.clientX - r.left - 175) : tipLeft) + 'px';
      tip.style.top = '12px';
    };
    stage.onmouseleave = () => {
      tip.hidden = true;
      rule.setAttribute('visibility', 'hidden');
    };
  }

  function renderSignals() {
    const el = $('#signalsList');
    const signals = [];
    const b = state.buckets;

    if (b) {
      const eraScores = ERAS.map((e) => ({
        name: e.name,
        total: b.eraRollups[e.id].count,
        delta: computeHalfDelta(b.eraRollups[e.id].daily),
      })).sort((a, z) => z.total - a.total);

      if (eraScores[0].total > 0) {
        signals.push({
          ico: '🏆',
          title: `Top Unreal Era: ${eraScores[0].name} (${fmtNum(eraScores[0].total)} hits)`,
          body: `Across Hub, Toolkit, Map Atlas & Observatory. Runner-up: ${eraScores[1].name} (${fmtNum(eraScores[1].total)}).`,
        });
      }

      const fastest = [...eraScores].filter((x) => x.delta && x.total > 0).sort((a, z) => z.delta.pct - a.delta.pct)[0];
      if (fastest && fastest.delta.pct !== 0) {
        signals.push({
          ico: fastest.delta.pct > 0 ? '📈' : '📉',
          title: `Fastest Momentum: ${fastest.name} (${fastest.delta.text})`,
          body: 'Comparing second half vs first half of the active date window.',
        });
      }

      const locs = (state.scopedStats.locations || []).filter((l) => l.count > 0);
      if (locs.length) {
        const top = [...locs].sort((a, z) => z.count - a.count)[0];
        const totL = locs.reduce((s, x) => s + x.count, 0);
        signals.push({
          ico: '🌍',
          title: `Global Reach: ${locs.length} countries`,
          body: `Led by ${isoToFlag(top.id)} ${top.name || top.id} (${fmtPct(top.count, totL)} of geo-located visits).`,
        });
      }
    }

    if (state.github) {
      const totDls = ERA_IDS.reduce((s, k) => s + (state.github[k]?.totalDownloads || 0), 0);
      const totStars = ERA_IDS.reduce((s, k) => s + (state.github[k]?.repo?.stargazers_count || 0), 0);
      signals.push({
        ico: '📦',
        title: `${fmtNum(totDls)} Toolkit ZIP Downloads · ★ ${fmtNum(totStars)} Stars`,
        body: 'Combined across all 6 MIT open-source Unreal AI Toolkit repositories.',
      });
    }

    el.innerHTML = signals.length
      ? signals
          .map(
            (s) => `<div class="signal-card">
              <div class="signal-ico">${s.ico}</div>
              <div class="signal-body"><strong>${esc(s.title)}</strong><p>${esc(s.body)}</p></div>
            </div>`
          )
          .join('')
      : '<p class="empty-msg">Signals compute automatically once data loads.</p>';
  }

  /* =========================================================================
   * RENDER: 6-ERA MATRIX VIEW
   * ========================================================================= */
  function sparkSvg(daily, color) {
    if (!daily || daily.length < 2) return '';
    const max = Math.max(1, ...daily.map((d) => d.count));
    const W = 68, H = 20;
    const pts = daily.map((d, i) => `${((i / (daily.length - 1)) * W).toFixed(1)},${(H - (d.count / max) * (H - 4) - 2).toFixed(1)}`).join(' ');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="vertical-align:middle;"><polyline fill="none" stroke="${color}" stroke-width="1.6" points="${pts}"/></svg>`;
  }

  function renderEraMatrix() {
    const bodyEl = $('#eraMatrixBody');
    const otherEl = $('#otherPagesGrid');
    const b = state.buckets;
    if (!b) return;

    const grandEraSum = ERA_IDS.reduce((s, id) => s + b.eraRollups[id].count, 0);
    $('#eraMatrixTotal').textContent = `${fmtNum(grandEraSum)} era-attributed visits`;

    bodyEl.innerHTML = ERAS.map((e) => {
      const hubC = b.subs[`eras:${e.id}`]?.count || 0;
      const tkC = b.subs[`toolkit:${e.id}`]?.count || 0;
      const atC = b.subs[`atlas:${e.id}`]?.count || 0;
      const obsC = (b.subs[`bots:${e.id}`]?.count || 0) + (b.subs[`sounds:${e.id}`]?.count || 0);
      const roll = b.eraRollups[e.id];
      const delta = computeHalfDelta(roll.daily);
      const gh = state.github?.[e.id];
      const ghDls = gh ? fmtNum(gh.totalDownloads) : '—';
      const ghStars = gh ? `★ ${fmtNum(gh.repo?.stargazers_count || 0)}` : '';
      const active = state.scope === `era:${e.id}`;

      return `<tr class="${active ? 'is-active' : ''}" data-row-scope="era:${e.id}">
        <td>
          <div class="era-cell-name">
            <span class="era-dot" style="background:${e.color}"></span>
            <strong>${e.name}</strong>
            <span>${e.year}</span>
          </div>
        </td>
        <td class="num"><button type="button" class="cell-btn" data-cell-scope="eras:${e.id}">${fmtNum(hubC)}</button></td>
        <td class="num"><button type="button" class="cell-btn" data-cell-scope="toolkit:${e.id}">${fmtNum(tkC)}</button></td>
        <td class="num"><button type="button" class="cell-btn" data-cell-scope="atlas:${e.id}">${fmtNum(atC)}</button></td>
        <td class="num">${fmtNum(obsC)}</td>
        <td class="num">
          <span class="cell-strong">${fmtNum(roll.count)}</span>
          <span class="cell-sub">${fmtPct(roll.count, Math.max(1, grandEraSum))}</span>
        </td>
        <td class="num">
          ${sparkSvg(roll.daily, e.color)}
          <span class="delta-badge ${delta?.cls || ''}" style="margin-left:6px;">${delta?.text || '—'}</span>
        </td>
        <td class="num">
          <span class="cell-strong">${ghDls}</span>
          <span class="cell-sub">${ghStars}</span>
        </td>
      </tr>`;
    }).join('');

    $$('[data-row-scope]', bodyEl).forEach((tr) =>
      tr.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-cell-scope]')) return;
        const sc = tr.dataset.rowScope;
        setScope(state.scope === sc ? 'all' : sc);
      })
    );
    $$('[data-cell-scope]', bodyEl).forEach((btn) =>
      btn.addEventListener('click', () => setScope(btn.dataset.cellScope))
    );

    const others = [
      { scope: 'main',        kicker: '/',                  title: 'Gateway Home',      count: b.main.count },
      { scope: 'toolkit:hub', kicker: '/toolkit/',          title: 'AI Toolkits Hub',   count: b.subs['toolkit:hub']?.count || 0 },
      { scope: 'atlas:hub',   kicker: '/map-atlas/',        title: '433-Map Atlas Hub', count: b.subs['atlas:hub']?.count || 0 },
      ...FEATURES.map(({ key, path, name }) => ({
        scope: key, kicker: path, title: name, count: getScopeBucket(key).count,
      })),
      { scope: 'downloads',   kicker: '/downloads/',        title: 'Downloads',         count: b.downloads.count },
      { scope: 'discords',    kicker: '/discords/',         title: 'Unreal Discords',   count: b.discords.count },
      { scope: 'race',        kicker: '/50-caps-one-race/', title: '50 Caps, One Race', count: b.race.count },
      { scope: 'ghost',       kicker: '/ghost-coordinates/',title: 'Ghost Coordinates', count: b.ghost.count },
      { scope: 'youtube',     kicker: '/youtube/',          title: 'YouTube Stats',     count: b.youtube.count },
      { scope: 'insights',    kicker: '/insights/',         title: 'Insights',          count: b.insights.count },
      { scope: 'bots',        kicker: 'obs /bots/*',        title: 'Bot Observatory',   count: b.bots.count },
      { scope: 'sounds',      kicker: 'obs /sounds/*',      title: 'Audio Observatory', count: b.sounds.count },
    ];
    otherEl.innerHTML = others
      .map(
        (o) => `<button type="button" class="other-card${state.scope === o.scope ? ' is-active' : ''}" data-other-scope="${o.scope}">
          <span>${esc(o.kicker)}</span>
          <strong>${esc(o.title)}</strong>
          <b>${fmtNum(o.count)}</b>
        </button>`
      )
      .join('');
    $$('[data-other-scope]', otherEl).forEach((btn) =>
      btn.addEventListener('click', () => setScope(state.scope === btn.dataset.otherScope ? 'all' : btn.dataset.otherScope))
    );
  }

  /* =========================================================================
   * RENDER: AUDIENCE & GEO (WORLD MAP, HEATMAP, TECH PROFILE)
   * ========================================================================= */
  function renderWorldMap(locations) {
    const svg = $('#worldSvg');
    const world = window.WORLD_COUNTRIES || {};
    const counts = new Map();
    let maxV = 0;
    (locations || []).forEach((l) => {
      const code = String(l.id || '').toUpperCase();
      if (!code) return;
      counts.set(code, (counts.get(code) || 0) + (l.count || 0));
      if (counts.get(code) > maxV) maxV = counts.get(code);
    });
    $('#mapMaxLabel').textContent = maxV > 0 ? fmtNum(maxV) : 'Max';

    const ramp = ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'];
    const colorFor = (v) => {
      if (!v || !maxV) return '#141c2c';
      const t = Math.pow(v / maxV, 0.45);
      if (t < 0.35) return ramp[1];
      if (t < 0.72) return ramp[2];
      return ramp[3];
    };

    svg.innerHTML = Object.entries(world)
      .map(([iso, info]) => {
        const c = counts.get(iso) || 0;
        const cls = (c > 0 ? 'has-visits' : '') + (state.selectedCountry === iso ? ' selected' : '');
        return `<path d="${info.d}" data-iso="${iso}" class="${cls}" style="fill:${colorFor(c)}"/>`;
      })
      .join('');

    const stage = $('#mapStage');
    const tip = $('#mapTooltip');
    $$('path', svg).forEach((p) => {
      p.addEventListener('mousemove', (ev) => {
        const iso = p.dataset.iso;
        const info = world[iso];
        const c = counts.get(iso) || 0;
        const r = stage.getBoundingClientRect();
        tip.innerHTML = `${isoToFlag(iso)} <strong>${esc(info?.n || iso)}</strong> · ${fmtNum(c)} visits`;
        tip.hidden = false;
        tip.style.left = Math.min(r.width - 170, Math.max(8, ev.clientX - r.left + 12)) + 'px';
        tip.style.top = Math.max(8, ev.clientY - r.top - 32) + 'px';
      });
      p.addEventListener('mouseleave', () => { tip.hidden = true; });
      p.addEventListener('click', () => {
        const iso = p.dataset.iso;
        if ((counts.get(iso) || 0) > 0) loadCountryRegions(iso);
      });
    });
  }

  async function loadCountryRegions(iso) {
    state.selectedCountry = iso;
    renderWorldMap(state.scopedStats.locations || []);
    const world = window.WORLD_COUNTRIES || {};
    const drawer = $('#regionDrawer');
    $('#regionDrawerTitle').textContent = `${isoToFlag(iso)} ${world[iso]?.n || iso} — Regions`;
    $('#regionList').innerHTML = '<p class="empty-msg">Loading regions…</p>';
    drawer.hidden = false;

    try {
      const { start, end } = state.rangeWindow;
      const params = { start, end, limit: 25 };
      if (state.scope !== 'all') {
        const ids = getScopeBucket()?.pathIds || [];
        if (ids.length) params.include_paths = ids;
      }
      const res = await gcFetch('/stats/locations/' + encodeURIComponent(iso), params);
      const list = (res.stats || []).filter((x) => x.count > 0);
      if (!list.length) {
        $('#regionList').innerHTML = '<p class="empty-msg">No regional breakdown recorded.</p>';
        return;
      }
      const max = list[0].count || 1;
      $('#regionList').innerHTML = list
        .slice(0, 12)
        .map(
          (r) => `<div class="bar-row">
            <div class="bar-fill fill-cyan" style="width:${((r.count / max) * 100).toFixed(1)}%"></div>
            <div class="bar-label"><span class="name">${esc(r.name || r.id || 'Unknown')}</span></div>
            <div class="bar-val">${fmtNum(r.count)}</div>
          </div>`
        )
        .join('');
    } catch {
      $('#regionList').innerHTML = '<p class="empty-msg">Could not load regions.</p>';
    }
  }

  function renderGeo() {
    const locs = (state.scopedStats.locations || []).filter((l) => l.count > 0).sort((a, z) => z.count - a.count);
    renderWorldMap(locs);

    const world = window.WORLD_COUNTRIES || {};
    const conts = new Map();
    locs.forEach((l) => {
      const c = world[String(l.id || '').toUpperCase()]?.c || 'Other';
      conts.set(c, (conts.get(c) || 0) + l.count);
    });
    const tot = locs.reduce((s, x) => s + x.count, 0) || 1;
    $('#continentPills').innerHTML = [...conts.entries()]
      .sort((a, z) => z[1] - a[1])
      .map(([c, v]) => `<span class="cont-pill">${esc(c)}<strong>${fmtPct(v, tot)}</strong></span>`)
      .join('');

    const q = state.countrySearch.trim().toLowerCase();
    const filtered = q
      ? locs.filter((l) => `${l.name || ''} ${l.id || ''}`.toLowerCase().includes(q))
      : locs;
    $('#countryTotalBadge').textContent = `${locs.length} countries`;

    const max = filtered[0]?.count || 1;
    $('#countryList').innerHTML = filtered.length
      ? filtered
          .map(
            (l) => `<div class="bar-row is-clickable" data-iso-row="${esc(l.id)}">
              <div class="bar-fill" style="width:${((l.count / max) * 100).toFixed(1)}%"></div>
              <div class="bar-label"><span class="name">${isoToFlag(l.id)} ${esc(l.name || l.id)}</span></div>
              <div class="bar-val">${fmtNum(l.count)} <small>${fmtPct(l.count, tot)}</small></div>
            </div>`
          )
          .join('')
      : '<p class="empty-msg">No matching countries.</p>';

    $$('[data-iso-row]').forEach((el) =>
      el.addEventListener('click', () => loadCountryRegions(el.dataset.isoRow))
    );
  }

  function renderHeatmap() {
    const wrap = $('#heatmapWrap');
    const active = getScopeBucket();
    if (!active || !active.daily.length) return;

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const grid = Array.from({ length: 7 }, () => new Array(24).fill(0));
    const tzOff = state.tzMode === 'local' ? -new Date().getTimezoneOffset() / 60 : 0;

    active.daily.forEach((d) => {
      const base = new Date(d.day + 'T00:00:00Z');
      for (let h = 0; h < 24; h++) {
        const v = d.hourly[h] || 0;
        if (!v) continue;
        const dt = new Date(base.getTime() + (h + tzOff) * 3600000);
        const dow = (dt.getUTCDay() + 6) % 7;
        const hr = dt.getUTCHours();
        grid[dow][hr] += v;
      }
    });

    const max = Math.max(1, ...grid.flat());
    let html = '<div class="hm-grid"><span></span>';
    for (let h = 0; h < 24; h++) html += `<span class="hm-hr">${h % 3 === 0 ? String(h).padStart(2, '0') : ''}</span>`;
    let bestD = 0, bestH = 0, bestV = -1, wknd = 0, wkdy = 0;
    const hourSums = new Array(24).fill(0);

    for (let d = 0; d < 7; d++) {
      html += `<span class="hm-day">${days[d]}</span>`;
      for (let h = 0; h < 24; h++) {
        const v = grid[d][h];
        hourSums[h] += v;
        if (d >= 5) wknd += v; else wkdy += v;
        if (v > bestV) { bestV = v; bestD = d; bestH = h; }
        const alpha = v ? (0.14 + 0.86 * (v / max)).toFixed(2) : 0;
        const bg = v ? `rgba(244, 183, 64, ${alpha})` : 'rgba(255,255,255,0.04)';
        html += `<div class="hm-cell" style="background:${bg}" title="${days[d]} ${String(h).padStart(2, '0')}:00 — ${v} visits"></div>`;
      }
    }
    html += '</div>';
    wrap.innerHTML = html;

    $('#insPeakWindow').textContent = bestV > 0 ? `${days[bestD]} ${String(bestH).padStart(2, '0')}:00` : '—';
    const totW = wkdy + wknd;
    $('#insWeekSplit').textContent = totW ? `${fmtPct(wkdy, totW)} / ${fmtPct(wknd, totW)}` : '—';
    let minH = 0;
    for (let h = 1; h < 24; h++) if (hourSums[h] < hourSums[minH]) minH = h;
    $('#insQuietWindow').textContent = `${String(minH).padStart(2, '0')}:00–${String((minH + 2) % 24).padStart(2, '0')}:00`;
  }

  function renderTech() {
    const sizes = state.scopedStats.sizes || [];
    const sTot = sizes.reduce((s, x) => s + (x.count || 0), 0);
    const sumBy = (kw) => sizes.filter((x) => String(x.id || x.name || '').toLowerCase().includes(kw)).reduce((s, x) => s + (x.count || 0), 0);
    const desk = sumBy('desktop');
    const mob = sumBy('phone') + sumBy('mobile');
    const tab = sumBy('tablet');
    const oth = Math.max(0, sTot - desk - mob - tab);
    $('#devDesktop').textContent = sTot ? fmtPct(desk, sTot) : '—';
    $('#devMobile').textContent = sTot ? fmtPct(mob, sTot) : '—';
    $('#devTablet').textContent = sTot ? fmtPct(tab, sTot) : '—';
    $('#devOther').textContent = sTot ? fmtPct(oth, sTot) : '—';

    const list = (state.scopedStats[state.techTab] || []).filter((x) => x.count > 0).sort((a, z) => z.count - a.count);
    const tot = list.reduce((s, x) => s + x.count, 0) || 1;
    const max = list[0]?.count || 1;
    $('#techList').innerHTML = list.length
      ? list
          .slice(0, 10)
          .map(
            (x) => `<div class="bar-row">
              <div class="bar-fill fill-cyan" style="width:${((x.count / max) * 100).toFixed(1)}%"></div>
              <div class="bar-label"><span class="name">${esc(x.name || x.id || 'Unknown')}</span></div>
              <div class="bar-val">${fmtNum(x.count)} <small>${fmtPct(x.count, tot)}</small></div>
            </div>`
          )
          .join('')
      : '<p class="empty-msg">No tech breakdown recorded yet.</p>';
  }

  /* =========================================================================
   * RENDER: RELEASES, REFERRERS & YOUTUBE
   * ========================================================================= */
  function classifyChannel(ref) {
    const s = String(ref || '').toLowerCase();
    if (!s || s === 'direct') return 'Direct';
    if (s.includes('bustacell.github.io') || s.includes('unreal-observatory.github.io')) return 'Internal';
    if (s.includes('google.') || s.includes('bing.') || s.includes('duckduckgo') || s.includes('ecosia') || s.includes('yahoo.')) return 'Search';
    if (s.includes('youtube.') || s.includes('youtu.be')) return 'YouTube';
    if (s.includes('reddit.') || s.includes('t.co') || s.includes('x.com') || s.includes('discord') || s.includes('facebook') || s.includes('linkedin')) return 'Social / Community';
    if (s.includes('github.')) return 'GitHub';
    return 'Referral';
  }

  function renderReferrers() {
    const refs = (state.scopedStats.toprefs || []).filter((r) => r.count > 0).sort((a, z) => z.count - a.count);
    const tot = refs.reduce((s, x) => s + x.count, 0) || 1;

    const chanMap = new Map();
    refs.forEach((r) => {
      const ch = classifyChannel(r.name);
      chanMap.set(ch, (chanMap.get(ch) || 0) + r.count);
    });
    const channels = [...chanMap.entries()].sort((a, z) => z[1] - a[1]);
    $('#channelChips').innerHTML = channels
      .map(([c, v]) => `<span class="ch-chip">${esc(c)}<strong>${fmtPct(v, tot)}</strong></span>`)
      .join('');

    const rows = state.refTab === 'channels'
      ? channels.map(([name, count]) => ({ name, count }))
      : refs.slice(0, 14).map((r) => ({ name: r.name || 'Direct / none', count: r.count }));

    const max = rows[0]?.count || 1;
    $('#referrerList').innerHTML = rows.length
      ? rows
          .map(
            (r) => `<div class="bar-row">
              <div class="bar-fill fill-green" style="width:${((r.count / max) * 100).toFixed(1)}%"></div>
              <div class="bar-label"><span class="name">${esc(r.name)}</span></div>
              <div class="bar-val">${fmtNum(r.count)} <small>${fmtPct(r.count, tot)}</small></div>
            </div>`
          )
          .join('')
      : '<p class="empty-msg">No referrer records in this window.</p>';
  }

  async function loadGithub(liveFetch = false) {
    // Prefer cached ../data/releases.json on initial load (zero api.github.com hits), live fetch only on explicit refresh
    try {
      if (!liveFetch) {
        const res = await fetch('../data/releases.json', { cache: 'no-cache' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.repos) {
            const out = {};
            for (const id of ERA_IDS) {
              const m = data.repos[id];
              if (!m) continue;
              const rels = (m.releases || []).map((r) => ({
                repoKey: id,
                tag: r.tag_name,
                date: r.published_at,
                downloads: (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0),
                url: r.html_url,
              }));
              out[id] = {
                slug: m.slug || GH_REPOS[id],
                repo: m.repo || { stargazers_count: 0, forks_count: 0 },
                releases: rels,
                totalDownloads: m.totalDownloads || rels.reduce((s, r) => s + r.downloads, 0),
              };
            }
            state.github = out;
            renderGithub();
            renderEraMatrix();
            renderSignals();
            return;
          }
        }
      }

      const headers = { Accept: 'application/vnd.github+json' };
      const results = await Promise.all(
        ERA_IDS.map(async (id) => {
          const slug = GH_REPOS[id];
          const [rr, rl] = await Promise.all([
            fetch(`https://api.github.com/repos/${slug}`, { headers }),
            fetch(`https://api.github.com/repos/${slug}/releases?per_page=50`, { headers }),
          ]);
          if (!rr.ok) return [id, state.github?.[id] || null];
          const repo = await rr.json();
          const releases = rl.ok ? await rl.json() : [];
          const rels = releases
            .filter((r) => !r.draft)
            .map((r) => ({
              repoKey: id,
              tag: r.tag_name,
              date: r.published_at,
              downloads: (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0),
              url: r.html_url,
            }));
          return [
            id,
            {
              slug,
              repo: { stargazers_count: repo.stargazers_count || 0, forks_count: repo.forks_count || 0 },
              releases: rels,
              totalDownloads: rels.reduce((s, r) => s + r.downloads, 0),
            },
          ];
        })
      );
      state.github = Object.fromEntries(results.filter(([, v]) => v));
      renderGithub();
      renderEraMatrix();
      renderSignals();
    } catch {
      // Keep whatever cached telemetry is loaded
    }
  }

  async function loadTraffic() {
    try {
      const res = await fetch('../data/traffic.json', { cache: 'no-cache' });
      if (!res.ok) return;
      state.traffic = await res.json();
      renderTraffic();
    } catch {
      // traffic cache optional
    }
  }

  function renderTraffic() {
    const t = state.traffic?.repos;
    if (!t) return;
    const keys = state.ghRepoTab === 'all' ? ERA_IDS : [state.ghRepoTab];
    const cutoff = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
    let total = 0, uniq = 0, last14 = 0, from = '';
    const rows = [];
    for (const k of keys) {
      const days = t[k]?.clones || [];
      const c = days.reduce((s, d) => s + d.c, 0);
      total += c;
      uniq += days.reduce((s, d) => s + d.u, 0);
      last14 += days.filter((d) => d.t >= cutoff).reduce((s, d) => s + d.c, 0);
      if (days[0] && (!from || days[0].t < from)) from = days[0].t;
      rows.push({ key: k, count: c, uniques: days.reduce((s, d) => s + d.u, 0) });
    }
    $('#ghClones').textContent = fmtNum(total);
    $('#ghClonesUniq').textContent = fmtNum(uniq);
    $('#ghClones14').textContent = fmtNum(last14);
    $('#ghClonesFrom').textContent = from || '—';
    rows.sort((a, z) => z.count - a.count);
    const max = Math.max(1, ...rows.map((r) => r.count));
    $('#ghCloneList').innerHTML = rows
      .map(
        (r) => `<div class="bar-row">
          <div class="bar-fill fill-green" style="width:${((r.count / max) * 100).toFixed(1)}%"></div>
          <div class="bar-label"><span class="name"><strong>${esc(r.key.toUpperCase())}</strong> · git clones</span></div>
          <div class="bar-val">${fmtNum(r.count)} <small>${fmtNum(r.uniques)} uniq/day</small></div>
        </div>`
      )
      .join('');
  }

  function renderGithub() {
    if (!state.github) return;
    renderTraffic();
    const keys = state.ghRepoTab === 'all' ? ERA_IDS : [state.ghRepoTab];
    const items = keys.map((k) => state.github[k]).filter(Boolean);
    const stars = items.reduce((s, x) => s + (x.repo?.stargazers_count || 0), 0);
    const forks = items.reduce((s, x) => s + (x.repo?.forks_count || 0), 0);
    const totalDl = items.reduce((s, x) => s + (x.totalDownloads || 0), 0);

    // Overview KPI
    const allStars = ERA_IDS.reduce((s, k) => s + (state.github[k]?.repo?.stargazers_count || 0), 0);
    const allDls = ERA_IDS.reduce((s, k) => s + (state.github[k]?.totalDownloads || 0), 0);
    $('#kpiDownloadsValue').textContent = fmtNum(allDls);
    $('#kpiStarsTag').textContent = `★ ${fmtNum(allStars)}`;

    $('#ghStars').textContent = fmtNum(stars);
    $('#ghForks').textContent = fmtNum(forks);
    $('#ghTotalDl').textContent = fmtNum(totalDl);

    const visits = state.buckets ? (state.buckets.main.count + state.buckets.toolkit.count + state.buckets.eras.count) : 0;
    $('#ghConvRate').textContent = visits > 0 ? ((totalDl / visits) * 100).toFixed(1) + '%' : '—';

    const rels = items
      .flatMap((x) => x.releases || [])
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 18);
    const maxDl = Math.max(1, ...rels.map((r) => r.downloads));

    $('#ghReleaseList').innerHTML = rels.length
      ? rels
          .map(
            (r) => `<div class="bar-row">
              <div class="bar-fill" style="width:${((r.downloads / maxDl) * 100).toFixed(1)}%"></div>
              <div class="bar-label">
                <a class="name" href="${esc(r.url)}" target="_blank" rel="noopener"><strong>${esc(r.repoKey.toUpperCase())}</strong> · ${esc(r.tag)} ↗</a>
                <span class="sub">${esc((r.date || '').slice(0, 10))}</span>
              </div>
              <div class="bar-val">${fmtNum(r.downloads)} <small>DLs</small></div>
            </div>`
          )
          .join('')
      : '<p class="empty-msg">No releases found.</p>';
  }

  async function loadYoutube() {
    try {
      const res = await fetch('../youtube/data/stats.json', { cache: 'no-cache' });
      if (!res.ok) return;
      state.youtube = await res.json();
      const ch = state.youtube?.channel;
      if (!ch) return;
      const upd = state.youtube.meta?.updatedAt ? state.youtube.meta.updatedAt.slice(0, 10) : '—';
      $('#ytSummaryGrid').innerHTML = `
        <div class="mini-stat"><span>Subscribers</span><strong>${fmtNum(ch.subscribers)}</strong></div>
        <div class="mini-stat"><span>Total Views</span><strong>${fmtNum(ch.totalViews)}</strong></div>
        <div class="mini-stat"><span>Videos Published</span><strong>${fmtNum(ch.videoCount)}</strong></div>
        <div class="mini-stat"><span>Snapshot Date</span><strong>${esc(upd)}</strong></div>
      `;
    } catch {
      $('#ytSummaryGrid').innerHTML = '<p class="empty-msg">YouTube snapshot unavailable.</p>';
    }
  }

  /* =========================================================================
   * RENDER: SITE AUDIT & RAW PATHS
   * ========================================================================= */
  function auditLabel(r) {
    if (r.ok) return 'OK · GC' + (r.expectNoIndex ? ' + NOINDEX' : '') + (r.feedOk ? ' + RSS' : '');
    const issues = [];
    if (!r.status) issues.push('network');
    else if (r.status < 200 || r.status >= 300) issues.push('HTTP ' + r.status);
    else {
      if (r.expectTracked && !r.hasGc) issues.push('GC');
      if (r.expectNoIndex && !r.hasNoIdx) issues.push('NOINDEX');
    }
    if (r.feedOk === false) issues.push('RSS');
    return 'CHECK ' + issues.join(' + ');
  }

  async function runSiteAudit() {
    const listEl = $('#auditList');
    const badge = $('#auditSummaryBadge');
    const navBadge = $('#navAuditBadge');
    badge.textContent = 'Scanning…';

    // Probe gc.zgo.at reachability
    const adEl = $('#adblockStatus');
    try {
      await fetch('https://gc.zgo.at/count.js', { mode: 'no-cors' });
      adEl.innerHTML = '✓ <code>gc.zgo.at/count.js</code> reachable (no adblocker blocking tracker).';
    } catch {
      adEl.innerHTML = '⚠ <code>gc.zgo.at/count.js</code> blocked in this browser (adblocker / offline).';
    }

    const results = [];
    for (const t of AUDIT_TARGETS) {
      let status = 0, html = '', feedOk = null;
      try {
        const res = await fetch(t.url, { cache: 'no-cache' });
        if (res.ok) html = await res.text();
        status = res.status;
      } catch { /* Still test RSS when the page is unreachable. */ }
      const hasGc = html.includes('bustacell.goatcounter.com/count');
      const hasNoIdx = /noindex/i.test(html);
      if (t.path === '/whats-new/') {
        // RSS readers don't run page analytics. Check the feed separately from route counts.
        try {
          const feed = await fetch(t.url + 'feed.xml', { cache: 'no-cache' });
          const xml = new DOMParser().parseFromString(await feed.text(), 'application/xml');
          feedOk = feed.ok && !xml.querySelector('parsererror') && !!xml.querySelector('rss > channel > item > link');
        } catch { feedOk = false; }
      }
      const ok = status >= 200 && status < 300 && (!t.expectTracked || hasGc) && (!t.expectNoIndex || hasNoIdx) && feedOk !== false;
      results.push({ ...t, ok, status, hasGc, hasNoIdx, feedOk });
    }
    state.auditResults = results;
    const pass = results.filter((r) => r.ok).length;
    const allOk = pass === results.length;
    badge.textContent = `${pass}/${results.length} PASS`;
    badge.className = 'audit-pill ' + (allOk ? 'ok' : 'warn');
    if (navBadge) {
      navBadge.textContent = `${pass}/${results.length}`;
      navBadge.className = 'ins-nav-badge ' + (allOk ? 'ok' : 'warn');
    }

    listEl.innerHTML = results
      .map(
        (r) => `<div class="audit-row">
          <div><a href="${esc(r.url)}"><strong>${esc(r.name)}</strong></a> <code>${esc(r.path)}</code></div>
          <span class="audit-status ${r.ok ? 'ok' : 'warn'}">${auditLabel(r)}</span>
        </div>`
      )
      .join('');
  }

  function renderRawPaths() {
    const raw = (state.buckets && state.buckets.rawHits) || [];
    $('#rawPathsCount').textContent = raw.length;
    const listEl = $('#rawPathsList');
    if (!raw.length) {
      listEl.innerHTML = '<p class="empty-msg">No raw paths returned for this range.</p>';
      return;
    }
    const sorted = [...raw].sort((a, b) => (b.count || 0) - (a.count || 0));
    const max = sorted[0].count || 1;
    listEl.innerHTML = sorted
      .map((h) => {
        const tag = h.event ? 'event' : (classifySubPath(h.path) || classifyPath(h.path));
        return `<div class="bar-row">
          <div class="bar-fill fill-cyan" style="width:${(((h.count || 0) / max) * 100).toFixed(1)}%"></div>
          <div class="bar-label">
            <span class="name"><code>${esc(h.path)}</code></span>
            <span class="sub">${esc(tag)}</span>
          </div>
          <div class="bar-val">${fmtNum(h.count)}</div>
        </div>`;
      })
      .join('');
  }

  /* =========================================================================
   * SYNC ORCHESTRATION & VIEW/SCOPE SWITCHING
   * ========================================================================= */
  async function loadScopedBreakdowns(seq) {
    if (!state.buckets) return;
    const { start, end } = state.rangeWindow;
    const params = { start, end, limit: 50 };
    if (state.scope !== 'all') {
      const ids = getScopeBucket()?.pathIds || [];
      if (!ids.length) {
        state.scopedStats = { locations: [], toprefs: [], browsers: [], systems: [], sizes: [], languages: [] };
        renderGeo();
        renderReferrers();
        renderTech();
        return;
      }
      params.include_paths = ids;
    }

    const out = { locations: [], toprefs: [], sizes: [], systems: [], browsers: [], languages: [] };
    state.scopedStats = out;
    for (const k of ['locations', 'toprefs', 'sizes', 'systems', 'browsers', 'languages']) {
      if (seq !== state.syncSeq) return;
      try {
        const res = await gcFetch('/stats/' + k, params);
        if (seq !== state.syncSeq) return;
        out[k] = res.stats || [];
        if (k === 'locations') { renderOverview(); renderGeo(); }
        else if (k === 'toprefs') renderReferrers();
        else if (k === 'sizes' || k === state.techTab) renderTech();
      } catch {
        out[k] = [];
      }
    }
  }

  async function syncAll(clearCache = false) {
    const seq = ++state.syncSeq;
    if (clearCache) state.cache.clear();
    state.rangeWindow = computeRangeWindow(state.range);
    $('#rangeReadout').textContent = `${state.rangeWindow.start.slice(0, 10)} → ${state.rangeWindow.end.slice(0, 10)}`;
    showNotice('');
    setStatus('live', 'SYNCING GOATCOUNTER…');

    try {
      const { start, end } = state.rangeWindow;
      const hitsParams = { start, end, limit: 100 };
      if (state.range !== '24h' && state.range !== '7d') hitsParams.daily = true;

      let hitsData;
      try {
        hitsData = await gcFetch('/stats/hits', hitsParams);
      } catch (e) {
        if (e.status === 404) hitsData = await gcFetch('/stats/hits', { end, limit: 100, daily: true });
        else throw e;
      }
      if (seq !== state.syncSeq) return;

      const totalData = await gcFetch('/stats/total', { start, end });
      if (seq !== state.syncSeq) return;

      state.buckets = buildBuckets(hitsData, totalData);
      renderOverview();
      renderEraMatrix();
      renderHeatmap();
      renderRawPaths();

      await loadScopedBreakdowns(seq);
      if (seq !== state.syncSeq) return;
      setStatus('live', 'LIVE · CONNECTED');
      $('#lastUpdated').textContent = 'Synced ' + new Date().toLocaleTimeString();
      renderOverview();
      renderEraMatrix();
    } catch (err) {
      if (seq !== state.syncSeq) return;
      setStatus('err', 'GOATCOUNTER OFFLINE');
      showNotice(`<strong>Could not reach GoatCounter API:</strong> ${esc(err.message)}. Allowlist <code>bustacell.goatcounter.com</code> if using a tracker blocker.`);
    }
  }

  function setView(nextView) {
    if (!VIEW_TITLES[nextView]) return;
    state.view = nextView;
    $('#viewHeading').textContent = VIEW_TITLES[nextView];
    $$('#viewNav .ins-nav-btn').forEach((b) => {
      const on = b.dataset.view === nextView;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $$('[data-view-pane]').forEach((p) => p.classList.toggle('is-active', p.dataset.viewPane === nextView));
  }

  function setScope(nextScope) {
    state.scope = nextScope;
    state.selectedCountry = null;
    $('#regionDrawer').hidden = true;
    const sel = $('#scopeSelect');
    if (sel) {
      // Add dynamic option if drilling into a specific sub-scope like toolkit:ut99
      if (![...sel.options].some((o) => o.value === nextScope)) {
        const opt = document.createElement('option');
        opt.value = nextScope;
        opt.textContent = `Scope: ${nextScope}`;
        sel.appendChild(opt);
      }
      sel.value = nextScope;
      sel.classList.toggle('is-scoped', nextScope !== 'all');
    }
    $('#btnClearScope').hidden = nextScope === 'all';
    $$('[data-scope-tag]').forEach((el) => { el.textContent = getScopeLabel().toUpperCase(); });

    renderOverview();
    renderEraMatrix();
    renderHeatmap();
    const seq = ++state.syncSeq;
    loadScopedBreakdowns(seq).then(() => {
      if (seq !== state.syncSeq) return;
      renderOverview();
      renderGeo();
      renderReferrers();
      renderTech();
    });
  }

  function wireEvents() {
    $$('#viewNav .ins-nav-btn').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
    $$('[data-jump-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.jumpView)));

    for (const { key, name, path } of FEATURES) {
      $('#featureScopes').append(new Option(`${name} (${path})`, key));
    }
    $('#scopeSelect').addEventListener('change', (e) => setScope(e.target.value));
    $('#btnClearScope').addEventListener('click', () => setScope('all'));

    $$('#rangeSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#rangeSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.range = b.dataset.range;
      syncAll(false);
    }));

    $$('#chartSplitSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#chartSplitSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.chartSplit = b.dataset.split;
      renderTimeline();
    }));

    $$('#chartGranSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#chartGranSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.chartGran = b.dataset.gran;
      renderTimeline();
    }));

    $$('#tzSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#tzSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.tzMode = b.dataset.tz;
      renderHeatmap();
    }));

    $$('#refTabSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#refTabSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.refTab = b.dataset.reftab;
      renderReferrers();
    }));

    $$('#techTabSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#techTabSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.techTab = b.dataset.tech;
      renderTech();
    }));

    $$('#ghRepoSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#ghRepoSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.ghRepoTab = b.dataset.ghrepo;
      renderGithub();
    }));

    $('#countryFilter').addEventListener('input', (e) => {
      state.countrySearch = e.target.value;
      renderGeo();
    });
    $('#btnCloseRegion').addEventListener('click', () => {
      state.selectedCountry = null;
      $('#regionDrawer').hidden = true;
      renderWorldMap(state.scopedStats.locations || []);
    });

    $('#btnRefresh').addEventListener('click', () => {
      syncAll(true);
      loadGithub(true);
      loadYoutube();
      runSiteAudit();
    });
    $('#btnReaudit').addEventListener('click', runSiteAudit);

    $('#btnExportJson').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        range: state.range,
        scope: state.scope,
        window: state.rangeWindow,
        totals: state.buckets ? {
          total: state.buckets.total.count,
          mainSite: state.buckets.mainSite.count,
          sisterSite: state.buckets.sisterSite.count,
          byEra: Object.fromEntries(ERA_IDS.map((id) => [id, state.buckets.eraRollups[id].count])),
          byFeature: Object.fromEntries(FEATURES.map(f => [f.path, getScopeBucket(f.key).count])),
        } : null,
        scopedStats: state.scopedStats,
        github: state.github,
        youtube: state.youtube?.channel || null,
        audit: state.auditResults,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `bustacell-insights-${state.range}-${state.scope.replace(/:/g, '-')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }

  wireEvents();
  renderWorldMap([]);
  loadGithub(false);
  loadTraffic();
  loadYoutube();
  runSiteAudit();
  syncAll(false);
})();
