/* Map Atlas: shared view tools for all six viewers.
 * Share view (restorable links), favorites across all games, compare link, map reports.
 *
 * Link format, a superset of the older #map=<id>&view=<mode>:
 *   #map=ctf-face&view=3dworld&v=1&floor=2&layers=floors_paths&pal=atlas&cam=...
 * "v" marks a complete view. Cameras are stored independent of the window size.
 * Favorites: localStorage["utMapAtlas.favorites.v1"] = [{ era, id, name, title, added }]
 */
(() => {
  "use strict";

  const LINK_VERSION = "1";
  const FAV_KEY = "utMapAtlas.favorites.v1";
  const FAV_HASH = "#favorites";
  const SITE_BASE = "https://bustacell.github.io/map-atlas/";
  const ISSUE_URL = "https://github.com/bustacell/bustacell.github.io/issues/new";

  const ERAS = {
    unreal: { code: "Unreal", name: "Unreal (1998)" },
    ut99: { code: "UT99", name: "Unreal Tournament (1999)" },
    ut2003: { code: "UT2003", name: "Unreal Tournament 2003" },
    ut2004: { code: "UT2004", name: "Unreal Tournament 2004" },
    ut3: { code: "UT3", name: "Unreal Tournament 3" },
    ut4: { code: "UT4", name: "Unreal Tournament 4" },
  };
  const VIEWS = {
    blueprint: "Blueprint 2D",
    "3dworld": "3D View",
    "3d": "3D Floor Stack",
    xray: "Elevation X-Ray",
    svg: "Official SVG",
  };
  const PALETTES = ["atlas", "holo", "thermal"];

  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pack = (nums, digits) => nums.map((n) => String(Number(n.toFixed(digits)))).join("_");
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  // ==================== LINKS ====================
  function unpack(text, count) {
    if (!text) return null;
    const parts = text.split("_");
    if (parts.length !== count || parts.some((p) => p === "")) return null;
    const nums = parts.map(Number);
    return nums.every(Number.isFinite) ? nums : null;
  }

  function wholeNumber(text, lo, hi) {
    if (!/^\d+$/.test(text || "")) return null;
    const n = Number(text);
    return n >= lo && n <= hi ? n : null;
  }

  // Parameters of a complete shared view, or null for plain and old links
  function parseShared(hash) {
    const raw = String(hash || "").replace(/^#/, "");
    if (!raw.includes("=")) return null;
    const p = new URLSearchParams(raw);
    return p.get("v") === LINK_VERSION && p.get("map") ? p : null;
  }

  const mapUrl = (era, id) => `../${era}/#map=${encodeURIComponent(id)}`;
  const compareUrl = (era, id) => `../../map-atlas/compare/?a=${era}:${encodeURIComponent(id)}`;

  function issueUrl(title, lines) {
    return `${ISSUE_URL}?${new URLSearchParams({ title, body: lines.join("\n") })}`;
  }

  // ==================== FAVORITES STORE ====================
  const favorites = {
    memory: [],
    blocked: false,

    read() {
      if (this.blocked) return this.memory;
      let list = [];
      try {
        list = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      } catch (err) {
        if (!(err instanceof SyntaxError)) {
          this.blocked = true;
          return this.memory;
        }
      }
      const seen = new Set();
      return (Array.isArray(list) ? list : []).filter((f) => {
        if (!f || typeof f.id !== "string" || !f.id || !has(ERAS, f.era)) return false;
        const key = `${f.era}:${f.id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },

    write(list) {
      this.memory = list;
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(list));
        this.blocked = false;
      } catch {
        this.blocked = true;
      }
    },

    has(era, id) {
      return this.read().some((f) => f.era === era && f.id === id);
    },

    remove(era, id) {
      this.write(this.read().filter((f) => f.era !== era || f.id !== id));
    },

    add(era, map) {
      const rest = this.read().filter((f) => f.era !== era || f.id !== map.id);
      rest.push({ era, id: map.id, name: map.name, title: map.title || "", added: new Date().toISOString() });
      this.write(rest);
    },
  };

  // ==================== DIALOG ====================
  // Native <dialog>: focus trap, Escape and focus return, and it also shows above a fullscreen stage
  function makeDialog(id, title) {
    const dlg = document.createElement("dialog");
    dlg.className = "vt-dialog";
    dlg.id = id;
    dlg.setAttribute("aria-labelledby", `${id}Title`);
    dlg.innerHTML = `
      <div class="vt-dialog-head">
        <h2 id="${id}Title" tabindex="-1" autofocus>${esc(title)}</h2>
        <button type="button" class="vt-close" data-vt-close aria-label="Close">×</button>
      </div>
      <div class="vt-dialog-body"></div>`;
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-vt-close]")) dlg.close();
    });
    // Keep typing in the dialog away from the viewer's own shortcuts
    dlg.addEventListener("keydown", (e) => e.stopPropagation());
    document.body.appendChild(dlg);
    return {
      el: dlg,
      body: dlg.querySelector(".vt-dialog-body"),
      open() { if (!dlg.open) dlg.showModal(); },
    };
  }

  const icon = (path) =>
    `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const ICONS = {
    star: icon('<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>'),
    list: icon('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
    share: icon('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
    compare: icon('<path d="M3 5h7v14H3zM14 5h7v14h-7z"/>'),
    flag: icon('<path d="M5 21V4M5 4h13l-2.5 4.5L18 13H5"/>'),
  };

  // ==================== MOUNT ====================
  function mount(app) {
    const { era, state, map3d, canvasWrap } = app;
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
    const activeMap = () => state.mapsById.get(state.activeId);
    const isReady = () => Boolean(state.detail && state.detail.id === state.activeId);
    const worldReady = () => Boolean(map3d && map3d.supported && map3d.mapId === state.activeId);

    let linkedMap = null; // map whose complete view is kept in the address bar
    let placed = null;    // restored camera, kept in place until the visitor moves it
    let linkTimer = 0;
    let doneTimer = 0;

    // ---------- Toolbar ----------
    const bar = document.createElement("div");
    bar.className = "view-tools";
    bar.id = "viewTools";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Map tools");
    bar.innerHTML = `
      <button type="button" class="vt-btn" id="btnFavorite" aria-pressed="false">${ICONS.star}<span>Favorite</span></button>
      <button type="button" class="vt-btn" id="btnFavoritesList" aria-haspopup="dialog">${ICONS.list}<span>My favorites</span><b id="favoritesCount">0</b></button>
      <button type="button" class="vt-btn vt-main" id="btnShareView">${ICONS.share}<span>Share view</span></button>
      <a class="vt-btn" id="linkCompare" href="../../map-atlas/compare/">${ICONS.compare}<span>Compare</span></a>
      <button type="button" class="vt-btn" id="btnReportMap" aria-haspopup="dialog">${ICONS.flag}<span>Report a map</span></button>
      <span class="vt-sr" role="status" id="viewToolsStatus"></span>`;
    $(".stage-hud-top").after(bar);

    const say = (text) => { $("#viewToolsStatus").textContent = text; };

    function flashShare(text, done) {
      const btn = $("#btnShareView");
      const label = btn.querySelector("span");
      label.textContent = text;
      btn.classList.toggle("is-done", done);
      clearTimeout(doneTimer);
      doneTimer = setTimeout(() => {
        label.textContent = "Share view";
        btn.classList.remove("is-done");
      }, 2000);
    }

    // ---------- Read the current view ----------
    function readCamera(rect) {
      const { view } = state;
      if (view === "blueprint") {
        const tf = app.get2DTransform(state.detail, rect.width, rect.height);
        const [x, y] = tf.toWorld(rect.width / 2, rect.height / 2);
        return pack([x, y, state.zoom2d], 3);
      }
      if (view === "3dworld") {
        if (!worldReady()) return "";
        const yaw = map3d.yaw % (Math.PI * 2);
        return pack([yaw, map3d.pitch, map3d.dist, ...map3d.target], 5);
      }
      if (view === "3d") {
        const unit = Math.min(rect.width, rect.height);
        const yaw = state.yaw % (Math.PI * 2);
        return pack([yaw, state.pitch, state.zoom3d, state.pan3dX / unit, state.pan3dY / unit], 5);
      }
      if (view === "svg") {
        const img = $("#officialSvgImg");
        if (!img.offsetWidth || !img.offsetHeight) return "";
        return pack([state.svgZoom, state.svgPanX / img.offsetWidth, state.svgPanY / img.offsetHeight], 5);
      }
      return "";
    }

    function sharedHash() {
      const { view } = state;
      const p = new URLSearchParams();
      p.set("map", state.activeId);
      p.set("view", view);
      p.set("v", LINK_VERSION);
      p.set("floor", state.activeLevel >= 0 ? String(state.activeLevel + 1) : "all");
      p.set("layers", Object.keys(state.layers).filter((k) => state.layers[k]).join("_") || "none");
      p.set("pal", state.palette);

      const rect = canvasWrap.getBoundingClientRect();
      const cam = rect.width && rect.height ? readCamera(rect) : "";
      if (cam) p.set("cam", cam);

      const flag = (key, on) => p.set(key, on ? "1" : "0");
      if (view !== "svg" && view !== "xray") flag("bots", state.liveBots);
      if (view === "blueprint") {
        flag("sweep", state.radarSweep);
        if (state.routeMode && state.routeStart !== null) {
          p.set("route", [state.routeStart, state.routeEnd].filter((n) => n !== null).join("_"));
        }
        if (state.rulerMode && state.rulerA && state.rulerB) p.set("ruler", pack([...state.rulerA, ...state.rulerB], 1));
      } else if (view === "3dworld" && map3d) {
        p.set("style", String(map3d.style));
        flag("cut", map3d.cutaway);
        flag("roofs", map3d.showRoofs);
      } else if (view === "3d") {
        p.set("explode", String(Math.round(state.explode * 100)));
      } else if (view === "xray") {
        p.set("axis", state.xrayAxis);
        flag("links", state.xrayPaths);
        flag("arcs", state.xrayArcs);
      } else if (view === "svg") {
        p.set("sheet", String(state.svgSheetIdx + 1));
      }
      if (state.pingLabel) p.set("ping", state.pingLabel);
      if (state.activeOnsSetup) p.set("setup", String(state.activeOnsSetup + 1));
      if (state.activeMoveKind && state.activeMoveKind !== "ALL") p.set("moves", state.activeMoveKind);
      return `#${p}`;
    }

    // ---------- Restore a view ----------
    function placeCamera() {
      if (!placed || placed.view !== state.view || placed.map !== state.activeId) return;
      const rect = canvasWrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const c = placed.cam;
      if (placed.view === "blueprint") {
        const [x0, y0, , x1, y1] = state.detail.bounds;
        const span = Math.max(x1 - x0, y1 - y0, 100) * 2;
        state.zoom2d = clamp(c[2], 0.45, 14);
        state.panX = state.panY = 0;
        const tf = app.get2DTransform(state.detail, rect.width, rect.height);
        const [sx, sy] = tf.toScreen(clamp(c[0], x0 - span, x1 + span), clamp(c[1], y0 - span, y1 + span));
        state.panX = rect.width / 2 - sx;
        state.panY = rect.height / 2 - sy;
      } else if (placed.view === "3d") {
        const unit = Math.min(rect.width, rect.height);
        state.yaw = c[0];
        state.pitch = clamp(c[1], -1.55, 1.55);
        state.zoom3d = clamp(c[2], 0.45, 4.5);
        state.pan3dX = clamp(c[3], -20, 20) * unit;
        state.pan3dY = clamp(c[4], -20, 20) * unit;
      } else if (placed.view === "svg") {
        const img = $("#officialSvgImg");
        state.svgZoom = clamp(c[0], 0.6, 8);
        state.svgPanX = clamp(c[1], -20, 20) * img.offsetWidth;
        state.svgPanY = clamp(c[2], -20, 20) * img.offsetHeight;
        app.applySvgTransform();
      } else if (placed.view === "3dworld" && worldReady()) {
        map3d.yaw = c[0];
        map3d.pitch = clamp(c[1], -1.54, 1.54);
        map3d.dist = clamp(c[2], 0.08, 4.6);
        map3d.target = c.slice(3).map((n) => clamp(n, -50, 50));
      }
    }

    const CAM_SIZE = { blueprint: 3, "3dworld": 6, "3d": 5, svg: 3 };

    async function restore(p, hash) {
      const id = p.get("map").trim().toLowerCase();
      const view = has(VIEWS, p.get("view") || "") ? p.get("view") : "blueprint";
      const isCurrent = () => isReady() && state.activeId === id && state.view === view;

      if (!isReady() || state.activeId !== id) return;
      if (state.view !== view) app.setViewMode(view);
      const detail = state.detail;
      const setActive = (sel, on) => $(sel)?.classList.toggle("active", on);
      const pick = (sel, key, value) =>
        $$(`${sel} .pill-btn`).forEach((b) => b.classList.toggle("active", b.dataset[key] === value));
      const readFlag = (key, apply) => {
        const v = p.get(key);
        if (v === "1" || v === "0") apply(v === "1");
      };

      // Floor, layers and colors
      const floor = wholeNumber(p.get("floor"), 1, detail.levels.length);
      state.activeLevel = floor === null ? -1 : floor - 1;
      if (p.has("layers")) {
        const on = new Set(p.get("layers").split("_"));
        for (const key of Object.keys(state.layers)) {
          state.layers[key] = on.has(key);
          setActive(`#layerChips .lchip[data-layer="${key}"]`, on.has(key));
        }
      }
      if (PALETTES.includes(p.get("pal"))) {
        state.palette = p.get("pal");
        map3d?.setPalette(state.palette);
        pick("#paletteGroup", "pal", state.palette);
      }

      // Options of the view modes
      readFlag("bots", (on) => {
        state.liveBots = on;
        ["#btnBotsToggle2d", "#btnBotsToggle3d", "#btnBotsToggleWorld"].forEach((sel) => setActive(sel, on));
      });
      readFlag("sweep", (on) => { state.radarSweep = on; setActive("#btnSweepToggle", on); });
      readFlag("links", (on) => { state.xrayPaths = on; setActive("#btnXrayPaths", on); });
      readFlag("arcs", (on) => { state.xrayArcs = on; setActive("#btnXrayArcs", on); });
      if (["x", "y"].includes(p.get("axis"))) {
        state.xrayAxis = p.get("axis");
        pick("#xrayAxisGroup", "axis", state.xrayAxis);
      }
      if (map3d) {
        readFlag("cut", (on) => { map3d.cutaway = on; setActive("#btn3dCutaway", on); });
        readFlag("roofs", (on) => { map3d.showRoofs = on; setActive("#btn3dRoofs", on); });
        const style = wholeNumber(p.get("style"), 0, 2);
        if (style !== null) {
          map3d.style = style;
          pick("#world3dStyleGroup", "style", String(style));
        }
      }
      const explode = wholeNumber(p.get("explode"), 0, 260);
      if (explode !== null) {
        state.explode = explode / 100;
        $("#explodeSlider").value = String(explode);
        $("#explodeVal").textContent = `${explode}%`;
      }
      state.svgSheetIdx = (wholeNumber(p.get("sheet"), 1, detail.svgs.length) || 1) - 1;
      if ("activeOnsSetup" in state) {
        state.activeOnsSetup = (wholeNumber(p.get("setup"), 1, detail.linkSetups?.length || 0) || 1) - 1;
      }
      if ("activeMoveKind" in state) {
        const kind = p.get("moves");
        const known = kind === "OFF" || (detail.ut4Moves || []).some((m) => m[0] === kind);
        state.activeMoveKind = known ? kind : "ALL";
      }

      // Bot route or ruler
      const nodes = detail.nav.nodes.length;
      const route = view === "blueprint" ? (p.get("route") || "").split("_").map((n) => wholeNumber(n, 0, nodes - 1)) : [null];
      const ruler = view === "blueprint" && "rulerMode" in state ? unpack(p.get("ruler"), 4) : null;
      state.routeMode = route.length <= 2 && route.every((n) => n !== null);
      state.routeStart = state.routeMode ? route[0] : null;
      state.routeEnd = state.routeMode && route.length === 2 ? route[1] : null;
      state.routePath = state.routeEnd === null ? null : app.computeShortestPath(state.routeStart, state.routeEnd);
      if ("rulerMode" in state) {
        state.rulerMode = Boolean(ruler) && !state.routeMode;
        state.rulerA = state.rulerMode ? ruler.slice(0, 2) : null;
        state.rulerB = state.rulerMode ? ruler.slice(2) : null;
        setActive("#btnRulerTool", state.rulerMode);
      }
      setActive("#btnRouteTool", state.routeMode);
      canvasWrap.classList.toggle("route-mode", state.routeMode || Boolean(state.rulerMode));

      // An orbiting camera would leave the shared angle at once
      if (view === "3d" || view === "3dworld") {
        state.autoOrbit = false;
        if (map3d) map3d.autoOrbit = false;
        setActive("#btnAutoOrbit", false);
        setActive("#btnAutoOrbitWorld", false);
      }

      state.pingLabel = p.get("ping") || null;
      app.refresh(detail);
      if (state.pingLabel && !$$("[data-ping]").some((el) => el.dataset.ping === state.pingLabel)) {
        state.pingLabel = null;
        app.refresh(detail);
      }

      linkedMap = id;
      history.replaceState(null, "", hash);

      const cam = CAM_SIZE[view] ? unpack(p.get("cam"), CAM_SIZE[view]) : null;
      if (!cam) return;
      placed = { map: id, view, cam };
      const mine = placed;
      if (view === "3dworld") await app.ensure3DWorldLoaded(detail);
      if (view === "svg") await $("#officialSvgImg").decode().catch(() => {});
      if (placed === mine && isCurrent()) placeCamera();
    }

    // Call before the map loads. Returns the step to run once it has loaded, or null.
    function readHash() {
      const hash = window.location.hash;
      if (hash.toLowerCase() === FAV_HASH) {
        openFavorites();
        return () => { if (favDialog.el.open) history.replaceState(null, "", FAV_HASH); };
      }
      const p = parseShared(hash);
      if (!p || !state.mapsById.has(p.get("map").trim().toLowerCase())) return null;
      return () => restore(p, hash);
    }

    // Once a complete link is in the address bar, keep it true while the visitor moves on
    function scheduleLink() {
      if (linkedMap === null) return;
      clearTimeout(linkTimer);
      linkTimer = setTimeout(() => {
        if (!isReady() || state.activeId !== linkedMap || state.dragging) return;
        if (state.view === "3dworld" && !worldReady()) return;
        history.replaceState(null, "", sharedHash());
      }, 500);
    }

    const release = (e) => {
      if (e.type === "keydown" && e.target.closest?.("dialog, input, select, textarea")) return;
      placed = null;
    };
    canvasWrap.addEventListener("pointerdown", release, true);
    canvasWrap.addEventListener("wheel", release, { capture: true, passive: true });
    window.addEventListener("keydown", release, true);
    for (const type of ["click", "pointerup", "wheel", "input"]) {
      $("#observatory").addEventListener(type, (e) => {
        if (e.target.closest("#viewTools")) return;
        if (placed && placed.view !== state.view) placed = null;
        scheduleLink();
      }, { passive: true });
    }
    window.addEventListener("keyup", scheduleLink);
    new ResizeObserver(placeCamera).observe(canvasWrap);

    // ---------- Share ----------
    const shareDialog = makeDialog("shareDialog", "Share this view");
    shareDialog.body.innerHTML = `
      <label for="shareLink">Your browser did not allow copying. Copy this link yourself:</label>
      <input type="text" id="shareLink" class="vt-input" readonly>`;

    $("#btnShareView").addEventListener("click", async () => {
      if (!isReady() || (state.view === "3dworld" && map3d?.supported && !worldReady())) {
        flashShare("Still loading", false);
        say("The map is still loading. Try again in a moment.");
        return;
      }
      const hash = sharedHash();
      const url = window.location.href.split(/[?#]/)[0] + hash;
      linkedMap = state.activeId;
      history.replaceState(null, "", hash);
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        $("#shareLink").value = url;
        shareDialog.open();
        $("#shareLink").focus();
        $("#shareLink").select();
        return;
      }
      say("");
      requestAnimationFrame(() => say("Link to this view copied."));
      flashShare("Link copied", true);
    });

    // ---------- Favorites ----------
    const favDialog = makeDialog("favoritesDialog", "My favorites");

    function renderFavorites() {
      const list = favorites.read();
      const note = favorites.blocked
        ? "Your browser blocks storage, so this list is gone when you leave the page."
        : "Saved in this browser only.";
      const groups = Object.keys(ERAS).map((key) => {
        const items = list.filter((f) => f.era === key).sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id)));
        if (!items.length) return "";
        return `
          <section aria-labelledby="fav-${key}">
            <h3 id="fav-${key}">${ERAS[key].name}</h3>
            <ul class="vt-favs">${items.map((f) => {
              const name = esc(f.name || f.id);
              const here = f.era === era && f.id === state.activeId;
              return `
              <li>
                <a href="${esc(mapUrl(f.era, f.id))}" data-fav-open="${f.era}"${here ? ' aria-current="true"' : ""}><strong>${name}</strong>${f.title ? `<span>${esc(f.title)}</span>` : ""}</a>
                <button type="button" data-fav-era="${f.era}" data-fav-id="${esc(f.id)}" aria-label="Remove ${name} (${ERAS[f.era].code}) from favorites">Remove</button>
              </li>`;
            }).join("")}</ul>
          </section>`;
      });
      favDialog.body.innerHTML = list.length
        ? `${groups.join("")}<p class="vt-note">${note}</p>`
        : `<p>No favorites yet. Open a map and choose <strong>Favorite</strong> to keep it here. The list covers all six games.</p><p class="vt-note">${note}</p>`;
    }

    function openFavorites() {
      renderFavorites();
      favDialog.open();
    }

    function refreshBar() {
      const map = activeMap();
      const saved = Boolean(map) && favorites.has(era, map.id);
      const fav = $("#btnFavorite");
      fav.setAttribute("aria-pressed", String(saved));
      fav.title = saved ? "Remove this map from your favorites" : "Save this map in your favorites";
      $("#favoritesCount").textContent = String(favorites.read().length);
      if (map) {
        const link = $("#linkCompare");
        link.href = compareUrl(era, map.id);
        link.title = `Compare ${map.name} with another map`;
      }
    }

    $("#btnFavorite").addEventListener("click", () => {
      const map = activeMap();
      if (!map) return;
      const saved = favorites.has(era, map.id);
      if (saved) favorites.remove(era, map.id);
      else favorites.add(era, map);
      refreshBar();
      say(saved ? `${map.name} removed from favorites.` : `${map.name} saved in favorites.`);
    });
    $("#btnFavoritesList").addEventListener("click", openFavorites);

    favDialog.body.addEventListener("click", (e) => {
      const remove = e.target.closest("[data-fav-id]");
      if (remove) {
        const index = $$("[data-fav-id]", favDialog.body).indexOf(remove);
        favorites.remove(remove.dataset.favEra, remove.dataset.favId);
        renderFavorites();
        refreshBar();
        const left = $$("[data-fav-id]", favDialog.body);
        (left[Math.min(index, left.length - 1)] || $("[data-vt-close]", favDialog.el)).focus();
        return;
      }
      const open = e.target.closest("[data-fav-open]");
      if (!open || e.ctrlKey || e.metaKey || e.shiftKey || open.dataset.favOpen !== era) return;
      // Same page: the link changes the hash and the viewer loads the map
      favDialog.el.close();
      if (document.fullscreenElement) return;
      $("#observatory").scrollIntoView({ block: "start" });
    });
    favDialog.el.addEventListener("close", () => {
      if (window.location.hash.toLowerCase() === FAV_HASH) app.syncHash();
    });
    window.addEventListener("storage", (e) => {
      if (e.key !== FAV_KEY && e.key !== null) return;
      refreshBar();
      if (favDialog.el.open) renderFavorites();
    });

    // ---------- Report ----------
    const reportDialog = makeDialog("reportDialog", "Report a map");

    $("#btnReportMap").addEventListener("click", () => {
      const map = activeMap();
      if (!map) return;
      const game = ERAS[era];
      const hash = isReady() ? sharedHash() : `#map=${encodeURIComponent(map.id)}`;
      const link = `${SITE_BASE}${era}/${hash}`;
      const floor = state.activeLevel >= 0 ? `floor ${state.activeLevel + 1}` : "all floors";
      const wrong = issueUrl(`[Map Atlas] ${game.code} ${map.name}: incorrect map`, [
        `**Game:** ${game.name}`,
        `**Map:** ${map.name}${map.title ? ` (${map.title})` : ""}, id \`${map.id}\``,
        `**View:** ${VIEWS[state.view]}, ${floor}`,
        `**Link:** ${link}`,
        "",
        "**What is wrong?**",
        "",
      ]);
      const missing = issueUrl(`[Map Atlas] ${game.code}: missing map`, [
        `**Game:** ${game.name}`,
        "**Name of the missing map:** ",
        "**Where the map comes from (retail, bonus pack, community):** ",
        "",
        `Reported from: ${SITE_BASE}${era}/#map=${encodeURIComponent(map.id)}`,
        "",
      ]);
      reportDialog.body.innerHTML = `
        <p>This opens a prepared GitHub issue. You need a GitHub account, and nothing is sent until you submit it there.</p>
        <div class="vt-choices">
          <a id="linkReportIncorrect" href="${esc(wrong)}" target="_blank" rel="noopener"><strong>${esc(map.name)} is incorrect</strong><span>Wrong floors, items, names or 3D model. Your current view is linked.</span></a>
          <a id="linkReportMissing" href="${esc(missing)}" target="_blank" rel="noopener"><strong>A ${game.code} map is missing</strong><span>Tell us which map the atlas should have.</span></a>
        </div>`;
      reportDialog.open();
    });

    refreshBar();
    return {
      readHash,
      // The viewer selected a map
      mapChanged() {
        if (state.activeId !== linkedMap) linkedMap = null;
        placed = null;
        refreshBar();
      },
    };
  }

  window.UTViewTools = { mount, parseShared, mapUrl, compareUrl, FAV_KEY };
})();
