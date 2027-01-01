#!/usr/bin/env node
/**
 * Build /whats-new/: the list inside whats-new/index.html and the RSS feed whats-new/feed.xml.
 *
 * Sources
 *   data/releases.json        toolkit releases (kept fresh by update-releases.mjs)
 *   whats-new/updates.json    everything else, written by hand (see whats-new/README.md)
 *
 * The output depends on those two files only: no clock, no network, no download counts.
 * Nothing is written unless all input is valid, and unchanged files are left alone.
 *
 *   node scripts/build-news.mjs                 write
 *   node scripts/build-news.mjs --check         write nothing, exit 1 if the output is out of date
 *   node scripts/build-news.mjs --root <dir>    use another copy of the site (tests)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SITE = 'https://bustacell.github.io/';
export const PAGE = `${SITE}whats-new/`;
export const FEED_LIMIT = 50;

export const GAMES = {
  unreal: { name: 'Unreal', toolkit: 'Unreal AI Toolkit' },
  ut99: { name: 'UT99', toolkit: 'UT99 AI Toolkit' },
  ut2003: { name: 'UT2003', toolkit: 'UT2003 AI Toolkit' },
  ut2004: { name: 'UT2004', toolkit: 'UT2004 AI Toolkit' },
  ut3: { name: 'UT3', toolkit: 'UT3 AI Toolkit' },
  ut4: { name: 'UT4', toolkit: 'UT4 AI Toolkit' },
};
export const TYPES = {
  release: 'Toolkit release',
  download: 'Download',
  atlas: 'Map Atlas',
  film: 'Film',
  discovery: 'Discovery',
};
const TYPE_ORDER = Object.keys(TYPES);
const GAME_ORDER = Object.keys(GAMES);

/* ---------- text ---------- */

// Characters that XML 1.0 forbids even when escaped (control characters, lone surrogates, U+FFFE/F).
const XML_FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
export const escapeText = (s) =>
  String(s)
    .replace(XML_FORBIDDEN, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Plain text with `code` marks -> safe HTML. */
const inlineHtml = (s) => escapeText(s).replace(/`([^`]+)`/g, '<code>$1</code>');
/** Feed readers treat <description> as HTML, so the text is escaped once as HTML and once more as XML. */
const feedHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (s) => s.replace(/`/g, '');

