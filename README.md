# bustacell.github.io

Public web presence of the **UT99 AI Toolkit** (https://github.com/bustacell/ut99-ai-toolkit) and its interactive Unreal Tournament (1999) showcases.

## Sites

- `/` — **bustacell Portal & Interactive Unreal Observatory** (`index.html`, `assets/css/home.css`, `assets/js/home.js`): live WebGL 3D `.m3d.gz` UT99 arena hero, flagship UT99 AI Toolkit entry, playable real-data Bento command deck, and `~` / `⌘K` UT99 Warp Console. Legacy deep anchors (`/#modules`, `/#releases`, `/#start`, …) forward cleanly to `/toolkit/`.
- `/toolkit/` (alias `/toolkits/`) — AI toolkit hub with dedicated pages for all 6 live Unreal eras: `unreal/`, `ut99/`, `ut2003/`, `ut2004/`, `ut3/`, and `ut4/`. Legacy section links and the `/ut99-ai-toolkit/` alias still resolve to UT99.
- `/map-atlas/` — **Unreal Map Atlas**: interactive 2D blueprints, 3D WebGL architectural views, campaign world maps, Warfare & Onslaught links, bot navigation meshes, and batch SVG/PNG exports for all 433 maps across all 6 live eras (103 Unreal 1998 + 64 UT99 + 53 UT2003 + 119 UT2004 + 62 UT3 + 32 UT4).
- `/50-caps-one-race/` — **50 Caps, One Race**: interactive 3D telemetry replay and 150-capture archive across `CTF-w00tabulousFixed`, `CTF-Bolt_HE`, and `CTF-DukuCB3(nw)`.
- `/bots/` — **UT99 Bot Yearbook & Mind Lab**: real-time WebGL 3D studio for all 67 core UT99 characters (5 animated `LodMesh` classes + skins), live `DDMind` Loque vs. Xan telemetry replay on `DM-Deck16][`, interactive UnrealScript Brain Lab, and 32-bot `ChallengeBotInfo` comparator.
- `/sounds/` (alias `/audio/`) — **UT99 Audio Observatory & Sound Lab**: 27 decoded `.umx` tracker soundtracks with real waveforms & Map Atlas links, interactive Announcer Kill-Streak Sequencer, all 5 UT99 Voice Packs (201 lines), Weapon Foley Bench, and live Web Audio FFT analyzer with Hardcore 1.1× speed & Arena Reverb.
- `/discords/` — **UT99 Discord Directory**: 20 live-verified, permanent-invite Unreal Tournament (1999) Discord communities (OldUnreal, UT99.org, PassionateGaming, PlayUnreal, BunnyTrack, Siege, Assault, Gibblets, …) with category/region filters, search, and an optional live member/online pulse.

## Shared styling & navigation

Static site, no build step, served by GitHub Pages from `master`. Shared palette, typography (`Chakra Petch`, `Inter`, `JetBrains Mono`), and accessibility primitives live in `assets/css/tokens.css`. Universal cross-site Portal Switcher Drawer and `⌘K` / `~` Warp Palette live in `assets/css/portal-nav.css` and `assets/js/portal-nav.js`.

The previous site (2013) is kept in the branch `archive-2013`.
