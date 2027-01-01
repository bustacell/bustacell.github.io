/* bustacell.github.io — Six-Era Gateway Engine
 * Ambient interactive 3D Unreal arena backdrop that smoothly morphs as you hover/focus each era,
 * plus cached release version tags (zero api.github.com calls).
 */
(() => {
  "use strict";

  const ERAS = window.BUSTACELL_ERAS || [];
  const ERA_MAP = window.BUSTACELL_ERA_MAP || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* =========================================================================
   * 1. POPULATE LATEST RELEASE VERSIONS FROM CACHED data/releases.json
   * ========================================================================= */
  fetch("data/releases.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data || !data.repos) return;
      for (const era of ERAS) {
        const entry = data.repos[era.id];
        if (!entry) continue;
        const latest =
          (entry.releases || [])
            .filter((r) => !r.draft && !r.prerelease)
            .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))[0] ||
          (entry.releases || [])[0];
        if (!latest) continue;
        const el = $(`[data-era-ver="${era.id}"]`);
        if (el) el.textContent = latest.tag_name;
      }
    })
    .catch(() => {});

  /* =========================================================================
   * 2. AMBIENT LIVE WEBGL 3D ARENA BACKDROP (MORPHS ON ERA HOVER/FOCUS)
   *    Render loop, drag, pause and light mode live in createBustacellStage() (era-data.js).
   * ========================================================================= */
  const heroGlCanvas = $("#heroGlCanvas");
  const stageEl = $("#heroCanvasLayer");
  const liveArenaEl = $("#gwLiveArena");
  const cards = $$("[data-gw-era]");

  const detailCache = new Map();
  async function fetchMapDetail(eraId, mapId) {
    const key = `${eraId}:${mapId}`;
    if (detailCache.has(key)) return detailCache.get(key);
    try {
      const res = await fetch(`map-atlas/${eraId}/data/maps/${mapId}.json`);
      if (!res.ok) return null;
      const json = await res.json();
      detailCache.set(key, json);
      return json;
    } catch {
      return null;
    }
  }

  let stage = null;
  let activeEraId = "ut99";
  let loadSeq = 0;
  let swapTimer = null;

  function setActiveVisual(eraId) {
    const era = ERA_MAP[eraId];
    if (!era) return;
    document.documentElement.style.setProperty("--active-era", era.accent);
    document.documentElement.style.setProperty("--active-rgb", era.accentRgb);
    cards.forEach((c) => c.classList.toggle("is-active", c.dataset.gwEra === eraId));
    if (liveArenaEl) {
      liveArenaEl.textContent = `${era.name} · ${era.heroMap.name}`;
    }
  }

  async function loadEraArena(eraId) {
    const era = ERA_MAP[eraId];
    if (!era || !stage?.available) return;
    const seq = ++loadSeq;
    activeEraId = eraId;
    setActiveVisual(eraId);

    const hm = era.heroMap;
    stage.setNote("");
    stageEl.classList.add("is-swapping");

    const detail = await fetchMapDetail(era.id, hm.id);
    if (seq !== loadSeq) return;

    const ok = await stage.load(hm.id, `map-atlas/${era.id}/data/m3d/${hm.id}.m3d.gz`, detail, {
      style: hm.style ?? 1,
      showRoofs: false,
      pitch: hm.pitch ?? 0.38,
      yaw: hm.yaw ?? 0.58,
      dist: (hm.dist ?? 1.6) * 0.92,
      target: [0, 0.04, 0],
    });
    if (seq !== loadSeq) return;
    if (!ok) stage.setNote(`${hm.name} did not load`);
    stageEl.classList.remove("is-swapping");
  }

  function scheduleEraMorph(eraId) {
    if (!ERA_MAP[eraId]) return;
    clearTimeout(swapTimer);
    swapTimer = null;
    setActiveVisual(eraId);
    if (eraId === activeEraId) return;
    swapTimer = setTimeout(() => {
      swapTimer = null;
      loadEraArena(eraId);
    }, 140);
  }

  cards.forEach((card) => {
    const eraId = card.dataset.gwEra;
    card.addEventListener("pointerenter", () => scheduleEraMorph(eraId));
    card.addEventListener("focus", () => scheduleEraMorph(eraId));
  });

  if (heroGlCanvas && stageEl && window.createBustacellStage) {
    stage = window.createBustacellStage({
      canvas: heroGlCanvas,
      stageEl,
      controlsEl: $("#stage3dControls"),
      // Without WebGL the CSS glow stays; only the "drag to orbit" hint goes
      onUnavailable: () => $(".gw-live-hint")?.remove(),
    });
    loadEraArena("ut99");
  }
})();