/** Release bullets keep `code`; bold marks and links become their text. */
function cleanMarkdown(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\\\\/g, '\\')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The notes above "### Download" as a list of points. */
export function releaseNotes(body) {
  const raw = String(body || '').replace(/\r\n?/g, '\n');
  const cut = raw.search(/^#+\s*Download\b/im);
  const text = cut === -1 ? raw : raw.slice(0, cut);
  // update-releases.mjs keeps 1400 characters: without a Download heading the last point may be half a sentence.
  const truncated = cut === -1 && raw.length >= 1400;
  const bullets = [];
  const paragraphs = [];
  let open = null;
  for (const line of text.split('\n')) {
    const bullet = line.match(/^[-*]\s+(.*)$/);
    if (bullet) {
      bullets.push(bullet[1]);
      open = bullets;
    } else if (!line.trim() || /^#/.test(line)) {
      open = null;
    } else if (open) {
      open[open.length - 1] += ` ${line.trim()}`;
    } else {
      paragraphs.push(line.trim());
      open = paragraphs;
    }
  }
  const points = bullets.length ? bullets : paragraphs;
  if (truncated && points.length > 1) points.pop();
  return points.map(cleanMarkdown).filter(Boolean);
}

/* ---------- input ---------- */

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
function parseDate(value, where) {
  const ms = typeof value === 'string' && ISO.test(value) ? Date.parse(value) : NaN;
  if (Number.isNaN(ms)) throw new Error(`${where}: date must be a full time with a zone, like 2027-01-02T18:00:00Z (got ${JSON.stringify(value)})`);
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}
function absoluteUrl(value, where) {
  let url;
  try {
    url = new URL(value, PAGE);
  } catch {
    throw new Error(`${where}: bad address ${JSON.stringify(value)}`);
  }
  if (typeof value !== 'string' || !value || url.protocol !== 'https:') throw new Error(`${where}: address must be relative or https (got ${JSON.stringify(value)})`);
  return url.href;
}

export function releaseItems(data) {
  const items = [];
  for (const game of GAME_ORDER) {
    const releases = data?.repos?.[game]?.releases;
    if (!Array.isArray(releases) || !releases.length) throw new Error(`data/releases.json: no releases for ${game}`);
    for (const r of releases) {
      if (r.prerelease || r.draft) continue;
      const where = `data/releases.json ${game} ${r.tag_name}`;
      if (!/^[\w.+-]+$/.test(r.tag_name || '')) throw new Error(`${where}: bad tag`);
      absoluteUrl(r.html_url, where);
      const notes = releaseNotes(r.body);
      items.push({
        id: `release-${game}-${r.tag_name}`,
        date: parseDate(r.published_at, where),
        types: ['release'],
        games: [game],
        title: `${GAMES[game].toolkit} ${r.tag_name}`,
        points: notes.length ? notes : ['See the release page for details.'],
        links: [
          { label: 'Release page', url: r.html_url },
          { label: 'About this toolkit', url: `../toolkit/${game}/` },
        ],
      });
    }
  }
  return items;
}

export function curatedItems(data) {
  if (!Array.isArray(data?.updates)) throw new Error('whats-new/updates.json: "updates" must be a list');
  return data.updates.map((u, i) => {
    const where = `whats-new/updates.json #${i + 1} (${u?.id || 'no id'})`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(u.id || '') || u.id.startsWith('release-')) throw new Error(`${where}: id must be lower-case words with hyphens, not starting with "release-"`);
    for (const key of ['title', 'summary', 'source']) {
      if (typeof u[key] !== 'string' || !u[key].trim()) throw new Error(`${where}: "${key}" is missing`);
    }
    const list = (key, allowed) => {
      if (!Array.isArray(u[key]) || !u[key].length || new Set(u[key]).size !== u[key].length) throw new Error(`${where}: "${key}" must be a list without repeats`);
      for (const v of u[key]) if (!allowed.includes(v)) throw new Error(`${where}: unknown ${key} value "${v}" (use ${allowed.join(', ')})`);
      return u[key];
    };
    const types = list('types', TYPE_ORDER.filter((t) => t !== 'release'));
    const games = [...list('games', GAME_ORDER)].sort((a, b) => GAME_ORDER.indexOf(a) - GAME_ORDER.indexOf(b));
    if (!Array.isArray(u.links) || !u.links.length) throw new Error(`${where}: needs at least one link`);
    for (const l of u.links) {
      if (typeof l.label !== 'string' || !l.label.trim()) throw new Error(`${where}: a link has no label`);
      absoluteUrl(l.url, where);
    }
    if (u.image !== undefined) absoluteUrl(u.image, where);
    return { id: u.id, date: parseDate(u.date, where), types, games, title: u.title.trim(), points: [u.summary.trim()], links: u.links, image: u.image };
  });
}

/** Newest first. Equal times: by type, then game, then id, so the order never depends on the input order. */
export function compareItems(a, b) {
  const text = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  return (
    text(b.date, a.date) ||
    TYPE_ORDER.indexOf(a.types[0]) - TYPE_ORDER.indexOf(b.types[0]) ||
    GAME_ORDER.indexOf(a.games[0]) - GAME_ORDER.indexOf(b.games[0]) ||
    text(a.id, b.id)
  );
}

export function collect(releases, updates) {
  const items = [...releaseItems(releases), ...curatedItems(updates)].sort(compareItems);
  const seen = new Set();
  for (const { id } of items) {
    if (seen.has(id)) throw new Error(`id used twice: ${id}`);
    seen.add(id);
  }
  return items;
}

