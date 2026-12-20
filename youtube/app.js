/* bustacell YouTube Channel Telemetry (/youtube/)
 * Zero dependencies · Static JSON auto-updated daily via YouTube Data API v3 · Custom SVG charts
 */
(() => {
  'use strict';

  const DATA_URL = 'data/stats.json';
  const PAGE_SIZE = 18;
  const SUB_MILESTONES = [100, 250, 500, 1000, 1500, 2000, 5000, 10000];

  const state = {
    data: null,
    range: 'all',          // '30d' | '90d' | '1y' | '3y' | 'all'
    metric: 'subsTotal',   // 'subsTotal' | 'views' | 'subsDelta' | 'watchHours'
    gran: 'auto',          // 'auto' | 'daily' | 'weekly' | 'monthly'
    yearlyMetric: 'views', // 'views' | 'subsDelta' | 'watchHours'
    videoType: 'all',      // 'all' | 'long' | 'short'
    videoSort: 'views',    // 'views' | 'newest' | 'likes' | 'comments' | 'subs'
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

  function fmtDateTimeUTC(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return fmtDateShort(iso);
    const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${datePart} · ${hh}:${mm} UTC`;
  }

  function fmtMonth(ym) {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    const d = new Date(Date.UTC(y, m - 1, 1));
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });
  }

  function daysBetween(a, b) {
    const t1 = Date.parse(a + 'T00:00:00Z');
    const t2 = Date.parse(b + 'T00:00:00Z');
    if (Number.isNaN(t1) || Number.isNaN(t2)) return null;
    return Math.max(0, Math.round((t2 - t1) / 86400000));
  }

  function setStatus(mode, text) {
    $('#statusPulse').className = 'brand-pulse' + (mode ? ' ' + mode : '');
    $('#statusLabel').textContent = text;
  }

  function showNotice(html) {
    const el = $('#noticeBar');
    if (!html) { el.hidden = true; return; }
    el.innerHTML = html;
    el.hidden = false;
  }

  /* =========================================================================
   * FILTERING & AGGREGATION
   * ========================================================================= */
  function filterHistoryByRange(history, rangeKey) {
    if (!history.length) return [];
    if (rangeKey === 'all') return history;

    const lastDate = new Date(history[history.length - 1].date + 'T00:00:00Z');
    const daysMap = { '30d': 30, '90d': 90, '1y': 365, '3y': 365 * 3 };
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
    d.setUTCDate(d.getUTCDate() - day + 1);
    return d.toISOString().slice(0, 10);
  }

  function aggregateSeries(rows, gran, videos) {
    const uploadsByBucket = new Map();
    for (const v of videos || []) {
      const d = v.publishedAt ? v.publishedAt.slice(0, 10) : null;
      if (!d) continue;
      const key = gran === 'monthly' ? d.slice(0, 7) : gran === 'weekly' ? isoWeekKey(d) : d;
      if (!uploadsByBucket.has(key)) uploadsByBucket.set(key, []);
      uploadsByBucket.get(key).push(v);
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
   * RENDER: HEADER & 6-CARD KPI STRIP
   * ========================================================================= */
  function renderHeaderAndKpis(data, rangedRows) {
    const ch = data.channel || {};
    const videos = data.videos || [];
    const history = data.history || [];

    if (ch.avatar) {
      const img = $('#channelAvatar');
      img.src = ch.avatar;
      img.alt = ch.title || 'bustacell';
      img.hidden = false;
    }
    $('#metaHandle').textContent = ch.handle || '@bustacell';
    $('#metaCreated').textContent = ch.eraStart
      ? fmtMonth(ch.eraStart.slice(0, 7))
      : 'May 2020';
    if (ch.url) $('#channelLink').href = ch.url;

    setStatus('live', 'LIVE · AUTO-UPDATED EVERY 6H VIA YOUTUBE API');
    if (history.length) {
      const first = history[0].date;
      const last = history[history.length - 1].date;
      $('#metaSpan').textContent = `${first} → ${last} (${history.length.toLocaleString('en-US')}d)`;
    }
    $('#metaUpdated').textContent = data.meta?.updatedAt
      ? `Synced ${fmtDateTimeUTC(data.meta.updatedAt)}`
      : '—';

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
    $('#kpiSubsValue').title = 'YouTube Data API v3 rounds public subscriber counts to 3 significant digits above 1K (10-sub steps)';
    const subsDeltaEl = $('#kpiSubsDelta');
    subsDeltaEl.textContent = `${fmtSigned(rangeSubsDelta)} (${rTag})`;
    subsDeltaEl.className = 'delta-badge ' + (rangeSubsDelta > 0 ? 'up' : rangeSubsDelta < 0 ? 'down' : '');
    $('#kpiSubsSub').textContent = `Avg ${(rangeSubsDelta / dayCount).toFixed(2)} net subs/day in ${rTag}`;

    // KPI 2: Views
    $('#kpiViewsValue').textContent = fmtCompact(rangeViews);
    const viewsDeltaEl = $('#kpiViewsDelta');
    viewsDeltaEl.textContent = rTag;
    viewsDeltaEl.className = 'delta-badge up';
    $('#kpiViewsSub').textContent = `${fmtNum(rangeViews / dayCount)} views/day · ${fmtNum(rangeViews)} total`;

    // KPI 3: Watch Time (divide only by days with watch-time archive coverage)
    const watchRows = rangedRows.filter((r) => (r.watchHours || 0) > 0);
    if (rangeWatch > 0 && watchRows.length > 0) {
      const lastWatchDate = watchRows[watchRows.length - 1].date;
      const lastRangeDate = rangedRows[rangedRows.length - 1]?.date;
      const cutoffNote = lastWatchDate && lastRangeDate && lastWatchDate < lastRangeDate
        ? ` · thru ${lastWatchDate}`
        : '';
      $('#kpiWatchValue').textContent = `${fmtCompact(rangeWatch)} h`;
      $('#kpiWatchTag').textContent = rTag;
      $('#kpiWatchSub').textContent = `${(rangeWatch / watchRows.length).toFixed(1)} hrs/day (${watchRows.length}d covered${cutoffNote})`;
    } else {
      $('#kpiWatchValue').textContent = '—';
      $('#kpiWatchTag').textContent = 'ARCHIVE';
      $('#kpiWatchSub').textContent = 'Historical watch time archive';
    }

    // KPI 4: Videos & Runtime
    const totalDurHours = videos.reduce((s, v) => s + (v.durationSec || 0), 0) / 3600;
    const shortsCount = videos.filter((v) => v.isShort).length;
    const longCount = videos.length - shortsCount;
    $('#kpiVideosValue').textContent = fmtNum(videos.length);
    $('#kpiVideosTag').textContent = `${totalDurHours.toFixed(1)}h FOOTAGE`;
    $('#kpiVideosSub').textContent = `${longCount} videos · ${shortsCount} shorts`;

    // KPI 5: Community Engagement (Likes & Comments)
    const sumLikes = videos.reduce((s, v) => s + (v.likes || 0), 0);
    const sumComments = videos.reduce((s, v) => s + (v.comments || 0), 0);
    $('#kpiEngageValue').textContent = fmtCompact(sumLikes);
    $('#kpiEngageTag').textContent = `${fmtCompact(sumComments)} CMTS`;
    const likedVideos = videos.filter((v) => v.likes != null);
    const likesViews = likedVideos.reduce((s, v) => s + (v.views || 0), 0);
    const likeRate = likesViews > 0 ? ((sumLikes / likesViews) * 100).toFixed(1) : null;
    $('#kpiEngageSub').textContent = likeRate
      ? `${fmtNum(sumLikes)} likes · ${likeRate}% like/view rate`
      : `${fmtNum(sumLikes)} likes · ${fmtNum(sumComments)} comments`;

    // KPI 6: Peak Day
    if (rangedRows.length) {
      let best = rangedRows[0];
      for (const r of rangedRows) {
        if ((r.views || 0) > (best.views || 0)) best = r;
      }
      $('#kpiPeakValue').textContent = fmtCompact(best.views || 0);
      $('#kpiPeakTag').textContent = best.date;
      $('#kpiPeakSub').textContent = `Views on ${fmtDateShort(best.date)}` +
        (best.subsDelta ? ` (${fmtSigned(best.subsDelta)} subs)` : '');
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
      maxV = maxV === 0 ? 10 : maxV * 1.08;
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

    const xTickCount = Math.min(7, points.length);
    for (let t = 0; t < xTickCount; t++) {
      const idx = xTickCount === 1 ? 0 : Math.round((t / (xTickCount - 1)) * (points.length - 1));
      const x = xAt(idx);
      parts.push(`<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#8b96ab" font-family="JetBrains Mono, monospace" font-size="11">${esc(points[idx].shortLabel)}</text>`);
    }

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

    parts.push(`<line id="chartCross" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="rgba(255,255,255,0.28)" stroke-dasharray="3 3" visibility="hidden"/>`);
    parts.push(`<circle id="chartDot" cx="0" cy="0" r="4.5" fill="${palette.stroke}" stroke="#05070c" stroke-width="2" visibility="hidden"/>`);
    parts.push(`<rect id="chartHit" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>`);

    svg.innerHTML = parts.join('');

    const granNames = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
    $('#chartSummary').textContent =
      `${granNames[gran]} buckets (${points.length}) · ${points[0].label} → ${points[points.length - 1].label}`;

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
    hit.ontouchmove = (e) => { if (e.touches?.[0]) handleMove(e.touches[0].clientX); };
    hit.onmouseleave = () => {
      cross.setAttribute('visibility', 'hidden');
      dot.setAttribute('visibility', 'hidden');
      tooltip.hidden = true;
    };
  }

  /* =========================================================================
   * RENDER: SUBSCRIBER MILESTONES ROADMAP
   * ========================================================================= */
  function renderSubMilestones(data) {
    const history = data.history || [];
    const currentSubs = data.channel?.subscribers ?? history.at(-1)?.subsTotal ?? 0;
    const startDate = history[0]?.date;

    const reached = [];
    let nextTarget = null;
    for (const m of SUB_MILESTONES) {
      const hit = history.find((r) => (r.subsTotal || 0) >= m);
      if (hit || currentSubs >= m) {
        reached.push({ target: m, date: hit?.date || null });
      } else if (nextTarget === null) {
        nextTarget = m;
        break;
      }
    }

    // Show the last 4 reached milestones + the next upcoming goal (5 tiles total)
    const displaySteps = reached.slice(-4).map((x) => ({ ...x, status: 'reached' }));
    if (nextTarget !== null) {
      displaySteps.push({ target: nextTarget, date: null, status: 'next' });
    }

    const prevMark = reached.length ? reached[reached.length - 1].target : 0;
    if (nextTarget !== null) {
      const remaining = Math.max(0, nextTarget - currentSubs);
      const pct = Math.min(100, Math.round((currentSubs / nextTarget) * 100));
      $('#nextGoalPill').textContent = `Next Goal: ${fmtNum(nextTarget)} subs · ${fmtNum(remaining)} to go (${pct}%)`;
    } else {
      $('#nextGoalPill').textContent = `${fmtNum(currentSubs)} subscribers reached`;
    }

    $('#subMilestoneTrack').innerHTML = displaySteps.map((st, idx) => {
      if (st.status === 'reached') {
        const days = (startDate && st.date) ? daysBetween(startDate, st.date) : null;
        const prevDate = idx > 0 ? displaySteps[idx - 1].date : startDate;
        const stepDays = (prevDate && st.date) ? daysBetween(prevDate, st.date) : null;
        const subText = stepDays != null
          ? (idx === 0 ? `${days}d from UT start` : `+${stepDays}d after prev`)
          : 'Reached';
        return `
          <div class="ms-step reached">
            <div class="ms-top">
              <span class="ms-target">${fmtNum(st.target)}</span>
              <span class="ms-badge">REACHED ✓</span>
            </div>
            <span class="ms-date">${esc(st.date ? fmtDateShort(st.date) : 'Achieved')}</span>
            <span class="ms-sub">${esc(subText)}</span>
          </div>
        `;
      }

      const span = Math.max(1, st.target - prevMark);
      const pct = Math.max(2, Math.min(100, Math.round(((currentSubs - prevMark) / span) * 100)));
      return `
        <div class="ms-step next">
          <div class="ms-top">
            <span class="ms-target">${fmtNum(st.target)}</span>
            <span class="ms-badge">NEXT GOAL</span>
          </div>
          <span class="ms-date">${fmtNum(currentSubs)} / ${fmtNum(st.target)}</span>
          <div class="ms-progress"><span style="width:${pct}%"></span></div>
          <span class="ms-sub">${fmtNum(st.target - currentSubs)} subscribers to go</span>
        </div>
      `;
    }).join('');
  }

  /* =========================================================================
   * RENDER: YEAR-BY-YEAR, FORMAT SPLIT, WEEKLY CADENCE & QUICK FACTS
   * ========================================================================= */
  function renderYearlyAndMix(data, rangedRows) {
    const history = (rangedRows && rangedRows.length) ? rangedRows : (data.history || []);
    const videos = data.videos || [];
    const yearlyEl = $('#yearlyList');

    // Year-by-year breakdown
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

    // Day-of-week average views bar chart (Mon -> Sun)
    const order = [1, 2, 3, 4, 5, 6, 0];
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const sumDow = Array(7).fill(0);
    const cntDow = Array(7).fill(0);
    for (const r of history) {
      const dow = new Date(r.date + 'T00:00:00Z').getUTCDay();
      sumDow[dow] += r.views || 0;
      cntDow[dow] += 1;
    }
    const dowStats = order.map((idx) => ({
      name: names[idx],
      avg: cntDow[idx] ? Math.round(sumDow[idx] / cntDow[idx]) : 0,
    }));
    const maxDow = Math.max(1, ...dowStats.map((x) => x.avg));
    const peakDow = [...dowStats].sort((a, b) => b.avg - a.avg)[0];
    $('#rhythmPeakLabel').textContent = `Peak: ${peakDow.name} (${fmtNum(peakDow.avg)}/day)`;

    $('#dowBars').innerHTML = dowStats.map((d) => {
      const pct = Math.max(10, Math.round((d.avg / maxDow) * 100));
      const cls = d.name === peakDow.name ? 'dow-col peak' : 'dow-col';
      return `
        <div class="${cls}">
          <span class="dow-val">${fmtCompact(d.avg)}</span>
          <div class="dow-bar-track"><div class="dow-bar" style="height:${pct}%"></div></div>
          <span class="dow-lbl">${d.name}</span>
        </div>
      `;
    }).join('');

    // Quick Facts Strip (Impressions/CTR, Best Month Views, Best Month Subs)
    const monthly = aggregateSeries(history, 'monthly', []);
    let bestViewsM = monthly[0];
    let bestSubsM = monthly[0];
    for (const mo of monthly) {
      if (mo.views > bestViewsM.views) bestViewsM = mo;
      if (mo.subsDelta > bestSubsM.subsDelta) bestSubsM = mo;
    }

    const withImpr = videos.filter((v) => (v.impressions || 0) > 0);
    const totalImpr = withImpr.reduce((s, v) => s + v.impressions, 0);
    const weightedClicks = withImpr.reduce((s, v) => s + (v.impressions * (v.ctr || 0) / 100), 0);
    const avgCtr = totalImpr > 0 ? ((weightedClicks / totalImpr) * 100).toFixed(1) : null;

    const facts = [
      {
        label: 'Best Month (Views)',
        val: bestViewsM ? fmtCompact(bestViewsM.views) : '—',
        sub: bestViewsM ? bestViewsM.label : '—',
      },
      {
        label: 'Best Month (Subs)',
        val: bestSubsM ? fmtSigned(bestSubsM.subsDelta) : '—',
        sub: bestSubsM ? bestSubsM.label : '—',
      },
      {
        label: 'Impressions · CTR',
        val: totalImpr ? fmtCompact(totalImpr) : '—',
        sub: avgCtr ? `${avgCtr}% avg CTR` : `${fmtCompact(totalCatViews / Math.max(1, videos.length))} avg/video`,
      },
    ];

    $('#quickFactsStrip').innerHTML = facts.map((f) => `
      <div class="fact-chip">
        <span>${esc(f.label)}</span>
        <strong>${esc(f.val)}</strong>
        <small>${esc(f.sub)}</small>
      </div>
    `).join('');
  }

  /* =========================================================================
   * RENDER: CHANNEL RECORDS & HALL OF FAME
   * ========================================================================= */
  function renderRecords(data) {
    const videos = data.videos || [];
    if (!videos.length) return;

    const byViews = [...videos].sort((a, b) => (b.views || 0) - (a.views || 0))[0];
    const bySubs = [...videos].filter((v) => v.subsGained != null).sort((a, b) => b.subsGained - a.subsGained)[0];
    const byLikes = [...videos].filter((v) => v.likes != null).sort((a, b) => b.likes - a.likes)[0];
    const byComments = [...videos].filter((v) => v.comments != null).sort((a, b) => b.comments - a.comments)[0];
    const byCtr = [...videos].filter((v) => (v.impressions || 0) >= 1000 && v.ctr != null).sort((a, b) => b.ctr - a.ctr)[0];
    const byDur = [...videos].filter((v) => (v.durationSec || 0) > 0).sort((a, b) => b.durationSec - a.durationSec)[0];

    const records = [
      byViews && {
        kicker: 'Most Viewed Film',
        stat: `${fmtNum(byViews.views)} views`,
        video: byViews,
      },
      bySubs && {
        kicker: 'Top Subscriber Magnet',
        stat: `+${fmtNum(bySubs.subsGained)} subs`,
        video: bySubs,
      },
      byLikes && {
        kicker: 'Most Liked Upload',
        stat: `♥ ${fmtNum(byLikes.likes)} likes`,
        video: byLikes,
      },
      byComments && {
        kicker: 'Most Discussed',
        stat: `${fmtNum(byComments.comments)} comments`,
        video: byComments,
      },
      byCtr && {
        kicker: 'Highest CTR (1K+ Impr.)',
        stat: `${byCtr.ctr.toFixed(1)}% CTR`,
        video: byCtr,
      },
      byDur && {
        kicker: 'Longest Production',
        stat: fmtDuration(byDur.durationSec),
        video: byDur,
      },
    ].filter(Boolean);

    $('#recordsGrid').innerHTML = records.map((rec) => {
      const v = rec.video;
      const thumb = v.thumbnail || `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg`;
      return `
        <a class="record-card" href="${esc(v.url || `https://www.youtube.com/watch?v=${v.id}`)}" target="_blank" rel="noopener">
          <img class="record-thumb" src="${esc(thumb)}" alt="" loading="lazy">
          <div class="record-body">
            <span class="record-kicker">${esc(rec.kicker)}</span>
            <strong class="record-stat">${esc(rec.stat)}</strong>
            <span class="record-title" title="${esc(v.title)}">${esc(v.title)}</span>
          </div>
        </a>
      `;
    }).join('');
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
      if (state.videoSort === 'newest') return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
      if (state.videoSort === 'likes') return (b.likes ?? -1) - (a.likes ?? -1) || (b.views || 0) - (a.views || 0);
      if (state.videoSort === 'comments') return (b.comments ?? -1) - (a.comments ?? -1) || (b.views || 0) - (a.views || 0);
      if (state.videoSort === 'subs') return (b.subsGained ?? -1) - (a.subsGained ?? -1) || (b.views || 0) - (a.views || 0);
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
      const pub = v.publishedAt ? fmtDateShort(v.publishedAt) : '';
      const thumb = v.thumbnail || `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg`;

      const extras = [];
      if (v.likes != null) extras.push(`♥ ${fmtCompact(v.likes)}`);
      if (v.comments != null && v.comments > 0) extras.push(`💬 ${fmtCompact(v.comments)}`);
      if (v.subsGained != null && v.subsGained > 0) extras.push(`${fmtSigned(v.subsGained)} subs`);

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
              <span>${esc(pub)}</span>
            </div>
            ${extras.length ? `<div class="video-meta-row"><span>${esc(extras.join(' · '))}</span></div>` : ''}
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
   * MAIN RENDER & EVENT WIRING
   * ========================================================================= */
  function renderAll() {
    if (!state.data) return;
    const rangedRows = filterHistoryByRange(state.data.history || [], state.range);
    renderHeaderAndKpis(state.data, rangedRows);
    renderMainChart(state.data, rangedRows);
    renderSubMilestones(state.data);
    renderYearlyAndMix(state.data, rangedRows);
    renderRecords(state.data);
    renderVideos(state.data);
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
    wireSegmented('#metricSeg', 'metric', (v) => { state.metric = v; renderMainChart(state.data, filterHistoryByRange(state.data.history || [], state.range)); });
    wireSegmented('#granSeg', 'gran', (v) => { state.gran = v; renderMainChart(state.data, filterHistoryByRange(state.data.history || [], state.range)); });
    wireSegmented('#yearlyMetricSeg', 'ymetric', (v) => {
      state.yearlyMetric = v;
      renderYearlyAndMix(state.data, filterHistoryByRange(state.data.history || [], state.range));
    });
    wireSegmented('#videoTypeSeg', 'vtype', (v) => { state.videoType = v; state.videoLimit = PAGE_SIZE; renderVideos(state.data); });
    wireSegmented('#videoSortSeg', 'vsort', (v) => { state.videoSort = v; state.videoLimit = PAGE_SIZE; renderVideos(state.data); });

    $('#videoSearch').addEventListener('input', (e) => {
      state.videoSearch = e.target.value;
      state.videoLimit = PAGE_SIZE;
      renderVideos(state.data);
    });

    $('#btnShowMoreVideos').addEventListener('click', () => {
      state.videoLimit += PAGE_SIZE;
      renderVideos(state.data);
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch(`${DATA_URL}?v=${Math.floor(Date.now() / 60000)}`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      renderAll();
    } catch (err) {
      setStatus('err', 'FAILED TO LOAD DATA/STATS.JSON');
      showNotice(`Could not load <code>${DATA_URL}</code> (${esc(err.message)}).`);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
