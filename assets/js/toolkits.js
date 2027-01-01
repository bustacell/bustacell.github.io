/* Unreal Tournament AI Toolkits — Multi-Era Hub Runtime (/toolkit/)
 * Loads live GitHub release telemetry across Unreal, UT99, UT2003, UT2004, UT3 & UT4,
 * powers the Quick-Start game picker, copy buttons, inline YouTube players & reveals.
 */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmtNum = (n) => Math.round(n).toLocaleString('en-US');

  /* ---- nav scroll state & spy ---- */
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const navLinks = $$('.nav nav a');
  if ('IntersectionObserver' in window && navLinks.length) {
    const spy = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((a) => {
      const h = a.getAttribute('href');
      const t = h && h.startsWith('#') ? $(h) : null;
      if (t) spy.observe(t);
    });
  }

  /* ---- scroll reveals ---- */
  const rev = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) rev.forEach((el) => el.classList.add('in'));
  else {
    $$('.hub-hero .reveal, .strip .reveal').forEach((el, idx) => {
      el.style.transitionDelay = idx * 45 + 'ms';
      requestAnimationFrame(() => el.classList.add('in'));
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = $$('.reveal', e.target.parentElement);
      e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 4) * 50 + 'ms';
      e.target.classList.add('in');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px 80px 0px', threshold: 0.01 });
    rev.forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });
  }

  /* ---- inline YouTube click-to-play cinema embeds ---- */
  $$('[data-film]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const player = document.createElement('iframe');
      player.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(link.dataset.film) + '?autoplay=1';
      player.title = link.getAttribute('aria-label') || 'YouTube video player';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      link.replaceWith(player);
      player.focus();
    });
  });

  /* ---- copy buttons ---- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const code = $('#' + b.dataset.copy);
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.textContent);
      b.textContent = 'Copied';
      b.classList.add('done');
    } catch {
      window.getSelection().selectAllChildren(code);
      b.textContent = 'Select & copy';
    }
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800);
  }));

  /* ---- prompt gallery: filter, clips that only run while visible ---- */
  const askCards = $$('.ask-card');
  $$('[data-ask]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-ask]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    askCards.forEach((c) => { c.hidden = b.dataset.ask !== 'all' && c.dataset.kind !== b.dataset.ask; });
  }));
  const clips = $$('.ask-clip');
  const pauseBtn = $('#askPause');
  let paused = reduce;
  const visible = new Set();
  const syncClip = (v) => {
    if (!paused && visible.has(v)) v.play().catch(() => {});
    else v.pause();
  };
  if (clips.length && 'IntersectionObserver' in window) {
    const watch = new IntersectionObserver((es) => es.forEach((e) => {
      visible[e.isIntersecting ? 'add' : 'delete'](e.target);
      syncClip(e.target);
    }), { threshold: 0.35 });
    clips.forEach((v) => watch.observe(v));
  }
  if (pauseBtn) {
    const label = () => {
      pauseBtn.textContent = paused ? 'Play clips' : 'Pause clips';
    };
    pauseBtn.removeAttribute('aria-pressed');
    label();
    pauseBtn.addEventListener('click', () => { paused = !paused; label(); clips.forEach(syncClip); });
  }

  /* ---- feature table: pick one game ---- */
  const ft = $('#featureTable');
  if (ft) {
    const note = $('#ftNote');
    const noteAll = note.textContent;
    const small = window.matchMedia('(max-width: 720px)');
    const pick = (game) => {
      ft.dataset.focus = game;
      $$('[data-ft]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ft === game)));
      $$('[data-g]', ft).forEach((c) => c.classList.toggle('is-on', c.dataset.g === game));
      if (game === 'all') { note.textContent = noteAll; return; }
      const name = $(`thead [data-g="${game}"] a`, ft).textContent;
      const only = $$('tbody tr', ft)
        .filter((r) => $$('td.has', r).length === 1 && $(`td.has[data-g="${game}"]`, r))
        .map((r) => $('th', r).firstChild.textContent);
      const link = document.createElement('a');
      link.href = game + '/';
      link.textContent = `Open the ${name} toolkit →`;
      note.replaceChildren(only.length ? `Only in ${name}: ${only.join(', ')}. ` : '', link);
    };
    $$('[data-ft]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.ft)));
    const fit = () => {
      if (small.matches && ft.dataset.focus === 'all') pick('ut99');
      else if (!small.matches) pick('all');
    };
    fit();
    small.addEventListener('change', fit);
  }

  /* ---- Quick-Start game picker ---- */
  const pickTabs = $$('[data-pick-game]');
  const pickPanels = $$('[data-pick-panel]');
  function selectGame(game) {
    pickTabs.forEach((t) => {
      const on = t.dataset.pickGame === game;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    pickPanels.forEach((p) => { p.hidden = p.dataset.pickPanel !== game; });
  }
  pickTabs.forEach((t) => {
    t.addEventListener('click', () => selectGame(t.dataset.pickGame));
    t.addEventListener('keydown', (e) => {
      const idx = pickTabs.indexOf(t);
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) {
        e.preventDefault();
        const next = pickTabs[(idx + d + pickTabs.length) % pickTabs.length];
        selectGame(next.dataset.pickGame);
        next.focus();
      }
    });
  });

  /* ---- Live GitHub Release Telemetry across all 6 eras ---- */
  const REPOS = ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4'];
  const CACHE_KEY = 'utkits-hub-gh-v4';

  let liveTelemetry = {};
  let recipeReady = false;

  function applyTelemetry(data) {
    liveTelemetry = data || {};
    let totalDls = 0;
    let totalRels = 0;
    for (const key of REPOS) {
      const info = data[key];
      if (!info) continue;
      totalDls += info.downloads || 0;
      totalRels += info.count || 0;

      $$(`[data-ver="${key}"]`).forEach((el) => {
        if (info.tag) el.textContent = info.tag;
      });
      $$(`[data-dls="${key}"]`).forEach((el) => {
        if (info.downloads > 0) el.textContent = fmtNum(info.downloads);
      });
      $$(`[data-zip="${key}"]`).forEach((link) => {
        if (info.zipUrl) link.href = info.zipUrl;
        if (info.tag && link.dataset.zipLabel !== 'keep') {
          link.textContent = `Download ${info.tag} ↓`;
        }
      });
      if (Array.isArray(info.skills) && info.skills.length) {
        $$(`[data-skills-list="${key}"]`).forEach((box) => {
          box.innerHTML = info.skills
            .map((s) => {
              const titleAttr = s.summary ? ` title="${s.summary.replace(/"/g, '&quot;')}"` : '';
              return `<span class="hub-cmd"${titleAttr}>${s.cmd.replace(/[<>&]/g, '')}</span>`;
            })
            .join('');
        });
        $$(`[data-matrix-skills="${key}"]`).forEach((cell) => {
          const cmdsHtml = info.skills
            .map((s) => `<code>${s.cmd.replace(/[<>&]/g, '')}</code>`)
            .join(', ');
          cell.innerHTML = cmdsHtml;
        });
      }
      if (info.taskSkillCount) {
        $$(`[data-skill-count="${key}"]`).forEach((el) => {
          el.textContent = info.hasStartSkill ? `${info.taskSkillCount} + 1` : String(info.taskSkillCount);
        });
      }
    }
    const stripDls = $('#hubTotalDls');
    if (stripDls && totalDls > 0) stripDls.textContent = fmtNum(totalDls);
    const stripRels = $('#hubTotalRels');
    if (stripRels && totalRels > 0) stripRels.textContent = String(totalRels);
    window.UTAgent?.apply();
    if (recipeReady) refreshRecipeCard();
  }

  /* ---- "What Do You Want to Make?" Interactive Recipe Picker ---- */
  const ERA_META = {
    unreal: { name: 'Unreal ’98', engine: 'UE1 (.unr)', color: '#7fe3c8', repo: 'bustacell/unreal-ai-toolkit' },
    ut99:   { name: 'UT99',       engine: 'UE1 (.unr)', color: '#f4b740', repo: 'bustacell/ut99-ai-toolkit' },
    ut2003: { name: 'UT2003',     engine: 'UE2 (.ut2)', color: '#b57dff', repo: 'bustacell/ut2003-ai-toolkit' },
    ut2004: { name: 'UT2004',     engine: 'UE2 (.ut2)', color: '#38b6ff', repo: 'bustacell/ut2004-ai-toolkit' },
    ut3:    { name: 'UT3',        engine: 'UE3 (.ut3)', color: '#ff7b29', repo: 'bustacell/ut3-ai-toolkit' },
    ut4:    { name: 'UT4',        engine: 'UE4 (.pak)', color: '#2ee68a', repo: 'bustacell/ut4-ai-toolkit' },
  };

  const RECIPES = {
    'frag-movie': {
      eras: ['ut99'],
      byEra: {
        ut99: {
          title: 'Cut a beat-synced 4K UT99 frag movie from .dem replays',
          desc: 'Demo Director scans your local UT99 .dem files at 32× fast-forward, scores shock combos and mid-air frags, captures clean-HUD footage, and edits a beat-synced 4K movie.',
          prompt: '/frag-movie Make a 2-minute beat-synced 4K highlight movie from my best demos',
          reqs: ['<strong>UT99 + OldUnreal v469</strong> with your own <code>.dem</code> replay files', '<strong>Windows 10/11</strong> with OBS Studio &amp; FFmpeg', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Watch ONE TAKE (4K) ↗', href: 'https://www.youtube.com/watch?v=cGU7SHQWTK8' },
        },
      },
    },
    'bot-film': {
      eras: ['ut99', 'ut2004', 'ut2003', 'ut3', 'unreal'],
      byEra: {
        ut99: {
          title: 'Film a UT99 bot match automatically (no demos, no OBS)',
          desc: 'Uses the DDFilm director mutator + ffmpeg gfxcapture to track live fights across takes and cut the sharpest combat clips into a 60 fps highlight reel.',
          prompt: '/bot-film Let eight Godlike bots play DM-Deck16][ and cut the best 30 seconds',
          reqs: ['<strong>UT99 + OldUnreal v469</strong> on Windows 10/11', '<strong>FFmpeg</strong> (installed automatically via <code>/start</code>)', '<strong data-agent-name>Claude Code</strong>'],
        },
        ut2004: {
          title: 'Direct a 60 fps ForgeCam Godlike bot reel in UT2004',
          desc: 'Launches UT2004 with smooth ForgeCam camera flights, tracks Godlike bot kills, and automatically selects the best clips for a crisp 60 fps showcase.',
          prompt: '/bot-film Let eight Godlike bots play my map and cut the best 30 seconds',
          reqs: ['<strong>Unreal Tournament 2004</strong> (OldUnreal v3374 recommended)', '<strong>Windows 10/11</strong> + FFmpeg', '<strong data-agent-name>Claude Code</strong>'],
        },
        ut2003: {
          title: 'Capture a UT2003 ForgeCam bot highlight reel',
          desc: 'Runs live bot takes on any stock or generated UT2003 arena, verifies take quality, and trims the best kills into a ready-to-share video.',
          prompt: '/bot-film Let eight bots play DM-Asbestos and cut the best 30 seconds',
          reqs: ['<strong>Unreal Tournament 2003</strong> install on Windows 10/11', '<strong>FFmpeg</strong> + Python', '<strong data-agent-name>Claude Code</strong>'],
        },
        ut3: {
          title: 'Film foot & vehicle bot combat in UT3 with game sound',
          desc: 'Deploys the UT3 director mutator for cameras on foot and in vehicles, capturing real-speed takes and game audio via ffmpeg.',
          prompt: '/bot-film Film a vehicle CTF match on VCTF-Suspense and cut a 45-second highlight reel',
          reqs: ['<strong>Unreal Tournament 3</strong> (Patch 2.1 / Black Edition)', '<strong>Windows 10/11</strong> + FFmpeg', '<strong data-agent-name>Claude Code</strong>'],
        },
        unreal: {
          title: 'Film bots fighting through an Unreal (1998) campaign level',
          desc: 'On a campaign level the bots go in as one armed team against its monsters; on Dm maps they fight each other. A director cuts between first person, chase and drone cameras, and the best moments become a 60 fps reel.',
          prompt: '/bot-film Send five bots into SkyTown against the monsters and cut the best 45 seconds',
          reqs: ['<strong>Unreal Gold + OldUnreal Patch 227</strong>', '<strong>Windows 10/11</strong> + FFmpeg 8 + Python', '<strong data-agent-name>Claude Code</strong>'],
        },
      },
    },
    'port-map': {
      eras: ['ut3'],
      byEra: {
        ut3: {
          title: 'Rebuild a UT2003 map in Unreal Tournament 3',
          desc: 'Reads the .ut2 from your own UT2003, rebuilds shapes, materials, terrain, water, sky, fog, light, lifts, items and bot paths, and lets the UT3 editor build a playable level.',
          prompt: '/port-map Port DM-Antalus to UT3 and play it with bots',
          reqs: ['<strong>Your own UT2003 and UT3</strong> (both are only read)', '<strong>Windows 10/11</strong> + Python', 'For your own machine: maps by Epic or other authors may not be shared'],
        },
      },
    },
    'photo-map': {
      eras: ['ut2004', 'ut2003'],
      byEra: {
        ut2003: {
          title: 'Turn a photo or floor sketch into a playable UT2003 map',
          desc: 'The toolkit works out the camera of your photo, rebuilds the room with the game\'s own parts, adds weapons and bot paths, and compiles a playable .ut2 map.',
          prompt: '/map-gen Turn this photo into a playable UT2003 deathmatch map with bot paths',
          reqs: ['<strong>Unreal Tournament 2003</strong> with UnrealEd (closed during build)', '<strong>Any reference photo or sketch</strong> of a room, courtyard, or layout', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Download DM-PhotoCellar ↓', href: '../downloads/#photocellar', local: true },
        },
        ut2004: {
          title: 'Turn a photo or floor sketch into a playable UT2004 map',
          desc: 'Give the agent a photo or sketch. The UT2004 AI Toolkit extracts layout proportions, places stock meshes, pickups & bot paths, and compiles a playable .ut2 automatically.',
          prompt: '/map-gen Turn this photo into a playable UT2004 deathmatch arena with bot paths',
          reqs: ['<strong>Unreal Tournament 2004</strong> with UnrealEd (closed during build)', '<strong>Any reference photo or sketch</strong> of a room, courtyard, or layout', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Watch Photo-to-Map Film ↗', href: 'https://youtu.be/80h37p4kuDc' },
        },
      },
    },
    'code-map': {
      eras: ['ut4', 'ut99', 'ut2004', 'ut3', 'ut2003', 'unreal'],
      byEra: {
        ut4: {
          title: 'Generate & walk a 3D UT4 arena — 0 GB game install needed',
          desc: 'Describe a DM or CTF map in plain English and walk it immediately in the standalone OpenGL 3.3 trial — or build lit maps with baked lighting, bot paths & your logo in the UT4 Editor.',
          prompt: '/map-gen Build a duel arena around a frozen waterfall with a hidden armor and let me walk it',
          reqs: ['<strong>Windows 10/11 + OpenGL 3.3</strong> (no UT4 required for 3D trial!)', '<strong>Optional:</strong> UT4 Pre-Alpha Editor for baked lighting & playable bot CTF', '<strong data-agent-name>Claude Code</strong>'],
        },
        ut99: {
          title: 'Author & compile a playable UT99 BSP arena in Python',
          desc: 'Writes parametric CSG brushes, lighting, pickups & ReachSpecs in Python, compiles headless via ucc build, and runs an automated bot playtest to verify captures.',
          prompt: '/mapgen Build a compact symmetrical CTF arena with a central sniper spire and verify bots cap',
          reqs: ['<strong>UT99 + OldUnreal v469</strong> (use a separate working copy/backup)', '<strong>Windows 10/11</strong> + Python', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Watch CTF-Lumen ↗', href: 'https://www.youtube.com/watch?v=xW-zzuxrJZA' },
        },
        ut2004: {
          title: 'Generate DM & CTF UT2004 arenas with stock meshes & your logo',
          desc: 'Combines Python CSG geometry, stock StaticMeshes, custom logo decals, and automated UnrealEd EXEC compilation into ready-to-play .ut2 maps.',
          prompt: '/map-gen Build a symmetrical CTF arena with stock meshes, jump pads, and my logo',
          reqs: ['<strong>Unreal Tournament 2004</strong> (keep UnrealEd closed during build)', '<strong>Windows 10/11</strong> + Python', '<strong data-agent-name>Claude Code</strong>'],
        },
        ut3: {
          title: 'Build playable DM & CTF .ut3 maps with headless UT3 Editor',
          desc: 'Authors UE3 arena geometry, stock meshes & custom logos in Python, compiles headless, and validates layout & navigation automatically.',
          prompt: '/map-gen Make a small deathmatch map with a central pit and the Shield Belt at the bottom',
          reqs: ['<strong>UT3 Black Edition / Patch 2.1</strong> (maps save cleanly to Documents\\CustomMaps)', '<strong>Windows 10/11</strong> + Python', '<strong data-agent-name>Claude Code</strong>'],
        },
        ut2003: {
          title: 'Build two-level UT2003 arenas via Python CSG & UnrealEd EXEC',
          desc: 'Generates parametric UE2 BSP brushes, stock meshes, pickups & bot paths and compiles headless via UnrealEd EXEC.',
          prompt: '/map-gen Build a two-level industrial UT2003 deathmatch map with balanced pickups',
          reqs: ['<strong>Unreal Tournament 2003</strong> install on Windows 10/11', 'Keep UnrealEd closed while compiling', '<strong data-agent-name>Claude Code</strong>'],
        },
        unreal: {
          title: 'Generate Nali temples & classic DM maps for Unreal (1998)',
          desc: 'Uses t3d.py parametric CSG templates and map_check.py verification to compile playable Unreal Gold .unr levels with monsters and exits via UnrealEd 227.',
          prompt: '/map-gen Build a Nali cliffside shrine with a water courtyard and two Skaarj guarding the exit',
          reqs: ['<strong>Unreal Gold + OldUnreal Patch 227</strong>', 'Use a separate working copy when writing into <code>Maps\\</code>', '<strong data-agent-name>Claude Code</strong>'],
        },
      },
    },
    blender: {
      eras: ['ut99', 'unreal'],
      byEra: {
        ut99: {
          title: 'Render Blender 5 Cycles shorts straight from local UT99 assets',
          desc: 'Extracts BSP map geometry, LodMesh character rigs, textures & .umx soundtracks from your own UT99 install into staged Blender Cycles scenes.',
          prompt: '/blender-studio Render DM-Deck16][ as a dramatic museum miniature with volumetric acid glow',
          reqs: ['<strong>UT99</strong> local install (zero assets bundled in repo)', '<strong>Blender 5</strong> + Python on Windows 10/11', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Watch The Cleaner ↗', href: 'https://www.youtube.com/watch?v=pKKiVRNFYP4' },
        },
        unreal: {
          title: 'Export Unreal (1998) maps to glTF for Blender Cycles',
          desc: 'Uses unrealizer.py to export classic Na Pali temples and single-player architecture straight from local .unr files into Blender-ready glTF.',
          prompt: '/map-atlas Export TheSunspire to glTF and render a preview frame for Blender',
          reqs: ['<strong>Unreal Gold (Patch 227)</strong> local install', '<strong>Blender</strong> + Python', '<strong data-agent-name>Claude Code</strong>'],
        },
      },
    },
    mutator: {
      eras: ['ut99'],
      byEra: {
        ut99: {
          title: 'Scaffold, compile & runtime-test a UT99 UnrealScript mutator',
          desc: 'Generates clean .uc source + .int menu registration, compiles .u packages via ucc make, runs -FORCELOGFLUSH runtime checks, and packages a clean release ZIP.',
          prompt: '/ut-mod Build a Low Gravity Plus mutator with configurable air control and package a release ZIP',
          reqs: ['<strong>UT99 + OldUnreal v469</strong> (separate dev copy recommended)', '<strong>Windows 10/11</strong> + PowerShell', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Watch Toolkit Overview ↗', href: 'https://youtu.be/RVXOkfPsVSM' },
        },
      },
    },
    'map-atlas': {
      eras: ['ut99', 'ut2004', 'unreal', 'ut3', 'ut2003', 'ut4'],
      byEra: {
        ut99: {
          title: 'Extract UT99 floor plans, ReachSpecs & run Map Doctor',
          desc: 'Parses local .unr files with zero UnrealEd required to output crisp multi-level SVG/PNG floor plans and diagnose missing or clashing packages.',
          prompt: '/map-atlas Draw DM-Deck16][ with all pickups, bot paths, and run Map Doctor checks',
          reqs: ['<strong>UT99</strong> local install (100% read-only)', '<strong>Python</strong> (installed by <code>/start</code>)', '<strong data-agent-name>Claude Code</strong>'],
          example: { label: 'Browse Live 64-Map Atlas →', href: '../map-atlas/ut99/', local: true },
        },
        ut2004: {
          title: 'Map UT2004 arenas, StaticMeshes, terrain & Onslaught links',
          desc: 'Reads local .ut2 binaries directly to produce multi-level blueprints with vehicles, PowerNode link graphs, and weapon pickups.',
          prompt: '/map-atlas Draw ONS-Torlan and show every PowerNode link and vehicle spawn',
          reqs: ['<strong>UT2004</strong> local install (100% read-only)', '<strong>Python</strong> + <span data-agent-name>Claude Code</span>'],
          example: { label: 'Browse Live 119-Map Atlas →', href: '../map-atlas/ut2004/', local: true },
        },
        unreal: {
          title: 'Draw Unreal (1998) campaign world maps & 1,408 monster spawns',
          desc: 'Traces the full 39-level Unreal and 20-level Return to Na Pali exit chains plus individual level floor plans straight from .unr binaries.',
          prompt: '/map-atlas Draw the whole Unreal campaign as one connected world map',
          reqs: ['<strong>Unreal Gold</strong> local install (100% read-only)', '<strong>Python</strong> + <span data-agent-name>Claude Code</span>'],
          example: { label: 'Browse Live 103-Map Atlas →', href: '../map-atlas/unreal/', local: true },
        },
        ut3: {
          title: 'Decode UE3 LZO1X .ut3 maps, Warfare orbs & 389 vehicles',
          desc: 'Pure-Python UE3 binary reader extracts collision hulls, Warfare Prime Node graphs, vehicle spawns, and bot paths.',
          prompt: '/map-atlas Draw WAR-Torlan and explain which nodes connect the two cores',
          reqs: ['<strong>UT3</strong> local install (100% read-only)', '<strong>Python</strong> + <span data-agent-name>Claude Code</span>'],
          example: { label: 'Browse Live 62-Map Atlas →', href: '../map-atlas/ut3/', local: true },
        },
        ut2003: {
          title: 'Extract UT2003 floor plans, G16 terrain & Bombing Run routes',
          desc: 'Reads .ut2 v120/121 binaries for architectural floor plans, Bombing Run goals, Double Domination points, and bot navigation.',
          prompt: '/map-atlas Draw BR-Anubis and highlight the shortest ball-carrier routes',
          reqs: ['<strong>UT2003</strong> local install (100% read-only)', '<strong>Python</strong> + <span data-agent-name>Claude Code</span>'],
          example: { label: 'Browse Live 53-Map Atlas →', href: '../map-atlas/ut2003/', local: true },
        },
        ut4: {
          title: 'Inspect UT4 Detour NavMesh slabs, Flag Run & UTPathNodes',
          desc: 'Extracts UE4 .pak arena floor plans, Detour v7 NavMesh layers, pickup timings, and Flag Run layouts.',
          prompt: '/map-atlas Show me DM-Outpost23 and break down its high-value pickup routes',
          reqs: ['<strong>UT4 Pre-Alpha</strong> local install (for custom extraction)', '<strong>Python</strong> + <span data-agent-name>Claude Code</span>'],
          example: { label: 'Browse Live 32-Map Atlas →', href: '../map-atlas/ut4/', local: true },
        },
      },
    },
  };

  let curGoal = 'frag-movie';
  let curRecipeEra = 'ut99';

  function refreshRecipeCard() {
    const goalsWrap = $('#recipeGoals');
    const card = $('#recipeCard');
    if (!goalsWrap || !card) return;
    const spec = RECIPES[curGoal];
    if (!spec) return;
    if (!spec.eras.includes(curRecipeEra)) curRecipeEra = spec.eras[0];
    const r = spec.byEra[curRecipeEra];
    const meta = ERA_META[curRecipeEra];
    const tel = liveTelemetry[curRecipeEra] || {};

    card.style.setProperty('--rc-accent', meta.color);
    goalsWrap.style.setProperty('--rc-accent', meta.color);

    $$('.recipe-goal', goalsWrap).forEach((b) => {
      const on = b.dataset.goal === curGoal;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });

    $('#recipeEras').innerHTML = spec.eras.map((id) => {
      const em = ERA_META[id];
      const on = id === curRecipeEra;
      return `<button type="button" class="recipe-era-btn${on ? ' is-on' : ''}" data-recipe-era="${id}" aria-pressed="${on}" style="--eb-col:${em.color}"><i aria-hidden="true"></i>${em.name}</button>`;
    }).join('');

    $('#recipeEraPill').textContent = `${meta.name} · ${meta.engine}`;
    $('#recipeVerPill').textContent = tel.tag || 'MIT Release';
    $('#recipeRepo').textContent = meta.repo;
    $('#recipeHeadline').textContent = r.title;
    $('#recipeDesc').textContent = r.desc;
    $('#recipePromptCode').textContent = r.prompt;
    $('#recipeReqList').innerHTML = r.reqs.map((x) => `<li>${x}</li>`).join('');

    const zipHref = tel.zipUrl || `https://github.com/${meta.repo}/releases/latest`;
    const zipText = tel.tag ? `Download ${tel.tag} ZIP ↓` : `Download ${meta.name} ZIP ↓`;
    const exBtn = r.example
      ? `<a class="btn btn-ghost" href="${r.example.href}"${r.example.local ? '' : ' target="_blank" rel="noopener"'}>${r.example.label}</a>`
      : '';
    $('#recipeActions').innerHTML = `
      <a class="btn btn-primary" href="${zipHref}">${zipText}</a>
      <a class="btn btn-ghost" href="${curRecipeEra}/">Open ${meta.name} Toolkit →</a>
      <button type="button" class="btn btn-ghost" data-recipe-start="${curRecipeEra}">3-Step Setup ↓</button>
      ${exBtn}`;
    window.UTAgent?.apply(card); // /map-gen or $map-gen, and the name of the chosen agent
  }

  const recipePicker = $('#recipePicker');
  if (recipePicker) {
    recipeReady = true;
    recipePicker.addEventListener('click', (e) => {
      const g = e.target.closest('[data-goal]');
      if (g) {
        curGoal = g.dataset.goal;
        refreshRecipeCard();
        return;
      }
      const eraBtn = e.target.closest('[data-recipe-era]');
      if (eraBtn) {
        curRecipeEra = eraBtn.dataset.recipeEra;
        refreshRecipeCard();
        return;
      }
      const startBtn = e.target.closest('[data-recipe-start]');
      if (startBtn) {
        selectGame(startBtn.dataset.recipeStart);
        $('#start')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
    refreshRecipeCard();
  }

  // The Gnomon case study only uses the copy, navigation and reveal controls.
  if (document.body.dataset.portalPage === 'gnomon') return;
  const MANIFEST_URL = `${document.body.dataset.portalRoot || '../'}data/releases.json`;
  let cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch { /* ignore */ }
  if (cached && Date.now() - cached.t < 10 * 60 * 1000) {
    applyTelemetry(cached.d);
  } else {
    fetch(MANIFEST_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m) => {
        if (!m || !m.repos) return Promise.reject('empty');
        const out = {};
        for (const key of REPOS) {
          const info = m.repos[key];
          if (!info) continue;
          out[key] = {
            tag: info.latestTag || '',
            zipUrl: info.zipUrl || '',
            downloads: info.totalDownloads || 0,
            count: info.releaseCount || 0,
            skills: info.skills || [],
            taskSkillCount: info.taskSkillCount || 0,
            hasStartSkill: Boolean(info.hasStartSkill),
          };
        }
        return Object.keys(out).length ? out : Promise.reject('empty');
      })
      .catch(() =>
        Promise.allSettled(
          REPOS.map((key) =>
            fetch(`https://api.github.com/repos/bustacell/${key}-ai-toolkit/releases?per_page=20`, {
              headers: { Accept: 'application/vnd.github+json' },
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((rels) => {
                if (!Array.isArray(rels)) return null;
                const pub = rels.filter((r) => !r.draft && !r.prerelease)
                  .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
                const top = pub[0];
                const zip = top && (top.assets || []).find((a) => a.name.endsWith('.zip'));
                const downloads = pub.reduce(
                  (sum, r) => sum + (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0),
                  0
                );
                return [key, { tag: top ? top.tag_name : '', zipUrl: zip ? zip.browser_download_url : '', downloads, count: pub.length }];
              })
          )
        ).then((results) => {
          const out = {};
          for (const r of results) {
            if (r.status === 'fulfilled' && r.value) out[r.value[0]] = r.value[1];
          }
          return out;
        })
      )
      .then((out) => {
        if (out && Object.keys(out).length) {
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: out })); } catch { /* ignore */ }
          applyTelemetry(out);
        }
      })
      .catch(() => {});
  }
})();
