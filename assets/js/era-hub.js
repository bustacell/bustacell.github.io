/* bustacell.github.io — Interactive Combined Era Hub Engine
 * Powers /unreal/, /ut99/, /ut2003/, /ut2004/, /ut3/, /ut4/
 */
(() => {
  "use strict";

  const ERA_ID = document.body.dataset.eraId || "ut99";
  const ERAS = window.BUSTACELL_ERAS || [];
  const ERA = (window.BUSTACELL_ERA_MAP && window.BUSTACELL_ERA_MAP[ERA_ID]) || ERAS[0];
  if (!ERA) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Apply Era-Chromatic CSS Variables
  document.documentElement.style.setProperty("--era", ERA.accent);
  document.documentElement.style.setProperty("--era-rgb", ERA.accentRgb);
  document.documentElement.style.setProperty("--era-ink", ERA.ink);

  // Scroll chrome
  const header = $("#eraHeader");
  const meter = $("#scrollMeterFill");
  const onScroll = () => {
    const sy = window.scrollY || 0;
    if (header) header.classList.toggle("is-scrolled", sy > 24);
    if (meter) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      meter.style.width = Math.min(100, (sy / max) * 100).toFixed(2) + "%";
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Transparent PNG helper (shared consistent SVG->Transparent PNG converter)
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
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Transparent PNG export failed:", err);
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
    }
  }

  // ==================== 1. POPULATE RELEASE DATA & LIVE SKILLS FROM ../data/releases.json ====================
  let activeModules = ERA.modules.slice();
  const activeModulesByCmd = new Map(activeModules.map((m) => [m.cmd, m]));

  function getBtnCmd(btn) {
    return (btn?.dataset?.modCmd || $(".mod-cmd", btn)?.textContent || "").trim();
  }

  function syncModulesFromRelease(entry) {
    if (!entry || !Array.isArray(entry.skills) || !entry.skills.length) return;
    const modList = $(".mod-list");
    if (!modList) return;

    const existingBtns = $$("[data-mod-idx]", modList);
    const existingCmds = new Set(existingBtns.map(getBtnCmd).filter(Boolean));
    const taskSkills = entry.skills.filter((s) => !s.isStart);
    const startSkill = entry.skills.find((s) => s.isStart);
    const releaseSkills = taskSkills.length
      ? [...taskSkills, ...(existingCmds.has("/start") && startSkill ? [startSkill] : [])]
      : entry.skills;

    // Refresh descriptions for existing commands without changing button ordering
    const appended = [];
    for (const sk of releaseSkills) {
      const existing = activeModulesByCmd.get(sk.cmd);
      if (existing) {
        if (!existing.desc && sk.summary) existing.desc = sk.summary;
        continue;
      }
      if (existingCmds.has(sk.cmd)) continue;
      const added = {
        cmd: sk.cmd,
        title: sk.title || sk.cmd,
        desc: sk.summary || `Run ${sk.cmd} with the ${ERA.name} AI Toolkit.`,
        badge: `${ERA.name.toUpperCase()} · ${sk.cmd.toUpperCase()}`,
        lines: [
          ["u", `> ${sk.cmd}`],
          ["s", `● Loading ${sk.title || sk.cmd} workflow in ${ERA.repo}…`],
          ["d", `  ${sk.summary || "Reading local game install (no original game assets bundled)"}`],
          ["ok", `✓ ${sk.cmd} ready`],
        ],
      };
      activeModules.push(added);
      activeModulesByCmd.set(added.cmd, added);
      appended.push(added);
    }

    if (!appended.length) return;

    const startIdx = existingBtns.length;
    const html = appended
      .map(
        (m, offset) => {
          const i = startIdx + offset;
          return `
          <button type="button" class="mod-btn" role="tab" aria-selected="false" data-mod-idx="${i}" data-mod-cmd="${esc(m.cmd)}">
            <span class="mod-idx">${String(i + 1).padStart(2, "0")}</span>
            <span>
              <span class="mod-title">${esc(m.title)}</span>
              <span class="mod-desc">${esc(m.desc)}</span>
            </span>
            <code class="mod-cmd">${esc(m.cmd)}</code>
          </button>`;
        }
      )
      .join("");
    modList.insertAdjacentHTML("beforeend", html);
    bindModButtons();
  }

  fetch("../data/releases.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      const entry = data && data.repos && data.repos[ERA.id];
      if (!entry) return;
      const latest = (entry.releases || []).find((r) => !r.draft && !r.prerelease) || (entry.releases || [])[0];
      if (latest) {
        const zip = (latest.assets || []).find((a) => a.name.endsWith(".zip"));
        $$("[data-era-ver]").forEach((el) => { el.textContent = latest.tag_name; });
        if (zip) {
          $$("[data-era-zip]").forEach((a) => { a.href = zip.browser_download_url; });
        }
      }
      syncModulesFromRelease(entry);
    })
    .catch(() => {});

  // ==================== 2. LIVE 3D HERO STAGE ====================
  const heroGlCanvas = $("#heroGlCanvas");
  const heroCanvasLayer = $("#heroCanvasLayer");
  const telArena = $("#telArena");
  const telYaw = $("#telYaw");
  const telPitch = $("#telPitch");
  const telSlice = $("#telSlice");
  const stageMapName = $("#stageMapName");
  const stageMapSub = $("#stageMapSub");
  const sliceSlider = $("#heroSliceSlider");
  const sliceReadout = $("#sliceReadout");
  const detailCache = new Map();

  async function fetchMapDetail(mapId) {
    if (detailCache.has(mapId)) return detailCache.get(mapId);
    try {
      const res = await fetch(`../map-atlas/${ERA.id}/data/maps/${mapId}.json`);
      if (!res.ok) return null;
      const d = await res.json();
      detailCache.set(mapId, d);
      return d;
    } catch {
      return null;
    }
  }

  let viewer3d = null;
  let active3dId = ERA.heroMap.id;
  let active3dDetail = null;
  let showPaths = ERA.heroMap.paths;
  let slicePct = 100;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;

  function sync3dUi() {
    if (!viewer3d) return;
    $$("[data-hero-style]").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.heroStyle) === viewer3d.style));
    const pBtn = $("#btnHeroPaths");
    if (pBtn) pBtn.classList.toggle("is-on", showPaths);
  }

  async function load3dArena(mapId) {
    const meta = ERA.featuredMaps.find((m) => m.id === mapId) || ERA.featuredMaps[0];
    active3dId = meta.id;
    if (stageMapName) stageMapName.textContent = meta.label;
    if (stageMapSub) stageMapSub.textContent = meta.sub;
    if (telArena) telArena.textContent = meta.label.toUpperCase();
    $$("[data-hero-map]").forEach((b) => b.classList.toggle("is-on", b.dataset.heroMap === meta.id));
    if (!viewer3d) return;

    const detail = await fetchMapDetail(meta.id);
    if (active3dId !== meta.id) return;
    const ok = await viewer3d.loadMap(meta.id, `../map-atlas/${ERA.id}/data/m3d/${meta.id}.m3d.gz`, detail);
    if (!ok || active3dId !== meta.id) return;
    active3dDetail = detail;
    viewer3d.style = ERA.heroMap.style;
    viewer3d.showRoofs = false;
    viewer3d.autoOrbit = !reduceMotion;
    viewer3d.pitch = ERA.heroMap.pitch;
    viewer3d.yaw = ERA.heroMap.yaw;
    viewer3d.dist = ERA.heroMap.dist;
    viewer3d.target = window.innerWidth > 1020 ? [-0.14, 0.02, 0] : [0, 0.04, 0];
    slicePct = 100;
    if (sliceSlider) sliceSlider.value = "100";
    if (sliceReadout) sliceReadout.textContent = "FULL";
    if (telSlice) telSlice.textContent = "100%";
    sync3dUi();
  }

  if (heroGlCanvas && window.UTMap3DViewer) {
    viewer3d = new window.UTMap3DViewer(heroGlCanvas);
    load3dArena(ERA.heroMap.id);

    if (heroCanvasLayer) {
      heroCanvasLayer.addEventListener("pointerdown", (e) => {
        dragging = true;
        dragX = e.clientX;
        dragY = e.clientY;
        heroCanvasLayer.setPointerCapture(e.pointerId);
      });
      heroCanvasLayer.addEventListener("pointermove", (e) => {
        if (!dragging || !viewer3d) return;
        viewer3d.orbit(e.clientX - dragX, e.clientY - dragY);
        dragX = e.clientX;
        dragY = e.clientY;
      });
      const stopDrag = () => { dragging = false; };
      heroCanvasLayer.addEventListener("pointerup", stopDrag);
      heroCanvasLayer.addEventListener("pointercancel", stopDrag);
    }

    $$("[data-hero-map]").forEach((b) => b.addEventListener("click", () => load3dArena(b.dataset.heroMap)));
    $$("[data-hero-style]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!viewer3d) return;
        viewer3d.style = Number(b.dataset.heroStyle);
        sync3dUi();
      })
    );
    $("#btnHeroPaths")?.addEventListener("click", () => {
      showPaths = !showPaths;
      sync3dUi();
    });
    sliceSlider?.addEventListener("input", () => {
      slicePct = Number(sliceSlider.value) || 100;
      if (sliceReadout) sliceReadout.textContent = slicePct >= 99 ? "FULL" : `${slicePct}%`;
      if (telSlice) telSlice.textContent = `${slicePct}%`;
    });

    let lastT = performance.now();
    (function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden) { lastT = now; return; }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const rect = heroCanvasLayer.getBoundingClientRect();
      if (rect.bottom > 0 && rect.width > 0 && rect.height > 0) {
        viewer3d.stepCamera(dt, dragging);
        let clipMaxZ = null;
        if (slicePct < 99 && active3dDetail?.bounds?.length >= 6) {
          const zMin = active3dDetail.bounds[2];
          const zMax = active3dDetail.bounds[5];
          clipMaxZ = zMin + (slicePct / 100) * (zMax - zMin);
        }
        viewer3d.render(rect.width, rect.height, now * 0.001, { showPaths, clipMaxZ });
        if (telYaw) telYaw.textContent = String(((Math.round((viewer3d.yaw * 180) / Math.PI) % 360) + 360) % 360).padStart(3, "0") + "°";
        if (telPitch) {
          const p = Math.round((viewer3d.pitch * 180) / Math.PI);
          telPitch.textContent = (p < 0 ? "-" : "+") + String(Math.abs(p)).padStart(2, "0") + "°";
        }
      }
    })(performance.now());
  }

  // ==================== 3. TOOLKIT MODULE SWITCHBOARD ====================
  const termTitle = $("#termTitle");
  const termPre = $("#termPre");
  const modPreviewImg = $("#modPreviewImg");
  const modPreviewBadge = $("#modPreviewBadge");
  const modPreviewWatch = $("#modPreviewWatch");
  let modRun = 0;

  async function selectMod(cmdOrIdx) {
    const btns = $$("[data-mod-idx]");
    let mod = null;
    if (typeof cmdOrIdx === "string" && cmdOrIdx) {
      mod = activeModulesByCmd.get(cmdOrIdx) || activeModules.find((m) => m.cmd === cmdOrIdx);
    }
    if (!mod) {
      const idx = typeof cmdOrIdx === "number" ? cmdOrIdx : 0;
      const btnCmd = getBtnCmd(btns[idx]);
      mod = (btnCmd && activeModulesByCmd.get(btnCmd)) || activeModules[idx] || activeModules[0];
    }
    if (!mod) return;
    const runId = ++modRun;
    btns.forEach((b) => {
      const isMatch = getBtnCmd(b) === mod.cmd;
      b.classList.toggle("is-active", isMatch);
      b.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    if (modPreviewImg && mod.img) {
      modPreviewImg.style.opacity = "0.25";
      modPreviewImg.src = `../${mod.img}`;
      modPreviewImg.onload = () => { modPreviewImg.style.opacity = "1"; };
    }
    if (modPreviewBadge && mod.badge) modPreviewBadge.textContent = mod.badge;
    if (modPreviewWatch && mod.watchUrl) {
      modPreviewWatch.href = mod.watchUrl;
      modPreviewWatch.textContent = `▶ ${mod.watchText || "Watch ↗"}`;
    }
    if (termTitle) termTitle.textContent = `Example session · ${mod.cmd}`;
    if (!termPre) return;
    if (reduceMotion) {
      termPre.innerHTML = mod.lines.map(([k, t]) => `<span class="${k}">${esc(t)}</span>`).join("\n");
      return;
    }
    termPre.innerHTML = "";
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [k, t] of mod.lines) {
      if (runId !== modRun) return;
      const sp = document.createElement("span");
      sp.className = k;
      termPre.appendChild(sp);
      if (k === "u") {
        for (let c = 0; c < t.length; c++) {
          if (runId !== modRun) return;
          sp.textContent = t.slice(0, c + 1);
          await wait(12);
        }
        await wait(160);
      } else {
        sp.textContent = t;
        await wait(220);
      }
      termPre.appendChild(document.createTextNode("\n"));
    }
  }
  function bindModButtons() {
    $$("[data-mod-idx]").forEach((b) => {
      if (b.dataset.modBound) return;
      b.dataset.modBound = "1";
      const cmd = getBtnCmd(b);
      if (cmd) b.dataset.modCmd = cmd;
      b.addEventListener("click", () => selectMod(getBtnCmd(b) || Number(b.dataset.modIdx)));
    });
  }
  bindModButtons();
  selectMod(getBtnCmd($("[data-mod-idx].is-active")) || 0);

  // ==================== 4. ARCHITECTURAL BLUEPRINT PLATE ====================
  const plateBox = $("#wbAtlas");
  const plateViewport = $("#plateViewport");
  const plateSvgImg = $("#plateSvgImg");
  const crossX = $("#plateCrossX");
  const crossY = $("#plateCrossY");
  const coordEl = $("#plateCoord");
  const btnPlateTransPng = $("#btnPlateTransPng");
  const btnPlateRawSvg = $("#btnPlateRawSvg");
  const btnPlateInspect = $("#btnPlateInspect");
  let activePlateDetail = null;
  let activePlateSvgUrl = "";
  let activePlateName = "";
  let lastLoadedPlateId = ERA.featuredMaps[0]?.id || "";
  let plateReqSeq = 0;
  let plateLoading = false;

  function setPlateLoading(loading) {
    plateLoading = Boolean(loading);
    if (btnPlateTransPng) {
      btnPlateTransPng.disabled = plateLoading;
      btnPlateTransPng.setAttribute("aria-busy", String(plateLoading));
    }
    for (const link of [btnPlateRawSvg, btnPlateInspect]) {
      if (!link) continue;
      link.classList.toggle("is-disabled", plateLoading);
      link.setAttribute("aria-disabled", String(plateLoading));
      if (plateLoading) {
        link.dataset.prevTabindex = link.getAttribute("tabindex") ?? "";
        link.setAttribute("tabindex", "-1");
      } else {
        const prev = link.dataset.prevTabindex;
        if (prev) link.setAttribute("tabindex", prev);
        else link.removeAttribute("tabindex");
      }
    }
  }

  for (const link of [btnPlateRawSvg, btnPlateInspect]) {
    link?.addEventListener("click", (e) => {
      if (plateLoading) {
        e.preventDefault();
        e.stopPropagation();
      }
    });
  }

  async function loadPlate(mapId) {
    const reqId = ++plateReqSeq;
    $$("[data-plate-map]").forEach((b) => b.classList.toggle("is-active", b.dataset.plateMap === mapId));
    setPlateLoading(true);
    const detail = await fetchMapDetail(mapId);
    if (reqId !== plateReqSeq) return;
    if (!detail) {
      // Restore previous selection if loading fails
      if (lastLoadedPlateId) {
        $$("[data-plate-map]").forEach((b) => b.classList.toggle("is-active", b.dataset.plateMap === lastLoadedPlateId));
      }
      setPlateLoading(false);
      return;
    }
    lastLoadedPlateId = mapId;
    activePlateDetail = detail;
    const svgRel = detail.svgs?.[0]?.file || `svg/${mapId}/all.svg`;
    activePlateSvgUrl = `../map-atlas/${ERA.id}/${svgRel}`;
    activePlateName = `${detail.name || mapId}_transparent.png`;

    if (plateSvgImg) {
      plateSvgImg.style.opacity = "0.2";
      plateSvgImg.src = activePlateSvgUrl;
      plateSvgImg.onload = () => {
        if (reqId === plateReqSeq) plateSvgImg.style.opacity = "1";
      };
      plateSvgImg.alt = `Architectural floor plan of ${detail.name || mapId}`;
    }
    if ($("#plateCode")) $("#plateCode").textContent = `${ERA.name.toUpperCase()} // ${(detail.name || mapId).toUpperCase()}`;
    if ($("#plateAuthor")) $("#plateAuthor").textContent = `${detail.author || "Epic Games"} · ${detail.players || "Arena"}`;
    if ($("#specDims") && Array.isArray(detail.dims)) {
      $("#specDims").textContent = detail.dims.map((n) => Math.round(n).toLocaleString("en-US")).join(" × ") + " " + ERA.unit;
    }
    if ($("#specArea")) $("#specArea").textContent = detail.areaM2 ? `${Math.round(detail.areaM2).toLocaleString("en-US")} m²` : "—";
    if ($("#specActors")) $("#specActors").textContent = `${(detail.things || []).length} Actors`;
    if ($("#specNav")) {
      if (ERA.id === "ut4" && detail.utPathLinks) {
        $("#specNav").textContent = `${detail.navPolys || 0} Polys · ${Number(detail.utPathLinks).toLocaleString("en-US")} UTPath`;
      } else {
        $("#specNav").textContent = `${detail.nav?.nodes?.length || 0} Nodes · ${detail.nav?.edges?.length || 0} Edges`;
      }
    }
    if ($("#specSoundLabel")) $("#specSoundLabel").textContent = ERA.id === "ut4" ? "ARCHIVE TIER" : "SOUNDTRACK";
    if ($("#specSound")) $("#specSound").textContent = ERA.id === "ut4" ? (detail.edition || "—") : (detail.song || "—");
    const sheetCount = (detail.svgs || []).length;
    if ($("#specSheets")) $("#specSheets").textContent = `${sheetCount} SVG ${sheetCount === 1 ? "Sheet" : "Sheets"}`;
    if (btnPlateInspect) btnPlateInspect.href = `../map-atlas/${ERA.id}/#map=${encodeURIComponent(mapId)}&view=3dworld`;
    if (btnPlateRawSvg) {
      btnPlateRawSvg.href = activePlateSvgUrl;
      btnPlateRawSvg.download = `${detail.name || mapId}.svg`;
    }
    setPlateLoading(false);
  }

  $$("[data-plate-map]").forEach((b) => b.addEventListener("click", () => loadPlate(b.dataset.plateMap)));
  $$("[data-plate-finish]").forEach((b) =>
    b.addEventListener("click", () => {
      if (plateBox) plateBox.dataset.finish = b.dataset.plateFinish;
      $$("[data-plate-finish]").forEach((x) => x.classList.toggle("is-active", x === b));
    })
  );
  btnPlateTransPng?.addEventListener("click", (e) => {
    if (plateLoading || !activePlateSvgUrl) return;
    downloadTransparentPng(activePlateSvgUrl, activePlateName, e.currentTarget);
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
      if (coordEl) {
        const b = activePlateDetail?.bounds || [-2500, -2500, -500, 2500, 2500, 1000];
        const ux = Math.round(b[0] + (x / Math.max(1, r.width)) * (b[3] - b[0]));
        const uy = Math.round(b[1] + (y / Math.max(1, r.height)) * (b[4] - b[1]));
        coordEl.textContent = `X ${ux >= 0 ? "+" : ""}${ux} ${ERA.unit} · Y ${uy >= 0 ? "+" : ""}${uy} ${ERA.unit}`;
      }
    });
  }
  loadPlate(ERA.featuredMaps[0].id);

  // ==================== 5. LIVE ERA MAP CATALOG PREVIEW ====================
  const catalogGrid = $("#eraCatalogGrid");
  const modeChipsEl = $("#eraModeChips");
  const searchInput = $("#eraCatSearch");
  const catCountEl = $("#eraCatCount");
  const PAGE_SIZE = 12;
  let catalogMaps = [];
  let activeMode = "ALL";
  let searchQuery = "";
  let visibleLimit = PAGE_SIZE;
  let catalogMoreBar = null;

  if (catalogGrid) {
    catalogMoreBar = document.createElement("div");
    catalogMoreBar.className = "catalog-more-bar";
    catalogMoreBar.id = "eraCatalogMoreBar";
    catalogGrid.insertAdjacentElement("afterend", catalogMoreBar);
    catalogMoreBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat-more]");
      if (!btn) return;
      if (btn.dataset.catMore === "all") {
        visibleLimit = catalogMaps.length;
      } else {
        visibleLimit += Number(btn.dataset.catMore) || PAGE_SIZE;
      }
      renderCatalog();
    });
  }

  function renderCatalog() {
    if (!catalogGrid) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = catalogMaps.filter((m) => {
      const mode = m.mode || "MISC";
      if (activeMode !== "ALL" && mode !== activeMode) return false;
      if (!q) return true;
      return `${m.name || ""} ${m.title || ""} ${m.author || ""} ${mode}`.toLowerCase().includes(q);
    });
    const shownCount = Math.min(visibleLimit, filtered.length);
    if (catCountEl) catCountEl.textContent = `Showing ${shownCount} of ${filtered.length} maps`;
    const slice = filtered.slice(0, visibleLimit);
    if (!slice.length) {
      catalogGrid.innerHTML = `<p style="color:var(--ink-dim);grid-column:1/-1;">No maps match "${esc(searchQuery)}".</p>`;
      if (catalogMoreBar) catalogMoreBar.innerHTML = "";
      return;
    }
    catalogGrid.innerHTML = slice
      .map((m) => {
        const svg = m.svgs && m.svgs[0];
        const svgHref = svg ? `../map-atlas/${ERA.id}/${svg.file}` : "";
        const area = m.areaM2 ? `${Math.round(m.areaM2).toLocaleString("en-US")} m²` : "—";
        const lv = m.levels ? `${m.levels}L` : "1L";
        return `
          <article class="map-card">
            <a class="mc-thumb" href="../map-atlas/${ERA.id}/#map=${encodeURIComponent(m.id)}">
              <span class="mc-mode">${esc(m.mode || "MAP")}</span>
              ${svgHref ? `<img src="${esc(svgHref)}" alt="${esc(m.name)} floor plan" loading="lazy">` : ""}
            </a>
            <div class="mc-body">
              <div class="mc-name">${esc(m.name)}</div>
              <div class="mc-sub">${esc(m.title || m.author || ERA.fullName)}</div>
              <div class="mc-meta">${area} · ${lv} · ${(m.svgs || []).length} SVG</div>
              <div class="mc-acts">
                <a class="mc-btn is-primary" href="../map-atlas/${ERA.id}/#map=${encodeURIComponent(m.id)}&view=3dworld">3D CAD →</a>
                ${svgHref ? `<a class="mc-btn" href="${esc(svgHref)}" download="${esc(svg.download || m.name + ".svg")}">SVG</a>` : ""}
                ${svgHref ? `<button type="button" class="mc-btn" data-cat-png="${esc(svgHref)}" data-cat-name="${esc(m.name)}_transparent.png">PNG α</button>` : ""}
              </div>
            </div>
          </article>`;
      })
      .join("");

    if (catalogMoreBar) {
      const remaining = filtered.length - shownCount;
      if (remaining > 0) {
        const nextStep = Math.min(PAGE_SIZE, remaining);
        catalogMoreBar.innerHTML = `
          <button type="button" class="btn-outline" data-cat-more="${PAGE_SIZE}">Show more (+${nextStep} · ${remaining} remaining)</button>
          <button type="button" class="btn-outline" data-cat-more="all">Show all (${filtered.length})</button>
        `;
      } else {
        catalogMoreBar.innerHTML = "";
      }
    }
  }

  if (catalogGrid) {
    fetch(`../map-atlas/${ERA.id}/data/catalog.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((cat) => {
        if (!cat || !Array.isArray(cat.maps)) return;
        catalogMaps = cat.maps;
        // Put featured maps first for an iconic initial gallery
        const featOrder = new Map(ERA.featuredMaps.map((f, i) => [f.id, i]));
        catalogMaps.sort((a, b) => {
          const fa = featOrder.has(a.id) ? featOrder.get(a.id) : 999;
          const fb = featOrder.has(b.id) ? featOrder.get(b.id) : 999;
          if (fa !== fb) return fa - fb;
          return (a.name || "").localeCompare(b.name || "");
        });

        const counts = new Map();
        for (const m of catalogMaps) {
          const mode = m.mode || "MISC";
          counts.set(mode, (counts.get(mode) || 0) + 1);
        }
        if (modeChipsEl) {
          const entries = [["ALL", catalogMaps.length], ...[...counts.entries()].sort((a, b) => b[1] - a[1])];
          modeChipsEl.innerHTML = entries
            .map(([mode, cnt]) => `<button type="button" class="mchip${mode === "ALL" ? " is-active" : ""}" data-cat-mode="${esc(mode)}">${esc(mode)} (${cnt})</button>`)
            .join("");
          modeChipsEl.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-cat-mode]");
            if (!btn) return;
            activeMode = btn.dataset.catMode;
            visibleLimit = PAGE_SIZE;
            $$(".mchip", modeChipsEl).forEach((x) => x.classList.toggle("is-active", x === btn));
            renderCatalog();
          });
        }
        renderCatalog();
      })
      .catch(() => {});

    searchInput?.addEventListener("input", () => {
      searchQuery = searchInput.value || "";
      visibleLimit = PAGE_SIZE;
      renderCatalog();
    });

    catalogGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat-png]");
      if (!btn) return;
      downloadTransparentPng(btn.dataset.catPng, btn.dataset.catName, btn);
    });
  }
})();
