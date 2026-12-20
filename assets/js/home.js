/* bustacell.github.io — Architectural Exhibition Engine
 * 100% Real UT99 Assets & Live Data:
 *  - Act I:   Full-bleed WebGL 3D .m3d.gz BSP Monument + Z-Slice Cutaway + 3D Actor HUD
 *  - Act II:  UT99 AI Toolkit Interactive Switchboard + Live GitHub Releases API
 *  - Act III: Archival Vellum / Cyanotype Blueprint Plate + Real UU Coordinate Crosshair + JSON Specs
 *  - Act IV:  50 Caps, One Race Live 3D Elevation & 2D Telemetry + Interactive Scrubber
 *  - Act V:   Real Textured WebGL 3D UTBotStage across all 5 LodMesh classes + Real Voice Pack Taunts
 *  - Act VI:  Real .umx Web Audio FFT/Oscilloscope Deck + Announcer Foley + Verified Discord Network
 *  - Global:  UT99 Console (~ / ⌘K), Slomo, Godmode, Konami Code, Triple-Click Easter Eggs
 */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));

  let slomo = 1.0;

  /* =========================================================================
   * 0. SCROLL PROGRESS, HEADER STATE, REVEAL CHOREOGRAPHY, TOAST & SHOCKWAVE
   * ========================================================================= */
  const header = $("#siteHeader");
  const meterFill = $("#scrollMeterFill");

  function updateScrollChrome() {
    const sy = window.scrollY || 0;
    if (header) header.classList.toggle("is-scrolled", sy > 24);
    if (meterFill) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      meterFill.style.width = Math.min(100, (sy / max) * 100).toFixed(2) + "%";
    }
  }
  updateScrollChrome();
  window.addEventListener("scroll", updateScrollChrome, { passive: true });

  if (!reduceMotion && "IntersectionObserver" in window) {
    const revIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            revIo.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    $$(".reveal").forEach((el) => revIo.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("is-in"));
  }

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
    setTimeout(() => ring.remove(), 760);
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  }

  /* =========================================================================
   * 1. REAL 6-ERA WEB AUDIO ENGINE + DUAL FFT / OSCILLOSCOPE + HUB-INDEX.JSON
   * ========================================================================= */
  const CURATED_PICKS = [
    ["ut99",   "foregone"],
    ["unreal", "dusk"],
    ["ut99",   "godown"],
    ["ut2003", "kr-ut2003-menu"],
    ["ut2004", "kr-ut2004-menu"],
    ["ut2004", "kr-hyperblast-redux"],
    ["ut3",    "ut2007menu01"],
    ["ut4",    "foregone"],
  ];
  let tracks = [
    { id: "foregone", era: "ut99", eraLabel: "UT99", accent: "#f4b740", title: "Foregone Destruction", composer: "Michiel van den Bos", duration: 251, audio: "sounds/ut99/audio/music/foregone.mp3", maps: ["CTF-Face", "CTF-EternalCave"], wave: [] },
    { id: "dusk", era: "unreal", eraLabel: "1998", accent: "#7fe3c8", title: "Dusk Horizon", composer: "Alexander Brandon", duration: 150, audio: "sounds/unreal/audio/music/dusk.m4a", maps: ["NyLeve"], wave: [] },
    { id: "godown", era: "ut99", eraLabel: "UT99", accent: "#f4b740", title: "Go Down", composer: "Alexander Brandon", duration: 181, audio: "sounds/ut99/audio/music/godown.mp3", maps: ["DM-Deck16]["], wave: [] },
    { id: "kr-ut2003-menu", era: "ut2003", eraLabel: "UT2003", accent: "#b57dff", title: "UT2003 Main Menu", composer: "Kevin Riepl", duration: 130, audio: "sounds/ut2003/audio/music/kr-ut2003-menu.m4a", maps: [], wave: [] },
    { id: "kr-ut2004-menu", era: "ut2004", eraLabel: "UT2004", accent: "#38b6ff", title: "UT2004 Main Theme", composer: "Kevin Riepl", duration: 158, audio: "sounds/ut2004/audio/music/kr-ut2004-menu.m4a", maps: [], wave: [] },
    { id: "kr-hyperblast-redux", era: "ut2004", eraLabel: "UT2004", accent: "#38b6ff", title: "HyperBlast Redux", composer: "Kevin Riepl", duration: 196, audio: "sounds/ut2004/audio/music/kr-hyperblast-redux.m4a", maps: ["DM-Deck17"], wave: [] },
    { id: "ut2007menu01", era: "ut3", eraLabel: "UT3", accent: "#ff7b29", title: "UT3 Main Theme", composer: "Jesper Kyd & Rom Di Prisco", duration: 188, audio: "sounds/ut3/audio/music/ut2007menu01.m4a", maps: [], wave: [] },
    { id: "foregone4", era: "ut4", eraLabel: "UT4", accent: "#2ee68a", title: "Foregone Destruction (UT4)", composer: "Michiel van den Bos / Rom Di Prisco", duration: 220, audio: "sounds/ut4/audio/music/foregone.m4a", maps: ["CTF-Face"], wave: [] },
  ];

  const SFX_CLIPS = {
    firstblood: { src: "sounds/ut99/audio/announcer/firstblood.mp3", label: "FIRST BLOOD! (UT99)" },
    headshot: { src: "sounds/ut99/audio/announcer/headshot.mp3", label: "HEADSHOT! (UT99)" },
    monsterkill: { src: "sounds/ut99/audio/announcer/monsterkill.mp3", label: "M-M-M-MONSTER KILL!! (UT99)" },
    godlike: { src: "sounds/ut99/audio/announcer/godlike.mp3", label: "GODLIKE! (UT99)" },
    godlike3: { src: "sounds/ut3/audio/announcer/godlike.mp3", label: "GODLIKE! (UT3)" },
    wickedsick: { src: "sounds/ut2003/audio/announcer/sexy/wickedsick.mp3", label: "WICKED SICK! (UT2004 SEXY)" },
    skaarj: { src: "sounds/unreal/audio/announcer/skaarj-roar.mp3", label: "SKAARJ WARRIOR ROAR (UNREAL '98)" },
    unstoppable: { src: "sounds/ut99/audio/announcer/unstoppable.mp3", label: "UNSTOPPABLE!" },
    rampage: { src: "sounds/ut99/audio/announcer/rampage.mp3", label: "RAMPAGE!" },
    shock: { src: "sounds/ut99/audio/sfx/shock-combo.mp3", label: "ASMD SHOCK COMBO!" },
    darkwalker: { src: "sounds/ut3/audio/sfx/darkwalker-horn.mp3", label: "NECRIS DARKWALKER HORN (UT3)" },
    redeemer: { src: "sounds/ut99/audio/sfx/redeemer-nuke.mp3", label: "REDEEMER DETONATED!" },
    warp: { src: "sounds/ut99/audio/sfx/trans-warp.mp3", label: "" },
    beep: { src: "sounds/ut99/audio/sfx/chat-beep.mp3", label: "" },
  };

  let trackIdx = 0;
  let audioEl = null;
  let audioCtx = null;
  let analyser = null;
  let fftFreq = null;
  let fftWave = null;
  let isMusicPlaying = false;
  let sfxEnabled = false;
  let sfxEnergy = 0;

  const topAudioBtn = $("#btnTopAudio");
  const topAudioLabel = $("#topAudioLabel");
  const deckPlayBtn = $("#btnAudioPlay");
  const deckTrackName = $("#audioTrackName");
  const deckTrackSub = $("#audioTrackSub");
  const audioTimeReadout = $("#audioTimeReadout");
  const trackListEl = $("#sonicTrackList");

  function ensureAudioGraph() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.crossOrigin = "anonymous";
      audioEl.loop = true;
      audioEl.volume = 0.56;
      audioEl.src = tracks[trackIdx].audio;
    }
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const srcNode = audioCtx.createMediaElementSource(audioEl);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      srcNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      fftFreq = new Uint8Array(analyser.frequencyBinCount);
      fftWave = new Uint8Array(analyser.fftSize);
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function renderTrackRack() {
    if (!trackListEl) return;
    trackListEl.innerHTML = tracks
      .map((t, i) => {
        const w = (t.wave && t.wave.length ? t.wave : Array.from({ length: 24 }, (_, k) => 0.25 + 0.65 * Math.abs(Math.sin(k * 0.45 + i)))).slice(0, 24);
        const bars = w.map((v) => `<i style="height:${Math.max(18, Math.round(v * 100))}%"></i>`).join("");
        const col = t.accent || "#f4b740";
        return `
          <button type="button" class="track-btn${i === trackIdx ? " is-active" : ""}" data-track-idx="${i}" style="--tr-col:${esc(col)}">
            <div class="track-btn-top">
              <b><i class="tr-era-dot" aria-hidden="true"></i>${esc(t.title)}</b>
              <span>${esc(t.eraLabel || "UT99")} · ${fmtTime(t.duration)}</span>
            </div>
            <div class="track-wave" aria-hidden="true">${bars}</div>
          </button>`;
      })
      .join("");
    $$("[data-track-idx]", trackListEl).forEach((btn) => {
      btn.addEventListener("click", () => playTrack(Number(btn.dataset.trackIdx)));
    });
  }

  function syncAudioUi() {
    const t = tracks[trackIdx] || tracks[0];
    if (deckTrackName) deckTrackName.textContent = t.title;
    if (deckTrackSub) {
      const maps = (t.maps || []).slice(0, 2).map((m) => (typeof m === "string" ? m : m.name)).filter(Boolean).join(" · ");
      deckTrackSub.textContent = `${t.eraLabel || "UT99"} · ${t.composer || "Unreal OST"}${maps ? " · " + maps : ""} · ${fmtTime(t.duration)}`;
    }
    if (deckPlayBtn) deckPlayBtn.textContent = isMusicPlaying ? "❚❚" : "▶";
    if (topAudioBtn) topAudioBtn.classList.toggle("is-playing", isMusicPlaying);
    if (topAudioLabel) topAudioLabel.textContent = isMusicPlaying ? t.title : "OST · Foregone";
    $$("[data-track-idx]").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.trackIdx) === trackIdx));
  }

  function playTrack(idx) {
    trackIdx = ((idx % tracks.length) + tracks.length) % tracks.length;
    ensureAudioGraph();
    const t = tracks[trackIdx];
    if (!audioEl.src.endsWith(t.audio)) {
      audioEl.src = t.audio;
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
      a.volume = key === "beep" || key === "warp" ? 0.34 : 0.72;
      a.play().catch(() => {});
    } catch { /* ignore */ }
    sfxEnergy = 1.0;
    if (key === "shock") fireShockwave(false);
    if (key === "redeemer") fireShockwave(true);
    if (!silentToast && clip.label) showToast(clip.label);
  }

  if (topAudioBtn) topAudioBtn.addEventListener("click", toggleMusic);
  if (deckPlayBtn) deckPlayBtn.addEventListener("click", toggleMusic);
  $$("[data-sfx]").forEach((b) =>
    b.addEventListener("click", () => {
      sfxEnabled = true;
      playSfx(b.dataset.sfx);
    })
  );

  fetch("sounds/data/hub-index.json?v=1")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !Array.isArray(d.tracks)) return;
      const picked = CURATED_PICKS
        .map(([era, id]) => d.tracks.find((t) => t.era === era && t.id === id))
        .filter(Boolean);
      if (picked.length) {
        tracks = picked.map((t) => ({
          ...t,
          id: t.era === "ut4" && t.id === "foregone" ? "foregone4" : t.id,
          audio: t.audio.startsWith("sounds/") ? t.audio : "sounds/" + t.audio,
        }));
      }
      renderTrackRack();
      syncAudioUi();
    })
    .catch(() => {
      renderTrackRack();
      syncAudioUi();
    });

  // Dual-Layer FFT Spectrum + Waveform Oscilloscope
  const fftCanvas = $("#fftCanvas");
  const fftCtx = fftCanvas ? fftCanvas.getContext("2d") : null;
  function drawSonicCanvas(nowSec, dt) {
    if (!fftCtx || !fftCanvas) return;
    sfxEnergy = Math.max(0, sfxEnergy - dt * 1.4);

    if (audioTimeReadout) {
      const t = tracks[trackIdx] || tracks[0];
      const cur = audioEl ? audioEl.currentTime : 0;
      audioTimeReadout.textContent = `${fmtTime(cur)} / ${fmtTime(t.duration)}`;
    }

    const rect = fftCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (fftCanvas.width !== w || fftCanvas.height !== h) {
      fftCanvas.width = w;
      fftCanvas.height = h;
    }
    fftCtx.clearRect(0, 0, w, h);

    // Subtle precision grid
    fftCtx.strokeStyle = "rgba(243, 239, 230, 0.055)";
    fftCtx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      fftCtx.beginPath();
      fftCtx.moveTo(0, y);
      fftCtx.lineTo(w, y);
      fftCtx.stroke();
    }

    const live = !!(analyser && fftFreq && isMusicPlaying);
    if (live) {
      analyser.getByteFrequencyData(fftFreq);
      analyser.getByteTimeDomainData(fftWave);
    }

    // Layer 1: Spectrum Bars
    const bars = 64;
    const gap = Math.max(2, Math.round(w * 0.004));
    const bw = (w - gap * (bars - 1)) / bars;
    for (let i = 0; i < bars; i++) {
      let amp;
      if (live) {
        const bin = Math.min(fftFreq.length - 1, Math.floor((i / bars) * (fftFreq.length * 0.72)));
        amp = fftFreq[bin] / 255;
      } else {
        const wave = Math.abs(Math.sin(nowSec * 1.35 + i * 0.22) * Math.cos(i * 0.09 - nowSec * 0.55));
        amp = 0.08 + wave * (0.14 + sfxEnergy * 0.55);
      }
      const bh = Math.max(3 * dpr, amp * (h * 0.86));
      const x = i * (bw + gap);
      const y = h - bh;
      const frac = i / (bars - 1);
      const grad = fftCtx.createLinearGradient(0, h, 0, y);
      grad.addColorStop(0, frac < 0.55 ? "rgba(242, 169, 59, 0.75)" : "rgba(62, 232, 255, 0.72)");
      grad.addColorStop(1, frac < 0.55 ? "rgba(255, 211, 130, 0.95)" : "rgba(180, 245, 255, 0.95)");
      fftCtx.fillStyle = grad;
      fftCtx.fillRect(x, y, bw, bh);
    }

    // Layer 2: Glowing Oscilloscope Ribbon
    fftCtx.beginPath();
    const pts = 96;
    for (let i = 0; i < pts; i++) {
      const x = (i / (pts - 1)) * w;
      let normY = 0;
      if (live && fftWave) {
        const idx = Math.floor((i / pts) * fftWave.length);
        normY = (fftWave[idx] - 128) / 128;
      } else {
        normY = Math.sin(nowSec * 2.4 + i * 0.19) * (0.08 + sfxEnergy * 0.28) * Math.sin((i / pts) * Math.PI);
      }
      const y = h * 0.36 + normY * h * 0.26;
      if (i === 0) fftCtx.moveTo(x, y);
      else fftCtx.lineTo(x, y);
    }
    fftCtx.strokeStyle = "rgba(62, 232, 255, 0.75)";
    fftCtx.lineWidth = 1.6 * dpr;
    fftCtx.stroke();
  }

  /* =========================================================================
   * 2. ACT I — FULL-BLEED LIVE WEBGL 3D .UNR MONUMENT + Z-SLICE + ACTOR HUD
   * ========================================================================= */
  const HERO_ARENAS = {
    "ctf-face": {
      id: "ctf-face",
      name: "CTF-Face",
      sub: "Facing Worlds · Twin Asteroid Towers",
      style: 1,
      paths: false,
      pitch: 0.34,
      yaw: 0.58,
      dist: 1.72,
    },
    "dm-deck16-2": {
      id: "dm-deck16-2",
      name: "DM-Deck16][",
      sub: "Deck 16][ · Acid Pit & Bot ReachSpecs",
      style: 2,
      paths: true,
      pitch: 0.54,
      yaw: 0.78,
      dist: 1.44,
    },
    "ctf-w00tabulousfixed": {
      id: "ctf-w00tabulousfixed",
      name: "CTF-w00tabulous",
      sub: "50 Caps Heat 01 · Jump-Pad Corridor",
      style: 1,
      paths: false,
      pitch: 0.45,
      yaw: 0.34,
      dist: 1.42,
    },
    "dm-morpheus": {
      id: "dm-morpheus",
      name: "DM-Morpheus",
      sub: "Low-Gravity Skyscraper Trio",
      style: 1,
      paths: true,
      pitch: 0.32,
      yaw: 0.65,
      dist: 1.46,
    },
    "ctf-lavagiant": {
      id: "ctf-lavagiant",
      name: "CTF-LavaGiant",
      sub: "Volcanic Canyon · Classic CTF",
      style: 0,
      paths: false,
      pitch: 0.44,
      yaw: 0.44,
      dist: 1.48,
    },
    "ctf-eternalcave": {
      id: "ctf-eternalcave",
      name: "CTF-EternalCave",
      sub: "Caverns · Home of Foregone Destruction",
      style: 1,
      paths: true,
      pitch: 0.5,
      yaw: 0.88,
      dist: 1.48,
    },
  };

  const heroGlCanvas = $("#heroGlCanvas");
  const heroHudCanvas = $("#heroHudCanvas");
  const heroHudCtx = heroHudCanvas ? heroHudCanvas.getContext("2d") : null;
  const heroCanvasLayer = $("#heroCanvasLayer");
  const stageMapName = $("#stageMapName");
  const stageMapSub = $("#stageMapSub");
  const sliceSlider = $("#heroSliceSlider");
  const sliceReadout = $("#sliceReadout");
  const telYaw = $("#telYaw");
  const telPitch = $("#telPitch");
  const telSlice = $("#telSlice");
  const heroTelemetry = $("#heroTelemetry");

  let viewer3d = null;
  let activeArenaId = "ctf-face";
  let activeDetail = null;
  let activeLandmarks = [];
  let showPaths = false;
  let slicePct = 100;
  let basePitch = 0.34;
  let dragging3d = false;
  let dragX = 0;
  let dragY = 0;
  const mapDetailCache = new Map();

  async function fetchMapDetail(mapId, era = "ut99") {
    const key = `${era}:${mapId}`;
    if (mapDetailCache.has(key)) return mapDetailCache.get(key);
    try {
      const res = await fetch(`map-atlas/${era}/data/maps/${mapId}.json`);
      if (!res.ok) return null;
      const detail = await res.json();
      mapDetailCache.set(key, detail);
      return detail;
    } catch {
      return null;
    }
  }

  function pickLandmarks(detail) {
    if (!detail || !Array.isArray(detail.things)) return [];
    const wanted = [];
    const seen = new Set();
    const priority = [
      { test: (t) => /FlagBase/i.test(t.cls || ""), label: (t) => (t.tm === 0 ? "RED FLAG" : "BLUE FLAG"), color: (t) => (t.tm === 0 ? "#ff4336" : "#3ee8ff") },
      { test: (t) => /WarheadLauncher/i.test(t.cls || ""), label: () => "REDEEMER", color: () => "#f2a93b" },
      { test: (t) => /ShieldBelt/i.test(t.cls || ""), label: () => "SHIELD BELT", color: () => "#f2a93b" },
      { test: (t) => /UDamage/i.test(t.cls || ""), label: () => "DAMAGE AMP", color: () => "#c084fc" },
      { test: (t) => /SniperRifle/i.test(t.cls || ""), label: () => "SNIPER NEST", color: () => "#3ee8ff" },
      { test: (t) => /ShockRifle/i.test(t.cls || ""), label: () => "SHOCK RIFLE", color: () => "#3ee8ff" },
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

  function syncHeroControls() {
    if (!viewer3d) return;
    $$("[data-hero-style]").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.heroStyle) === viewer3d.style));
    const pathBtn = $("#btnHeroPaths");
    if (pathBtn) pathBtn.classList.toggle("is-on", showPaths);
  }

  async function loadHeroArena(arenaId, customStyle = null, customPaths = null) {
    const cfg = HERO_ARENAS[arenaId] || HERO_ARENAS["ctf-face"];
    activeArenaId = cfg.id;
    if (stageMapName) stageMapName.textContent = cfg.name;
    if (stageMapSub) stageMapSub.textContent = cfg.sub;
    if (heroTelemetry) {
      const b = heroTelemetry.querySelector("b");
      if (b) b.textContent = cfg.name.toUpperCase();
    }
    $$("[data-hero-map]").forEach((b) => b.classList.toggle("is-on", b.dataset.heroMap === cfg.id));

    if (!viewer3d) return;
    const detail = await fetchMapDetail(cfg.id);
    if (activeArenaId !== cfg.id) return;

    const ok = await viewer3d.loadMap(cfg.id, `map-atlas/ut99/data/m3d/${cfg.id}.m3d.gz`, detail);
    if (!ok || activeArenaId !== cfg.id) return;

    activeDetail = detail;
    activeLandmarks = pickLandmarks(detail);
    viewer3d.style = customStyle !== null ? customStyle : cfg.style;
    viewer3d.showRoofs = false;
    viewer3d.autoOrbit = !reduceMotion;
    viewer3d.pitch = cfg.pitch;
    basePitch = cfg.pitch;
    viewer3d.yaw = cfg.yaw;
    viewer3d.dist = cfg.dist;
    viewer3d.target = window.innerWidth > 1060 ? [-0.14, 0.02, 0] : [0, 0.04, 0];
    showPaths = customPaths !== null ? customPaths : cfg.paths;
    slicePct = 100;
    if (sliceSlider) sliceSlider.value = "100";
    if (sliceReadout) sliceReadout.textContent = "FULL";
    if (telSlice) telSlice.textContent = "100%";
    syncHeroControls();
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

    // Live camera telemetry update
    if (telYaw) {
      const deg = ((Math.round((viewer3d.yaw * 180) / Math.PI) % 360) + 360) % 360;
      telYaw.textContent = String(deg).padStart(3, "0") + "°";
    }
    if (telPitch) {
      const pDeg = Math.round((viewer3d.pitch * 180) / Math.PI);
      telPitch.textContent = (pDeg < 0 ? "-" : "+") + String(Math.abs(pDeg)).padStart(2, "0") + "°";
    }

    // Animated CTF spline arcs between real Red & Blue Flag positions
    const redFlag = activeLandmarks.find((l) => l.label === "RED FLAG");
    const blueFlag = activeLandmarks.find((l) => l.label === "BLUE FLAG");
    if (redFlag && blueFlag) {
      for (let arcIdx = 0; arcIdx < 2; arcIdx++) {
        const pts = [];
        const steps = 30;
        const lift = arcIdx === 0 ? 520 : 860;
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
          heroHudCtx.strokeStyle = arcIdx === 0 ? "rgba(242, 169, 59, 0.52)" : "rgba(62, 232, 255, 0.34)";
          heroHudCtx.lineWidth = arcIdx === 0 ? 1.6 : 1.0;
          heroHudCtx.setLineDash([4, 5]);
          heroHudCtx.lineDashOffset = -nowSec * (arcIdx === 0 ? 26 : -18) * slomo;
          heroHudCtx.stroke();

          const pulseT = (nowSec * 0.22 * slomo + arcIdx * 0.5) % 1;
          const dot = pts[Math.min(pts.length - 1, Math.floor(pulseT * (pts.length - 1)))];
          heroHudCtx.setLineDash([]);
          heroHudCtx.beginPath();
          heroHudCtx.arc(dot.x, dot.y, 3.2, 0, Math.PI * 2);
          heroHudCtx.fillStyle = arcIdx === 0 ? "#ffd382" : "#3ee8ff";
          heroHudCtx.shadowColor = arcIdx === 0 ? "#f2a93b" : "#3ee8ff";
          heroHudCtx.shadowBlur = 12;
          heroHudCtx.fill();
          heroHudCtx.restore();
        }
      }
    }

    // 3D-Projected Unreal Actor Callouts (kept strictly clear of left editorial block & right rail)
    const minX = W > 1060 ? W * 0.49 : 16;
    const maxX = W > 1060 ? W - 340 : W - 110;
    heroHudCtx.font = '600 10px "JetBrains Mono", monospace';
    for (const lm of activeLandmarks) {
      const p = viewer3d.project(lm.x, lm.y, lm.z + 90, W, H);
      if (!p || p.x < minX || p.x > maxX || p.y < 100 || p.y > H - 110) continue;

      heroHudCtx.save();
      heroHudCtx.beginPath();
      heroHudCtx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      heroHudCtx.fillStyle = lm.color;
      heroHudCtx.shadowColor = lm.color;
      heroHudCtx.shadowBlur = 10;
      heroHudCtx.fill();
      heroHudCtx.shadowBlur = 0;

      const lx = p.x + 14;
      const ly = p.y - 14;
      heroHudCtx.strokeStyle = "rgba(243, 239, 230, 0.3)";
      heroHudCtx.lineWidth = 1;
      heroHudCtx.beginPath();
      heroHudCtx.moveTo(p.x + 3, p.y - 2);
      heroHudCtx.lineTo(lx, ly);
      heroHudCtx.lineTo(lx + 10, ly);
      heroHudCtx.stroke();

      const tw = heroHudCtx.measureText(lm.label).width;
      heroHudCtx.fillStyle = "rgba(7, 7, 9, 0.84)";
      heroHudCtx.strokeStyle = lm.color;
      heroHudCtx.lineWidth = 0.9;
      heroHudCtx.fillRect(lx + 10, ly - 9, tw + 12, 17);
      heroHudCtx.strokeRect(lx + 10, ly - 9, tw + 12, 17);
      heroHudCtx.fillStyle = "#f3efe6";
      heroHudCtx.fillText(lm.label, lx + 16, ly + 2.5);
      heroHudCtx.restore();
    }
  }

  if (heroGlCanvas && window.UTMap3DViewer) {
    viewer3d = new window.UTMap3DViewer(heroGlCanvas);
    loadHeroArena("ctf-face");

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
        viewer3d.orbit(dx, dy);
        basePitch = viewer3d.pitch;
      });
      const endDrag = () => { dragging3d = false; };
      heroCanvasLayer.addEventListener("pointerup", endDrag);
      heroCanvasLayer.addEventListener("pointercancel", endDrag);
    }

    $$("[data-hero-map]").forEach((b) =>
      b.addEventListener("click", () => {
        if (sfxEnabled) playSfx("beep", true);
        loadHeroArena(b.dataset.heroMap);
      })
    );
    $$("[data-hero-style]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!viewer3d) return;
        viewer3d.style = Number(b.dataset.heroStyle);
        syncHeroControls();
      })
    );
    const pathBtn = $("#btnHeroPaths");
    if (pathBtn) {
      pathBtn.addEventListener("click", () => {
        showPaths = !showPaths;
        syncHeroControls();
      });
    }
    if (sliceSlider) {
      sliceSlider.addEventListener("input", () => {
        slicePct = Number(sliceSlider.value) || 100;
        const lbl = slicePct >= 99 ? "FULL" : `${slicePct}%`;
        if (sliceReadout) sliceReadout.textContent = lbl;
        if (telSlice) telSlice.textContent = `${slicePct}%`;
      });
    }
  }

  /* =========================================================================
   * 3. ACT II — UT99 AI TOOLKIT SWITCHBOARD + LIVE GITHUB RELEASES
   * ========================================================================= */
  const TK_MODULES = [
    {
      cmd: "/frag-movie",
      badge: "DEMO DIRECTOR · REAL 4K OUTPUT",
      img: "assets/img/film-one-take.jpg",
      watchText: "▶ Watch ONE TAKE ↗",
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
      badge: "BLENDER STUDIO · CYCLES SHORT",
      img: "assets/img/film-cleaner.jpg",
      watchText: "▶ Watch The Cleaner ↗",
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
      badge: "PYTHON MAPGEN · HEADLESS UCC BUILD",
      img: "assets/img/film-lumen.jpg",
      watchText: "▶ Watch CTF-Lumen ↗",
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
      badge: "MOD BUILDER · UNREALSCRIPT PACKAGE",
      img: "assets/img/film-makingof.jpg",
      watchText: "▶ Watch Behind the Scenes ↗",
      watchUrl: "https://youtu.be/RVXOkfPsVSM",
      lines: [
        ["u", "> /ut-mod build Low Gravity Plus mutator"],
        ["s", "● New-UTMod.ps1 → LowGravPlus.uc + .int menu registration"],
        ["s", "● Build-UTPackage.ps1 → ucc make compiles LowGravPlus.u"],
        ["d", "  -FORCELOGFLUSH runtime test clean · release_check.py passed"],
        ["ok", "✓ output\\release\\LowGravPlus.zip ready to distribute"],
      ],
    },
  ];

  const tkFrameImg = $("#tkFrameImg");
  const tkFrameBadge = $("#tkFrameBadge");
  const tkFrameLink = $("#tkFrameLink");
  const tkTermTitle = $("#tkTermTitle");
  const tkTermOut = $("#tkTermOutput");
  const tkBtns = $$("[data-tk-mod]");
  let tkRun = 0;

  async function selectToolkitMod(idx) {
    const mod = TK_MODULES[idx] || TK_MODULES[0];
    const id = ++tkRun;
    tkBtns.forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });

    if (tkFrameImg && tkFrameImg.getAttribute("src") !== mod.img) {
      tkFrameImg.style.opacity = "0.25";
      tkFrameImg.src = mod.img;
      tkFrameImg.onload = () => { tkFrameImg.style.opacity = "1"; };
    }
    if (tkFrameBadge) tkFrameBadge.textContent = mod.badge;
    if (tkFrameLink) {
      tkFrameLink.href = mod.watchUrl;
      tkFrameLink.textContent = mod.watchText;
    }
    if (tkTermTitle) tkTermTitle.textContent = `EXAMPLE SESSION // ${mod.cmd}`;

    if (!tkTermOut) return;
    if (reduceMotion) {
      tkTermOut.innerHTML = mod.lines.map(([k, t]) => `<span class="${k}">${esc(t)}</span>`).join("\n");
      return;
    }
    tkTermOut.innerHTML = "";
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [k, t] of mod.lines) {
      if (id !== tkRun) return;
      const sp = document.createElement("span");
      sp.className = k;
      tkTermOut.appendChild(sp);
      if (k === "u") {
        for (let c = 0; c < t.length; c++) {
          if (id !== tkRun) return;
          sp.textContent = t.slice(0, c + 1);
          await wait(14);
        }
        await wait(190);
      } else {
        sp.textContent = t;
        await wait(260);
      }
      tkTermOut.appendChild(document.createTextNode("\n"));
    }
  }

  tkBtns.forEach((b) => b.addEventListener("click", () => selectToolkitMod(Number(b.dataset.tkMod))));
  selectToolkitMod(0);

  // Live GitHub Releases for bustacell/ut99-ai-toolkit
  const REPO = "bustacell/ut99-ai-toolkit";
  function applyRelease(rels) {
    const latest = (rels || [])
      .filter((r) => !r.draft && !r.prerelease)
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))[0];
    if (!latest) return;
    const zip = (latest.assets || []).find((a) => a.name.endsWith(".zip"));
    const verEl = $("#heroToolkitVer");
    if (verEl) verEl.textContent = latest.tag_name;
    const metaEl = $("#tkReleaseMeta");
    if (metaEl) metaEl.textContent = `Latest ${latest.tag_name} · MIT Open Source · Toolkit ships 0 game files`;
    if (zip) {
      $$("[data-toolkit-dl]").forEach((a) => { a.href = zip.browser_download_url; });
    }
  }
  const REL_KEY = "ut99kit-releases-v2";
  let cachedRel = null;
  try { cachedRel = JSON.parse(sessionStorage.getItem(REL_KEY) || "null"); } catch { /* ignore */ }
  if (cachedRel && Date.now() - cachedRel.t < 10 * 60 * 1000) {
    applyRelease(cachedRel.d);
  } else {
    fetch("data/releases.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m) => {
        const list = m && m.repos && m.repos.ut99 && m.repos.ut99.releases;
        if (!Array.isArray(list) || !list.length) return Promise.reject("empty");
        return list;
      })
      .catch(() =>
        fetch(`https://api.github.com/repos/${REPO}/releases?per_page=4`, { headers: { Accept: "application/vnd.github+json" } })
          .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      )
      .then((d) => {
        try { sessionStorage.setItem(REL_KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* ignore */ }
        applyRelease(d);
      })
      .catch(() => {});
  }

  /* =========================================================================
   * 4. ACT III — ARCHIVAL BLUEPRINT PLATE (REAL SVG + JSON + UU CROSSHAIR)
   * ========================================================================= */
  const ATLAS_TABS = [
    ["ut99", "dm-deck16-2"],
    ["unreal", "nyleve"],
    ["ut99", "ctf-face"],
    ["ut2003", "dm-asbestos"],
    ["ut2004", "ons-torlan"],
    ["ut3", "dm-deck"],
    ["ut3", "war-torlan"],
    ["ut4", "dm-outpost23"],
  ];
  const plateEl = $("#blueprintPlate");
  const plateViewport = $("#plateViewport");
  const atlasImg = $("#atlasSvgImg");
  const crossX = $("#plateCrossX");
  const crossY = $("#plateCrossY");
  const coordPill = $("#plateCoordPill");
  let activePlateDetail = null;

  async function loadAtlasPlate(mapId, era = "ut99") {
    const idx = Math.max(0, ATLAS_TABS.findIndex(([e, m]) => e === era && m === mapId));
    $$("[data-atlas-map]").forEach((b) =>
      b.classList.toggle("is-active", b.dataset.atlasMap === mapId && (b.dataset.atlasEra || "ut99") === era)
    );
    const detail = await fetchMapDetail(mapId, era);
    if (!detail) return;
    activePlateDetail = detail;

    const svgFile = detail.svgs?.[0]?.file || `svg/${mapId}/all.svg`;
    if (atlasImg) {
      atlasImg.style.opacity = "0.2";
      atlasImg.src = `map-atlas/${era}/${svgFile}`;
      atlasImg.onload = () => { atlasImg.style.opacity = "1"; };
      atlasImg.alt = `Extracted architectural vector floor plan of ${detail.name || mapId}`;
    }
    const unit = era === "ut4" ? "cm" : "UU";
    const eraTag = era.toUpperCase();
    const num = String(idx + 1).padStart(2, "0");
    if ($("#atlasCode")) $("#atlasCode").textContent = `PLATE ${num} // ${eraTag} · ${(detail.name || mapId).toUpperCase()}`;
    if ($("#atlasAuthor")) $("#atlasAuthor").textContent = `${detail.author || "Epic Games"} · Players ${detail.players || "—"}`;
    if ($("#specDims") && Array.isArray(detail.dims)) {
      $("#specDims").textContent = detail.dims.map((n) => Math.round(n).toLocaleString("en-US")).join(" × ") + " " + unit;
    }
    if ($("#specArea")) $("#specArea").textContent = detail.areaM2 ? `${Math.round(detail.areaM2).toLocaleString("en-US")} m²` : "—";
    if ($("#specThings")) $("#specThings").textContent = `${(detail.things || []).length} Actors`;
    if ($("#specNav")) {
      if (era === "ut4" && detail.utPathLinks) {
        $("#specNav").textContent = `${detail.navPolys || 0} Polys · ${Number(detail.utPathLinks).toLocaleString("en-US")} UTPath`;
      } else {
        const nodes = detail.nav?.nodes?.length || 0;
        const edges = detail.nav?.edges?.length || 0;
        $("#specNav").textContent = `${nodes} Nodes · ${edges} Edges`;
      }
    }
    if ($("#specSongLabel")) $("#specSongLabel").textContent = era === "ut4" ? "ARCHIVE TIER" : "SOUNDTRACK";
    if ($("#specSong")) $("#specSong").textContent = detail.song || detail.edition || "—";
    if ($("#specInspectLink")) $("#specInspectLink").href = `map-atlas/${era}/#map=${encodeURIComponent(mapId)}`;
  }

  $$("[data-atlas-map]").forEach((b) =>
    b.addEventListener("click", () => loadAtlasPlate(b.dataset.atlasMap, b.dataset.atlasEra || "ut99"))
  );
  $$("[data-plate-finish]").forEach((b) =>
    b.addEventListener("click", () => {
      const finish = b.dataset.plateFinish;
      if (plateEl) plateEl.dataset.finish = finish;
      $$("[data-plate-finish]").forEach((x) => x.classList.toggle("is-active", x === b));
    })
  );

  if (plateViewport) {
    plateViewport.addEventListener("pointerenter", () => plateViewport.classList.add("is-hover"));
    plateViewport.addEventListener("pointerleave", () => plateViewport.classList.remove("is-hover"));
    plateViewport.addEventListener("pointermove", (e) => {
      const r = plateViewport.getBoundingClientRect();
      const x = Math.max(0, Math.min(r.width, e.clientX - r.left));
      const y = Math.max(0, Math.min(r.height, e.clientY - r.top));
      if (crossX) crossX.style.top = `${y}px`;
      if (crossY) crossY.style.left = `${x}px`;
      if (coordPill) {
        const b = activePlateDetail?.bounds || [-2500, -2500, -500, 2500, 2500, 1000];
        const ux = Math.round(b[0] + (x / Math.max(1, r.width)) * (b[3] - b[0]));
        const uy = Math.round(b[1] + (y / Math.max(1, r.height)) * (b[4] - b[1]));
        const sx = (ux >= 0 ? "+" : "") + ux;
        const sy = (uy >= 0 ? "+" : "") + uy;
        coordPill.textContent = `X ${sx} UU · Y ${sy} UU`;
      }
    });
  }
  loadAtlasPlate("dm-deck16-2", "ut99");

  /* =========================================================================
   * 5. ACT IV — 50 CAPS, ONE RACE (2D TACTICAL + 3D ELEVATION ISOMETRIC)
   * ========================================================================= */
  const raceCanvas = $("#raceCanvas");
  const raceCtx = raceCanvas ? raceCanvas.getContext("2d") : null;
  const raceArenaName = $("#raceArenaName");
  const raceClockReadout = $("#raceClockReadout");
  const raceCapCount = $("#raceCapCount");
  const raceLeadersEl = $("#raceLeaders");
  const raceSummaryEl = $("#raceSummary");
  const raceScrubber = $("#raceScrubber");
  const btnRacePlay = $("#btnRacePlay");

  let raceData = null;
  let raceArenaIdx = 0;
  let raceProj = "iso"; // "iso" or "top"
  let raceClock = 0;
  let raceMaxDur = 14;
  let racePlaying = !reduceMotion;
  let raceSpeed = 1;
  let raceScrubbing = false;

  function renderRaceLeaders() {
    if (!raceData || !raceLeadersEl) return;
    const arena = raceData.arenas[raceArenaIdx];
    if (!arena) return;
    if (raceArenaName) raceArenaName.textContent = arena.map || arena.shortName;
    if (raceCapCount) raceCapCount.textContent = `${arena.runs.length} RUNS SYNCED`;
    if (raceSummaryEl && arena.summary) raceSummaryEl.textContent = arena.summary;
    const durs = arena.runs.map((r) => r.dur || 10);
    raceMaxDur = Math.min(20, Math.max(...durs) * 0.85);

    const top5 = arena.runs.slice(0, 5);
    raceLeadersEl.innerHTML = top5
      .map(
        (r, i) => `
        <li class="leader-item" data-finish-t="${r.dur}">
          <span class="leader-rank">#${i + 1}</span>
          <div style="min-width:0;">
            <div class="leader-name">${esc(r.player)}</div>
            <div class="leader-sub">${esc(r.route || "Direct Line")} · Peak ${Number(r.peakSpd || 0).toFixed(1)} m/s</div>
          </div>
          <span class="leader-time">${Number(r.dur || 0).toFixed(3)}s</span>
        </li>`
      )
      .join("");
  }

  if (raceCanvas) {
    fetch("50-caps-one-race/data/race-data.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !Array.isArray(d.arenas)) return;
        raceData = d;
        raceClock = reduceMotion ? 6.2 : 0;
        renderRaceLeaders();
      })
      .catch(() => {});
  }

  $$("[data-race-arena]").forEach((b) =>
    b.addEventListener("click", () => {
      raceArenaIdx = Number(b.dataset.raceArena) || 0;
      raceClock = 0;
      $$("[data-race-arena]").forEach((x) => x.classList.toggle("is-active", x === b));
      renderRaceLeaders();
    })
  );
  $$("[data-race-proj]").forEach((b) =>
    b.addEventListener("click", () => {
      raceProj = b.dataset.raceProj;
      $$("[data-race-proj]").forEach((x) => x.classList.toggle("is-active", x === b));
    })
  );
  $$("[data-race-spd]").forEach((b) =>
    b.addEventListener("click", () => {
      raceSpeed = Number(b.dataset.raceSpd) || 1;
      $$("[data-race-spd]").forEach((x) => x.classList.toggle("is-active", x === b));
    })
  );
  if (btnRacePlay) {
    btnRacePlay.addEventListener("click", () => {
      racePlaying = !racePlaying;
      btnRacePlay.textContent = racePlaying ? "❚❚" : "▶";
    });
  }
  if (raceScrubber) {
    raceScrubber.addEventListener("pointerdown", () => { raceScrubbing = true; });
    raceScrubber.addEventListener("pointerup", () => { raceScrubbing = false; });
    raceScrubber.addEventListener("input", () => {
      raceClock = (Number(raceScrubber.value) / 1000) * raceMaxDur;
    });
  }

  function drawRaceCanvas(dt) {
    if (!raceCtx || !raceCanvas || !raceData) return;
    const arena = raceData.arenas[raceArenaIdx];
    if (!arena || !arena.runs?.length) return;

    const rect = raceCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (raceCanvas.width !== w || raceCanvas.height !== h) {
      raceCanvas.width = w;
      raceCanvas.height = h;
    }

    if (racePlaying && !raceScrubbing) {
      raceClock = (raceClock + dt * raceSpeed * slomo) % (raceMaxDur + 1.6);
    }
    const clampedT = Math.min(raceClock, raceMaxDur);
    if (raceScrubber && !raceScrubbing) {
      raceScrubber.value = String(Math.round((clampedT / Math.max(0.1, raceMaxDur)) * 1000));
    }
    if (raceClockReadout) {
      raceClockReadout.textContent = `t = ${clampedT.toFixed(3)} s`;
    }
    if (raceLeadersEl) {
      $$(".leader-item", raceLeadersEl).forEach((li) => {
        const ft = Number(li.dataset.finishT || 99);
        li.classList.toggle("is-finished", clampedT >= ft);
      });
    }

    raceCtx.clearRect(0, 0, w, h);

    const [uMin, uMax] = arena.bounds.u;
    const [vMin, vMax] = arena.bounds.v;
    const [wMin, wMax] = arena.bounds.w || [-5, 10];
    const uSpan = Math.max(1, uMax - uMin);
    const vSpan = Math.max(1, vMax - vMin);
    const wSpan = Math.max(1, wMax - wMin);

    const isIso = raceProj === "iso";

    // Projection function (Unreal left-handed: +u forward/right, +v runner's right/screen-down, +w up)
    function proj(u, v, alt = 0) {
      const nu = (u - uMin) / uSpan - 0.5;
      const nv = (v - vMin) / vSpan - 0.5;
      const nw = (alt - wMin) / wSpan;
      if (!isIso) {
        const pad = 34 * dpr;
        const s = Math.min((w - pad * 2) / uSpan, (h - pad * 2) / vSpan);
        return {
          x: w * 0.5 + nu * uSpan * s,
          y: h * 0.5 + nv * vSpan * s,
        };
      }
      // Crisp 2.5D Isometric Elevation camera
      const sx = w * 0.78;
      const sy = h * 0.42;
      const lift = h * 0.24;
      const isoX = (nu * 0.92 - nv * 0.28) * sx;
      const isoY = (nv * 0.88 + nu * 0.22) * sy - (nw - 0.25) * lift;
      return { x: w * 0.5 + isoX, y: h * 0.56 + isoY };
    }

    // Draw reference floor grid
    raceCtx.strokeStyle = "rgba(243, 239, 230, 0.06)";
    raceCtx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const f = i / 8;
      const p1 = proj(uMin + uSpan * f, vMin, wMin);
      const p2 = proj(uMin + uSpan * f, vMax, wMin);
      raceCtx.beginPath();
      raceCtx.moveTo(p1.x, p1.y);
      raceCtx.lineTo(p2.x, p2.y);
      raceCtx.stroke();

      const q1 = proj(uMin, vMin + vSpan * f, wMin);
      const q2 = proj(uMax, vMin + vSpan * f, wMin);
      raceCtx.beginPath();
      raceCtx.moveTo(q1.x, q1.y);
      raceCtx.lineTo(q2.x, q2.y);
      raceCtx.stroke();
    }

    // Draw Start & Capture Flag Markers
    const startPt = proj(arena.startPos[0], arena.startPos[1], wMin);
    const endPt = proj(arena.endPos[0], arena.endPos[1], wMin);
    [
      { pt: startPt, col: "#ff4336", lbl: "GRAB t=0" },
      { pt: endPt, col: "#3ee8ff", lbl: "CAPTURE" },
    ].forEach(({ pt, col, lbl }) => {
      raceCtx.save();
      raceCtx.beginPath();
      raceCtx.arc(pt.x, pt.y, 5 * dpr, 0, Math.PI * 2);
      raceCtx.strokeStyle = col;
      raceCtx.lineWidth = 1.6 * dpr;
      raceCtx.stroke();
      raceCtx.font = `600 ${Math.round(9.5 * dpr)}px "JetBrains Mono", monospace`;
      raceCtx.fillStyle = col;
      raceCtx.fillText(lbl, pt.x + 8 * dpr, pt.y + 3 * dpr);
      raceCtx.restore();
    });

    // Draw all 50 runs back-to-front so #1 leader glows on top
    for (let ri = arena.runs.length - 1; ri >= 0; ri--) {
      const run = arena.runs[ri];
      const pts = run.pts;
      if (!pts || pts.length < 2) continue;
      const isLeader = ri === 0;
      const isTop5 = ri < 5;

      // Full ghost path
      raceCtx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = proj(pts[i][1], pts[i][2], isIso ? pts[i][3] || 0 : wMin);
        if (i === 0) raceCtx.moveTo(p.x, p.y);
        else raceCtx.lineTo(p.x, p.y);
      }
      raceCtx.strokeStyle = isLeader ? "rgba(242, 169, 59, 0.2)" : "rgba(62, 232, 255, 0.05)";
      raceCtx.lineWidth = (isLeader ? 1.4 : 0.85) * dpr;
      raceCtx.stroke();

      // Active tail up to clampedT
      let cur = proj(pts[0][1], pts[0][2], isIso ? pts[0][3] || 0 : wMin);
      let curGround = proj(pts[0][1], pts[0][2], wMin);
      raceCtx.beginPath();
      raceCtx.moveTo(cur.x, cur.y);
      for (let i = 1; i < pts.length; i++) {
        const [t1, u1, v1, w1 = 0] = pts[i];
        if (t1 <= clampedT) {
          cur = proj(u1, v1, isIso ? w1 : wMin);
          curGround = proj(u1, v1, wMin);
          raceCtx.lineTo(cur.x, cur.y);
        } else {
          const [t0, u0, v0, w0 = 0] = pts[i - 1];
          const f = Math.max(0, Math.min(1, (clampedT - t0) / Math.max(0.001, t1 - t0)));
          const iu = u0 + (u1 - u0) * f;
          const iv = v0 + (v1 - v0) * f;
          const iw = w0 + (w1 - w0) * f;
          cur = proj(iu, iv, isIso ? iw : wMin);
          curGround = proj(iu, iv, wMin);
          raceCtx.lineTo(cur.x, cur.y);
          break;
        }
      }
      raceCtx.strokeStyle = isLeader
        ? "rgba(255, 211, 130, 0.98)"
        : isTop5
          ? "rgba(242, 169, 59, 0.48)"
          : "rgba(62, 232, 255, 0.26)";
      raceCtx.lineWidth = (isLeader ? 2.6 : isTop5 ? 1.4 : 0.9) * dpr;
      raceCtx.stroke();

      // Altitude drop-line for top 5 in 3D Elevation mode
      if (isIso && isTop5) {
        raceCtx.beginPath();
        raceCtx.moveTo(cur.x, cur.y);
        raceCtx.lineTo(curGround.x, curGround.y);
        raceCtx.strokeStyle = isLeader ? "rgba(242, 169, 59, 0.35)" : "rgba(62, 232, 255, 0.16)";
        raceCtx.lineWidth = 1 * dpr;
        raceCtx.stroke();
      }

      // Runner spark
      raceCtx.beginPath();
      raceCtx.arc(cur.x, cur.y, (isLeader ? 4.2 : isTop5 ? 2.4 : 1.5) * dpr, 0, Math.PI * 2);
      raceCtx.fillStyle = isLeader ? "#fff5d6" : isTop5 ? "#f2a93b" : "#3ee8ff";
      raceCtx.fill();
    }
  }

  /* =========================================================================
   * 6. ACT V — 6-ERA LIVE WEBGL 3D BOT SPECIMEN CHAMBER (UTBotStage)
   * ========================================================================= */
  const ERA_RIG_LABELS = {
    unreal: "1998 · UE1 Vertex Morph",
    ut99:   "1999 · UE1 LODMesh",
    ut2003: "2002 · UE2 Skeletal",
    ut2004: "2004 · UE2 Skeletal",
    ut3:    "2007 · UE3 Modular Armor",
    ut4:    "UE4 · C++ Skeletal",
  };

  const botGlCanvas = $("#botGlCanvas");
  const botRosterEl = $("#botRoster");
  const botAnimGroup = $("#botAnimGroup");
  let botStage = null;
  let featuredBots = [];
  let activeBot = null;

  function renderBotAnimButtons(seqs, activeSeqId) {
    if (!botAnimGroup || !Array.isArray(seqs) || !seqs.length) return;
    const shown = seqs.slice(0, 5);
    botAnimGroup.innerHTML = shown
      .map(
        (s) =>
          `<button type="button" class="seg-btn${s.id === activeSeqId ? " is-active" : ""}" data-bot-anim="${esc(s.id)}">${esc(s.label || s.id)}</button>`
      )
      .join("");
    $$("[data-bot-anim]", botAnimGroup).forEach((b) =>
      b.addEventListener("click", () => {
        if (!botStage) return;
        botStage.setAnimation(b.dataset.botAnim);
        $$("[data-bot-anim]", botAnimGroup).forEach((x) => x.classList.toggle("is-active", x === b));
      })
    );
  }

  if (botGlCanvas && window.UTBotStage) {
    botStage = new window.UTBotStage(botGlCanvas, {
      assetBase: "bots/ut99/",
      initialYaw: -0.38,
      initialPitch: 0.08,
      initialDist: 3.1,
      turntable: !reduceMotion,
      turntableSpeed: 0.36,
      mode: 0,
      onSeqsReady: (seqs, activeId) => renderBotAnimButtons(seqs, activeId),
    });
  }

  function resolveBotAudioUrl(rel) {
    if (!rel) return "";
    if (rel.startsWith("../")) return rel.slice(3); // e.g. ../sounds/ut99/... -> sounds/ut99/...
    if (rel.startsWith("bots/") || rel.startsWith("sounds/")) return rel;
    return "bots/" + rel;
  }

  function selectSpecimen(bot) {
    if (!bot) return;
    activeBot = bot;
    const col = bot.accent || "#f4b740";
    if (botStage) botStage.loadBot(bot, "bots/" + bot.assetBase);

    if ($("#botMeshTag")) $("#botMeshTag").textContent = `${String(bot.eraLabel || "UT99").toUpperCase()} // ${String(bot.mesh || "3D").toUpperCase()}`;
    if ($("#botPortrait")) {
      $("#botPortrait").src = "bots/" + bot.portraitImg;
      $("#botPortrait").alt = `${bot.name} portrait`;
    }
    if ($("#botFaction")) $("#botFaction").textContent = `${String(bot.team || bot.eraLabel || "").toUpperCase()} · ${String(bot.classification || "").toUpperCase()}`;
    if ($("#botName")) $("#botName").textContent = bot.name;
    if ($("#botBio")) $("#botBio").textContent = bot.bio || "";

    const st = bot._stats || {};
    const acc = Math.round((st.accuracy ?? 0.88) * 100);
    const mob = Math.round((st.mobility ?? st.aggression ?? 0.78) * 100);
    if ($("#botAccVal")) $("#botAccVal").textContent = acc + "%";
    if ($("#botAccBar")) {
      $("#botAccBar").style.width = acc + "%";
      $("#botAccBar").style.background = col;
    }
    if ($("#botStrVal")) $("#botStrVal").textContent = mob + "%";
    if ($("#botStrBar")) $("#botStrBar").style.width = mob + "%";
    if ($("#botFavVal")) $("#botFavVal").textContent = bot._favWeapon || "Adaptive (All)";
    if ($("#botVoiceVal")) $("#botVoiceVal").textContent = ERA_RIG_LABELS[bot.era] || bot.eraLabel;

    if ($("#botInspectRow")) $("#botInspectRow").style.setProperty("--spec-col", col);
    if ($("#botEraPill")) $("#botEraPill").textContent = `${bot.year} · ${bot.eraLabel}`;
    if ($("#botInspectLink")) {
      $("#botInspectLink").href = "bots/" + bot.href;
      $("#botInspectLink").textContent = `Inspect ${bot.name} in ${bot.eraLabel} 3D Studio →`;
    }

    $$(".roster-chip", botRosterEl || document).forEach((c) => c.classList.toggle("is-active", c.dataset.botKey === `${bot.era}:${bot.id}`));
  }

  fetch("bots/data/hub-index.json?v=2")
    .then((r) => (r.ok ? r.json() : null))
    .then((hub) => {
      if (!hub || !Array.isArray(hub.heroRoster)) return;
      const botLookup = new Map((hub.bots || []).map((b) => [`${b.era}:${b.id}`, b]));
      featuredBots = hub.heroRoster.map((h) => {
        const meta = botLookup.get(`${h.era}:${h.id}`) || {};
        return {
          ...h,
          _stats: meta.stats || {},
          _favWeapon: meta.favWeapon || "Adaptive (All)",
        };
      });

      if (botRosterEl) {
        botRosterEl.innerHTML = featuredBots
          .map(
            (b) => `
            <button type="button" class="roster-chip" data-bot-key="${esc(b.era + ":" + b.id)}" style="--chip-col:${esc(b.accent || "#f4b740")}">
              <img src="bots/${esc(b.portraitImg)}" alt="" width="28" height="28" loading="lazy">
              <div style="min-width:0;">
                <b>${esc(b.name)}</b>
                <span><em class="rc-era" style="font-style:normal">${esc(b.era === "unreal" ? "1998" : b.eraLabel)}</em> · ${esc(b.team || "")}</span>
              </div>
            </button>`
          )
          .join("");
        $$(".roster-chip", botRosterEl).forEach((btn) => {
          btn.addEventListener("click", () => {
            const found = featuredBots.find((b) => `${b.era}:${b.id}` === btn.dataset.botKey);
            if (found) selectSpecimen(found);
          });
        });
      }
      // Start on UT99 Xan (index 1) for instant classic recognition, with all 6 eras 1 click away!
      selectSpecimen(featuredBots[1] || featuredBots[0]);
    })
    .catch(() => {});

  $$("[data-bot-mode]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!botStage) return;
      botStage.setMode(Number(b.dataset.botMode));
      $$("[data-bot-mode]").forEach((x) => x.classList.toggle("is-active", x === b));
    })
  );
  const btnBotFace = $("#btnBotFace");
  if (btnBotFace) btnBotFace.addEventListener("click", () => botStage && botStage.focusFace(true));
  const btnBotReset = $("#btnBotReset");
  if (btnBotReset) {
    btnBotReset.addEventListener("click", () => {
      if (!botStage) return;
      botStage.turntable = !reduceMotion;
      botStage.resetCamera(true);
    });
  }
  const btnBotVoice = $("#btnBotVoice");
  if (btnBotVoice) {
    btnBotVoice.addEventListener("click", () => {
      if (!activeBot) return;
      const sv = activeBot.sampleVoice;
      if (sv && sv.audio) {
        const src = resolveBotAudioUrl(sv.audio);
        try {
          const a = new Audio(src);
          a.volume = 0.82;
          a.play().catch(() => {});
        } catch { /* ignore */ }
        // Play Taunt/Attack animation if available on current rig
        if (botStage && botStage.mesh && botStage.mesh.seqs) {
          const tauntSeq = botStage.mesh.seqs.find((s) => /taunt|threat|victory|attack/i.test(`${s.id} ${s.label || ""}`));
          if (tauntSeq) botStage.setAnimation(tauntSeq.id);
        }
        showToast(`${activeBot.name.toUpperCase()} (${activeBot.eraLabel}): "${sv.text || sv.label}"`);
      } else {
        playSfx("godlike");
      }
    });
  }

  /* =========================================================================
   * 7. ACT VI — VERIFIED DISCORD NETWORK (REAL servers.json + ICONS)
   * ========================================================================= */
  const discordGrid = $("#discordGrid");
  fetch("discords/data/servers.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !Array.isArray(d.servers)) return;
      const totalMembers = d.servers.reduce((acc, s) => acc + (Number(s.members) || 0), 0);
      const totalOnline = d.servers.reduce((acc, s) => acc + (Number(s.online) || 0), 0);
      if ($("#discServerCount")) $("#discServerCount").textContent = String(d.servers.length);
      if ($("#discMemberCount")) $("#discMemberCount").textContent = totalMembers.toLocaleString("en-US");
      if ($("#discOnlineCount")) $("#discOnlineCount").textContent = totalOnline.toLocaleString("en-US");

      if (discordGrid) {
        const top8 = d.servers.slice(0, 8);
        discordGrid.innerHTML = top8
          .map((s) => {
            const slug = encodeURIComponent(s.slug || "");
            const modes = (s.modes || []).slice(0, 3).map((m) => `<span>${esc(m)}</span>`).join("");
            const iconSrc = s.icon ? `discords/${esc(s.icon)}` : "assets/img/logo-96.png";
            return `
              <a class="discord-card" href="discords/#${slug}">
                <div class="discord-card-top">
                  <img class="discord-icon" src="${iconSrc}" alt="" width="34" height="34" loading="lazy">
                  <div style="min-width:0;">
                    <div class="discord-name">${esc(s.name)}</div>
                    <div class="discord-counts"><i aria-hidden="true"></i>${(s.online || 0).toLocaleString("en-US")} online · ${(s.members || 0).toLocaleString("en-US")}</div>
                  </div>
                </div>
                <div class="discord-modes">${modes}</div>
              </a>`;
          })
          .join("");
      }
    })
    .catch(() => {});

  /* =========================================================================
   * 8. UT99 CONSOLE COMMANDS + DEMO CHIPS + KONAMI + TRIPLE-CLICK EASTER EGGS
   * ========================================================================= */
  window.addEventListener("ut-console-cmd", (e) => {
    const cmd = (e.detail && e.detail.cmd) || "";
    if (!cmd) return;

    const slomoMatch = /^slomo\s+([0-9.]+)$/.exec(cmd);
    if (slomoMatch) {
      const val = Math.max(0.05, Math.min(4.0, parseFloat(slomoMatch[1])));
      if (!Number.isNaN(val)) {
        slomo = val;
        if (botStage) botStage.speed = val;
        showToast(val < 0.6 ? `SLOMO ${val} · BULLET TIME ENGAGED` : `GAME SPEED · ${val}×`);
        e.preventDefault();
        return;
      }
    }

    const playMatch = /^play\s+([a-z0-9_-]+)$/.exec(cmd);
    if (playMatch) {
      const q = playMatch[1];
      const idx = tracks.findIndex((t) => t.id.includes(q) || t.title.toLowerCase().includes(q));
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

    const openMatch = /^open\s+(.+)$/.exec(cmd);
    if (openMatch) {
      const q = openMatch[1].trim();
      const mapAlias = {
        "ctf-face": "ctf-face",
        face: "ctf-face",
        "dm-deck16": "dm-deck16-2",
        deck16: "dm-deck16-2",
        "dm-morpheus": "dm-morpheus",
        morpheus: "dm-morpheus",
        "ctf-w00t": "ctf-w00tabulousfixed",
        w00t: "ctf-w00tabulousfixed",
        "ctf-lavagiant": "ctf-lavagiant",
        lavagiant: "ctf-lavagiant",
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

  // Footer clickable console command chips
  $$("[data-run-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.runCmd;
      if (window.BustacellPortalNav?.runConsoleCommand) {
        window.BustacellPortalNav.runConsoleCommand(cmd);
      } else {
        window.dispatchEvent(new CustomEvent("ut-console-cmd", { detail: { raw: cmd, cmd }, cancelable: true }));
      }
    });
  });

  // Konami Code Easter Egg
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
   * 9. UNIFIED GPU-GATED ANIMATION LOOP
   * ========================================================================= */
  let lastT = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { lastT = now; return; }
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const sec = now * 0.001;

    // 1. Live WebGL 3D Hero Monument + Z-Slice Cutaway + 3D Actor HUD
    if (viewer3d && heroCanvasLayer) {
      const rect = heroCanvasLayer.getBoundingClientRect();
      if (rect.bottom > 0 && rect.width > 0 && rect.height > 0) {
        // Subtle scroll-linked camera tilt as visitor descends
        if (!dragging3d && !reduceMotion) {
          const scrollFrac = Math.max(0, Math.min(1, window.scrollY / Math.max(1, rect.height)));
          viewer3d.pitch = Math.min(1.35, basePitch + scrollFrac * 0.42);
        }
        viewer3d.stepCamera(dt * slomo, dragging3d);

        // Compute real Z-slice plane from activeDetail.bounds
        let clipMaxZ = null;
        if (slicePct < 99 && activeDetail?.bounds?.length >= 6) {
          const zMin = activeDetail.bounds[2];
          const zMax = activeDetail.bounds[5];
          clipMaxZ = zMin + ((slicePct / 100) * (zMax - zMin));
        }

        viewer3d.render(rect.width, rect.height, sec * slomo, { showPaths, clipMaxZ });
        drawHeroHud(rect.width, rect.height, sec);
      }
    }

    // 2. Act IV — 50 Caps Live Telemetry Canvas
    if (raceCanvas) {
      const rRect = raceCanvas.getBoundingClientRect();
      if (rRect.bottom > 0 && rRect.top < window.innerHeight) {
        drawRaceCanvas(dt);
      }
    }

    // 3. Act VI — Sonic Observatory FFT + Oscilloscope Canvas
    if (fftCanvas) {
      const fRect = fftCanvas.getBoundingClientRect();
      if (fRect.bottom > 0 && fRect.top < window.innerHeight) {
        drawSonicCanvas(sec, dt);
      }
    }
  }
  requestAnimationFrame(frame);
})();
