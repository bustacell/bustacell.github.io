# bustacell.github.io

Public web presence of the **Unreal AI Toolkits** family (6 open-source MIT repositories spanning Unreal 1998, UT99, UT2003, UT2004, UT3, and UT4) and the **433-map interactive 2D/3D Map Atlas**.

## Sites

- `/` — **bustacell Portal** (`index.html`, `assets/css/home.css`, `assets/js/home.js`): live WebGL 3D `.m3d.gz` UT99 arena hero, 6-era AI Toolkit switchboard, interactive Map Atlas blueprint plate, verified UT99 Discord directory, and `~` / `⌘K` Warp Console. Legacy deep anchors (`/#modules`, `/#releases`, `/#start`, …) forward cleanly to `/toolkit/`.
- `/toolkit/` (alias `/toolkits/`) — AI toolkit hub with dedicated pages for all 6 live Unreal eras: `unreal/`, `ut99/`, `ut2003/`, `ut2004/`, `ut3/`, and `ut4/`. Legacy section links and the `/ut99-ai-toolkit/` alias still resolve to UT99.
- `/map-atlas/` — **Unreal Map Atlas**: interactive 2D blueprints, 3D WebGL architectural views, campaign world maps, Warfare & Onslaught links, bot navigation meshes, and batch SVG/PNG exports for all 433 maps across all 6 live eras (103 Unreal 1998 + 64 UT99 + 53 UT2003 + 119 UT2004 + 62 UT3 + 32 UT4).
- `/50-caps-one-race/` — **50 Caps, One Race**: interactive 3D telemetry replay and 150-capture archive across `CTF-w00tabulousFixed`, `CTF-Bolt_HE`, and `CTF-DukuCB3(nw)`.
- `/downloads/` — **Downloads**: maps and mods made with the toolkits (own content only, never original game files). ZIPs in `downloads/files/`, sizes and SHA-256 in `data/downloads.json`; `scripts/check-site.mjs` compares both with the page.
- `/discords/` — **UT99 Discord Directory**: 20 live-verified, permanent-invite Unreal Tournament (1999) Discord communities (OldUnreal, UT99.org, PassionateGaming, PlayUnreal, BunnyTrack, Siege, Assault, Gibblets, …) with category/region filters, search, and an optional live member/online pulse.

## Sister site — Unreal Observatory

The **Bot Observatory** (`/bots/`, 387 animated WebGL characters & Na Pali monsters) and **Audio Observatory** (`/sounds/`, alias `/audio/`, 182 full soundtracks, announcers, voice packs & SFX) have moved to our sister site at [https://unreal-observatory.github.io/](https://unreal-observatory.github.io/) at identical paths. Lightweight redirect stubs remain in place under `bots/`, `bots/<era>/`, `sounds/`, `sounds/<era>/`, and `audio/` so existing bookmarks and `?query`/`#hash` deep links forward seamlessly.

## Shared styling & navigation

Static site, no build step, served by GitHub Pages from `master`. Shared palette, typography (`Chakra Petch`, `Inter`, `JetBrains Mono`), and accessibility primitives live in `assets/css/tokens.css`. Universal site-aware Portal Switcher Drawer and `⌘K` / `~` Warp Palette live in `assets/css/portal-nav.css` and `assets/js/portal-nav.js`.

The previous site (2013) is kept in the branch `archive-2013`.
