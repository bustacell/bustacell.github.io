#!/usr/bin/env node
/**
 * Daily YouTube stats updater for bustacell.github.io (/youtube/)
 * Zero npm dependencies (uses Node 20+ built-in fetch).
 *
 * Modes:
 *  - With YOUTUBE_API_KEY env var:
 *      Fetches channel stats + full uploads catalog from YouTube Data API v3,
 *      appends/updates today's daily snapshot in youtube/data/stats.json,
 *      and re-anchors cumulative totals across any YouTube Studio history.
 *  - Without YOUTUBE_API_KEY:
 *      Falls back to YouTube's official public Atom RSS feed to keep the
 *      latest 15 uploads and view counts fresh without requiring credentials.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'youtube', 'data', 'stats.json');

const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID || 'UC4-L5hYz8TsFAzuUN4xvjNg';
const API_KEY = (process.env.YOUTUBE_API_KEY || '').trim();
const MAX_VIDEO_PAGES = Number(process.env.YOUTUBE_MAX_PAGES || 30); // up to 1,500 videos

function defaultData() {
  return {
    schemaVersion: 1,
    channel: {
      id: CHANNEL_ID,
      handle: '@bustacell',
      title: 'bustacell',
      url: `https://www.youtube.com/channel/${CHANNEL_ID}`,
      publishedAt: '2006-09-02T08:29:16+00:00',
      description: '',
      avatar: null,
      subscribers: null,
      subscribersHidden: false,
      totalViews: null,
      videoCount: null,
      watchHours: null,
    },
    meta: {
      updatedAt: null,
      sources: {
        studioImportAt: null,
        studioRange: null,
        apiUpdatedAt: null,
        rssUpdatedAt: null,
      },
    },
    history: [],
    videos: [],
  };
}

async function loadData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const base = defaultData();
    return {
      ...base,
      ...parsed,
      channel: { ...base.channel, ...(parsed.channel || {}) },
      meta: {
        ...base.meta,
        ...(parsed.meta || {}),
        sources: { ...base.meta.sources, ...(parsed.meta?.sources || {}) },
      },
      history: Array.isArray(parsed.history) ? parsed.history : [],
      videos: Array.isArray(parsed.videos) ? parsed.videos : [],
    };
  } catch {
    return defaultData();
  }
}

async function saveData(data) {
  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  const serialized =
    '{\n' +
    `  "schemaVersion": ${JSON.stringify(data.schemaVersion)},\n` +
    `  "channel": ${JSON.stringify(data.channel, null, 2).replace(/\n/g, '\n  ')},\n` +
    `  "meta": ${JSON.stringify(data.meta, null, 2).replace(/\n/g, '\n  ')},\n` +
    `  "history": [\n${data.history.map((r) => '    ' + JSON.stringify(r)).join(',\n')}\n  ],\n` +
    `  "videos": [\n${data.videos.map((v) => '    ' + JSON.stringify(v)).join(',\n')}\n  ]\n` +
    '}\n';
  await fs.writeFile(DATA_PATH, serialized, 'utf8');
}

function isoDateUTC(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function parseIsoDuration(iso) {
  if (!iso) return null;
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso);
  if (!m) return null;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
}

function decodeXml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

/**
 * Re-anchor cumulative subsTotal and totalViews on historical rows.
 * Walks backwards from the latest known total when available so Studio daily
 * deltas produce accurate historical cumulative curves.
 */
