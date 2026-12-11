#!/usr/bin/env node
/**
 * YouTube Studio CSV / ZIP Importer for bustacell.github.io (/youtube/)
 * Zero npm dependencies (Node 20+).
 *
 * Usage:
 *   node scripts/import-youtube-studio.mjs <path-to-studio-export.zip | folder | file.csv> [more paths...]
 *   Optional flags:
 *     --current-subs=1234     Anchor current total subscribers (if API hasn't run yet)
 *     --current-views=123456  Anchor current total channel views
 *     --video-count=95        Anchor total published video count
 *
 * Supports both English and German YouTube Studio CSV exports:
 *   - Date-grouped "Table data.csv" / "Tabellendaten.csv" (best: Views + Subscribers + Watch time)
 *   - Daily "Totals.csv" / "Gesamtergebnisse.csv"
 *   - Content/Video-grouped "Table data.csv" / "Tabellendaten.csv" (enriches per-video catalog)
 */

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { recalculateHistoryTotals } from './update-youtube-stats.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'youtube', 'data', 'stats.json');

function printUsage() {
  console.log(`
YouTube Studio CSV/ZIP Importer -> youtube/data/stats.json

Usage:
  node scripts/import-youtube-studio.mjs <export.zip | folder | file.csv> [...]

Optional flags:
  --current-subs=<N>     Set current total subscribers to back-calculate cumulative curve
  --current-views=<N>    Set current total channel views
  --video-count=<N>      Set current total video count
  --since=<YYYY-MM-DD>   Keep history & videos on/after this date (default: 2020-05-16; use "all" for full lifetime)

How to export 6 years from YouTube Studio:
  1. Open studio.youtube.com -> Analytics -> Advanced mode (Erweiterter Modus)
  2. Set date range to Lifetime (Seit Erstellung) or custom 6-year window
  3. Switch the table tab to "Date" (Datum) to get daily Views, Watch time & Subscribers together
  4. Click Export (top right) -> Comma-separated values (.csv) -> downloads a .zip
  5. Run this script with that .zip file (you can also pass a Content-tab export to enrich videos)
`);
}

function stripBom(str) {
  return str.charCodeAt(0) === 0xfeff ? str.slice(1) : str;
}

function detectDelimiter(headerLine) {
  let commas = 0;
  let semis = 0;
  let inQ = false;
  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') inQ = !inQ;
    else if (!inQ) {
      if (ch === ',') commas++;
      else if (ch === ';') semis++;
    }
  }
  return semis > commas ? ';' : ',';
}

