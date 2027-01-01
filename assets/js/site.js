/* Unreal Tournament AI Toolkits — Shared Product Page Runtime (Unreal · UT99 · UT2003 · UT2004 · UT3 · UT4)
 * Drives live GitHub releases, interactive Claude Code / Codex terminal,
 * film category filters, inline YouTube embeds, Map Atlas SVG switcher, and scroll reveals.
 */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');

  const TOOLKIT = document.body.dataset.toolkit || 'ut99';
  const CONFIGS = {
    unreal: {
      repo: 'bustacell/unreal-ai-toolkit',
      metaSuffix: 'MIT · bring your own Unreal Gold (patch 227)',
      sessions: [
        {
          cmd: '/map-atlas',
          lines: [
            ['u', '> /map-atlas Draw NyLeve and build the Unreal & Return to Na Pali campaign world maps'],
            ['s', '● Reading Unreal Gold .unr binaries (v60–69, inline + separate-object BSP)'],
            ['s', '● Extracting floors, items, 1,408 monsters by family, exits & ReachSpec bot paths'],
            ['s', '● campaign.py → walking level-exit teleporters: 39 Unreal + 20 Na Pali levels'],
            ['s', '● site_export.py → 103 maps + 2 campaign sheets + WebGL 3D site data'],
            ['ok', '✓ output\\atlas\\NyLeve\\NyLeve.svg + output\\campaign\\Unreal.svg ready'],
          ],
        },
        {
          cmd: '/map-gen',
          lines: [
            ['u', '> /map-gen Build a Nali shrine level with galleries, torches, Skaarj & an exit teleporter'],
            ['s', '● Authoring convex CSG brushes, world-aligned Ancient textures & actors via t3d.py'],
            ['s', '● map_check.py output\\mapgen\\AIShrine.t3d · layout & reachability verified'],
            ['s', '● Build-Map.ps1 → UnrealEd EXEC (Import · Build All · Save) via window messages'],
            ['s', '● map_atlas.py AIShrine --paths · 0 z-fighting faces · bot paths connected'],
            ['ok', '✓ AIShrine.unr compiled, lit & playable in Unreal Gold 227'],
          ],
        },
        {
          cmd: 'python tools\\unrealizer.py map Vortex2 --preview',
          lines: [
            ['u', '> python tools\\unrealizer.py map Vortex2 --preview'],
            ['s', '● Running external Unrealizer CLI on local Vortex2.unr install'],
            ['s', '● Exporting full level geometry & textures to output\\unrealizer\\maps\\Vortex2.gltf'],
            ['s', '● Rendering Blender preview still of Vortex Rikers corridor'],
            ['ok', '✓ Vortex2.gltf ready for Blender (local assets only — never redistributed)'],
          ],
        },
        {
          cmd: '/start',
          lines: [
            ['u', '> /start'],
            ['s', '● Checking PC · installing Python 3.12 & packages if missing (no restart needed)'],
            ['s', '● Found Unreal Gold install → saved unrealRoot to config.json (read-only)'],
            ['s', '● Extracting NyLeve.unr · BSP + Nali items + creatures + ReachSpecs'],
            ['ok', '✓ output\\atlas\\NyLeve\\NyLeve.png opened — what shall we explore next?'],
          ],
        },
      ],
    },
    ut99: {
      repo: 'bustacell/ut99-ai-toolkit',
      metaSuffix: 'MIT · bring your own UT99',
      sessions: [
        {
          cmd: '/frag-movie',
          lines: [
            ['u', '> /frag-movie'],
            ['s', '● Found 42 demos · scanning at 32× (UT owns the screen meanwhile)'],
            ['s', '● 318 moments: 61 shock combos, 22 air kills, 9 flag saves'],
            ['d', '  ranked by skill · own deaths and spawn kills count against a moment'],
            ['p', '? Three concepts: GRAVITY (air kills only) · COMBO KING · ONE TAKE'],
            ['u', '> GRAVITY, clean HUD, Skyward'],
            ['s', '● Beat grid 148 BPM · 58 shots planned · scripted cameras'],
            ['s', '● Recording with OBS · resumable, finished shots are reused'],
            ['ok', '✓ gravity.mp4 · 2:44 · cut on the beat · −14 LUFS'],
          ],
        },
        {
          cmd: '/blender-studio',
          lines: [
            ['u', '> /blender-studio a silent short on DM-Deck16][: a janitor mops a combo burn off the wall'],
            ['s', '● Extracting the map, the Commando mesh, animations and sounds from your UT'],
            ['s', '● Blocking the shots · measuring every grip so hands really hold the mop'],
            ['p', '? Style frames ready, take a look before the long render'],
            ['u', '> Love it. Warmer light on the crate wall'],
            ['s', '● Cycles 1080p, denoised · frames resume after a reboot'],
            ['s', '● Score, foley and the original UT sounds mixed to −14 LUFS'],
            ['ok', '✓ the-cleaner_2160p.mp4 · 3 thumbnails · title, description, tags'],
          ],
        },
        {
          cmd: '/mapgen',
          lines: [
            ['u', '> /mapgen an indoor CTF map for ComboGib, a domed atrium in the middle'],
            ['s', '● Writing the map as Python: brushes, lights, paths, flags'],
            ['s', '● Distances tuned with your demos: typical flag runs and shot lengths'],
            ['s', '● ucc build → CTF-MyMap.unr (no UnrealEd)'],
            ['s', '● Screenshots from fixed spots · frame-rate check'],
            ['s', '● Bot playtest: 4 bots · flags grabbed and captured'],
            ['ok', '✓ CTF-MyMap.unr is ready to play'],
          ],
        },
        {
          cmd: '/ut-mod',
          lines: [
            ['u', '> /ut-mod build a Low Gravity Plus mutator with air-control boost'],
            ['s', '● New-UTMod.ps1 → ut\\LowGravPlus\\Classes\\LowGravPlus.uc + .int'],
            ['s', '● Writing UnrealScript 1 mutator (ModifyPlayer + CheckReplacement)'],
            ['s', '● Build-UTPackage.ps1 → ucc make compiles LowGravPlus.u (0 warnings)'],
            ['s', '● Testing from UT99 menu with -FORCELOGFLUSH · UnrealTournament.log clean'],
            ['s', '● Pack-UTRelease.ps1 → release_check.py verified deps & private-data scan'],
            ['ok', '✓ output\\release\\LowGravPlus.zip ready for UT99 & UnrealArchive'],
          ],
        },
        {
          cmd: '/bot-film',
          lines: [
            ['u', '> /bot-film Film a 60 fps bot highlight reel on DM-Deck16]['],
            ['s', '● DDFilm.u director mutator loaded · tracking fights (FP, chase, glide & TV cams)'],
            ['s', '● Film-Map.ps1 → ffmpeg gfxcapture recording takes at 60 fps real speed (no OBS)'],
            ['s', '● film_pick.py → scoring kills & cutting top clips into a tight highlight reel'],
            ['ok', '✓ output\\bot-film\\dm-deck16-reel_60fps.mp4 ready'],
          ],
        },
        {
          cmd: '/map-atlas',
          lines: [
            ['u', '> /map-atlas Draw DM-Deck16][ floor plans and check for missing packages'],
            ['s', '● Reading DM-Deck16][.unr directly (no UnrealEd or game launch needed)'],
            ['s', '● Extracted multi-level floors, weapons, health, armor, lifts & ReachSpec bot paths'],
            ['s', '● Map Doctor → 0 missing textures · 0 clashing packages'],
            ['ok', '✓ output\\atlas\\DM-Deck16][\\all.svg + PNG floor plans ready'],
          ],
        },
      ],
    },
    ut2003: {
      repo: 'bustacell/ut2003-ai-toolkit',
      metaSuffix: 'MIT · bring your own UT2003',
      sessions: [
        {
          cmd: '/map-atlas',
          lines: [
            ['u', '> /map-atlas Draw BR-Anubis and CTF-Face3 and compare their routes'],
            ['s', '● Reading UT2003 v120/121 .ut2 packages + StaticMeshes\\*.usx + TerrainInfo'],
            ['s', '● Filtering standable faces near NavigationPoints · dropping ceiling beams & sky rings'],
            ['s', '● Extracted Bombing Run ball spawn, goals, CTF flag bases, weapons & ReachSpecs'],
            ['s', '● atlas_draw.py → crisp PNG + SVG blueprints + interactive site catalog'],
            ['ok', '✓ All 53 playable UT2003 Stock & Bonus Pack arenas exported'],
          ],
        },
        {
          cmd: '/map-gen',
          lines: [
            ['u', '> /map-gen Build a two-level industrial deathmatch arena with a Shock Rifle bridge'],
            ['s', '● Authoring convex CSG brushes, world-aligned textures, lights & PathNodes via t3d.py'],
            ['s', '● Writing output\\mapgen\\DM-AIFoundry.t3d'],
            ['s', '● Build-Map.ps1 → UnrealEd EXEC (MAP IMPORT · BSP · PATHS DEFINE · LIGHT APPLY)'],
            ['s', '● map_atlas.py DM-AIFoundry --paths · verifying floor connectivity & bot routes'],
            ['ok', '✓ DM-AIFoundry.ut2 built, path-checked & ready in UT2003'],
          ],
        },
        {
          cmd: '/bot-film',
          lines: [
            ['u', '> /bot-film Let six bots play DM-Asbestos and cut the best 45 seconds'],
            ['s', '● Build-ForgeCam.ps1 · ForgeCam.u + ForgeKills.uc compiled in System\\'],
            ['d', '  director auto-starts the match and checks each take live so no recording gets lost'],
            ['s', '● Film-Map.ps1 -Map DM-Asbestos -Seconds 180 -Bots 6 -Skill 6'],
            ['s', '● film_pick.py → picking top clips by kills & cutting highlight reel.mp4'],
            ['ok', '✓ reel.mp4 · 1080p highlight reel ready from UT2003 bot match'],
          ],
        },
        {
          cmd: '/start',
          lines: [
            ['u', '> /start'],
            ['s', '● Checking PC · installing Python 3.12 & packages if missing (no restart needed)'],
            ['s', '● Found UT2003 install → saved ut2003Root to config.json (read-only)'],
            ['s', '● Extracting DM-Asbestos.ut2 · BSP + StaticMeshes + pickups + ReachSpecs'],
            ['ok', '✓ output\\atlas\\DM-Asbestos\\DM-Asbestos.png opened — what shall we build next?'],
          ],
        },
      ],
    },
    ut2004: {
      repo: 'bustacell/ut2004-ai-toolkit',
      metaSuffix: 'MIT · bring your own UT2004',
      sessions: [
        {
          cmd: '/map-gen',
          lines: [
            ['u', '> /map-gen Build a symmetrical CTF arena with stock meshes, my logo & Godlike bot film'],
            ['s', '● Writing convex CSG brushes, flag bases, team starts, stock meshes & custom logo via t3d.py'],
            ['s', '● Build-Map.ps1 → UnrealEd EXEC (MAP IMPORT · BSP · PATHS DEFINE · LIGHT APPLY)'],
            ['s', '● map_atlas.py CTF-MyArena --paths · 0 isolated islands · Shoot-Map.ps1 verified'],
            ['s', '● Film-Map.ps1 → smooth slow camera flights & Godlike bot match captured'],
            ['ok', '✓ CTF-MyArena.ut2 built, path-checked & highlight reel ready'],
          ],
        },
        {
          cmd: '/bot-film',
          lines: [
            ['u', '> /bot-film Let eight Godlike bots play CTF-MyArena and cut the best 45 seconds'],
            ['s', '● ForgeCam.u + ForgeKills.uc ready in System\\ · 6 room Notes tagged ForgeFilm'],
            ['s', '● Film-Map.ps1 -Bots 8 -Skill 7 -Pov 0.55 -Sound · ddagrab 60 fps + WASAPI loopback'],
            ['d', '  takes checked live so no recording gets lost · clips picked by kills (ForgeKills)'],
            ['s', '● Recorded 3 takes · contact sheets verified (0 wall-clipped frames)'],
            ['s', '● film_pick.py → matching 1.1× UT2004 TimeDilation cuts to wall-clock audio'],
            ['ok', '✓ reel.mp4 · 1920×1080 · 60 fps · kill-picked highlight reel + contact sheet ready'],
          ],
        },
        {
          cmd: '/map-atlas',
          lines: [
            ['u', '> /map-atlas Draw ONS-Torlan and show every PowerNode link and vehicle'],
            ['s', '● Reading ONS-Torlan.ut2 + StaticMeshes\\*.usx + G16 TerrainInfo heightmap'],
            ['s', '● Filtering standable faces near NavigationPoints · dropping ceiling beams'],
            ['s', '● Extracted 2 PowerCores, 7 PowerNodes, default link graph & 26 VehicleFactories'],
            ['s', '● atlas_draw.py → crisp PNG + SVG blueprints with ReachSpec bot paths'],
            ['ok', '✓ output\\atlas\\ONS-Torlan\\ONS-Torlan.svg + interactive site data exported'],
          ],
        },
        {
          cmd: '/start',
          lines: [
            ['u', '> /start'],
            ['s', '● Checking PC · installing Python 3.12 & packages if missing (no restart needed)'],
            ['s', '● Found UT2004 install → saved ut2004Root to config.json (read-only)'],
            ['s', '● Extracting DM-Rankin.ut2 · BSP + StaticMeshes + pickups + ReachSpecs'],
            ['ok', '✓ output\\atlas\\DM-Rankin\\DM-Rankin.png opened — what shall we build next?'],
          ],
        },
      ],
    },
    ut3: {
      repo: 'bustacell/ut3-ai-toolkit',
      metaSuffix: 'MIT · bring your own UT3',
      sessions: [
        {
          cmd: '/map-gen',
          lines: [
            ['u', '> /map-gen Build a two-level UT3 Deathmatch & CTF arena with my logo and film Godlike bots'],
            ['s', '● Authoring rooms, ramps, stock meshes, jump pads, lights & flag bases via t3d.py'],
            ['s', '● Build-Map.ps1 → driving UT3 Editor headlessly (geometry, lighting & bot paths ~30s)'],
            ['s', '● Verifying built .ut3 against the Python spec · saved in Documents\\...\\CustomMaps'],
            ['s', '● Film-Map.ps1 → taking clean empty-arena pictures, camera flights & Godlike bot takes'],
            ['ok', '✓ DM-AIFoundry.ut3 playable via -useunpublished & ready to share as one .ut3 file'],
          ],
        },
        {
          cmd: '/map-atlas',
          lines: [
            ['u', '> /map-atlas Draw DM-Deck and WAR-Torlan with Warfare links, vehicles and bot paths'],
            ['s', '● Reading cooked UE3 .ut3 packages + LZO1X/zlib chunks + CookedPC static meshes'],
            ['s', '● Extracting collision hulls, Terrain, BSP & BlockingVolumes (line-of-sight filtered)'],
            ['s', '● Found PowerCores, Warfare Nodes, Orb spawners, Necris/Axon vehicles & ReachSpecs'],
            ['s', '● site_export.py → all 62 stock & Titan Pack maps exported to SVG + PNG + JSON'],
            ['ok', '✓ output\\atlas\\WAR-Torlan\\WAR-Torlan.svg + 62-map website data ready'],
          ],
        },
        {
          cmd: 'ue3dump.py',
          lines: [
            ['u', '> python tools\\atlas\\ue3dump.py DM-Deck --actors'],
            ['s', '● ue3pkg.py → package v512/0 · LZO1X chunks decompressed · 4,820 exports'],
            ['s', '● Listing PlayerStarts, weapons, health, Shield Belt, UDamage, teleporters & nodes'],
            ['d', '  Pure-Python lzo1x.py fallback built-in (auto-uses python-lzo when installed)'],
            ['ok', '✓ Full UE3 actor & property dump printed without opening UnrealEd 3'],
          ],
        },
        {
          cmd: '/start',
          lines: [
            ['u', '> /start'],
            ['s', '● Checking PC · installing Python 3.12 & packages if missing (no restart needed)'],
            ['s', '● Found UT3 install → saved ut3Root to config.json'],
            ['s', '● Extracting DM-Deck.ut3 · collision hulls + pickups + JumpPads + bot paths'],
            ['ok', '✓ output\\atlas\\DM-Deck\\DM-Deck.png opened — try /map-gen or WAR-Torlan next!'],
          ],
        },
      ],
    },
    ut4: {
      repo: 'bustacell/ut4-ai-toolkit',
      metaSuffix: 'MIT · 3D trial runs without UT4 · Editor build verified',
      sessions: [
        {
          cmd: '/map-gen',
          lines: [
            ['u', '> /map-gen Build a CTF duel arena with two high routes, baked light, bot paths & my logo'],
            ['s', '● Authoring brushes, CTF bases, lights, pickups & navigation via t3d.py (cm, Z-up)'],
            ['s', '● check_layout.py · 216 cm headroom & all spawn-to-pickup/flag routes verified'],
            ['s', '● Launching standalone OpenGL 3.3 trial (WASD + mouselook, works without UT4)'],
            ['s', '● Importing into UT4 Editor → baking light, building bot paths & testing bot CTF match'],
            ['ok', '✓ Lit, playable UT4 arena built & verified inside the UT4 Editor'],
          ],
        },
        {
          cmd: '/map-atlas',
          lines: [
            ['u', '> /map-atlas Show me DM-Outpost23 and DM-Chill with their strongest pickups and bot routes'],
            ['s', '● Reading UE4 .pak archive · decoding Detour v7 Recast NavMesh tiles'],
            ['s', '● Clustering floor height bands (L1, L2) · reading UTLevelSummary metadata'],
            ['s', '● Extracting weapons, Shield Belt, UDamage, lifts & native UTPathNode jump-pad links'],
            ['s', '● site_export.py → 95 SVG/PNG pairs + quantized WebGL 3D .m3d.gz slabs'],
            ['ok', '✓ output\\atlas\\index.html ready — 32 official UT4 arenas indexed'],
          ],
        },
        {
          cmd: '/start',
          lines: [
            ['u', '> /start'],
            ['s', '● Checking PC · installing Python 3.12 & preview packages if missing (no restart needed)'],
            ['s', '● Running forge.py → building example duel arena DM-Parallax'],
            ['s', '● playtest.py DM-Parallax.layout.json --test · 15/15 route markers verified'],
            ['s', '● Creating Play-Parallax.cmd · launching 3D walk-through (no UT4 install required)'],
            ['ok', '✓ DM-Parallax opened in 3D — describe your own DM or CTF arena to build next'],
          ],
        },
      ],
    },
  };

  const CFG = CONFIGS[TOOLKIT] || CONFIGS.ut99;
  const REPO = CFG.repo;
  const REPO_URL = 'https://github.com/' + REPO;
  const SESSIONS = CFG.sessions;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* commands are written for Claude Code; agent-picker.js turns /start into $start for Codex */
  const agentCmd = (text) => (window.UTAgent ? window.UTAgent.cmd(text) : text);

  /* ---- nav: solid on scroll, active section ---- */
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const links = $$('.nav nav a');
  if ('IntersectionObserver' in window && links.length) {
    const spy = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a) => { const h = a.getAttribute('href'); const t = h && h.startsWith('#') ? $(h) : null; if (t) spy.observe(t); });
  }

  /* ---- reveal on scroll ---- */
  const rev = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) rev.forEach((el) => el.classList.add('in'));
  else {
    $$('.hero .reveal, .strip .reveal').forEach((el, idx) => {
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

  if (location.hash === '#start') {
    window.addEventListener('load', () => setTimeout(() => {
      const t = document.getElementById('start');
      if (t) t.scrollIntoView({ block: 'start' });
    }, 350));
  }

  /* ---- copy buttons ---- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const target = $('#' + b.dataset.copy);
    if (!target) return;
    try { await navigator.clipboard.writeText(target.textContent); b.textContent = 'Copied'; b.classList.add('done'); }
    catch { b.textContent = 'Select & copy'; }
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800);
  }));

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

  /* ---- interactive Map Atlas SVG blueprint switcher ---- */
  const planBtns = $$('[data-plan]');
  if (planBtns.length) {
    const preview = $('[data-preview]');
    const atlasLink = $('[data-atlas]');
    const planTag = $('[data-plan-tag]');
    const atlasBase = preview ? preview.dataset.svgBase : '';
    planBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (preview && atlasBase) {
          preview.src = atlasBase + btn.dataset.plan + '.svg';
          preview.alt = (btn.dataset.label || btn.textContent) + ' architectural floor plan';
        }
        if (atlasLink && btn.dataset.mapId) {
          atlasLink.hash = 'map=' + btn.dataset.mapId;
        }
        if (planTag) {
          planTag.textContent = btn.dataset.planMeta || btn.textContent;
        }
        planBtns.forEach((o) => o.setAttribute('aria-pressed', String(o === btn)));
      });
    });
  }

  /* ---- illustrative terminal sessions ---- */
  const body = $('#term-body');
  const tabs = $$('.term-tabs [role="tab"]');
  const btnReplay = $('#btnTermReplay');
  const btnCopyCmd = $('#btnTermCopy');
  let activeSession = 0;
  let run = 0;
  let started = false;

  const line = (kind, text) => `<span class="${kind}">${esc(text)}</span>\n`;
  async function play(i) {
    if (!body || !SESSIONS[i]) return;
    activeSession = i;
    const id = ++run;
    const lines = SESSIONS[i].lines.map(([k, t]) => [k, agentCmd(t)]);
    if (reduce) { body.innerHTML = lines.map(([k, t]) => line(k, t)).join(''); return; }
    body.innerHTML = '';
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [k, t] of lines) {
      if (id !== run) return;
      const span = document.createElement('span');
      span.className = k;
      body.appendChild(span);
      const caret = document.createElement('span');
      caret.className = 'caret';
      body.appendChild(caret);
      if (k === 'u') {
        for (let c = 0; c < t.length; c++) {
          if (id !== run) return;
          span.textContent = t.slice(0, c + 1);
          await wait(t[c] === ' ' ? 9 : 20);
        }
        await wait(300);
      } else {
        span.textContent = t;
        await wait(k === 'ok' ? 180 : 400);
      }
      caret.remove();
      body.appendChild(document.createTextNode('\n'));
    }
    if (id === run) { const c = document.createElement('span'); c.className = 'caret'; body.appendChild(c); }
  }

  function select(i, focus) {
    if (!SESSIONS[i]) return;
    started = true;
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    const term = $('#term');
    if (term) term.setAttribute('aria-labelledby', 'tab-' + i);
    play(i);
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
    });
  });

  if (btnReplay) btnReplay.addEventListener('click', () => play(activeSession));
  document.addEventListener('utagentchange', () => { if (started) play(activeSession); });
  if (btnCopyCmd) {
    btnCopyCmd.addEventListener('click', async () => {
      const cmd = agentCmd(SESSIONS[activeSession]?.cmd || '/start');
      try {
        await navigator.clipboard.writeText(cmd);
        btnCopyCmd.textContent = cmd.length > 20 ? 'Copied' : 'Copied ' + cmd;
        btnCopyCmd.classList.add('done');
      } catch {
        btnCopyCmd.textContent = cmd;
      }
      setTimeout(() => {
        btnCopyCmd.textContent = 'Copy cmd';
        btnCopyCmd.classList.remove('done');
      }, 1800);
    });
  }

  $$('[data-jump-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpSession) || 0;
      const how = $('#how');
      if (how) how.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      select(idx);
    });
  });

  if ('IntersectionObserver' in window && $('#term')) {
    new IntersectionObserver((es, o) => {
      if (es[0].isIntersecting && !started) { started = true; play(0); o.disconnect(); }
    }, { threshold: 0.25 }).observe($('#term'));
  } else if ($('#term')) play(0);

  /* ---- film category filters ---- */
  const filterBtns = $$('[data-film-filter]');
  const filmCards = $$('.films .film');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filmFilter;
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      filmCards.forEach((li) => {
        const cats = (li.dataset.cat || '').split(' ');
        li.hidden = cat !== 'all' && !cats.includes(cat);
        if (!li.hidden) li.classList.add('in');
      });
    });
  });

  /* ---- releases (live from GitHub) ---- */
  const list = $('#release-list');
  if (list) list.dataset.agentFixed = ''; // release notes are quoted as published
  const meta = $('#hero-meta');
  const dlBtns = $$('[data-dl-latest]');
  const verBadge = $('#hero-ver-badge');
  const stripVer = $('#strip-ver');
  const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');
  const fmtDate = (s) => new Date(s).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
  const news = (bodyText) => {
    const clean = (bodyText || '').replace(/\r/g, '');
    const m = /###\s*What's new\s*\n([\s\S]*?)(?:\n###|$)/i.exec(clean);
    const section = m ? m[1] : clean.split(/\n###\s+/)[0];
    return section.split('\n')
      .filter((l) => /^\s*[-*]\s+/.test(l))
      .map((l) => l.replace(/^\s*[-*]\s+/, '').replace(/\s*\(#\d+\)\s*$/, '').trim())
      .filter(Boolean).slice(0, 3);
  };
  const fmtInlineMd = (s) => esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  function fallback() {
    if (list) {
      list.innerHTML = `<div class="rel-empty"><b>Latest release on GitHub</b>GitHub API rate limit reached or offline — download the latest ZIP directly from <a href="${REPO_URL}/releases/latest" target="_blank" rel="noopener">${REPO}/releases ↗</a>.</div>`;
    }
  }

  function render(rels) {
    rels = (rels || []).filter((r) => !r.draft && !r.prerelease)
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at)).slice(0, 5);
    if (!rels.length) return fallback();
    if (list) {
      list.innerHTML = rels.map((r, i) => {
        const zip = (r.assets || []).find((a) => a.name.endsWith('.zip'));
        const href = zip ? zip.browser_download_url : r.html_url;
        const size = zip ? ' · ' + fmtSize(zip.size) : '';
        return `<article class="rel${i === 0 ? ' latest' : ''}">
          <span class="rel-badge">${i === 0 ? 'Latest' : 'Earlier'}</span>
          <div class="rel-main"><b>${esc(r.name || r.tag_name)}</b><span>${esc(r.tag_name)} · ${fmtDate(r.published_at)}${size}</span>${
            news(r.body).map((n) => `<em class="rel-new">${fmtInlineMd(n)}</em>`).join('')}</div>
          <a class="btn ${i === 0 ? 'btn-primary' : 'btn-ghost'} btn-sm" href="${esc(href)}">${zip ? 'Download ZIP' : 'View'}</a>
        </article>`;
      }).join('') + `<p class="fine"><a href="${REPO_URL}/releases" target="_blank" rel="noopener">All releases on GitHub →</a></p>`;
    }
    const top = rels[0];
    const zip = (top.assets || []).find((a) => a.name.endsWith('.zip'));
    if (zip) {
      dlBtns.forEach((dl) => { dl.href = zip.browser_download_url; });
    }
    if (verBadge) verBadge.textContent = `Latest ${top.tag_name}`;
    if (stripVer) stripVer.textContent = top.tag_name;
    if (meta) meta.innerHTML = `Latest <b>${esc(top.tag_name)}</b> · ${fmtDate(top.published_at)}${zip ? ' · ' + fmtSize(zip.size) : ''} · ${CFG.metaSuffix}`;
  }

  const KEY = `utkit-releases-v2-${TOOLKIT}`;
  const MANIFEST_URL = `${document.body.dataset.portalRoot || '../../'}data/releases.json`;
  let cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { /* ignore */ }
  if (cached && Date.now() - cached.t < 10 * 60 * 1000) {
    render(cached.d);
  } else {
    fetch(MANIFEST_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m) => {
        const list = m && m.repos && m.repos[TOOLKIT] && m.repos[TOOLKIT].releases;
        if (!Array.isArray(list) || !list.length) return Promise.reject('empty');
        return list.slice(0, 6);
      })
      .catch(() =>
        fetch(`https://api.github.com/repos/${REPO}/releases?per_page=6`, { headers: { Accept: 'application/vnd.github+json' } })
          .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      )
      .then((d) => { try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* ignore */ } render(d); })
      .catch(fallback);
  }
})();