/* ---------- output ---------- */

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function renderItem(it) {
  const isRelease = it.types[0] === 'release';
  const external = (url) => new URL(url, PAGE).origin !== new URL(SITE).origin;
  const link = (l, text, cls = '') =>
    `<a${cls ? ` class="${cls}"` : ''} href="${escapeText(l.url)}"${external(l.url) ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  const body =
    it.points.length > 1
      ? `<ul>${it.points.map((p) => `<li>${inlineHtml(p)}</li>`).join('')}</ul>`
      : `<p>${inlineHtml(it.points[0])}</p>`;
  return `        <article class="wn-item${isRelease ? ' is-release' : ''}" id="${escapeText(it.id)}" data-types="${it.types.join(' ')}" data-games="${it.games.join(' ')}"${it.games.length === 1 ? ` data-era="${it.games[0]}"` : ''}>
          <div class="wn-body">
            <p class="wn-meta"><span class="wn-type">${it.types.map((t) => TYPES[t]).join(' · ')}</span> <span>${it.games.length === GAME_ORDER.length ? 'All six games' : it.games.map((g) => GAMES[g].name).join(', ')}</span></p>
            <h4>${link(it.links[0], escapeText(it.title))}</h4>
            ${body}
            <p class="wn-links">${it.links.map((l) => link(l, `${escapeText(l.label)}${external(l.url) ? ' ↗' : ' →'}`)).join(' ')} <a class="wn-perma" href="#${escapeText(it.id)}" aria-label="Link to this update: ${escapeText(it.title)}">Link</a></p>
          </div>${it.image ? `
          <img class="wn-img" src="${escapeText(it.image)}" alt="" width="320" height="180" loading="lazy" decoding="async">` : ''}
        </article>`;
}

export function renderList(items) {
  const out = [];
  let month = '';
  let day = '';
  for (const it of items) {
    const d = new Date(it.date);
    const m = it.date.slice(0, 7);
    const dd = it.date.slice(0, 10);
    if (dd !== day && day) out.push('      </div></section>');
    if (m !== month) {
      if (month) out.push('    </section>');
      out.push(`    <section class="wn-month" aria-labelledby="month-${m}">`, `      <h2 id="month-${m}">${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}</h2>`);
      month = m;
    }
    if (dd !== day) {
      out.push(`      <section class="wn-day" aria-labelledby="day-${dd}">`, `      <h3 id="day-${dd}"><time datetime="${dd}"><b>${d.getUTCDate()}</b> <span>${DAYS[d.getUTCDay()]}</span></time></h3>`, '      <div class="wn-items">');
      day = dd;
    }
    out.push(renderItem(it));
  }
  if (items.length) out.push('      </div></section>', '    </section>');
  return out.join('\n');
}

export function renderFeed(items) {
  const date = (iso) => new Date(iso).toUTCString();
  const entries = items.slice(0, FEED_LIMIT).map((it) => {
    const text = it.points.map(plain).join(it.points.every((p) => /[.!?]$/.test(p)) ? ' ' : ' · ');
    const categories = [...it.types.map((t) => TYPES[t]), ...it.games.map((g) => GAMES[g].name)];
    return `    <item>
      <title>${escapeText(it.title)}</title>
      <link>${escapeText(absoluteUrl(it.links[0].url, it.id))}</link>
      <guid isPermaLink="true">${escapeText(`${PAGE}#${it.id}`)}</guid>
      <pubDate>${date(it.date)}</pubDate>
${categories.map((c) => `      <category>${escapeText(c)}</category>`).join('\n')}
      <description>${escapeText(feedHtml(text))}</description>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>What's new · bustacell</title>
    <link>${PAGE}</link>
    <description>Toolkit releases, maps to play, Map Atlas updates, films and discoveries for six Unreal games.</description>
    <language>en</language>
    <lastBuildDate>${date(items[0].date)}</lastBuildDate>
    <atom:link href="${PAGE}feed.xml" rel="self" type="application/rss+xml"/>
${entries.join('\n')}
  </channel>
</rss>
`;
}

export function fillPage(html, items) {
  const fill = (source, name, content) => {
    const start = `<!-- news:${name} -->`;
    const end = `<!-- /news:${name} -->`;
    const a = source.indexOf(start);
    const b = source.indexOf(end);
    if (a === -1 || b < a || source.indexOf(start, a + 1) !== -1) throw new Error(`whats-new/index.html: marker ${start} … ${end} missing or doubled`);
    return source.slice(0, a + start.length) + content + source.slice(b);
  };
  return fill(fill(html, 'count', `${items.length} updates`), 'list', `\n${renderList(items)}\n    `);
}

const lf = (s) => s.replace(/\r\n/g, '\n');

export function build(root) {
  const read = (rel) => lf(fs.readFileSync(path.join(root, rel), 'utf8'));
  const items = collect(JSON.parse(read('data/releases.json')), JSON.parse(read('whats-new/updates.json')));
  return {
    items,
    files: {
      'whats-new/index.html': fillPage(read('whats-new/index.html'), items),
      'whats-new/feed.xml': renderFeed(items),
    },
  };
}

function main(argv) {
  const rootArg = argv.indexOf('--root');
  const root = rootArg === -1 ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') : path.resolve(argv[rootArg + 1]);
  const check = argv.includes('--check');
  const { items, files } = build(root);
  let stale = 0;
  for (const [rel, text] of Object.entries(files)) {
    const fp = path.join(root, rel);
    if (fs.existsSync(fp) && lf(fs.readFileSync(fp, 'utf8')) === text) {
      console.log(`${rel}: up to date`);
      continue;
    }
    stale++;
    if (check) console.log(`${rel}: OUT OF DATE, run node scripts/build-news.mjs`);
    else {
      fs.writeFileSync(fp, text, 'utf8');
      console.log(`${rel}: written`);
    }
  }
  console.log(`${items.length} updates, newest ${items[0].date}`);
  if (check && stale) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(`build-news: ${err.message}`);
    process.exitCode = 1;
  }
}