function parseCsv(rawText) {
  const text = stripBom(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const firstNl = text.indexOf('\n');
  const firstLine = firstNl >= 0 ? text.slice(0, firstNl) : text;
  const delim = detectDelimiter(firstLine);

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  if (rows.length < 2) return { headers: [], records: [] };

  const headers = rows[0].map((h) => h.trim());
  const records = rows.slice(1).map((cols) => {
    const obj = {};
    for (let i = 0; i < headers.length; i++) {
      obj[headers[i]] = (cols[i] ?? '').trim();
    }
    return obj;
  });
  return { headers, records };
}

function normHeader(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNumber(val) {
  if (val == null) return null;
  let s = String(val).trim();
  if (!s || s === '-' || s === '—' || s === '--') return null;
  s = s.replace(/%$/, '').replace(/\s+/g, '');

  // Handle German/EU vs US number formatting cleanly
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      // 1.234,56 -> 1234.56
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      // 1,234.56 -> 1234.56
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Could be decimal comma (12,34) or thousands separator (1,234)
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length !== 3) {
      s = s.replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  }

  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const MONTH_MAP = {
  jan: 1, feb: 2, mar: 3, mär: 3, apr: 4, may: 5, mai: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12,
};

function parseDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;

  // YYYY-MM-DD (ISO)
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  // DD.MM.YYYY (German)
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  if (m) {
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }

  // Mon DD, YYYY (English Studio publish date, e.g. "May 12, 2024")
  m = /^([A-Za-zÄÖÜäöü]{3,})\s+(\d{1,2}),?\s+(\d{4})$/.exec(s);
  if (m) {
    const mon = MONTH_MAP[m[1].slice(0, 3).toLowerCase()];
    if (mon) return `${m[3]}-${String(mon).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  }

  // DD. Mon YYYY (German publish date, e.g. "12. Mai 2024")
  m = /^(\d{1,2})\.?\s+([A-Za-zÄÖÜäöü]{3,})\.?\s+(\d{4})$/.exec(s);
  if (m) {
    const mon = MONTH_MAP[m[2].slice(0, 3).toLowerCase()];
    if (mon) return `${m[3]}-${String(mon).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }

  return null;
}

function findColumn(headers, candidates) {
  const normList = headers.map((h) => ({ raw: h, norm: normHeader(h) }));
  for (const cand of candidates) {
    const hit = normList.find((x) => x.norm === cand);
    if (hit) return hit.raw;
  }
  for (const cand of candidates) {
    const hit = normList.find((x) => x.norm.startsWith(cand));
    if (hit) return hit.raw;
  }
  return null;
}

function extractZip(zipPath, targetDir) {
  if (process.platform === 'win32') {
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${targetDir.replace(/'/g, "''")}' -Force`,
    ], { stdio: 'pipe' });
  } else {
    execFileSync('unzip', ['-oq', zipPath, '-d', targetDir], { stdio: 'pipe' });
  }
}

async function collectCsvFiles(inputPaths, tempDirs) {
  const csvFiles = [];

  async function walk(p) {
    const stat = await fs.stat(p);
    if (stat.isDirectory()) {
      const entries = await fs.readdir(p, { withFileTypes: true });
      for (const e of entries) {
        await walk(path.join(p, e.name));
      }
    } else if (p.toLowerCase().endsWith('.zip')) {
      const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'yt-studio-'));
      tempDirs.push(tmp);
      extractZip(p, tmp);
      await walk(tmp);
    } else if (p.toLowerCase().endsWith('.csv')) {
      csvFiles.push(p);
    }
  }

  for (const p of inputPaths) {
    await walk(path.resolve(p));
  }
  return csvFiles;
}

function classifyCsv(filePath, headers) {
  const base = path.basename(filePath).toLowerCase();
  const dateCol = findColumn(headers, ['date', 'datum']);
  const contentCol = findColumn(headers, ['content', 'inhalt', 'videos', 'video']);
  const titleCol = findColumn(headers, ['video title', 'videotitel']);

  // Skip per-video daily chart breakdown if it mixes Content + Date
  if (dateCol && contentCol) {
    return { kind: 'chart-entity', dateCol, contentCol };
  }
  if (contentCol || titleCol) {
    return { kind: 'videos', contentCol, titleCol };
  }
  if (dateCol) {
    const priority = /table|tabellen/.test(base) ? 2 : /total|gesamt/.test(base) ? 1 : 0;
    return { kind: 'daily', dateCol, priority };
  }
  return { kind: 'unknown' };
}

async function loadOrInitData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {
      schemaVersion: 1,
      channel: {
        id: 'UC4-L5hYz8TsFAzuUN4xvjNg',
        handle: '@bustacell',
        title: 'bustacell',
        url: 'https://www.youtube.com/channel/UC4-L5hYz8TsFAzuUN4xvjNg',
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
}

async function main() {
  const args = process.argv.slice(2);
  const inputPaths = [];
  const flags = {};

  for (const a of args) {
    if (a === '-h' || a === '--help') {
      printUsage();
      process.exit(0);
    } else if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      flags[k] = v;
    } else {
      inputPaths.push(a);
    }
  }

  if (!inputPaths.length) {
    printUsage();
    process.exit(1);
  }

  const tempDirs = [];
  try {
    const csvFiles = await collectCsvFiles(inputPaths, tempDirs);
    if (!csvFiles.length) {
      throw new Error('No .csv files found in the provided path(s).');
    }

    const data = await loadOrInitData();
    const sinceFlag = flags.since ?? data.channel.eraStart ?? '2020-05-16';
    const sinceDate = (sinceFlag && sinceFlag.toLowerCase() !== 'all' && /^\d{4}-\d{2}-\d{2}$/.test(sinceFlag))
      ? sinceFlag
      : null;
    if (sinceDate) data.channel.eraStart = sinceDate;
    else delete data.channel.eraStart;

    if (flags['current-subs'] != null) data.channel.subscribers = Number(flags['current-subs']);
    if (flags['current-views'] != null) data.channel.totalViews = Number(flags['current-views']);
    if (flags['video-count'] != null) data.channel.videoCount = Number(flags['video-count']);

    const historyByDate = new Map(data.history.map((r) => [r.date, { ...r }]));
    const videosById = new Map(data.videos.map((v) => [v.id, { ...v }]));

    // Parse all CSVs and sort so higher-priority Date tables apply after Totals
    const parsedFiles = [];
    for (const f of csvFiles) {
      const content = await fs.readFile(f, 'utf8');
      const { headers, records } = parseCsv(content);
      const cls = classifyCsv(f, headers);
      parsedFiles.push({ file: f, headers, records, cls });
    }
    parsedFiles.sort((a, b) => (a.cls.priority ?? 0) - (b.cls.priority ?? 0));

    let importedDays = 0;
    let importedVideos = 0;
    let minDate = null;
    let maxDate = null;

    for (const pf of parsedFiles) {
      const { file, headers, records, cls } = pf;
      const shortName = path.basename(file);

      if (cls.kind === 'daily') {
        const colViews = findColumn(headers, ['views', 'aufrufe']);
        const colSubs = findColumn(headers, ['subscribers', 'abonnenten']);
        const colSubsGained = findColumn(headers, ['subscribers gained', 'gewonnene abonnenten']);
        const colSubsLost = findColumn(headers, ['subscribers lost', 'verlorene abonnenten']);
        const colWatch = findColumn(headers, ['watch time (hours)', 'wiedergabezeit (stunden)']);
        const colImpr = findColumn(headers, ['impressions', 'thumbnail-impressionen', 'impressionen']);
        const colCtr = findColumn(headers, ['impressions click-through rate (%)', 'thumbnail-klickrate (%)', 'klickrate der impressionen (%)']);

        let rowsAdded = 0;
        for (const rec of records) {
          const rawDate = rec[cls.dateCol];
          if (!rawDate || /^(total|gesamt)$/i.test(rawDate)) continue;
          const date = parseDate(rawDate);
          if (!date) continue;

          const existing = historyByDate.get(date) || { date };
          const next = { ...existing, date, source: existing.source === 'api' ? 'studio+api' : 'studio' };

          const v = colViews ? parseNumber(rec[colViews]) : null;
          const sNet = colSubs ? parseNumber(rec[colSubs]) : null;
          const sGain = colSubsGained ? parseNumber(rec[colSubsGained]) : null;
          const sLost = colSubsLost ? parseNumber(rec[colSubsLost]) : null;
          const wh = colWatch ? parseNumber(rec[colWatch]) : null;
          const imp = colImpr ? parseNumber(rec[colImpr]) : null;
          const ctr = colCtr ? parseNumber(rec[colCtr]) : null;

          if (v !== null) next.views = Math.round(v);
          if (sGain !== null) next.subsGained = Math.round(sGain);
          if (sLost !== null) next.subsLost = Math.round(sLost);
          if (sNet !== null) next.subsDelta = Math.round(sNet);
          else if (sGain !== null && sLost !== null) next.subsDelta = Math.round(sGain - sLost);
          if (wh !== null) next.watchHours = Math.round(wh * 100) / 100;
          if (imp !== null) next.impressions = Math.round(imp);
          if (ctr !== null) next.ctr = Math.round(ctr * 100) / 100;

          historyByDate.set(date, next);
          rowsAdded++;
          if (!minDate || date < minDate) minDate = date;
          if (!maxDate || date > maxDate) maxDate = date;
        }
        importedDays += rowsAdded;
        console.log(`[DAILY] ${shortName}: merged ${rowsAdded} daily rows.`);
      } else if (cls.kind === 'videos') {
        const colId = cls.contentCol;
        const colTitle = cls.titleCol;
        const colPub = findColumn(headers, ['video publish time', 'veröffentlichungszeitpunkt des videos', 'published']);
        const colDur = findColumn(headers, ['duration', 'dauer']);
        const colViews = findColumn(headers, ['views', 'aufrufe']);
        const colWatch = findColumn(headers, ['watch time (hours)', 'wiedergabezeit (stunden)']);
        const colSubs = findColumn(headers, ['subscribers', 'abonnenten']);
        const colImpr = findColumn(headers, ['impressions', 'thumbnail-impressionen', 'impressionen']);
        const colCtr = findColumn(headers, ['impressions click-through rate (%)', 'thumbnail-klickrate (%)', 'klickrate der impressionen (%)']);

        let count = 0;
        for (const rec of records) {
          const id = colId ? rec[colId] : '';
          if (!id || /^(total|gesamt)$/i.test(id) || id.length < 8) continue;

          const prev = videosById.get(id) || {};
          const title = (colTitle && rec[colTitle]) || prev.title || '';
          const pubDate = colPub ? parseDate(rec[colPub]) : null;
          const dur = colDur ? parseNumber(rec[colDur]) : null;
          const views = colViews ? parseNumber(rec[colViews]) : null;
          const wh = colWatch ? parseNumber(rec[colWatch]) : null;
          const subs = colSubs ? parseNumber(rec[colSubs]) : null;
          const imp = colImpr ? parseNumber(rec[colImpr]) : null;
          const ctr = colCtr ? parseNumber(rec[colCtr]) : null;
          const isShort = prev.isShort ?? (/#shorts?\b/i.test(title) || (dur !== null && dur > 0 && dur <= 61));

          videosById.set(id, {
            ...prev,
            id,
            title,
            publishedAt: prev.publishedAt || (pubDate ? `${pubDate}T00:00:00Z` : null),
            url: prev.url || (isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`),
            thumbnail: prev.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
            isShort,
            views: views !== null ? Math.max(Math.round(views), prev.views ?? 0) : (prev.views ?? 0),
            durationSec: prev.durationSec ?? (dur !== null ? Math.round(dur) : null),
            ...(wh !== null ? { watchHours: Math.round(wh * 100) / 100 } : {}),
            ...(subs !== null ? { subsGained: Math.round(subs) } : {}),
            ...(imp !== null ? { impressions: Math.round(imp) } : {}),
            ...(ctr !== null ? { ctr: Math.round(ctr * 100) / 100 } : {}),
          });
          count++;
        }
        importedVideos += count;
        console.log(`[VIDEOS] ${shortName}: merged ${count} video rows.`);
      } else {
        console.log(`[SKIP] ${shortName} (${cls.kind})`);
      }
    }

    data.history = [...historyByDate.values()]
      .filter((r) => !sinceDate || r.date >= sinceDate)
      .sort((a, b) => a.date.localeCompare(b.date));
    data.videos = [...videosById.values()]
      .filter((v) => !sinceDate || !v.publishedAt || v.publishedAt.slice(0, 10) >= sinceDate)
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

    recalculateHistoryTotals(data, { forceReanchor: true });

    data.meta = data.meta || { sources: {} };
    data.meta.sources = data.meta.sources || {};
    data.meta.sources.studioImportAt = new Date().toISOString();
    if (data.history.length) {
      data.meta.sources.studioRange = { from: data.history[0].date, to: data.history.at(-1).date };
    } else if (minDate && maxDate) {
      data.meta.sources.studioRange = { from: minDate, to: maxDate };
    }
    data.meta.updatedAt = new Date().toISOString();

    await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
    // Compact one-line-per-entry serialization for clean git diffs & fast page loads
    const serialized =
      '{\n' +
      `  "schemaVersion": ${JSON.stringify(data.schemaVersion)},\n` +
      `  "channel": ${JSON.stringify(data.channel, null, 2).replace(/\n/g, '\n  ')},\n` +
      `  "meta": ${JSON.stringify(data.meta, null, 2).replace(/\n/g, '\n  ')},\n` +
      `  "history": [\n${data.history.map((r) => '    ' + JSON.stringify(r)).join(',\n')}\n  ],\n` +
      `  "videos": [\n${data.videos.map((v) => '    ' + JSON.stringify(v)).join(',\n')}\n  ]\n` +
      '}\n';
    await fs.writeFile(DATA_PATH, serialized, 'utf8');

    console.log(
      `\n[OK] Imported ${importedDays} daily rows & ${importedVideos} video rows into youtube/data/stats.json\n` +
      `     History span: ${data.history[0]?.date || 'none'} -> ${data.history.at(-1)?.date || 'none'} (${data.history.length} total days)\n` +
      `     Videos in catalog: ${data.videos.length}`
    );
  } finally {
    for (const d of tempDirs) {
      await fs.rm(d, { recursive: true, force: true }).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
