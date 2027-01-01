/* bustacell.github.io — Canonical 6-Era Unreal Lineage Dataset
 * Single source of truth for the Homepage Unified 6-Era Workbench and the 6 Combined Era Hubs
 * (/unreal/, /ut99/, /ut2003/, /ut2004/, /ut3/, /ut4/).
 */
window.BUSTACELL_ERAS = [
  {
    id: "unreal",
    num: "01",
    name: "Unreal",
    fullName: "Unreal (1998) & Return to Na Pali",
    shortLabel: "Unreal '98",
    year: "1998",
    engine: "UE1",
    format: ".unr",
    unit: "UU",
    badge: "103 MAPS",
    accent: "#7fe3c8",
    accentRgb: "127, 227, 200",
    ink: "#041a14",
    tagline: "Where Na Pali began — 103 classic maps, two full campaigns, and Python CSG temples.",
    summary: "Open-source AI toolkit and complete 103-map interactive 2D/3D Atlas for Unreal Gold & Return to Na Pali (v60–69). Trace every single-player exit chain, inspect 1,408 creature spawns, and compile playable .unr levels via UnrealEd 227.",
    repo: "bustacell/unreal-ai-toolkit",
    fallbackTag: "v1.1.1",
    mapCount: 103,
    svgCount: 178,
    modesSummary: "39 Unreal SP · 20 Na Pali SP · 20 Classic DM · 24 Misc",
    obsBots: 50,
    obsWeapons: 13,
    obsSounds: 48,
    heroMap: {
      id: "nyleve",
      name: "NyLeve",
      sub: "NyLeve's Falls · First Step on Na Pali",
      style: 1,
      paths: false,
      pitch: 0.42,
      yaw: 0.62,
      dist: 1.55,
    },
    featuredMaps: [
      { id: "nyleve", label: "NyLeve", sub: "NyLeve's Falls · Campaign 02", svg: "svg/nyleve/L1.svg" },
      { id: "thesunspire", label: "TheSunspire", sub: "The Sunspire · Vertical Tower", svg: "svg/thesunspire/all.svg" },
      { id: "vortex2", label: "Vortex2", sub: "Vortex Rikers · Prison Ship", svg: "svg/vortex2/L1.svg" },
      { id: "dmdeck16", label: "DmDeck16", sub: "Original 1998 Deck16", svg: "svg/dmdeck16/L1.svg" },
      { id: "dmcurse", label: "DmCurse", sub: "Original 1998 Curse", svg: "svg/dmcurse/all.svg" },
      { id: "bluff", label: "Bluff", sub: "Bluff Eversmoking · Monastery", svg: "svg/bluff/L1.svg" },
    ],
    highlights: [
      "All 103 Unreal Gold & Return to Na Pali .unr binaries parsed",
      "Full 39-level Unreal & 20-level Na Pali campaign world maps",
      "Python CSG temple & arena generation compiled via UnrealEd 227",
      "Direct glTF map geometry export for Blender Cycles",
    ],
    modules: [
      {
        cmd: "/map-atlas",
        title: "Na Pali Map Atlas",
        desc: "Extracts architectural SVG/PNG floor plans, 1,408 monster placements, and connected single-player campaign world posters from local .unr files.",
        badge: "UNREAL MAP ATLAS · 103 MAPS",
        lines: [
          ["u", "> /map-atlas --campaigns --transparent-png"],
          ["s", "● Parsing 103 Unreal Gold & Return to Na Pali .unr binaries (v60–69)…"],
          ["s", "● Traced 39-level Unreal exit chain & 20-level Na Pali campaign graph"],
          ["d", "  1,408 creature spawns · 178 architectural floor sheets generated"],
          ["ok", "✓ Unreal_Campaign_World_Map.svg + 103 transparent PNG floor plans ready"],
        ],
      },
      {
        cmd: "/map-gen",
        title: "Python CSG MapGen",
        desc: "Authors Nali temples, sunken courtyards, and classic DM arenas in Python, compiling playable .unr maps headless through UnrealEd 227.",
        badge: "UNREAL 227 · HEADLESS CSG",
        lines: [
          ["u", "> /map-gen Nali cliffside shrine arena with water courtyard"],
          ["s", "● Writing parametric CSG brush tree, zones, lights & PathNodes…"],
          ["s", "● Compiling headless via UnrealEd 227 → DM-NaPaliShrine.unr"],
          ["d", "  ReachSpecs verified · player starts & weapon pickups balanced"],
          ["ok", "✓ DM-NaPaliShrine.unr built, lit & ready to launch"],
        ],
      },
      {
        cmd: "/start",
        title: "3-Step Setup & glTF Export",
        desc: "Guided Claude Code & Codex onboarding — connects your local Unreal Gold / 227 install with zero bundled game assets and exports maps to glTF.",
        badge: "CLAUDE CODE & CODEX · MIT",
        lines: [
          ["u", "> /start"],
          ["s", "● Detected local Unreal Gold (Patch 227j) · 103 .unr maps indexed"],
          ["s", "● Ready workflows: /map-atlas · /map-gen · glTF → Blender export"],
          ["d", "  No original game assets bundled · 100% local binary extraction"],
          ["ok", "✓ Unreal AI Toolkit environment verified"],
        ],
      },
    ],
  },
  {
    id: "ut99",
    num: "02",
    name: "UT99",
    fullName: "Unreal Tournament (1999)",
    shortLabel: "UT99",
    year: "1999",
    engine: "UE1",
    format: ".unr",
    unit: "UU",
    badge: "64 MAPS",
    accent: "#f4b740",
    accentRgb: "244, 183, 64",
    ink: "#160e00",
    tagline: "Six task skills plus /start, paired with a 64-map architectural atlas.",
    summary: "Complete Unreal Tournament 1999 AI suite: scan .dem replays at 32× for beat-synced 4K frag movies, film bot matches with /bot-film, render Blender 5 Cycles shorts from extracted game assets, compile maps & mods, and inspect all 64 maps (54 stock + 10 EatSleepUT custom).",
    repo: "bustacell/ut99-ai-toolkit",
    fallbackTag: "v1.13.0",
    mapCount: 64,
    svgCount: 137,
    modesSummary: "27 DM · 20 CTF · 10 DOM · 7 AS (54 stock + 10 custom = 64 total)",
    obsBots: 67,
    obsWeapons: 14,
    obsSounds: 27,
    heroMap: {
      id: "ctf-face",
      name: "CTF-Face",
      sub: "Facing Worlds · Twin Asteroid Towers",
      style: 1,
      paths: false,
      pitch: 0.34,
      yaw: 0.58,
      dist: 1.72,
    },
    featuredMaps: [
      { id: "dm-deck16-2", label: "DM-Deck16][", sub: "Deck 16][ · Acid Pit & ReachSpecs", svg: "svg/dm-deck16-2/all.svg" },
      { id: "ctf-face", label: "CTF-Face", sub: "Facing Worlds · Twin Sniper Towers", svg: "svg/ctf-face/all.svg" },
      { id: "dm-morpheus", label: "DM-Morpheus", sub: "Low-Gravity Skyscraper Trio", svg: "svg/dm-morpheus/all.svg" },
      { id: "ctf-lavagiant", label: "CTF-LavaGiant", sub: "Volcanic Canyon · Classic CTF", svg: "svg/ctf-lavagiant/all.svg" },
      { id: "ctf-w00tabulousfixed", label: "CTF-w00t", sub: "50 Caps Heat 01 · Jump-Pad Corridor", svg: "svg/ctf-w00tabulousfixed/all.svg" },
      { id: "dm-phobos", label: "DM-Phobos", sub: "Phobos Moon · Orbital Station", svg: "svg/dm-phobos/all.svg" },
    ],
    highlights: [
      "Six task skills plus /start: Demo Director, Blender Studio, MapGen, Mod Builder, Bot Film & Map Atlas",
      "32× .dem replay scanning with beat-synced 4K frag movie rendering",
      "64 maps total (54 stock + 10 custom EatSleepUT Top 10) with WebGL 3D",
      "Headless ucc map compilation & automated bot playtest verification",
    ],
    modules: [
      {
        cmd: "/frag-movie",
        title: "Demo Director",
        desc: "Scans .dem replays at 32×, detects & scores shock combos and mid-air kills, and cuts beat-synced 4K frag movies with clean HUD.",
        badge: "DEMO DIRECTOR · REAL 4K OUTPUT",
        img: "assets/img/film-one-take.jpg",
        watchText: "Watch ONE TAKE ↗",
        watchUrl: "https://www.youtube.com/watch?v=cGU7SHQWTK8",
        lines: [
          ["u", "> /frag-movie"],
          ["s", "● Scanning 42 .dem replays in UT99 @ 32× fast-forward…"],
          ["s", "● 318 moments scored · 61 shock combos · 22 mid-air kills"],
          ["d", "  Director cut locked: ONE TAKE · clean HUD · Foregone Destruction"],
          ["ok", "✓ one-take_4k.mp4 rendered · beat-synced · −14 LUFS"],
        ],
      },
      {
        cmd: "/blender-studio",
        title: "Blender Studio",
        desc: "Extracts your local BSP architecture, LodMesh rigs & .umx tracks straight into Blender 5 Cycles cinematic shorts.",
        badge: "BLENDER STUDIO · CYCLES SHORT",
        img: "assets/img/film-cleaner.jpg",
        watchText: "Watch The Cleaner ↗",
        watchUrl: "https://www.youtube.com/watch?v=pKKiVRNFYP4",
        lines: [
          ["u", "> /blender-studio short on DM-Deck16][: janitor mops a shock burn"],
          ["s", "● Extracting BSP arena, Commando LodMesh & .umx audio from local UT99"],
          ["s", "● Blocking camera rigs + hand grip IK in Blender Cycles"],
          ["d", "  Style frames approved · denoising volumetric acid pit lighting"],
          ["ok", "✓ the-cleaner_2160p.mp4 + 9:16 vertical Short exported"],
        ],
      },
      {
        cmd: "/mapgen",
        title: "Python MapGen",
        desc: "Authors parametric BSP arenas, lighting, pickups & ReachSpecs in Python, compiled headless via ucc with automated bot playtests.",
        badge: "PYTHON MAPGEN · HEADLESS UCC",
        img: "assets/img/film-lumen.jpg",
        watchText: "Watch CTF-Lumen ↗",
        watchUrl: "https://www.youtube.com/watch?v=xW-zzuxrJZA",
        lines: [
          ["u", "> /mapgen domed ComboGib CTF arena from Python"],
          ["s", "● Generating parametric BSP brushes, lights, flags & ReachSpecs"],
          ["s", "● Compiling headless via ucc build → CTF-Lumen.unr"],
          ["d", "  4-bot automated playtest verified: both flags grabbed & capped"],
          ["ok", "✓ CTF-Lumen.unr compiled, lit & nav-verified"],
        ],
      },
      {
        cmd: "/ut-mod",
        title: "Mod Builder",
        desc: "Scaffolds UnrealScript mutators, compiles .u packages with ucc make, and runs automated runtime & release checks.",
        badge: "MOD BUILDER · UNREALSCRIPT",
        img: "assets/img/film-makingof.jpg",
        watchText: "Watch Toolkit Overview ↗",
        watchUrl: "https://youtu.be/RVXOkfPsVSM",
        lines: [
          ["u", "> /ut-mod build Low Gravity Plus mutator"],
          ["s", "● New-UTMod.ps1 → LowGravPlus.uc + .int menu registration"],
          ["s", "● Build-UTPackage.ps1 → ucc make compiles LowGravPlus.u"],
          ["d", "  -FORCELOGFLUSH runtime test clean · release_check.py passed"],
          ["ok", "✓ output\\release\\LowGravPlus.zip ready to distribute"],
        ],
      },
      {
        cmd: "/bot-film",
        title: "Bot Film",
        desc: "Films a bot match on any UT99 map with no demos and no OBS — a DDFilm director mutator tracks the fights and cuts the best moments into a highlight reel.",
        badge: "BOT FILM · DDFILM + FFMPEG",
        img: "assets/img/film-one-take.jpg",
        watchText: "Watch Toolkit Films ↗",
        watchUrl: "https://www.youtube.com/channel/UC4-L5hYz8TsFAzuUN4xvjNg",
        lines: [
          ["u", "> /bot-film DM-Deck16][ --godlike --60fps"],
          ["s", "● Launching UT99 with DDFilm director mutator (no demos, no OBS)…"],
          ["s", "● Capturing 60 fps takes via ffmpeg gfxcapture at real game speed"],
          ["d", "  film_pick.py scoring top combat clips across takes"],
          ["ok", "✓ deck16-bot-reel_60fps.mp4 rendered"],
        ],
      },
      {
        cmd: "/map-atlas",
        title: "Map Atlas & Map Doctor",
        desc: "Reads local UT99 .unr files for multi-level SVG/PNG floor plans with items, spawns, and bot paths, plus Map Doctor to diagnose missing or clashing packages.",
        badge: "MAP ATLAS · 64 MAPS + DOCTOR",
        img: "assets/img/film-lumen.jpg",
        watchText: "Open 64-Map Atlas ↗",
        watchUrl: "../map-atlas/ut99/",
        lines: [
          ["u", "> /map-atlas DM-Deck16][ --paths"],
          ["s", "● Reading local DM-Deck16][.unr directly (no editor needed)…"],
          ["s", "● Extracted multi-level floors, pickups, spawns, lifts & ReachSpecs"],
          ["d", "  Map Doctor: 0 missing textures · 0 clashing packages"],
          ["ok", "✓ DM-Deck16][ SVG & PNG floor plans ready"],
        ],
      },
    ],
  },
  {
    id: "ut2003",
    num: "03",
    name: "UT2003",
    fullName: "Unreal Tournament 2003",
    shortLabel: "UT2003",
    year: "2002",
    engine: "UE2",
    format: ".ut2",
    unit: "UU",
    badge: "LIVE",
    accent: "#b57dff",
    accentRgb: "181, 125, 255",
    ink: "#120624",
    tagline: "The UE2 leap — StaticMeshes, G16 Terrain, Bombing Run, and ForgeCam reels.",
    summary: "Extract architectural floor plans & WebGL 3D models across all 53 playable UT2003 Stock & Bonus Pack .ut2 maps, author Python CSG arenas through UnrealEd, and direct auto-launched bot highlight films with ForgeCam.",
    repo: "bustacell/ut2003-ai-toolkit",
    fallbackTag: "v1.3.3",
    mapCount: 53,
    svgCount: 81,
    modesSummary: "24 DM · 13 CTF · 9 Bombing Run · 7 Double Domination",
    obsBots: 49,
    obsWeapons: 13,
    obsSounds: 35,
    heroMap: {
      id: "dm-asbestos",
      name: "DM-Asbestos",
      sub: "Asbestos · Industrial UE2 Classic",
      style: 1,
      paths: true,
      pitch: 0.48,
      yaw: 0.72,
      dist: 1.46,
    },
    featuredMaps: [
      { id: "dm-asbestos", label: "DM-Asbestos", sub: "Industrial Pipeworks · Stock DM", svg: "svg/dm-asbestos/L1.svg" },
      { id: "br-anubis", label: "BR-Anubis", sub: "Temple of Anubis · Bombing Run", svg: "svg/br-anubis/L1.svg" },
      { id: "ctf-face3", label: "CTF-Face3", sub: "Facing Worlds 3 · UE2 Towers", svg: "svg/ctf-face3/L1.svg" },
      { id: "dm-antalus", label: "DM-Antalus", sub: "Canyon Valley · G16 Terrain", svg: "svg/dm-antalus/L1.svg" },
      { id: "dm-phobos2", label: "DM-Phobos2", sub: "Phobos Moon 2 · High Altitude", svg: "svg/dm-phobos2/L1.svg" },
      { id: "ctf-citadel", label: "CTF-Citadel", sub: "Twin Keeps · Classic CTF", svg: "svg/ctf-citadel/L1.svg" },
    ],
    highlights: [
      "All 53 Stock, Epic Bonus Pack & DE Bonus Pack .ut2 arenas mapped",
      "Decodes BSP + StaticMeshes + G16 TerrainInfo + Bombing Run goals",
      "Headless Python CSG map generation through UnrealEd",
      "ForgeCam autonomous bot-match filming & highlight cutting",
    ],
    modules: [
      {
        cmd: "/map-atlas",
        title: "UE2 Map Atlas",
        desc: "Parses .ut2 BSP, StaticMesh instances, G16 terrain heightfields, Bombing Run goals, and Double Domination points across all 53 maps.",
        badge: "UT2003 ATLAS · 53 ARENAS",
        lines: [
          ["u", "> /map-atlas --all --transparent-png"],
          ["s", "● Decoding 53 UT2003 Stock & Bonus Pack .ut2 packages…"],
          ["s", "● Merged BSP floors, StaticMesh walkways & G16 TerrainInfo contours"],
          ["d", "  Mapped 24 DM · 13 CTF · 9 Bombing Run · 7 Double Domination"],
          ["ok", "✓ 81 architectural SVG sheets + WebGL 3D .m3d.gz models exported"],
        ],
      },
      {
        cmd: "/map-gen",
        title: "UE2 Python MapGen",
        desc: "Builds symmetrical DM, CTF, and Bombing Run arenas in Python with stock UE2 meshes, lighting, and jump pads compiled via UnrealEd.",
        badge: "PYTHON CSG · UNREALED UE2",
        lines: [
          ["u", "> /map-gen symmetrical Bombing Run stadium with jump-pad hoops"],
          ["s", "● Authoring CSG brushwork, StaticMesh trim, xBombSpawn & goals…"],
          ["s", "● Compiling geometry, lighting & bot paths headless in UnrealEd"],
          ["d", "  ReachSpecs + JumpPad trajectories verified cleanly"],
          ["ok", "✓ BR-ForgeArena.ut2 ready for match launch"],
        ],
      },
      {
        cmd: "/bot-film",
        title: "ForgeCam Bot Filmer",
        desc: "Launches an automated UT2003 bot match, tracks high-action kills with custom ForgeCam rails, and renders a tight highlight edit.",
        badge: "FORGECAM · BOT HIGHLIGHTS",
        lines: [
          ["u", "> /bot-film DM-Asbestos --godlike --60fps"],
          ["s", "● Launching UT2003 bot showcase with ForgeCam tracking mutator…"],
          ["s", "● Scored 19 multi-kills, air rockets & shock combos"],
          ["d", "  Smooth spline camera passes stitched @ 60 fps"],
          ["ok", "✓ asbestos-forgecam_60fps.mp4 rendered"],
        ],
      },
    ],
  },
  {
    id: "ut2004",
    num: "04",
    name: "UT2004",
    fullName: "Unreal Tournament 2004",
    shortLabel: "UT2004",
    year: "2004",
    engine: "UE2",
    format: ".ut2",
    unit: "UU",
    badge: "119 MAPS",
    accent: "#38b6ff",
    accentRgb: "56, 182, 255",
    ink: "#031524",
    tagline: "Photo-to-Map creation, Onslaught PowerNodes, vehicles, and 119 official arenas.",
    summary: "The largest arena archive in Unreal history: 119 Stock, ECE & Bonus Pack arenas with live Onslaught PowerNode links & vehicle bays, paired with an AI Toolkit that turns real photographs into playable .ut2 maps and films 60 fps ForgeCam reels.",
    repo: "bustacell/ut2004-ai-toolkit",
    fallbackTag: "v1.4.3",
    mapCount: 119,
    svgCount: 160,
    modesSummary: "46 DM · 25 CTF · 13 ONS · 12 BR · 12 DOM · 11 AS",
    obsBots: 88,
    obsWeapons: 18,
    obsSounds: 64,
    heroMap: {
      id: "ons-torlan",
      name: "ONS-Torlan",
      sub: "Torlan · Onslaught PowerNode Valley",
      style: 1,
      paths: true,
      pitch: 0.44,
      yaw: 0.52,
      dist: 1.56,
    },
    featuredMaps: [
      { id: "ons-torlan", label: "ONS-Torlan", sub: "Torlan · Onslaught PowerNode Network", svg: "svg/ons-torlan/L1.svg" },
      { id: "dm-rankin", label: "DM-Rankin", sub: "Rankin · Competitive 1v1 Classic", svg: "svg/dm-rankin/L1.svg" },
      { id: "dm-deck17", label: "DM-Deck17", sub: "Deck 17 · Acid Pit Reimagined", svg: "svg/dm-deck17/L1.svg" },
      { id: "ctf-faceclassic", label: "CTF-FaceClassic", sub: "Facing Worlds Classic · UT2004", svg: "svg/ctf-faceclassic/L1.svg" },
      { id: "as-convoy", label: "AS-Convoy", sub: "Convoy · High-Speed Assault Train", svg: "svg/as-convoy/L1.svg" },
      { id: "dm-hyperblast2", label: "DM-HyperBlast2", sub: "HyperBlast2 · Orbital Hull", svg: "svg/dm-hyperblast2/L1.svg" },
    ],
    highlights: [
      "Photo→Map: convert any real photograph into a playable .ut2 arena",
      "119 official Stock, ECE & Bonus Pack arenas with Onslaught & vehicles",
      "Forge arenas with stock StaticMeshes & custom logo textures",
      "60 fps kill-picked ForgeCam reels with Godlike bots",
    ],
    modules: [
      {
        cmd: "/map-gen",
        title: "Photo → Playable Map",
        desc: "Turn a real-world photograph or architectural prompt into a lit, bot-pathed .ut2 arena featuring stock StaticMeshes and your own logo.",
        badge: "UT2004 · PHOTO TO .UT2",
        lines: [
          ["u", "> /map-gen --from-photo courtyard.jpg --mode CTF --logo mylogo.png"],
          ["s", "● Extracting depth silhouette, wall layout & palette from courtyard.jpg…"],
          ["s", "● Placing stock UE2 StaticMeshes, custom banner decal & vehicle pads"],
          ["d", "  Headless UnrealEd build + bot PathNode verification passed"],
          ["ok", "✓ CTF-CourtyardPhoto.ut2 compiled & playable with bots"],
        ],
      },
      {
        cmd: "/bot-film",
        title: "60fps ForgeCam Reels",
        desc: "Runs automated Godlike bot matches, cherry-picks the cleanest shock combos and vehicle stunts, and exports a 60 fps cinema reel.",
        badge: "FORGECAM · 60 FPS REELS",
        lines: [
          ["u", "> /bot-film DM-Rankin --godlike --60fps"],
          ["s", "● Capturing multi-angle ForgeCam passes across DM-Rankin…"],
          ["s", "● Auto-selected 24 top kills · dynamic slow-mo on air flak & combos"],
          ["d", "  Audio mastered with Kevin Riepl OST stem sync"],
          ["ok", "✓ rankin-highlight_60fps.mp4 exported"],
        ],
      },
      {
        cmd: "/map-atlas",
        title: "119-Arena Atlas & Onslaught",
        desc: "Extracts all 119 Stock & ECE maps including Onslaught PowerNode links, Assault objectives, vehicle factories, and transparent PNGs.",
        badge: "UT2004 ATLAS · 119 MAPS",
        lines: [
          ["u", "> /map-atlas --onslaught-links --transparent-png"],
          ["s", "● Parsed 119 .ut2 maps across DM, CTF, ONS, BR, DOM & Assault…"],
          ["s", "● Extracted PowerNode link graphs, Raptor/Manta/Goliath bays & nav edges"],
          ["d", "  160 architectural SVG sheets + 119 WebGL 3D .m3d.gz models built"],
          ["ok", "✓ Complete 119-arena UT2004 Atlas ready"],
        ],
      },
    ],
  },
  {
    id: "ut3",
    num: "05",
    name: "UT3",
    fullName: "Unreal Tournament 3",
    shortLabel: "UT3",
    year: "2007",
    engine: "UE3",
    format: ".ut3",
    unit: "UU",
    badge: "62 MAPS",
    accent: "#ff7b29",
    accentRgb: "255, 123, 41",
    ink: "#210b00",
    tagline: "Pure-Python LZO1X decoding, Warfare Orb nodes, and custom UE3 arenas.",
    summary: "Generate playable Deathmatch & Capture the Flag .ut3 maps with your own logo, automated camera flights & filmed Godlike bots, plus inspect all 62 Stock & Titan Pack maps decoded with a zero-dependency pure-Python LZO1X package reader.",
    repo: "bustacell/ut3-ai-toolkit",
    fallbackTag: "v1.2.1",
    mapCount: 62,
    svgCount: 85,
    modesSummary: "20 DM · 20 Warfare · 12 CTF · 10 Vehicle CTF",
    obsBots: 76,
    obsWeapons: 12,
    obsSounds: 28,
    heroMap: {
      id: "dm-deck",
      name: "DM-Deck",
      sub: "Deck · Necris-Era Acid Pit",
      style: 1,
      paths: true,
      pitch: 0.48,
      yaw: 0.66,
      dist: 1.48,
    },
    featuredMaps: [
      { id: "dm-deck", label: "DM-Deck", sub: "Deck · Classic Multi-Tier DM", svg: "svg/dm-deck/L1.svg" },
      { id: "war-torlan", label: "WAR-Torlan", sub: "Torlan · Warfare Prime Nodes", svg: "svg/war-torlan/L1.svg" },
      { id: "ctf-coret", label: "CTF-Coret", sub: "Coret · Necris CTF Facility", svg: "svg/ctf-coret/L1.svg" },
      { id: "dm-heatray", label: "DM-HeatRay", sub: "Heat Ray · Darkwalker Courtyard", svg: "svg/dm-heatray/L1.svg" },
      { id: "ctf-facingworlds", label: "CTF-FacingWorlds", sub: "Facing Worlds · UE3 Towers", svg: "svg/ctf-facingworlds/all.svg" },
      { id: "dm-shangrila", label: "DM-ShangriLa", sub: "Shangri La · Courtyard Duel", svg: "svg/dm-shangrila/L1.svg" },
    ],
    highlights: [
      "Pure-Python LZO1X UE3 package reader — decodes all 62 Stock & Titan maps",
      "Warfare PowerCore / Prime Node graphs & Necris/Axon vehicle factories",
      "Generate playable DM & CTF .ut3 arenas with custom logo materials",
      "Automated Matinee camera flights & Godlike bot highlight films",
    ],
    modules: [
      {
        cmd: "/map-gen",
        title: "UE3 Map Generator",
        desc: "Authors playable DM and CTF .ut3 maps with static mesh architecture, baked lighting, your custom logo decal, and full bot navigation.",
        badge: "UT3 · UE3 MAP GENERATOR",
        lines: [
          ["u", "> /map-gen symmetrical Necris CTF bridge with custom logo"],
          ["s", "● Exporting T3D level hierarchy + custom UPK logo material…"],
          ["s", "● Building lighting, Kismet & ReachSpecs via UT3 Editor CLI"],
          ["d", "  Camera flythrough spline & bot path sanity verified"],
          ["ok", "✓ CTF-NecrisBridge.ut3 compiled & filmed"],
        ],
      },
      {
        cmd: "/map-atlas",
        title: "Pure-Python LZO1X Atlas",
        desc: "Decompresses UE3 .ut3 chunks in pure Python to map all 62 Stock & Titan Pack arenas including Warfare Orb links & vehicle bays.",
        badge: "UT3 ATLAS · 62 ARENAS",
        lines: [
          ["u", "> /map-atlas --titan-pack --transparent-png"],
          ["s", "● Pure-Python LZO1X decompressor reading 62 Stock & Titan .ut3 maps…"],
          ["s", "● Reconstructed Warfare node graphs, Darkwalker bays & vertical nav meshes"],
          ["d", "  85 SVG sheets + 62 WebGL 3D .m3d.gz models exported"],
          ["ok", "✓ Full 62-map UT3 Architectural Atlas built"],
        ],
      },
      {
        cmd: "/bot-film",
        title: "Camera Flights & Bot Reels",
        desc: "Combines smooth architectural flythroughs with filmed Godlike UT3 bot skirmishes into ready-to-share showcase videos.",
        badge: "UT3 · SHOWCASE FILMER",
        lines: [
          ["u", "> /bot-film DM-Deck --flythrough --godlike"],
          ["s", "● Executing UT3 showcase capture + automated bot combat telemetry…"],
          ["s", "● Compositing smooth architectural flythrough & frag cuts"],
          ["d", "  Synced to Jesper Kyd / Rom Di Prisco soundtrack tempo"],
          ["ok", "✓ dm-deck-ut3-showcase_4k.mp4 rendered"],
        ],
      },
    ],
  },
  {
    id: "ut4",
    num: "06",
    name: "UT4",
    fullName: "Unreal Tournament 4 (Pre-Alpha)",
    shortLabel: "UT4",
    year: "Pre-Alpha",
    engine: "UE4",
    format: ".pak",
    unit: "cm",
    badge: "0 GB 3D",
    accent: "#2ee68a",
    accentRgb: "46, 230, 138",
    ink: "#031a0e",
    tagline: "Walk generated arenas in a zero-install OpenGL 3D trial & inspect Detour NavMeshes.",
    summary: "Describe a DM or CTF arena and walk it immediately in a standalone OpenGL 3D trial — without installing UT4 — or build lit, bot-pathed maps in the UT4 Editor. Explore Detour NavMesh blueprints & native UTPathNode traversal across all 32 official maps.",
    repo: "bustacell/ut4-ai-toolkit",
    fallbackTag: "v1.3.1",
    mapCount: 32,
    svgCount: 95,
    modesSummary: "18 DM · 10 CTF · 4 Flag Run (Detour NavMesh + UTPathNodes)",
    obsBots: 57,
    obsWeapons: 13,
    obsSounds: 14,
    heroMap: {
      id: "dm-outpost23",
      name: "DM-Outpost23",
      sub: "Outpost 23 · Detour NavMesh Blueprint",
      style: 1,
      paths: true,
      pitch: 0.46,
      yaw: 0.56,
      dist: 1.48,
    },
    featuredMaps: [
      { id: "dm-outpost23", label: "DM-Outpost23", sub: "Outpost 23 · Signature UE4 DM", svg: "svg/dm-outpost23/all.svg" },
      { id: "ctf-face", label: "CTF-Face", sub: "Facing Worlds · UE4 Remake", svg: "svg/ctf-face/all.svg" },
      { id: "dm-chill", label: "DM-Chill", sub: "Chill · Frozen Spire Duel", svg: "svg/dm-chill/all.svg" },
      { id: "dm-decktest", label: "DM-DeckTest", sub: "DeckTest · UE4 Acid Pit Shell", svg: "svg/dm-decktest/all.svg" },
      { id: "ctf-titanpass", label: "CTF-TitanPass", sub: "Titan Pass · Mountain Fortress", svg: "svg/ctf-titanpass/all.svg" },
      { id: "dm-lea", label: "DM-Lea", sub: "Lea Observatory · Competitive", svg: "svg/dm-lea/all.svg" },
    ],
    highlights: [
      "0-GB Standalone OpenGL 3D Trial — walk your generated arena with zero UT4 install",
      "Full UT4 Editor pipeline with baked light, bot paths & custom logo",
      "All 32 official server .pak arenas decoded via Detour NavMesh polygons",
      "Native UE4 UTPathNode lift, jump-pad, teleport & wall-dodge overlays",
    ],
    modules: [
      {
        cmd: "/map-gen",
        title: "0-GB 3D Trial & Editor Build",
        desc: "Describe a DM or CTF layout and immediately walk it in a standalone OpenGL 3D app (no UT4 required), then optionally cook it in UT4 Editor.",
        badge: "UT4 · 0-GB OPENGL 3D TRIAL",
        lines: [
          ["u", "> /map-gen tight 1v1 orbital duel arena with lower armor pit"],
          ["s", "● Synthesizing UE4 centimeter-scale geometry & sightlines (100 cm = 1 m)…"],
          ["s", "● Launching standalone OpenGL 3D walkthrough — 0 GB UT4 install needed"],
          ["d", "  Optional: export .t3d + baked light + NavMesh to UT4 Editor"],
          ["ok", "✓ DM-OrbitalTrial live in 3D preview & ready for UE4 build"],
        ],
      },
      {
        cmd: "/map-atlas",
        title: "Detour NavMesh Atlas",
        desc: "Extracts Recast/Detour NavMesh polygons, native UTPathNode wall-dodge & jump-pad arcs, and transparent PNG floor plans for all 32 maps.",
        badge: "UT4 ATLAS · 32 ARENAS",
        lines: [
          ["u", "> /map-atlas --detour --utpathnodes --transparent-png"],
          ["s", "● Parsing 32 official UT4 .umap binaries from server .pak archive…"],
          ["s", "● Extracted Detour NavMesh tiles + native UTPathNode traversal arcs"],
          ["d", "  95 multi-floor SVG sheets + 32 WebGL 3D models generated"],
          ["ok", "✓ Complete 32-arena UT4 Detour Atlas exported"],
        ],
      },
      {
        cmd: "/start",
        title: "Guided UE4 Onboarding",
        desc: "Starts immediately with no UT4 install needed for 3D prototyping, or connects your UT4 Editor & server .pak when you're ready to cook.",
        badge: "CLAUDE CODE & CODEX · MIT",
        lines: [
          ["u", "> /start"],
          ["s", "● Mode A: Instant 0-GB OpenGL 3D arena prototyping enabled"],
          ["s", "● Mode B: UT4 Editor + .pak binary blueprint pipeline ready"],
          ["d", "  MIT open source · zero Epic binaries redistributed"],
          ["ok", "✓ UT4 AI Toolkit ready"],
        ],
      },
    ],
  },
];

