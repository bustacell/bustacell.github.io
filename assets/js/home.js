/* bustacell.github.io — Flagship Homepage Engine
 * 100% Real UT99 Assets:
 *  - WebGL 3D .m3d.gz arenas via UTMap3DViewer (map-atlas/map3d.js)
 *  - Real Unreal actor landmark HUD projection (map-atlas/ut99/data/maps/*.json)
 *  - Real 2D architectural vector SVGs (map-atlas/ut99/svg/<id>/all.svg)
 *  - Real 150 ComboGib CTF capture traces (50-caps-one-race/data/race-data.json)
 *  - Real 1999 Boss.json LodMesh 3D animation + bots.json AI profiles (bots/data/)
 *  - Real .umx tracker soundtracks, Announcer voices & Weapon SFX (sounds/audio/)
 *  - Real verified UT99 Discord directory (discords/data/servers.json)
 *  - Live GitHub Releases for bustacell/ut99-ai-toolkit
 */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let slomo = 1.0;

  /* =========================================================================
   * 0. TOPBAR SCROLL + UT99 HUD TOAST + SHOCKWAVE FX
   * ========================================================================= */
  const topbar = $("#topbar");
  const onScroll = () => topbar && topbar.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toastEl = $("#utToast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2600);
  }

  function fireShockwave(isNuke = false) {
    const ring = document.createElement("div");
    ring.className = "shockwave-ring" + (isNuke ? " is-nuke" : "");
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 780);
  }

  /* =========================================================================
   * 1. REAL UT99 WEB AUDIO ENGINE + LIVE FFT VISUALIZER
   * ========================================================================= */
  const TRACKS = [
    { id: "foregone", title: "Foregone Destruction", map: "CTF-Face · CTF-EternalCave", src: "sounds/audio/music/foregone.mp3" },
    { id: "godown", title: "Go Down", map: "DM-Deck16][ · DM-HyperBlast", src: "sounds/audio/music/godown.mp3" },
    { id: "mech8", title: "Mechanism Eight", map: "AS-HiSpeed · DM-Turbine", src: "sounds/audio/music/mech8.mp3" },
    { id: "razor", title: "Razorback", map: "DM-Morpheus · DM-Phobos", src: "sounds/audio/music/razor-ub.mp3" },
    { id: "skyward", title: "Skyward Fire", map: "CTF-LavaGiant · DM-Peak", src: "sounds/audio/music/skyward.mp3" },
  ];

  const SFX_CLIPS = {
    monsterkill: { src: "sounds/audio/announcer/monsterkill.mp3", label: "M-M-M-MONSTER KILL!!" },
    headshot: { src: "sounds/audio/announcer/headshot.mp3", label: "HEADSHOT!" },
    godlike: { src: "sounds/audio/announcer/godlike.mp3", label: "GODLIKE!" },
    unstoppable: { src: "sounds/audio/announcer/unstoppable.mp3", label: "UNSTOPPABLE!" },
    firstblood: { src: "sounds/audio/announcer/firstblood.mp3", label: "FIRST BLOOD!" },
    rampage: { src: "sounds/audio/announcer/rampage.mp3", label: "RAMPAGE!" },
    shock: { src: "sounds/audio/sfx/shock-combo.mp3", label: "ASMD SHOCK COMBO!" },
    redeemer: { src: "sounds/audio/sfx/redeemer-nuke.mp3", label: "REDEEMER DETONATED!" },
    warp: { src: "sounds/audio/sfx/trans-warp.mp3", label: "" },
    beep: { src: "sounds/audio/sfx/chat-beep.mp3", label: "" },
  };

  let trackIdx = 0;
  let audioEl = null;
  let audioCtx = null;
  let analyser = null;
  let fftBins = null;
  let isMusicPlaying = false;
  let sfxEnabled = false;

  const topAudioBtn = $("#btnTopAudio");
  const topAudioLabel = $("#topAudioLabel");
  const deckPlayBtn = $("#btnAudioPlay");
  const deckTrackName = $("#audioTrackName");
  const deckTrackMap = $("#audioTrackMap");
  const trackPills = $$("[data-track-idx]");

  function ensureAudioGraph() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.crossOrigin = "anonymous";
      audioEl.loop = true;
      audioEl.volume = 0.55;
      audioEl.src = TRACKS[trackIdx].src;
    }
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const srcNode = audioCtx.createMediaElementSource(audioEl);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;
      srcNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      fftBins = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function syncAudioUi() {
    const t = TRACKS[trackIdx];
    if (deckTrackName) deckTrackName.textContent = t.title;
    if (deckTrackMap) deckTrackMap.textContent = t.map;
    if (deckPlayBtn) deckPlayBtn.textContent = isMusicPlaying ? "❚❚" : "▶";
    if (topAudioBtn) topAudioBtn.classList.toggle("is-playing", isMusicPlaying);
    if (topAudioLabel) topAudioLabel.textContent = isMusicPlaying ? t.title : "Foregone";
    trackPills.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.trackIdx) === trackIdx));
  }

  function playTrack(idx) {
    trackIdx = ((idx % TRACKS.length) + TRACKS.length) % TRACKS.length;
    ensureAudioGraph();
    const t = TRACKS[trackIdx];
    if (!audioEl.src.endsWith(t.src)) {
      audioEl.src = t.src;
    }
    sfxEnabled = true;
    audioEl.play().then(() => {
      isMusicPlaying = true;
      syncAudioUi();
      showToast("♪ NOW PLAYING · " + t.title);
    }).catch(() => {
      isMusicPlaying = false;
      syncAudioUi();
    });
  }

  function toggleMusic() {
    if (isMusicPlaying && audioEl) {
      audioEl.pause();
      isMusicPlaying = false;
      syncAudioUi();
    } else {
      playTrack(trackIdx);
    }
  }

  function playSfx(key, silentToast = false) {
    const clip = SFX_CLIPS[key];
    if (!clip) return;
    try {
      const a = new Audio(clip.src);
      a.volume = key === "beep" || key === "warp" ? 0.35 : 0.72;
      a.play().catch(() => {});
    } catch { /* ignore */ }
    if (key === "shock") fireShockwave(false);
    if (key === "redeemer") fireShockwave(true);
    if (!silentToast && clip.label) showToast(clip.label);
  }

  if (topAudioBtn) topAudioBtn.addEventListener("click", toggleMusic);
  if (deckPlayBtn) deckPlayBtn.addEventListener("click", toggleMusic);
  trackPills.forEach((b) => b.addEventListener("click", () => playTrack(Number(b.dataset.trackIdx))));
  $$("[data-sfx]").forEach((b) => b.addEventListener("click", () => {
    sfxEnabled = true;
    playSfx(b.dataset.sfx);
  }));
  syncAudioUi();

  // Live FFT Canvas inside Audio Lab Bento tile
  const fftCanvas = $("#fftCanvas");
  const fftCtx = fftCanvas ? fftCanvas.getContext("2d") : null;
  function drawFft(nowSec) {
    if (!fftCtx || !fftCanvas) return;
    const rect = fftCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (fftCanvas.width !== w || fftCanvas.height !== h) {
      fftCanvas.width = w;
      fftCanvas.height = h;
    }
    fftCtx.clearRect(0, 0, w, h);

    // Subtle horizontal gridlines
    fftCtx.strokeStyle = "rgba(255,255,255,0.06)";
    fftCtx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = (h / 4) * i;
      fftCtx.beginPath();
      fftCtx.moveTo(0, y);
      fftCtx.lineTo(w, y);
      fftCtx.stroke();
    }

    const bars = 36;
    const gap = Math.max(2, Math.round(w * 0.008));
    const bw = (w - gap * (bars - 1)) / bars;

    if (analyser && fftBins && isMusicPlaying) {
      analyser.getByteFrequencyData(fftBins);
    }

    for (let i = 0; i < bars; i++) {
      let amp;
      if (analyser && fftBins && isMusicPlaying) {
        const bin = Math.min(fftBins.length - 1, Math.floor((i / bars) * (fftBins.length * 0.78)));
        amp = fftBins[bin] / 255;
      } else {
        // Gentle standby idle wave until visitor clicks Play
        amp = 0.08 + 0.07 * Math.sin(nowSec * 1.6 + i * 0.34) * Math.cos(i * 0.17 - nowSec * 0.6);
      }
      const bh = Math.max(4 * dpr, amp * (h - 14 * dpr));
      const x = i * (bw + gap);
      const y = h - bh;
      const t = i / (bars - 1);
      const grad = fftCtx.createLinearGradient(0, h, 0, y);
      grad.addColorStop(0, t < 0.5 ? "rgba(82, 211, 255, 0.85)" : "rgba(244, 114, 182, 0.88)");
      grad.addColorStop(1, t < 0.5 ? "rgba(168, 232, 255, 0.95)" : "rgba(244, 183, 64, 0.95)");
      fftCtx.fillStyle = grad;
      fftCtx.fillRect(x, y, bw, bh);
    }
  }

  /* =========================================================================
   * 2. LIVE 3D HOLOGRAPHIC HERO (REAL .m3d.gz ARENAS via UTMap3DViewer)
   * ========================================================================= */
  const HERO_ARENAS = {
    "ctf-face": {
      id: "ctf-face",
      name: "CTF-Face",
      title: "Facing Worlds",
      subtitle: "REAL .UNR BSP GEOMETRY · TWIN ASTEROID TOWERS",
      style: 1,
      paths: false,
      pitch: 0.36,
      yaw: 0.62,
      dist: 1.92,
    },
    "dm-deck16-2": {
      id: "dm-deck16-2",
      name: "DM-Deck16][",
      title: "Deck 16][",
      subtitle: "REAL .UNR BSP + BOT REACHSPECS · LOQUE VS XAN ARENA",
      style: 2,
      paths: true,
      pitch: 0.56,
      yaw: 0.78,
      dist: 1.56,
    },
    "ctf-w00tabulousfixed": {
      id: "ctf-w00tabulousfixed",
      name: "CTF-w00tabulousFixed",
      title: "w00tabulous",
      subtitle: "REAL .UNR BSP · 50 CAPS ONE RACE HEAT 01",
      style: 1,
      paths: false,
      pitch: 0.48,
      yaw: 0.32,
      dist: 1.48,
    },
    "dm-morpheus": {
      id: "dm-morpheus",
      name: "DM-Morpheus",
      title: "Morpheus",
      subtitle: "REAL .UNR BSP · LOW-GRAVITY SKYSCRAPER TRIO",
      style: 1,
      paths: true,
      pitch: 0.34,
      yaw: 0.62,
      dist: 1.54,
    },
    "ctf-lavagiant": {
      id: "ctf-lavagiant",
      name: "CTF-LavaGiant",
      title: "Lava Giant",
      subtitle: "REAL .UNR BSP · CLASSIC CTF CANYON",
      style: 0,
      paths: false,
      pitch: 0.46,
      yaw: 0.44,
      dist: 1.55,
    },
    "ctf-eternalcave": {
      id: "ctf-eternalcave",
      name: "CTF-EternalCave",
      title: "Eternal Cave",
      subtitle: "REAL .UNR BSP · HOME OF FOREGONE DESTRUCTION",
      style: 1,
      paths: true,
      pitch: 0.52,
      yaw: 0.9,
      dist: 1.58,
    },
  };

  const heroGlCanvas = $("#heroGlCanvas");
  const heroHudCanvas = $("#heroHudCanvas");
  const heroHudCtx = heroHudCanvas ? heroHudCanvas.getContext("2d") : null;
  const heroCanvasLayer = $("#heroCanvasLayer");
  const stageMapName = $("#stageMapName");
  const stageMapSub = $("#stageMapSub");

  let viewer3d = null;
  let activeArenaId = "ctf-face";
  let activeDetail = null;
  let activeLandmarks = [];
  let showPaths = false;
  let dragging3d = false;
  let dragX = 0;
  let dragY = 0;
  const detailCache = new Map();

  function pickLandmarks(detail) {
    if (!detail || !Array.isArray(detail.things)) return [];
    const wanted = [];
    const seen = new Set();
    const priority = [
      { test: (t) => /FlagBase/i.test(t.cls || ""), label: (t) => (t.tm === 0 ? "RED FLAG" : "BLUE FLAG"), color: (t) => (t.tm === 0 ? "#ff5a48" : "#52d3ff") },
      { test: (t) => /WarheadLauncher/i.test(t.cls || ""), label: () => "REDEEMER", color: () => "#f4b740" },
      { test: (t) => /ShieldBelt/i.test(t.cls || ""), label: () => "SHIELD BELT", color: () => "#f4b740" },
      { test: (t) => /UDamage/i.test(t.cls || ""), label: () => "DAMAGE AMP", color: () => "#c084fc" },
      { test: (t) => /SniperRifle/i.test(t.cls || ""), label: () => "SNIPER NEST", color: () => "#52d3ff" },
      { test: (t) => /ShockRifle/i.test(t.cls || ""), label: () => "SHOCK RIFLE", color: () => "#52d3ff" },
    ];
    for (const rule of priority) {
      for (const t of detail.things) {
        if (!rule.test(t)) continue;
        const lbl = rule.label(t);
        if (seen.has(lbl)) continue;
        seen.add(lbl);
        wanted.push({ label: lbl, color: rule.color(t), x: t.x, y: t.y, z: t.z });
        if (wanted.length >= 4) return wanted;
      }
    }
    return wanted;
  }

  async function loadHeroArena(arenaId, customStyle = null, customPaths = null) {
    const cfg = HERO_ARENAS[arenaId] || HERO_ARENAS["ctf-face"];
    activeArenaId = cfg.id;
    if (stageMapName) stageMapName.textContent = `${cfg.name} · ${cfg.title}`;
    if (stageMapSub) stageMapSub.textContent = cfg.subtitle;

    $$("[data-hero-map]").forEach((b) => b.classList.toggle("is-on", b.dataset.heroMap === cfg.id));

    if (!viewer3d) return;

    let detail = detailCache.get(cfg.id);
    if (!detail) {
      try {
        const res = await fetch(`map-atlas/ut99/data/maps/${cfg.id}.json`);
        if (res.ok) {
          detail = await res.json();
          detailCache.set(cfg.id, detail);
        }
      } catch { /* ignore */ }
    }
    if (activeArenaId !== cfg.id) return;

    const ok = await viewer3d.loadMap(cfg.id, `map-atlas/ut99/data/m3d/${cfg.id}.m3d.gz`, detail);
    if (!ok || activeArenaId !== cfg.id) return;

    activeDetail = detail;
    activeLandmarks = pickLandmarks(detail);
    viewer3d.style = customStyle !== null ? customStyle : cfg.style;
    viewer3d.showRoofs = false;
    viewer3d.autoOrbit = !reduceMotion;
    viewer3d.pitch = cfg.pitch;
    viewer3d.yaw = cfg.yaw;
    viewer3d.dist = cfg.dist;
    // Offset camera target slightly left on wide screens so the 3D arena frames cleanly on the right 55%
    viewer3d.target = window.innerWidth > 1120 ? [-0.36, 0.04, 0] : [0, 0.04, 0];
    showPaths = customPaths !== null ? customPaths : cfg.paths;
    syncHeroStyleButtons();
  }

  function syncHeroStyleButtons() {
    if (!viewer3d) return;
    $$("[data-hero-style]").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.heroStyle) === viewer3d.style));
    const pathBtn = $("#btnHeroPaths");
    if (pathBtn) pathBtn.classList.toggle("is-on", showPaths);
  }

  function drawHeroHud(W, H, nowSec) {
    if (!heroHudCtx || !heroHudCanvas || !viewer3d || !viewer3d.mesh) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(W * dpr));
    const ch = Math.max(1, Math.round(H * dpr));
    if (heroHudCanvas.width !== cw || heroHudCanvas.height !== ch) {
      heroHudCanvas.width = cw;
      heroHudCanvas.height = ch;
    }
    heroHudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heroHudCtx.clearRect(0, 0, W, H);

    // If CTF arena has both Red and Blue flag landmarks, draw animated real trajectory arc between them!
    const redFlag = activeLandmarks.find((l) => l.label === "RED FLAG");
    const blueFlag = activeLandmarks.find((l) => l.label === "BLUE FLAG");
    if (redFlag && blueFlag) {
      for (let arcIdx = 0; arcIdx < 2; arcIdx++) {
        const pts = [];
        const steps = 28;
        const lift = arcIdx === 0 ? 480 : 820;
        const sway = arcIdx === 0 ? 220 : -260;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const ux = redFlag.x + (blueFlag.x - redFlag.x) * t;
          const uy = redFlag.y + (blueFlag.y - redFlag.y) * t + Math.sin(t * Math.PI) * sway;
          const uz = redFlag.z + (blueFlag.z - redFlag.z) * t + Math.sin(t * Math.PI) * lift;
          const p = viewer3d.project(ux, uy, uz, W, H);
          if (p) pts.push(p);
        }
        if (pts.length > 2) {
          heroHudCtx.save();
          heroHudCtx.beginPath();
          pts.forEach((p, idx) => (idx === 0 ? heroHudCtx.moveTo(p.x, p.y) : heroHudCtx.lineTo(p.x, p.y)));
          heroHudCtx.strokeStyle = arcIdx === 0 ? "rgba(244, 183, 64, 0.55)" : "rgba(82, 211, 255, 0.35)";
          heroHudCtx.lineWidth = arcIdx === 0 ? 1.8 : 1.1;
          heroHudCtx.setLineDash([5, 5]);
          heroHudCtx.lineDashOffset = -nowSec * (arcIdx === 0 ? 28 : -20) * slomo;
          heroHudCtx.stroke();

          // Glowing packet travelling along real flag-to-flag spline
          const pulseT = ((nowSec * 0.24 * slomo + arcIdx * 0.5) % 1);
          const pi = Math.min(pts.length - 1, Math.floor(pulseT * (pts.length - 1)));
          const dot = pts[pi];
          heroHudCtx.setLineDash([]);
          heroHudCtx.beginPath();
          heroHudCtx.arc(dot.x, dot.y, 3.5, 0, Math.PI * 2);
          heroHudCtx.fillStyle = arcIdx === 0 ? "#ffd97d" : "#a8e8ff";
          heroHudCtx.shadowColor = arcIdx === 0 ? "#f4b740" : "#52d3ff";
          heroHudCtx.shadowBlur = 12;
          heroHudCtx.fill();
          heroHudCtx.restore();
        }
      }
    }

    // Draw real 3D-projected UT99 landmark callout tags (only on right half on desktop so they never collide with hero text)
    const minX = W > 1120 ? W * 0.44 : 18;
    heroHudCtx.font = '600 10px "JetBrains Mono", monospace';
    for (const lm of activeLandmarks) {
      const p = viewer3d.project(lm.x, lm.y, lm.z + 90, W, H);
      if (!p || p.x < minX || p.x > W - 96 || p.y < 84 || p.y > H - 120) continue;

      heroHudCtx.save();
      heroHudCtx.beginPath();
      heroHudCtx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      heroHudCtx.fillStyle = lm.color;
      heroHudCtx.shadowColor = lm.color;
      heroHudCtx.shadowBlur = 10;
      heroHudCtx.fill();
      heroHudCtx.shadowBlur = 0;

      // Leader line + HUD chip
      const lx = p.x + 16;
      const ly = p.y - 14;
      heroHudCtx.strokeStyle = "rgba(255,255,255,0.28)";
      heroHudCtx.lineWidth = 1;
      heroHudCtx.beginPath();
      heroHudCtx.moveTo(p.x + 3, p.y - 2);
      heroHudCtx.lineTo(lx, ly);
      heroHudCtx.lineTo(lx + 10, ly);
      heroHudCtx.stroke();

      const tw = heroHudCtx.measureText(lm.label).width;
      heroHudCtx.fillStyle = "rgba(6, 10, 18, 0.82)";
      heroHudCtx.strokeStyle = lm.color;
      heroHudCtx.lineWidth = 0.9;
      heroHudCtx.fillRect(lx + 10, ly - 10, tw + 12, 18);
      heroHudCtx.strokeRect(lx + 10, ly - 10, tw + 12, 18);
      heroHudCtx.fillStyle = "#eef1f7";
      heroHudCtx.fillText(lm.label, lx + 16, ly + 2.5);
      heroHudCtx.restore();
    }
  }

  if (heroGlCanvas && window.UTMap3DViewer) {
    viewer3d = new window.UTMap3DViewer(heroGlCanvas);
    loadHeroArena("ctf-face");

    // Pointer orbit interaction right on the Hero 3D stage
    if (heroCanvasLayer) {
      heroCanvasLayer.addEventListener("pointerdown", (e) => {
        dragging3d = true;
        dragX = e.clientX;
        dragY = e.clientY;
        heroCanvasLayer.setPointerCapture(e.pointerId);
      });
      heroCanvasLayer.addEventListener("pointermove", (e) => {
        if (!dragging3d || !viewer3d) return;
        const dx = e.clientX - dragX;
        const dy = e.clientY - dragY;
        dragX = e.clientX;
        dragY = e.clientY;
        viewer3d.orbitBy(dx, dy);
      });
      const endDrag = () => { dragging3d = false; };
      heroCanvasLayer.addEventListener("pointerup", endDrag);
      heroCanvasLayer.addEventListener("pointercancel", endDrag);
    }

    $$("[data-hero-map]").forEach((b) => {
      b.addEventListener("click", () => {
        if (sfxEnabled) playSfx("beep", true);
        loadHeroArena(b.dataset.heroMap);
      });
    });
    $$("[data-hero-style]").forEach((b) => {
      b.addEventListener("click", () => {
        if (!viewer3d) return;
        viewer3d.style = Number(b.dataset.heroStyle);
        syncHeroStyleButtons();
      });
    });
    const pathBtn = $("#btnHeroPaths");
    if (pathBtn) {
      pathBtn.addEventListener("click", () => {
        showPaths = !showPaths;
        syncHeroStyleButtons();
      });
    }

    // Hovering bottom 6-portal dock live-morphs the 3D arena!
    const portalTabs = $$(".portal-tab[data-preview-map]");
    let hoverDebounce = null;
    portalTabs.forEach((tab) => {
      tab.addEventListener("mouseenter", () => {
        portalTabs.forEach((t) => t.classList.remove("is-active"));
        tab.classList.add("is-active");
        clearTimeout(hoverDebounce);
        hoverDebounce = setTimeout(() => {
          const mapId = tab.dataset.previewMap;
          const style = tab.dataset.previewStyle !== undefined ? Number(tab.dataset.previewStyle) : null;
          const paths = tab.dataset.previewPaths === "1";
          if (mapId && mapId !== activeArenaId) {
            loadHeroArena(mapId, style, paths);
          } else if (viewer3d && style !== null) {
            viewer3d.style = style;
            showPaths = paths;
            syncHeroStyleButtons();
          }
        }, 120);
      });
    });
  }

  /* =========================================================================
   * 3. LIVE GITHUB RELEASES FOR UT99 AI TOOLKIT
   * ========================================================================= */
  const REPO = "bustacell/ut99-ai-toolkit";
  const heroVerEl = $("#heroToolkitVer");
  const dlBtns = $$("[data-toolkit-dl]");

  function applyRelease(rels) {
    const latest = (rels || [])
      .filter((r) => !r.draft && !r.prerelease)
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))[0];
    if (!latest) return;
    const zip = (latest.assets || []).find((a) => a.name.endsWith(".zip"));
    if (heroVerEl) {
      heroVerEl.textContent = `${latest.tag_name} · MIT`;
    }
    const bentoMeta = $("#bentoToolkitMeta");
    if (bentoMeta) {
      bentoMeta.textContent = `Latest ${latest.tag_name} · MIT Open Source · 0 game files shipped`;
    }
    if (zip) {
      dlBtns.forEach((a) => { a.href = zip.browser_download_url; });
    }
  }

  const REL_KEY = "ut99kit-releases";
  let cachedRel = null;
  try { cachedRel = JSON.parse(sessionStorage.getItem(REL_KEY) || "null"); } catch { /* ignore */ }
  if (cachedRel && Date.now() - cachedRel.t < 10 * 60 * 1000) {
    applyRelease(cachedRel.d);
  } else {
    fetch(`https://api.github.com/repos/${REPO}/releases?per_page=4`, { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        try { sessionStorage.setItem(REL_KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* ignore */ }
        applyRelease(d);
      })
      .catch(() => {});
  }

  /* =========================================================================
   * 4. BENTO TILE: UT99 AI TOOLKIT MINI TERMINAL
   * ========================================================================= */
  const MINI_SESSIONS = [
    [
      ["u", "> /frag-movie"],
      ["s", "● Scanning 42 .dem files in UT99 @ 32×…"],
      ["s", "● 318 moments scored · 61 shock combos · 22 air kills"],
      ["d", "  Concept selected: ONE TAKE · clean HUD · Foregone"],
      ["ok", "✓ one-take_4k.mp4 · beat-synced · −14 LUFS"],
    ],
    [
      ["u", "> /blender-studio short on DM-Deck16][: mop a combo burn"],
      ["s", "● Extracting BSP mesh, Commando LodMesh & .umx audio"],
      ["s", "● Blocking camera + hand grip IK in Blender 5 Cycles"],
      ["d", "  Style frames approved · rendering 1080p denoised"],
      ["ok", "✓ the-cleaner_2160p.mp4 + 9:16 Short ready"],
    ],
    [
      ["u", "> /mapgen domed ComboGib CTF arena from Python"],
      ["s", "● Generating BSP brushes, lights, flags & ReachSpecs"],
      ["s", "● Compiling via ucc build → CTF-Lumen.unr (no GUI)"],
      ["d", "  4-bot playtest verified: both flags grabbed & capped"],
      ["ok", "✓ CTF-Lumen.unr compiled & verified"],
    ],
    [
      ["u", "> /ut-mod build Low Gravity Plus mutator"],
      ["s", "● New-UTMod.ps1 → LowGravPlus.uc + .int menu entry"],
      ["s", "● Build-UTPackage.ps1 → ucc make compiles LowGravPlus.u"],
      ["d", "  -FORCELOGFLUSH verified · release_check.py clean"],
      ["ok", "✓ output\\release\\LowGravPlus.zip ready to ship"],
    ],
  ];
  const miniPre = $("#miniTermPre");
  const miniTabs = $$("[data-mini-session]");
  let miniRun = 0;

  async function playMiniSession(idx) {
    if (!miniPre) return;
    const id = ++miniRun;
    miniTabs.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.miniSession) === idx));
    const lines = MINI_SESSIONS[idx] || MINI_SESSIONS[0];
    if (reduceMotion) {
      miniPre.innerHTML = lines.map(([k, t]) => `<span class="${k}">${t}</span>`).join("\n");
      return;
    }
    miniPre.innerHTML = "";
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [k, t] of lines) {
      if (id !== miniRun) return;
      const sp = document.createElement("span");
      sp.className = k;
      miniPre.appendChild(sp);
      if (k === "u") {
        for (let c = 0; c < t.length; c++) {
          if (id !== miniRun) return;
          sp.textContent = t.slice(0, c + 1);
          await wait(16);
        }
        await wait(240);
      } else {
        sp.textContent = t;
        await wait(320);
      }
      miniPre.appendChild(document.createTextNode("\n"));
    }
  }
  miniTabs.forEach((b) => b.addEventListener("click", () => playMiniSession(Number(b.dataset.miniSession))));
  playMiniSession(0);

  /* =========================================================================
   * 5. BENTO TILE 1: MAP ATLAS REAL VECTOR SVG PREVIEW
   * ========================================================================= */
  const atlasImg = $("#atlasSvgImg");
  const atlasBadge = $("#atlasSvgBadge");
  const atlasPills = $$("[data-atlas-svg]");
  const ATLAS_META = {
    "dm-deck16-2": { label: "DM-DECK16][ · UT99 STOCK", src: "map-atlas/ut99/svg/dm-deck16-2/all.svg" },
    "ctf-face": { label: "CTF-FACE · FACING WORLDS", src: "map-atlas/ut99/svg/ctf-face/all.svg" },
    "dm-morpheus": { label: "DM-MORPHEUS · LOW-GRAV", src: "map-atlas/ut99/svg/dm-morpheus/all.svg" },
    "ctf-lavagiant": { label: "CTF-LAVAGIANT · CANYON", src: "map-atlas/ut99/svg/ctf-lavagiant/all.svg" },
  };
  atlasPills.forEach((b) => {
    b.addEventListener("click", () => {
      const m = ATLAS_META[b.dataset.atlasSvg];
      if (!m || !atlasImg) return;
      atlasPills.forEach((p) => p.classList.toggle("is-active", p === b));
      atlasImg.style.opacity = "0.25";
      atlasImg.src = m.src;
      atlasImg.onload = () => { atlasImg.style.opacity = "1"; };
      if (atlasBadge) atlasBadge.textContent = m.label;
    });
  });

  /* =========================================================================
   * 6. BENTO TILE 2: 50 CAPS, ONE RACE — REAL LIVE TELEMETRY REPLAY
   * ========================================================================= */
  const raceCanvas = $("#raceMiniCanvas");
  const raceCtx = raceCanvas ? raceCanvas.getContext("2d") : null;
  const raceBadge = $("#raceMiniBadge");
  const racePills = $$("[data-race-arena]");
  let raceData = null;
  let raceArenaIdx = 0;
  let raceClock = 0;

  fetch("50-caps-one-race/data/race-data.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !Array.isArray(d.arenas)) return;
      raceData = d;
      raceClock = 0;
    })
    .catch(() => {});

  racePills.forEach((b) => {
    b.addEventListener("click", () => {
      raceArenaIdx = Number(b.dataset.raceArena) || 0;
      raceClock = 0;
      racePills.forEach((p) => p.classList.toggle("is-active", p === b));
    });
  });

  function drawRaceMini(dt) {
    if (!raceCtx || !raceCanvas || !raceData) return;
    const arena = raceData.arenas[raceArenaIdx];
    if (!arena || !arena.runs || !arena.runs.length) return;

    const rect = raceCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (raceCanvas.width !== w || raceCanvas.height !== h) {
      raceCanvas.width = w;
      raceCanvas.height = h;
    }

    const maxDur = Math.min(18, Math.max(...arena.runs.map((r) => r.dur || 10)) * 0.72);
    if (!reduceMotion) {
      raceClock = (raceClock + dt * 1.15 * slomo) % (maxDur + 1.8);
    } else {
      raceClock = maxDur * 0.65;
    }

    raceCtx.clearRect(0, 0, w, h);

    // Subtle radar grid
    raceCtx.strokeStyle = "rgba(244, 183, 64, 0.08)";
    raceCtx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const gx = (w / 6) * i;
      raceCtx.beginPath();
      raceCtx.moveTo(gx, 0);
      raceCtx.lineTo(gx, h);
      raceCtx.stroke();
    }

    const [uMin, uMax] = arena.bounds.u;
    const [vMin, vMax] = arena.bounds.v;
    const pad = 18 * dpr;
    const scaleX = (w - pad * 2) / Math.max(1, uMax - uMin);
    const scaleY = (h - pad * 2) / Math.max(1, vMax - vMin);
    const s = Math.min(scaleX, scaleY);
    const ox = (w - (uMax - uMin) * s) * 0.5;
    const oy = (h - (vMax - vMin) * s) * 0.5;
    // Note: Unreal left-handed V-axis mirrored properly
    const toX = (u) => ox + (u - uMin) * s;
    const toY = (v) => oy + (vMax - v) * s;

    // Draw all 50 faint full ghost paths + active live glowing trails
    for (let ri = arena.runs.length - 1; ri >= 0; ri--) {
      const run = arena.runs[ri];
      const pts = run.pts;
      if (!pts || pts.length < 2) continue;
      const isLeader = ri === 0;
      const isTop5 = ri < 5;

      // Ghost trace
      raceCtx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const px = toX(pts[i][1]);
        const py = toY(pts[i][2]);
        if (i === 0) raceCtx.moveTo(px, py);
        else raceCtx.lineTo(px, py);
      }
      raceCtx.strokeStyle = isLeader ? "rgba(244, 183, 64, 0.22)" : "rgba(82, 211, 255, 0.055)";
      raceCtx.lineWidth = isLeader ? 1.5 * dpr : 0.9 * dpr;
      raceCtx.stroke();

      // Active tail up to raceClock
      let curX = toX(pts[0][1]);
      let curY = toY(pts[0][2]);
      raceCtx.beginPath();
      raceCtx.moveTo(curX, curY);
      for (let i = 1; i < pts.length; i++) {
        const [t1, u1, v1] = pts[i];
        if (t1 <= raceClock) {
          curX = toX(u1);
          curY = toY(v1);
          raceCtx.lineTo(curX, curY);
        } else {
          const [t0, u0, v0] = pts[i - 1];
          const frac = Math.max(0, Math.min(1, (raceClock - t0) / Math.max(0.001, t1 - t0)));
          curX = toX(u0 + (u1 - u0) * frac);
          curY = toY(v0 + (v1 - v0) * frac);
          raceCtx.lineTo(curX, curY);
          break;
        }
      }
      raceCtx.strokeStyle = isLeader
        ? "rgba(255, 217, 125, 0.96)"
        : isTop5
          ? "rgba(244, 183, 64, 0.45)"
          : "rgba(82, 211, 255, 0.24)";
      raceCtx.lineWidth = isLeader ? 2.4 * dpr : 1.1 * dpr;
      raceCtx.stroke();

      // Runner dot
      raceCtx.beginPath();
      raceCtx.arc(curX, curY, (isLeader ? 3.6 : isTop5 ? 2.2 : 1.4) * dpr, 0, Math.PI * 2);
      raceCtx.fillStyle = isLeader ? "#fff3c4" : isTop5 ? "#f4b740" : "#52d3ff";
      raceCtx.fill();
    }

    if (raceBadge) {
      const tShow = Math.min(raceClock, maxDur).toFixed(2);
      raceBadge.textContent = `${arena.shortName || arena.map} · t = ${tShow}s · 50 RUNS`;
    }
  }

  /* =========================================================================
   * 7. BENTO TILE 3: BOT LAB — REAL 1999 Boss.json 3D LodMesh + bots.json
   * ========================================================================= */
  const botCanvas = $("#botMiniCanvas");
  const botCtx = botCanvas ? botCanvas.getContext("2d") : null;
  const botPortrait = $("#botPortrait");
  const botNameEl = $("#botName");
  const botTeamEl = $("#botTeam");
  const botTauntEl = $("#botTaunt");
  const botBarAcc = $("#botBarAcc");
  const botBarStr = $("#botBarStr");
  const botBarFav = $("#botBarFav");

  let bossMesh = null;
  let featuredBots = [];
  let botCursor = 0;
  let botSeqIdx = 0; // 0 = Breath1, 1 = Taunt1, 2 = Victory1
  let botAngle = 0.45;
  let botAnimTime = 0;

  Promise.all([
    fetch("bots/data/meshes/Boss.json").then((r) => (r.ok ? r.json() : null)),
    fetch("bots/data/bots.json").then((r) => (r.ok ? r.json() : null)),
  ]).then(([meshData, botsData]) => {
    bossMesh = meshData;
    if (botsData && Array.isArray(botsData.bots)) {
      const picks = ["Xan", "Loque", "Brock", "Lauren", "Malcom", "Gorge"];
      featuredBots = picks
        .map((n) => botsData.bots.find((b) => (b.name || "").toLowerCase() === n.toLowerCase()))
        .filter(Boolean);
      if (!featuredBots.length) featuredBots = botsData.bots.slice(0, 6);
      renderBotCard();
    }
  }).catch(() => {});

  function renderBotCard() {
    const b = featuredBots[botCursor];
    if (!b) return;
    if (botPortrait && b.portraitImg) botPortrait.src = "bots/" + b.portraitImg;
    if (botNameEl) botNameEl.textContent = b.name;
    if (botTeamEl) botTeamEl.textContent = `${b.team} · ${b.mesh}`;
    if (botTauntEl) botTauntEl.textContent = `"${b.taunt || b.classification}"`;
    const ai = b.ai || {};
    if (botBarAcc) botBarAcc.style.width = `${Math.round((ai.accuracy ?? 0.75) * 100)}%`;
    if (botBarStr) botBarStr.style.width = `${Math.round((ai.strafing ?? 0.65) * 100)}%`;
    if (botBarFav) botBarFav.textContent = ai.favWeapon || "Adaptive";
  }

  const btnBotNext = $("#btnBotNext");
  const btnBotAnim = $("#btnBotAnim");
  if (btnBotNext) {
    btnBotNext.addEventListener("click", () => {
      if (!featuredBots.length) return;
      botCursor = (botCursor + 1) % featuredBots.length;
      renderBotCard();
    });
  }
  if (btnBotAnim) {
    btnBotAnim.addEventListener("click", () => {
      botSeqIdx = (botSeqIdx + 1) % 3;
      const labels = ["Idle", "Taunt", "Victory"];
      btnBotAnim.textContent = "Anim: " + labels[botSeqIdx];
    });
  }

  function drawBossMesh(dt) {
    if (!botCtx || !botCanvas || !bossMesh || !bossMesh.frames || !bossMesh.idx) return;
    const rect = botCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (botCanvas.width !== w || botCanvas.height !== h) {
      botCanvas.width = w;
      botCanvas.height = h;
    }

    const seq = (bossMesh.seqs && bossMesh.seqs[botSeqIdx]) || { fps: 8, frames: [0] };
    if (!reduceMotion) {
      botAngle += dt * 0.55 * slomo;
      botAnimTime += dt * (seq.fps || 8) * slomo;
    }
    const fArr = seq.frames && seq.frames.length ? seq.frames : [0];
    const fIndex = fArr[Math.floor(botAnimTime) % fArr.length];
    const verts = bossMesh.frames[fIndex] || bossMesh.frames[0];
    const idx = bossMesh.idx;
    if (!verts) return;

    botCtx.clearRect(0, 0, w, h);

    // Project real 1999 Boss LodMesh triangles (Y-up in bots/data/meshes/Boss.json!)
    const cosA = Math.cos(botAngle);
    const sinA = Math.sin(botAngle);
    const vCount = bossMesh.vCount || (verts.length / 3);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < vCount; i++) {
      const vy = verts[i * 3 + 1];
      if (vy < minY) minY = vy;
      if (vy > maxY) maxY = vy;
    }
    const midY = (minY + maxY) * 0.5;
    const spanY = Math.max(400, maxY - minY);
    const scale = (h * 0.84) / spanY;
    const cx = w * 0.5;
    const cy = h * 0.52;
    const px = new Float32Array(vCount);
    const py = new Float32Array(vCount);

    for (let i = 0; i < vCount; i++) {
      const vx = verts[i * 3];
      const vy = verts[i * 3 + 1] - midY;
      const vz = verts[i * 3 + 2];
      const rx = vx * cosA - vz * sinA;
      const rz = vx * sinA + vz * cosA;
      const persp = 1.0 / (1.0 + rz * 0.00024);
      px[i] = cx + rx * scale * persp;
      py[i] = cy - vy * scale * persp;
    }

    botCtx.lineWidth = Math.max(0.75, 0.85 * dpr);
    botCtx.strokeStyle = "rgba(255, 166, 84, 0.44)";
    botCtx.fillStyle = "rgba(255, 140, 56, 0.14)";
    botCtx.beginPath();
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      const cross = (px[b] - px[a]) * (py[c] - py[a]) - (py[b] - py[a]) * (px[c] - px[a]);
      if (cross < 0) continue; // backface cull
      botCtx.moveTo(px[a], py[a]);
      botCtx.lineTo(px[b], py[b]);
      botCtx.lineTo(px[c], py[c]);
      botCtx.closePath();
    }
    botCtx.fill();
    botCtx.stroke();
  }

  /* =========================================================================
   * 8. BENTO TILE 5: DISCORDS — REAL DATA FROM discords/data/servers.json
   * ========================================================================= */
  const discordChipsEl = $("#discordChips");
  fetch("discords/data/servers.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !Array.isArray(d.servers) || !discordChipsEl) return;
      discordChipsEl.innerHTML = d.servers.slice(0, 9).map((s) => `
        <a class="discord-chip" href="discords/#${encodeURIComponent(s.id || "")}">
          <i aria-hidden="true"></i>${String(s.name || "").replace(/[<>&"]/g, "")}
        </a>`).join("") + `<a class="discord-chip" href="discords/" style="border-style:dashed;">+${Math.max(0, d.servers.length - 9)} more →</a>`;
    })
    .catch(() => {});

  /* =========================================================================
   * 9. UT99 CONSOLE COMMANDS + KONAMI + TRIPLE-CLICK EASTER EGGS
   * ========================================================================= */
  window.addEventListener("ut-console-cmd", (e) => {
    const cmd = (e.detail && e.detail.cmd) || "";
    if (!cmd) return;

    const slomoMatch = /^slomo\s+([0-9.]+)$/.exec(cmd);
    if (slomoMatch) {
      const val = Math.max(0.05, Math.min(4.0, parseFloat(slomoMatch[1])));
      if (!Number.isNaN(val)) {
        slomo = val;
        showToast(val < 0.6 ? `SLOMO ${val} · BULLET TIME ENGAGED` : `GAME SPEED · ${val}×`);
        e.preventDefault();
        return;
      }
    }

    const playMatch = /^play\s+([a-z0-9_-]+)$/.exec(cmd);
    if (playMatch) {
      const q = playMatch[1];
      const idx = TRACKS.findIndex((t) => t.id.includes(q) || t.title.toLowerCase().includes(q));
      if (idx >= 0) {
        playTrack(idx);
        e.preventDefault();
        return;
      }
    }
    if (cmd === "stop") {
      if (audioEl) audioEl.pause();
      isMusicPlaying = false;
      syncAudioUi();
      showToast("AUDIO STOPPED");
      e.preventDefault();
      return;
    }

    if (cmd === "god" || cmd === "iamtheone") {
      const on = document.body.classList.toggle("is-godmode");
      playSfx("godlike", true);
      showToast(on ? "GODLIKE MODE · I AM THE ALPHA AND THE OMEGA" : "GODLIKE MODE DISABLED");
      e.preventDefault();
      return;
    }

    if (SFX_CLIPS[cmd]) {
      playSfx(cmd);
      e.preventDefault();
      return;
    }

    // Load arena directly into the live 3D hero if matching "open <arena>"
    const openMatch = /^open\s+(.+)$/.exec(cmd);
    if (openMatch) {
      const q = openMatch[1].trim();
      const mapAlias = {
        "ctf-face": "ctf-face",
        "face": "ctf-face",
        "dm-deck16": "dm-deck16-2",
        "deck16": "dm-deck16-2",
        "dm-morpheus": "dm-morpheus",
        "morpheus": "dm-morpheus",
        "ctf-w00t": "ctf-w00tabulousfixed",
        "w00t": "ctf-w00tabulousfixed",
        "ctf-lavagiant": "ctf-lavagiant",
        "lavagiant": "ctf-lavagiant",
        "ctf-eternalcave": "ctf-eternalcave",
      };
      if (mapAlias[q]) {
        loadHeroArena(mapAlias[q]);
        playSfx("warp", true);
        showToast("WARPED STAGE → " + HERO_ARENAS[mapAlias[q]].name);
        window.scrollTo({ top: 0, behavior: "smooth" });
        e.preventDefault();
      }
    }
  });

  // Konami Code Easter Egg (↑↑↓↓←→←→BA)
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kPos = 0;
  document.addEventListener("keydown", (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI[kPos]) {
      kPos++;
      if (kPos === KONAMI.length) {
        kPos = 0;
        document.body.classList.toggle("is-godmode");
        playSfx("godlike", true);
        fireShockwave(true);
        showToast("KONAMI UNLOCKED · GODLIKE MODE!");
      }
    } else {
      kPos = key === KONAMI[0] ? 1 : 0;
    }
  });

  // Triple-click brand Easter Egg
  const brandBtn = $("#brandLogo");
  let brandClicks = 0;
  let brandTimer = null;
  if (brandBtn) {
    brandBtn.addEventListener("click", (e) => {
      brandClicks++;
      clearTimeout(brandTimer);
      brandTimer = setTimeout(() => { brandClicks = 0; }, 650);
      if (brandClicks === 3) {
        e.preventDefault();
        brandClicks = 0;
        playSfx("unstoppable");
        fireShockwave(false);
      }
    });
  }

  /* =========================================================================
   * 10. UNIFIED ANIMATION LOOP (pauses cleanly when tab hidden)
   * ========================================================================= */
  let lastT = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { lastT = now; return; }
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const sec = now * 0.001;

    // 1. Live WebGL 3D Hero Arena + 2D HUD Projection
    if (viewer3d && heroCanvasLayer) {
      const rect = heroCanvasLayer.getBoundingClientRect();
      if (rect.bottom > 0 && rect.width > 0 && rect.height > 0) {
        viewer3d.stepCamera(dt * slomo, dragging3d);
        viewer3d.render(rect.width, rect.height, sec * slomo, { showPaths });
        drawHeroHud(rect.width, rect.height, sec);
      }
    }

    // 2. Live 50 Caps Mini Telemetry Canvas
    if (raceCanvas) {
      const rRect = raceCanvas.getBoundingClientRect();
      if (rRect.bottom > 0 && rRect.top < window.innerHeight) {
        drawRaceMini(dt);
      }
    }

    // 3. Live Real 1999 Boss LodMesh 3D Canvas
    if (botCanvas) {
      const bRect = botCanvas.getBoundingClientRect();
      if (bRect.bottom > 0 && bRect.top < window.innerHeight) {
        drawBossMesh(dt);
      }
    }

    // 4. Live Web Audio FFT Canvas
    if (fftCanvas) {
      const fRect = fftCanvas.getBoundingClientRect();
      if (fRect.bottom > 0 && fRect.top < window.innerHeight) {
        drawFft(sec);
      }
    }
  }
  requestAnimationFrame(frame);
})();
