/* bustacell.github.io — Six-Era Architectural Exhibition Engine
 * 100% Real Unreal Assets & Live Data across ALL 6 ERAS:
 *  - Act I:   Full-bleed 6-Era WebGL 3D .m3d.gz Monument + Z-Slice Cutaway + 3D Actor HUD
 *  - Act II:  Unified 6-Era Workbench (AI Toolkit Switchboard + Archival Blueprint Plate w/ Transparent PNG)
 *  - Act III: Screening Room (Real AI-Directed Unreal Films)
 *  - Act IV:  Verified UT99 Discord Constellation + Sister Observatory + UT99 Console (~ / ⌘K)
 */
(() => {
  "use strict";

  const ERAS = window.BUSTACELL_ERAS || [];
  const ERA_MAP = window.BUSTACELL_ERA_MAP || {};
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
      { threshold: 0.06, rootMargin: "0px 0px -30px 0px" }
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

  /* =========================================================================
   * SHARED MAP DETAIL CACHE + TRANSPARENT PNG EXPORTER
   * ========================================================================= */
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

  function makeSvgTransparent(svgText) {
    const vbMatch = svgText.match(/viewBox="0\s+0\s+([0-9.]+)\s+([0-9.]+)"/i);
    const vw = vbMatch ? parseFloat(vbMatch[1]) : 4096;
    const vh = vbMatch ? parseFloat(vbMatch[2]) : 2304;
    const sc = vw / 4096;
    let out = svgText.replace(/<rect\b[^>]*width="100%"[^>]*height="100%"[^>]*\/?>/i, "");
    out = out.replace(/<(?:path|polyline|line)\b[^>]*stroke="#182234"[^>]*\/>/gi, "");
    out = out.replace(
      /fill="#1e2c42"\s+stroke="#3c4e68"([^>]*?)opacity="0\.550"/gi,
      'fill="#151f2f" stroke="#253144"$1opacity="1.000"'
    );
    const divRe = /<(?:path|polyline)\b[^>]*stroke="#3c4a62"[^>]*\/>/i;
    const divMatch = out.match(divRe);
    if (divMatch) {
      const clipW = (3084 * sc).toFixed(1);
      const cardX = (3136 * sc).toFixed(1);
      const cardY = (92 * sc).toFixed(1);
      const cardW = (880 * sc).toFixed(1);
      const cardH = (2120 * sc).toFixed(1);
      const cardR = (28 * sc).toFixed(1);
      const sw = (2.6 * sc).toFixed(2);
      const legendCard = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${cardR}" ry="${cardR}" fill="#090e18" stroke="#3c4a62" stroke-width="${sw}"/>`;
      const defsTag = `<defs><clipPath id="atlasPlanClip"><rect x="0" y="0" width="${clipW}" height="${vh}"/></clipPath></defs>`;
      const openM = out.match(/<g\b[^>]*>/i);
      if (openM && openM.index < divMatch.index) {
        const beforeOpen = out.slice(0, openM.index);
        const openTag = openM[0];
        const planBody = out.slice(openM.index + openTag.length, divMatch.index);
        const legendBody = out.slice(divMatch.index + divMatch[0].length);
        out = `${beforeOpen}${defsTag}${openTag}<g clip-path="url(#atlasPlanClip)">${planBody}</g>${legendCard}${legendBody}`;
      } else {
        const svgOpenM = out.match(/<svg\b[^>]*>/i);
        if (svgOpenM && svgOpenM.index + svgOpenM[0].length < divMatch.index) {
          const splitAt = svgOpenM.index + svgOpenM[0].length;
          out = `${out.slice(0, splitAt)}${defsTag}<g clip-path="url(#atlasPlanClip)">${out.slice(splitAt, divMatch.index)}</g>${legendCard}${out.slice(divMatch.index + divMatch[0].length)}`;
        } else {
          out = out.replace(divRe, legendCard);
        }
      }
    }
    return out;
  }

  async function downloadTransparentPng(svgUrl, fileName, btnEl) {
    const orig = btnEl ? btnEl.textContent : "";
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Rendering…"; }
    try {
      const res = await fetch(svgUrl);
      const raw = await res.text();
      const srcSvg = makeSvgTransparent(raw);
      const vbMatch = srcSvg.match(/viewBox="0\s+0\s+([0-9.]+)\s+([0-9.]+)"/i);
      const aspect = vbMatch ? parseFloat(vbMatch[2]) / parseFloat(vbMatch[1]) : 9 / 16;
      const width = 2048;
      const height = Math.round(width * aspect);
      const blob = new Blob([srcSvg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      try {
        const img = await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => reject(new Error("SVG decode failed"));
          im.src = url;
        });
        const off = document.createElement("canvas");
        off.width = width;
        off.height = height;
        const octx = off.getContext("2d");
        octx.clearRect(0, 0, width, height);
        octx.drawImage(img, 0, 0, width, height);
        const pngBlob = await new Promise((r) => off.toBlob(r, "image/png"));
        const dlUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement("a");
        a.href = dlUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
        showToast("EXPORTED TRANSPARENT PNG · " + fileName);
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Transparent PNG export failed:", err);
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
    }
  }

  /* =========================================================================
   * 1. CACHED GITHUB RELEASES FOR ALL 6 ERAS (ZERO api.github.com CALLS)
   * ========================================================================= */
  const releaseByEra = {};
  fetch("data/releases.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data || !data.repos) return;
      for (const era of ERAS) {
        const entry = data.repos[era.id];
        if (!entry) continue;
        const latest = (entry.releases || [])
          .filter((r) => !r.draft && !r.prerelease)
          .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))[0] || (entry.releases || [])[0];
        if (!latest) continue;
        const zip = (latest.assets || []).find((a) => a.name.endsWith(".zip"));
        releaseByEra[era.id] = {
          tag: latest.tag_name,
          zipUrl: zip ? zip.browser_download_url : `https://github.com/${era.repo}/releases/latest`,
        };
        const dockVer = $(`[data-dock-ver="${era.id}"]`);
        if (dockVer) dockVer.textContent = latest.tag_name;
      }
      if (releaseByEra.ut99 && $("#heroToolkitVer")) {
        $("#heroToolkitVer").textContent = releaseByEra.ut99.tag;
      }
      // Refresh active workbench tag & ZIP link
      applyWorkbenchRelease(activeWbEraId);
    })
    .catch(() => {});

  function applyWorkbenchRelease(eraId) {
    const era = ERA_MAP[eraId];
    if (!era) return;
    const rel = releaseByEra[eraId];
    const tag = rel ? rel.tag : era.fallbackTag;
    const zipUrl = rel ? rel.zipUrl : `https://github.com/${era.repo}/releases/latest`;
    if ($("#wbVerTag")) $("#wbVerTag").textContent = tag;
    if ($("#wbZipLink")) $("#wbZipLink").href = zipUrl;
    if ($("#tkReleaseMeta")) $("#tkReleaseMeta").textContent = `Latest ${tag} · MIT Open Source · 0 game files shipped`;
  }

  /* =========================================================================
   * 2. ACT I — 6-ERA FULL-BLEED LIVE WEBGL 3D MONUMENT + Z-SLICE + ACTOR HUD
   * ========================================================================= */
  const heroGlCanvas = $("#heroGlCanvas");
  const heroHudCanvas = $("#heroHudCanvas");
  const heroHudCtx = heroHudCanvas ? heroHudCanvas.getContext("2d") : null;
  const heroCanvasLayer = $("#heroCanvasLayer");
  const stageMapName = $("#stageMapName");
  const stageMapSub = $("#stageMapSub");
  const stageEraLink = $("#stageEraLink");
  const heroStampText = $("#heroStampText");
  const sliceSlider = $("#heroSliceSlider");
  const sliceReadout = $("#sliceReadout");
  const telEra = $("#telEra");
  const telArena = $("#telArena");
  const telYaw = $("#telYaw");
  const telPitch = $("#telPitch");
  const telSlice = $("#telSlice");

  let viewer3d = null;
  let activeHeroEraId = "ut99";
  let activeHeroMapId = "ctf-face";
  let activeDetail = null;
  let activeLandmarks = [];
  let showPaths = false;
  let slicePct = 100;
  let basePitch = 0.34;
  let dragging3d = false;
  let dragX = 0;
  let dragY = 0;

  function pickLandmarks(detail) {
    if (!detail || !Array.isArray(detail.things)) return [];
    const wanted = [];
    const seen = new Set();
    const priority = [
      { test: (t) => /FlagBase/i.test(t.cls || ""), label: (t) => (t.tm === 0 ? "RED FLAG" : "BLUE FLAG"), color: (t) => (t.tm === 0 ? "#ff4336" : "#3ee8ff") },
      { test: (t) => /PowerCore|PowerNode/i.test(t.cls || ""), label: () => "POWER NODE", color: () => "#38b6ff" },
      { test: (t) => /WarheadLauncher|Redeemer/i.test(t.cls || ""), label: () => "REDEEMER", color: () => "#f2a93b" },
      { test: (t) => /ShieldBelt|SuperShield/i.test(t.cls || ""), label: () => "SHIELD BELT", color: () => "#f2a93b" },
      { test: (t) => /UDamage/i.test(t.cls || ""), label: () => "DAMAGE AMP", color: () => "#c084fc" },
      { test: (t) => /SniperRifle|LightningGun/i.test(t.cls || ""), label: () => "SNIPER NEST", color: () => "#3ee8ff" },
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

  async function loadHeroEra(eraId, customMapId = null) {
    const era = ERA_MAP[eraId] || ERA_MAP.ut99 || ERAS[0];
    if (!era) return;
    const hm = era.heroMap;
    const mapId = customMapId || hm.id;
    const mapMeta = era.featuredMaps.find((m) => m.id === mapId) || { label: hm.name, sub: hm.sub };

    activeHeroEraId = era.id;
    activeHeroMapId = mapId;

    document.documentElement.style.setProperty("--hero-era", era.accent);
    document.documentElement.style.setProperty("--hero-era-rgb", era.accentRgb);

    if (stageMapName) stageMapName.textContent = mapMeta.label || hm.name;
    if (stageMapSub) stageMapSub.textContent = `${era.name} (${era.year}) · ${mapMeta.sub || hm.sub}`;
    if (stageEraLink) stageEraLink.href = `${era.id}/`;
    if (heroStampText) heroStampText.textContent = `EXHIBIT ${era.num} // ${era.name.toUpperCase()} · LIVE ${era.format.toUpperCase()} 3D GEOMETRY`;
    if (telEra) telEra.textContent = era.name.toUpperCase();
    if (telArena) telArena.textContent = (mapMeta.label || mapId).toUpperCase();
    $$("[data-hero-era]").forEach((b) => b.classList.toggle("is-on", b.dataset.heroEra === era.id));

    if (!viewer3d) return;
    const detail = await fetchMapDetail(mapId, era.id);
    if (activeHeroEraId !== era.id || activeHeroMapId !== mapId) return;

    const ok = await viewer3d.loadMap(mapId, `map-atlas/${era.id}/data/m3d/${mapId}.m3d.gz`, detail);
    if (!ok || activeHeroEraId !== era.id || activeHeroMapId !== mapId) return;

    activeDetail = detail;
    activeLandmarks = pickLandmarks(detail);
    viewer3d.style = hm.style;
    viewer3d.showRoofs = false;
    viewer3d.autoOrbit = !reduceMotion;
    viewer3d.pitch = hm.pitch;
    basePitch = hm.pitch;
    viewer3d.yaw = hm.yaw;
    viewer3d.dist = hm.dist;
    viewer3d.target = window.innerWidth > 1060 ? [-0.14, 0.02, 0] : [0, 0.04, 0];
    showPaths = hm.paths;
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

    if (telYaw) {
      const deg = ((Math.round((viewer3d.yaw * 180) / Math.PI) % 360) + 360) % 360;
      telYaw.textContent = String(deg).padStart(3, "0") + "°";
    }
    if (telPitch) {
      const pDeg = Math.round((viewer3d.pitch * 180) / Math.PI);
      telPitch.textContent = (pDeg < 0 ? "-" : "+") + String(Math.abs(pDeg)).padStart(2, "0") + "°";
    }

    // Animated CTF spline arcs when Red & Blue flags exist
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
          heroHudCtx.strokeStyle = arcIdx === 0 ? "rgba(244, 183, 64, 0.52)" : "rgba(62, 232, 255, 0.34)";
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

    const minX = W > 1060 ? W * 0.48 : 16;
    const maxX = W > 1060 ? W - 355 : W - 110;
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
      heroHudCtx.fillStyle = "rgba(5, 7, 11, 0.86)";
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
    loadHeroEra("ut99");

    if (heroCanvasLayer) {
      heroCanvasLayer.addEventListener("pointerdown", (e) => {
        dragging3d = true;
        dragX = e.clientX;
        dragY = e.clientY;
        heroCanvasLayer.setPointerCapture(e.pointerId);
      });
      heroCanvasLayer.addEventListener("pointermove", (e) => {
        if (!dragging3d || !viewer3d) return;
        viewer3d.orbit(e.clientX - dragX, e.clientY - dragY);
        dragX = e.clientX;
        dragY = e.clientY;
        basePitch = viewer3d.pitch;
      });
      const endDrag = () => { dragging3d = false; };
      heroCanvasLayer.addEventListener("pointerup", endDrag);
      heroCanvasLayer.addEventListener("pointercancel", endDrag);
    }

    $$("[data-hero-era]").forEach((b) =>
      b.addEventListener("click", () => {
        const eraId = b.dataset.heroEra;
        loadHeroEra(eraId);
        selectWorkbenchEra(eraId, false);
      })
    );
    $$("[data-hero-style]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!viewer3d) return;
        viewer3d.style = Number(b.dataset.heroStyle);
        syncHeroControls();
      })
    );
    $("#btnHeroPaths")?.addEventListener("click", () => {
      showPaths = !showPaths;
      syncHeroControls();
    });
    sliceSlider?.addEventListener("input", () => {
      slicePct = Number(sliceSlider.value) || 100;
      if (sliceReadout) sliceReadout.textContent = slicePct >= 99 ? "FULL" : `${slicePct}%`;
      if (telSlice) telSlice.textContent = `${slicePct}%`;
    });
  }

  /* =========================================================================
   * 3. ACT II — UNIFIED 6-ERA WORKBENCH (AI TOOLKIT + MAP ATLAS IN ONE VIEW)
   * ========================================================================= */
  const wbModuleLedger = $("#wbModuleLedger");
  const wbHighlights = $("#wbHighlights");
  const wbMonitorVisual = $("#wbMonitorVisual");
  const tkFrameImg = $("#tkFrameImg");
  const tkFrameBadge = $("#tkFrameBadge");
  const tkFrameLink = $("#tkFrameLink");
  const tkTermTitle = $("#tkTermTitle");
  const tkTermOut = $("#tkTermOutput");

  const plateEl = $("#blueprintPlate");
  const plateTabsEl = $("#plateTabs");
  const plateViewport = $("#plateViewport");
  const atlasImg = $("#atlasSvgImg");
  const crossX = $("#plateCrossX");
  const crossY = $("#plateCrossY");
  const coordPill = $("#plateCoordPill");

  let activeWbEraId = "ut99";
  let activePlateDetail = null;
  let activePlateSvgUrl = "";
  let activePlateName = "";
  let tkRun = 0;

  async function selectWorkbenchMod(era, idx) {
    const mod = era.modules[idx] || era.modules[0];
    const runId = ++tkRun;
    $$("[data-tk-mod]", wbModuleLedger).forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });

    if (wbMonitorVisual) {
      if (mod.img) {
        wbMonitorVisual.hidden = false;
        if (tkFrameImg && tkFrameImg.getAttribute("src") !== mod.img) {
          tkFrameImg.style.opacity = "0.25";
          tkFrameImg.src = mod.img;
          tkFrameImg.onload = () => { tkFrameImg.style.opacity = "1"; };
        }
        if (tkFrameBadge) tkFrameBadge.textContent = mod.badge;
        if (tkFrameLink) {
          tkFrameLink.href = mod.watchUrl || `toolkit/${era.id}/`;
          tkFrameLink.textContent = mod.watchText ? `▶ ${mod.watchText}` : `Explore ${era.name} ↗`;
        }
      } else {
        wbMonitorVisual.hidden = true;
      }
    }

    if (tkTermTitle) tkTermTitle.textContent = `SESSION // ${era.name.toUpperCase()} · ${mod.cmd}`;
    if (!tkTermOut) return;
    if (reduceMotion) {
      tkTermOut.innerHTML = mod.lines.map(([k, t]) => `<span class="${k}">${esc(t)}</span>`).join("\n");
      return;
    }
    tkTermOut.innerHTML = "";
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [k, t] of mod.lines) {
      if (runId !== tkRun) return;
      const sp = document.createElement("span");
      sp.className = k;
      tkTermOut.appendChild(sp);
      if (k === "u") {
        for (let c = 0; c < t.length; c++) {
          if (runId !== tkRun) return;
          sp.textContent = t.slice(0, c + 1);
          await wait(12);
        }
        await wait(150);
      } else {
        sp.textContent = t;
        await wait(200);
      }
      tkTermOut.appendChild(document.createTextNode("\n"));
    }
  }

  async function loadAtlasPlate(mapId, eraId) {
    const era = ERA_MAP[eraId] || ERA_MAP.ut99;
    $$("[data-atlas-map]", plateTabsEl).forEach((b) =>
      b.classList.toggle("is-active", b.dataset.atlasMap === mapId)
    );
    const detail = await fetchMapDetail(mapId, era.id);
    if (!detail || activeWbEraId !== era.id) return;
    activePlateDetail = detail;

    const svgFile = detail.svgs?.[0]?.file || `svg/${mapId}/all.svg`;
    activePlateSvgUrl = `map-atlas/${era.id}/${svgFile}`;
    activePlateName = `${detail.name || mapId}_transparent.png`;

    if (atlasImg) {
      atlasImg.style.opacity = "0.2";
      atlasImg.src = activePlateSvgUrl;
      atlasImg.onload = () => { atlasImg.style.opacity = "1"; };
      atlasImg.alt = `Extracted architectural vector floor plan of ${detail.name || mapId}`;
    }

    const mapIdx = Math.max(0, era.featuredMaps.findIndex((m) => m.id === mapId));
    const num = String(mapIdx + 1).padStart(2, "0");
    if ($("#atlasCode")) $("#atlasCode").textContent = `PLATE ${num} // ${era.name.toUpperCase()} · ${(detail.name || mapId).toUpperCase()}`;
    if ($("#atlasAuthor")) $("#atlasAuthor").textContent = `${detail.author || "Epic Games"} · Players ${detail.players || "—"}`;
    if ($("#specDims") && Array.isArray(detail.dims)) {
      $("#specDims").textContent = detail.dims.map((n) => Math.round(n).toLocaleString("en-US")).join(" × ") + " " + era.unit;
    }
    if ($("#specArea")) $("#specArea").textContent = detail.areaM2 ? `${Math.round(detail.areaM2).toLocaleString("en-US")} m²` : "—";
    if ($("#specThings")) $("#specThings").textContent = `${(detail.things || []).length} Actors`;
    if ($("#specNav")) {
      if (era.id === "ut4" && detail.utPathLinks) {
        $("#specNav").textContent = `${detail.navPolys || 0} Polys · ${Number(detail.utPathLinks).toLocaleString("en-US")} UTPath`;
      } else {
        $("#specNav").textContent = `${detail.nav?.nodes?.length || 0} Nodes · ${detail.nav?.edges?.length || 0} Edges`;
      }
    }
    if ($("#specSongLabel")) $("#specSongLabel").textContent = era.id === "ut4" ? "ARCHIVE TIER" : "SOUNDTRACK";
    if ($("#specSong")) $("#specSong").textContent = detail.song || detail.edition || "—";
    if ($("#specModes")) $("#specModes").textContent = era.modesSummary;
    if ($("#specInspectLink")) $("#specInspectLink").href = `map-atlas/${era.id}/#map=${encodeURIComponent(mapId)}`;
    if ($("#specEraAtlasLink")) {
      $("#specEraAtlasLink").href = `map-atlas/${era.id}/`;
      $("#specEraAtlasLink").textContent = `All ${era.mapCount} Maps →`;
    }
    if ($("#btnHomeRawSvg")) {
      $("#btnHomeRawSvg").href = activePlateSvgUrl;
      $("#btnHomeRawSvg").download = `${detail.name || mapId}.svg`;
    }
  }

  function selectWorkbenchEra(eraId, syncHero = true) {
    const era = ERA_MAP[eraId] || ERA_MAP.ut99 || ERAS[0];
    if (!era) return;
    activeWbEraId = era.id;

    // Shift section chromatic identity
    document.documentElement.style.setProperty("--era", era.accent);
    document.documentElement.style.setProperty("--era-rgb", era.accentRgb);
    document.documentElement.style.setProperty("--era-ink", era.ink);

    $$("[data-wb-era]").forEach((b) => {
      const on = b.dataset.wbEra === era.id;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });

    if ($("#wbKicker")) $("#wbKicker").textContent = `ERA ${era.num} OF 06 · ${era.year} · ${era.engine} (${era.format.toUpperCase()}) · MIT OPEN SOURCE`;
    if ($("#wbTitle")) $("#wbTitle").textContent = era.fullName;
    if ($("#wbTagline")) $("#wbTagline").textContent = era.tagline;
    if ($("#wbHubLink")) {
      $("#wbHubLink").href = `${era.id}/`;
      $("#wbHubLink").textContent = `Open ${era.name} Era Hub →`;
    }
    if ($("#wbToolkitLink")) $("#wbToolkitLink").href = `toolkit/${era.id}/`;
    if ($("#wbWingTkLink")) $("#wbWingTkLink").href = `toolkit/${era.id}/`;
    if ($("#wbAtlasLink")) {
      $("#wbAtlasLink").href = `map-atlas/${era.id}/`;
      $("#wbAtlasLink").textContent = `${era.mapCount}-Map Atlas →`;
    }
    applyWorkbenchRelease(era.id);

    // Populate Left Wing Module Switchboard
    if (wbModuleLedger) {
      wbModuleLedger.innerHTML = era.modules
        .map(
          (m, i) => `
          <button type="button" class="module-row${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0 ? "true" : "false"}" data-tk-mod="${i}">
            <span class="mod-no">0${i + 1}</span>
            <span class="mod-copy">
              <span class="mod-title">${esc(m.title)}</span>
              <span class="mod-desc">${esc(m.desc)}</span>
            </span>
            <code class="mod-cmd">${esc(m.cmd)}</code>
          </button>`
        )
        .join("");
      $$("[data-tk-mod]", wbModuleLedger).forEach((b) =>
        b.addEventListener("click", () => selectWorkbenchMod(era, Number(b.dataset.tkMod)))
      );
      selectWorkbenchMod(era, 0);
    }

    if (wbHighlights) {
      wbHighlights.innerHTML = era.highlights.map((h) => `<li>${esc(h)}</li>`).join("");
    }

    // Populate Right Wing Featured Map Tabs
    if (plateTabsEl) {
      plateTabsEl.innerHTML = era.featuredMaps
        .slice(0, 5)
        .map(
          (m, i) => `<button type="button" class="plate-tab${i === 0 ? " is-active" : ""}" data-atlas-map="${esc(m.id)}">${esc(m.label)}</button>`
        )
        .join("");
      $$("[data-atlas-map]", plateTabsEl).forEach((b) =>
        b.addEventListener("click", () => loadAtlasPlate(b.dataset.atlasMap, era.id))
      );
      loadAtlasPlate(era.featuredMaps[0].id, era.id);
    }

    if (syncHero && activeHeroEraId !== era.id) {
      loadHeroEra(era.id);
    }
  }

  $$("[data-wb-era]").forEach((b) =>
    b.addEventListener("click", () => selectWorkbenchEra(b.dataset.wbEra, true))
  );

  // Keyboard navigation on Era Dock
  $("#eraDock")?.addEventListener("keydown", (e) => {
    const idx = ERAS.findIndex((x) => x.id === activeWbEraId);
    if (idx < 0) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = ERAS[(idx + 1) % ERAS.length];
      selectWorkbenchEra(next.id, true);
      $(`[data-wb-era="${next.id}"]`)?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = ERAS[(idx - 1 + ERAS.length) % ERAS.length];
      selectWorkbenchEra(prev.id, true);
      $(`[data-wb-era="${prev.id}"]`)?.focus();
    }
  });

  $$("[data-plate-finish]").forEach((b) =>
    b.addEventListener("click", () => {
      if (plateEl) plateEl.dataset.finish = b.dataset.plateFinish;
      $$("[data-plate-finish]").forEach((x) => x.classList.toggle("is-active", x === b));
    })
  );

  $("#btnHomeTransPng")?.addEventListener("click", (e) => {
    if (activePlateSvgUrl) downloadTransparentPng(activePlateSvgUrl, activePlateName, e.currentTarget);
  });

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
        const era = ERA_MAP[activeWbEraId] || ERA_MAP.ut99;
        const b = activePlateDetail?.bounds || [-2500, -2500, -500, 2500, 2500, 1000];
        const ux = Math.round(b[0] + (x / Math.max(1, r.width)) * (b[3] - b[0]));
        const uy = Math.round(b[1] + (y / Math.max(1, r.height)) * (b[4] - b[1]));
        coordPill.textContent = `X ${ux >= 0 ? "+" : ""}${ux} ${era.unit} · Y ${uy >= 0 ? "+" : ""}${uy} ${era.unit}`;
      }
    });
  }

  // Initialize Unified Workbench with flagship UT99 (without re-triggering hero load)
  selectWorkbenchEra("ut99", false);

  /* =========================================================================
   * 4. ACT IV — VERIFIED DISCORD NETWORK (REAL servers.json + ICONS)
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
   * 5. UT99 CONSOLE COMMANDS + DEMO CHIPS + KONAMI + TRIPLE-CLICK EASTER EGGS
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

    if (cmd === "god" || cmd === "iamtheone") {
      const on = document.body.classList.toggle("is-godmode");
      showToast(on ? "GODLIKE MODE · I AM THE ALPHA AND THE OMEGA" : "GODLIKE MODE DISABLED");
      e.preventDefault();
      return;
    }

    const openMatch = /^open\s+(.+)$/.exec(cmd);
    if (openMatch) {
      const q = openMatch[1].trim().toLowerCase();
      if (ERA_MAP[q]) {
        loadHeroEra(q);
        selectWorkbenchEra(q, false);
        showToast("WARPED TO ERA → " + ERA_MAP[q].fullName.toUpperCase());
        window.scrollTo({ top: 0, behavior: "smooth" });
        e.preventDefault();
        return;
      }
      const mapAlias = {
        "ctf-face": ["ut99", "ctf-face"],
        face: ["ut99", "ctf-face"],
        "dm-deck16": ["ut99", "dm-deck16-2"],
        deck16: ["ut99", "dm-deck16-2"],
        "dm-morpheus": ["ut99", "dm-morpheus"],
        morpheus: ["ut99", "dm-morpheus"],
        nyleve: ["unreal", "nyleve"],
        "dm-asbestos": ["ut2003", "dm-asbestos"],
        "ons-torlan": ["ut2004", "ons-torlan"],
        "dm-deck": ["ut3", "dm-deck"],
        "dm-outpost23": ["ut4", "dm-outpost23"],
      };
      if (mapAlias[q]) {
        const [eId, mId] = mapAlias[q];
        loadHeroEra(eId, mId);
        selectWorkbenchEra(eId, false);
        showToast(`WARPED STAGE → ${eId.toUpperCase()} / ${mId.toUpperCase()}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
        e.preventDefault();
      }
    }
  });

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
        fireShockwave(false);
        showToast("UNSTOPPABLE!");
      }
    });
  }

  /* =========================================================================
   * 6. UNIFIED GPU-GATED ANIMATION LOOP
   * ========================================================================= */
  let lastT = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { lastT = now; return; }
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const sec = now * 0.001;

    if (viewer3d && heroCanvasLayer) {
      const rect = heroCanvasLayer.getBoundingClientRect();
      if (rect.bottom > 0 && rect.width > 0 && rect.height > 0) {
        if (!dragging3d && !reduceMotion) {
          const scrollFrac = Math.max(0, Math.min(1, window.scrollY / Math.max(1, rect.height)));
          viewer3d.pitch = Math.min(1.35, basePitch + scrollFrac * 0.42);
        }
        viewer3d.stepCamera(dt * slomo, dragging3d);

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
  }
  requestAnimationFrame(frame);
})();