window.BUSTACELL_ERA_MAP = Object.fromEntries(window.BUSTACELL_ERAS.map((e) => [e.id, e]));

/* Shared live 3D stage for the homepage and the six hubs.
 * Owns the render loop, drag-to-orbit, and the two visitor controls:
 *   Pause 3D  stops all motion; a frame is drawn only when something changes.
 *   Light 3D  lower resolution and about 24 fps, for weak GPUs and batteries.
 * Both choices are remembered. Reduced motion always starts paused.
 */
window.createBustacellStage = ({ canvas, stageEl, controlsEl, frameOptions, onRender, onUnavailable }) => {
  const PAUSE_KEY = "bustacell-3d-paused";
  const LIGHT_KEY = "bustacell-3d-light";
  const LIGHT_SCALE = 0.7;
  const LIGHT_FRAME_MS = 1000 / 24;
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, on) => { try { localStorage.setItem(key, on ? "1" : "0"); } catch { /* storage blocked */ } };

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const savedLight = read(LIGHT_KEY);
  let light = savedLight === null
    ? Boolean(navigator.connection?.saveData || navigator.deviceMemory <= 2)
    : savedLight === "1";
  let paused = motionQuery.matches || read(PAUSE_KEY) === "1";

  let viewer = null;
  let available = false;
  let onScreen = true;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let dirty = false;
  let raf = 0;
  let lastT = 0;
  let clock = 0;

  const pauseBtn = document.createElement("button");
  const lightBtn = document.createElement("button");
  const note = document.createElement("span");
  pauseBtn.type = lightBtn.type = "button";
  pauseBtn.className = lightBtn.className = "stage3d-btn";
  pauseBtn.dataset.stage3d = "pause";
  lightBtn.dataset.stage3d = "light";
  lightBtn.textContent = "Light 3D";
  lightBtn.title = "Lower resolution and frame rate. Saves battery and helps slow computers.";
  note.className = "stage3d-note";
  note.setAttribute("role", "status");
  controlsEl?.append(pauseBtn, lightBtn, note);

  function syncControls() {
    pauseBtn.textContent = paused ? "Play 3D" : "Pause 3D";
    lightBtn.setAttribute("aria-pressed", String(light));
  }

  function schedule() {
    if (!raf && available && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
  }

  function invalidate() {
    dirty = true;
    schedule();
  }

  function tick(now) {
    raf = 0;
    if (!available || !onScreen || document.hidden || !viewer.mesh) {
      lastT = 0;
      return;
    }
    if (light && !dirty && lastT && now - lastT < LIGHT_FRAME_MS - 2) {
      schedule();
      return;
    }
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
    lastT = now;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      viewer.autoOrbit = !paused;
      if (!paused) clock += dt;
      viewer.stepCamera(dt, dragging);
      // render() multiplies by the device pixel ratio (capped at 2), so divide it out in light mode
      const scale = light ? LIGHT_SCALE / Math.min(window.devicePixelRatio || 1, 2) : 1;
      viewer.render(rect.width * scale, rect.height * scale, clock, frameOptions?.() || {});
      dirty = false;
      onRender?.(viewer);
    }
    if (paused) lastT = 0;
    else schedule();
  }

  function setPaused(value) {
    paused = value;
    syncControls();
    invalidate();
  }

  function fail(message) {
    available = false;
    cancelAnimationFrame(raf);
    raf = 0;
    pauseBtn.hidden = true;
    lightBtn.hidden = true;
    note.textContent = message;
    stageEl.classList.add("is-3d-off");
    onUnavailable?.();
  }

  pauseBtn.addEventListener("click", () => {
    setPaused(!paused);
    write(PAUSE_KEY, paused);
  });
  lightBtn.addEventListener("click", () => {
    light = !light;
    write(LIGHT_KEY, light);
    syncControls();
    invalidate();
  });
  motionQuery.addEventListener("change", (e) => setPaused(e.matches || read(PAUSE_KEY) === "1"));
  syncControls();

  try {
    viewer = new window.UTMap3DViewer(canvas);
    available = viewer.supported;
  } catch (err) {
    console.error("3D stage failed to start:", err);
  }

  if (!available) {
    fail("3D view not available in this browser");
  } else {
    canvas.addEventListener("webglcontextlost", () => fail("3D view stopped. Reload the page to restart it."));
    document.addEventListener("visibilitychange", schedule);
    new ResizeObserver(invalidate).observe(stageEl);
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    }).observe(stageEl);

    stageEl.addEventListener("pointerdown", (e) => {
      dragging = true;
      dragX = e.clientX;
      dragY = e.clientY;
      stageEl.setPointerCapture(e.pointerId);
    });
    stageEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      viewer.orbit(e.clientX - dragX, e.clientY - dragY);
      dragX = e.clientX;
      dragY = e.clientY;
      invalidate();
    });
    const stopDrag = () => { dragging = false; };
    stageEl.addEventListener("pointerup", stopDrag);
    stageEl.addEventListener("pointercancel", stopDrag);
  }

  return {
    get available() { return available; },
    viewer,
    invalidate,
    // Loads a map and applies the camera and style in `view`. False when it failed or a newer load replaced it.
    async load(mapId, url, detail, view) {
      if (!available) return false;
      const ok = await viewer.loadMap(mapId, url, detail);
      if (!ok) return false;
      Object.assign(viewer, view);
      invalidate();
      return true;
    },
    setNote(message) {
      if (available) note.textContent = message;
    },
  };
};
