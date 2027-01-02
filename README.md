# bustacell.github.io

Public web presence of the **Unreal AI Toolkits** family (6 open-source MIT repositories spanning Unreal 1998, UT99, UT2003, UT2004, UT3, and UT4) and the **433-map interactive 2D/3D Map Atlas**.

## Sites

- `/showcase/` — **Unreal Channels** pairs ten Unreal Tournament creators with three YouTube picks each. Chapter links follow the showcase, and scene links open the original uploads at the featured moments.

- `/` — **bustacell Portal** offers six game hubs and direct paths to explore maps, create, play and discover. The WebGL backdrop previews each era. Legacy deep anchors (`/#modules`, `/#releases`, `/#start`, …) forward to `/toolkit/`.
- `/discover/` — **Unreal Discoveries** collects investigations, film projects and site statistics. `/discover/?random=1` opens a surprise destination.
- `/whats-new/` — **What's new** combines curated stories with cached releases. The RSS feed lives at `/whats-new/feed.xml`.
- `/map-atlas/compare/` — **Compare maps** accepts two era and map IDs, for example `?a=ut99:ctf-face&b=ut4:ctf-face`.
- `/gnomon/` — **CTF-Gnomon** follows one arena design across engines and links to the playable builds.
- `/ghost-coordinates/` — **Ghost Coordinates** investigates the connection between CityIntro and CTF-Dreary.
- `/assault/` — **What UT99's Assault Maps Were Hiding** takes visitors behind the seven Assault maps and links to the film.
- `/toolkit/` (alias `/toolkits/`) — AI toolkit hub with dedicated pages for all 6 live Unreal eras: `unreal/`, `ut99/`, `ut2003/`, `ut2004/`, `ut3/`, and `ut4/`. Legacy section links and the `/ut99-ai-toolkit/` alias still resolve to UT99.
- `/map-atlas/` — **Unreal Map Atlas**: interactive 2D blueprints, 3D WebGL architectural views, campaign world maps, Warfare & Onslaught links, bot navigation meshes, and batch SVG/PNG exports for all 433 maps across all 6 live eras (103 Unreal 1998 + 64 UT99 + 53 UT2003 + 119 UT2004 + 62 UT3 + 32 UT4).
- `/50-caps-one-race/` — **50 Caps, One Race**: interactive 3D telemetry replay and 150-capture archive across `CTF-w00tabulousFixed`, `CTF-Bolt_HE`, and `CTF-DukuCB3(nw)`.
- `/downloads/` — **Downloads**: maps and mods made with the toolkits (own content only, never original game files). ZIPs in `downloads/files/`, sizes and SHA-256 in `data/downloads.json`; `scripts/check-site.mjs` compares both with the page.
- `/discords/` — **Unreal Discords** lists communities across the six eras with game and region filters, search and live invite checks.

## Sister site — Unreal Observatory

The **Bot Observatory** (`/bots/`, 387 animated WebGL characters & Na Pali monsters) and **Audio Observatory** (`/sounds/`, alias `/audio/`, 182 full soundtracks, announcers, voice packs & SFX) have moved to our sister site at [https://unreal-observatory.github.io/](https://unreal-observatory.github.io/) at identical paths. Lightweight redirect stubs remain in place under `bots/`, `bots/<era>/`, `sounds/`, `sounds/<era>/`, and `audio/` so existing bookmarks and `?query`/`#hash` deep links forward seamlessly.

## Shared styling & navigation

GitHub Pages serves static files from `master`. The shared palette, typography and accessibility primitives live in `assets/css/tokens.css`. The desktop sidebar and mobile drawer use `assets/css/portal-nav.css` and `assets/js/portal-nav.js`. Set `data-portal-root` on each page's body to the relative path back to the site root.

## Local checks

Run `node scripts/check-site.mjs` with Node 22+ and Chrome installed. Set `CHROME_PATH` if Chrome is outside the standard locations. The suite reads public routes from `sitemap.xml` and checks narrow layouts, internal links, navigation, downloads, maps and toolkit interactions. Keep private dashboards out of the sitemap.

Run `node scripts/build-news.mjs` after updating the curated feed or release cache. Commit the generated feed alongside its inputs so visitors can read it without a build step.

Run `node scripts/test-search.mjs`, `node scripts/test-compare.mjs`, `node scripts/test-view-tools.mjs` and `node scripts/test-news.mjs` for the detailed interaction and data checks. The main smoke suite also checks the Discoveries counts and feed freshness. Its Insights checks use synthetic visits to validate page totals before launch.

Keep the public page list and Insights audit in sync. Add new destinations to `sitemap.xml` and the `FEATURES` list in `insights/app.js` to make separate traffic filters, matrix cards, audit links and JSON export counts available. The comparison filter is a subset of Atlas traffic.

The previous site (2013) is kept in the branch `archive-2013`.
