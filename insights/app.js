/* bustacell Stealth Telemetry Observatory (/insights/)
 * Zero dependencies · Built-in read-only GoatCounter API · GitHub live telemetry · Natural Earth SVG map
 */
(() => {
  'use strict';

  const GC_BASE = 'https://bustacell.goatcounter.com';
  const GH_REPOS = {
    unreal: 'bustacell/unreal-ai-toolkit',
    ut99: 'bustacell/ut99-ai-toolkit',
    ut2003: 'bustacell/ut2003-ai-toolkit',
    ut2004: 'bustacell/ut2004-ai-toolkit',
    ut3: 'bustacell/ut3-ai-toolkit',
    ut4: 'bustacell/ut4-ai-toolkit',
  };
  // Strictly read-only ("Read statistics" only) GoatCounter API token
  const DEFAULT_TOKEN = 'x78uub73lyqjkgkbwkq51fss13xj4qxkvkc4k20xt8b2df8o5f';

  const PAGES = {
    main:     { key: 'main',     label: 'Portal Home · /',          short: 'Portal Home', color: '#2dd4bf', fillClass: 'fill-portal', ramp: ['#162033', '#155e59', '#2dd4bf', '#99f6e4'] },
    eras:     { key: 'eras',     label: '6 Era Hubs (/<era>/)',     short: '6 Era Hubs',  color: '#7fe3c8', fillClass: 'fill-portal', ramp: ['#162033', '#276b5a', '#7fe3c8', '#c4f7e8'] },
    toolkit:  { key: 'toolkit',  label: 'AI Toolkits (6 Eras)',     short: 'AI Toolkits', color: '#f4b740', fillClass: '',            ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    race:     { key: 'race',     label: '50 Caps, One Race',        short: '50 Caps',     color: '#ff5a48', fillClass: 'fill-race',   ramp: ['#162033', '#7a2c26', '#ff5a48', '#ffa397'] },
    atlas:    { key: 'atlas',    label: 'Map Atlas (6 Eras)',       short: 'Map Atlas',   color: '#52d3ff', fillClass: 'fill-cyan',   ramp: ['#162033', '#1c5d78', '#52d3ff', '#b4eeff'] },
    bots:     { key: 'bots',     label: 'Observatory · Bots (6 Eras)',  short: 'Obs Bots',  color: '#ff8c38', fillClass: 'fill-bots',   ramp: ['#162033', '#7a441a', '#ff8c38', '#ffc89b'] },
    sounds:   { key: 'sounds',   label: 'Observatory · Audio (6 Eras)', short: 'Obs Audio', color: '#f472b6', fillClass: 'fill-sounds', ramp: ['#162033', '#783459', '#f472b6', '#fbcfe8'] },
    discords: { key: 'discords', label: 'UT99 Discord Directory',   short: 'Discords',    color: '#6c7aff', fillClass: 'fill-discords', ramp: ['#162033', '#313a85', '#6c7aff', '#c4cbff'] },
    youtube:  { key: 'youtube',  label: 'YouTube Telemetry',        short: 'YouTube',     color: '#3ddc97', fillClass: 'fill-green',  ramp: ['#162033', '#1a6646', '#3ddc97', '#a7f3d0'] },
    insights: { key: 'insights', label: 'Insights Observatory',     short: 'Insights',    color: '#a78bfa', fillClass: 'fill-violet', ramp: ['#162033', '#4f3a8a', '#a78bfa', '#ddd6fe'] },
    other:    { key: 'other',    label: 'Other Paths',              short: 'Other',       color: '#64748b', fillClass: '',            ramp: ['#162033', '#3b4a62', '#64748b', '#cbd5e1'] },
    total:    { key: 'total',    label: 'Total Tracked',            short: 'Total',       color: '#e8edf8', fillClass: '',            ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
  };

  const SUB_SCOPES = {
    'eras:unreal':    { parent: 'eras',    chip: 'Unreal', label: 'Unreal Era Hub (/unreal/)',            short: 'Unreal Hub',     color: '#7fe3c8', fillClass: 'fill-portal',  ramp: ['#162033', '#276b5a', '#7fe3c8', '#c4f7e8'] },
    'eras:ut99':      { parent: 'eras',    chip: 'UT99',   label: 'UT99 Era Hub (/ut99/)',                short: 'UT99 Hub',       color: '#f4b740', fillClass: '',             ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    'eras:ut2003':    { parent: 'eras',    chip: 'UT2003', label: 'UT2003 Era Hub (/ut2003/)',            short: 'UT2003 Hub',     color: '#b57dff', fillClass: 'fill-violet',  ramp: ['#162033', '#523482', '#b57dff', '#dcc2ff'] },
    'eras:ut2004':    { parent: 'eras',    chip: 'UT2004', label: 'UT2004 Era Hub (/ut2004/)',            short: 'UT2004 Hub',     color: '#38b6ff', fillClass: 'fill-cyan',    ramp: ['#162033', '#165580', '#38b6ff', '#8ad7ff'] },
    'eras:ut3':       { parent: 'eras',    chip: 'UT3',    label: 'UT3 Era Hub (/ut3/)',                  short: 'UT3 Hub',        color: '#ff7b29', fillClass: 'fill-amber',   ramp: ['#162033', '#7a3c16', '#ff7b29', '#ffba82'] },
    'eras:ut4':       { parent: 'eras',    chip: 'UT4',    label: 'UT4 Era Hub (/ut4/)',                  short: 'UT4 Hub',        color: '#2ee68a', fillClass: 'fill-emerald', ramp: ['#162033', '#15663e', '#2ee68a', '#8df7c3'] },
    'toolkit:hub':    { parent: 'toolkit', chip: 'Hub',    label: 'AI Toolkits Hub (/toolkit/)',         short: 'Toolkits Hub',   color: '#e8edf8', fillClass: '',             ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    'toolkit:unreal': { parent: 'toolkit', chip: 'Unreal', label: 'Unreal AI Toolkit (/toolkit/unreal/)',short: 'Unreal Toolkit', color: '#7fe3c8', fillClass: 'fill-portal',  ramp: ['#162033', '#276b5a', '#7fe3c8', '#c4f7e8'] },
    'toolkit:ut99':   { parent: 'toolkit', chip: 'UT99',   label: 'UT99 AI Toolkit (/toolkit/ut99/)',    short: 'UT99 Toolkit',   color: '#f4b740', fillClass: '',             ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    'toolkit:ut2003': { parent: 'toolkit', chip: 'UT2003', label: 'UT2003 AI Toolkit (/toolkit/ut2003/)',short: 'UT2003 Toolkit', color: '#b57dff', fillClass: 'fill-violet',  ramp: ['#162033', '#523482', '#b57dff', '#dcc2ff'] },
    'toolkit:ut2004': { parent: 'toolkit', chip: 'UT2004', label: 'UT2004 AI Toolkit (/toolkit/ut2004/)',short: 'UT2004 Toolkit', color: '#38b6ff', fillClass: 'fill-cyan',    ramp: ['#162033', '#165580', '#38b6ff', '#8ad7ff'] },
    'toolkit:ut3':    { parent: 'toolkit', chip: 'UT3',    label: 'UT3 AI Toolkit (/toolkit/ut3/)',      short: 'UT3 Toolkit',    color: '#ff7b29', fillClass: 'fill-amber',   ramp: ['#162033', '#7a3c16', '#ff7b29', '#ffba82'] },
    'toolkit:ut4':    { parent: 'toolkit', chip: 'UT4',    label: 'UT4 AI Toolkit (/toolkit/ut4/)',      short: 'UT4 Toolkit',    color: '#2ee68a', fillClass: 'fill-emerald', ramp: ['#162033', '#15663e', '#2ee68a', '#8df7c3'] },
    'atlas:hub':      { parent: 'atlas',   chip: 'Hub',    label: 'Map Atlas Hub (/map-atlas/)',         short: 'Atlas Hub',      color: '#e8edf8', fillClass: 'fill-cyan',    ramp: ['#162033', '#165580', '#38b6ff', '#8ad7ff'] },
    'atlas:unreal':   { parent: 'atlas',   chip: 'Unreal', label: 'Unreal Map Atlas (/map-atlas/unreal/)',short: 'Unreal Atlas',  color: '#7fe3c8', fillClass: 'fill-portal',  ramp: ['#162033', '#276b5a', '#7fe3c8', '#c4f7e8'] },
    'atlas:ut99':     { parent: 'atlas',   chip: 'UT99',   label: 'UT99 Map Atlas (/map-atlas/ut99/)',   short: 'UT99 Atlas',     color: '#f4b740', fillClass: '',             ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    'atlas:ut2003':   { parent: 'atlas',   chip: 'UT2003', label: 'UT2003 Map Atlas (/map-atlas/ut2003/)',short: 'UT2003 Atlas',  color: '#b57dff', fillClass: 'fill-violet',  ramp: ['#162033', '#523482', '#b57dff', '#dcc2ff'] },
    'atlas:ut2004':   { parent: 'atlas',   chip: 'UT2004', label: 'UT2004 Map Atlas (/map-atlas/ut2004/)',short: 'UT2004 Atlas',  color: '#38b6ff', fillClass: 'fill-cyan',    ramp: ['#162033', '#165580', '#38b6ff', '#8ad7ff'] },
    'atlas:ut3':      { parent: 'atlas',   chip: 'UT3',    label: 'UT3 Map Atlas (/map-atlas/ut3/)',     short: 'UT3 Atlas',      color: '#ff7b29', fillClass: 'fill-amber',   ramp: ['#162033', '#7a3c16', '#ff7b29', '#ffba82'] },
    'atlas:ut4':      { parent: 'atlas',   chip: 'UT4',    label: 'UT4 Map Atlas (/map-atlas/ut4/)',     short: 'UT4 Atlas',      color: '#2ee68a', fillClass: 'fill-emerald', ramp: ['#162033', '#15663e', '#2ee68a', '#8df7c3'] },
    'bots:hub':       { parent: 'bots',    chip: 'Hub',    label: 'Bot Observatory Hub (/bots/)',        short: 'Bots Hub',       color: '#e8edf8', fillClass: 'fill-bots',    ramp: ['#162033', '#7a441a', '#ff8c38', '#ffc89b'] },
    'bots:unreal':    { parent: 'bots',    chip: 'Unreal', label: 'Unreal Bot Lab (/bots/unreal/)',      short: 'Unreal Bots',    color: '#7fe3c8', fillClass: 'fill-portal',  ramp: ['#162033', '#276b5a', '#7fe3c8', '#c4f7e8'] },
    'bots:ut99':      { parent: 'bots',    chip: 'UT99',   label: 'UT99 Bot Lab (/bots/ut99/)',          short: 'UT99 Bots',      color: '#f4b740', fillClass: '',             ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    'bots:ut2003':    { parent: 'bots',    chip: 'UT2003', label: 'UT2003 Bot Lab (/bots/ut2003/)',      short: 'UT2003 Bots',    color: '#b57dff', fillClass: 'fill-violet',  ramp: ['#162033', '#523482', '#b57dff', '#dcc2ff'] },
    'bots:ut2004':    { parent: 'bots',    chip: 'UT2004', label: 'UT2004 Bot Lab (/bots/ut2004/)',      short: 'UT2004 Bots',    color: '#38b6ff', fillClass: 'fill-cyan',    ramp: ['#162033', '#165580', '#38b6ff', '#8ad7ff'] },
    'bots:ut3':       { parent: 'bots',    chip: 'UT3',    label: 'UT3 Bot Lab (/bots/ut3/)',            short: 'UT3 Bots',       color: '#ff7b29', fillClass: 'fill-amber',   ramp: ['#162033', '#7a3c16', '#ff7b29', '#ffba82'] },
    'bots:ut4':       { parent: 'bots',    chip: 'UT4',    label: 'UT4 Bot Lab (/bots/ut4/)',            short: 'UT4 Bots',       color: '#2ee68a', fillClass: 'fill-emerald', ramp: ['#162033', '#15663e', '#2ee68a', '#8df7c3'] },
    'sounds:hub':     { parent: 'sounds',  chip: 'Hub',    label: 'Audio Observatory Hub (/sounds/)',    short: 'Audio Hub',      color: '#e8edf8', fillClass: 'fill-sounds',  ramp: ['#162033', '#783459', '#f472b6', '#fbcfe8'] },
    'sounds:unreal':  { parent: 'sounds',  chip: 'Unreal', label: 'Unreal Audio Lab (/sounds/unreal/)',  short: 'Unreal Audio',   color: '#7fe3c8', fillClass: 'fill-portal',  ramp: ['#162033', '#276b5a', '#7fe3c8', '#c4f7e8'] },
    'sounds:ut99':    { parent: 'sounds',  chip: 'UT99',   label: 'UT99 Audio Lab (/sounds/ut99/)',      short: 'UT99 Audio',     color: '#f4b740', fillClass: '',             ramp: ['#162033', '#7a5c1f', '#f4b740', '#ffe08a'] },
    'sounds:ut2003':  { parent: 'sounds',  chip: 'UT2003', label: 'UT2003 Audio Lab (/sounds/ut2003/)',  short: 'UT2003 Audio',   color: '#b57dff', fillClass: 'fill-violet',  ramp: ['#162033', '#523482', '#b57dff', '#dcc2ff'] },
    'sounds:ut2004':  { parent: 'sounds',  chip: 'UT2004', label: 'UT2004 Audio Lab (/sounds/ut2004/)',  short: 'UT2004 Audio',   color: '#38b6ff', fillClass: 'fill-cyan',    ramp: ['#162033', '#165580', '#38b6ff', '#8ad7ff'] },
    'sounds:ut3':     { parent: 'sounds',  chip: 'UT3',    label: 'UT3 Audio Lab (/sounds/ut3/)',        short: 'UT3 Audio',      color: '#ff7b29', fillClass: 'fill-amber',   ramp: ['#162033', '#7a3c16', '#ff7b29', '#ffba82'] },
    'sounds:ut4':     { parent: 'sounds',  chip: 'UT4',    label: 'UT4 Audio Lab (/sounds/ut4/)',        short: 'UT4 Audio',      color: '#2ee68a', fillClass: 'fill-emerald', ramp: ['#162033', '#15663e', '#2ee68a', '#8df7c3'] },
  };
  const SUB_KEYS = Object.keys(SUB_SCOPES);

  const AUDIT_TARGETS = [
    { name: 'Portal Home',                 path: '/',                  url: '../',                  expectTracked: true },
    { name: 'Unreal (1998) Era Hub',       path: '/unreal/',           url: '../unreal/',           expectTracked: true },
    { name: 'UT99 Era Hub',                path: '/ut99/',             url: '../ut99/',             expectTracked: true },
    { name: 'UT2003 Era Hub',              path: '/ut2003/',           url: '../ut2003/',           expectTracked: true },
    { name: 'UT2004 Era Hub',              path: '/ut2004/',           url: '../ut2004/',           expectTracked: true },
    { name: 'UT3 Era Hub',                 path: '/ut3/',              url: '../ut3/',              expectTracked: true },
    { name: 'UT4 Era Hub',                 path: '/ut4/',              url: '../ut4/',              expectTracked: true },
    { name: 'AI Toolkits Hub',             path: '/toolkit/',          url: '../toolkit/',          expectTracked: true },
    { name: 'Unreal (1998) AI Toolkit',    path: '/toolkit/unreal/',   url: '../toolkit/unreal/',   expectTracked: true },
    { name: 'UT99 AI Toolkit',             path: '/toolkit/ut99/',     url: '../toolkit/ut99/',     expectTracked: true },
    { name: 'UT2003 AI Toolkit',           path: '/toolkit/ut2003/',   url: '../toolkit/ut2003/',   expectTracked: true },
    { name: 'UT2004 AI Toolkit',           path: '/toolkit/ut2004/',   url: '../toolkit/ut2004/',   expectTracked: true },
    { name: 'UT3 AI Toolkit',              path: '/toolkit/ut3/',      url: '../toolkit/ut3/',      expectTracked: true },
    { name: 'UT4 AI Toolkit',              path: '/toolkit/ut4/',      url: '../toolkit/ut4/',      expectTracked: true },
    { name: '50 Caps, One Race',           path: '/50-caps-one-race/', url: '../50-caps-one-race/', expectTracked: true },
    { name: 'Map Atlas Hub',               path: '/map-atlas/',        url: '../map-atlas/',        expectTracked: true },
    { name: 'Unreal (1998) Map Atlas',     path: '/map-atlas/unreal/', url: '../map-atlas/unreal/', expectTracked: true },
    { name: 'UT99 Map Atlas',              path: '/map-atlas/ut99/',   url: '../map-atlas/ut99/',   expectTracked: true },
    { name: 'UT2003 Map Atlas',            path: '/map-atlas/ut2003/', url: '../map-atlas/ut2003/', expectTracked: true },
    { name: 'UT2004 Map Atlas',            path: '/map-atlas/ut2004/', url: '../map-atlas/ut2004/', expectTracked: true },
    { name: 'UT3 Map Atlas',               path: '/map-atlas/ut3/',    url: '../map-atlas/ut3/',    expectTracked: true },
    { name: 'UT4 Map Atlas',               path: '/map-atlas/ut4/',    url: '../map-atlas/ut4/',    expectTracked: true },
    { name: 'UT99 Discord Directory',      path: '/discords/',         url: '../discords/',         expectTracked: true },
    { name: 'YouTube Telemetry',           path: '/youtube/',          url: '../youtube/',          expectTracked: true, expectNoIndex: true },
    { name: 'Stealth Insights (this page)',path: '/insights/',         url: './',                   expectTracked: true, expectNoIndex: true },
  ];

  const state = {
    token: DEFAULT_TOKEN,
    range: '30d',
    scope: 'all',          // 'all' | 'main' | 'toolkit' | 'race' | 'atlas' | 'bots' | 'sounds' | 'discords' | 'youtube' | 'insights'
    chartMode: 'lines',    // 'lines' | 'stacked' | 'bars'
    chartGran: 'auto',     // 'auto' | 'hourly' | 'daily' | 'cumulative'
    visibleSeries: { total: true, main: true, eras: true, toolkit: true, race: true, atlas: true, bots: true, sounds: true, discords: true, youtube: true, insights: true, other: true },
    tzMode: 'local',       // 'local' | 'utc'
    refTab: 'sources',     // 'sources' | 'channels'
    techTab: 'systems',    // 'systems' | 'browsers' | 'sizes' | 'languages'
    countrySearch: '',
    selectedCountry: null,

    // Fetched / computed data
    rangeWindow: null,     // { start, end, startDate, endDate }
    hitsData: null,        // raw /stats/hits
    totalData: null,       // raw /stats/total
    buckets: null,         // { main, race, atlas, other, total } aggregated series & pathIds
    pageTopRefs: {},       // { main: '...', race: '...', atlas: '...' }
    scopedStats: {         // for active scope
      locations: [],
      toprefs: [],
      browsers: [],
      systems: [],
      sizes: [],
      languages: [],
    },
    github: null,          // { unreal, ut99, ut2003, ut2004, ut3, ut4 }
    ghRepoTab: 'all',      // 'all' | 'unreal' | 'ut99' | 'ut2003' | 'ut2004' | 'ut3' | 'ut4'
    ghFromCache: false,
    youtube: null,         // snapshot from ../youtube/data/stats.json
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

  function getScopeMeta(scope) {
    if (scope === 'all') return PAGES.total;
    return PAGES[scope] || SUB_SCOPES[scope] || PAGES.main;
  }

  function getScopeBucket(scope) {
    if (!state.buckets) return null;
    if (scope === 'all') return state.buckets.total;
    return state.buckets[scope] || state.buckets.subs?.[scope] || null;
  }

  function normalizePath(rawPath) {
    let p = String(rawPath || '/').trim().toLowerCase();
    p = p.split('?')[0].split('#')[0];
    if (!p.startsWith('/')) p = '/' + p;
    return p.replace(/\/index\.html?$/, '/');
  }

  function classifyPath(rawPath) {
    const p = normalizePath(rawPath);
    if (p === '/' || p === '') return 'main';
    if (p === '/unreal' || p.startsWith('/unreal/') || p === '/ut99' || p.startsWith('/ut99/') || p === '/ut2003' || p.startsWith('/ut2003/') || p === '/ut2004' || p.startsWith('/ut2004/') || p === '/ut3' || p.startsWith('/ut3/') || p === '/ut4' || p.startsWith('/ut4/')) return 'eras';
    if (p === '/toolkit' || p.startsWith('/toolkit/') || p === '/toolkits' || p.startsWith('/toolkits/') || p === '/ut99-ai-toolkit' || p.startsWith('/ut99-ai-toolkit/') || p === '/start' || p.startsWith('/start/')) return 'toolkit';
    if (p === '/50-caps-one-race' || p.startsWith('/50-caps-one-race/')) return 'race';
    if (p === '/map-atlas' || p.startsWith('/map-atlas/')) return 'atlas';
    if (p === '/bots' || p.startsWith('/bots/')) return 'bots';
    if (p === '/sounds' || p.startsWith('/sounds/') || p === '/audio' || p.startsWith('/audio/')) return 'sounds';
    if (p === '/discords' || p.startsWith('/discords/')) return 'discords';
    if (p === '/youtube' || p.startsWith('/youtube/')) return 'youtube';
    if (p === '/insights' || p.startsWith('/insights/')) return 'insights';
    return 'other';
  }

  function classifySubPath(rawPath) {
    const p = normalizePath(rawPath);
    if (p === '/unreal' || p.startsWith('/unreal/')) return 'eras:unreal';
    if (p === '/ut99' || p.startsWith('/ut99/')) return 'eras:ut99';
    if (p === '/ut2003' || p.startsWith('/ut2003/')) return 'eras:ut2003';
    if (p === '/ut2004' || p.startsWith('/ut2004/')) return 'eras:ut2004';
    if (p === '/ut3' || p.startsWith('/ut3/')) return 'eras:ut3';
    if (p === '/ut4' || p.startsWith('/ut4/')) return 'eras:ut4';
    if (p === '/toolkit/unreal' || p.startsWith('/toolkit/unreal/')) return 'toolkit:unreal';
    if (p === '/toolkit/ut99' || p.startsWith('/toolkit/ut99/') || p === '/ut99-ai-toolkit' || p.startsWith('/ut99-ai-toolkit/')) return 'toolkit:ut99';
    if (p === '/toolkit/ut2003' || p.startsWith('/toolkit/ut2003/')) return 'toolkit:ut2003';
    if (p === '/toolkit/ut2004' || p.startsWith('/toolkit/ut2004/')) return 'toolkit:ut2004';
    if (p === '/toolkit/ut3' || p.startsWith('/toolkit/ut3/')) return 'toolkit:ut3';
    if (p === '/toolkit/ut4' || p.startsWith('/toolkit/ut4/')) return 'toolkit:ut4';
    if (p === '/toolkit' || p === '/toolkit/' || p === '/toolkits' || p === '/toolkits/' || p === '/start' || p === '/start/') return 'toolkit:hub';
    if (p === '/map-atlas/unreal' || p.startsWith('/map-atlas/unreal/')) return 'atlas:unreal';
    if (p === '/map-atlas/ut99' || p.startsWith('/map-atlas/ut99/')) return 'atlas:ut99';
    if (p === '/map-atlas/ut2003' || p.startsWith('/map-atlas/ut2003/')) return 'atlas:ut2003';
    if (p === '/map-atlas/ut2004' || p.startsWith('/map-atlas/ut2004/')) return 'atlas:ut2004';
    if (p === '/map-atlas/ut3' || p.startsWith('/map-atlas/ut3/')) return 'atlas:ut3';
    if (p === '/map-atlas/ut4' || p.startsWith('/map-atlas/ut4/')) return 'atlas:ut4';
    if (p === '/map-atlas' || p === '/map-atlas/') return 'atlas:hub';
    if (p === '/bots/unreal' || p.startsWith('/bots/unreal/')) return 'bots:unreal';
    if (p === '/bots/ut99' || p.startsWith('/bots/ut99/')) return 'bots:ut99';
    if (p === '/bots/ut2003' || p.startsWith('/bots/ut2003/')) return 'bots:ut2003';
    if (p === '/bots/ut2004' || p.startsWith('/bots/ut2004/')) return 'bots:ut2004';
    if (p === '/bots/ut3' || p.startsWith('/bots/ut3/')) return 'bots:ut3';
    if (p === '/bots/ut4' || p.startsWith('/bots/ut4/')) return 'bots:ut4';
    if (p === '/bots' || p === '/bots/') return 'bots:hub';
    if (p === '/sounds/unreal' || p.startsWith('/sounds/unreal/')) return 'sounds:unreal';
    if (p === '/sounds/ut99' || p.startsWith('/sounds/ut99/')) return 'sounds:ut99';
    if (p === '/sounds/ut2003' || p.startsWith('/sounds/ut2003/')) return 'sounds:ut2003';
    if (p === '/sounds/ut2004' || p.startsWith('/sounds/ut2004/')) return 'sounds:ut2004';
    if (p === '/sounds/ut3' || p.startsWith('/sounds/ut3/')) return 'sounds:ut3';
    if (p === '/sounds/ut4' || p.startsWith('/sounds/ut4/')) return 'sounds:ut4';
    if (p === '/sounds' || p === '/sounds/' || p === '/audio' || p === '/audio/') return 'sounds:hub';
    return null;
  }

  function computeRangeWindow(rangeKey) {
    const now = new Date();
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours() + 1, 0, 0, 0));
    let start;
    const msHour = 3600 * 1000;
    const msDay = 24 * msHour;
    if (rangeKey === '24h') start = new Date(end.getTime() - 24 * msHour);
    else if (rangeKey === '7d') start = new Date(end.getTime() - 7 * msDay);
    else if (rangeKey === '30d') start = new Date(end.getTime() - 30 * msDay);
    else if (rangeKey === '90d') start = new Date(end.getTime() - 90 * msDay);
    else if (rangeKey === '1y') start = new Date(end.getTime() - 365 * msDay);
    else start = new Date(Date.UTC(2026, 10, 1, 0, 0, 0)); // ALL: Nov 1, 2026 (before site launch)
    const fmtIso = (d) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    return { start: fmtIso(start), end: fmtIso(end), startDate: start, endDate: end };
  }

  function setStatus(mode, label) {
    const pulse = $('#statusPulse');
    pulse.className = 'brand-pulse' + (mode ? ' ' + mode : '');
    $('#statusLabel').textContent = label;
  }

  function showNotice(msg, kind = 'err') {
    const el = $('#noticeBar');
    if (!msg) { el.hidden = true; return; }
    el.className = 'notice-bar' + (kind === 'info' ? ' info' : '');
    el.innerHTML = msg;
    el.hidden = false;
  }

  /* =========================================================================
   * POLITE RATE-LIMITED GOATCOUNTER API CLIENT
   * GoatCounter enforces 4 req/s across BOTH OPTIONS preflights and GETs.
   * Spacing calls >= 620ms keeps (OPTIONS + GET) <= 3.2 req/s with auto-retry.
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
            'Authorization': 'Bearer ' + state.token,
            'Content-Type': 'application/json',
          },
        });
      } catch (netErr) {
        // Browsers surface a 429 on CORS OPTIONS preflight as a TypeError network failure — retry with backoff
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
        let detail = '';
        try { const j = await res.json(); detail = j.error || j.errors ? JSON.stringify(j) : ''; } catch {}
        const err = new Error(`GoatCounter HTTP ${res.status}${detail ? ': ' + detail : ''}`);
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
   * AGGREGATE HITS INTO PAGE BUCKETS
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

    const subs = {};
    SUB_KEYS.forEach((sk) => { subs[sk] = mkBucket(sk); });

    const buckets = {
      main: mkBucket('main'),
      eras: mkBucket('eras'),
      toolkit: mkBucket('toolkit'),
      race: mkBucket('race'),
      atlas: mkBucket('atlas'),
      bots: mkBucket('bots'),
      sounds: mkBucket('sounds'),
      discords: mkBucket('discords'),
      youtube: mkBucket('youtube'),
      insights: mkBucket('insights'),
      other: mkBucket('other'),
      total: mkBucket('total'),
      subs,
      days,
      rawHits: hits,
    };

    const addHitToBucket = (b, h) => {
      b.count += (h.count || 0);
      if (h.path_id != null) b.pathIds.push(h.path_id);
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

    hits.forEach((h) => {
      if (h.event) return;
      const key = classifyPath(h.path);
      addHitToBucket(buckets[key], h);
      const subKey = classifySubPath(h.path);
      if (subKey && buckets.subs[subKey]) addHitToBucket(buckets.subs[subKey], h);
    });

    // Total site curve from /stats/total (preferred) or sum of buckets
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
      buckets.total.count = buckets.main.count + buckets.eras.count + buckets.toolkit.count + buckets.race.count + buckets.atlas.count + buckets.bots.count + buckets.sounds.count + buckets.discords.count + buckets.youtube.count + buckets.insights.count + buckets.other.count;
      days.forEach((_, idx) => {
        const t = buckets.total.daily[idx];
        ['main', 'eras', 'toolkit', 'race', 'atlas', 'bots', 'sounds', 'discords', 'youtube', 'insights', 'other'].forEach((k) => {
          t.count += buckets[k].daily[idx].count;
          for (let hr = 0; hr < 24; hr++) t.hourly[hr] += buckets[k].daily[idx].hourly[hr];
        });
      });
    }
    return buckets;
  }

  function computeHalfDelta(dailyArr) {
    if (!dailyArr || dailyArr.length < 2) return null;
    const mid = Math.floor(dailyArr.length / 2);
    const first = dailyArr.slice(0, mid).reduce((s, x) => s + x.count, 0);
    const second = dailyArr.slice(mid).reduce((s, x) => s + x.count, 0);
    if (first === 0 && second === 0) return { pct: 0, text: '0%', cls: 'flat' };
    if (first === 0 && second > 0) return { pct: 100, text: 'NEW', cls: 'up' };
    const pct = Math.round(((second - first) / first) * 100);
    return { pct, text: (pct >= 0 ? '+' : '') + pct + '%', cls: pct > 3 ? 'up' : pct < -3 ? 'down' : 'flat' };
  }

  function getPeakDay(dailyArr) {
    if (!dailyArr || !dailyArr.length) return null;
    let best = dailyArr[0];
    for (const d of dailyArr) if (d.count > best.count) best = d;
    return best.count > 0 ? best : null;
  }

  /* =========================================================================
   * DATA LOADING ORCHESTRATION
   * ========================================================================= */
  async function syncAll(clearCache = false) {
    const seq = ++state.syncSeq;
    if (clearCache) state.cache.clear();
    state.rangeWindow = computeRangeWindow(state.range);
    $('#rangeReadout').textContent = `${state.rangeWindow.start.slice(0, 10)} → ${state.rangeWindow.end.slice(0, 10)} UTC`;
    showNotice('');

    if (!state.token) {
      setStatus('', 'GOATCOUNTER UNAVAILABLE · GITHUB LIVE');
      state.buckets = null;
      renderEmptyGoatCounter();
      return;
    }

    setStatus('live', 'SYNCING GOATCOUNTER…');

    try {
      const { start, end } = state.rangeWindow;
      const hitsParams = { start, end, limit: 100 };
      if (state.range !== '24h' && state.range !== '7d') hitsParams.daily = true;

      let hitsData;
      try {
        hitsData = await gcFetch('/stats/hits', hitsParams);
      } catch (hitsErr) {
        // Fallback: some GoatCounter date ranges return 404 when start predates site creation or hourly window
        if (hitsErr.status === 404) {
          hitsData = await gcFetch('/stats/hits', { end, limit: 100, daily: true });
        } else {
          throw hitsErr;
        }
      }
      if (seq !== state.syncSeq) return;

      const totalData = await gcFetch('/stats/total', { start, end });
      if (seq !== state.syncSeq) return;

      state.hitsData = hitsData;
      state.totalData = totalData;
      state.buckets = buildBuckets(hitsData, totalData);
      state.pageTopRefs = {};

      // Render KPIs, Page Cards & Timeline immediately while scoped dimensions stream in
      renderKpisAndCards();
      renderTimeline();
      renderHeatmap();
      renderRawPaths();

      // Load scoped breakdowns + per-page top referrers politely
      await loadScopedBreakdowns(seq);
      await loadPerPageTopRefs(seq);

      if (seq !== state.syncSeq) return;
      setStatus('live', 'LIVE · GOATCOUNTER CONNECTED');
      $('#lastUpdated').textContent = 'Last synced ' + new Date().toLocaleTimeString();
      renderAll();
    } catch (err) {
      if (seq !== state.syncSeq) return;
      setStatus('err', 'GOATCOUNTER SYNC ERROR');
      if (err.status === 401 || err.status === 403) {
        showNotice(`<strong>Authentication failed (${err.status}):</strong> The built-in GoatCounter read-only token was rejected.`);
      } else {
        showNotice(`<strong>Could not reach GoatCounter API:</strong> ${esc(err.message)}. If you use an adblocker or privacy shield, allowlist <code>bustacell.goatcounter.com</code> for this dashboard.`);
      }
    }
  }

  async function loadScopedBreakdowns(seq) {
    if (!state.token || !state.buckets) return;
    const { start, end } = state.rangeWindow;
    const params = { start, end, limit: 50 };

    if (state.scope !== 'all') {
      const ids = getScopeBucket(state.scope)?.pathIds || [];
      if (!ids.length) {
        state.scopedStats = { locations: [], toprefs: [], browsers: [], systems: [], sizes: [], languages: [] };
        renderGeo();
        renderReferrers();
        renderTech();
        return;
      }
      params.include_paths = ids;
    }

    // Clear stale scoped data immediately when scope changes, then progressively render each dimension
    const out = { locations: [], toprefs: [], sizes: [], systems: [], browsers: [], languages: [] };
    state.scopedStats = out;

    const order = ['locations', 'toprefs', 'sizes', state.techTab];
    ['systems', 'browsers', 'languages'].forEach((k) => { if (!order.includes(k)) order.push(k); });

    for (const k of order) {
      if (seq !== state.syncSeq) return;
      try {
        const res = await gcFetch('/stats/' + k, params);
        if (seq !== state.syncSeq) return;
        out[k] = res.stats || [];
        if (k === 'locations') { renderKpisAndCards(); renderGeo(); }
        else if (k === 'toprefs') renderReferrers();
        else if (k === 'sizes' || k === state.techTab) renderTech();
      } catch {
        out[k] = [];
      }
    }
  }

  async function loadPerPageTopRefs(seq) {
    if (!state.token || !state.buckets) return;
    const { start, end } = state.rangeWindow;
    for (const k of ['main', 'eras', 'toolkit', 'race', 'atlas', 'bots', 'sounds', 'discords', 'youtube', 'insights']) {
      if (seq !== state.syncSeq) return;
      const b = state.buckets[k];
      if (!b || !b.count || !b.rawPaths.length) { state.pageTopRefs[k] = 'No visits yet'; continue; }
      const topPath = [...b.rawPaths].sort((a, z) => (z.count || 0) - (a.count || 0))[0];
      if (!topPath || !topPath.path_id) continue;
      try {
        const res = await gcFetch(`/stats/hits/${topPath.path_id}`, { start, end, limit: 5 });
        const refs = (res.refs || []).filter((r) => r.name && r.name !== '');
        state.pageTopRefs[k] = refs.length ? `${refs[0].name} (${fmtNum(refs[0].count)})` : 'Direct / none';
      } catch {
        state.pageTopRefs[k] = '—';
      }
    }
  }

  /* =========================================================================
   * GITHUB LIVE TELEMETRY (ALL 6 REPOS: UNREAL · UT99 · UT2003 · UT2004 · UT3 · UT4)
   * ========================================================================= */
  const GH_CACHE_KEY = 'bustacell-insights-gh-v2';
  const GH_CACHE_TTL = 5 * 60 * 1000;
  const fmtSize = (b) => !b ? '' : (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');

  async function fetchOneRepoTelemetry(slug, key) {
    const headers = { Accept: 'application/vnd.github+json' };
    const [repoRes, relRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${slug}`, { headers }),
      fetch(`https://api.github.com/repos/${slug}/releases?per_page=100`, { headers }),
    ]);
    if (!repoRes.ok) throw new Error(`${slug} HTTP ${repoRes.status}`);
    const repo = await repoRes.json();
    const releases = relRes.ok ? await relRes.json() : [];
    const cleanRels = releases.filter((r) => !r.draft).map((r) => {
      const zipAssets = (r.assets || []).filter((a) => a.name.endsWith('.zip'));
      const allDownloads = (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0);
      const zipSize = zipAssets[0] ? zipAssets[0].size : 0;
      return {
        repoKey: key,
        tag: r.tag_name,
        name: r.name || r.tag_name,
        date: r.published_at,
        downloads: allDownloads,
        size: zipSize,
        url: r.html_url,
      };
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
    const totalDownloads = cleanRels.reduce((s, r) => s + r.downloads, 0);
    return {
      slug,
      repo: {
        stargazers_count: repo.stargazers_count || 0,
        forks_count: repo.forks_count || 0,
        open_issues_count: repo.open_issues_count || 0,
        pushed_at: repo.pushed_at || '',
      },
      latestTag: cleanRels[0]?.tag || '—',
      releases: cleanRels,
      totalDownloads,
    };
  }

  async function loadCachedManifest() {
    const res = await fetch('../data/releases.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`releases.json HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.repos) throw new Error('Invalid releases.json');
    const out = {};
    for (const k of Object.keys(GH_REPOS)) {
      const m = data.repos[k];
      if (!m) { out[k] = null; continue; }
      const cleanRels = (m.releases || []).map((r) => {
        const zipAssets = (r.assets || []).filter((a) => a.name.endsWith('.zip'));
        const allDownloads = (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0);
        return {
          repoKey: k,
          tag: r.tag_name,
          name: r.name || r.tag_name,
          date: r.published_at,
          downloads: allDownloads,
          size: zipAssets[0] ? zipAssets[0].size : 0,
          url: r.html_url,
        };
      });
      out[k] = {
        slug: m.slug || GH_REPOS[k],
        repo: m.repo || { stargazers_count: 0, forks_count: 0, open_issues_count: 0, pushed_at: '' },
        latestTag: m.latestTag || cleanRels[0]?.tag || '—',
        releases: cleanRels,
        totalDownloads: m.totalDownloads || cleanRels.reduce((s, r) => s + r.downloads, 0),
      };
    }
    return out;
  }

  async function loadGithubTelemetry(forceRefresh = false) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(GH_CACHE_KEY) || 'null'); } catch {}
    if (!forceRefresh && cached && cached.d && Date.now() - cached.t < GH_CACHE_TTL) {
      state.github = cached.d;
      state.ghFromCache = false;
      renderGithub();
      renderDeducedSignals();
      return;
    }
    if (!forceRefresh) {
      try {
        const manifest = await loadCachedManifest();
        state.github = manifest;
        state.ghFromCache = true;
        renderGithub();
        renderDeducedSignals();
        return;
      } catch { /* fall back to live GitHub API */ }
    }
    try {
      const keys = Object.keys(GH_REPOS);
      const settled = await Promise.allSettled(keys.map((k) => fetchOneRepoTelemetry(GH_REPOS[k], k)));
      const out = {};
      let anyOk = false;
      let firstErr = null;
      keys.forEach((k, idx) => {
        if (settled[idx].status === 'fulfilled') {
          out[k] = settled[idx].value;
          anyOk = true;
        } else {
          out[k] = (cached && cached.d && cached.d[k]) ? cached.d[k] : null;
          if (!firstErr) firstErr = settled[idx].reason?.message;
        }
      });
      if (!anyOk) {
        if (cached && cached.d) {
          state.github = cached.d;
          state.ghFromCache = true;
          renderGithub();
          renderDeducedSignals();
          return;
        }
        try {
          state.github = await loadCachedManifest();
          state.ghFromCache = true;
          renderGithub();
          renderDeducedSignals();
          return;
        } catch { /* ignore */ }
        throw new Error(firstErr || 'GitHub API error');
      }
      state.github = out;
      state.ghFromCache = false;
      try { localStorage.setItem(GH_CACHE_KEY, JSON.stringify({ t: Date.now(), d: out })); } catch {}
      renderGithub();
      renderDeducedSignals();
    } catch (err) {
      $('#ghReleaseList').innerHTML = `<p class="empty-msg">GitHub API unavailable right now (${esc(err.message)}).</p>`;
    }
  }

  async function loadYoutubeSnapshot() {
    try {
      const res = await fetch('../youtube/data/stats.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.channel) {
        state.youtube = data;
        renderDeducedSignals();
      }
    } catch { /* optional */ }
  }

  /* =========================================================================
   * LIVE TRACKING COVERAGE & ADBLOCKER AUDITOR
   * ========================================================================= */
  async function runSiteAudit() {
    $('#auditList').innerHTML = '<p class="empty-msg">Scanning pages on bustacell.github.io…</p>';
    const results = [];
    for (const t of AUDIT_TARGETS) {
      try {
        const res = await fetch(t.url, { cache: 'no-store' });
        const html = await res.text();
        const hasEndpoint = html.includes('bustacell.goatcounter.com/count');
        const hasScript = html.includes('gc.zgo.at/count.js');
        const hasNoIndex = /name=["']robots["'][^>]*noindex/i.test(html);
        const tracked = hasEndpoint && hasScript;
        results.push({ ...t, ok: res.ok, status: res.status, tracked, hasNoIndex });
      } catch (e) {
        results.push({ ...t, ok: false, status: 0, tracked: false, err: e.message });
      }
    }
    state.auditResults = results;

    const passCount = results.filter((r) => r.ok && (r.expectTracked ? r.tracked : !r.tracked)).length;
    const sumEl = $('#auditSummaryBadge');
    if (sumEl) {
      sumEl.textContent = `${passCount} / ${results.length} OK`;
      sumEl.className = 'audit-pill ' + (passCount === results.length ? 'ok' : 'warn');
    }

    $('#auditList').innerHTML = results.map((r) => {
      let pillCls = 'ok', pillTxt = r.expectNoIndex ? (r.hasNoIndex ? 'TRACKED · NOINDEX ✓' : 'TRACKED (MISSING NOINDEX)') : 'TRACKED ✓';
      if (!r.ok) { pillCls = 'fail'; pillTxt = `HTTP ${r.status || 'ERR'}`; }
      else if (r.expectTracked && !r.tracked) { pillCls = 'fail'; pillTxt = 'NOT TRACKED ✕'; }
      else if (!r.expectTracked && r.tracked) { pillCls = 'warn'; pillTxt = 'SELF-TRACKING!'; }
      else if (!r.expectTracked && !r.tracked) { pillCls = 'ok'; pillTxt = r.hasNoIndex ? 'UNTRACKED · NOINDEX ✓' : 'UNTRACKED ✓'; }
      return `<div class="audit-row">
        <div class="audit-left">
          <strong>${esc(r.name)}</strong>
          <span>${esc(r.path)} · HTTP ${r.status || '—'}</span>
        </div>
        <span class="audit-pill ${pillCls}">${pillTxt}</span>
      </div>`;
    }).join('');

    // Probe gc.zgo.at/count.js reachability (detects user's own adblocker)
    const abEl = $('#adblockStatus');
    try {
      await fetch('https://gc.zgo.at/count.js', { mode: 'no-cors', cache: 'no-store' });
      abEl.className = 'adblock-status ok';
      abEl.innerHTML = '✓ <code>gc.zgo.at/count.js</code> is reachable from this browser (no adblocker blocking GoatCounter).';
    } catch {
      abEl.className = 'adblock-status warn';
      abEl.innerHTML = '⚠ <strong>Adblocker / Privacy Shield detected:</strong> <code>gc.zgo.at/count.js</code> was blocked in this browser. Your own test visits won\'t register unless you pause blocking (which is actually nice so you don\'t inflate your own stats!).';
    }
  }

  /* =========================================================================
   * RENDERERS
   * ========================================================================= */
  function renderAll() {
    updateScopeLabels();
    renderKpisAndCards();
    renderTimeline();
    renderGeo();
    renderHeatmap();
    renderReferrers();
    renderTech();
    renderGithub();
    renderDeducedSignals();
    renderRawPaths();
  }

  function renderEmptyGoatCounter() {
    $('#kpiTotalValue').textContent = '—';
    $('#kpiTotalSub').textContent = 'Waiting for GoatCounter…';
    $('#kpiDelta').textContent = '—';
    $('#kpiDelta').className = 'delta-badge';
    $('#kpiVelocityValue').textContent = '—';
    $('#kpiCountriesValue').textContent = '—';
    $('#kpiDepthValue').textContent = '—';
    $('#chartEmpty').hidden = false;
    $('#timelineSvg').innerHTML = '';
    renderWorldMap([]);
    renderGithub();
    renderDeducedSignals();
  }

  function updateScopeLabels() {
    const meta = getScopeMeta(state.scope);
    const parentScope = SUB_SCOPES[state.scope]?.parent || state.scope;
    const scopeName = state.scope === 'all' ? 'ALL PAGES' : meta.label.toUpperCase();
    $('#geoScopeTag').textContent = scopeName;
    $('#heatScopeTag').textContent = scopeName;
    $('#refScopeTag').textContent = scopeName;
    $('#techScopeTag').textContent = scopeName;
    $('#kpiTotalLabel').textContent = state.scope === 'all' ? 'TOTAL SITE VISITS' : meta.short.toUpperCase() + ' VISITS';

    $$('#scopePills .scope-pill').forEach((b) => {
      const on = b.dataset.scope === parentScope;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on);
    });
    $$('#pageCards .page-card').forEach((c) => {
      c.classList.toggle('selected', c.dataset.scopeCard === parentScope);
    });
    $$('.pc-sub-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.subScope === state.scope);
    });
  }

  function renderSparkline(dailyArr, color) {
    if (!dailyArr || !dailyArr.length) return '';
    const vals = dailyArr.map((d) => d.count);
    const max = Math.max(1, ...vals);
    const w = 240, h = 42, pad = 2;
    const step = vals.length > 1 ? (w - pad * 2) / (vals.length - 1) : 0;
    const pts = vals.map((v, i) => [pad + i * step, h - pad - (v / max) * (h - pad * 2)]);
    const lineD = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1)).join('');
    const areaD = lineD + `L${pts[pts.length - 1][0].toFixed(1)},${h}L${pts[0][0].toFixed(1)},${h}Z`;
    const gradId = 'sp-' + color.replace('#', '') + '-' + Math.floor(Math.random() * 9999);
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity=".35"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient></defs>
      <path d="${areaD}" fill="url(#${gradId})"/>
      <path d="${lineD}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function renderKpisAndCards() {
    if (!state.buckets) return;
    const b = state.buckets;
    const activeBucket = getScopeBucket(state.scope) || b.total;
    const daysCount = Math.max(1, b.days.length);
    const pageSum = b.main.count + b.eras.count + b.toolkit.count + b.race.count + b.atlas.count + b.bots.count + b.sounds.count + b.discords.count + b.youtube.count + b.insights.count + b.other.count;

    // Scope pills counts
    $('#pillCountAll').textContent = fmtNum(b.total.count);
    $('#pillCountMain').textContent = fmtNum(b.main.count);
    $('#pillCountEras').textContent = fmtNum(b.eras.count);
    $('#pillCountToolkit').textContent = fmtNum(b.toolkit.count);
    $('#pillCountRace').textContent = fmtNum(b.race.count);
    $('#pillCountAtlas').textContent = fmtNum(b.atlas.count);
    $('#pillCountBots').textContent = fmtNum(b.bots.count);
    $('#pillCountSounds').textContent = fmtNum(b.sounds.count);
    $('#pillCountDiscords').textContent = fmtNum(b.discords.count);
    $('#pillCountYoutube').textContent = fmtNum(b.youtube.count);
    $('#pillCountInsights').textContent = fmtNum(b.insights.count);

    // KPI 1: Total visits + trend
    $('#kpiTotalValue').textContent = fmtNum(activeBucket.count);
    const delta = computeHalfDelta(activeBucket.daily);
    const deltaEl = $('#kpiDelta');
    deltaEl.textContent = delta ? delta.text : '—';
    deltaEl.className = 'delta-badge ' + (delta ? delta.cls : '');
    $('#kpiTotalSub').textContent = state.scope === 'all'
      ? `${fmtNum(pageSum)} hits · ${b.rawHits.filter((x) => !x.event).length} tracked paths`
      : `${fmtPct(activeBucket.count, pageSum)} of site hits · 2nd vs 1st half`;

    // KPI 2: Daily velocity & peak
    const avgDay = activeBucket.count / daysCount;
    const peak = getPeakDay(activeBucket.daily);
    $('#kpiVelocityValue').textContent = avgDay >= 10 ? Math.round(avgDay).toLocaleString('en-US') + '/d' : avgDay.toFixed(1) + '/d';
    $('#kpiPeakTag').textContent = peak ? `PEAK ${fmtNum(peak.count)}` : 'PEAK —';
    $('#kpiVelocitySub').textContent = peak ? `Busiest day: ${peak.day}` : 'No peak recorded yet';

    // KPI 3: Global Reach
    const locs = state.scopedStats.locations || [];
    const realCountries = locs.filter((l) => l.id && l.id !== 'unknown' && l.count > 0);
    $('#kpiCountriesValue').textContent = fmtNum(realCountries.length);
    if (realCountries.length) {
      const topC = realCountries[0];
      const totLoc = locs.reduce((s, l) => s + l.count, 0);
      $('#kpiTopCountryTag').textContent = `${isoToFlag(topC.id)} ${topC.id}`;
      $('#kpiCountriesSub').textContent = `Top: ${topC.name} (${fmtPct(topC.count, totLoc)})`;
    } else {
      $('#kpiTopCountryTag').textContent = 'TOP —';
      $('#kpiCountriesSub').textContent = 'No country hits in scope';
    }

    // KPI 4: Cross-page depth
    const depth = b.total.count > 0 ? (pageSum / b.total.count) : 0;
    $('#kpiDepthValue').textContent = depth > 0 ? depth.toFixed(2) + '×' : '—';
    $('#kpiDepthSub').textContent = depth >= 1.25
      ? 'Strong cross-linking between pages!'
      : depth > 0 ? 'Page hits ÷ unique site visits' : 'Waiting for visits';

    // Share proportion bar
    const denom = Math.max(1, pageSum);
    $('#sbMain').style.width     = (b.main.count     / denom * 100).toFixed(2) + '%';
    $('#sbEras').style.width     = (b.eras.count     / denom * 100).toFixed(2) + '%';
    $('#sbToolkit').style.width  = (b.toolkit.count  / denom * 100).toFixed(2) + '%';
    $('#sbRace').style.width     = (b.race.count     / denom * 100).toFixed(2) + '%';
    $('#sbAtlas').style.width    = (b.atlas.count    / denom * 100).toFixed(2) + '%';
    $('#sbBots').style.width     = (b.bots.count     / denom * 100).toFixed(2) + '%';
    $('#sbSounds').style.width   = (b.sounds.count   / denom * 100).toFixed(2) + '%';
    $('#sbDiscords').style.width = (b.discords.count / denom * 100).toFixed(2) + '%';
    $('#sbYoutube').style.width  = (b.youtube.count  / denom * 100).toFixed(2) + '%';
    $('#sbInsights').style.width = (b.insights.count / denom * 100).toFixed(2) + '%';
    $('#sbOther').style.width    = (b.other.count    / denom * 100).toFixed(2) + '%';
    $('#shareLegend').innerHTML = [
      `<span style="color:var(--portal)">● Portal ${fmtPct(b.main.count, pageSum)}</span>`,
      `<span style="color:#7fe3c8">● Era Hubs ${fmtPct(b.eras.count, pageSum)}</span>`,
      `<span style="color:var(--gold)">● Toolkit ${fmtPct(b.toolkit.count, pageSum)}</span>`,
      `<span style="color:var(--cyan)">● Atlas ${fmtPct(b.atlas.count, pageSum)}</span>`,
      `<span style="color:var(--race)">● 50 Caps ${fmtPct(b.race.count, pageSum)}</span>`,
      `<span style="color:var(--discords)">● Discords ${fmtPct(b.discords.count, pageSum)}</span>`,
      `<span style="color:var(--green)">● YouTube ${fmtPct(b.youtube.count, pageSum)}</span>`,
      `<span style="color:var(--violet)">● Insights ${fmtPct(b.insights.count, pageSum)}</span>`,
      `<span style="color:var(--bots)">● Obs Bots ${fmtPct(b.bots.count, pageSum)}</span>`,
      `<span style="color:var(--sounds)">● Obs Audio ${fmtPct(b.sounds.count, pageSum)}</span>`,
      b.other.count > 0 ? `<span style="color:#94a3b8">● Other ${fmtPct(b.other.count, pageSum)}</span>` : '',
    ].join('');

    // Per-Page Cards
    const cardMap = [
      ['main',     'Main',     PAGES.main.color],
      ['eras',     'Eras',     PAGES.eras.color],
      ['toolkit',  'Toolkit',  PAGES.toolkit.color],
      ['race',     'Race',     PAGES.race.color],
      ['atlas',    'Atlas',    PAGES.atlas.color],
      ['bots',     'Bots',     PAGES.bots.color],
      ['sounds',   'Sounds',   PAGES.sounds.color],
      ['discords', 'Discords', PAGES.discords.color],
      ['youtube',  'Youtube',  PAGES.youtube.color],
      ['insights', 'Insights', PAGES.insights.color],
    ];
    for (const [k, cap, col] of cardMap) {
      const bk = b[k];
      $('#cardCount' + cap).textContent = fmtNum(bk.count);
      $('#cardShare' + cap).textContent = `${fmtPct(bk.count, pageSum)} of site`;
      const d = computeHalfDelta(bk.daily);
      const de = $('#cardDelta' + cap);
      de.textContent = d ? d.text : '—';
      de.className = 'delta-badge ' + (d ? d.cls : '');
      const avg = bk.count / daysCount;
      $('#cardAvg' + cap).textContent = avg >= 10 ? Math.round(avg).toLocaleString('en-US') : avg.toFixed(1);
      const pk = getPeakDay(bk.daily);
      $('#cardPeak' + cap).textContent = pk ? `${pk.day.slice(5)} (${fmtNum(pk.count)})` : '—';
      $('#cardRef' + cap).textContent = state.pageTopRefs[k] || '—';
      $('#cardSpark' + cap).innerHTML = renderSparkline(bk.daily, col);
    }

    // Sub-page interactive breakdown chips for AI Toolkits & Map Atlas
    const renderSubChips = (containerId, keys) => {
      const host = $(containerId);
      if (!host) return;
      const visibleKeys = keys.filter((sk) => !SUB_SCOPES[sk].optional || (b.subs?.[sk]?.count || 0) > 0);
      host.innerHTML = visibleKeys.map((sk) => {
        const meta = SUB_SCOPES[sk];
        const cnt = b.subs?.[sk]?.count || 0;
        const on = state.scope === sk;
        return `<button type="button" class="pc-sub-chip${on ? ' active' : ''}" data-sub-scope="${sk}" style="--chip-accent:${meta.color}" title="Filter dashboard to ${esc(meta.label)}">${esc(meta.chip)} <b>${fmtNum(cnt)}</b></button>`;
      }).join('');
      host.querySelectorAll('.pc-sub-chip').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const sk = btn.dataset.subScope;
          setScope(state.scope === sk ? SUB_SCOPES[sk].parent : sk);
        });
      });
    };
    renderSubChips('#cardSubsEras', ['eras:unreal', 'eras:ut99', 'eras:ut2003', 'eras:ut2004', 'eras:ut3', 'eras:ut4']);
    renderSubChips('#cardSubsToolkit', ['toolkit:hub', 'toolkit:unreal', 'toolkit:ut99', 'toolkit:ut2003', 'toolkit:ut2004', 'toolkit:ut3', 'toolkit:ut4']);
    renderSubChips('#cardSubsAtlas', ['atlas:hub', 'atlas:unreal', 'atlas:ut99', 'atlas:ut2003', 'atlas:ut2004', 'atlas:ut3', 'atlas:ut4']);
    renderSubChips('#cardSubsBots', ['bots:hub', 'bots:unreal', 'bots:ut99', 'bots:ut2003', 'bots:ut2004', 'bots:ut3', 'bots:ut4']);
    renderSubChips('#cardSubsSounds', ['sounds:hub', 'sounds:unreal', 'sounds:ut99', 'sounds:ut2003', 'sounds:ut2004', 'sounds:ut3', 'sounds:ut4']);

    // Show Other series toggle only if there are other paths
    $('#otherSeriesChip').hidden = b.other.count === 0;
  }

  /* =========================================================================
   * INTERACTIVE MULTI-SERIES VISITS OVER TIME CHART
   * ========================================================================= */
  function buildTimelinePoints() {
    const b = state.buckets;
    if (!b || !b.days.length) return [];

    let gran = state.chartGran;
    if (gran === 'auto') gran = (state.range === '24h' || state.range === '7d') ? 'hourly' : 'daily';

    const subMeta = SUB_SCOPES[state.scope] || null;
    const subBucket = subMeta ? (b.subs?.[state.scope] || null) : null;

    const pts = [];
    if (gran === 'hourly') {
      const limitDays = state.range === '24h' ? 2 : Math.min(b.days.length, 14);
      const startIdx = Math.max(0, b.days.length - limitDays);
      for (let i = startIdx; i < b.days.length; i++) {
        const day = b.days[i];
        for (let h = 0; h < 24; h++) {
          const ts = new Date(`${day}T${String(h).padStart(2, '0')}:00:00Z`);
          if (state.rangeWindow && (ts < state.rangeWindow.startDate || ts > state.rangeWindow.endDate)) continue;
          const lbl = state.tzMode === 'local'
            ? ts.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : `${day.slice(5)} ${String(h).padStart(2, '0')}:00 UTC`;
          pts.push({
            label: lbl,
            shortLabel: state.tzMode === 'local'
              ? ts.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
              : `${String(h).padStart(2, '0')}h`,
            dayLabel: day.slice(5),
            main:     b.main.daily[i].hourly[h]     || 0,
            eras:     b.eras.daily[i].hourly[h]     || 0,
            toolkit:  b.toolkit.daily[i].hourly[h]  || 0,
            race:     b.race.daily[i].hourly[h]     || 0,
            atlas:    b.atlas.daily[i].hourly[h]    || 0,
            bots:     b.bots.daily[i].hourly[h]     || 0,
            sounds:   b.sounds.daily[i].hourly[h]   || 0,
            discords: b.discords.daily[i].hourly[h] || 0,
            youtube:  b.youtube.daily[i].hourly[h]  || 0,
            insights: b.insights.daily[i].hourly[h] || 0,
            other:    b.other.daily[i].hourly[h]    || 0,
            total:    b.total.daily[i].hourly[h]    || 0,
            sub:      subBucket ? (subBucket.daily[i].hourly[h] || 0) : 0,
          });
        }
      }
    } else {
      for (let i = 0; i < b.days.length; i++) {
        const day = b.days[i];
        pts.push({
          label: day,
          shortLabel: day.slice(5),
          main:     b.main.daily[i].count     || 0,
          eras:     b.eras.daily[i].count     || 0,
          toolkit:  b.toolkit.daily[i].count  || 0,
          race:     b.race.daily[i].count     || 0,
          atlas:    b.atlas.daily[i].count    || 0,
          bots:     b.bots.daily[i].count     || 0,
          sounds:   b.sounds.daily[i].count   || 0,
          discords: b.discords.daily[i].count || 0,
          youtube:  b.youtube.daily[i].count  || 0,
          insights: b.insights.daily[i].count || 0,
          other:    b.other.daily[i].count    || 0,
          total:    b.total.daily[i].count    || 0,
          sub:      subBucket ? (subBucket.daily[i].count || 0) : 0,
        });
      }
    }

    if (gran === 'cumulative') {
      const acc = { main: 0, eras: 0, toolkit: 0, race: 0, atlas: 0, bots: 0, sounds: 0, discords: 0, youtube: 0, insights: 0, other: 0, total: 0, sub: 0 };
      pts.forEach((p) => {
        for (const k of Object.keys(acc)) { acc[k] += p[k]; p[k] = acc[k]; }
      });
    }
    return pts;
  }

  function renderTimeline() {
    const svg = $('#timelineSvg');
    const empty = $('#chartEmpty');
    const pts = buildTimelinePoints();
    if (!pts.length) {
      svg.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    const W = 1000, H = 320;
    const pad = { top: 20, right: 20, bottom: 36, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const pageKeys = ['main', 'eras', 'toolkit', 'race', 'atlas', 'bots', 'sounds', 'discords', 'youtube', 'insights'].concat(state.buckets.other.count > 0 ? ['other'] : []);
    const activePageKeys = pageKeys.filter((k) => state.visibleSeries[k]);
    const showTotal = state.visibleSeries.total && state.chartMode === 'lines';

    // Determine Y max
    let yMax = 1;
    pts.forEach((p) => {
      if (state.chartMode === 'stacked' || state.chartMode === 'bars') {
        const sum = activePageKeys.reduce((s, k) => s + p[k], 0);
        if (sum > yMax) yMax = sum;
      } else {
        if (showTotal && p.total > yMax) yMax = p.total;
        activePageKeys.forEach((k) => { if (p[k] > yMax) yMax = p[k]; });
      }
    });
    // Nice ceiling
    const mag = Math.pow(10, Math.floor(Math.log10(yMax)));
    yMax = Math.ceil(yMax / (mag / 2)) * (mag / 2);
    if (yMax < 4) yMax = 4;

    const xOf = (i) => pad.left + (pts.length === 1 ? plotW / 2 : (i / (pts.length - 1)) * plotW);
    const yOf = (v) => pad.top + plotH - (v / yMax) * plotH;

    const activeSubMeta = SUB_SCOPES[state.scope] || null;
    let out = `<defs>`;
    ['main', 'eras', 'toolkit', 'race', 'atlas', 'bots', 'sounds', 'discords', 'youtube', 'insights', 'other', 'total'].forEach((k) => {
      out += `<linearGradient id="cg-${k}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${PAGES[k].color}" stop-opacity=".30"/>
        <stop offset="100%" stop-color="${PAGES[k].color}" stop-opacity=".02"/>
      </linearGradient>`;
    });
    if (activeSubMeta) {
      out += `<linearGradient id="cg-sub" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${activeSubMeta.color}" stop-opacity=".36"/>
        <stop offset="100%" stop-color="${activeSubMeta.color}" stop-opacity=".03"/>
      </linearGradient>`;
    }
    out += `</defs>`;

    // Horizontal gridlines & Y labels
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const val = Math.round((yMax / ticks) * t);
      const y = yOf(val);
      out += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="${t === 0 ? '' : '3 4'}"/>`;
      out += `<text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#6d778c" font-size="11" font-family="JetBrains Mono, monospace">${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}</text>`;
    }

    // X axis labels (max ~8)
    const stepLbl = Math.max(1, Math.ceil(pts.length / 8));
    for (let i = 0; i < pts.length; i += stepLbl) {
      const x = xOf(i);
      const lbl = pts[i].dayLabel && pts.length > 30 ? pts[i].dayLabel : pts[i].shortLabel;
      out += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#6d778c" font-size="11" font-family="JetBrains Mono, monospace">${esc(lbl)}</text>`;
    }

    const focusKey = SUB_SCOPES[state.scope]?.parent || state.scope;
    if (state.chartMode === 'bars') {
      const bw = Math.max(2, Math.min(26, (plotW / pts.length) * 0.72));
      pts.forEach((p, i) => {
        let cum = 0;
        const cx = xOf(i) - bw / 2;
        activePageKeys.forEach((k) => {
          const v = p[k];
          if (!v) return;
          const yTop = yOf(cum + v);
          const yBot = yOf(cum);
          const bh = Math.max(1, yBot - yTop);
          const op = (focusKey === 'all' || focusKey === k) ? 0.92 : 0.25;
          out += `<rect x="${cx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${PAGES[k].color}" fill-opacity="${op}" rx="1.5"/>`;
          cum += v;
        });
      });
    } else if (state.chartMode === 'stacked') {
      const prevTop = new Array(pts.length).fill(0);
      activePageKeys.forEach((k) => {
        const nextTop = pts.map((p, i) => prevTop[i] + p[k]);
        const topPts = nextTop.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`);
        const botPts = prevTop.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).reverse();
        const op = (focusKey === 'all' || focusKey === k) ? 0.42 : 0.14;
        const stOp = (focusKey === 'all' || focusKey === k) ? 0.95 : 0.35;
        out += `<polygon points="${topPts.concat(botPts).join(' ')}" fill="${PAGES[k].color}" fill-opacity="${op}"/>`;
        out += `<polyline points="${topPts.join(' ')}" fill="none" stroke="${PAGES[k].color}" stroke-opacity="${stOp}" stroke-width="1.8" stroke-linejoin="round"/>`;
        for (let i = 0; i < pts.length; i++) prevTop[i] = nextTop[i];
      });
    } else {
      // Multi-line mode
      if (showTotal) {
        const linePts = pts.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.total).toFixed(1)}`).join(' ');
        out += `<polyline points="${linePts}" fill="none" stroke="rgba(232,237,248,0.48)" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      }
      activePageKeys.forEach((k) => {
        const isFocus = !activeSubMeta && (focusKey === 'all' || focusKey === k);
        const strokeW = (!activeSubMeta && focusKey === k) ? 2.8 : isFocus ? 2.1 : 1.25;
        const op = isFocus ? 1 : (activeSubMeta && focusKey === k ? 0.38 : 0.22);
        const coords = pts.map((p, i) => [xOf(i), yOf(p[k])]);
        const lineD = coords.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1)).join('');
        if (!activeSubMeta && (focusKey === k || activePageKeys.length === 1)) {
          const areaD = lineD + `L${coords[coords.length - 1][0].toFixed(1)},${yOf(0).toFixed(1)}L${coords[0][0].toFixed(1)},${yOf(0).toFixed(1)}Z`;
          out += `<path d="${areaD}" fill="url(#cg-${k})"/>`;
        }
        out += `<path d="${lineD}" fill="none" stroke="${PAGES[k].color}" stroke-opacity="${op}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"/>`;
      });
      if (activeSubMeta) {
        const coords = pts.map((p, i) => [xOf(i), yOf(p.sub)]);
        const lineD = coords.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1)).join('');
        const areaD = lineD + `L${coords[coords.length - 1][0].toFixed(1)},${yOf(0).toFixed(1)}L${coords[0][0].toFixed(1)},${yOf(0).toFixed(1)}Z`;
        out += `<path d="${areaD}" fill="url(#cg-sub)"/>`;
        out += `<path d="${lineD}" fill="none" stroke="${activeSubMeta.color}" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    }

    // Interactive hover line + dot layer
    out += `<line id="chartHoverLine" x1="0" y1="${pad.top}" x2="0" y2="${H - pad.bottom}" stroke="rgba(255,255,255,0.35)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>`;
    out += `<g id="chartHoverDots"></g>`;
    out += `<rect id="chartHitZone" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>`;

    svg.innerHTML = out;

    // Bind hover interaction
    const hit = $('#chartHitZone', svg);
    const vline = $('#chartHoverLine', svg);
    const dotsG = $('#chartHoverDots', svg);
    const tip = $('#chartTooltip');
    const stage = $('#chartStage');

    const onMove = (ev) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((ev.clientX - rect.left) / rect.width) * W;
      const idx = Math.max(0, Math.min(pts.length - 1, Math.round(((relX - pad.left) / plotW) * (pts.length - 1))));
      const p = pts[idx];
      const cx = xOf(idx);
      vline.setAttribute('x1', cx.toFixed(1));
      vline.setAttribute('x2', cx.toFixed(1));
      vline.setAttribute('visibility', 'visible');

      if (state.chartMode === 'lines') {
        dotsG.innerHTML = activePageKeys.map((k) =>
          `<circle cx="${cx.toFixed(1)}" cy="${yOf(p[k]).toFixed(1)}" r="4" fill="${PAGES[k].color}" stroke="#05070c" stroke-width="1.5"/>`
        ).join('') + (activeSubMeta ? `<circle cx="${cx.toFixed(1)}" cy="${yOf(p.sub).toFixed(1)}" r="4.8" fill="${activeSubMeta.color}" stroke="#fff" stroke-width="1.6"/>` : '');
      } else {
        dotsG.innerHTML = '';
      }

      const rows = [];
      if (activeSubMeta) rows.push([activeSubMeta.short, p.sub, activeSubMeta.color]);
      if (state.visibleSeries.total) rows.push(['Total Site', p.total, PAGES.total.color]);
      activePageKeys.forEach((k) => rows.push([PAGES[k].short, p[k], PAGES[k].color]));
      tip.innerHTML = `<div class="tt-head">${esc(p.label)}</div>` + rows.map(([name, val, col]) =>
        `<div class="tt-row"><span class="tt-row-l"><span class="dot" style="background:${col}"></span>${esc(name)}</span><strong>${fmtNum(val)}</strong></div>`
      ).join('');
      tip.hidden = false;

      const stageRect = stage.getBoundingClientRect();
      let left = ev.clientX - stageRect.left + 14;
      if (left + tip.offsetWidth > stageRect.width - 10) left = ev.clientX - stageRect.left - tip.offsetWidth - 14;
      let top = ev.clientY - stageRect.top - 16;
      top = Math.max(8, Math.min(stageRect.height - tip.offsetHeight - 8, top));
      tip.style.left = Math.max(8, left) + 'px';
      tip.style.top = top + 'px';
    };

    const onLeave = () => {
      vline.setAttribute('visibility', 'hidden');
      dotsG.innerHTML = '';
      tip.hidden = true;
    };

    hit.addEventListener('mousemove', onMove);
    hit.addEventListener('mouseleave', onLeave);
  }

  /* =========================================================================
   * GEOGRAPHY: NATURAL EARTH CHOROPLETH + COUNTRY LIST + REGION DRILLDOWN
   * ========================================================================= */
  function lerpHex(a, b, t) {
    const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
    const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
    const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
    const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
    const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function colorOnRamp(norm, ramp) {
    if (norm <= 0) return '#121a2a';
    const x = Math.pow(Math.min(1, norm), 0.55); // sqrt curve so mid-tier countries pop clearly
    if (x < 0.5) return lerpHex(ramp[1], ramp[2], x * 2);
    return lerpHex(ramp[2], ramp[3], (x - 0.5) * 2);
  }

  function renderWorldMap(locations) {
    const svg = $('#worldSvg');
    const world = window.WORLD_COUNTRIES || {};
    const ramp = getScopeMeta(state.scope).ramp;
    $('#mapRamp').style.background = `linear-gradient(90deg, ${ramp[0]}, ${ramp[1]}, ${ramp[2]}, ${ramp[3]})`;

    const hitMap = new Map();
    let maxVal = 0, totalVal = 0;
    (locations || []).forEach((l) => {
      if (!l.id) return;
      const code = l.id.toUpperCase();
      hitMap.set(code, { count: l.count || 0, name: l.name || code });
      if ((l.count || 0) > maxVal) maxVal = l.count;
      totalVal += (l.count || 0);
    });
    $('#mapMaxLabel').textContent = maxVal > 0 ? fmtNum(maxVal) : 'Max';

    // Subtle tactical lat/lon graticule
    let out = '<g stroke="rgba(255,255,255,0.035)" stroke-width="0.6">';
    for (let x = 100; x < 1000; x += 100) out += `<line x1="${x}" y1="0" x2="${x}" y2="460"/>`;
    for (let y = 76; y < 460; y += 76) out += `<line x1="0" y1="${y}" x2="1000" y2="${y}"/>`;
    out += '</g>';

    // Country polygons
    out += '<g id="worldPolys">';
    Object.entries(world).forEach(([iso, info]) => {
      if (!info.d) return;
      const rec = hitMap.get(iso);
      const count = rec ? rec.count : 0;
      const fill = colorOnRamp(maxVal > 0 ? count / maxVal : 0, ramp);
      const cls = 'world-country' + (count > 0 ? ' has-hits' : '') + (state.selectedCountry === iso ? ' selected-country' : '');
      out += `<path class="${cls}" data-iso="${iso}" d="${info.d}" fill="${fill}"/>`;
    });
    out += '</g>';

    // Microstate dots + Top 6 hotspot markers
    const topHot = [...hitMap.entries()].filter(([c, v]) => v.count > 0 && world[c] && world[c].p)
      .sort((a, b) => b[1].count - a[1].count);

    out += '<g id="worldMarkers">';
    topHot.forEach(([iso, rec], idx) => {
      const info = world[iso];
      if (!info.d || idx < 6) {
        const [cx, cy] = info.p;
        const r = Math.max(2.6, Math.min(7.5, 2.5 + Math.sqrt(rec.count / Math.max(1, maxVal)) * 5));
        out += `<circle class="world-country has-hits" data-iso="${iso}" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${ramp[3]}" fill-opacity="0.88" stroke="#05070c" stroke-width="1"/>`;
      }
    });
    out += '</g>';

    svg.innerHTML = out;

    // Bind hover & click
    const tip = $('#mapTooltip');
    const stage = $('#mapStage');
    svg.querySelectorAll('[data-iso]').forEach((el) => {
      el.addEventListener('mousemove', (ev) => {
        const iso = el.dataset.iso;
        const rec = hitMap.get(iso);
        const info = world[iso];
        const name = (rec && rec.name) || (info && info.n) || iso;
        const cnt = rec ? rec.count : 0;
        tip.innerHTML = `<div class="tt-head">${isoToFlag(iso)} ${esc(name)} (${iso})</div>
          <div class="tt-row"><span class="tt-row-l">Visits</span><strong>${fmtNum(cnt)}</strong></div>
          <div class="tt-row"><span class="tt-row-l">Share</span><strong>${fmtPct(cnt, totalVal)}</strong></div>` +
          (cnt > 0 ? `<div style="margin-top:5px;font-size:10.5px;color:var(--dim)">Click for regional breakdown</div>` : '');
        tip.hidden = false;
        const sr = stage.getBoundingClientRect();
        let left = ev.clientX - sr.left + 12;
        if (left + tip.offsetWidth > sr.width - 8) left = ev.clientX - sr.left - tip.offsetWidth - 12;
        let top = ev.clientY - sr.top - 12;
        top = Math.max(8, Math.min(sr.height - tip.offsetHeight - 8, top));
        tip.style.left = Math.max(8, left) + 'px';
        tip.style.top = top + 'px';
      });
      el.addEventListener('mouseleave', () => { tip.hidden = true; });
      el.addEventListener('click', () => {
        const iso = el.dataset.iso;
        const rec = hitMap.get(iso);
        if (rec && rec.count > 0) openCountryDrilldown(iso, rec.name || (world[iso] && world[iso].n) || iso);
      });
    });
  }

  async function openCountryDrilldown(iso, name) {
    state.selectedCountry = iso;
    renderWorldMap(state.scopedStats.locations || []);
    const drawer = $('#regionDrawer');
    const title = $('#regionDrawerTitle');
    const list = $('#regionList');
    drawer.hidden = false;
    title.textContent = `${isoToFlag(iso)} ${name} · Regions / States`;
    list.innerHTML = '<span class="empty-msg" style="margin:0">Loading regions…</span>';

    try {
      let regs = [];
      if (state.token && state.rangeWindow) {
        const params = { start: state.rangeWindow.start, end: state.rangeWindow.end, limit: 24 };
        if (state.scope !== 'all') {
          const ids = getScopeBucket(state.scope)?.pathIds || [];
          if (ids.length) params.include_paths = ids;
        }
        const res = await gcFetch(`/stats/locations/${encodeURIComponent(iso)}`, params);
        regs = res.stats || [];
      }
      if (!regs.length) {
        list.innerHTML = '<span class="empty-msg" style="margin:0">No sub-region granularity reported for this country.</span>';
      } else {
        list.innerHTML = regs.map((r) => `<div class="region-item"><span title="${esc(r.name)}">${esc(r.name || 'Unknown')}</span><strong>${fmtNum(r.count)}</strong></div>`).join('');
      }
    } catch (e) {
      list.innerHTML = `<span class="empty-msg" style="margin:0">Could not load regions (${esc(e.message)}).</span>`;
    }
  }

  function renderGeo() {
    const locs = (state.scopedStats.locations || []).filter((l) => l.count > 0);
    renderWorldMap(locs);

    const world = window.WORLD_COUNTRIES || {};
    const total = locs.reduce((s, l) => s + l.count, 0);

    // Continent rollup
    const contTotals = new Map();
    locs.forEach((l) => {
      const code = (l.id || '').toUpperCase();
      const cont = (world[code] && world[code].c) || 'Other';
      contTotals.set(cont, (contTotals.get(cont) || 0) + l.count);
    });
    const contSorted = [...contTotals.entries()].sort((a, b) => b[1] - a[1]);
    $('#continentPills').innerHTML = contSorted.map(([c, v]) =>
      `<span class="cont-pill">${esc(c)}<b>${fmtPct(v, total)}</b></span>`
    ).join('');

    // Country table
    const q = state.countrySearch.trim().toLowerCase();
    const filtered = q
      ? locs.filter((l) => (l.name || '').toLowerCase().includes(q) || (l.id || '').toLowerCase().includes(q))
      : locs;

    $('#countryTotalBadge').textContent = `${locs.length} ${locs.length === 1 ? 'country' : 'countries'}`;
    const listEl = $('#countryList');
    if (!filtered.length) {
      listEl.innerHTML = '<p class="empty-msg">No matching countries for this range / page scope.</p>';
      return;
    }

    const max = locs[0].count || 1;
    const fillCls = getScopeMeta(state.scope).fillClass || '';
    listEl.innerHTML = filtered.map((l) => {
      const iso = (l.id || '').toUpperCase();
      const pctW = (l.count / max * 100).toFixed(1);
      return `<div class="bar-row clickable" data-country-row="${esc(iso)}" data-country-name="${esc(l.name || iso)}">
        <div class="bar-fill ${fillCls}" style="width:${pctW}%"></div>
        <div class="bar-label">
          <span class="flag">${isoToFlag(iso)}</span>
          <span class="name">${esc(l.name || iso)}</span>
          <span class="sub">${esc(iso)}</span>
        </div>
        <div class="bar-val">${fmtNum(l.count)}<small>${fmtPct(l.count, total)}</small></div>
      </div>`;
    }).join('');

    listEl.querySelectorAll('[data-country-row]').forEach((row) => {
      row.addEventListener('click', () => openCountryDrilldown(row.dataset.countryRow, row.dataset.countryName));
    });
  }

  /* =========================================================================
   * 7x24 TEMPORAL RHYTHM HEATMAP (UTC OR LOCAL TIMEZONE)
   * ========================================================================= */
  function renderHeatmap() {
    const wrap = $('#heatmapWrap');
    if (!state.buckets) {
      wrap.innerHTML = '<p class="empty-msg">Hourly rhythm heatmap appears once visits load.</p>';
      return;
    }
    const bk = getScopeBucket(state.scope);
    if (!bk || !bk.daily.length) {
      wrap.innerHTML = '<p class="empty-msg">No hourly visits in this scope.</p>';
      return;
    }

    // 0 = Mon .. 6 = Sun
    const grid = Array.from({ length: 7 }, () => new Array(24).fill(0));
    const hourSums = new Array(24).fill(0);
    let weekdaySum = 0, weekendSum = 0;

    bk.daily.forEach((d) => {
      if (!Array.isArray(d.hourly)) return;
      for (let h = 0; h < 24; h++) {
        const v = d.hourly[h] || 0;
        if (!v) continue;
        const dt = new Date(`${d.day}T${String(h).padStart(2, '0')}:00:00Z`);
        const dowRaw = state.tzMode === 'local' ? dt.getDay() : dt.getUTCDay(); // 0=Sun..6=Sat
        const hr = state.tzMode === 'local' ? dt.getHours() : dt.getUTCHours();
        const rowIdx = (dowRaw + 6) % 7; // Mon=0..Sun=6
        grid[rowIdx][hr] += v;
        hourSums[hr] += v;
        if (dowRaw === 0 || dowRaw === 6) weekendSum += v; else weekdaySum += v;
      }
    });

    const maxCell = Math.max(1, ...grid.flat());
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const ramp = getScopeMeta(state.scope).ramp;

    let html = '<div class="hm-grid"><div></div>';
    for (let h = 0; h < 24; h++) html += `<div class="hm-hour-lbl">${h % 3 === 0 ? String(h).padStart(2, '0') : ''}</div>`;
    for (let r = 0; r < 7; r++) {
      html += `<div class="hm-day">${dayLabels[r]}</div>`;
      for (let h = 0; h < 24; h++) {
        const v = grid[r][h];
        const bg = v > 0 ? colorOnRamp(v / maxCell, ramp) : 'rgba(255,255,255,0.035)';
        const title = `${dayLabels[r]} ${String(h).padStart(2, '0')}:00 (${state.tzMode.toUpperCase()}) · ${fmtNum(v)} visits`;
        html += `<div class="hm-cell" style="background:${bg}" title="${esc(title)}"></div>`;
      }
    }
    html += '</div>';
    wrap.innerHTML = html;

    // Peak 3-hour window & quietest 3-hour window
    const tot = weekdaySum + weekendSum;
    if (tot > 0) {
      let bestH = 0, bestSum = -1, quietH = 0, quietSum = Infinity;
      for (let h = 0; h < 24; h++) {
        const s3 = hourSums[h] + hourSums[(h + 1) % 24] + hourSums[(h + 2) % 24];
        if (s3 > bestSum) { bestSum = s3; bestH = h; }
        if (s3 < quietSum) { quietSum = s3; quietH = h; }
      }
      const fmtSpan = (h) => `${String(h).padStart(2, '0')}:00–${String((h + 3) % 24).padStart(2, '0')}:00`;
      $('#insPeakWindow').textContent = `${fmtSpan(bestH)} (${fmtPct(bestSum, tot)})`;
      $('#insWeekSplit').textContent = `${fmtPct(weekdaySum, tot)} / ${fmtPct(weekendSum, tot)}`;
      $('#insQuietWindow').textContent = `${fmtSpan(quietH)} (${fmtPct(quietSum, tot)})`;
    } else {
      $('#insPeakWindow').textContent = '—';
      $('#insWeekSplit').textContent = '—';
      $('#insQuietWindow').textContent = '—';
    }
  }

  /* =========================================================================
   * REFERRERS & CHANNEL INTELLIGENCE
   * ========================================================================= */
  function classifyChannel(refName, scheme) {
    const s = String(refName || '').toLowerCase();
    if (!s || s === '(direct)' || s === 'direct') return 'Direct / Dark Social';
    if (s.includes('bustacell.github.io')) return 'Internal Cross-Link';
    if (s.includes('youtube.com') || s.includes('youtu.be')) return 'YouTube';
    if (s.includes('reddit.com') || s.includes('redd.it')) return 'Reddit';
    if (s.includes('github.com') || s.includes('github.io')) return 'GitHub';
    if (s.includes('eatsleeput.com')) return 'EatSleepUT';
    if (s.includes('discord.com') || s.includes('discord.gg')) return 'Discord';
    if (s.includes('twitter.com') || s.includes('x.com') || s === 't.co') return 'X / Twitter';
    if (scheme === 'g' || s.includes('google') || s.includes('bing') || s.includes('duckduckgo') || s.includes('ecosia') || s.includes('brave')) return 'Search Engine';
    if (s.includes('oldunreal') || s.includes('ut99.org') || s.includes('unrealarchive') || s.includes('unrealsp') || s.includes('beyondunreal') || s.includes('liandri')) return 'Unreal / UT Community';
    return 'Other Web';
  }

  function renderReferrers() {
    const refs = (state.scopedStats.toprefs || []).filter((r) => r.count > 0);
    const chipsEl = $('#channelChips');
    const listEl = $('#referrerList');
    if (!refs.length) {
      chipsEl.innerHTML = '';
      listEl.innerHTML = '<p class="empty-msg">No referrer hits recorded in this scope yet.</p>';
      return;
    }

    const total = refs.reduce((s, r) => s + r.count, 0);
    const chanMap = new Map();
    refs.forEach((r) => {
      const ch = classifyChannel(r.name, r.ref_scheme);
      chanMap.set(ch, (chanMap.get(ch) || 0) + r.count);
    });
    const channels = [...chanMap.entries()].sort((a, b) => b[1] - a[1]);

    chipsEl.innerHTML = channels.slice(0, 6).map(([ch, cnt]) =>
      `<span class="ch-chip">${esc(ch)}<b>${fmtPct(cnt, total)}</b></span>`
    ).join('');

    const fillCls = getScopeMeta(state.scope).fillClass || '';
    const rows = state.refTab === 'channels'
      ? channels.map(([name, count]) => ({ name, count, sub: '' }))
      : refs.slice(0, 14).map((r) => ({ name: r.name || '(Direct)', count: r.count, sub: classifyChannel(r.name, r.ref_scheme) }));

    const max = rows[0]?.count || 1;
    listEl.innerHTML = rows.map((r) => {
      const w = (r.count / max * 100).toFixed(1);
      return `<div class="bar-row">
        <div class="bar-fill ${fillCls}" style="width:${w}%"></div>
        <div class="bar-label">
          <span class="name" title="${esc(r.name)}">${esc(r.name)}</span>
          ${r.sub ? `<span class="sub">${esc(r.sub)}</span>` : ''}
        </div>
        <div class="bar-val">${fmtNum(r.count)}<small>${fmtPct(r.count, total)}</small></div>
      </div>`;
    }).join('');
  }

  /* =========================================================================
   * AUDIENCE TECH PROFILE (DEVICES / OS / BROWSERS / LANGUAGES)
   * ========================================================================= */
  function renderTech() {
    const sizes = state.scopedStats.sizes || [];
    const sTot = sizes.reduce((s, x) => s + (x.count || 0), 0);
    let desk = 0, mob = 0, tab = 0, unk = 0;
    sizes.forEach((x) => {
      const id = String(x.id || x.name || '').toLowerCase();
      if (id.includes('desktop') || id.includes('computer') || id.includes('large')) desk += x.count || 0;
      else if (id.includes('phone') || id.includes('mobile')) mob += x.count || 0;
      else if (id.includes('tablet')) tab += x.count || 0;
      else unk += x.count || 0;
    });
    $('#devDesktop').textContent = sTot ? fmtPct(desk, sTot) : '—';
    $('#devMobile').textContent  = sTot ? fmtPct(mob, sTot) : '—';
    $('#devTablet').textContent  = sTot ? fmtPct(tab, sTot) : '—';
    $('#devOther').textContent   = sTot ? fmtPct(unk, sTot) : '—';

    const rows = (state.scopedStats[state.techTab] || []).filter((x) => x.count > 0);
    const listEl = $('#techList');
    if (!rows.length) {
      listEl.innerHTML = '<p class="empty-msg">No tech breakdown recorded in this scope yet.</p>';
      return;
    }
    const tot = rows.reduce((s, x) => s + x.count, 0);
    const max = rows[0].count || 1;
    const fillCls = getScopeMeta(state.scope).fillClass || '';
    listEl.innerHTML = rows.slice(0, 10).map((r) => `
      <div class="bar-row">
        <div class="bar-fill ${fillCls}" style="width:${(r.count / max * 100).toFixed(1)}%"></div>
        <div class="bar-label"><span class="name">${esc(r.name || r.id || 'Unknown')}</span></div>
        <div class="bar-val">${fmtNum(r.count)}<small>${fmtPct(r.count, tot)}</small></div>
      </div>`).join('');
  }

  /* =========================================================================
   * GITHUB RELEASE FUNNEL (ALL 6 REPOS: UNREAL + UT99 + UT2003 + UT2004 + UT3 + UT4)
   * ========================================================================= */
  function renderGithub() {
    const gh = state.github;
    if (!gh) return;
    const u1  = gh.unreal;
    const u99 = gh.ut99;
    const u03 = gh.ut2003;
    const u04 = gh.ut2004;
    const u3  = gh.ut3;
    const u4  = gh.ut4;

    const cardMap = [
      [u1,  'U1'],
      [u99, '99'],
      [u03, '03'],
      [u04, '04'],
      [u3,  '3'],
      [u4,  '4'],
    ];
    for (const [info, suf] of cardMap) {
      const vEl = $(`#ghCmp${suf}Ver`);
      const sEl = $(`#ghCmp${suf}Stars`);
      const dEl = $(`#ghCmp${suf}Dl`);
      const rEl = $(`#ghCmp${suf}Rels`);
      const fEl = $(`#ghCmp${suf}Forks`);
      if (!info) {
        if (vEl) vEl.textContent = 'API err';
        continue;
      }
      if (vEl) vEl.textContent = info.latestTag || info.releases?.[0]?.tag || '—';
      if (sEl) sEl.textContent = `★ ${fmtNum(info.repo.stargazers_count)}`;
      if (dEl) dEl.textContent = `${fmtNum(info.totalDownloads)} ${info.totalDownloads === 1 ? 'DL' : 'DLs'}`;
      if (rEl) rEl.textContent = `${info.releases.length} ${info.releases.length === 1 ? 'rel' : 'rels'}`;
      if (fEl) fEl.textContent = `${fmtNum(info.repo.forks_count)} ${info.repo.forks_count === 1 ? 'fork' : 'forks'}`;
    }
    $$('#ghRepoCompare .gh-repo-card').forEach((c) => c.classList.toggle('active', c.dataset.ghpick === state.ghRepoTab));

    // Top KPI tile always shows combined totals across all 6 live toolkits
    const allRepos = [u1, u99, u03, u04, u3, u4].filter(Boolean);
    const combStars = allRepos.reduce((s, r) => s + (r.repo.stargazers_count || 0), 0);
    const combForks = allRepos.reduce((s, r) => s + (r.repo.forks_count || 0), 0);
    const combDls   = allRepos.reduce((s, r) => s + (r.totalDownloads || 0), 0);
    $('#kpiStarsTag').textContent = `★ ${fmtNum(combStars)}`;
    $('#kpiDownloadsValue').textContent = fmtNum(combDls);
    $('#kpiDownloadsSub').textContent = `U1: ${fmtNum(u1?.totalDownloads || 0)} · 99: ${fmtNum(u99?.totalDownloads || 0)} · 03: ${fmtNum(u03?.totalDownloads || 0)} · 04: ${fmtNum(u04?.totalDownloads || 0)} · 3: ${fmtNum(u3?.totalDownloads || 0)} · 4: ${fmtNum(u4?.totalDownloads || 0)}`;

    // Active tab breakdown
    const tab = state.ghRepoTab;
    const picked = tab === 'all' ? null : (gh[tab] || null);
    const stars = picked ? (picked.repo.stargazers_count || 0) : combStars;
    const forks = picked ? (picked.repo.forks_count || 0) : combForks;
    const totalDls = picked ? (picked.totalDownloads || 0) : combDls;
    const rels = picked
      ? (picked.releases || [])
      : allRepos.flatMap((r) => r.releases || []).sort((a, b) => new Date(b.date) - new Date(a.date));

    $('#ghStars').textContent = fmtNum(stars);
    $('#ghForks').textContent = fmtNum(forks);
    $('#ghTotalDl').textContent = fmtNum(totalDls);

    const META = {
      unreal: { cls: ' u1',  lbl: 'Unreal', fill: 'fill-portal' },
      ut99:   { cls: '',     lbl: 'UT99',   fill: '' },
      ut2003: { cls: ' u03', lbl: 'UT2003', fill: 'fill-violet' },
      ut2004: { cls: ' u04', lbl: 'UT2004', fill: 'fill-cyan' },
      ut3:    { cls: ' u3',  lbl: 'UT3',    fill: 'fill-amber' },
      ut4:    { cls: ' u4',  lbl: 'UT4',    fill: 'fill-emerald' },
    };

    const convLbl = $('#ghConvLabel');
    let denomVisits = 0;
    if (tab === 'all') {
      denomVisits = state.buckets ? (state.buckets.main.count + state.buckets.toolkit.count) : 0;
      if (convLbl) convLbl.textContent = 'Est. DL / Home+TK';
    } else {
      const subV = state.buckets?.subs?.['toolkit:' + tab]?.count || 0;
      denomVisits = subV;
      if (convLbl) convLbl.textContent = `Est. DL / ${META[tab]?.lbl || tab} Visit`;
    }
    if (denomVisits > 0 && totalDls > 0) {
      const conv = ((totalDls / denomVisits) * 100);
      $('#ghConvRate').textContent = (conv > 99 ? '>99%' : conv.toFixed(1) + '%');
    } else {
      $('#ghConvRate').textContent = '—';
    }

    const listEl = $('#ghReleaseList');
    if (!rels.length) {
      listEl.innerHTML = '<p class="empty-msg">No public releases found.</p>';
      return;
    }
    const maxDl = Math.max(1, ...rels.map((r) => r.downloads));
    const cacheNote = state.ghFromCache ? '<p class="panel-footnote" style="margin:0 0 6px">Showing cached GitHub snapshot (API rate limit active).</p>' : '';
    listEl.innerHTML = cacheNote + rels.map((r) => {
      const dt = r.date ? new Date(r.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : '';
      const sz = fmtSize(r.size);
      const metaSub = sz ? `${dt} · ${sz}` : dt;
      const m = META[r.repoKey] || META.ut99;
      const badge = tab === 'all' ? `<span class="gh-rel-badge${m.cls}">${m.lbl}</span>` : '';
      return `<div class="bar-row">
        <div class="bar-fill ${m.fill}" style="width:${(r.downloads / maxDl * 100).toFixed(1)}%"></div>
        <div class="bar-label">
          ${badge}<a class="name" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.tag)}</a>
          <span class="sub">${esc(metaSub)}</span>
        </div>
        <div class="bar-val">${fmtNum(r.downloads)} <small>${r.downloads === 1 ? 'DL' : 'DLs'}</small></div>
      </div>`;
    }).join('');
  }

  /* =========================================================================
   * AUTOMATED DEDUCED SIGNALS
   * ========================================================================= */
  function renderDeducedSignals() {
    const el = $('#signalsList');
    const signals = [];

    if (state.buckets) {
      const b = state.buckets;
      const pages = [
        { k: 'main',     label: 'Portal Home (/)',                 c: b.main.count,     d: computeHalfDelta(b.main.daily) },
        { k: 'eras',     label: '6 Era Hubs (/<era>/)',            c: b.eras.count,     d: computeHalfDelta(b.eras.daily) },
        { k: 'toolkit',  label: 'AI Toolkits (/toolkit/*)',        c: b.toolkit.count,  d: computeHalfDelta(b.toolkit.daily) },
        { k: 'atlas',    label: 'Map Atlas (All 6 Eras)',          c: b.atlas.count,    d: computeHalfDelta(b.atlas.daily) },
        { k: 'race',     label: '50 Caps, One Race',               c: b.race.count,     d: computeHalfDelta(b.race.daily) },
        { k: 'discords', label: 'UT99 Discord Directory',          c: b.discords.count, d: computeHalfDelta(b.discords.daily) },
        { k: 'youtube',  label: 'YouTube Telemetry',               c: b.youtube.count,  d: computeHalfDelta(b.youtube.daily) },
        { k: 'insights', label: 'Insights Observatory',            c: b.insights.count, d: computeHalfDelta(b.insights.daily) },
        { k: 'bots',     label: 'Sister Observatory · Bots',       c: b.bots.count,     d: computeHalfDelta(b.bots.daily) },
        { k: 'sounds',   label: 'Sister Observatory · Audio',      c: b.sounds.count,   d: computeHalfDelta(b.sounds.daily) },
      ];
      const pageSum = pages.reduce((s, p) => s + p.c, 0);
      const leader = [...pages].sort((a, z) => z.c - a.c)[0];

      if (pageSum > 0) {
        signals.push({
          ico: '🏆', cls: '',
          title: `Traffic leader: ${leader.label}`,
          body: `Captures ${fmtPct(leader.c, pageSum)} (${fmtNum(leader.c)} hits) across bustacell.github.io (8 properties) + sister Observatory (2) in this ${state.range.toUpperCase()} window.`,
        });
      }

      const fastest = [...pages].filter((p) => p.d && p.c > 0).sort((a, z) => z.d.pct - a.d.pct)[0];
      if (fastest && fastest.d.pct !== 0) {
        signals.push({
          ico: fastest.d.pct > 0 ? '📈' : '📉', cls: fastest.d.pct > 0 ? 'green' : 'race',
          title: `Strongest momentum: ${fastest.label} (${fastest.d.text})`,
          body: 'Comparing the second half of the selected date range against the first half shows where audience attention is accelerating.',
        });
      }

      // Top Era Breakdown across the 6 Toolkits, 6 Map Atlases, 6 Bot Labs & 6 Audio Labs
      const eras = ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4'];
      const eraLbl = { unreal: 'Unreal', ut99: 'UT99', ut2003: 'UT2003', ut2004: 'UT2004', ut3: 'UT3', ut4: 'UT4' };
      const topTk = eras.map((e) => [eraLbl[e], b.subs?.['toolkit:' + e]?.count || 0]).sort((a, z) => z[1] - a[1]);
      const topAt = eras.map((e) => [eraLbl[e], b.subs?.['atlas:' + e]?.count || 0]).sort((a, z) => z[1] - a[1]);
      const topBt = eras.map((e) => [eraLbl[e], b.subs?.['bots:' + e]?.count || 0]).sort((a, z) => z[1] - a[1]);
      const topSn = eras.map((e) => [eraLbl[e], b.subs?.['sounds:' + e]?.count || 0]).sort((a, z) => z[1] - a[1]);
      if (topTk[0][1] > 0 || topAt[0][1] > 0 || topBt[0][1] > 0 || topSn[0][1] > 0) {
        const tkSummary = topTk.filter(([, v]) => v > 0).map(([k, v]) => `${k} (${fmtNum(v)})`).join(' · ') || 'No sub-page hits yet';
        const atSummary = topAt.filter(([, v]) => v > 0).map(([k, v]) => `${k} (${fmtNum(v)})`).join(' · ') || 'No sub-page hits yet';
        const btSummary = topBt.filter(([, v]) => v > 0).map(([k, v]) => `${k} (${fmtNum(v)})`).join(' · ') || 'No sub-page hits yet';
        const snSummary = topSn.filter(([, v]) => v > 0).map(([k, v]) => `${k} (${fmtNum(v)})`).join(' · ') || 'No sub-page hits yet';
        signals.push({
          ico: '🗺️', cls: 'cyan',
          title: `6-Era Leaders: ${topTk[0][1] > 0 ? topTk[0][0] + ' Toolkit' : 'Toolkits'} · ${topAt[0][1] > 0 ? topAt[0][0] + ' Atlas' : 'Map Atlas'} · ${topBt[0][1] > 0 ? topBt[0][0] + ' Bots' : 'Bot Lab'} · ${topSn[0][1] > 0 ? topSn[0][0] + ' Audio' : 'Audio Lab'}`,
          body: `Toolkits: ${tkSummary} | Atlases: ${atSummary} | Bots: ${btSummary} | Audio: ${snSummary}.`,
        });
      }

      // Cross-page navigation depth & internal link flow
      if (b.total.count > 0 && pageSum > 0) {
        const ratio = pageSum / b.total.count;
        const internalRef = (state.scopedStats.toprefs || []).filter((r) => String(r.name || '').toLowerCase().includes('bustacell.github.io')).reduce((s, r) => s + r.count, 0);
        signals.push({
          ico: '🔗', cls: 'cyan',
          title: `Cross-page exploration: ${ratio.toFixed(2)} pages / visitor`,
          body: internalRef > 0
            ? `${fmtNum(internalRef)} visits arrived via internal cross-links across your Portal, 6 AI Toolkits, 6 Map Atlases, Labs, and 50 Caps.`
            : 'Interlinking between Portal Home, AI Toolkits, Map Atlas, Labs, and 50 Caps turns single-page visitors into multi-page explorers.',
        });
      }

      // Geographic concentration (EU + NA)
      const locs = state.scopedStats.locations || [];
      const world = window.WORLD_COUNTRIES || {};
      const totLoc = locs.reduce((s, l) => s + l.count, 0);
      if (totLoc > 0) {
        let eu = 0, na = 0;
        locs.forEach((l) => {
          const cont = world[(l.id || '').toUpperCase()]?.c;
          if (cont === 'Europe') eu += l.count;
          else if (cont === 'North America') na += l.count;
        });
        signals.push({
          ico: '🌍', cls: 'cyan',
          title: `Unreal & UT heartland: ${fmtPct(eu, totLoc)} Europe · ${fmtPct(na, totLoc)} North America`,
          body: `Reaching ${locs.filter((l) => l.count > 0).length} countries in total. Click any highlighted country on the map to inspect regional/state clusters.`,
        });
      }

      // Desktop vs Mobile skew
      const sizes = state.scopedStats.sizes || [];
      const sTot = sizes.reduce((s, x) => s + x.count, 0);
      if (sTot > 0) {
        const desk = sizes.filter((x) => String(x.id || x.name || '').toLowerCase().includes('desktop')).reduce((s, x) => s + x.count, 0);
        const deskPct = Math.round((desk / sTot) * 100);
        signals.push({
          ico: '🖥️', cls: '',
          title: `${deskPct}% desktop audience`,
          body: deskPct >= 65
            ? 'Heavy desktop share — ideal for high-res 3D telemetry replays, SVG/PNG floor-plan exports, and ZIP toolkit downloads.'
            : 'Significant mobile share — keep mobile layout & YouTube links front and center.',
        });
      }
    }

    if (state.github) {
      const entries = [
        ['Unreal', state.github.unreal],
        ['UT99', state.github.ut99],
        ['UT2003', state.github.ut2003],
        ['UT2004', state.github.ut2004],
        ['UT3', state.github.ut3],
        ['UT4', state.github.ut4],
      ];
      const totDls = entries.reduce((s, [, r]) => s + (r?.totalDownloads || 0), 0);
      const totStars = entries.reduce((s, [, r]) => s + (r?.repo.stargazers_count || 0), 0);
      const totRels = entries.reduce((s, [, r]) => s + (r?.releases.length || 0), 0);
      const mainV = state.buckets ? (state.buckets.main.count + state.buckets.toolkit.count) : 0;
      const breakdown = entries.map(([lbl, r]) => `${lbl}: ${fmtNum(r?.totalDownloads || 0)} DLs (★ ${fmtNum(r?.repo.stargazers_count || 0)})`).join(' · ');
      signals.push({
        ico: '📦', cls: 'green',
        title: `${fmtNum(totDls)} toolkit ZIP downloads · ★ ${fmtNum(totStars)} stars (All 6 Toolkits)`,
        body: mainV > 0
          ? `${breakdown} across ${totRels} releases — ~${((totDls / mainV) * 100).toFixed(1)}% of home + toolkit visits.`
          : `${breakdown} across ${totRels} GitHub releases.`,
      });
    }

    if (state.youtube && state.youtube.channel) {
      const ch = state.youtube.channel;
      const upd = state.youtube.meta?.updatedAt ? state.youtube.meta.updatedAt.slice(0, 10) : '';
      signals.push({
        ico: '▶', cls: 'race',
        title: `YouTube ${ch.handle || '@bustacell'}: ${fmtNum(ch.subscribers)} subs · ${fmtNum(ch.totalViews)} views`,
        body: `${fmtNum(ch.videoCount)} videos · ${fmtNum(Math.round(ch.watchHours || 0))} watch hours${upd ? ' · snapshot ' + upd : ''}.`,
      });
    }

    el.innerHTML = signals.length
      ? signals.map((s) => `<div class="signal-card">
          <div class="signal-ico ${s.cls}">${s.ico}</div>
          <div class="signal-body"><strong>${esc(s.title)}</strong><p>${esc(s.body)}</p></div>
        </div>`).join('')
      : '<p class="empty-msg">Signals compute automatically once telemetry loads.</p>';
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
    listEl.innerHTML = sorted.map((h) => {
      const bucket = h.event ? 'event' : (classifySubPath(h.path) || classifyPath(h.path));
      return `<div class="bar-row">
        <div class="bar-fill" style="width:${((h.count || 0) / max * 100).toFixed(1)}%"></div>
        <div class="bar-label">
          <span class="name"><code>${esc(h.path)}</code></span>
          <span class="sub">${esc(bucket)}</span>
        </div>
        <div class="bar-val">${fmtNum(h.count)}</div>
      </div>`;
    }).join('');
  }

  /* =========================================================================
   * EVENT WIRING & BOOTSTRAP
   * ========================================================================= */
  function setScope(newScope) {
    if (state.scope === newScope) return;
    state.scope = newScope;
    state.selectedCountry = null;
    $('#regionDrawer').hidden = true;
    updateScopeLabels();
    renderKpisAndCards();
    renderTimeline();
    renderHeatmap();

    const seq = ++state.syncSeq;
    loadScopedBreakdowns(seq).then(() => {
      if (seq !== state.syncSeq) return;
      renderKpisAndCards();
      renderGeo();
      renderReferrers();
      renderTech();
      renderDeducedSignals();
    });
  }

  function wireEvents() {
    // Time range selector
    $$('#rangeSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#rangeSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.range = b.dataset.range;
      state.selectedCountry = null;
      $('#regionDrawer').hidden = true;
      syncAll(false);
    }));

    // Scope pills & clickable Page Cards
    $$('#scopePills .scope-pill').forEach((b) => b.addEventListener('click', () => setScope(b.dataset.scope)));
    $$('#pageCards .page-card').forEach((c) => {
      const pick = () => setScope(state.scope === c.dataset.scopeCard ? 'all' : c.dataset.scopeCard);
      c.addEventListener('click', pick);
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });

    // Chart mode & granularity
    $$('#chartModeSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#chartModeSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.chartMode = b.dataset.mode;
      renderTimeline();
    }));
    $$('#chartGranSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#chartGranSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.chartGran = b.dataset.gran;
      renderTimeline();
    }));
    $$('#seriesToggles input').forEach((chk) => chk.addEventListener('change', () => {
      state.visibleSeries[chk.dataset.series] = chk.checked;
      renderTimeline();
    }));

    // Timezone toggle
    $$('#tzSeg button').forEach((b) => b.addEventListener('click', () => {
      $$('#tzSeg button').forEach((x) => x.classList.toggle('active', x === b));
      state.tzMode = b.dataset.tz;
      renderHeatmap();
      renderTimeline();
    }));

    // Referrer & Tech tabs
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

    // Country search & region close
    $('#countryFilter').addEventListener('input', (e) => {
      state.countrySearch = e.target.value;
      renderGeo();
    });
    $('#btnCloseRegion').addEventListener('click', () => {
      state.selectedCountry = null;
      $('#regionDrawer').hidden = true;
      renderWorldMap(state.scopedStats.locations || []);
    });

    // GitHub repo tab switcher & clickable comparison cards
    const setGhTab = (tab) => {
      state.ghRepoTab = tab;
      $$('#ghRepoSeg button').forEach((x) => x.classList.toggle('active', x.dataset.ghrepo === tab));
      renderGithub();
    };
    $$('#ghRepoSeg button').forEach((b) => b.addEventListener('click', () => setGhTab(b.dataset.ghrepo)));
    $$('#ghRepoCompare .gh-repo-card').forEach((c) => c.addEventListener('click', () => {
      setGhTab(state.ghRepoTab === c.dataset.ghpick ? 'all' : c.dataset.ghpick);
    }));

    // Topbar actions
    $('#btnRefresh').addEventListener('click', () => {
      syncAll(true);
      loadGithubTelemetry(true);
      loadYoutubeSnapshot();
      runSiteAudit();
    });
    $('#btnReaudit').addEventListener('click', runSiteAudit);

    // Export snapshot JSON
    $('#btnExportJson').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        mode: 'live',
        range: state.range,
        scope: state.scope,
        window: state.rangeWindow,
        pages: state.buckets ? {
          total: state.buckets.total.count,
          main: state.buckets.main.count,
          eras: state.buckets.eras.count,
          toolkit: state.buckets.toolkit.count,
          race: state.buckets.race.count,
          atlas: state.buckets.atlas.count,
          bots: state.buckets.bots.count,
          sounds: state.buckets.sounds.count,
          discords: state.buckets.discords.count,
          youtube: state.buckets.youtube.count,
          insights: state.buckets.insights.count,
          other: state.buckets.other.count,
          subPages: Object.fromEntries(SUB_KEYS.map((sk) => [sk, state.buckets.subs?.[sk]?.count || 0])),
        } : null,
        scopedStats: state.scopedStats,
        github: state.github,
        youtube: state.youtube ? state.youtube.channel : null,
        audit: state.auditResults,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `bustacell-insights-${state.range}-${state.scope}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }

  function init() {
    wireEvents();
    state.token = DEFAULT_TOKEN;
    renderWorldMap([]);
    loadGithubTelemetry(false);
    loadYoutubeSnapshot();
    runSiteAudit();
    syncAll(false);
  }

  init();
})();
