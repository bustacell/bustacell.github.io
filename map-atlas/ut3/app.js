/* UT3 Map Atlas — Interactive UE3 Blueprint Observatory Engine */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const UU_PER_M = 52.5;
  const UT3_RUN_SPEED = 440.0; // standard UT3 ground speed in uu/s

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const fmtInt = (n) => Number(n || 0).toLocaleString("en-US");
  const uuToM = (uu) => (uu / UU_PER_M).toFixed(1);

  const MODE_META = {
    DM:   { label: "Deathmatch",          cls: "mode-dm",   color: "#ffbe3b" },
    WAR:  { label: "Warfare",             cls: "mode-war",  color: "#84f55a" },
    CTF:  { label: "Capture the Flag",    cls: "mode-ctf",  color: "#38e2ff" },
    VCTF: { label: "Vehicle CTF",         cls: "mode-vctf", color: "#ff7b29" },
  };

  const CAT_COL = {
    weapon: "#f8fafc",
    health: "#5cdc8c",
    armor: "#fac446",
    ammo: "#96aac8",
    adrenaline: "#64f0e8",
    powerup: "#ec5cdc",
    teleporter: "#6ce6ff",
    jumppad: "#ff963c",
    lift: "#9bb8ff",
    flag: "#ff5263",
    spawn: "#eb4840",
    controlpoint: "#d86dff",
    objective: "#3ee6a8",
    core: "#ff5a48",
    node: "#84f55a",
    goal: "#ff8c38",
    bomb: "#ffbe3b",
    vehicle: "#ff8c38",
    turret: "#ffb366",
    orb: "#52e5ff",
    deployable: "#ff9e52",
  };

  const TEAM_COL = {
    0: "#ef4840",
    1: "#408cf5",
    2: "#5ac878",
    3: "#f0c83c",
    255: "#c8ced8",
  };

  const PALETTES = {
    atlas: [
      [0.0, [22, 72, 92]],
      [0.45, [52, 120, 134]],
      [0.75, [150, 150, 128]],
      [1.0, [214, 176, 112]],
    ],
    holo: [
      [0.0, [10, 34, 62]],
      [0.45, [18, 84, 128]],
      [0.78, [34, 154, 198]],
      [1.0, [118, 236, 255]],
    ],
    thermal: [
      [0.0, [34, 24, 86]],
      [0.38, [122, 34, 124]],
      [0.72, [218, 86, 62]],
      [1.0, [255, 214, 112]],
    ],
  };

  function samplePalette(t, palName) {
    const stops = PALETTES[palName] || PALETTES.atlas;
    const clamped = Math.max(0, Math.min(1, t));
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (clamped <= t1) {
        const k = (clamped - t0) / (t1 - t0 || 1);
        const r = Math.round(c0[0] + (c1[0] - c0[0]) * k);
        const g = Math.round(c0[1] + (c1[1] - c0[1]) * k);
        const b = Math.round(c0[2] + (c1[2] - c0[2]) * k);
        return `rgb(${r},${g},${b})`;
      }
    }
    const last = stops[stops.length - 1][1];
    return `rgb(${last[0]},${last[1]},${last[2]})`;
  }

  // ==================== APP STATE ====================
  const state = {
    catalog: null,
    mapsById: new Map(),
    detailCache: new Map(),
    activeId: "dm-deck",
    detail: null,
    sortedFloors: [],
    activeOnsSetup: 0,
    view: "blueprint", // "blueprint" | "3d" | "xray" | "svg"
    activeLevel: -1,
    palette: "atlas",
    xrayAxis: "x",
    xrayPaths: true,
    xrayArcs: true,
    explode: 1.0,
    autoOrbit: true,
    radarSweep: false,
    liveBots: true,
    layers: {
      floors: true,
      paths: true,
      onslinks: true,
      vehicles: true,
      weapons: true,
      powerups: true,
      armor: true,
      health: true,
      specials: true,
      spawns: true,
      deployables: true,
      ammo: false,
      labels: false,
    },
    zoom2d: 1.0,
    panX: 0,
    panY: 0,
    yaw: -0.52,
    pitch: 0.62,
    zoom3d: 1.0,
    pan3dX: 0,
    pan3dY: 0,
    svgZoom: 1.0,
    svgPanX: 0,
    svgPanY: 0,
    svgSheetIdx: 0,
    dragging: false,
    dragMode: "orbit",
    dragMoved: false,
    lastPtr: null,
    hoverItem: null,
    pingLabel: null,
    // Bot route finder
    routeMode: false,
    routeStart: null,
    routeEnd: null,
    routePath: null,
    // Distance ruler tool
    rulerMode: false,
    rulerA: null, // [wx, wy]
    rulerB: null, // [wx, wy]
    // Live simulated bots
    bots: [],
    navAdj: [],
    // Gallery & Ledger filters
    galleryMode: "ALL",
    galleryTrait: "all",
    gallerySearch: "",
    sortKey: "name",
    sortDir: 1,
    heroVisible: true,
    animTime: 0,
  };

  const heroCanvas = $("#heroCanvas");
  const heroCtx = heroCanvas.getContext("2d");
  const webgl3dCanvas = $("#webgl3dCanvas");
  const stageCanvas = $("#stageCanvas");
  const ctx = stageCanvas.getContext("2d");
  const canvasWrap = $("#canvasWrap");
  const map3d = window.UTMap3DViewer && webgl3dCanvas ? new window.UTMap3DViewer(webgl3dCanvas) : null;

  let viewTools = null; // share, favorites, compare and report (../view-tools.js)

  // One load per map at a time: a second one would reset a restored camera
  let world3dJob = null;
  function ensure3DWorldLoaded(detail) {
    if (!world3dJob || world3dJob.id !== detail?.id) {
      const job = { id: detail?.id };
      job.done = load3DWorld(detail).finally(() => { if (world3dJob === job) world3dJob = null; });
      world3dJob = job;
    }
    return world3dJob.done;
  }

  async function load3DWorld(detail) {
    if (!map3d || !map3d.supported || !detail) return;
    if (map3d.mapId === detail.id) return;
    $("#stageLoading").hidden = false;
    try {
      await map3d.loadMap(detail.id, `data/m3d/${detail.id}.m3d.gz`, detail);
      map3d.setPalette(state.palette);
      map3d.autoOrbit = state.autoOrbit;
    } finally {
      $("#stageLoading").hidden = true;
    }
  }

  function resizeHeroCanvas() {
    const r = heroCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    heroCanvas.width = Math.max(1, Math.floor(r.width * dpr));
    heroCanvas.height = Math.max(1, Math.floor(r.height * dpr));
    heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resizeStageCanvas() {
    const r = canvasWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    stageCanvas.width = Math.max(1, Math.floor(r.width * dpr));
    stageCanvas.height = Math.max(1, Math.floor(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ==================== HERO AMBIENT BLUEPRINT SCANNER ====================
  const heroFeatured = [];
  let heroClock = 0;

  function renderHero(dt) {
    if (!state.heroVisible || !heroFeatured.length) return;
    heroClock += dt;
    const period = 7.5;
    const idx = Math.floor(heroClock / period) % heroFeatured.length;
    const localT = (heroClock % period) / period;
    const map = heroFeatured[idx];

    const scanEl = $("#heroScanText");
    const desiredTag = `SCANNING · ${map.name.toUpperCase()} · ${map.title.toUpperCase()}`;
    if (scanEl && scanEl.textContent !== desiredTag) scanEl.textContent = desiredTag;

    const r = heroCanvas.parentElement.getBoundingClientRect();
    const W = r.width, H = r.height;
    heroCtx.clearRect(0, 0, W, H);

    let fade = 1.0;
    if (localT < 0.08) fade = localT / 0.08;
    else if (localT > 0.90) fade = (1 - localT) / 0.10;

    const boxW = W > 860 ? W * 0.62 : W * 0.92;
    const boxH = H * 0.68;
    const bx = W > 860 ? W * 0.35 : W * 0.04;
    const by = H * 0.14;
    const scale = Math.min(boxW / 400, boxH / 240);
    const ox = bx + (boxW - 400 * scale) * 0.5;
    const oy = by + (boxH - 240 * scale) * 0.5;

    const driftX = Math.sin(heroClock * 0.35) * 10;
    const driftY = Math.cos(heroClock * 0.28) * 7;

    heroCtx.save();
    heroCtx.globalAlpha = fade;
    heroCtx.translate(ox + driftX, oy + driftY);
    heroCtx.scale(scale, scale);

    const mm = MODE_META[map.mode] || MODE_META.DM;
    for (const d of map.thumb.paths) {
      const p = new Path2D(d);
      heroCtx.fillStyle = "rgba(38, 128, 158, 0.22)";
      heroCtx.fill(p);
      heroCtx.strokeStyle = mm.color;
      heroCtx.globalAlpha = fade * 0.62;
      heroCtx.lineWidth = 1.25 / scale;
      heroCtx.stroke(p);
      heroCtx.globalAlpha = fade;
    }

    const scanX = localT * 460 - 30;
    const grad = heroCtx.createLinearGradient(scanX - 55, 0, scanX + 4, 0);
    grad.addColorStop(0, "rgba(56, 226, 255, 0)");
    grad.addColorStop(0.85, "rgba(56, 226, 255, 0.16)");
    grad.addColorStop(1, "rgba(255, 190, 59, 0.68)");
    heroCtx.fillStyle = grad;
    heroCtx.fillRect(scanX - 55, 0, 59, 240);

    for (const [mx, my, cat, tm] of map.thumb.marks) {
      const dist = Math.abs(mx - scanX);
      const pulse = Math.max(0, 1 - dist / 48);
      const col = cat === "flag" ? (TEAM_COL[tm] || "#ff5263")
        : cat === "powerup" ? "#ec5cdc"
        : cat === "controlpoint" ? "#84f55a"
        : cat === "objective" ? "#3ee6a8"
        : "#ffbe3b";

      heroCtx.beginPath();
      heroCtx.arc(mx, my, (2.6 + pulse * 3.8) / scale * 1.4, 0, Math.PI * 2);
      heroCtx.fillStyle = col;
      heroCtx.fill();

      if (pulse > 0.05) {
        heroCtx.beginPath();
        heroCtx.arc(mx, my, (6 + (1 - pulse) * 18) / scale * 1.3, 0, Math.PI * 2);
        heroCtx.strokeStyle = col;
        heroCtx.globalAlpha = fade * pulse * 0.8;
        heroCtx.lineWidth = 1.4 / scale;
        heroCtx.stroke();
        heroCtx.globalAlpha = fade;
      }
    }

    heroCtx.restore();
  }

  // ==================== DATA LOADING ====================
  async function loadMapDetail(id, scrollToObs = false) {
    const entry = state.mapsById.get(id);
    if (!entry) return;
    state.activeId = id;
    state.activeLevel = -1;
    state.activeOnsSetup = 0;
    state.pingLabel = null;
    state.routeStart = null;
    state.routeEnd = null;
    state.routePath = null;
    state.rulerA = null;
    state.rulerB = null;
    state.svgSheetIdx = 0;
    resetViewCamera();

    syncLocationHash(id, state.view);

    syncSelectionsUI();
    viewTools?.mapChanged();
    if (scrollToObs) {
      $("#observatory")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }
    $("#stageLoading").hidden = false;

    try {
      let detail = state.detailCache.get(id);
      if (!detail) {
        const res = await fetch(`data/maps/${id}.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        detail = await res.json();
        state.detailCache.set(id, detail);
      }
      if (state.activeId !== id) return; // another map was chosen meanwhile
      state.detail = detail;
      state.sortedFloors = detail.floors.slice().sort((a, b) => a[1] - b[1]);
      state.floorMeta = state.sortedFloors.map((f) => {
        const pts = f[0], z = f[1];
        let mx = 0, my = 0;
        for (let i = 0; i < pts.length; i++) { mx += pts[i][0]; my += pts[i][1]; }
        const inv = 1 / (pts.length || 1);
        let li = 0;
        for (let i = 0; i < detail.levels.length; i++) {
          if (z >= detail.levels[i].cut0 && z < detail.levels[i].cut1) { li = i; break; }
        }
        return { f, z, mx: mx * inv, my: my * inv, li };
      });
      buildNavGraph(detail);
      spawnBots(detail);
      updateObservatoryHeader(detail);
      renderOnsSetupBar(detail);
      renderDescription(detail);
      renderLevelStack(detail);
      renderAssaultObjectives(detail);
      renderManifest(detail);
      renderDossier(detail);
      renderSvgDownloads(detail);
      updateSvgViewer(detail);
      updateToolHud();
      if (state.view === "3dworld") {
        await ensure3DWorldLoaded(detail);
      }
    } catch (err) {
      console.error("Failed to load map:", id, err);
    } finally {
      $("#stageLoading").hidden = true;
    }

    if (scrollToObs) {
      $("#observatory").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function getActiveOnsLinks(detail) {
    if (!detail) return [];
    if (detail.linkSetups && detail.linkSetups.length) {
      const setup = detail.linkSetups[state.activeOnsSetup] || detail.linkSetups[0];
      return setup ? setup.links : [];
    }
    return detail.onsLinks || [];
  }

  function renderOnsSetupBar(detail) {
    const row = $("#onsSetupRow");
    const setups = detail.linkSetups || [];
    if (!setups.length) {
      row.hidden = true;
      return;
    }
    row.hidden = false;
    $("#onsSetupPills").innerHTML = setups
      .map(
        (s, i) =>
          `<button class="pill-btn ${i === state.activeOnsSetup ? "active" : ""}" data-ons-idx="${i}" type="button">${esc(s.name)} (${s.links.length})</button>`
      )
      .join("");
  }

  function buildNavGraph(detail) {
    const n = detail.nav.nodes.length;
    const adj = Array.from({ length: n }, () => []);
    const seen = new Set();
    for (const [a, b, dist] of detail.nav.edges) {
      if (a >= 0 && b >= 0 && a < n && b < n && a !== b) {
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (seen.has(key)) continue;
        seen.add(key);
        adj[a].push([b, dist]);
        adj[b].push([a, dist]);
      }
    }
    state.navAdj = adj;
  }

  function spawnBots(detail) {
    state.bots = [];
    const nodes = detail.nav.nodes;
    const adj = state.navAdj;
    if (!nodes.length) return;
    const valid = [];
    for (let i = 0; i < nodes.length; i++) {
      if (adj[i].length > 0) valid.push(i);
    }
    if (!valid.length) return;

    const botColors = ["#38e2ff", "#ffbe3b", "#3ee6a8", "#ff4f79", "#b78cff", "#84f55a", "#ff8c38", "#6ce6ff"];
    const count = Math.min(10, Math.max(4, Math.floor(valid.length / 22)));
    for (let i = 0; i < count; i++) {
      const start = valid[Math.floor((i / count) * valid.length) % valid.length];
      const nbrs = adj[start];
      const next = nbrs[Math.floor(Math.random() * nbrs.length)][0];
      const nt = nodes[start][3] || 0;
      const baseSpeed = nt === 2 ? 1050 : nt === 1 ? 780 : 420;
      state.bots.push({
        from: start,
        to: next,
        prev: -1,
        t: Math.random(),
        speed: baseSpeed + Math.random() * 140,
        color: nt === 2 ? "#c084fc" : nt === 1 ? "#ff8c38" : botColors[i % botColors.length],
        trail: [],
      });
    }
  }

  function stepBots(dt) {
    if (!state.detail || !state.liveBots || !state.bots.length) return;
    const nodes = state.detail.nav.nodes;
    const adj = state.navAdj;

    for (const bot of state.bots) {
      const pa = nodes[bot.from];
      const pb = nodes[bot.to];
      if (!pa || !pb) continue;
      const segDist = Math.max(32, Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]));
      const nt = Math.max(pa[3] || 0, pb[3] || 0);
      const spd = nt === 2 ? 1150 : nt === 1 ? 820 : bot.speed;
      bot.t += (spd * dt) / segDist;
      if (bot.t >= 1) {
        bot.t -= 1;
        bot.prev = bot.from;
        bot.from = bot.to;
        const nbrs = adj[bot.from];
        if (nbrs && nbrs.length) {
          const filtered = nbrs.length > 1 ? nbrs.filter(([id]) => id !== bot.prev) : nbrs;
          const choices = filtered.length ? filtered : nbrs;
          bot.to = choices[Math.floor(Math.random() * choices.length)][0];
        }
      }
      const na = nodes[bot.from];
      const nb = nodes[bot.to];
      if (!na || !nb) continue;
      const x = na[0] + (nb[0] - na[0]) * bot.t;
      const y = na[1] + (nb[1] - na[1]) * bot.t;
      const z = na[2] + (nb[2] - na[2]) * bot.t;
      bot.pos = [x, y, z];
      bot.trail.push([x, y, z]);
      if (bot.trail.length > 26) bot.trail.shift();
    }
  }

  // ==================== DIJKSTRA SHORTEST BOT ROUTE ====================
  function findNearestNavNode(wx, wy) {
    const nodes = state.detail.nav.nodes;
    let best = -1, bestD = Infinity;
    const lev = state.activeLevel >= 0 ? state.detail.levels[state.activeLevel] : null;
    for (let i = 0; i < nodes.length; i++) {
      if (!state.navAdj[i].length) continue;
      const [nx, ny, nz] = nodes[i];
      if (lev && !zInLevel(nz, lev)) continue;
      const d = (nx - wx) ** 2 + (ny - wy) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best === -1) {
      for (let i = 0; i < nodes.length; i++) {
        if (!state.navAdj[i].length) continue;
        const [nx, ny] = nodes[i];
        const d = (nx - wx) ** 2 + (ny - wy) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    return best;
  }

  function computeShortestPath(startIdx, endIdx) {
    const n = state.detail.nav.nodes.length;
    const dist = new Float64Array(n).fill(Infinity);
    const prev = new Int32Array(n).fill(-1);
    const vis = new Uint8Array(n);
    dist[startIdx] = 0;

    for (let iter = 0; iter < n; iter++) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) {
        if (!vis[i] && dist[i] < best) { best = dist[i]; u = i; }
      }
      if (u === -1 || u === endIdx) break;
      vis[u] = 1;
      for (const [v, w] of state.navAdj[u]) {
        const alt = dist[u] + w;
        if (alt < dist[v]) {
          dist[v] = alt;
          prev[v] = u;
        }
      }
    }

    if (!isFinite(dist[endIdx])) return null;
    const path = [];
    for (let cur = endIdx; cur !== -1; cur = prev[cur]) path.push(cur);
    path.reverse();
    const nodes = state.detail.nav.nodes;
    const dz = Math.abs(nodes[endIdx][2] - nodes[startIdx][2]);
    return { nodes: path, distUU: Math.round(dist[endIdx]), hops: path.length - 1, dz: Math.round(dz) };
  }

  function updateToolHud() {
    const hud = $("#routeHud");
    if (!state.routeMode && !state.rulerMode) {
      hud.hidden = true;
      return;
    }
    hud.hidden = false;

    if (state.rulerMode) {
      if (!state.rulerA) {
        $("#routeTag").textContent = "RULER · POINT 1 / 2";
        $("#routeTitle").textContent = "Click anywhere on the floor plan";
        $("#routeMetrics").innerHTML = `
          <div><span class="fm-k">SCALE</span><span class="fm-v">52.5 UU = 1.0 m</span></div>
          <div><span class="fm-k">MODE</span><span class="fm-v">Line-of-Sight Distance</span></div>
        `;
      } else if (!state.rulerB) {
        $("#routeTag").textContent = "RULER · POINT 2 / 2";
        $("#routeTitle").textContent = "Click second point to measure";
        $("#routeMetrics").innerHTML = `
          <div><span class="fm-k">POINT A</span><span class="fm-v">${Math.round(state.rulerA[0])}, ${Math.round(state.rulerA[1])}</span></div>
          <div><span class="fm-k">STATUS</span><span class="fm-v">Awaiting point B…</span></div>
        `;
      } else {
        const distUU = Math.round(Math.hypot(state.rulerB[0] - state.rulerA[0], state.rulerB[1] - state.rulerA[1]));
        const runSec = (distUU / UT3_RUN_SPEED).toFixed(2);
        const mantaSec = (distUU / 1200).toFixed(2);
        const raptorSec = (distUU / 1550).toFixed(2);
        $("#routeTag").textContent = "LINE-OF-SIGHT MEASURE";
        $("#routeTitle").textContent = `${uuToM(distUU)} m (${fmtInt(distUU)} UU)`;
        $("#routeMetrics").innerHTML = `
          <div><span class="fm-k">ON FOOT (440)</span><span class="fm-v">${runSec} s</span></div>
          <div><span class="fm-k">MANTA (1200)</span><span class="fm-v">${mantaSec} s</span></div>
          <div><span class="fm-k">RAPTOR (1550)</span><span class="fm-v">${raptorSec} s</span></div>
          <div><span class="fm-k">ACTION</span><span class="fm-v">Click to measure new</span></div>
        `;
      }
      return;
    }

    // Bot route mode
    if (state.routeStart === null) {
      $("#routeTag").textContent = "STEP 1 / 2";
      $("#routeTitle").textContent = "Click a start location on the map";
      $("#routeMetrics").innerHTML = `
        <div><span class="fm-k">GRAPH</span><span class="fm-v">${state.detail ? fmtInt(state.detail.nav.nodes.length) : 0} nodes</span></div>
        <div><span class="fm-k">REACH SPECS</span><span class="fm-v">${state.detail ? fmtInt(state.detail.nav.edges.length) : 0} links</span></div>
      `;
    } else if (state.routeEnd === null) {
      $("#routeTag").textContent = "STEP 2 / 2";
      $("#routeTitle").textContent = "Click destination to trace path";
      $("#routeMetrics").innerHTML = `
        <div><span class="fm-k">START NODE</span><span class="fm-v">#${state.routeStart}</span></div>
        <div><span class="fm-k">STATUS</span><span class="fm-v">Awaiting target…</span></div>
      `;
    } else if (!state.routePath) {
      $("#routeTag").textContent = "NO PATH";
      $("#routeTitle").textContent = "Disconnected nav islands";
      $("#routeMetrics").innerHTML = `
        <div><span class="fm-k">HINT</span><span class="fm-v">Click to pick new start</span></div>
      `;
    } else {
      const rp = state.routePath;
      const runSec = (rp.distUU / UT3_RUN_SPEED).toFixed(2);
      $("#routeTag").textContent = "OPTIMAL BOT ROUTE";
      $("#routeTitle").textContent = `${uuToM(rp.distUU)} m (${fmtInt(rp.distUU)} UU)`;
      $("#routeMetrics").innerHTML = `
        <div><span class="fm-k">EST. RUN TIME</span><span class="fm-v">${runSec} s</span></div>
        <div><span class="fm-k">WAYPOINTS</span><span class="fm-v">${rp.hops} hops</span></div>
        <div><span class="fm-k">ELEVATION ΔZ</span><span class="fm-v">${rp.dz} UU (${uuToM(rp.dz)} m)</span></div>
        <div><span class="fm-k">ACTION</span><span class="fm-v">Click to trace new</span></div>
      `;
    }
  }

  // ==================== LEVEL HELPERS ====================
  function zInLevel(z, lev, lift = 48) {
    if (!lev) return true;
    return z - lift >= lev.cut0 && z - lift < lev.cut1;
  }

  function floorInLevel(z, lev) {
    if (!lev) return true;
    return z >= lev.cut0 && z < lev.cut1;
  }

  // ==================== 2D BLUEPRINT PROJECTION & RENDER ====================
  function get2DTransform(detail, W, H) {
    const [minx, miny, , maxx, maxy] = detail.bounds;
    const dx = Math.max(100, maxx - minx);
    const dy = Math.max(100, maxy - miny);
    const pad = 54;
    const baseScale = Math.min((W - pad * 2) / dx, (H - pad * 2) / dy);
    const s = baseScale * state.zoom2d;
    const cx = (minx + maxx) * 0.5;
    const cy = (miny + maxy) * 0.5;
    const ox = W * 0.5 + state.panX - cx * s;
    const oy = H * 0.5 + state.panY - cy * s;
    return {
      s,
      toScreen: (x, y) => [ox + x * s, oy + y * s],
      toWorld: (sx, sy) => [(sx - ox) / s, (sy - oy) / s],
    };
  }

  function renderBlueprint2D(detail, W, H, t) {
    const tf = get2DTransform(detail, W, H);
    const s = tf.s;
    const lev = state.activeLevel >= 0 ? detail.levels[state.activeLevel] : null;
    const [minx, miny, minz, maxx, maxy, maxz] = detail.bounds;

    // Adaptive Unreal grid (512 UU on indoor maps, 2048 UU on huge outdoor ONS terrain)
    const span = Math.max(maxx - minx, maxy - miny);
    const g = span > 14000 ? 2048 : span > 7000 ? 1024 : 512;
    ctx.save();
    ctx.strokeStyle = state.palette === "holo" ? "rgba(56, 226, 255, 0.08)" : "rgba(120, 155, 205, 0.075)";
    ctx.lineWidth = 1;
    const gx0 = Math.floor((minx - g * 2) / g) * g;
    const gx1 = Math.ceil((maxx + g * 2) / g) * g;
    const gy0 = Math.floor((miny - g * 2) / g) * g;
    const gy1 = Math.ceil((maxy + g * 2) / g) * g;
    ctx.beginPath();
    for (let x = gx0; x <= gx1; x += g) {
      const [sx] = tf.toScreen(x, 0);
      if (sx < -2 || sx > W + 2) continue;
      ctx.moveTo(sx, 0); ctx.lineTo(sx, H);
    }
    for (let y = gy0; y <= gy1; y += g) {
      const [, sy] = tf.toScreen(0, y);
      if (sy < -2 || sy > H + 2) continue;
      ctx.moveTo(0, sy); ctx.lineTo(W, sy);
    }
    ctx.stroke();

    // Ghost levels below when slicing
    if (state.layers.floors && lev) {
      ctx.fillStyle = "rgba(30, 44, 66, 0.45)";
      ctx.strokeStyle = "rgba(90, 120, 160, 0.35)";
      ctx.lineWidth = 1;
      for (const lv of detail.levels) {
        if (lv.idx >= lev.idx) continue;
        for (const ring of lv.rings) {
          ctx.beginPath();
          for (let i = 0; i < ring.length; i++) {
            const [sx, sy] = tf.toScreen(ring[i][0], ring[i][1]);
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Active walkable floors (pre-sorted by Z on map load)
    if (state.layers.floors) {
      const mine = lev ? state.sortedFloors.filter((f) => floorInLevel(f[1], lev)) : state.sortedFloors;
      let zlo = minz, zhi = maxz;
      if (mine.length > 2) {
        zlo = mine[Math.floor(0.02 * (mine.length - 1))][1];
        zhi = mine[Math.floor(0.98 * (mine.length - 1))][1];
      }
      const zSpan = Math.max(1, zhi - zlo);
      for (const [pts, z] of mine) {
        const col = samplePalette((z - zlo) / zSpan, state.palette);
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const [sx, sy] = tf.toScreen(pts[i][0], pts[i][1]);
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }

      // Crisp walkable outline rings
      ctx.strokeStyle = state.palette === "holo" ? "rgba(155, 242, 255, 0.92)" : "rgba(226, 234, 245, 0.88)";
      ctx.lineWidth = 1.5;
      const ringLevels = lev ? [lev] : detail.levels;
      for (const lv of ringLevels) {
        for (const ring of lv.rings) {
          ctx.beginPath();
          for (let i = 0; i < ring.length; i++) {
            const [sx, sy] = tf.toScreen(ring[i][0], ring[i][1]);
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // Movers / Lifts
    if (state.layers.specials) {
      for (const mv of detail.movers) {
        if (lev && !zInLevel(mv.z, lev) && !(mv.lift && zInLevel(mv.z + mv.r, lev))) continue;
        ctx.beginPath();
        let cx = 0, cy = 0;
        for (let i = 0; i < mv.p.length; i++) {
          const [sx, sy] = tf.toScreen(mv.p[i][0], mv.p[i][1]);
          cx += sx; cy += sy;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = mv.lift ? "rgba(62, 86, 138, 0.78)" : "rgba(55, 62, 80, 0.65)";
        ctx.fill();
        ctx.strokeStyle = mv.lift ? "#9bb8ff" : "#8c96a8";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (mv.lift && mv.p.length) {
          cx /= mv.p.length; cy /= mv.p.length;
          const isLiftPinged = state.pingLabel === "cat:lift";
          if (isLiftPinged) {
            const phase = (t * 1.4) % 1;
            ctx.beginPath();
            ctx.arc(cx, cy, 8 + phase * 36, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 79, 121, ${(1 - phase) * 0.95})`;
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
          if (state.layers.labels || isLiftPinged) {
            drawPillLabel(ctx, cx, cy + 14, `LIFT ${mv.r >= 0 ? "+" : ""}${mv.r}`, "#9bb8ff", isLiftPinged ? 11 : 9.5, "center", isLiftPinged);
          }
        }
      }
    }

    // Bot Path Network (color-coded: infantry cyan, road amber, flying violet)
    if (state.layers.paths) {
      const nodes = detail.nav.nodes;
      const footEdges = [];
      const roadEdges = [];
      const airEdges = [];
      for (const [a, b] of detail.nav.edges) {
        const na = nodes[a], nb = nodes[b];
        if (!na || !nb) continue;
        if (lev && (!zInLevel(na[2], lev) || !zInLevel(nb[2], lev))) continue;
        const kind = Math.max(na[3] || 0, nb[3] || 0);
        if (kind === 2) airEdges.push([na, nb]);
        else if (kind === 1) roadEdges.push([na, nb]);
        else footEdges.push([na, nb]);
      }

      const drawEdgeBatch = (list, style, lw) => {
        if (!list.length) return;
        ctx.strokeStyle = style;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (const [na, nb] of list) {
          const [ax, ay] = tf.toScreen(na[0], na[1]);
          const [bx, by] = tf.toScreen(nb[0], nb[1]);
          ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
        }
        ctx.stroke();
      };
      drawEdgeBatch(footEdges, "rgba(92, 210, 255, 0.22)", 1);
      drawEdgeBatch(roadEdges, "rgba(255, 174, 66, 0.34)", 1.35);
      drawEdgeBatch(airEdges, "rgba(192, 132, 252, 0.3)", 1.15);
    }

    // Onslaught PowerNode Link Lattice (animated energy conduits!)
    const onsLinks = getActiveOnsLinks(detail);
    if (state.layers.onslinks && onsLinks.length) {
      ctx.save();
      for (const [a, b] of onsLinks) {
        const [ax, ay] = tf.toScreen(a[0], a[1]);
        const [bx, by] = tf.toScreen(b[0], b[1]);
        // Outer glow
        ctx.beginPath();
        ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(132, 245, 90, 0.22)";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.stroke();
        // Crisp energy beam
        ctx.beginPath();
        ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
        ctx.strokeStyle = "#84f55a";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -t * 36;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Assault Objective Progression Chain
    if (state.layers.specials && detail.mode === "AS") {
      const objs = detail.things.filter((it) => it.c === "objective" && it.ord > 0).sort((a, b) => a.ord - b.ord);
      if (objs.length > 1) {
        ctx.save();
        ctx.beginPath();
        objs.forEach((o, i) => {
          const [ox, oy] = tf.toScreen(o.x, o.y);
          if (i === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
        });
        ctx.strokeStyle = "rgba(62, 230, 168, 0.48)";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -t * 24;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Live AI Bot Swarm
    if (state.liveBots && state.bots.length) {
      for (const bot of state.bots) {
        if (!bot.pos) continue;
        if (lev && !zInLevel(bot.pos[2], lev)) continue;
        if (bot.trail.length > 1) {
          ctx.beginPath();
          for (let i = 0; i < bot.trail.length; i++) {
            const [sx, sy] = tf.toScreen(bot.trail[i][0], bot.trail[i][1]);
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = bot.color;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const [bx, by] = tf.toScreen(bot.pos[0], bot.pos[1]);
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = bot.color;
        ctx.shadowColor = bot.color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Tactical Radar Sweep
    if (state.radarSweep) {
      const [rcx, rcy] = tf.toScreen((minx + maxx) * 0.5, (miny + maxy) * 0.5);
      const rad = Math.max(W, H) * 0.6;
      const ang = (t * 0.85) % (Math.PI * 2);
      ctx.save();
      ctx.translate(rcx, rcy);
      ctx.rotate(ang);
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, rad);
      grad.addColorStop(0, "rgba(56, 226, 255, 0.2)");
      grad.addColorStop(1, "rgba(56, 226, 255, 0)");
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, rad, -0.45, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(rad, 0);
      ctx.strokeStyle = "rgba(56, 226, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Distance Ruler overlay
    if (state.rulerMode) {
      if (state.rulerA && state.rulerB) {
        const [ax, ay] = tf.toScreen(state.rulerA[0], state.rulerA[1]);
        const [bx, by] = tf.toScreen(state.rulerB[0], state.rulerB[1]);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(82, 211, 255, 0.32)";
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.strokeStyle = "#52d3ff";
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        const distUU = Math.round(Math.hypot(state.rulerB[0] - state.rulerA[0], state.rulerB[1] - state.rulerA[1]));
        drawPillLabel(ctx, (ax + bx) * 0.5, (ay + by) * 0.5 - 14, `${uuToM(distUU)} m (${fmtInt(distUU)} UU)`, "#52d3ff", 11, "center", true);
        ctx.restore();
      }
      if (state.rulerA) {
        const [ax, ay] = tf.toScreen(state.rulerA[0], state.rulerA[1]);
        drawRoutePin(ctx, ax, ay, "1", "#52d3ff");
      }
      if (state.rulerB) {
        const [bx, by] = tf.toScreen(state.rulerB[0], state.rulerB[1]);
        drawRoutePin(ctx, bx, by, "2", "#ffbe3b");
      }
    }

    // Shortest Bot Route overlay
    if (state.routeMode) {
      const nodes = detail.nav.nodes;
      if (state.routePath && state.routePath.nodes.length > 1) {
        const pts = state.routePath.nodes.map((id) => tf.toScreen(nodes[id][0], nodes[id][1]));
        ctx.save();
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.strokeStyle = "rgba(255, 190, 59, 0.32)";
        ctx.lineWidth = 8;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.strokeStyle = "#ffbe3b";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -t * 48;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (state.routeStart !== null && nodes[state.routeStart]) {
        const [sx, sy] = tf.toScreen(nodes[state.routeStart][0], nodes[state.routeStart][1]);
        drawRoutePin(ctx, sx, sy, "A", "#3ee6a8");
      }
      if (state.routeEnd !== null && nodes[state.routeEnd]) {
        const [ex, ey] = tf.toScreen(nodes[state.routeEnd][0], nodes[state.routeEnd][1]);
        drawRoutePin(ctx, ex, ey, "B", "#ff4f79");
      }
    }

    // Items / Actors
    const order = [
      "ammo", "deployable", "jumppad", "teleporter", "health", "armor", "spawn", "orb",
      "turret", "vehicle", "weapon", "powerup", "controlpoint", "objective",
      "node", "bomb", "goal", "flag", "core",
    ];
    const sortedThings = detail.things.slice().sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c));
    const labelsToDraw = [];

    for (const it of sortedThings) {
      if (!isThingLayerOn(it.c)) continue;
      if (lev && !zInLevel(it.z, lev)) continue;
      const [sx, sy] = tf.toScreen(it.x, it.y);
      const isPinged = isThingPinged(it);
      const isHovered = state.hoverItem === it;

      drawThing2D(ctx, it, sx, sy, tf, lev, isHovered, isPinged);

      if (isPinged) {
        const phase = (t * 1.4) % 1;
        ctx.beginPath();
        ctx.arc(sx, sy, 8 + phase * 36, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 79, 121, ${(1 - phase) * 0.95})`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx, sy, 6 + ((phase + 0.5) % 1) * 32, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 190, 59, ${(1 - ((phase + 0.5) % 1)) * 0.8})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (state.layers.labels || isPinged) {
        const lbl = it.s || (isPinged ? it.l : "");
        const showCat =
          isPinged ||
          it.c === "weapon" || it.c === "powerup" || it.c === "flag" || it.c === "core" ||
          it.c === "node" || it.c === "goal" || it.c === "bomb" || it.c === "controlpoint" ||
          it.c === "objective" || it.c === "vehicle" || (it.c === "health" && it.s === "KEG") || it.c === "armor";
        if (lbl && showCat) {
          const spec = window.UTAtlasSymbols ? window.UTAtlasSymbols.classify(it, "ut3") : null;
          const col = spec ? spec.color : ((it.c === "flag" || it.c === "core" || it.c === "goal")
            ? (TEAM_COL[it.tm] || "#ff5263")
            : (CAT_COL[it.c] || "#fff"));
          const prio = isPinged ? 100
            : (it.c === "core" || it.c === "flag" || it.c === "goal" || it.c === "bomb") ? 90
            : (it.c === "node" || it.c === "controlpoint" || it.c === "objective") ? 82
            : it.c === "powerup" ? 72
            : it.cls.toLowerCase() === "redeemer" || it.cls.toLowerCase() === "painter" ? 68
            : it.c === "vehicle" ? 45 : 30;
          labelsToDraw.push([sx + 10, sy, lbl, col, isPinged, prio]);
        }
      }
    }

    // Greedy label collision nudging
    labelsToDraw.sort((a, b) => b[5] - a[5]);
    const placedBoxes = [];
    for (const [lx, ly, text, col, hi] of labelsToDraw) {
      const sz = hi ? 11 : 9.5;
      const bw = text.length * sz * 0.66 + 6;
      const bh = sz + 5;
      let py = ly;
      let ok = true;
      const overlaps = (yTry) =>
        placedBoxes.some(([bx, by, w, h]) => lx < bx + w && lx + bw > bx && yTry - bh * 0.5 < by + h * 0.5 && yTry + bh * 0.5 > by - h * 0.5);
      if (overlaps(py)) {
        const tries = [-13, 13, -25, 25, -37, 37];
        let found = false;
        for (const dy of tries) {
          if (!overlaps(ly + dy)) { py = ly + dy; found = true; break; }
        }
        if (!found && !hi) ok = false;
      }
      if (ok) {
        placedBoxes.push([lx, py, bw, bh]);
        drawPillLabel(ctx, lx, py, text, col, sz, "left", hi);
      }
    }

    // Scale bar (adaptive for large ONS maps)
    const targetUnits = span > 18000 ? 4096 : span > 9000 ? 2048 : 1024;
    const barPx = targetUnits * s;
    const clampedUnits = barPx > 220 ? targetUnits / 2 : barPx < 55 ? targetUnits * 2 : targetUnits;
    const actualPx = clampedUnits * s;
    const bx = 18, by = H - 26;
    ctx.strokeStyle = "rgba(226, 234, 245, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by - 6); ctx.lineTo(bx, by); ctx.lineTo(bx + actualPx, by); ctx.lineTo(bx + actualPx, by - 6);
    ctx.stroke();
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = "rgba(226, 234, 245, 0.85)";
    ctx.fillText(`${fmtInt(clampedUnits)} UU · ${uuToM(clampedUnits)} m`, bx, by - 10);

    ctx.restore();
  }

  function layerKeyForCat(cat) {
    if (cat === "weapon") return "weapons";
    if (cat === "powerup") return "powerups";
    if (cat === "armor") return "armor";
    if (cat === "health") return "health";
    if (cat === "ammo") return "ammo";
    if (cat === "deployable") return "deployables";
    if (cat === "spawn") return "spawns";
    if (cat === "vehicle" || cat === "turret") return "vehicles";
    return "specials"; // flag, core, node, goal, bomb, teleporter, jumppad, controlpoint, objective, lift
  }

  function isThingLayerOn(cat) {
    return !!state.layers[layerKeyForCat(cat)];
  }

  function isThingPinged(it) {
    if (!state.pingLabel) return false;
    if (state.pingLabel.startsWith("cat:")) return it.c === state.pingLabel.slice(4);
    if (state.pingLabel.startsWith("sym:")) {
      const spec = window.UTAtlasSymbols ? window.UTAtlasSymbols.classify(it, "ut3") : null;
      return spec ? spec.key === state.pingLabel.slice(4) : false;
    }
    return it.l === state.pingLabel;
  }

  function ensureLayerVisible(layerKey) {
    if (!layerKey || state.layers[layerKey]) return;
    state.layers[layerKey] = true;
    const ch = $(`#layerChips .lchip[data-layer="${layerKey}"]`);
    if (ch) ch.classList.add("active");
  }

  function drawThing2D(c, it, x, y, tf, lev, hovered, pinged = false) {
    if (window.UTAtlasSymbols) {
      window.UTAtlasSymbols.drawCanvas(c, it, x, y, {
        game: "ut3",
        tf,
        lev,
        zInLevel,
        hovered,
        pinged,
      });
    }
  }

  function drawPillLabel(c, x, y, text, col, size = 9.5, align = "center", highlight = false) {
    c.save();
    c.font = `700 ${size}px "JetBrains Mono", monospace`;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.lineWidth = highlight ? 4.5 : 3.4;
    c.strokeStyle = "rgba(5, 8, 15, 0.92)";
    c.lineJoin = "round";
    c.strokeText(text, x, y);
    c.fillStyle = highlight ? "#ffffff" : col;
    c.fillText(text, x, y);
    c.restore();
  }

  function drawRoutePin(c, x, y, label, col) {
    c.save();
    c.beginPath();
    c.arc(x, y, 10, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = "#05070c";
    c.lineWidth = 2;
    c.stroke();
    c.font = '700 11px "JetBrains Mono", monospace';
    c.fillStyle = "#05070c";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, x, y + 0.5);
    c.restore();
  }

  // ==================== 3D EXPLODED FLOOR-STACK RENDER ====================
  function make3DProjector(detail, W, H) {
    const [minx, miny, minz, maxx, maxy, maxz] = detail.bounds;
    const cx = (minx + maxx) * 0.5;
    const cy = (miny + maxy) * 0.5;
    const cz = (minz + maxz) * 0.5;
    const dx = Math.max(200, maxx - minx);
    const dy = Math.max(200, maxy - miny);
    const dz = Math.max(120, maxz - minz);
    const radius = Math.hypot(dx, dy, dz) * 0.52;
    const camDist = (radius * 2.15) / state.zoom3d;
    const fov = Math.min(W, H) * 1.48;
    const cyaw = Math.cos(state.yaw), syaw = Math.sin(state.yaw);
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const camZ = camDist * sp;
    const screenCx = W * 0.5 + state.pan3dX;
    const screenCy = H * 0.52 + state.pan3dY;

    const multi = detail.levels.length > 1;
    const zScale = multi ? (1.0 + state.explode * 0.75) : (1.0 + state.explode * 1.15);
    const bandGap = multi ? state.explode * Math.max(240, dz * 0.16) : 0;

    function levelOfZ(z) {
      for (let i = 0; i < detail.levels.length; i++) {
        if (z >= detail.levels[i].cut0 && z < detail.levels[i].cut1) return i;
      }
      return 0;
    }

    function explodeZ(z) {
      const li = levelOfZ(z);
      const midL = (detail.levels.length - 1) * 0.5;
      return (z - cz) * zScale + (li - midL) * bandGap;
    }

    return {
      levelOfZ,
      explodeZ,
      camZ,
      proj(x, y, z) {
        const x0 = x - cx;
        const y0 = y - cy;
        const z0 = explodeZ(z);
        const xr = x0 * cyaw - y0 * syaw;
        const yr = x0 * syaw + y0 * cyaw;
        // +pitch orbits above the map looking down; -pitch orbits below looking up
        const y2 = yr * cp + z0 * sp;
        const z2 = z0 * cp - yr * sp;
        const d = Math.max(80, camDist - y2);
        const k = fov / d;
        return { x: screenCx + xr * k, y: screenCy - z2 * k, depth: y2, k };
      },
    };
  }

  function render3DStack(detail, W, H, t) {
    const p3 = make3DProjector(detail, W, H);
    const [minx, miny, minz, maxx, maxy, maxz] = detail.bounds;
    const zSpan = Math.max(1, maxz - minz);
    const lev = state.activeLevel >= 0 ? detail.levels[state.activeLevel] : null;

    ctx.save();

    // Base architectural reference grid
    const span = Math.max(maxx - minx, maxy - miny);
    const g = span > 14000 ? 2048 : span > 7000 ? 1024 : 512;
    ctx.strokeStyle = "rgba(56, 226, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor(minx / g) * g; x <= maxx; x += g) {
      const a = p3.proj(x, miny, minz);
      const b = p3.proj(x, maxy, minz);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    }
    for (let y = Math.floor(miny / g) * g; y <= maxy; y += g) {
      const a = p3.proj(minx, y, minz);
      const b = p3.proj(maxx, y, minz);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    const orderedLevels = detail.levels
      .slice()
      .sort((a, b) =>
        Math.abs(p3.explodeZ((b.z0 + b.z1) * 0.5) - p3.camZ) -
        Math.abs(p3.explodeZ((a.z0 + a.z1) * 0.5) - p3.camZ)
      );

    // Multi-level frame indicators
    if (detail.levels.length > 1) {
      for (const lv of orderedLevels) {
        const isAct = !lev || lev.idx === lv.idx;
        const mz = (lv.z0 + lv.z1) * 0.5;
        const c1 = p3.proj(minx, miny, mz);
        const c2 = p3.proj(maxx, miny, mz);
        const c3 = p3.proj(maxx, maxy, mz);
        const c4 = p3.proj(minx, maxy, mz);
        ctx.beginPath();
        ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y);
        ctx.closePath();
        ctx.strokeStyle = isAct ? "rgba(255, 190, 59, 0.22)" : "rgba(120, 145, 180, 0.07)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        drawPillLabel(ctx, c2.x + 14, c2.y, `L${lv.idx + 1}`, isAct ? "#ffbe3b" : "#5a6882", 10, "left");
      }
    }

    // Painter-sorted floor polygons (geometrically exact from above, side, and below)
    if (state.layers.floors) {
      const meta = state.floorMeta || [];
      const items = meta.map((m) => ({
        f: m.f,
        z: m.z,
        li: m.li,
        zDist: Math.abs(p3.explodeZ(m.z) - p3.camZ),
        depth: p3.proj(m.mx, m.my, m.z).depth,
      }));
      items.sort((a, b) => b.zDist - a.zDist || a.depth - b.depth);
      const drawWire = items.length <= 1500;

      for (const { f, z, li } of items) {
        const isAct = !lev || lev.idx === li;
        const pts = f[0];
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const q = p3.proj(pts[i][0], pts[i][1], z);
          if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
        }
        ctx.closePath();
        if (isAct) {
          ctx.fillStyle = samplePalette((z - minz) / zSpan, state.palette);
          ctx.globalAlpha = 0.88;
          ctx.fill();
          if (drawWire) {
            ctx.strokeStyle = "rgba(226, 234, 245, 0.18)";
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = "rgba(35, 52, 78, 0.14)";
          ctx.globalAlpha = 1;
          ctx.fill();
          if (drawWire) {
            ctx.strokeStyle = "rgba(80, 110, 150, 0.18)";
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      for (const lv of orderedLevels) {
        const isAct = !lev || lev.idx === lv.idx;
        const zRing = (lv.z0 + lv.z1) * 0.5;
        ctx.strokeStyle = isAct ? "rgba(180, 236, 255, 0.52)" : "rgba(100, 130, 170, 0.14)";
        ctx.lineWidth = isAct ? 1.25 : 0.8;
        for (const ring of lv.rings) {
          ctx.beginPath();
          for (let i = 0; i < ring.length; i++) {
            const q = p3.proj(ring[i][0], ring[i][1], zRing);
            if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // 3D Lift shafts
    if (state.layers.specials) {
      for (const mv of detail.movers) {
        if (!mv.lift || !mv.p.length) continue;
        let mx = 0, my = 0;
        for (const pt of mv.p) { mx += pt[0]; my += pt[1]; }
        mx /= mv.p.length; my /= mv.p.length;
        const a = p3.proj(mx, my, mv.z);
        const b = p3.proj(mx, my, mv.z + mv.r);
        ctx.strokeStyle = "#9bb8ff";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.fillStyle = "#9bb8ff";
        ctx.beginPath(); ctx.arc(a.x, a.y, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 3D Bot Path Network
    if (state.layers.paths) {
      const nodes = detail.nav.nodes;
      ctx.strokeStyle = "rgba(56, 226, 255, 0.18)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (const [a, b] of detail.nav.edges) {
        const na = nodes[a], nb = nodes[b];
        if (!na || !nb) continue;
        if (lev && (!zInLevel(na[2], lev) || !zInLevel(nb[2], lev))) continue;
        const pa = p3.proj(na[0], na[1], na[2]);
        const pb = p3.proj(nb[0], nb[1], nb[2]);
        ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
      }
      ctx.stroke();
    }

    // 3D Onslaught PowerNode Arcs
    const onsLinks = getActiveOnsLinks(detail);
    if (state.layers.onslinks && onsLinks.length) {
      ctx.save();
      const arcBoost = Math.max(300, (maxx - minx) * 0.04);
      for (const [a, b] of onsLinks) {
        const steps = 16;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = a[0] + (b[0] - a[0]) * u;
          const y = a[1] + (b[1] - a[1]) * u;
          const z = a[2] + (b[2] - a[2]) * u + Math.sin(u * Math.PI) * arcBoost + 120;
          const q = p3.proj(x, y, z);
          if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = "rgba(132, 245, 90, 0.78)";
        ctx.lineWidth = 2.1;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -t * 42;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3D Teleporter parabolic warp arcs
    if (state.layers.specials) {
      for (const it of detail.things) {
        if (it.c !== "teleporter" || !it.to) continue;
        const steps = 18;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = it.x + (it.to[0] - it.x) * u;
          const y = it.y + (it.to[1] - it.y) * u;
          const z = it.z + (it.to[2] - it.z) * u + Math.sin(u * Math.PI) * 260;
          const q = p3.proj(x, y, z);
          if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = "rgba(108, 230, 255, 0.65)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -t * 32;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Live 3D AI Bot Swarm
    if (state.liveBots && state.bots.length) {
      for (const bot of state.bots) {
        if (!bot.pos) continue;
        if (lev && !zInLevel(bot.pos[2], lev)) continue;
        if (bot.trail.length > 1) {
          ctx.beginPath();
          bot.trail.forEach((pt, i) => {
            const q = p3.proj(pt[0], pt[1], pt[2] + 24);
            if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
          });
          ctx.strokeStyle = bot.color;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const q = p3.proj(bot.pos[0], bot.pos[1], bot.pos[2] + 24);
        ctx.beginPath();
        ctx.arc(q.x, q.y, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = bot.color;
        ctx.shadowColor = bot.color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // 3D Items & Beacons
    for (const it of detail.things) {
      if (!isThingLayerOn(it.c)) continue;
      const isPinged = isThingPinged(it);
      if (!isPinged && (it.c === "ammo" || it.c === "spawn")) continue;
      if (lev && !zInLevel(it.z, lev)) continue;
      const q = p3.proj(it.x, it.y, it.z + 20);
      const spec = window.UTAtlasSymbols ? window.UTAtlasSymbols.classify(it, "ut3") : null;
      const col = spec ? spec.color : ((it.c === "flag" || it.c === "core" || it.c === "goal")
        ? (TEAM_COL[it.tm] || "#ff5263")
        : (CAT_COL[it.c] || "#fff"));
      const isMajor = it.c === "core" || it.c === "node" || it.c === "flag" || it.c === "goal" ||
        it.c === "bomb" || it.c === "powerup" || it.c === "controlpoint" || it.c === "objective" ||
        it.cls.toLowerCase() === "redeemer" || it.cls.toLowerCase() === "painter";

      if (isMajor) {
        const beamH = Math.max(180, zSpan * 0.14);
        const top = p3.proj(it.x, it.y, it.z + beamH);
        ctx.beginPath();
        ctx.moveTo(q.x, q.y); ctx.lineTo(top.x, top.y);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(q.x, q.y, isMajor ? 5.4 : 3.1, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      if (isPinged) {
        const phase = (t * 1.4) % 1;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 7 + phase * 30, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 79, 121, ${1 - phase})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      if ((state.layers.labels && isMajor) || isPinged) {
        drawPillLabel(ctx, q.x + 8, q.y - 8, it.s || it.l, col, 9.5, "left", isPinged);
      }
    }

    ctx.restore();
  }

  // ==================== 3D WORLD (WEBGL) OVERLAY RENDER ====================
  function render3DWorldOverlay(detail, W, H, t) {
    if (!map3d || !map3d.mesh) return;
    const [minx, , minz, maxx, , maxz] = detail.bounds;
    const zSpan = Math.max(1, maxz - minz);
    const lev = state.activeLevel >= 0 ? detail.levels[state.activeLevel] : null;
    ctx.save();

    // 3D Lift shafts
    if (state.layers.specials) {
      for (const mv of detail.movers) {
        if (!mv.lift || !mv.p.length) continue;
        let mx = 0, my = 0;
        for (const pt of mv.p) { mx += pt[0]; my += pt[1]; }
        mx /= mv.p.length; my /= mv.p.length;
        const a = map3d.project(mx, my, mv.z, W, H);
        const b = map3d.project(mx, my, mv.z + mv.r, W, H);
        if (!a || !b) continue;
        ctx.strokeStyle = "#9bb8ff";
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.fillStyle = "#9bb8ff";
        ctx.beginPath(); ctx.arc(a.x, a.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 3D Onslaught PowerNode Arcs
    const onsLinks = getActiveOnsLinks(detail);
    if (state.layers.onslinks && onsLinks.length) {
      ctx.save();
      const arcBoost = Math.max(300, (maxx - minx) * 0.04);
      for (const [a, b] of onsLinks) {
        const steps = 16;
        ctx.beginPath();
        let moved = false;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = a[0] + (b[0] - a[0]) * u;
          const y = a[1] + (b[1] - a[1]) * u;
          const z = a[2] + (b[2] - a[2]) * u + Math.sin(u * Math.PI) * arcBoost + 120;
          const q = map3d.project(x, y, z, W, H);
          if (!q) { moved = false; continue; }
          if (!moved) { ctx.moveTo(q.x, q.y); moved = true; } else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = "rgba(132, 245, 90, 0.82)";
        ctx.lineWidth = 2.1;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -t * 42;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3D Teleporter parabolic warp arcs
    if (state.layers.specials) {
      for (const it of detail.things) {
        if (it.c !== "teleporter" || !it.to) continue;
        const steps = 18;
        ctx.beginPath();
        let moved = false;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = it.x + (it.to[0] - it.x) * u;
          const y = it.y + (it.to[1] - it.y) * u;
          const z = it.z + (it.to[2] - it.z) * u + Math.sin(u * Math.PI) * 260;
          const q = map3d.project(x, y, z, W, H);
          if (!q) { moved = false; continue; }
          if (!moved) { ctx.moveTo(q.x, q.y); moved = true; } else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = "rgba(108, 230, 255, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -t * 32;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Live 3D AI Bot Swarm
    if (state.liveBots && state.bots.length) {
      for (const bot of state.bots) {
        if (!bot.pos) continue;
        if (lev && !zInLevel(bot.pos[2], lev)) continue;
        if (bot.trail.length > 1) {
          ctx.beginPath();
          let moved = false;
          for (const pt of bot.trail) {
            const q = map3d.project(pt[0], pt[1], pt[2] + 32, W, H);
            if (!q) { moved = false; continue; }
            if (!moved) { ctx.moveTo(q.x, q.y); moved = true; } else ctx.lineTo(q.x, q.y);
          }
          ctx.strokeStyle = bot.color;
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const q = map3d.project(bot.pos[0], bot.pos[1], bot.pos[2] + 32, W, H);
        if (!q) continue;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = bot.color;
        ctx.shadowColor = bot.color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // 3D Items & Beacons
    for (const it of detail.things) {
      if (!isThingLayerOn(it.c)) continue;
      const isPinged = isThingPinged(it);
      if (!isPinged && (it.c === "ammo" || it.c === "spawn")) continue;
      if (lev && !zInLevel(it.z, lev)) continue;
      const q = map3d.project(it.x, it.y, it.z + 24, W, H);
      if (!q) continue;
      const spec = window.UTAtlasSymbols ? window.UTAtlasSymbols.classify(it, "ut3") : null;
      const col = spec ? spec.color : ((it.c === "flag" || it.c === "core" || it.c === "goal")
        ? (TEAM_COL[it.tm] || "#ff5263")
        : (CAT_COL[it.c] || "#fff"));
      const isMajor = it.c === "core" || it.c === "node" || it.c === "flag" || it.c === "goal" ||
        it.c === "bomb" || it.c === "powerup" || it.c === "controlpoint" || it.c === "objective" ||
        it.cls.toLowerCase() === "redeemer" || it.cls.toLowerCase() === "painter";

      if (isMajor) {
        const beamH = Math.max(180, zSpan * 0.14);
        const top = map3d.project(it.x, it.y, it.z + beamH, W, H);
        if (top) {
          ctx.beginPath();
          ctx.moveTo(q.x, q.y); ctx.lineTo(top.x, top.y);
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      ctx.beginPath();
      ctx.arc(q.x, q.y, isMajor ? 5.4 : 3.0, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      if (isPinged) {
        const phase = (t * 1.4) % 1;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 7 + phase * 30, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 79, 121, ${1 - phase})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      if ((state.layers.labels && isMajor) || isPinged) {
        drawPillLabel(ctx, q.x + 8, q.y - 8, it.s || it.l, col, 9.5, "left", isPinged);
      }
    }

    ctx.restore();
  }

  // ==================== ELEVATION X-RAY SIDE CUTAWAY ====================
  function renderXRay(detail, W, H, t) {
    const [minx, miny, minz, maxx, maxy, maxz] = detail.bounds;
    const isX = state.xrayAxis === "x";
    const hMin = isX ? minx : miny;
    const hMax = isX ? maxx : maxy;
    const hSpan = Math.max(200, hMax - hMin);
    const zSpan = Math.max(160, maxz - minz);
    const padL = 78, padR = 46, padT = 48, padB = 52;
    const sx = (W - padL - padR) / hSpan;
    const sy = (H - padT - padB) / zSpan;

    const toXY = (h, z) => [
      padL + (h - hMin) * sx,
      H - padB - (z - minz) * sy,
    ];

    ctx.save();

    // Level band backgrounds + cut lines
    for (const lv of detail.levels) {
      const yTop = H - padB - (Math.min(maxz, lv.z1) - minz) * sy;
      const yBot = H - padB - (Math.max(minz, lv.z0) - minz) * sy;
      const isAct = state.activeLevel < 0 || state.activeLevel === lv.idx;
      ctx.fillStyle = isAct ? "rgba(56, 226, 255, 0.045)" : "rgba(255, 255, 255, 0.015)";
      ctx.fillRect(padL, yTop, W - padL - padR, Math.max(2, yBot - yTop));
      if (lv.idx > 0) {
        const cutY = H - padB - (lv.cut0 - minz) * sy;
        ctx.beginPath();
        ctx.setLineDash([6, 6]);
        ctx.moveTo(padL, cutY); ctx.lineTo(W - padR, cutY);
        ctx.strokeStyle = "rgba(255, 190, 59, 0.48)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = isAct ? "#ffbe3b" : "#5e6a82";
      ctx.fillText(`L${lv.idx + 1}`, W - padR + 8, (yTop + yBot) * 0.5 + 3);
    }

    // Elevation ticks (adaptive power-of-2 step so labels never stack on huge maps)
    const stepZ = Math.max(128, Math.pow(2, Math.ceil(Math.log2(Math.max(128, zSpan / 7)))));
    ctx.font = '500 10px "JetBrains Mono", monospace';
    for (let z = Math.ceil(minz / stepZ) * stepZ; z <= maxz; z += stepZ) {
      const [, yy] = toXY(hMin, z);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(W - padR, yy); ctx.stroke();
      ctx.fillStyle = "#7b89a3";
      ctx.fillText(`${z} UU`, 8, yy + 3);
    }

    // Bot path network
    if (state.xrayPaths && state.layers.paths) {
      const nodes = detail.nav.nodes;
      ctx.strokeStyle = "rgba(56, 226, 255, 0.14)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (const [a, b] of detail.nav.edges) {
        const na = nodes[a], nb = nodes[b];
        if (!na || !nb) continue;
        const [ax, ay] = toXY(isX ? na[0] : na[1], na[2]);
        const [bx, by] = toXY(isX ? nb[0] : nb[1], nb[2]);
        ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }

    // Floor slabs
    if (state.layers.floors) {
      for (const [pts, z] of state.sortedFloors) {
        let a = Infinity, b = -Infinity;
        for (const p of pts) {
          const h = isX ? p[0] : p[1];
          if (h < a) a = h;
          if (h > b) b = h;
        }
        const [x1, y1] = toXY(a, z);
        const [x2] = toXY(b, z);
        ctx.strokeStyle = samplePalette((z - minz) / zSpan, state.palette);
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(Math.max(x1 + 2, x2), y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Vertical lifts
    if (state.layers.specials) {
      for (const mv of detail.movers) {
        if (!mv.lift || !mv.p.length) continue;
        const mh = mv.p.reduce((acc, p) => acc + (isX ? p[0] : p[1]), 0) / mv.p.length;
        const [x1, y1] = toXY(mh, mv.z);
        const [, y2] = toXY(mh, mv.z + mv.r);
        ctx.strokeStyle = "#9bb8ff";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1, y2); ctx.stroke();
      }
    }

    // Teleporter & Jump Pad arcs
    if (state.xrayArcs && state.layers.specials) {
      for (const it of detail.things) {
        if (it.c === "teleporter" && it.to) {
          const [x1, y1] = toXY(isX ? it.x : it.y, it.z);
          const [x2, y2] = toXY(isX ? it.to[0] : it.to[1], it.to[2]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo((x1 + x2) * 0.5, Math.min(y1, y2) - 42, x2, y2);
          ctx.strokeStyle = "rgba(108, 230, 255, 0.55)";
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (it.c === "jumppad" && it.k) {
          const [x1, y1] = toXY(isX ? it.x : it.y, it.z);
          const kh = isX ? it.k[0] : it.k[1];
          const kz = Math.max(120, it.k[2]);
          const apexZ = it.z + (kz * kz) / 1900;
          const flightT = (2 * kz) / 950;
          const endH = (isX ? it.x : it.y) + kh * flightT * 0.65;
          const [xm, ym] = toXY(((isX ? it.x : it.y) + endH) * 0.5, apexZ);
          const [x2, y2] = toXY(endH, it.z);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(xm, ym, x2, y2);
          ctx.strokeStyle = "rgba(255, 150, 60, 0.72)";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }
    }

    // Items in cutaway
    for (const it of detail.things) {
      if (!isThingLayerOn(it.c)) continue;
      const isPinged = isThingPinged(it);
      if (!isPinged && (it.c === "ammo" || it.c === "spawn")) continue;
      const [ix, iy] = toXY(isX ? it.x : it.y, it.z);
      const spec = window.UTAtlasSymbols ? window.UTAtlasSymbols.classify(it, "ut3") : null;
      const col = spec ? spec.color : ((it.c === "flag" || it.c === "core" || it.c === "goal")
        ? (TEAM_COL[it.tm] || "#ff5263")
        : (CAT_COL[it.c] || "#fff"));
      ctx.beginPath();
      ctx.arc(ix, iy, isPinged ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      if (isPinged) {
        const ph = (t * 1.4) % 1;
        ctx.beginPath();
        ctx.arc(ix, iy, 6 + ph * 26, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 79, 121, ${1 - ph})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const isKey = it.c === "core" || it.c === "node" || it.c === "flag" || it.c === "goal" ||
        it.c === "bomb" || it.c === "powerup" || it.c === "controlpoint" || it.c === "objective" ||
        it.cls.toLowerCase() === "redeemer" || it.cls.toLowerCase() === "painter";
      if ((state.layers.labels && isKey) || isPinged) {
        drawPillLabel(ctx, ix + 7, iy - 6, it.s || it.l, col, 9.5, "left", isPinged);
      }
    }

    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = "#93a0b8";
    ctx.fillText(
      `ELEVATION SECTION (${isX ? "LONG AXIS X" : "CROSS AXIS Y"}) · SPAN ${fmtInt(detail.dims[2])} UU (${uuToM(detail.dims[2])} m)`,
      padL,
      24
    );
    ctx.restore();
  }

  // ==================== OFFICIAL SVG VIEWER ====================
  function updateSvgViewer(detail) {
    if (!detail || !detail.svgs.length) return;
    const pills = $("#svgSheetPills");
    pills.innerHTML = detail.svgs
      .map(
        (sv, i) =>
          `<button class="pill-btn ${i === state.svgSheetIdx ? "active" : ""}" data-svg-idx="${i}" type="button">${esc(sv.label)}</button>`
      )
      .join("");

    const active = detail.svgs[state.svgSheetIdx] || detail.svgs[0];
    const img = $("#officialSvgImg");
    img.src = active.file;
    img.alt = `${detail.name} — ${active.label} official ut3-ai-toolkit SVG`;

    const dlBar = $("#btnDownloadSvgBar");
    dlBar.href = active.file;
    dlBar.setAttribute("download", active.download);
    $("#btnOpenRawSvg").href = active.file;
    applySvgTransform();
  }

  function applySvgTransform() {
    $("#svgPanStage").style.transform = `translate(${state.svgPanX}px, ${state.svgPanY}px) scale(${state.svgZoom})`;
  }

  // ==================== MAIN ANIMATION LOOP ====================
  let lastFrame = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    state.animTime += dt;

    try {
      renderHero(dt);

      if (state.detail && state.view !== "svg") {
        if (state.view === "3d" && state.autoOrbit && !state.dragging) {
          state.yaw += dt * 0.24;
        } else if (state.view === "3dworld" && map3d) {
          map3d.stepCamera(dt, state.dragging);
        }
        stepBots(dt);

        const r = canvasWrap.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          ctx.clearRect(0, 0, r.width, r.height);
          if (state.view === "blueprint") {
            renderBlueprint2D(state.detail, r.width, r.height, state.animTime);
          } else if (state.view === "3dworld" && map3d) {
            const lev = state.activeLevel >= 0 ? state.detail.levels[state.activeLevel] : null;
            map3d.render(r.width, r.height, state.animTime, {
              showPaths: state.layers.paths,
              clipMaxZ: lev ? lev.cut1 : null,
            });
            render3DWorldOverlay(state.detail, r.width, r.height, state.animTime);
          } else if (state.view === "3d") {
            render3DStack(state.detail, r.width, r.height, state.animTime);
          } else if (state.view === "xray") {
            renderXRay(state.detail, r.width, r.height, state.animTime);
          }
        }
      }
    } catch (err) {
      console.error("Observatory frame error:", err);
    }
  }

  // ==================== INSPECTOR & UI RENDERING ====================
  function updateObservatoryHeader(detail) {
    const mm = MODE_META[detail.mode] || MODE_META.DM;
    const badge = $("#stageModeBadge");
    badge.className = `mode-badge ${mm.cls}`;
    badge.textContent = detail.mode;
    $("#stageMapName").textContent = detail.name;
    const bits = [
      detail.title !== detail.name ? detail.title : null,
      detail.author,
      detail.players ? `${detail.players} players` : null,
      detail.song ? `♪ ${detail.song}` : null,
    ].filter(Boolean);
    $("#stageMapSub").textContent = bits.join(" · ");
    $("#stageDimsVal").textContent = `${uuToM(detail.dims[0])} × ${uuToM(detail.dims[1])} m`;
    updateLevelStatusText(detail);
  }

  function updateLevelStatusText(detail) {
    const n = detail.levels.length;
    $("#towerLevelBadge").textContent = `${n} LEVEL${n === 1 ? "" : "S"}`;
    if (state.activeLevel < 0) {
      $("#stageLevelStatus").textContent = n > 1
        ? `ALL ${n} LEVELS · ΔZ ${uuToM(detail.dims[2])} m`
        : `SINGLE FLOOR · ΔZ ${uuToM(detail.dims[2])} m`;
    } else {
      const lv = detail.levels[state.activeLevel];
      $("#stageLevelStatus").textContent = `${lv.name.toUpperCase()} OF ${n} · Z ${lv.z0}..${lv.z1} UU`;
    }
  }

  function renderDescription(detail) {
    const blk = $("#inspDescBlock");
    if (!detail.description) {
      blk.hidden = true;
      return;
    }
    blk.hidden = false;
    $("#inspDescText").textContent = detail.description;
  }

  function renderAssaultObjectives(detail) {
    const blk = $("#inspAsBlock");
    const objs = detail.things.filter((t) => t.c === "objective");
    if (!objs.length) {
      blk.hidden = true;
      return;
    }
    blk.hidden = false;
    const seen = new Set();
    const uniq = [];
    for (const o of objs) {
      if (seen.has(o.l)) continue;
      seen.add(o.l);
      uniq.push(o);
    }
    $("#inspAsCount").textContent = `${uniq.length} stage${uniq.length === 1 ? "" : "s"}`;
    const sym = window.UTAtlasSymbols;
    $("#asObjList").innerHTML = uniq
      .map((o, i) => {
        const pretty = o.l === "HoldObjective" ? "Hold Control Zone" : o.l;
        const icon = sym ? sym.toSvgHtml(o, { game: "ut3", size: 18 }) : `<span class="as-obj-num">${i + 1}</span>`;
        return `
        <button class="as-obj-item ${state.pingLabel === o.l ? "pinged" : ""}" data-ping="${esc(o.l)}" data-layer="specials" type="button" title="Click to sonar-ping objective">
          ${icon}
          <span>${esc(pretty)}</span>
        </button>`;
      })
      .join("");
  }

  function renderLevelStack(detail) {
    $("#inspZSpan").textContent = `ΔZ ${fmtInt(detail.dims[2])} UU (${uuToM(detail.dims[2])} m)`;
    const wrap = $("#levelStack");
    const rows = [];
    if (detail.levels.length > 1) {
      rows.push(`
        <button class="lev-btn ${state.activeLevel === -1 ? "active" : ""}" data-lev="-1" type="button">
          <span class="lev-left"><span class="lev-slab"></span><span class="lev-name">ALL ${detail.levels.length} LEVELS</span></span>
          <span class="lev-z">${fmtInt(detail.areaM2)} m²</span>
        </button>
      `);
    }
    for (let i = detail.levels.length - 1; i >= 0; i--) {
      const lv = detail.levels[i];
      const act = state.activeLevel === i || (detail.levels.length === 1 && state.activeLevel === -1);
      rows.push(`
        <button class="lev-btn ${act ? "active" : ""}" data-lev="${i}" type="button">
          <span class="lev-left"><span class="lev-slab"></span><span class="lev-name">${esc(lv.name.toUpperCase())}</span></span>
          <span class="lev-z">Z ${lv.z0}..${lv.z1} · ${fmtInt(lv.areaM2)} m²</span>
        </button>
      `);
    }
    wrap.innerHTML = rows.join("");
  }

  function renderManifest(detail) {
    const sym = window.UTAtlasSymbols;
    const groups = [
      { id: "objectives", title: "Objectives", items: new Map() },
      { id: "vehicles",   title: "Vehicles & Turrets", items: new Map() },
      { id: "weapons",    title: "Weapons & Lockers", items: new Map() },
      { id: "pickups",    title: "Pickups & Ammo", items: new Map() },
      { id: "navigation", title: "Navigation & Spawns", items: new Map() },
    ];
    const byGroup = new Map(groups.map((g) => [g.id, g]));
    const catRank = {
      core: 1, node: 2, flag: 3, goal: 4, bomb: 5, controlpoint: 6,
      vehicle: 10, turret: 11,
      weapon: 20,
      orb: 12, powerup: 30, deployable: 31, armor: 32, health: 33, ammo: 34,
      teleporter: 40, jumppad: 41, lift: 42, spawn: 43,
    };

    const addEntry = (groupId, key, entry) => {
      const g = byGroup.get(groupId);
      if (!g) return;
      const prev = g.items.get(key);
      if (prev) prev.count += entry.count;
      else g.items.set(key, entry);
    };

    for (const it of detail.things) {
      if (it.c === "objective") continue; // dedicated Assault Objectives sequence above
      const spec = sym ? sym.classify(it, "ut3") : { key: it.c, group: "pickups", color: CAT_COL[it.c] || "#fff" };
      const layerKey = layerKeyForCat(it.c);

      if (it.c === "ammo") {
        addEntry("pickups", "cat:ammo", {
          ping: "cat:ammo",
          label: "Ammo / Magazine",
          fullTitle: "All ammo & magazine pickups",
          sample: it,
          layerKey,
          rank: catRank.ammo,
          count: 1,
        });
      } else if (it.c === "weapon" && it.locker && it.locker.length) {
        const shortLocker = `Locker: ${it.s || it.locker.join(" / ")}`;
        addEntry("weapons", it.l, {
          ping: it.l,
          label: shortLocker,
          fullTitle: it.l,
          sample: it,
          layerKey,
          rank: catRank.weapon + 1,
          count: 1,
        });
      } else {
        const subRank = it.c === "health"
          ? (spec.key === "hlth_keg" ? 0 : spec.key === "hlth_pack" ? 1 : 2)
          : it.c === "armor"
          ? (spec.key === "arm_super" ? 0 : 1)
          : it.c === "weapon"
          ? (spec.key === "wpn_redeemer" || spec.key === "wpn_painter" ? 0 : 0.5)
          : 0;
        addEntry(spec.group, `${it.c}:${it.l}:${it.tm ?? ""}`, {
          ping: it.l,
          label: it.l,
          fullTitle: it.l,
          sample: it,
          layerKey,
          rank: (catRank[it.c] || 50) + subRank * 0.1,
          count: 1,
        });
      }
    }

    const lifts = detail.movers.filter((m) => m.lift);
    if (lifts.length) {
      addEntry("navigation", "cat:lift", {
        ping: "cat:lift",
        label: "Lift / Elevator",
        fullTitle: "Vertical lifts / elevators",
        sample: { c: "lift", cls: "Lift", l: "Lift" },
        layerKey: "specials",
        rank: catRank.lift,
        count: lifts.length,
      });
    }

    const htmlParts = [];
    for (const g of groups) {
      if (!g.items.size) continue;
      const list = Array.from(g.items.values()).sort((a, b) => a.rank - b.rank || b.count - a.count || a.label.localeCompare(b.label));
      const chips = list
        .map((item) => {
          const pinged = state.pingLabel === item.ping;
          const layerOff = !state.layers[item.layerKey];
          const icon = sym ? sym.toSvgHtml(item.sample, { game: "ut3", size: 18 }) : `<i style="background:${CAT_COL[item.sample.c] || "#fff"}"></i>`;
          const tip = layerOff
            ? `${item.fullTitle} — Layer off (click to show & sonar-ping)`
            : `${item.fullTitle} — Click to sonar-ping on floor plan`;
          return `<button class="mchip ${pinged ? "pinged" : ""} ${layerOff ? "is-layer-off" : ""}" data-ping="${esc(item.ping)}" data-layer="${esc(item.layerKey)}" type="button" title="${esc(tip)}">${icon}<span class="mchip-lbl">${esc(item.label)}</span><b>×${item.count}</b></button>`;
        })
        .join("");
      htmlParts.push(`<div class="legend-group"><div class="legend-group-hd">${esc(g.title)}</div><div class="legend-grid">${chips}</div></div>`);
    }

    // Compact path & conduit line legend
    if (sym) {
      const lineItems = [];
      if (getActiveOnsLinks(detail).length) {
        lineItems.push(`<span class="legend-line-item">${sym.lineLegendSvg("#84f55a", true)}Power Links</span>`);
      }
      if (detail.nav && detail.nav.edges && detail.nav.edges.length) {
        const nodes = detail.nav.nodes || [];
        let hasFoot = false, hasRoad = false, hasAir = false;
        for (const [a, b] of detail.nav.edges) {
          const na = nodes[a], nb = nodes[b];
          if (!na || !nb) continue;
          const k = Math.max(na[3] || 0, nb[3] || 0);
          if (k === 2) hasAir = true;
          else if (k === 1) hasRoad = true;
          else hasFoot = true;
          if (hasFoot && hasRoad && hasAir) break;
        }
        if (hasFoot) lineItems.push(`<span class="legend-line-item">${sym.lineLegendSvg("#5cd2ff", false)}Infantry</span>`);
        if (hasRoad) lineItems.push(`<span class="legend-line-item">${sym.lineLegendSvg("#ffae42", false)}Road</span>`);
        if (hasAir) lineItems.push(`<span class="legend-line-item">${sym.lineLegendSvg("#c084fc", false)}Air</span>`);
      }
      if (detail.things.some((it) => it.c === "teleporter" && it.to)) {
        lineItems.push(`<span class="legend-line-item">${sym.lineLegendSvg("#6ce6ff", true)}Warp</span>`);
      }
      if (lineItems.length) {
        htmlParts.push(`<div class="legend-group"><div class="legend-group-hd">Paths &amp; Links</div><div class="legend-lines">${lineItems.join("")}</div></div>`);
      }
    }

    $("#manifestChips").innerHTML = htmlParts.join("");
    $("#btnClearPing").hidden = !state.pingLabel;
  }

  function renderDossier(detail) {
    const cat = state.mapsById.get(detail.id) || {};
    const lifts = detail.movers.filter((m) => m.lift).length;
    const veh = detail.things.filter((t) => t.c === "vehicle").length;
    const tur = detail.things.filter((t) => t.c === "turret").length;
    const orbs = detail.things.filter((t) => t.c === "orb").length;
    const nodes = detail.things.filter((t) => t.c === "node").length;
    const depl = detail.things.filter((t) => t.c === "deployable").length;
    const boxes = [
      ["Walkable Area", `${fmtInt(detail.areaM2)} m²`],
      ["Vertical Span", `${fmtInt(detail.dims[2])} UU`],
      ["Bot Path Links", fmtInt(detail.nav.edges.length)],
      ["Static Meshes", fmtInt(cat.staticMeshes || 0)],
      ["Terrain / Volumes", cat.terrainQuads ? `${fmtInt(cat.terrainQuads)} quads` : `${cat.blockingVolumes || 0} volumes`],
      ["Warfare Nodes / Orbs", nodes || orbs ? `${nodes} nodes · ${orbs} orbs` : (depl ? `${depl} deployables` : `${lifts} lifts`)],
      ["Vehicles / Turrets", veh || tur ? `${veh} veh · ${tur} tur` : `${detail.players || "—"} players`],
      ["Soundtrack", detail.song || "—"],
    ];
    $("#dossierGrid").innerHTML = boxes
      .map(([k, v]) => `<div class="dos-box"><div class="dos-k">${esc(k)}</div><div class="dos-v" title="${esc(v)}">${esc(v)}</div></div>`)
      .join("");
  }

  function renderSvgDownloads(detail) {
    $("#svgDlList").innerHTML = detail.svgs
      .map(
        (sv, idx) => `
        <div class="svg-dl-row">
          <div><span>${esc(sv.label)}</span><small>${Math.round(sv.bytes / 1024)} KB</small></div>
          <div class="svg-dl-acts">
            <button class="svg-mini-btn" data-open-svg="${idx}" type="button">View</button>
            <a class="svg-mini-btn dl" href="${esc(sv.file)}" download="${esc(sv.download)}">SVG</a>
            <button class="svg-mini-btn png" data-dl-png="${idx}" type="button" title="Download high-res PNG">PNG</button>
            <button class="svg-mini-btn trans" data-dl-png-trans="${idx}" type="button" title="Download transparent PNG (floorplan + solid legend)">PNG α</button>
          </div>
        </div>`
      )
      .join("");
  }

  function buildThumbSvg(map, strokeCol = "#38e2ff") {
    const paths = map.thumb.paths
      .map((d) => `<path d="${d}" fill="rgba(40,126,154,0.34)" stroke="${strokeCol}" stroke-width="2.1" vector-effect="non-scaling-stroke"/>`)
      .join("");
    const marks = map.thumb.marks
      .map(([x, y, cat, tm]) => {
        const col = cat === "flag" ? (TEAM_COL[tm] || "#ff5263")
          : cat === "powerup" ? "#ec5cdc"
          : cat === "controlpoint" ? "#84f55a"
          : cat === "objective" ? "#3ee6a8"
          : "#ffbe3b";
        const r = cat === "flag" || cat === "controlpoint" || cat === "objective" ? 6.5 : 4.2;
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#060a13" stroke-width="1.5"/>`;
      })
      .join("");
    return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${paths}${marks}</svg>`;
  }

  function renderFeaturedTabs() {
    const feats = state.catalog.maps
      .filter((m) => m.featured <= 6)
      .sort((a, b) => a.featured - b.featured);

    $("#featuredTabs").innerHTML = feats
      .map((m) => {
        const mm = MODE_META[m.mode] || MODE_META.DM;
        return `
          <button class="feat-tab ${m.id === state.activeId ? "active" : ""}" data-map-id="${m.id}" type="button" role="tab" aria-selected="${m.id === state.activeId}">
            <div class="feat-mini">${buildThumbSvg(m, mm.color)}</div>
            <div class="feat-top">
              <span class="feat-name">${esc(m.name)}</span>
              ${m.levels > 1 ? `<span class="feat-lv">${m.levels}L</span>` : ""}
            </div>
            <div class="feat-sub">${esc(m.title)}</div>
          </button>`;
      })
      .join("");

    // Quick select dropdown grouped by all 4 UT3 modes
    const modeGroups = ["DM", "WAR", "CTF", "VCTF"];
    const optHtml = modeGroups.map((mode) => {
      const list = state.catalog.maps.filter((m) => m.mode === mode);
      return `<optgroup label="${MODE_META[mode].label} (${list.length})">${list
        .map(
          (m) =>
            `<option value="${m.id}" ${m.id === state.activeId ? "selected" : ""}>${esc(m.name)} — ${esc(m.title)}${m.levels > 1 ? ` (${m.levels}L)` : ""}</option>`
        )
        .join("")}</optgroup>`;
    });
    $("#quickMapSelect").innerHTML = optHtml.join("");
  }

  function syncSelectionsUI() {
    $$(".feat-tab").forEach((el) => {
      const act = el.dataset.mapId === state.activeId;
      el.classList.toggle("active", act);
      el.setAttribute("aria-selected", String(act));
    });
    const sel = $("#quickMapSelect");
    if (sel && sel.value !== state.activeId) sel.value = state.activeId;
    $$(".bp-card").forEach((el) => el.classList.toggle("is-selected", el.dataset.mapId === state.activeId));
  }

  // ==================== 119-MAP GALLERY & SIGNATURE MODES ====================
  function getFilteredMaps() {
    const q = state.gallerySearch.trim().toLowerCase();
    return state.catalog.maps.filter((m) => {
      if (state.galleryMode !== "ALL" && m.mode !== state.galleryMode) return false;
      if (state.galleryTrait === "multi" && m.levels < 2) return false;
      if (state.galleryTrait === "vehicles" && m.vehicles < 1) return false;
      if (state.galleryTrait === "orbs" && !(m.orbs > 0)) return false;
      if (state.galleryTrait === "redeemer" && !m.hasRedeemer) return false;
      if (state.galleryTrait === "deployables" && !(m.deployables > 0)) return false;
      if (state.galleryTrait === "udamage" && !m.hasUDamage) return false;
      if (state.galleryTrait === "belt" && !m.hasBelt) return false;
      if (state.galleryTrait === "locker" && !m.hasLocker) return false;
      if (state.galleryTrait === "terrain" && !m.hasTerrain) return false;
      if (state.galleryTrait === "teleporter" && m.teleporters < 1) return false;
      if (state.galleryTrait === "jumppad" && m.jumppads < 1) return false;
      if (state.galleryTrait === "lift" && m.lifts < 1) return false;
      if (q) {
        const hay = `${m.name} ${m.title} ${m.song || ""} ${m.mode} ${m.weaponList.join(" ")} ${(m.vehicleList || []).join(" ")} ${m.powerupList.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderGallery() {
    const list = getFilteredMaps();
    $("#galleryCount").textContent = `Showing ${list.length} of ${state.catalog.maps.length} UT3 arenas`;

    if (!list.length) {
      $("#blueprintGrid").innerHTML = `<div style="grid-column:1/-1;padding:42px;text-align:center;color:var(--muted);border:1px dashed var(--line-2);border-radius:14px;">No maps match that filter. Try clearing the search or trait filter.</div>`;
      return;
    }

    $("#blueprintGrid").innerHTML = list
      .map((m) => {
        const mm = MODE_META[m.mode] || MODE_META.DM;
        const primarySvg = m.svgs[0];
        const tags = [];
        if (m.vehicles > 0) tags.push(`<span class="bp-tag orange">${m.vehicles} Vehicle${m.vehicles > 1 ? "s" : ""}</span>`);
        if (m.nodes > 0) tags.push(`<span class="bp-tag lime">${m.nodes} Power Nodes</span>`);
        if (m.hasRedeemer) tags.push(`<span class="bp-tag gold">Redeemer</span>`);
        if (m.orbs > 0) tags.push(`<span class="bp-tag cyan">${m.orbs} Orb${m.orbs > 1 ? "s" : ""}</span>`);
        if (m.deployables > 0) tags.push(`<span class="bp-tag">${m.deployables} Deployable${m.deployables > 1 ? "s" : ""}</span>`);
        if (m.hasUDamage) tags.push(`<span class="bp-tag purple">Damage Amp</span>`);
        if (m.hasBelt) tags.push(`<span class="bp-tag gold">Shield Belt</span>`);
        if (m.hasLocker) tags.push(`<span class="bp-tag">Lockers</span>`);
        if (m.jumppads > 0) tags.push(`<span class="bp-tag">${m.jumppads} Jump Pad${m.jumppads > 1 ? "s" : ""}</span>`);
        if (m.teleporters > 0) tags.push(`<span class="bp-tag">${m.teleporters} Tele</span>`);
        if (!tags.length) tags.push(`<span class="bp-tag">${m.weapons} Weapons</span>`, `<span class="bp-tag">${fmtInt(m.navLinks)} Bot Links</span>`);

        return `
          <article class="bp-card ${m.id === state.activeId ? "is-selected" : ""}" data-map-id="${m.id}">
            <div class="bp-preview">
              <div class="bp-corner-badges">
                <span class="mode-badge ${mm.cls}">${m.mode}</span>
                <span class="bp-lev-pill ${m.levels > 1 ? "is-multi" : ""}">${m.levels > 1 ? `${m.levels} LEVELS` : "1 FLOOR"} · ${m.svgs.length} SVG${m.svgs.length > 1 ? "s" : ""}</span>
              </div>
              ${buildThumbSvg(m, mm.color)}
            </div>
            <div class="bp-body">
              <div class="bp-head">
                <div class="bp-name">${esc(m.name)}</div>
                <div class="bp-area">${fmtInt(m.areaM2)} m²</div>
              </div>
              <div class="bp-title">${esc(m.title)}${m.players ? ` · ${esc(m.players)}p` : ""}</div>
              <div class="bp-tags">${tags.slice(0, 4).join("")}</div>
              <div class="bp-foot">
                <span class="bp-author">${esc(m.song || "Unreal Tournament 3")}</span>
                <div class="bp-acts">
                  <button class="row-btn" data-inspect="${m.id}" type="button">Inspect</button>
                  ${primarySvg ? `<a class="row-btn gold" href="${esc(primarySvg.file)}" download="${esc(primarySvg.download)}" data-stop-prop>SVG</a>` : ""}
                  ${primarySvg ? `<button class="row-btn mint" data-card-png="${m.id}" data-stop-prop type="button" title="Download 2K PNG">PNG</button>` : ""}
                  ${primarySvg ? `<button class="row-btn trans" data-card-png-trans="${m.id}" data-stop-prop type="button" title="Download transparent PNG (floorplan + solid legend)">PNG α</button>` : ""}
                </div>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function renderModeSpotlights() {
    const specs = [
      {
        mode: "WAR",
        title: "Warfare",
        col: "#84f55a",
        desc: "Evolution of Onslaught with PowerCores, Prime & Countdown Nodes, Orb runners, Leviathans, and Necris vs. Axon vehicle fleets.",
        picks: ["war-torlan", "war-avalanche", "war-downtown"],
      },
      {
        mode: "VCTF",
        title: "Vehicle CTF",
        col: "#ff7b29",
        desc: "High-velocity hoverboard and vehicle flag runs across massive bridges, canyons, and Necris battlegrounds.",
        picks: ["vctf-suspense", "vctf-kargo", "vctf-necropolis"],
      },
      {
        mode: "CTF",
        title: "Capture the Flag",
        col: "#38e2ff",
        desc: "Tight infantry flag arenas including Coret, Facing Worlds, Hydrosis, and Reflection — every route and jump pad mapped.",
        picks: ["ctf-coret", "ctf-facingworlds", "ctf-hydrosis"],
      },
    ];

    $("#modeSpotlightGrid").innerHTML = specs
      .map((sp) => {
        const maps = state.catalog.maps.filter((m) => m.mode === sp.mode);
        const totVeh = maps.reduce((a, m) => a + m.vehicles, 0);
        const totNodes = maps.reduce((a, m) => a + m.nodes, 0);
        const totOrbs = maps.reduce((a, m) => a + (m.orbs || 0), 0);
        const picks = sp.picks.map((id) => state.mapsById.get(id)).filter(Boolean);
        const mm = MODE_META[sp.mode];
        return `
          <article class="ms-card" style="--ms-col:${sp.col}">
            <div class="ms-head">
              <h3 class="ms-title">${sp.title}</h3>
              <span class="mode-badge ${mm.cls}">${maps.length} MAPS</span>
            </div>
            <p class="ms-desc">${sp.desc}</p>
            <div class="ms-thumbs">
              ${picks
                .map(
                  (m) => `
                  <button class="ms-thumb-btn" data-inspect="${m.id}" type="button" title="Inspect ${esc(m.name)}">
                    ${buildThumbSvg(m, sp.col)}
                    <span>${esc(m.name)}</span>
                  </button>`
                )
                .join("")}
            </div>
            <div class="ms-stats">
              ${sp.mode === "WAR" ? `<span><b>${totNodes}</b> Nodes</span><span><b>${totOrbs}</b> Orbs</span><span><b>${totVeh}</b> Vehicles</span>` : ""}
              ${sp.mode === "VCTF" ? `<span><b>${maps.length}</b> Arenas</span><span><b>${totVeh}</b> Vehicles</span>` : ""}
              ${sp.mode === "CTF" ? `<span><b>${maps.length}</b> Arenas</span><span><b>${maps.reduce((a, m) => a + m.weapons, 0)}</b> Weapons</span>` : ""}
              <span><b>${maps.reduce((a, m) => a + m.svgs.length, 0)}</b> SVGs</span>
            </div>
            <div class="ms-actions">
              <button class="btn btn-glass btn-sm" data-filter-mode="${sp.mode}" type="button">Filter ${sp.mode}</button>
              <button class="btn btn-gold btn-sm" data-export-mode="${sp.mode}" type="button">⬇ Export ${sp.mode} ZIP</button>
            </div>
          </article>`;
      })
      .join("");
  }

  // ==================== ARCHITECTURAL LEDGER ====================
  function renderLedger() {
    const key = state.sortKey;
    const dir = state.sortDir;
    const rows = state.catalog.maps.slice().sort((a, b) => {
      const va = key === "dz" ? a.dims[2] : a[key];
      const vb = key === "dz" ? b.dims[2] : b[key];
      if (typeof va === "string") return va.localeCompare(vb) * dir;
      return ((va || 0) - (vb || 0)) * dir;
    });

    $("#ledgerBody").innerHTML = rows
      .map((m) => {
        const mm = MODE_META[m.mode] || MODE_META.DM;
        const primarySvg = m.svgs[0];
        return `
          <tr class="ledger-row" data-map-id="${m.id}">
            <td><span class="mode-badge ${mm.cls}">${m.mode}</span></td>
            <td><span class="map-cell-main">${esc(m.name)}</span><span class="map-cell-sub">${esc(m.title)}</span></td>
            <td class="mono-num">${esc(m.players || "—")}</td>
            <td class="mono-num">${m.levels}L</td>
            <td class="mono-num">${fmtInt(m.areaM2)} m²</td>
            <td class="mono-num" title="${fmtInt(m.dims[2])} UU">${uuToM(m.dims[2])} m</td>
            <td class="mono-num">${m.vehicles || "—"}</td>
            <td class="mono-num">${m.weapons}</td>
            <td class="mono-num">${m.thingsTotal}</td>
            <td class="mono-num">${fmtInt(m.navLinks)}</td>
            <td class="td-music" title="${esc(m.song || "—")}">${esc(m.song || "—")}</td>
            <td><div class="td-acts">
              <button class="row-btn" data-inspect="${m.id}" type="button">Inspect</button>
              ${primarySvg ? `<a class="row-btn gold" href="${esc(primarySvg.file)}" download="${esc(primarySvg.download)}" data-stop-prop>SVG</a>` : ""}
              ${primarySvg ? `<button class="row-btn trans" data-ledger-png-trans="${m.id}" data-stop-prop type="button" title="Download transparent PNG (floorplan + solid legend)">PNG α</button>` : ""}
            </div></td>
          </tr>`;
      })
      .join("");
  }

  // ==================== RECORDS & DESIGNERS ====================
  function renderRecordsAndAuthors() {
    const maps = state.catalog.maps;
    const by = (fn) => maps.slice().sort((a, b) => fn(b) - fn(a))[0];

    const largest = by((m) => m.areaM2);
    const tallest = by((m) => m.dims[2]);
    const mostLevels = by((m) => m.levels);
    const mostVehicles = by((m) => m.vehicles);
    const densestNav = by((m) => m.navLinks);
    const mostMeshes = by((m) => m.staticMeshes);
    const mostWeapons = by((m) => m.weapons);
    const mostThings = by((m) => m.thingsTotal);

    const cards = [
      ["Largest Battlefield", `${fmtInt(largest.areaM2)} m²`, largest, `${largest.mode} · ${largest.title}`],
      ["Tallest Elevation Drop", `${fmtInt(tallest.dims[2])} UU (${uuToM(tallest.dims[2])} m)`, tallest, tallest.title],
      ["Deepest Level Stack", `${mostLevels.levels} Stacked Levels`, mostLevels, `${mostLevels.svgs.length} official SVG sheets`],
      ["Most Vehicle Factories", `${mostVehicles.vehicles} Vehicles`, mostVehicles, (mostVehicles.vehicleList || []).slice(0, 3).join(", ")],
      ["Densest Bot Nav Mesh", `${fmtInt(densestNav.navLinks)} ReachSpecs`, densestNav, `${fmtInt(densestNav.navNodes)} nav nodes`],
      ["Most Static Meshes", `${fmtInt(mostMeshes.staticMeshes)} Meshes`, mostMeshes, mostMeshes.title],
      ["Heaviest Arsenal", `${mostWeapons.weapons} Weapon Bases`, mostWeapons, mostWeapons.weaponList.slice(0, 3).join(", ")],
      ["Most Cataloged Actors", `${mostThings.thingsTotal} Items`, mostThings, mostThings.title],
    ];

    $("#recordsHeroGrid").innerHTML = cards
      .map(
        ([k, v, m, sub]) => `
        <div class="rec-card" data-inspect="${m.id}">
          <div class="rec-k">${esc(k)}</div>
          <div class="rec-v">${esc(v)}</div>
          <div class="rec-who"><strong>${esc(m.name)}</strong> · ${esc(sub)}</div>
        </div>`
      )
      .join("");

    const vehCounts = new Map();
    for (const m of maps) {
      for (const v of (m.vehicleList || [])) {
        vehCounts.set(v, (vehCounts.get(v) || 0) + 1);
      }
    }
    const songCounts = new Map();
    for (const m of maps) {
      if (m.song) songCounts.set(m.song, (songCounts.get(m.song) || 0) + 1);
    }
    const chips = [
      ...Array.from(vehCounts.entries()).sort((a, b) => b[1] - a[1]),
      ...Array.from(songCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12),
    ];
    $("#authorChips").innerHTML = chips
      .map(
        ([name, cnt]) =>
          `<button class="dual-chip" data-author="${esc(name)}" type="button">${esc(name)} <span>${cnt} map${cnt > 1 ? "s" : ""}</span></button>`
      )
      .join("");
  }

  // ==================== VIEW MODE & CAMERA CONTROLS ====================
  function setViewMode(mode) {
    state.view = mode;
    $$("#viewSwitch .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === mode));
    $$(".ctx-panel").forEach((p) => (p.hidden = p.dataset.ctx !== mode));
    $("#layersRow").hidden = mode === "svg";
    $("#svgViewerLayer").hidden = mode !== "svg";
    if (webgl3dCanvas) webgl3dCanvas.hidden = mode !== "3dworld";
    $("#stageCanvas").style.visibility = mode === "svg" ? "hidden" : "visible";
    $("#inspectTooltip").hidden = true;

    const hints = {
      blueprint: "Scroll zoom · Drag pan · Hover inspect · Click chips to ping",
      "3dworld": "Drag to orbit 360° · Right/Shift+Drag pan · Scroll zoom · WASD/QE fly · Double-click reset",
      "3d": "Drag to orbit 360° (above & below) · Right/Shift+Drag pan · Scroll zoom · Double-click reset",
      xray: "Side elevation cutaway · Click levels to highlight",
      svg: "Authentic toolkit SVG · Scroll zoom · Drag pan",
    };
    $("#canvasHint").textContent = hints[mode] || "";
    if (mode !== "blueprint") {
      disableBlueprintTools();
    }
    if (mode === "svg" && state.detail) updateSvgViewer(state.detail);
    if (mode === "3dworld" && state.detail) ensure3DWorldLoaded(state.detail);
    if (state.detail && state.activeId) syncLocationHash(state.activeId, mode);
  }

  const VALID_VIEWS = new Set(["blueprint", "3dworld", "3d", "xray", "svg"]);

  function parseLocationHash() {
    const raw = window.location.hash.replace(/^#/, "").trim();
    if (!raw) return { mapId: null, view: null, hasDeepLink: false };
    if (raw.includes("=") || raw.includes("&")) {
      const params = new URLSearchParams(raw);
      const rawMap = (params.get("map") || "").trim().toLowerCase();
      const rawView = (params.get("view") || "").trim().toLowerCase();
      const mapId = rawMap && state.mapsById.has(rawMap) ? rawMap : null;
      const view = VALID_VIEWS.has(rawView) ? rawView : null;
      return { mapId, view, hasDeepLink: Boolean(mapId || view) };
    }
    const bare = raw.toLowerCase();
    const mapId = state.mapsById.has(bare) ? bare : null;
    return { mapId, view: null, hasDeepLink: Boolean(mapId) };
  }

  function syncLocationHash(id, view = state.view) {
    if (!id) return;
    const next = view && view !== "blueprint" ? `#map=${id}&view=${view}` : `#map=${id}`;
    if (window.location.hash !== next) {
      history.replaceState(null, "", next);
    }
  }

  function disableBlueprintTools() {
    state.routeMode = false;
    state.rulerMode = false;
    state.routeStart = state.routeEnd = state.routePath = null;
    state.rulerA = state.rulerB = null;
    $("#btnRouteTool").classList.remove("active");
    $("#btnRulerTool").classList.remove("active");
    canvasWrap.classList.remove("route-mode");
    updateToolHud();
  }

  function resetViewCamera() {
    state.zoom2d = 1.0;
    state.panX = 0;
    state.panY = 0;
    state.yaw = -0.52;
    state.pitch = 0.62;
    state.zoom3d = 1.0;
    state.pan3dX = 0;
    state.pan3dY = 0;
    if (map3d) map3d.resetCamera();
    state.svgZoom = 1.0;
    state.svgPanX = 0;
    state.svgPanY = 0;
    applySvgTransform();
  }

  function zoomBy(factor, clientX = null, clientY = null) {
    if (state.view === "blueprint") {
      const prev = state.zoom2d;
      state.zoom2d = Math.max(0.45, Math.min(14, prev * factor));
      if (clientX !== null && clientY !== null) {
        const rect = canvasWrap.getBoundingClientRect();
        const mx = clientX - rect.left - rect.width * 0.5;
        const my = clientY - rect.top - rect.height * 0.5;
        const ratio = state.zoom2d / prev;
        state.panX = mx - (mx - state.panX) * ratio;
        state.panY = my - (my - state.panY) * ratio;
      }
    } else if (state.view === "3dworld" && map3d) {
      map3d.zoom(factor);
    } else if (state.view === "3d") {
      state.zoom3d = Math.max(0.45, Math.min(4.5, state.zoom3d * factor));
    } else if (state.view === "svg") {
      state.svgZoom = Math.max(0.6, Math.min(8, state.svgZoom * factor));
      applySvgTransform();
    }
  }

  // ==================== POINTER & HOVER INTERACTIONS ====================
  function updateHoverInspect(clientX, clientY) {
    const tt = $("#inspectTooltip");
    if (!state.detail || state.dragging || state.view !== "blueprint") {
      state.hoverItem = null;
      tt.hidden = true;
      return;
    }
    const rect = canvasWrap.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const tf = get2DTransform(state.detail, rect.width, rect.height);
    const lev = state.activeLevel >= 0 ? state.detail.levels[state.activeLevel] : null;

    let best = null, bestD = 18 * 18;
    for (const it of state.detail.things) {
      if (!isThingLayerOn(it.c)) continue;
      if (lev && !zInLevel(it.z, lev)) continue;
      const [sx, sy] = tf.toScreen(it.x, it.y);
      const d2 = (sx - mx) ** 2 + (sy - my) ** 2;
      if (d2 < bestD) { bestD = d2; best = it; }
    }

    state.hoverItem = best;
    if (!best) {
      tt.hidden = true;
      return;
    }

    const lines = [
      `Class: ${esc(best.cls)}`,
      `Elevation Z: ${best.z} UU (${uuToM(best.z)} m)`,
    ];
    if (best.locker && best.locker.length) {
      lines.push(`Contains: ${esc(best.locker.join(", "))}`);
    }
    if (best.to) {
      const dist = Math.hypot(best.to[0] - best.x, best.to[1] - best.y, best.to[2] - best.z);
      lines.push(`Warp Dist: ${Math.round(dist)} UU (${uuToM(dist)} m)`);
    }
    if (best.k) {
      lines.push(`Kick Vel: [${best.k.join(", ")}]`);
    }

    const ttIcon = window.UTAtlasSymbols ? window.UTAtlasSymbols.toSvgHtml(best, { game: "ut3", size: 20 }) : "";
    tt.innerHTML = `
      <div class="tt-cat">${esc(best.c)}</div>
      <div class="tt-head">${ttIcon}<div class="tt-name">${esc(best.l)}</div></div>
      <div class="tt-meta">${lines.join("<br>")}</div>
    `;
    tt.hidden = false;
    const left = Math.min(rect.width - 230, Math.max(12, mx + 16));
    const top = Math.min(rect.height - 108, Math.max(12, my - 12));
    tt.style.left = `${left}px`;
    tt.style.top = `${top}px`;
  }

  function wireEvents() {
    window.addEventListener("resize", () => {
      resizeHeroCanvas();
      resizeStageCanvas();
    });

    if (window.ResizeObserver) {
      new ResizeObserver(() => resizeStageCanvas()).observe(canvasWrap);
    }

    new IntersectionObserver(
      (entries) => (state.heroVisible = entries[0].isIntersecting),
      { threshold: 0.02 }
    ).observe($(".hero"));

    $("#viewSwitch").addEventListener("click", (e) => {
      const btn = e.target.closest(".seg-btn");
      if (btn) setViewMode(btn.dataset.view);
    });

    $("#onsSetupPills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn || !state.detail) return;
      state.activeOnsSetup = Number(btn.dataset.onsIdx);
      renderOnsSetupBar(state.detail);
    });

    $("#featuredTabs").addEventListener("click", (e) => {
      const tab = e.target.closest(".feat-tab");
      if (tab) loadMapDetail(tab.dataset.mapId);
    });

    $("#quickMapSelect").addEventListener("change", (e) => {
      loadMapDetail(e.target.value);
    });

    const pickRandom = () => {
      if (!state.catalog) return;
      const list = state.catalog.maps.filter((m) => m.id !== state.activeId);
      const pick = list[Math.floor(Math.random() * list.length)];
      if (pick) loadMapDetail(pick.id, true);
    };
    $("#btnSurpriseTop").addEventListener("click", pickRandom);
    $("#btnSurpriseHero").addEventListener("click", pickRandom);

    canvasWrap.addEventListener("contextmenu", (e) => {
      if (state.view === "3d" || state.view === "3dworld") e.preventDefault();
    });

    canvasWrap.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".stage-float-tools, .focus-hud")) return;
      state.dragging = true;
      state.dragMode =
        (state.view === "3d" || state.view === "3dworld") && (e.button === 2 || e.button === 1 || e.shiftKey)
          ? "pan"
          : "orbit";
      state.dragMoved = false;
      state.lastPtr = [e.clientX, e.clientY];
      canvasWrap.classList.add("dragging");
      try { canvasWrap.setPointerCapture(e.pointerId); } catch {}
    });

    canvasWrap.addEventListener("pointermove", (e) => {
      if (!state.dragging) {
        updateHoverInspect(e.clientX, e.clientY);
        return;
      }
      const dx = e.clientX - state.lastPtr[0];
      const dy = e.clientY - state.lastPtr[1];
      if (Math.hypot(dx, dy) > 3) state.dragMoved = true;
      state.lastPtr = [e.clientX, e.clientY];

      if (state.view === "blueprint") {
        state.panX += dx;
        state.panY += dy;
      } else if (state.view === "3dworld" && map3d) {
        if (state.dragMode === "pan") map3d.pan(dx, dy);
        else map3d.orbit(dx, dy);
      } else if (state.view === "3d") {
        if (state.dragMode === "pan") {
          state.pan3dX += dx;
          state.pan3dY += dy;
        } else {
          state.yaw -= dx * 0.0085;
          state.pitch = Math.max(-1.55, Math.min(1.55, state.pitch + dy * 0.0075));
        }
      } else if (state.view === "svg") {
        state.svgPanX += dx;
        state.svgPanY += dy;
        applySvgTransform();
      }
    });

    canvasWrap.addEventListener("pointerup", (e) => {
      const wasClick = state.dragging && !state.dragMoved;
      state.dragging = false;
      canvasWrap.classList.remove("dragging");

      if (wasClick && state.view === "blueprint" && state.detail) {
        const rect = canvasWrap.getBoundingClientRect();
        const tf = get2DTransform(state.detail, rect.width, rect.height);
        const [wx, wy] = tf.toWorld(e.clientX - rect.left, e.clientY - rect.top);

        if (state.rulerMode) {
          if (!state.rulerA || state.rulerB) {
            state.rulerA = [wx, wy];
            state.rulerB = null;
          } else {
            state.rulerB = [wx, wy];
          }
          updateToolHud();
        } else if (state.routeMode) {
          const nodeIdx = findNearestNavNode(wx, wy);
          if (nodeIdx >= 0) {
            if (state.routeStart === null || state.routeEnd !== null) {
              state.routeStart = nodeIdx;
              state.routeEnd = null;
              state.routePath = null;
            } else {
              state.routeEnd = nodeIdx;
              state.routePath = computeShortestPath(state.routeStart, state.routeEnd);
            }
            updateToolHud();
          }
        }
      }
    });

    canvasWrap.addEventListener("pointercancel", () => {
      state.dragging = false;
      canvasWrap.classList.remove("dragging");
    });

    canvasWrap.addEventListener("pointerleave", () => {
      state.hoverItem = null;
      $("#inspectTooltip").hidden = true;
    });

    canvasWrap.addEventListener("wheel", (e) => {
      if (state.view === "xray") return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      zoomBy(factor, e.clientX, e.clientY);
    }, { passive: false });

    canvasWrap.addEventListener("dblclick", resetViewCamera);

    $("#btnZoomIn").addEventListener("click", () => zoomBy(1.25));
    $("#btnZoomOut").addEventListener("click", () => zoomBy(0.8));
    $("#btnResetView").addEventListener("click", resetViewCamera);
    $("#btnFullscreen").addEventListener("click", () => {
      const shell = $("#stageShell");
      if (!document.fullscreenElement) shell.requestFullscreen?.();
      else document.exitFullscreen?.();
    });

    $("#btnRouteTool").addEventListener("click", () => {
      const next = !state.routeMode;
      disableBlueprintTools();
      if (next) {
        state.routeMode = true;
        $("#btnRouteTool").classList.add("active");
        canvasWrap.classList.add("route-mode");
        updateToolHud();
      }
    });

    $("#btnRulerTool").addEventListener("click", () => {
      const next = !state.rulerMode;
      disableBlueprintTools();
      if (next) {
        state.rulerMode = true;
        $("#btnRulerTool").classList.add("active");
        canvasWrap.classList.add("route-mode");
        updateToolHud();
      }
    });

    $("#routeClear").addEventListener("click", disableBlueprintTools);

    $("#btnSweepToggle").addEventListener("click", (e) => {
      state.radarSweep = !state.radarSweep;
      e.currentTarget.classList.toggle("active", state.radarSweep);
    });

    const toggleBots = () => {
      state.liveBots = !state.liveBots;
      $("#btnBotsToggle2d").classList.toggle("active", state.liveBots);
      $("#btnBotsToggle3d").classList.toggle("active", state.liveBots);
      $("#btnBotsToggleWorld")?.classList.toggle("active", state.liveBots);
    };
    $("#btnBotsToggle2d").addEventListener("click", toggleBots);
    $("#btnBotsToggle3d").addEventListener("click", toggleBots);
    $("#btnBotsToggleWorld")?.addEventListener("click", toggleBots);

    $("#paletteGroup").addEventListener("click", (e) => {
      const b = e.target.closest(".pill-btn");
      if (!b) return;
      state.palette = b.dataset.pal;
      if (map3d) map3d.setPalette(state.palette);
      $$("#paletteGroup .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
    });

    $("#explodeSlider").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.explode = v / 100;
      $("#explodeVal").textContent = `${v}%`;
    });

    const toggleOrbit = () => {
      state.autoOrbit = !state.autoOrbit;
      if (map3d) map3d.autoOrbit = state.autoOrbit;
      $("#btnAutoOrbit").classList.toggle("active", state.autoOrbit);
      $("#btnAutoOrbitWorld")?.classList.toggle("active", state.autoOrbit);
    };
    $("#btnAutoOrbit").addEventListener("click", toggleOrbit);
    $("#btnAutoOrbitWorld")?.addEventListener("click", toggleOrbit);

    $("#world3dStyleGroup")?.addEventListener("click", (e) => {
      const b = e.target.closest(".pill-btn");
      if (!b || !map3d) return;
      map3d.style = Number(b.dataset.style);
      $$("#world3dStyleGroup .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
    });
    $("#btn3dCutaway")?.addEventListener("click", (e) => {
      if (!map3d) return;
      map3d.cutaway = !map3d.cutaway;
      e.currentTarget.classList.toggle("active", map3d.cutaway);
    });
    $("#btn3dRoofs")?.addEventListener("click", (e) => {
      if (!map3d) return;
      map3d.showRoofs = !map3d.showRoofs;
      e.currentTarget.classList.toggle("active", map3d.showRoofs);
    });

    $("#xrayAxisGroup").addEventListener("click", (e) => {
      const b = e.target.closest(".pill-btn");
      if (!b) return;
      state.xrayAxis = b.dataset.axis;
      $$("#xrayAxisGroup .pill-btn").forEach((x) => x.classList.toggle("active", x === b));
    });

    $("#btnXrayPaths").addEventListener("click", (e) => {
      state.xrayPaths = !state.xrayPaths;
      e.currentTarget.classList.toggle("active", state.xrayPaths);
    });

    $("#btnXrayArcs").addEventListener("click", (e) => {
      state.xrayArcs = !state.xrayArcs;
      e.currentTarget.classList.toggle("active", state.xrayArcs);
    });

    $("#svgSheetPills").addEventListener("click", (e) => {
      const b = e.target.closest(".pill-btn");
      if (!b || !state.detail) return;
      state.svgSheetIdx = Number(b.dataset.svgIdx);
      state.svgZoom = 1.0; state.svgPanX = 0; state.svgPanY = 0;
      updateSvgViewer(state.detail);
    });

    $("#layerChips").addEventListener("click", (e) => {
      const ch = e.target.closest(".lchip");
      if (!ch) return;
      const k = ch.dataset.layer;
      state.layers[k] = !state.layers[k];
      ch.classList.toggle("active", state.layers[k]);
      if (state.detail) renderManifest(state.detail);
    });

    $("#levelStack").addEventListener("click", (e) => {
      const btn = e.target.closest(".lev-btn");
      if (!btn || !state.detail) return;
      state.activeLevel = Number(btn.dataset.lev);
      renderLevelStack(state.detail);
      updateLevelStatusText(state.detail);
      if (state.view === "svg") {
        const idx = state.detail.svgs.findIndex((sv) => sv.level === state.activeLevel);
        if (idx >= 0) {
          state.svgSheetIdx = idx;
          updateSvgViewer(state.detail);
        }
      }
    });

    const handlePingClick = (e) => {
      const ch = e.target.closest("[data-ping]");
      if (!ch || !state.detail) return;
      const lbl = ch.dataset.ping;
      state.pingLabel = state.pingLabel === lbl ? null : lbl;
      if (state.pingLabel && ch.dataset.layer) {
        ensureLayerVisible(ch.dataset.layer);
      }
      renderManifest(state.detail);
      renderAssaultObjectives(state.detail);
      if (state.view === "svg" && state.pingLabel) setViewMode("blueprint");
    };
    $("#manifestChips").addEventListener("click", handlePingClick);
    $("#asObjList").addEventListener("click", handlePingClick);

    $("#btnClearPing").addEventListener("click", () => {
      state.pingLabel = null;
      if (state.detail) {
        renderManifest(state.detail);
        renderAssaultObjectives(state.detail);
      }
    });

    $("#svgDlList").addEventListener("click", (e) => {
      const viewBtn = e.target.closest("[data-open-svg]");
      if (viewBtn && state.detail) {
        state.svgSheetIdx = Number(viewBtn.dataset.openSvg);
        setViewMode("svg");
        return;
      }
      const pngBtn = e.target.closest("[data-dl-png]");
      if (pngBtn && state.detail) {
        const sv = state.detail.svgs[Number(pngBtn.dataset.dlPng)];
        if (sv) downloadSvgSheetAsPng(sv, 2048, pngBtn);
      }
      const pngTransBtn = e.target.closest("[data-dl-png-trans]");
      if (pngTransBtn && state.detail) {
        const sv = state.detail.svgs[Number(pngTransBtn.dataset.dlPngTrans)];
        if (sv) downloadSvgSheetAsPng(sv, 2048, pngTransBtn, true);
      }
    });

    // Export triggers
    $("#btnOpenExportTop")?.addEventListener("click", () => openExportModal("all"));
    $("#btnExportHero")?.addEventListener("click", () => openExportModal("all"));
    $("#btnExportAllQuick")?.addEventListener("click", () => openExportModal("all"));
    $("#btnExportMapQuick")?.addEventListener("click", () => openExportModal("current"));
    $("#btnExportGallery")?.addEventListener("click", () => {
      const filt = getFilteredMaps();
      openExportModal(filt.length < state.catalog.maps.length ? "filtered" : "all");
    });

    // Mode spotlight interactions
    $("#modeSpotlightGrid").addEventListener("click", (e) => {
      const insp = e.target.closest("[data-inspect]");
      if (insp) {
        loadMapDetail(insp.dataset.inspect, true);
        return;
      }
      const filtBtn = e.target.closest("[data-filter-mode]");
      if (filtBtn) {
        state.galleryMode = filtBtn.dataset.filterMode;
        state.galleryTrait = "all";
        state.gallerySearch = "";
        $("#gallerySearch").value = "";
        $("#gallerySearchClear").hidden = true;
        $$("#galleryModeTabs .scope-btn").forEach((x) => x.classList.toggle("active", x.dataset.mode === state.galleryMode));
        $$("#traitPills .qpill").forEach((x) => x.classList.toggle("active", x.dataset.trait === "all"));
        renderGallery();
        $("#gallery").scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const expBtn = e.target.closest("[data-export-mode]");
      if (expBtn) {
        const mode = expBtn.dataset.exportMode;
        state.galleryMode = mode;
        state.galleryTrait = "all";
        state.gallerySearch = "";
        $$("#galleryModeTabs .scope-btn").forEach((x) => x.classList.toggle("active", x.dataset.mode === mode));
        $$("#traitPills .qpill").forEach((x) => x.classList.toggle("active", x.dataset.trait === "all"));
        renderGallery();
        openExportModal(mode === "WAR" ? "war" : "filtered");
      }
    });

    $("#btnExportCanvasPng")?.addEventListener("click", exportCurrentViewportPng);
    $("#btnSnapshotPng")?.addEventListener("click", exportCurrentViewportPng);
    $("#btnSnapshotPngTrans")?.addEventListener("click", () => exportCurrentViewportPng(true));
    $("#btnExpSingleViewPng")?.addEventListener("click", () => {
      exportCurrentViewportPng();
      closeExportModal();
    });
    $("#btnExpSingleViewPngTrans")?.addEventListener("click", () => {
      exportCurrentViewportPng(true);
      closeExportModal();
    });
    $("#btnDownloadSvgAsPngBar")?.addEventListener("click", (e) => {
      if (!state.detail) return;
      const sv = state.detail.svgs[state.svgSheetIdx] || state.detail.svgs[0];
      if (sv) downloadSvgSheetAsPng(sv, 2048, e.currentTarget);
    });
    $("#btnDownloadSvgAsPngTransBar")?.addEventListener("click", (e) => {
      if (!state.detail) return;
      const sv = state.detail.svgs[state.svgSheetIdx] || state.detail.svgs[0];
      if (sv) downloadSvgSheetAsPng(sv, 2048, e.currentTarget, true);
    });
    $("#btnExportTransPng")?.addEventListener("click", (e) => {
      if (!state.detail) return;
      const idx = state.view === "svg"
        ? state.svgSheetIdx
        : Math.max(0, state.detail.svgs.findIndex((sv) => sv.level === state.activeLevel));
      const sv = state.detail.svgs[idx] || state.detail.svgs[0];
      if (sv) downloadSvgSheetAsPng(sv, 2048, e.currentTarget, true);
    });

    // Modal controls
    $("#btnCloseExport")?.addEventListener("click", closeExportModal);
    $("#exportModal")?.addEventListener("click", (e) => {
      if (e.target === $("#exportModal") && !expState.running) closeExportModal();
    });
    $("#expScopeGroup")?.addEventListener("click", (e) => {
      const b = e.target.closest(".exp-opt");
      if (!b || expState.running) return;
      expState.scope = b.dataset.scope;
      syncExportModalUI();
    });
    $("#expFormatGroup")?.addEventListener("click", (e) => {
      const b = e.target.closest(".exp-opt");
      if (!b || expState.running) return;
      expState.format = b.dataset.format;
      syncExportModalUI();
    });
    $("#expSheetsGroup")?.addEventListener("click", (e) => {
      const b = e.target.closest(".exp-opt");
      if (!b || expState.running) return;
      expState.sheets = b.dataset.sheets;
      syncExportModalUI();
    });
    $("#expResGroup")?.addEventListener("click", (e) => {
      const b = e.target.closest(".exp-opt");
      if (!b || expState.running) return;
      expState.res = Number(b.dataset.res);
      syncExportModalUI();
    });
    $("#expBgGroup")?.addEventListener("click", (e) => {
      const b = e.target.closest(".exp-opt");
      if (!b || expState.running) return;
      expState.bg = b.dataset.bg;
      syncExportModalUI();
    });
    $("#btnStartExport")?.addEventListener("click", runBatchExport);
    $("#btnCancelExport")?.addEventListener("click", () => {
      expState.cancelled = true;
    });

    // Gallery filters
    $("#galleryModeTabs").addEventListener("click", (e) => {
      const b = e.target.closest(".scope-btn");
      if (!b) return;
      state.galleryMode = b.dataset.mode;
      $$("#galleryModeTabs .scope-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderGallery();
    });

    $("#traitPills").addEventListener("click", (e) => {
      const b = e.target.closest(".qpill");
      if (!b) return;
      state.galleryTrait = b.dataset.trait;
      $$("#traitPills .qpill").forEach((x) => x.classList.toggle("active", x === b));
      renderGallery();
    });

    const searchInp = $("#gallerySearch");
    const searchClr = $("#gallerySearchClear");
    searchInp.addEventListener("input", () => {
      state.gallerySearch = searchInp.value;
      searchClr.hidden = !state.gallerySearch;
      renderGallery();
    });
    searchClr.addEventListener("click", () => {
      searchInp.value = "";
      state.gallerySearch = "";
      searchClr.hidden = true;
      renderGallery();
    });

    $("#blueprintGrid").addEventListener("click", (e) => {
      const pngBtn = e.target.closest("[data-card-png]");
      if (pngBtn) {
        const m = state.mapsById.get(pngBtn.dataset.cardPng);
        if (m && m.svgs[0]) downloadSvgSheetAsPng(m.svgs[0], 2048, pngBtn);
        return;
      }
      const pngTransBtn = e.target.closest("[data-card-png-trans]");
      if (pngTransBtn) {
        const m = state.mapsById.get(pngTransBtn.dataset.cardPngTrans);
        if (m && m.svgs[0]) downloadSvgSheetAsPng(m.svgs[0], 2048, pngTransBtn, true);
        return;
      }
      if (e.target.closest("[data-stop-prop]")) return;
      const btn = e.target.closest("[data-inspect]");
      const card = e.target.closest(".bp-card");
      const id = btn?.dataset.inspect || card?.dataset.mapId;
      if (id) loadMapDetail(id, true);
    });

    // Ledger sort & click
    $("#ledgerTable thead").addEventListener("click", (e) => {
      const th = e.target.closest("th.sortable");
      if (!th) return;
      const key = th.dataset.sort;
      if (state.sortKey === key) state.sortDir *= -1;
      else { state.sortKey = key; state.sortDir = key === "name" || key === "author" || key === "mode" || key === "song" ? 1 : -1; }
      $$("#ledgerTable th.sortable").forEach((x) => {
        x.classList.toggle("active-sort", x === th);
        const ic = x.querySelector(".sort-ic");
        if (ic) ic.textContent = x === th ? (state.sortDir === 1 ? "▲" : "▼") : "";
      });
      renderLedger();
    });

    $("#ledgerBody").addEventListener("click", (e) => {
      const pngTransBtn = e.target.closest("[data-ledger-png-trans]");
      if (pngTransBtn) {
        const m = state.mapsById.get(pngTransBtn.dataset.ledgerPngTrans);
        if (m && m.svgs[0]) downloadSvgSheetAsPng(m.svgs[0], 2048, pngTransBtn, true);
        return;
      }
      if (e.target.closest("[data-stop-prop]")) return;
      const row = e.target.closest(".ledger-row");
      const btn = e.target.closest("[data-inspect]");
      const id = btn?.dataset.inspect || row?.dataset.mapId;
      if (id) loadMapDetail(id, true);
    });

    $("#recordsHeroGrid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-inspect]");
      if (card) loadMapDetail(card.dataset.inspect, true);
    });

    $("#authorChips").addEventListener("click", (e) => {
      const ch = e.target.closest("[data-author]");
      if (!ch) return;
      state.galleryMode = "ALL";
      state.galleryTrait = "all";
      state.gallerySearch = ch.dataset.author;
      $$("#galleryModeTabs .scope-btn").forEach((x) => x.classList.toggle("active", x.dataset.mode === "ALL"));
      $$("#traitPills .qpill").forEach((x) => x.classList.toggle("active", x.dataset.trait === "all"));
      searchInp.value = state.gallerySearch;
      searchClr.hidden = false;
      renderGallery();
      $("#gallery").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      navigator.clipboard?.writeText(btn.dataset.copy).catch(() => {});
      btn.classList.add("is-copied");
      const lbl = btn.querySelector("[data-copy-label]");
      if (lbl) lbl.textContent = "Copied!";
      setTimeout(() => {
        btn.classList.remove("is-copied");
        if (lbl) lbl.textContent = "Copy";
      }, 1500);
    });

    const FLY_KEYS = new Set(["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#exportModal").hidden && !expState.running) {
        closeExportModal();
        return;
      }
      if (e.target.matches("input, select, textarea")) return;
      const k = e.key.toLowerCase();
      if (state.view === "3dworld" && map3d && FLY_KEYS.has(k)) {
        if (k.startsWith("arrow")) e.preventDefault();
        map3d.keys.add(k);
        return;
      }
      if (k === "r") resetViewCamera();
      if (e.key === "+" || e.key === "=") zoomBy(1.25);
      if (e.key === "-") zoomBy(0.8);
    });
    window.addEventListener("keyup", (e) => {
      if (map3d) map3d.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener("blur", () => {
      if (map3d) map3d.keys.clear();
    });
  }

  // ==================== EXPORT ENGINE (PNG, SVG & ZERO-DEP ZIP) ====================
  const expState = {
    scope: "all",       // "current" | "filtered" | "ons" | "all"
    format: "svg",      // "svg" | "png" | "both"
    sheets: "overview", // "overview" | "all"
    res: 2048,
    bg: "solid",        // "solid" | "transparent"
    running: false,
    cancelled: false,
  };

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(entries) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    for (const { name, data } of entries) {
      const nameBytes = enc.encode(name);
      const crc = crc32(data);
      const sz = data.length;

      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5421, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, sz, true);
      lv.setUint32(22, sz, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      parts.push(local, data);

      const cd = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, sz, true);
      cv.setUint32(24, sz, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);

      offset += local.length + sz;
    }

    let cdSize = 0;
    for (const c of central) { parts.push(c); cdSize += c.length; }

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    parts.push(eocd);

    return new Blob(parts, { type: "application/zip" });
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function makeSvgTransparent(svgText) {
    const vbMatch = svgText.match(/viewBox="0\s+0\s+([0-9.]+)\s+([0-9.]+)"/i);
    const vw = vbMatch ? parseFloat(vbMatch[1]) : 4096;
    const vh = vbMatch ? parseFloat(vbMatch[2]) : 2304;
    const sc = vw / 4096;

    // 1. Remove full-canvas dark background rect
    let out = svgText.replace(/<rect\b[^>]*width="100%"[^>]*height="100%"[^>]*\/?>/i, "");

    // 2. Remove outer background coordinate grid lines
    out = out.replace(/<(?:path|polyline|line)\b[^>]*stroke="#182234"[^>]*\/>/gi, "");

    // 3. Solidify semi-transparent ghost floor footprints so multi-level plans remain fully materialized
    out = out.replace(
      /fill="#1e2c42"\s+stroke="#3c4e68"([^>]*?)opacity="0\.550"/gi,
      'fill="#151f2f" stroke="#253144"$1opacity="1.000"'
    );

    // 4. Clip floorplan area before divider & give legend sidebar a solid card surrounded by 100% transparency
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
      const openGroupRe = /<g\b[^>]*>/i;
      const openM = out.match(openGroupRe);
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
          const svgOpenTag = out.slice(0, splitAt);
          const planBody = out.slice(splitAt, divMatch.index);
          const legendBody = out.slice(divMatch.index + divMatch[0].length);
          out = `${svgOpenTag}${defsTag}<g clip-path="url(#atlasPlanClip)">${planBody}</g>${legendCard}${legendBody}`;
        } else {
          out = out.replace(divRe, legendCard);
        }
      }
    } else if (/\bCampaign\b|<text\b[^>]*x="120"\s+y="70"/i.test(out)) {
      // Campaign world map sheet: give top title banner a solid backdrop card over transparency
      const banner = `<rect x="86" y="34" width="${Math.max(400, vw - 172)}" height="198" rx="20" ry="20" fill="#090e18" stroke="#3c4a62" stroke-width="2.2"/>`;
      out = out.replace(/(<g\b[^>]*>)/i, `$1\n${banner}`);
    }

    return out;
  }

  async function svgTextToPngBytes(svgText, width = 2048, transparent = false) {
    const srcSvg = transparent ? makeSvgTransparent(svgText) : svgText;
    const vbMatch = srcSvg.match(/viewBox="0\s+0\s+([0-9.]+)\s+([0-9.]+)"/i);
    const aspect = vbMatch ? (parseFloat(vbMatch[2]) / parseFloat(vbMatch[1])) : (9 / 16);
    const height = Math.round(width * aspect);
    const blob = new Blob([srcSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error("SVG image decode failed"));
        im.src = url;
      });
      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const octx = off.getContext("2d");
      if (transparent) {
        octx.clearRect(0, 0, width, height);
      } else {
        octx.fillStyle = "#090e18";
        octx.fillRect(0, 0, width, height);
      }
      octx.drawImage(img, 0, 0, width, height);
      const pngBlob = await new Promise((res) => off.toBlob(res, "image/png"));
      return new Uint8Array(await pngBlob.arrayBuffer());
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function downloadSvgSheetAsPng(sv, width = 2048, btnEl = null, transparent = false) {
    const orig = btnEl ? btnEl.textContent : "";
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "…"; }
    try {
      const res = await fetch(sv.file);
      const svgText = await res.text();
      const bytes = await svgTextToPngBytes(svgText, width, transparent);
      const suffix = transparent ? "_transparent.png" : ".png";
      const pngName = sv.download.replace(/\.svg$/i, "") + suffix;
      triggerBlobDownload(new Blob([bytes], { type: "image/png" }), pngName);
    } catch (err) {
      console.error("PNG export failed:", err);
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
    }
  }

  async function exportCurrentViewportPng(transparent = false) {
    const isTrans = transparent === true;
    if (!state.detail) return;
    if (state.view === "svg") {
      const sv = state.detail.svgs[state.svgSheetIdx] || state.detail.svgs[0];
      if (sv) await downloadSvgSheetAsPng(sv, 2048, null, isTrans);
      return;
    }
    const out = document.createElement("canvas");
    out.width = stageCanvas.width;
    out.height = stageCanvas.height;
    const octx = out.getContext("2d");
    if (isTrans) {
      octx.clearRect(0, 0, out.width, out.height);
    } else {
      const grad = octx.createRadialGradient(
        out.width * 0.5, out.height * 0.48, 20,
        out.width * 0.5, out.height * 0.48, out.width * 0.65
      );
      grad.addColorStop(0, "#0d1628");
      grad.addColorStop(1, "#060a13");
      octx.fillStyle = grad;
      octx.fillRect(0, 0, out.width, out.height);
    }
    if (state.view === "3dworld" && webgl3dCanvas && !webgl3dCanvas.hidden) {
      octx.drawImage(webgl3dCanvas, 0, 0, out.width, out.height);
    }
    octx.drawImage(stageCanvas, 0, 0);
    const pngBlob = await new Promise((res) => out.toBlob(res, "image/png"));
    const lvTag = state.activeLevel >= 0 ? `_L${state.activeLevel + 1}` : "";
    const suf = isTrans ? "_transparent.png" : ".png";
    triggerBlobDownload(pngBlob, `${state.detail.name}${lvTag}_${state.view}${suf}`);
  }

  function getExportTargets() {
    if (!state.catalog) return { maps: [], sheets: [] };
    let maps = [];
    if (expState.scope === "current") {
      const cur = state.mapsById.get(state.activeId);
      if (cur) maps = [cur];
    } else if (expState.scope === "war") {
      maps = state.catalog.maps.filter((m) => m.mode === "WAR");
    } else if (expState.scope === "filtered") {
      maps = getFilteredMaps();
    } else {
      maps = state.catalog.maps;
    }
    const sheets = [];
    for (const m of maps) {
      if (expState.sheets === "overview") {
        if (m.svgs[0]) sheets.push({ map: m, sv: m.svgs[0] });
      } else {
        for (const sv of m.svgs) sheets.push({ map: m, sv });
      }
    }
    return { maps, sheets };
  }

  function openExportModal(defaultScope = "all") {
    if (!state.catalog) return;
    expState.scope = defaultScope;
    const cur = state.mapsById.get(state.activeId);
    if (cur) {
      $("#expScopeCurName").textContent = cur.name;
      $("#expScopeCurSub").textContent = `${cur.svgs.length} sheet${cur.svgs.length > 1 ? "s" : ""}`;
    }
    const filt = getFilteredMaps();
    $("#expScopeFiltSub").textContent = `${filt.length} map${filt.length === 1 ? "" : "s"}`;
    $("#expProgressWrap").hidden = true;
    $("#btnCancelExport").hidden = true;
    $("#btnStartExport").disabled = false;
    syncExportModalUI();
    $("#exportModal").hidden = false;
  }

  function closeExportModal() {
    $("#exportModal").hidden = true;
  }

  function syncExportModalUI() {
    $$("#expScopeGroup .exp-opt").forEach((b) => b.classList.toggle("active", b.dataset.scope === expState.scope));
    $$("#expFormatGroup .exp-opt").forEach((b) => b.classList.toggle("active", b.dataset.format === expState.format));
    $$("#expSheetsGroup .exp-opt").forEach((b) => b.classList.toggle("active", b.dataset.sheets === expState.sheets));
    $$("#expResGroup .exp-opt").forEach((b) => b.classList.toggle("active", Number(b.dataset.res) === expState.res));
    $$("#expBgGroup .exp-opt").forEach((b) => b.classList.toggle("active", b.dataset.bg === expState.bg));
    $("#expResField").hidden = expState.format === "svg";

    const { maps, sheets } = getExportTargets();
    const mult = expState.format === "both" ? 2 : 1;
    const totalFiles = sheets.length * mult;
    const pngLabel = `${expState.res === 3840 ? "4K" : "2K"}${expState.bg === "transparent" ? " Transparent" : ""} PNG`;
    const fmtText = expState.format === "both"
      ? `SVG + ${pngLabel}`
      : expState.format === "png"
      ? pngLabel
      : "Official SVG";

    if (totalFiles === 1 && expState.format !== "both") {
      $("#expSummary").innerHTML = `Ready to download <strong>1 ${fmtText} file</strong> directly for <strong>${esc(maps[0]?.name || "")}</strong>.`;
      $("#btnStartExport").textContent = `⬇ Download ${expState.format.toUpperCase()}`;
    } else {
      $("#expSummary").innerHTML = `Ready to package <strong>${totalFiles} ${fmtText} file${totalFiles === 1 ? "" : "s"}</strong> across <strong>${maps.length} map${maps.length === 1 ? "" : "s"}</strong> into one <code>.zip</code> archive.`;
      $("#btnStartExport").textContent = "⬇ Download .ZIP Archive";
    }
  }

  async function runBatchExport() {
    const { maps, sheets } = getExportTargets();
    if (!sheets.length || expState.running) return;

    if (sheets.length === 1 && expState.format !== "both") {
      const sv = sheets[0].sv;
      if (expState.format === "svg") {
        const res = await fetch(sv.file);
        const blob = await res.blob();
        triggerBlobDownload(blob, sv.download);
      } else {
        await downloadSvgSheetAsPng(sv, expState.res, $("#btnStartExport"), expState.bg === "transparent");
      }
      return;
    }

    expState.running = true;
    expState.cancelled = false;
    $("#expProgressWrap").hidden = false;
    $("#btnCancelExport").hidden = false;
    $("#btnStartExport").disabled = true;

    const wantSvg = expState.format === "svg" || expState.format === "both";
    const wantPng = expState.format === "png" || expState.format === "both";
    const isTrans = expState.bg === "transparent";
    const entries = [];
    const enc = new TextEncoder();

    try {
      for (let i = 0; i < sheets.length; i++) {
        if (expState.cancelled) break;
        const { sv } = sheets[i];
        const pct = Math.round(((i + 1) / sheets.length) * 100);
        $("#expProgText").textContent = `${wantPng ? "Rendering" : "Fetching"} ${i + 1} / ${sheets.length} · ${sv.download}`;
        $("#expProgPct").textContent = `${pct}%`;
        $("#expProgFill").style.width = `${pct}%`;

        const res = await fetch(sv.file);
        const svgText = await res.text();
        if (wantSvg) {
          const prefix = expState.format === "both" ? "svg/" : "";
          entries.push({ name: `${prefix}${sv.download}`, data: enc.encode(svgText) });
        }
        if (wantPng) {
          const pngBytes = await svgTextToPngBytes(svgText, expState.res, isTrans);
          const pngName = sv.download.replace(/\.svg$/i, "") + (isTrans ? "_transparent.png" : ".png");
          const prefix = expState.format === "both" ? "png/" : "";
          entries.push({ name: `${prefix}${pngName}`, data: pngBytes });
        }
      }

      if (!expState.cancelled && entries.length) {
        $("#expProgText").textContent = `Packing ${entries.length} files into ZIP…`;
        const zipBlob = buildZipBlob(entries);
        const scopeTag = expState.scope === "current"
          ? (maps[0]?.name || "map")
          : expState.scope === "war"
          ? "warfare-20maps"
          : expState.scope === "filtered"
          ? `filtered-${maps.length}maps`
          : `all-${maps.length}maps`;
        const fmtTag = (expState.format === "both" ? "svg-png" : expState.format) + (wantPng && isTrans ? "-transparent" : "");
        triggerBlobDownload(zipBlob, `UT3-Map-Atlas_${scopeTag}_${fmtTag}.zip`);
        $("#expProgText").textContent = `Done! Downloaded ${entries.length} files.`;
      } else {
        $("#expProgText").textContent = "Export cancelled.";
      }
    } catch (err) {
      console.error("Batch export failed:", err);
      $("#expProgText").textContent = `Export error: ${err.message}`;
    } finally {
      expState.running = false;
      $("#btnCancelExport").hidden = true;
      $("#btnStartExport").disabled = false;
    }
  }

  // ==================== BOOT ====================
  async function init() {
    resizeHeroCanvas();
    resizeStageCanvas();
    wireEvents();

    const res = await fetch("data/catalog.json");
    const cat = await res.json();
    state.catalog = cat;
    for (const m of cat.maps) state.mapsById.set(m.id, m);

    // Populate Hero KPIs & mode tab counts dynamically
    $("#heroStatMaps").textContent = fmtInt(cat.totals.maps);
    $("#heroStatSvgs").textContent = fmtInt(cat.totals.svgs);
    $("#heroStatLevels").textContent = `${fmtInt(cat.totals.levels)} floors across ${cat.totals.maps} maps`;
    $("#heroStatThings").textContent = fmtInt(cat.totals.things);
    $("#heroStatVehicles").textContent = `${fmtInt(cat.totals.vehicles)} vehicles · ${fmtInt(cat.totals.weapons)} weapons`;
    $("#heroStatLinks").textContent = fmtInt(cat.totals.navLinks);

    const mc = cat.totals.modes || {};
    $("#cntALL").textContent = cat.totals.maps;
    for (const m of ["DM", "WAR", "CTF", "VCTF"]) {
      const el = $(`#cnt${m}`);
      if (el) el.textContent = mc[m] || 0;
    }

    heroFeatured.push(
      ...cat.maps.filter((m) => m.featured < 99).sort((a, b) => a.featured - b.featured)
    );

    renderFeaturedTabs();
    renderGallery();
    renderModeSpotlights();
    renderLedger();
    renderRecordsAndAuthors();

    viewTools = window.UTViewTools?.mount({
      era: "ut3", state, map3d, canvasWrap,
      get2DTransform, computeShortestPath, setViewMode, ensure3DWorldLoaded, applySvgTransform,
      syncHash: () => syncLocationHash(state.activeId),
      refresh(detail) {
        renderOnsSetupBar(detail);
        renderLevelStack(detail);
        updateLevelStatusText(detail);
        renderManifest(detail);
        renderAssaultObjectives(detail);
        updateSvgViewer(detail);
        updateToolHud();
      },
    }) || null;

    const { mapId: hashMapId, view: hashView, hasDeepLink } = parseLocationHash();
    const restoreView = viewTools?.readHash();
    if (hashView) setViewMode(hashView);
    const startId = hashMapId || "dm-deck";
    await loadMapDetail(startId, hasDeepLink);
    await restoreView?.();

    window.addEventListener("hashchange", async () => {
      const parsed = parseLocationHash();
      const restoreView = viewTools?.readHash();
      if (parsed.view && parsed.view !== state.view) setViewMode(parsed.view);
      if (parsed.mapId && parsed.mapId !== state.activeId) {
        await loadMapDetail(parsed.mapId, true);
      } else if (parsed.hasDeepLink) {
        $("#observatory")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      await restoreView?.();
    });

    requestAnimationFrame(tick);
  }

  init().catch((err) => console.error("UT3 Atlas boot error:", err));
})();
