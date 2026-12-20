/* bustacell.github.io — Zero-Scroll Six-Era Gateway Engine
 * Ambient interactive 3D Unreal arena backdrop that smoothly morphs as you hover/focus each era,
 * plus cached release version tags (zero api.github.com calls).
 */
(() => {
  "use strict";

  const ERAS = window.BUSTACELL_ERAS || [];
  const ERA_MAP = window.BUSTACELL_ERA_MAP || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
        const skillEl = $(`[data-era-skills="${era.id}"]`);
        if (skillEl && entry.skillsSummary) {
          skillEl.textContent = entry.skillsSummary;
        }
      }
    })
    .catch(() => {});

  /* =========================================================================
   * 2. AMBIENT LIVE WEBGL 3D ARENA BACKDROP (MORPHS ON ERA HOVER/FOCUS)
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

  let viewer3d = null;
  let activeEraId = "ut99";
  let loadSeq = 0;
  let swapTimer = null;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;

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
    if (!era || !viewer3d) return;
    const seq = ++loadSeq;
    activeEraId = eraId;
    setActiveVisual(eraId);

    const hm = era.heroMap;
    if (stageEl) stageEl.classList.add("is-swapping");

    const detail = await fetchMapDetail(era.id, hm.id);
    if (seq !== loadSeq) return;

    const ok = await viewer3d.loadMap(
      hm.id,
      `map-atlas/${era.id}/data/m3d/${hm.id}.m3d.gz`,
      detail
    );
    if (seq !== loadSeq) return;

    if (ok) {
      viewer3d.style = hm.style ?? 1;
      viewer3d.showRoofs = false;
      viewer3d.autoOrbit = !reduceMotion;
      viewer3d.pitch = hm.pitch ?? 0.38;
      viewer3d.yaw = hm.yaw ?? 0.58;
      viewer3d.dist = (hm.dist ?? 1.6) * 0.92;
      viewer3d.target = [0, 0.04, 0];
    }
    if (stageEl) stageEl.classList.remove("is-swapping");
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

  if (heroGlCanvas && window.UTMap3DViewer) {
    try {
      viewer3d = new window.UTMap3DViewer(heroGlCanvas);
      loadEraArena("ut99");

      if (stageEl) {
        stageEl.addEventListener("pointerdown", (e) => {
          dragging = true;
          dragX = e.clientX;
          dragY = e.clientY;
          stageEl.setPointerCapture(e.pointerId);
        });
        stageEl.addEventListener("pointermove", (e) => {
          if (!dragging || !viewer3d) return;
          viewer3d.orbit(e.clientX - dragX, e.clientY - dragY);
          dragX = e.clientX;
          dragY = e.clientY;
        });
        const stopDrag = () => {
          dragging = false;
        };
        stageEl.addEventListener("pointerup", stopDrag);
        stageEl.addEventListener("pointercancel", stopDrag);
      }

      let lastT = performance.now();
      (function tick(now) {
        requestAnimationFrame(tick);
        if (document.hidden) {
          lastT = now;
          return;
        }
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        if (viewer3d && stageEl) {
          const rect = stageEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            viewer3d.stepCamera(dt, dragging);
            viewer3d.render(rect.width, rect.height, now * 0.001, { showPaths: false });
          }
        }
      })(performance.now());
    } catch {
      // WebGL fallback: ambient CSS glow still works cleanly
    }
  }
})();
