/* bustacell YouTube Channel Telemetry (/youtube/)
 * Zero dependencies · Static JSON (YouTube Studio export + GitHub Actions daily snapshot) · Custom SVG charts
 */
(() => {
  'use strict';

  const DATA_URL = 'data/stats.json';
  const PAGE_SIZE = 18;

  const state = {
    repoData: null,        // loaded from data/stats.json
    importedData: null,    // optional in-browser preview from dropped Studio CSVs
    demo: false,
    demoData: null,
    range: 'all',          // '30d' | '90d' | '1y' | '3y' | 'all'
    metric: 'subsTotal',   // 'subsTotal' | 'views' | 'subsDelta' | 'watchHours'
    gran: 'auto',          // 'auto' | 'daily' | 'weekly' | 'monthly'
    yearlyMetric: 'views', // 'views' | 'subsDelta' | 'watchHours'
    videoType: 'all',      // 'all' | 'long' | 'short'
    videoSort: 'views',    // 'views' | 'newest' | 'subs'
    videoSearch: '',
    videoLimit: PAGE_SIZE,
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  function fmtNum(n) {
    if (n == null || Number.isNaN(n)) return '—';
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtCompact(n) {
    if (n == null || Number.isNaN(n)) return '—';
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1e6) return sign + (abs / 1e6).toFixed(abs >= 1e7 ? 1 : 2).replace(/\.0+$/, '') + 'M';
    if (abs >= 1e3) return sign + (abs / 1e3).toFixed(abs >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return sign + Math.round(abs).toString();
  }

  function fmtSigned(n) {
    if (n == null || Number.isNaN(n)) return '—';
    const r = Math.round(n);
    return (r > 0 ? '+' : '') + r.toLocaleString('en-US');
  }

  function fmtDuration(sec) {
    if (sec == null || !Number.isFinite(sec) || sec <= 0) return '';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function fmtDateShort(iso) {
    if (!iso) return '—';
    const d = new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function fmtMonth(ym) {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    const d = new Date(Date.UTC(y, m - 1, 1));
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });
  }

  function activeData() {
    if (state.demo) {
      if (!state.demoData) state.demoData = buildDemoData(state.repoData);
      return state.demoData;
    }
    return state.importedData || state.repoData;
  }

  function setStatus(mode, text) {
    const pulse = $('#statusPulse');
    pulse.className = 'brand-pulse' + (mode ? ' ' + mode : '');
    $('#statusLabel').textContent = text;
  }

  function showNotice(html, kind = 'info') {
    const el = $('#noticeBar');
    if (!html) { el.hidden = true; return; }
    el.className = 'notice-bar' + (kind === 'info' ? ' info' : '');
    el.innerHTML = html;
    el.hidden = false;
  }

  /* =========================================================================
   * REALISTIC 6-YEAR DEMO GENERATOR (so layout & charts can be previewed)
   * ========================================================================= */
  function buildDemoData(realRepo) {
    const realVideos = Array.isArray(realRepo?.videos) ? realRepo.videos : [];
    const end = new Date();
    const endUtc = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
    const days = 365 * 6 + 1;
    const startUtc = new Date(endUtc.getTime() - (days - 1) * 86400000);

    // Deterministic PRNG for repeatable demo curves
    let seed = 1999099;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Viral UT99 release bursts over 6 years
    const spikes = [
      { idx: 180, amp: 900, decay: 18 },
      { idx: 520, amp: 1650, decay: 22 },
      { idx: 940, amp: 2400, decay: 26 },
      { idx: 1380, amp: 3200, decay: 30 },
      { idx: 1790, amp: 4600, decay: 28 },
      { idx: days - 45, amp: 6100, decay: 25 },
    ];

    const history = [];
    let subsTotal = 420;
    let totalViews = 48000;
    let watchTotal = 0;

    for (let i = 0; i < days; i++) {
      const d = new Date(startUtc.getTime() + i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const t = i / days;
      const baseViews = 45 + 240 * Math.pow(t, 1.7);
      let burst = 0;
      for (const sp of spikes) {
        if (i >= sp.idx) {
          burst += sp.amp * Math.exp(-(i - sp.idx) / sp.decay);
        }
      }
      const dow = d.getUTCDay();
      const weekendBoost = (dow === 0 || dow === 6) ? 1.18 : 1.0;
      const views = Math.max(8, Math.round((baseViews + burst) * weekendBoost * (0.78 + rand() * 0.48)));
      const gained = Math.max(0, Math.round((views / 115) * (0.55 + rand() * 0.9)));
      const lost = rand() < 0.38 ? Math.floor(rand() * 3) : 0;
      const subsDelta = gained - lost;
      const watchHours = Math.round(((views * (2.2 + rand() * 1.4)) / 60) * 100) / 100;

      subsTotal = Math.max(0, subsTotal + subsDelta);
      totalViews += views;
      watchTotal += watchHours;

      history.push({
        date: iso,
        views,
        subsDelta,
        subsGained: gained,
        subsLost: lost,
        subsTotal,
        watchHours,
        totalViews,
        source: 'demo',
      });
    }

    return {
      schemaVersion: 1,
      channel: {
        id: 'UC4-L5hYz8TsFAzuUN4xvjNg',
        handle: '@bustacell',
        title: 'bustacell',
        url: 'https://www.youtube.com/channel/UC4-L5hYz8TsFAzuUN4xvjNg',
        publishedAt: '2006-09-02T08:29:16+00:00',
        subscribers: subsTotal,
        totalViews,
        videoCount: Math.max(86, realVideos.length),
        watchHours: Math.round(watchTotal),
      },
      meta: {
        updatedAt: new Date().toISOString(),
        sources: {
          studioImportAt: new Date().toISOString(),
          studioRange: { from: history[0].date, to: history[history.length - 1].date },
          apiUpdatedAt: new Date().toISOString(),
        },
      },
      history,
      videos: realVideos.length ? realVideos : [],
    };
  }

  /* =========================================================================
   * FILTERING & AGGREGATION
   * ========================================================================= */
  function filterHistoryByRange(history, rangeKey) {
    if (!history.length) return [];
    if (rangeKey === 'all') return history;

    const lastDate = new Date(history[history.length - 1].date + 'T00:00:00Z');
    const daysMap = { '30d': 30, '90d': 90, '1y': 365, '3y': 365 * 3, '6y': 365 * 6 };
    const span = daysMap[rangeKey] || 365 * 6;
    const cutoff = new Date(lastDate.getTime() - (span - 1) * 86400000).toISOString().slice(0, 10);
    return history.filter((r) => r.date >= cutoff);
  }

  function resolveGranularity(rows, gran) {
    if (gran !== 'auto') return gran;
    if (rows.length <= 120) return 'daily';
    if (rows.length <= 420) return 'weekly';
    return 'monthly';
  }

  function isoWeekKey(dateStr) {
    const d = new Date(dateStr + 'T00:00:00Z');
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() - day + 1); // Monday
    return d.toISOString().slice(0, 10);
  }

  function aggregateSeries(rows, gran, videos) {
    const uploadsByBucket = new Map();
    const addUpload = (key, v) => {
      if (!uploadsByBucket.has(key)) uploadsByBucket.set(key, []);
      uploadsByBucket.get(key).push(v);
    };

    for (const v of videos || []) {
      const d = v.publishedAt ? v.publishedAt.slice(0, 10) : null;
      if (!d) continue;
      const key = gran === 'monthly' ? d.slice(0, 7) : gran === 'weekly' ? isoWeekKey(d) : d;
      addUpload(key, v);
    }

    if (gran === 'daily') {
      return rows.map((r) => ({
        key: r.date,
        label: fmtDateShort(r.date),
        shortLabel: r.date.slice(5),
        views: r.views ?? 0,
        subsDelta: r.subsDelta ?? 0,
        subsTotal: r.subsTotal ?? null,
        watchHours: r.watchHours ?? 0,
        totalViews: r.totalViews ?? null,
        days: 1,
        uploads: uploadsByBucket.get(r.date) || [],
      }));
    }

    const buckets = new Map();
    for (const r of rows) {
      const key = gran === 'monthly' ? r.date.slice(0, 7) : isoWeekKey(r.date);
      let b = buckets.get(key);
      if (!b) {
        b = {
          key,
          label: gran === 'monthly' ? fmtMonth(key) : `Week of ${fmtDateShort(key)}`,
          shortLabel: gran === 'monthly' ? key : key.slice(2),
          views: 0,
          subsDelta: 0,
          subsTotal: null,
          watchHours: 0,
          totalViews: null,
          days: 0,
          uploads: uploadsByBucket.get(key) || [],
        };
        buckets.set(key, b);
      }
      b.views += r.views ?? 0;
      b.subsDelta += r.subsDelta ?? 0;
      b.watchHours += r.watchHours ?? 0;
      if (r.subsTotal != null) b.subsTotal = r.subsTotal;
      if (r.totalViews != null) b.totalViews = r.totalViews;
      b.days += 1;
    }

    return [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key));
  }

  /* =========================================================================
   * RENDER: META, BANNER & KPI STRIP
   * ========================================================================= */
  function renderHeaderAndKpis(data, rangedRows) {
    const ch = data.channel || {};
    const src = data.meta?.sources || {};
    const videos = data.videos || [];

    $('#metaHandle').textContent = ch.handle || '@bustacell';
    $('#metaCreated').textContent = ch.eraStart
      ? fmtMonth(ch.eraStart.slice(0, 7))
      : (ch.publishedAt ? ch.publishedAt.slice(0, 4) : 'May 2020');
    if (ch.url) $('#channelLink').href = ch.url;

    const hasHistory = (data.history || []).length > 0;
    $('#setupBanner').hidden = state.demo || hasHistory;

    if (state.demo) {
      setStatus('demo', 'DEMO MODE · 6-YEAR SYNTHETIC PREVIEW');
      $('#metaSource').textContent = 'Synthetic Demo';
    } else if (state.importedData) {
      setStatus('live', 'PREVIEWING IMPORTED STUDIO CSV');
      $('#metaSource').textContent = 'Browser CSV Import';
    } else if (hasHistory && src.apiUpdatedAt) {
      setStatus('live', 'LIVE · STUDIO HISTORY + DAILY API');
      $('#metaSource').textContent = 'Studio + Data API v3';
    } else if (hasHistory) {
      setStatus('live', 'STUDIO HISTORY LOADED');
      $('#metaSource').textContent = 'YouTube Studio CSV';
    } else if (src.apiUpdatedAt) {
      setStatus('live', 'LIVE · YOUTUBE DATA API V3');
      $('#metaSource').textContent = 'YouTube Data API v3';
    } else {
      setStatus('rss', 'RSS CATALOG · READY FOR 6Y CSV IMPORT');
      $('#metaSource').textContent = 'Official RSS Feed';
    }

    if (hasHistory) {
      const first = data.history[0].date;
      const last = data.history[data.history.length - 1].date;
      $('#metaSpan').textContent = `${first} → ${last} (${data.history.length.toLocaleString('en-US')}d)`;
    } else {
      $('#metaSpan').textContent = 'Awaiting Studio CSV';
    }

    $('#metaUpdated').textContent = data.meta?.updatedAt
      ? `Updated ${fmtDateShort(data.meta.updatedAt)}`
      : '—';

    // Range calculations
    const rangeLabelMap = { '30d': '30D', '90d': '90D', '1y': '1Y', '3y': '3Y', 'all': 'UT ERA' };
    const rTag = rangeLabelMap[state.range] || 'UT ERA';
    const sinceLabel = ch.eraStart ? `SINCE ${fmtMonth(ch.eraStart.slice(0, 7)).toUpperCase()}` : 'ALL TIME';
    $('#chartRangeLabel').textContent = state.range === 'all' ? sinceLabel : `LAST ${rTag}`;

    const rangeViews = rangedRows.reduce((s, r) => s + (r.views || 0), 0);
    const rangeSubsDelta = rangedRows.reduce((s, r) => s + (r.subsDelta || 0), 0);
    const rangeWatch = rangedRows.reduce((s, r) => s + (r.watchHours || 0), 0);
    const dayCount = Math.max(1, rangedRows.length);

    // KPI 1: Subscribers
    const lastSubs = rangedRows.length ? rangedRows[rangedRows.length - 1].subsTotal : null;
    const totalSubs = ch.subscribers ?? lastSubs;
    $('#kpiSubsValue').textContent = totalSubs != null ? fmtNum(totalSubs) : '—';
    const subsDeltaEl = $('#kpiSubsDelta');
    if (rangedRows.length) {
      subsDeltaEl.textContent = `${fmtSigned(rangeSubsDelta)} (${rTag})`;
      subsDeltaEl.className = 'delta-badge ' + (rangeSubsDelta > 0 ? 'up' : rangeSubsDelta < 0 ? 'down' : '');
      $('#kpiSubsSub').textContent = `Avg ${(rangeSubsDelta / dayCount).toFixed(1)} net subs/day in ${rTag}`;
    } else {
      subsDeltaEl.textContent = 'API / CSV';
      subsDeltaEl.className = 'delta-badge';
      $('#kpiSubsSub').textContent = 'Connect API key or import Studio CSV';
    }

    // KPI 2: Views
    const catalogViews = videos.reduce((s, v) => s + (v.views || 0), 0);
    const displayViews = rangedRows.length ? rangeViews : (ch.totalViews ?? (catalogViews || null));
    $('#kpiViewsValue').textContent = displayViews != null ? fmtCompact(displayViews) : '—';
    const viewsDeltaEl = $('#kpiViewsDelta');
    if (rangedRows.length) {
      viewsDeltaEl.textContent = rTag;
      viewsDeltaEl.className = 'delta-badge up';
      $('#kpiViewsSub').textContent = `${fmtNum(rangeViews / dayCount)} views/day avg · ${fmtNum(rangeViews)} total`;
    } else {
      viewsDeltaEl.textContent = `${videos.length} latest`;
      viewsDeltaEl.className = 'delta-badge';
      $('#kpiViewsSub').textContent = catalogViews ? `${fmtNum(catalogViews)} across latest RSS uploads` : 'Awaiting stats';
    }

    // KPI 3: Watch time
    if (rangeWatch > 0) {
      $('#kpiWatchValue').textContent = `${fmtCompact(rangeWatch)} h`;
      $('#kpiWatchTag').textContent = rTag;
      $('#kpiWatchSub').textContent = `${(rangeWatch / dayCount).toFixed(1)} hrs/day · ${(rangeWatch / 24).toFixed(0)} days watched`;
    } else {
      $('#kpiWatchValue').textContent = '—';
      $('#kpiWatchTag').textContent = 'STUDIO';
      $('#kpiWatchSub').textContent = 'Unlocked by YouTube Studio CSV';
    }

    // KPI 4: Videos
    const totalVids = ch.videoCount ?? videos.length;
    const shortsCount = videos.filter((v) => v.isShort).length;
    const longCount = videos.length - shortsCount;
    $('#kpiVideosValue').textContent = totalVids ? fmtNum(totalVids) : '—';
    $('#kpiVideosTag').textContent = `${videos.length} LISTED`;
    $('#kpiVideosSub').textContent = `${longCount} videos · ${shortsCount} shorts in catalog`;

    // KPI 5: Peak day
    if (rangedRows.length) {
      let best = rangedRows[0];
      for (const r of rangedRows) {
        if ((r.views || 0) > (best.views || 0)) best = r;
      }
      $('#kpiPeakValue').textContent = fmtCompact(best.views || 0);
      $('#kpiPeakTag').textContent = best.date;
      $('#kpiPeakSub').textContent = `Views on ${fmtDateShort(best.date)}` +
        (best.subsDelta ? ` (${fmtSigned(best.subsDelta)} subs)` : '');
    } else if (videos.length) {
      const top = [...videos].sort((a, b) => (b.views || 0) - (a.views || 0))[0];
      $('#kpiPeakValue').textContent = fmtCompact(top.views || 0);
      $('#kpiPeakTag').textContent = 'TOP VIDEO';
      $('#kpiPeakSub').textContent = top.title || '—';
    } else {
      $('#kpiPeakValue').textContent = '—';
      $('#kpiPeakSub').textContent = 'No data yet';
    }
  }

  /* =========================================================================
   * RENDER: MAIN INTERACTIVE SVG CHART
   * ========================================================================= */
  function renderMainChart(data, rangedRows) {
    const svg = $('#mainChartSvg');
    const emptyEl = $('#chartEmpty');
    const tooltip = $('#chartTooltip');
    const uploadLegend = $('#chartUploadLegend');

    const titleMap = {
      subsTotal: 'Subscriber Growth Over Time',
      views: 'Channel Views Over Time',
      subsDelta: 'Net Subscribers Gained / Lost',
      watchHours: 'Watch Time (Hours) Over Time',
    };
    $('#chartTitle').textContent = titleMap[state.metric] || 'Channel Growth';

    if (!rangedRows.length) {
      svg.innerHTML = '';
      emptyEl.hidden = false;
      uploadLegend.hidden = true;
      $('#chartSummary').textContent = 'No daily history in stats.json yet.';
      return;
    }

    const gran = resolveGranularity(rangedRows, state.gran);
    const points = aggregateSeries(rangedRows, gran, data.videos);
    const values = points.map((p) => {
      const v = p[state.metric];
      return typeof v === 'number' && Number.isFinite(v) ? v : null;
    });

    const validValues = values.filter((v) => v !== null);
    if (!validValues.length || (state.metric === 'watchHours' && validValues.every((v) => v === 0))) {
      svg.innerHTML = '';
      emptyEl.hidden = false;
      emptyEl.innerHTML = state.metric === 'watchHours'
        ? 'No Watch Hours found in current dataset. Export <strong>Date</strong> table from YouTube Studio to include watch time.'
        : 'No data available for this metric in the selected range.';
      uploadLegend.hidden = true;
      return;
    }

    emptyEl.hidden = true;

    const W = 1000;
    const H = 340;
    const pad = { top: 24, right: 24, bottom: 40, left: 62 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const isDiverging = state.metric === 'subsDelta';
    const isBars = isDiverging || (state.metric === 'views' && points.length <= 130);

    let minV = Math.min(...validValues);
    let maxV = Math.max(...validValues);

    if (isDiverging) {
      minV = Math.min(0, minV);
      maxV = Math.max(0, maxV);
      if (minV === maxV) { maxV = 10; minV = -2; }
    } else if (state.metric === 'subsTotal') {
      const span = maxV - minV;
      if (span === 0) {
        minV = Math.max(0, minV - 10);
        maxV = maxV + 10;
      } else {
        minV = Math.max(0, Math.floor(minV - span * 0.08));
        maxV = Math.ceil(maxV + span * 0.06);
      }
    } else {
      minV = 0;
      if (maxV === 0) maxV = 10;
      else maxV = maxV * 1.08;
    }

    const xAt = (i) => points.length === 1
      ? pad.left + plotW / 2
      : pad.left + (i / (points.length - 1)) * plotW;
    const yAt = (v) => pad.top + plotH - ((v - minV) / (maxV - minV)) * plotH;
    const zeroY = yAt(Math.max(minV, Math.min(maxV, 0)));

    const palette = {
      subsTotal: { stroke: '#f4b740', fill1: 'rgba(244,183,64,0.30)', fill2: 'rgba(244,183,64,0.01)' },
      views:     { stroke: '#ff4e45', fill1: 'rgba(255,78,69,0.28)',  fill2: 'rgba(255,78,69,0.01)' },
      subsDelta: { stroke: '#3ddc97', fill1: 'rgba(61,220,151,0.25)', fill2: 'rgba(61,220,151,0.01)' },
      watchHours:{ stroke: '#52d3ff', fill1: 'rgba(82,211,255,0.28)', fill2: 'rgba(82,211,255,0.01)' },
    }[state.metric];

    const parts = [];
    parts.push(`
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${palette.fill1}"/>
          <stop offset="100%" stop-color="${palette.fill2}"/>
        </linearGradient>
      </defs>
    `);

    // Horizontal Y gridlines (5 steps)
    const ticks = 5;
    for (let t = 0; t <= ticks; t++) {
      const val = minV + ((maxV - minV) * t) / ticks;
      const y = yAt(val);
      parts.push(`<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.07)" stroke-width="1"/>`);
      parts.push(`<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8b96ab" font-family="JetBrains Mono, monospace" font-size="11">${esc(fmtCompact(val))}</text>`);
    }

    if (isDiverging) {
      parts.push(`<line x1="${pad.left}" y1="${zeroY.toFixed(1)}" x2="${W - pad.right}" y2="${zeroY.toFixed(1)}" stroke="rgba(255,255,255,0.25)" stroke-width="1.2"/>`);
    }

    // X-axis date ticks (up to 7 evenly spaced)
    const xTickCount = Math.min(7, points.length);
    for (let t = 0; t < xTickCount; t++) {
      const idx = xTickCount === 1 ? 0 : Math.round((t / (xTickCount - 1)) * (points.length - 1));
      const x = xAt(idx);
      const lbl = points[idx].shortLabel;
      parts.push(`<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#8b96ab" font-family="JetBrains Mono, monospace" font-size="11">${esc(lbl)}</text>`);
    }

    // Series geometry
    if (isBars) {
      const stepW = plotW / Math.max(1, points.length);
      const barW = Math.max(2, Math.min(24, stepW * 0.72));
      for (let i = 0; i < points.length; i++) {
        const v = values[i];
        if (v == null) continue;
        const cx = points.length === 1 ? pad.left + plotW / 2 : pad.left + stepW * (i + 0.5);
        const y = yAt(v);
        const top = v >= 0 ? y : zeroY;
        const bh = Math.max(1.5, Math.abs(y - zeroY));
        const fill = isDiverging
          ? (v >= 0 ? 'rgba(61,220,151,0.85)' : 'rgba(255,90,107,0.85)')
          : 'rgba(255,78,69,0.82)';
        parts.push(`<rect x="${(cx - barW / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${fill}"/>`);
      }
    } else {
      const coords = [];
      for (let i = 0; i < points.length; i++) {
        if (values[i] != null) coords.push([xAt(i), yAt(values[i])]);
      }
      if (coords.length > 1) {
        const lineD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
        const areaD = `${lineD} L${coords[coords.length - 1][0].toFixed(1)},${(pad.top + plotH).toFixed(1)} L${coords[0][0].toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;
        parts.push(`<path d="${areaD}" fill="url(#areaGrad)"/>`);
        parts.push(`<path d="${lineD}" fill="none" stroke="${palette.stroke}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`);
      } else if (coords.length === 1) {
        parts.push(`<circle cx="${coords[0][0].toFixed(1)}" cy="${coords[0][1].toFixed(1)}" r="4.5" fill="${palette.stroke}"/>`);
      }
    }

    // Upload milestone dots along bottom edge of plot
    let hasUploadMarkers = false;
    for (let i = 0; i < points.length; i++) {
      if (points[i].uploads.length > 0) {
        hasUploadMarkers = true;
        const cx = isBars && points.length > 1
          ? pad.left + (plotW / points.length) * (i + 0.5)
          : xAt(i);
        parts.push(`<circle cx="${cx.toFixed(1)}" cy="${(pad.top + plotH - 4).toFixed(1)}" r="3.2" fill="#52d3ff" opacity="0.88"/>`);
      }
    }
    uploadLegend.hidden = !hasUploadMarkers;

    // Crosshair + focus dot (updated on mousemove)
    parts.push(`<line id="chartCross" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="rgba(255,255,255,0.28)" stroke-dasharray="3 3" visibility="hidden"/>`);
    parts.push(`<circle id="chartDot" cx="0" cy="0" r="4.5" fill="${palette.stroke}" stroke="#05070c" stroke-width="2" visibility="hidden"/>`);
    parts.push(`<rect id="chartHit" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>`);

    svg.innerHTML = parts.join('');

    // Summary line
    const granNames = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
    const first = points[0];
    const last = points[points.length - 1];
    $('#chartSummary').textContent =
      `${granNames[gran]} buckets (${points.length}) · ${first.label} → ${last.label}`;

    // Hover interactions
    const hit = $('#chartHit', svg);
    const cross = $('#chartCross', svg);
    const dot = $('#chartDot', svg);
    const stage = $('#chartStage');

    function handleMove(clientX) {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const frac = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
      const idx = isBars
        ? Math.min(points.length - 1, Math.floor(frac * points.length))
        : Math.round(frac * (points.length - 1));
      const p = points[idx];
      const val = values[idx];
      if (!p) return;

      const cx = isBars && points.length > 1
        ? pad.left + (plotW / points.length) * (idx + 0.5)
        : xAt(idx);
      cross.setAttribute('x1', cx.toFixed(1));
      cross.setAttribute('x2', cx.toFixed(1));
      cross.setAttribute('visibility', 'visible');

      if (val != null) {
        dot.setAttribute('cx', cx.toFixed(1));
        dot.setAttribute('cy', yAt(val).toFixed(1));
        dot.setAttribute('visibility', 'visible');
      } else {
        dot.setAttribute('visibility', 'hidden');
      }

      const deltaClass = p.subsDelta > 0 ? 'pos' : p.subsDelta < 0 ? 'neg' : '';
      let html = `<div class="tt-date">${esc(p.label)}</div>`;
      if (p.subsTotal != null) {
        html += `<div class="tt-row"><span>Subscribers</span><strong>${fmtNum(p.subsTotal)}</strong></div>`;
      }
      html += `<div class="tt-row"><span>Net Subs</span><strong class="${deltaClass}">${fmtSigned(p.subsDelta)}</strong></div>`;
      html += `<div class="tt-row"><span>Views</span><strong>${fmtNum(p.views)}</strong></div>`;
      if (p.watchHours > 0) {
        html += `<div class="tt-row"><span>Watch Time</span><strong>${p.watchHours.toFixed(1)} h</strong></div>`;
      }
      if (p.uploads.length) {
        const titles = p.uploads.slice(0, 2).map((u) => `▶ ${esc(u.title)}`).join('<br>');
        const extra = p.uploads.length > 2 ? `<br>+${p.uploads.length - 2} more` : '';
        html += `<div class="tt-uploads">${titles}${extra}</div>`;
      }

      tooltip.innerHTML = html;
      tooltip.hidden = false;

      const stageRect = stage.getBoundingClientRect();
      const px = (cx / W) * stageRect.width;
      const ttW = tooltip.offsetWidth || 210;
      const left = px + 14 + ttW > stageRect.width ? Math.max(8, px - ttW - 14) : px + 14;
      tooltip.style.left = `${left}px`;
      tooltip.style.top = '14px';
    }

    hit.onmousemove = (e) => handleMove(e.clientX);
    hit.ontouchmove = (e) => {
      if (e.touches?.[0]) handleMove(e.touches[0].clientX);
    };
    hit.onmouseleave = () => {
      cross.setAttribute('visibility', 'hidden');
      dot.setAttribute('visibility', 'hidden');
      tooltip.hidden = true;
    };
  }

  /* =========================================================================
   * RENDER: YEAR-BY-YEAR BREAKDOWN & CONTENT MIX
   * ========================================================================= */
  function renderYearlyAndMix(data, rangedRows) {
    const history = (rangedRows && rangedRows.length) ? rangedRows : (data.history || []);
    const videos = data.videos || [];
    const yearlyEl = $('#yearlyList');

    // Group history + uploads by calendar year
    const byYear = new Map();
    for (const r of history) {
      const y = r.date.slice(0, 4);
      if (!byYear.has(y)) byYear.set(y, { year: y, views: 0, subsDelta: 0, watchHours: 0, uploads: 0 });
      const b = byYear.get(y);
      b.views += r.views || 0;
      b.subsDelta += r.subsDelta || 0;
      b.watchHours += r.watchHours || 0;
    }
    for (const v of videos) {
      const y = v.publishedAt ? v.publishedAt.slice(0, 4) : null;
      if (y && byYear.has(y)) byYear.get(y).uploads += 1;
    }

    const years = [...byYear.values()]
      .filter((y) => y.views > 0 || y.subsDelta !== 0 || y.watchHours > 0 || y.uploads > 0)
      .sort((a, b) => b.year.localeCompare(a.year));
    if (!years.length) {
      yearlyEl.innerHTML = '<p class="empty-msg">Import YouTube Studio history (or toggle Demo) to compare annual growth.</p>';
    } else {
      const m = state.yearlyMetric;
      const maxVal = Math.max(1, ...years.map((y) => Math.abs(y[m] || 0)));
      const fillClass = m === 'subsDelta' ? ' subs' : m === 'watchHours' ? ' watch' : '';

      yearlyEl.innerHTML = years.map((y) => {
        const val = y[m] || 0;
        const pct = Math.max(2, Math.round((Math.abs(val) / maxVal) * 100));
        const valText = m === 'subsDelta'
          ? fmtSigned(val)
          : m === 'watchHours'
            ? `${fmtCompact(val)} h`
            : fmtCompact(val);
        const subBits = [
          `${fmtCompact(y.views)} views`,
          `${fmtSigned(y.subsDelta)} subs`,
        ];
        if (y.watchHours > 0) subBits.push(`${fmtCompact(y.watchHours)} h`);
        if (y.uploads > 0) subBits.push(`${y.uploads} uploads`);

        return `
          <div class="year-row">
            <span class="year-label">${esc(y.year)}</span>
            <div class="year-bar-wrap">
              <div class="year-track"><div class="year-fill${fillClass}" style="width:${pct}%"></div></div>
              <div class="year-sub">${esc(subBits.join(' · '))}</div>
            </div>
            <span class="year-val">${esc(valText)}</span>
          </div>
        `;
      }).join('');
    }

    // Format split (Long-form vs Shorts)
    const longVids = videos.filter((v) => !v.isShort);
    const shortVids = videos.filter((v) => v.isShort);
    const longViews = longVids.reduce((s, v) => s + (v.views || 0), 0);
    const shortViews = shortVids.reduce((s, v) => s + (v.views || 0), 0);
    const totalCatViews = longViews + shortViews;

    const longPct = totalCatViews ? Math.round((longViews / totalCatViews) * 100) : 50;
    $('#mixBarLong').style.width = `${longPct}%`;
    $('#mixBarShort').style.width = `${100 - longPct}%`;
    $('#mixLongMeta').textContent = `${longVids.length} · ${fmtCompact(longViews)} views (${longPct}%)`;
    $('#mixShortMeta').textContent = `${shortVids.length} · ${fmtCompact(shortViews)} views (${100 - longPct}%)`;

    // Milestones
    if (history.length) {
      const monthly = aggregateSeries(history, 'monthly', []);
      let bestViewsM = monthly[0];
      let bestSubsM = monthly[0];
      for (const m of monthly) {
        if (m.views > bestViewsM.views) bestViewsM = m;
        if (m.subsDelta > bestSubsM.subsDelta) bestSubsM = m;
      }
      $('#msBestMonth').textContent = fmtCompact(bestViewsM.views);
      $('#msBestMonthSub').textContent = bestViewsM.label;
      $('#msBestSubMonth').textContent = fmtSigned(bestSubsM.subsDelta);
      $('#msBestSubMonthSub').textContent = bestSubsM.label;
    } else {
      $('#msBestMonth').textContent = '—';
      $('#msBestMonthSub').textContent = 'Import Studio CSV';
      $('#msBestSubMonth').textContent = '—';
      $('#msBestSubMonthSub').textContent = 'Import Studio CSV';
    }

    if (videos.length) {
      const avg = totalCatViews / videos.length;
      $('#msAvgViews').textContent = fmtCompact(avg);
      $('#msAvgViewsSub').textContent = `Across ${videos.length} tracked uploads`;
      const top = [...videos].sort((a, b) => (b.views || 0) - (a.views || 0))[0];
      $('#msTopVideo').textContent = fmtCompact(top.views || 0);
      $('#msTopVideoSub').textContent = top.title || '—';
    } else {
      $('#msAvgViews').textContent = '—';
      $('#msTopVideo').textContent = '—';
      $('#msTopVideoSub').textContent = '—';
    }
  }

  /* =========================================================================
   * RENDER: VIDEO CATALOG
   * ========================================================================= */
  function renderVideos(data) {
    const all = data.videos || [];
    const q = state.videoSearch.trim().toLowerCase();

    const filtered = all.filter((v) => {
      if (state.videoType === 'long' && v.isShort) return false;
      if (state.videoType === 'short' && !v.isShort) return false;
      if (q && !String(v.title || '').toLowerCase().includes(q)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (state.videoSort === 'newest') {
        return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
      }
      if (state.videoSort === 'subs') {
        return (b.subsGained ?? -1) - (a.subsGained ?? -1) || (b.views || 0) - (a.views || 0);
      }
      return (b.views || 0) - (a.views || 0);
    });

    $('#catalogCountTag').textContent = `${filtered.length} ${filtered.length === 1 ? 'VIDEO' : 'VIDEOS'}`;
    const grid = $('#videoGrid');
    const moreWrap = $('#catalogMoreWrap');

    if (!filtered.length) {
      grid.innerHTML = '<p class="empty-msg">No videos match the current filter.</p>';
      moreWrap.hidden = true;
      return;
    }

    const visible = filtered.slice(0, state.videoLimit);
    grid.innerHTML = visible.map((v) => {
      const badge = v.isShort
        ? '<span class="video-badge short">SHORTS</span>'
        : '<span class="video-badge">VIDEO</span>';
      const dur = v.durationSec ? `<span class="video-dur">${esc(fmtDuration(v.durationSec))}</span>` : '';
      const metaRight = v.subsGained != null
        ? `${fmtSigned(v.subsGained)} subs`
        : (v.publishedAt ? fmtDateShort(v.publishedAt) : '');
      const thumb = v.thumbnail || `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg`;

      return `
        <a class="video-card" href="${esc(v.url || `https://www.youtube.com/watch?v=${v.id}`)}" target="_blank" rel="noopener">
          <div class="video-thumb">
            <img src="${esc(thumb)}" alt="" loading="lazy">
            ${badge}
            ${dur}
          </div>
          <div class="video-body">
            <h3 class="video-title" title="${esc(v.title)}">${esc(v.title || '(Untitled)')}</h3>
            <div class="video-stats">
              <span class="video-views">${fmtCompact(v.views || 0)} views</span>
              <span>${esc(metaRight)}</span>
            </div>
          </div>
        </a>
      `;
    }).join('');

    if (filtered.length > state.videoLimit) {
      moreWrap.hidden = false;
      $('#btnShowMoreVideos').textContent = `Show more (${filtered.length - state.videoLimit} remaining)`;
    } else {
      moreWrap.hidden = true;
    }
  }

  /* =========================================================================
   * IN-BROWSER YOUTUBE STUDIO CSV IMPORTER (English & German)
   * ========================================================================= */
  function parseCsvBrowser(raw) {
    const text = (raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const firstLine = text.split('\n')[0] || '';
    const delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';

    const rows = [];
    let row = [];
    let field = '';
    let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQ = false;
        } else field += c;
      } else if (c === '"') inQ = true;
      else if (c === delim) { row.push(field); field = ''; }
      else if (c === '\n') {
        row.push(field);
        if (row.some((x) => x.trim() !== '')) rows.push(row);
        row = []; field = '';
      } else field += c;
    }
    if (field !== '' || row.length) {
      row.push(field);
      if (row.some((x) => x.trim() !== '')) rows.push(row);
    }
    if (rows.length < 2) return { headers: [], records: [] };
    const headers = rows[0].map((h) => h.trim());
    const records = rows.slice(1).map((cols) => {
      const o = {};
      headers.forEach((h, i) => { o[h] = (cols[i] ?? '').trim(); });
      return o;
    });
    return { headers, records };
  }

  function findCol(headers, names) {
    const norm = headers.map((h) => ({ raw: h, n: h.toLowerCase().replace(/\s+/g, ' ').trim() }));
    for (const c of names) {
      const hit = norm.find((x) => x.n === c || x.n.startsWith(c));
      if (hit) return hit.raw;
    }
    return null;
  }

  function parseNumLocale(val) {
    if (val == null) return null;
    let s = String(val).trim();
    if (!s || s === '-' || s === '—') return null;
    s = s.replace(/%$/, '').replace(/\s+/g, '');
    if (s.includes(',') && s.includes('.')) {
      s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (s.includes(',')) {
      const p = s.split(',');
      s = (p.length === 2 && p[1].length !== 3) ? s.replace(',', '.') : s.replace(/,/g, '');
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function parseStudioDate(raw) {
    const s = String(raw || '').trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return null;
  }

  function recomputeTotalsBrowser(data) {
    data.history.sort((a, b) => a.date.localeCompare(b.date));
    const anchorSubs = typeof data.channel.subscribers === 'number' ? data.channel.subscribers : null;
    if (anchorSubs !== null) {
      let run = anchorSubs;
      for (let i = data.history.length - 1; i >= 0; i--) {
        data.history[i].subsTotal = Math.max(0, Math.round(run));
        run -= (data.history[i].subsDelta || 0);
      }
    } else {
      let run = 0;
      for (const r of data.history) {
        run += (r.subsDelta || 0);
        r.subsTotal = Math.max(0, Math.round(run));
      }
    }
    const anchorViews = typeof data.channel.totalViews === 'number' ? data.channel.totalViews : null;
    if (anchorViews !== null) {
      let run = anchorViews;
      for (let i = data.history.length - 1; i >= 0; i--) {
        data.history[i].totalViews = Math.max(0, Math.round(run));
        run -= (data.history[i].views || 0);
      }
    }
  }

  async function handleCsvFiles(fileList) {
    const files = [...(fileList || [])].filter((f) => f.name.toLowerCase().endsWith('.csv'));
    const fb = $('#importFeedback');
    if (!files.length) {
      fb.className = 'import-feedback err';
      fb.textContent = 'Please drop one or more extracted .csv files (or use the CLI script for .zip files).';
      return;
    }

    const base = structuredClone(state.importedData || state.repoData || {
      schemaVersion: 1,
      channel: { id: 'UC4-L5hYz8TsFAzuUN4xvjNg', handle: '@bustacell', title: 'bustacell' },
      meta: { sources: {} },
      history: [],
      videos: [],
    });

    const anchorSubsRaw = $('#inputAnchorSubs').value.trim();
    const anchorViewsRaw = $('#inputAnchorViews').value.trim();
    if (anchorSubsRaw !== '') base.channel.subscribers = Number(anchorSubsRaw);
    if (anchorViewsRaw !== '') base.channel.totalViews = Number(anchorViewsRaw);

    const histMap = new Map((base.history || []).map((r) => [r.date, { ...r }]));
    const vidMap = new Map((base.videos || []).map((v) => [v.id, { ...v }]));

    let addedDays = 0;
    let addedVids = 0;

    for (const file of files) {
      const text = await file.text();
      const { headers, records } = parseCsvBrowser(text);
      const dateCol = findCol(headers, ['date', 'datum']);
      const contentCol = findCol(headers, ['content', 'inhalt', 'videos', 'video']);
      const titleCol = findCol(headers, ['video title', 'videotitel']);

      if (dateCol && !contentCol) {
        const cViews = findCol(headers, ['views', 'aufrufe']);
        const cSubs = findCol(headers, ['subscribers', 'abonnenten']);
        const cGain = findCol(headers, ['subscribers gained', 'gewonnene abonnenten']);
        const cLost = findCol(headers, ['subscribers lost', 'verlorene abonnenten']);
        const cWatch = findCol(headers, ['watch time (hours)', 'wiedergabezeit (stunden)']);

        for (const rec of records) {
          const d = parseStudioDate(rec[dateCol]);
          if (!d) continue;
          const cur = histMap.get(d) || { date: d, source: 'studio' };
          const v = cViews ? parseNumLocale(rec[cViews]) : null;
          const sNet = cSubs ? parseNumLocale(rec[cSubs]) : null;
          const sGain = cGain ? parseNumLocale(rec[cGain]) : null;
          const sLost = cLost ? parseNumLocale(rec[cLost]) : null;
          const wh = cWatch ? parseNumLocale(rec[cWatch]) : null;
          if (v !== null) cur.views = Math.round(v);
          if (sGain !== null) cur.subsGained = Math.round(sGain);
          if (sLost !== null) cur.subsLost = Math.round(sLost);
          if (sNet !== null) cur.subsDelta = Math.round(sNet);
          else if (sGain !== null && sLost !== null) cur.subsDelta = Math.round(sGain - sLost);
          if (wh !== null) cur.watchHours = Math.round(wh * 100) / 100;
          cur.source = 'studio';
          histMap.set(d, cur);
          addedDays++;
        }
      } else if (contentCol) {
        const cViews = findCol(headers, ['views', 'aufrufe']);
        const cWatch = findCol(headers, ['watch time (hours)', 'wiedergabezeit (stunden)']);
        const cSubs = findCol(headers, ['subscribers', 'abonnenten']);
        for (const rec of records) {
          const id = rec[contentCol];
          if (!id || /^(total|gesamt)$/i.test(id) || id.length < 8) continue;
          const prev = vidMap.get(id) || { id, url: `https://www.youtube.com/watch?v=${id}`, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
          const v = cViews ? parseNumLocale(rec[cViews]) : null;
          const wh = cWatch ? parseNumLocale(rec[cWatch]) : null;
          const sg = cSubs ? parseNumLocale(rec[cSubs]) : null;
          vidMap.set(id, {
            ...prev,
            title: (titleCol && rec[titleCol]) || prev.title || '',
            views: v !== null ? Math.max(Math.round(v), prev.views || 0) : (prev.views || 0),
            ...(wh !== null ? { watchHours: Math.round(wh * 100) / 100 } : {}),
            ...(sg !== null ? { subsGained: Math.round(sg) } : {}),
          });
          addedVids++;
        }
      }
    }

    base.history = [...histMap.values()];
    base.videos = [...vidMap.values()];
    recomputeTotalsBrowser(base);
    base.meta = base.meta || { sources: {} };
    base.meta.updatedAt = new Date().toISOString();
    base.meta.sources = { ...(base.meta.sources || {}), studioImportAt: new Date().toISOString() };

    state.importedData = base;
    state.demo = false;
    $('#btnDemoToggle').classList.remove('active-toggle');
    $('#btnDownloadJson').disabled = false;
    $('#btnResetImported').hidden = false;

    fb.className = 'import-feedback';
    fb.textContent = `Loaded ${addedDays} daily rows & ${addedVids} video rows (${base.history.length} total days). Click "Download stats.json" and place it in youtube/data/stats.json.`;
    renderAll();
  }

  /* =========================================================================
   * MAIN RENDER & EVENT WIRING
   * ========================================================================= */
  function renderAll() {
    const data = activeData();
    if (!data) return;
    const rangedRows = filterHistoryByRange(data.history || [], state.range);
    renderHeaderAndKpis(data, rangedRows);
    renderMainChart(data, rangedRows);
    renderYearlyAndMix(data, rangedRows);
    renderVideos(data);
  }

  function wireSegmented(selector, attr, onChange) {
    const root = $(selector);
    if (!root) return;
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || !btn.dataset[attr]) return;
      $$('button', root).forEach((b) => b.classList.toggle('active', b === btn));
      onChange(btn.dataset[attr]);
    });
  }

  function bindEvents() {
    wireSegmented('#rangeSeg', 'range', (v) => { state.range = v; renderAll(); });
    wireSegmented('#metricSeg', 'metric', (v) => { state.metric = v; renderAll(); });
    wireSegmented('#granSeg', 'gran', (v) => { state.gran = v; renderAll(); });
    wireSegmented('#yearlyMetricSeg', 'ymetric', (v) => {
      state.yearlyMetric = v;
      const d = activeData();
      renderYearlyAndMix(d, filterHistoryByRange(d.history || [], state.range));
    });
    wireSegmented('#videoTypeSeg', 'vtype', (v) => { state.videoType = v; state.videoLimit = PAGE_SIZE; renderVideos(activeData()); });
    wireSegmented('#videoSortSeg', 'vsort', (v) => { state.videoSort = v; state.videoLimit = PAGE_SIZE; renderVideos(activeData()); });

    $('#videoSearch').addEventListener('input', (e) => {
      state.videoSearch = e.target.value;
      state.videoLimit = PAGE_SIZE;
      renderVideos(activeData());
    });

    $('#btnShowMoreVideos').addEventListener('click', () => {
      state.videoLimit += PAGE_SIZE;
      renderVideos(activeData());
    });

    const toggleDemo = (force) => {
      state.demo = typeof force === 'boolean' ? force : !state.demo;
      $('#btnDemoToggle').classList.toggle('active-toggle', state.demo);
      renderAll();
    };
    $('#btnDemoToggle').addEventListener('click', () => toggleDemo());
    $('#btnBannerDemo').addEventListener('click', () => toggleDemo(true));

    // Import modal
    const modal = $('#importModal');
    const openModal = () => { modal.hidden = false; };
    const closeModal = () => { modal.hidden = true; };
    $('#btnOpenImport').addEventListener('click', openModal);
    $('#btnBannerImport').addEventListener('click', openModal);
    $('#btnCloseImport').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

    const dropzone = $('#csvDropzone');
    const fileInput = $('#csvFileInput');
    $('#btnPickCsv').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleCsvFiles(e.target.files));
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      handleCsvFiles(e.dataTransfer?.files);
    });

    $('#btnDownloadJson').addEventListener('click', () => {
      if (!state.importedData) return;
      const blob = new Blob([JSON.stringify(state.importedData, null, 2) + '\n'], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stats.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    $('#btnResetImported').addEventListener('click', () => {
      state.importedData = null;
      $('#btnDownloadJson').disabled = true;
      $('#btnResetImported').hidden = true;
      $('#importFeedback').textContent = 'Reset to repository stats.json.';
      renderAll();
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.repoData = await res.json();
      renderAll();
    } catch (err) {
      setStatus('err', 'FAILED TO LOAD DATA/STATS.JSON');
      showNotice(`Could not load <code>${DATA_URL}</code> (${esc(err.message)}). If viewing via <code>file://</code>, serve locally or click <strong>Demo</strong>.`);
      state.repoData = { channel: { handle: '@bustacell', title: 'bustacell' }, meta: { sources: {} }, history: [], videos: [] };
      renderAll();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
