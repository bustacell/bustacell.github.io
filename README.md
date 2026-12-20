# bustacell.github.io

Public web presence of the **Unreal AI Toolkits** family (6 open-source MIT repositories spanning Unreal 1998, UT99, UT2003, UT2004, UT3, and UT4) and its interactive browser preservation labs.

## Sites

- `/` — **bustacell Portal & Interactive Unreal Observatory** (`index.html`, `assets/css/home.css`, `assets/js/home.js`): live WebGL 3D `.m3d.gz` UT99 arena hero, flagship UT99 AI Toolkit entry, playable real-data Bento command deck, and `~` / `⌘K` UT99 Warp Console. Legacy deep anchors (`/#modules`, `/#releases`, `/#start`, …) forward cleanly to `/toolkit/`.
- `/toolkit/` (alias `/toolkits/`) — AI toolkit hub with dedicated pages for all 6 live Unreal eras: `unreal/`, `ut99/`, `ut2003/`, `ut2004/`, `ut3/`, and `ut4/`. Legacy section links and the `/ut99-ai-toolkit/` alias still resolve to UT99.
- `/map-atlas/` — **Unreal Map Atlas**: interactive 2D blueprints, 3D WebGL architectural views, campaign world maps, Warfare & Onslaught links, bot navigation meshes, and batch SVG/PNG exports for all 433 maps across all 6 live eras (103 Unreal 1998 + 64 UT99 + 53 UT2003 + 119 UT2004 + 62 UT3 + 32 UT4).
- `/50-caps-one-race/` — **50 Caps, One Race**: interactive 3D telemetry replay and 150-capture archive across `CTF-w00tabulousFixed`, `CTF-Bolt_HE`, and `CTF-DukuCB3(nw)`.
- `/bots/` — **Unreal Bot Observatory**: animated WebGL 3D studio for all 387 characters and Na Pali monsters across all 6 live eras (50 Unreal + 67 UT99 + 49 UT2003 + 88 UT2004 + 76 UT3 + 57 UT4), playable voice taunts, Returning Legends comparisons, 6 interactive AI Brain Labs, and live `DDMind` Loque vs. Xan telemetry replay on `DM-Deck16][`.
- `/sounds/` (alias `/audio/`) — **Unreal Audio Observatory & Sound Lab**: 182 unique soundtracks (216 era entries across `.umx`, `.ogg`, `.upk`, and `.pak`) with Theme Evolution A/B Lab, 8-voice Cross-Era Announcer Showdown, 48 voice packs (957 lines), 101 weapon/monster SFX, and live Web Audio FFT analyzer with Hardcore 1.1× speed & Arena Reverb.
- `/discords/` — **UT99 Discord Directory**: 20 live-verified, permanent-invite Unreal Tournament (1999) Discord communities (OldUnreal, UT99.org, PassionateGaming, PlayUnreal, BunnyTrack, Siege, Assault, Gibblets, …) with category/region filters, search, and an optional live member/online pulse.

## Shared styling & navigation

Static site, no build step, served by GitHub Pages from `master`. Shared palette, typography (`Chakra Petch`, `Inter`, `JetBrains Mono`), and accessibility primitives live in `assets/css/tokens.css`. Universal cross-site Portal Switcher Drawer and `⌘K` / `~` Warp Palette live in `assets/css/portal-nav.css` and `assets/js/portal-nav.js`.

The previous site (2013) is kept in the branch `archive-2013`.
