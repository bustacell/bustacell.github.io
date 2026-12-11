# bustacell.github.io

Public web presence of the **UT99 AI Toolkit** (https://github.com/bustacell/ut99-ai-toolkit) and its interactive Unreal Tournament (1999) showcases.

## Sites

- `/` — **UT99 AI Toolkit** landing page (`index.html`, `assets/css/site.css`, `assets/js/site.js`). The release list and download button load live from the GitHub API.
- `/map-atlas/` — **UT99 Map Atlas**: interactive 2D blueprints, 3D exploded floor stacks, bot navigation meshes, and batch SVG/PNG exports for all 54 stock maps plus the EatSleepUT.com Top 10.
- `/50-caps-one-race/` — **50 Caps, One Race**: interactive 3D telemetry replay and 150-capture archive across `CTF-w00tabulousFixed`, `CTF-Bolt_HE`, and `CTF-DukuCB3(nw)`.

## Shared styling

Static site, no build step, served by GitHub Pages from `master`. Shared palette, typography (`Chakra Petch`, `Inter`, `JetBrains Mono`), and accessibility primitives live in `assets/css/tokens.css`.

The previous site (2013) is kept in the branch `archive-2013`.
