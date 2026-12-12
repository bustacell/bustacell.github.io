# bustacell.github.io

Public web presence of the **UT99 AI Toolkit** (https://github.com/bustacell/ut99-ai-toolkit) and its interactive Unreal Tournament (1999) showcases.

## Sites

- `/` — **UT99 AI Toolkit** landing page (`index.html`, `assets/css/site.css`, `assets/js/site.js`). The release list and download button load live from the GitHub API.
- `/map-atlas/` — **UT99 Map Atlas**: interactive 2D blueprints, 3D exploded floor stacks, bot navigation meshes, and batch SVG/PNG exports for all 54 stock maps plus the EatSleepUT.com Top 10.
- `/50-caps-one-race/` — **50 Caps, One Race**: interactive 3D telemetry replay and 150-capture archive across `CTF-w00tabulousFixed`, `CTF-Bolt_HE`, and `CTF-DukuCB3(nw)`.
- `/bots/` — **UT99 Bot Yearbook & Mind Lab**: real-time WebGL 3D studio for all 67 core UT99 characters (5 animated `LodMesh` classes + skins), live `DDMind` Loque vs. Xan telemetry replay on `DM-Deck16][`, interactive UnrealScript Brain Lab, and 32-bot `ChallengeBotInfo` comparator.
- `/sounds/` — **UT99 Audio Observatory & Sound Lab**: 27 decoded `.umx` tracker soundtracks with real waveforms & Map Atlas links, interactive Announcer Kill-Streak Sequencer, all 5 UT99 Voice Packs (201 lines), Weapon Foley Bench, and live Web Audio FFT analyzer with Hardcore 1.1× speed & Arena Reverb.
- `/discords/` — **UT99 Discord Directory**: 20 live-verified, permanent-invite Unreal Tournament (1999) Discord communities (OldUnreal, UT99.org, PassionateGaming, PlayUnreal, BunnyTrack, Siege, Assault, Gibblets, …) with category/region filters, search, and an optional live member/online pulse.

## Shared styling

Static site, no build step, served by GitHub Pages from `master`. Shared palette, typography (`Chakra Petch`, `Inter`, `JetBrains Mono`), and accessibility primitives live in `assets/css/tokens.css`.

The previous site (2013) is kept in the branch `archive-2013`.