export function recalculateHistoryTotals(data, { forceReanchor = false } = {}) {
  const rows = data.history
    .filter((r) => r && /^\d{4}-\d{2}-\d{2}$/.test(r.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Deduplicate by date (merge keeping richer fields)
  const byDate = new Map();
  for (const r of rows) {
    const prev = byDate.get(r.date);
    byDate.set(r.date, prev ? { ...prev, ...r } : { ...r });
  }
  const sorted = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  data.history = sorted;

  if (!sorted.length) return;

  // Back-calculate subsTotal from latest authoritative total (only when re-anchoring or rows lack subsTotal)
  const needsSubsBackfill = forceReanchor || sorted.some((r) => typeof r.subsTotal !== 'number');
  const latestSubsAnchor =
    (typeof data.channel.subscribers === 'number' && !Number.isNaN(data.channel.subscribers))
      ? data.channel.subscribers
      : null;

  if (needsSubsBackfill && latestSubsAnchor !== null) {
    let running = latestSubsAnchor;
    for (let i = sorted.length - 1; i >= 0; i--) {
      const row = sorted[i];
      if (row.source === 'api' && typeof row.subsTotal === 'number') {
        running = row.subsTotal;
      } else if (forceReanchor || typeof row.subsTotal !== 'number') {
        row.subsTotal = Math.max(0, Math.round(running));
      } else {
        running = row.subsTotal;
      }
      const delta = typeof row.subsDelta === 'number' ? row.subsDelta : 0;
      running -= delta;
    }
  } else if (needsSubsBackfill) {
    // No authoritative total yet: accumulate forward from 0 if deltas exist
    const hasDeltas = sorted.some((r) => typeof r.subsDelta === 'number');
    if (hasDeltas) {
      let running = 0;
      for (const row of sorted) {
        running += typeof row.subsDelta === 'number' ? row.subsDelta : 0;
        if (typeof row.subsTotal !== 'number') {
          row.subsTotal = Math.max(0, Math.round(running));
        }
      }
    }
  }

  // Back-calculate totalViews from latest authoritative channel.totalViews
  const needsViewsBackfill = forceReanchor || sorted.some((r) => typeof r.totalViews !== 'number');
  const latestViewsAnchor =
    (typeof data.channel.totalViews === 'number' && !Number.isNaN(data.channel.totalViews))
      ? data.channel.totalViews
      : null;

  if (needsViewsBackfill && latestViewsAnchor !== null) {
    let running = latestViewsAnchor;
    for (let i = sorted.length - 1; i >= 0; i--) {
      const row = sorted[i];
      if (row.source === 'api' && typeof row.totalViews === 'number') {
        running = row.totalViews;
      } else if (forceReanchor || typeof row.totalViews !== 'number') {
        row.totalViews = Math.max(0, Math.round(running));
      } else {
        running = row.totalViews;
      }
      const dv = typeof row.views === 'number' ? row.views : 0;
      running -= dv;
    }
  }

  // Compute total watchHours across Studio history if available
  const whSum = sorted.reduce((acc, r) => acc + (typeof r.watchHours === 'number' ? r.watchHours : 0), 0);
  if (whSum > 0) {
    data.channel.watchHours = Math.round(whSum * 10) / 10;
  }
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'bustacell-github-io-youtube-updater/1.0' },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} for ${url.replace(/key=[^&]+/, 'key=***')}: ${body.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchPlaylistVideoIds(base, playlistId) {
  const ids = [];
  if (!playlistId) return ids;
  let pageToken = '';
  for (let page = 0; page < MAX_VIDEO_PAGES; page++) {
    const pUrl =
      `${base}/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(playlistId)}&maxResults=50` +
      (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '') +
      `&key=${encodeURIComponent(API_KEY)}`;
    let pRes;
    try {
      pRes = await fetchJson(pUrl);
    } catch (err) {
      // 404 simply means the channel has no items in that system playlist (e.g. UUSH/UULF)
      if (String(err.message || '').includes('HTTP 404')) break;
      throw err;
    }
    for (const item of pRes.items || []) {
      const vid = item.contentDetails?.videoId;
      if (vid) ids.push(vid);
    }
    pageToken = pRes.nextPageToken || '';
    if (!pageToken) break;
  }
  return ids;
}

async function updateFromApi(data) {
  const base = 'https://www.googleapis.com/youtube/v3';
  const chUrl = `${base}/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(CHANNEL_ID)}&key=${encodeURIComponent(API_KEY)}`;
  const chRes = await fetchJson(chUrl);
  const ch = chRes.items?.[0];
  if (!ch) throw new Error(`Channel ${CHANNEL_ID} not found in YouTube Data API v3.`);

  const stats = ch.statistics || {};
  const snippet = ch.snippet || {};
  const thumbs = snippet.thumbnails || {};

  data.channel.id = ch.id;
  data.channel.title = snippet.title || data.channel.title;
  if (snippet.customUrl) {
    data.channel.handle = snippet.customUrl.startsWith('@') ? snippet.customUrl : `@${snippet.customUrl}`;
    data.channel.url = `https://www.youtube.com/${data.channel.handle}`;
  }
  if (snippet.publishedAt) data.channel.publishedAt = snippet.publishedAt;
  if (snippet.description != null) data.channel.description = snippet.description;
  data.channel.avatar = thumbs.high?.url || thumbs.medium?.url || thumbs.default?.url || data.channel.avatar;

  data.channel.subscribersHidden = Boolean(stats.hiddenSubscriberCount);
  if (!data.channel.subscribersHidden && stats.subscriberCount != null) {
    data.channel.subscribers = Number(stats.subscriberCount);
  }
  if (stats.viewCount != null) data.channel.totalViews = Number(stats.viewCount);
  if (stats.videoCount != null) data.channel.videoCount = Number(stats.videoCount);

  // Upsert today's snapshot in history
  const today = isoDateUTC();
  const prevRow = [...data.history]
    .filter((r) => r.date < today)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  const existingIdx = data.history.findIndex((r) => r.date === today);
  const existing = existingIdx >= 0 ? data.history[existingIdx] : null;

  // Avoid an artificial dip when transitioning from an exact Studio count (e.g. 1221)
  // to YouTube Data API v3's 3-significant-digit rounded count (e.g. 1220).
  let effectiveSubs = data.channel.subscribers;
  if (
    typeof effectiveSubs === 'number' &&
    prevRow &&
    typeof prevRow.subsTotal === 'number' &&
    prevRow.subsTotal >= 1000
  ) {
    const step = prevRow.subsTotal >= 100000 ? 1000 : prevRow.subsTotal >= 10000 ? 100 : 10;
    if (Math.floor(prevRow.subsTotal / step) * step === effectiveSubs) {
      effectiveSubs = prevRow.subsTotal;
      data.channel.subscribers = effectiveSubs;
    }
  }

  const snap = {
    ...(existing || {}),
    date: today,
    subsTotal: effectiveSubs,
    totalViews: data.channel.totalViews,
    videoCount: data.channel.videoCount,
    source: existing?.source === 'studio' ? 'studio+api' : 'api',
  };

  if (existing?.source !== 'studio') {
    if (prevRow && typeof prevRow.totalViews === 'number' && typeof data.channel.totalViews === 'number') {
      snap.views = Math.max(0, data.channel.totalViews - prevRow.totalViews);
    }
    if (prevRow && typeof prevRow.subsTotal === 'number' && typeof effectiveSubs === 'number') {
      snap.subsDelta = effectiveSubs - prevRow.subsTotal;
    }
  }

  if (existingIdx >= 0) data.history[existingIdx] = snap;
  else data.history.push(snap);

  // Fetch uploads playlist + official YouTube system playlists for Shorts (UUSH) and regular Videos (UULF)
  const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
  const suffix = ch.id.startsWith('UC') ? ch.id.slice(2) : '';
  const shortsPlaylistId = suffix ? `UUSH${suffix}` : '';
  const longPlaylistId = suffix ? `UULF${suffix}` : '';

  const [videoIds, shortIdsList, longIdsList] = await Promise.all([
    fetchPlaylistVideoIds(base, uploadsId),
    fetchPlaylistVideoIds(base, shortsPlaylistId),
    fetchPlaylistVideoIds(base, longPlaylistId),
  ]);
  const shortIds = new Set(shortIdsList);
  const longIds = new Set(longIdsList);
  const hasAuthoritativeSplit = shortIds.size > 0 || longIds.size > 0;
  console.log(`[API] System playlists: ${videoIds.length} uploads, ${shortIds.size} Shorts (UUSH), ${longIds.size} regular Videos (UULF)`);

  // Batch fetch video details (50 per call)
  const existingVideos = new Map(data.videos.map((v) => [v.id, v]));
  const seenIds = new Set();

  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const vUrl = `${base}/videos?part=snippet,statistics,contentDetails&id=${encodeURIComponent(batch.join(','))}&key=${encodeURIComponent(API_KEY)}`;
    const vRes = await fetchJson(vUrl);
    for (const item of vRes.items || []) {
      const id = item.id;
      seenIds.add(id);
      const prev = existingVideos.get(id) || {};
      const sn = item.snippet || {};
      const st = item.statistics || {};
      const dur = parseIsoDuration(item.contentDetails?.duration);
      const title = sn.title || prev.title || '';
      const desc = sn.description || '';

      // Authoritative Shorts classification via YouTube's UUSH/UULF playlists
      // (never guess by duration <= 60s, since many landscape UT99 clips are under 1 minute)
      let isShort;
      if (shortIds.has(id)) isShort = true;
      else if (longIds.has(id)) isShort = false;
      else if (hasAuthoritativeSplit) isShort = false;
      else isShort = Boolean(/#shorts?\b/i.test(title) || /#shorts?\b/i.test(desc));

      const th = sn.thumbnails || {};
      const thumbnail =
        th.maxres?.url || th.standard?.url || th.high?.url || th.medium?.url ||
        prev.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

      existingVideos.set(id, {
        ...prev,
        id,
        title,
        publishedAt: sn.publishedAt || prev.publishedAt || null,
        url: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
        thumbnail,
        isShort,
        views: st.viewCount != null ? Number(st.viewCount) : (prev.views ?? 0),
        likes: st.likeCount != null ? Number(st.likeCount) : (prev.likes ?? null),
        comments: st.commentCount != null ? Number(st.commentCount) : (prev.comments ?? null),
        durationSec: dur ?? prev.durationSec ?? null,
      });
    }
  }

  // Also fix any older Studio-only entries that were previously misclassified by duration <= 61s
  if (hasAuthoritativeSplit) {
    for (const [id, v] of existingVideos) {
      if (!seenIds.has(id)) {
        const isShort = shortIds.has(id) || Boolean(/#shorts?\b/i.test(v.title || ''));
        v.isShort = isShort;
        v.url = isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
      }
    }
  }

  const eraStart = data.channel.eraStart || null;
  data.videos = [...existingVideos.values()]
    .filter((v) => !eraStart || !v.publishedAt || v.publishedAt.slice(0, 10) >= eraStart)
    .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

  data.meta.sources.apiUpdatedAt = new Date().toISOString();
  console.log(
    `[API] Channel "${data.channel.title}": ${data.channel.subscribers ?? 'hidden'} subs, ` +
    `${data.channel.totalViews ?? '?'} views, ${data.videos.length} videos (${seenIds.size} fetched)`
  );
}

async function updateFromRss(data) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(CHANNEL_ID)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'bustacell-github-io-youtube-updater/1.0' },
  });
  if (!res.ok) {
    throw new Error(`RSS fetch failed with HTTP ${res.status}`);
  }
  const xml = await res.text();

  const chTitleMatch = /<feed[\s\S]*?<title>([\s\S]*?)<\/title>/.exec(xml);
  if (chTitleMatch && !data.channel.title) {
    data.channel.title = decodeXml(chTitleMatch[1]);
  }
  const chPubMatch = /<feed[\s\S]*?<published>([\s\S]*?)<\/published>/.exec(xml);
  if (chPubMatch && !data.channel.publishedAt) {
    data.channel.publishedAt = chPubMatch[1].trim();
  }

  const existingVideos = new Map(data.videos.map((v) => [v.id, v]));
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  let count = 0;

  while ((match = entryRegex.exec(xml)) !== null) {
    const entry = match[1];
    const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(entry)?.[1]?.trim();
    if (!id) continue;
    count++;

    const title = decodeXml(/<title>([\s\S]*?)<\/title>/.exec(entry)?.[1]?.trim() || '');
    const link = /<link[^>]+href="([^"]+)"/.exec(entry)?.[1] || `https://www.youtube.com/watch?v=${id}`;
    const publishedAt = /<published>([^<]+)<\/published>/.exec(entry)?.[1]?.trim() || null;
    const thumb =
      /<media:thumbnail[^>]+url="([^"]+)"/.exec(entry)?.[1] ||
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const viewsStr = /<media:statistics[^>]+views="(\d+)"/.exec(entry)?.[1];
    const views = viewsStr != null ? Number(viewsStr) : null;
    const isShort = /\/shorts\//.test(link) || /#shorts?\b/i.test(title);

    const prev = existingVideos.get(id) || {};
    existingVideos.set(id, {
      ...prev,
      id,
      title: title || prev.title || '',
      publishedAt: publishedAt || prev.publishedAt || null,
      url: link,
      thumbnail: prev.thumbnail || thumb,
      isShort: prev.isShort ?? isShort,
      views: views != null ? Math.max(views, prev.views ?? 0) : (prev.views ?? 0),
    });
  }

  const eraStart = data.channel.eraStart || null;
  data.videos = [...existingVideos.values()]
    .filter((v) => !eraStart || !v.publishedAt || v.publishedAt.slice(0, 10) >= eraStart)
    .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
  data.meta.sources.rssUpdatedAt = new Date().toISOString();
  console.log(`[RSS] Merged ${count} latest videos from official YouTube Atom feed (total catalog: ${data.videos.length}).`);
}

async function main() {
  const data = await loadData();

  if (API_KEY) {
    await updateFromApi(data);
  } else {
    console.log('[INFO] YOUTUBE_API_KEY not set — running official RSS fallback only.');
    await updateFromRss(data);
  }

  recalculateHistoryTotals(data);
  data.meta.updatedAt = new Date().toISOString();
  await saveData(data);
  console.log(`[OK] Saved ${DATA_PATH}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error('[ERROR]', err.message || err);
    process.exit(1);
  });
}
