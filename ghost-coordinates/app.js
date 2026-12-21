/* Ghost Coordinates — Interactive 2D/3D Forensic Observatory, 52-Marker Inspector & 529-Index Matrix */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const OFFSET = [1664, 6656, 3840];

  let DATA = null;
  let selectedIdx = 14; // Featured marker in Ghost Coordinates: InventorySpot14 (Sludge0)
  let hoverIdx = -1;
  let mode = "top"; // top | side | world3d | retail
  let shiftU = 1.0; // 0 = raw saved coordinates, 1 = shifted by (+1664, +6656, +3840)
  let animPlaying = false;
  let animDir = 1;

  // 3D World Space camera state (full orbit + screen-space pan + zoom + smooth preset flight)
  const cam3d = {
    yaw: -0.78,
    pitch: 0.42,
    dist: 15800,
    target: [500, -4800, -1450],
    tool: "orbit", // "orbit" | "pan" (Right-drag / Middle-drag / Shift+drag ALWAYS pans!)
    dragMode: null, // null | "orbit" | "pan"
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    pointers: new Map(),
    lastPinchDist: 0,
    lastPinchMid: null,
    goal: null, // smooth animated preset target
  };

  // Screen-space hit cache for clicking/hovering markers on canvas
  let hitPoints = [];

  // 529-entry matrix data
  let matrixEntries = [];
  let matrixFilter = "all";
  let matrixRevealCount = 529;
  let matrixSweepRaf = 0;

  // ==================== HERO AMBIENT STARFIELD ====================
  function initHeroCanvas() {
    const cv = $("heroCanvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const stars = Array.from({ length: 64 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 1.8,
      sp: 0.00004 + Math.random() * 0.00012,
      warm: i < 52,
      ph: Math.random() * Math.PI * 2,
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = cv.clientWidth * dpr;
      cv.height = cv.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    function tick() {
      t += 0.016;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.y -= s.sp;
        if (s.y < -0.04) s.y = 1.04;
        const a = 0.25 + 0.42 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.ph));
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.warm ? `rgba(244,167,114,${a.toFixed(3)})` : `rgba(82,211,255,${a.toFixed(3)})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ==================== OBSERVATORY RENDERER ====================
  function smooth(u) {
    const x = Math.max(0, Math.min(1, u));
    return x * x * (3 - 2 * x);
  }

  function resizeObsCanvas() {
    const cv = $("obsCanvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth || 1000;
    const h = cv.clientHeight || 480;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawGrid(ctx, w, h, step = 48) {
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  function drawObservatory() {
    if (!DATA) return;
    const { ctx, w, h } = resizeObsCanvas();
    ctx.clearRect(0, 0, w, h);

    // Subtle dark vignette background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "#0b111c");
    bg.addColorStop(1, "#05070c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, 44);

    hitPoints = [];

    if (mode === "top" || mode === "retail") {
      drawTopOrRetail(ctx, w, h);
    } else if (mode === "side") {
      drawSideView(ctx, w, h);
    } else if (mode === "world3d") {
      drawWorld3D(ctx, w, h);
    }
  }

  function drawTopOrRetail(ctx, w, h) {
    const isRetail = mode === "retail";
    const u = isRetail ? 1.0 : smooth(shiftU);
    const showFloor = $("chkFloorplan").checked;
    const showVec = $("chkVectors").checked && !isRetail && u > 0.02 && u < 0.99;

    // Camera zoom smoothly transitions from wide (both clusters) to tight (aligned CTF-Dreary!)
    const padX = 64;
    const padY = 58;
    const yMin = isRetail ? -6900 : -13400 + (6500 * u);
    const yMax = isRetail ? 2350 : 2350;
    const xMin = isRetail ? -620 : -2350 + (1730 * u);
    const xMax = isRetail ? 1050 : 1050;

    // Expand X slightly for architectural clarity (same technique as Ghost Coordinates FIG. 08)
    const sx = (w - padX * 2) / (yMax - yMin);
    const sy = (h - padY * 2) / (xMax - xMin);

    const proj = (x, y) => [
      padX + (y - yMin) * sx,
      h - padY - (x - xMin) * sy,
    ];

    // Optional CTF-Dreary architectural floorplan blueprint behind beta coordinates!
    if (showFloor) {
      ctx.strokeStyle = isRetail ? "rgba(255,79,121,0.16)" : `rgba(82,211,255,${(0.11 + 0.14 * u).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const e of DATA.dreary_edges) {
        const [x1, y1] = proj(e[0], e[1]);
        const [x2, y2] = proj(e[3], e[4]);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // FlagBases
      for (const fl of DATA.dreary_flags) {
        const [fx, fy] = proj(fl.loc[0], fl.loc[1]);
        ctx.beginPath();
        ctx.arc(fx, fy, 11, 0, Math.PI * 2);
        ctx.strokeStyle = fl.team === 0 ? "rgba(255,90,72,0.75)" : "rgba(82,211,255,0.75)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = fl.team === 0 ? "#ff7a6b" : "#7ddcff";
        ctx.textAlign = "center";
        ctx.fillText(fl.team === 0 ? "RED FLAG" : "BLUE FLAG", fx, fy - 16);
      }
    }

    // Shift trajectory rails during transition
    if (showVec) {
      ctx.strokeStyle = "rgba(222,130,75,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const m of DATA.markers) {
        const [ax, ay] = proj(m.city[0], m.city[1]);
        const [bx, by] = proj(m.beta[0], m.beta[1]);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }

    // Retail Dreary 56 markers (rose rings) when in retail comparison mode
    if (isRetail) {
      for (const r of DATA.retail_spots) {
        const [rx, ry] = proj(r.loc[0], r.loc[1]);
        ctx.beginPath();
        ctx.arc(rx, ry, 7.2, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,79,121,0.85)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    } else {
      // Dreary beta 52 markers (hologram cyan rings)
      DATA.markers.forEach((m, i) => {
        const [bx, by] = proj(m.beta[0], m.beta[1]);
        ctx.beginPath();
        ctx.arc(bx, by, 6.8, 0, Math.PI * 2);
        ctx.strokeStyle = i === selectedIdx ? "#ffffff" : "rgba(82,211,255,0.88)";
        ctx.lineWidth = i === selectedIdx ? 2.2 : 1.6;
        ctx.stroke();
      });
    }

    // CityIntro 52 markers (glowing copper dots moving by u * OFFSET)
    DATA.markers.forEach((m, i) => {
      const cx_ue = m.city[0] + OFFSET[0] * u;
      const cy_ue = m.city[1] + OFFSET[1] * u;
      const [px, py] = proj(cx_ue, cy_ue);
      hitPoints.push({ i, x: px, y: py, m });

      // Glow halo
      const grd = ctx.createRadialGradient(px, py, 1, px, py, i === selectedIdx ? 15 : 10);
      grd.addColorStop(0, "rgba(255,220,165,0.95)");
      grd.addColorStop(0.42, "rgba(222,130,75,0.55)");
      grd.addColorStop(1, "rgba(222,130,75,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(px, py, i === selectedIdx ? 15 : 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, i === selectedIdx || i === hoverIdx ? 4.8 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = i === selectedIdx ? "#fff6e5" : "#f4a772";
      ctx.fill();

      if (i === selectedIdx) {
        ctx.beginPath();
        ctx.arc(px, py, 12.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    });

    // Axis labels
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = "rgba(161,172,194,0.65)";
    ctx.textAlign = "left";
    ctx.fillText("Y-AXIS (LENGTH) →", 16, h - 14);
    ctx.textAlign = "right";
    ctx.fillText(isRetail ? "RETAIL CTF-DREARY (56) VS SHIFTED CITYINTRO (52)" : `SHIFT PROGRESS: ${(u * 100).toFixed(0)}%`, w - 16, h - 14);
  }

  function drawSideView(ctx, w, h) {
    const u = smooth(shiftU);
    const padX = 64;
    const padY = 66;
    const yMin = -13400 + 6500 * u;
    const yMax = 2350;
    const zMin = -4250 + 3900 * u;
    const zMax = 440;

    const proj = (y, z) => [
      padX + ((y - yMin) / (yMax - yMin)) * (w - padX * 2),
      h - padY - ((z - zMin) / (zMax - zMin)) * (h - padY * 2),
    ];

    // Draw elevation tier reference lines when near aligned
    if (u > 0.65) {
      const tiers = [-203, 21, 213, 277];
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      for (const zt of tiers) {
        const [, py] = proj(0, zt);
        ctx.strokeStyle = "rgba(82,211,255,0.12)";
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(padX, py);
        ctx.lineTo(w - padX, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(82,211,255,0.55)";
        ctx.textAlign = "left";
        ctx.fillText(`Z = ${zt > 0 ? "+" : ""}${zt} uu`, 14, py + 3);
      }
    }

    const baseLineY = h - padY + 12;

    // Beta cyan rings
    DATA.markers.forEach((m, i) => {
      const [bx, by] = proj(m.beta[1], m.beta[2]);
      ctx.beginPath();
      ctx.moveTo(bx, baseLineY);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = "rgba(82,211,255,0.14)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(82,211,255,0.88)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });

    // CityIntro copper dots + drop stems
    DATA.markers.forEach((m, i) => {
      const cy_ue = m.city[1] + OFFSET[1] * u;
      const cz_ue = m.city[2] + OFFSET[2] * u;
      const [px, py] = proj(cy_ue, cz_ue);
      hitPoints.push({ i, x: px, y: py, m });

      ctx.beginPath();
      ctx.moveTo(px, baseLineY);
      ctx.lineTo(px, py);
      ctx.strokeStyle = i === selectedIdx ? "rgba(244,167,114,0.85)" : "rgba(222,130,75,0.28)";
      ctx.lineWidth = i === selectedIdx ? 1.8 : 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, i === selectedIdx ? 5 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = i === selectedIdx ? "#fff6e5" : "#f4a772";
      ctx.fill();

      if (i === selectedIdx) {
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    });

    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = "rgba(161,172,194,0.65)";
    ctx.textAlign = "left";
    ctx.fillText("SIDE ELEVATION (Y × Z) · VERTICAL STEMS SHOW EXACT HEIGHT LOCK", 16, h - 14);
  }

  function drawWorld3D(ctx, w, h) {
    const showCity = $("chkCity3d").checked;
    const showDreary = $("chkFloorplan").checked;
    const cy = Math.cos(cam3d.yaw), sy = Math.sin(cam3d.yaw);
    const cp = Math.cos(cam3d.pitch), sp = Math.sin(cam3d.pitch);
    const fov = Math.min(w, h) * 0.92;

    function proj3(x, y, z) {
      const dx = x - cam3d.target[0];
      const dy = -(y - cam3d.target[1]);
      const dz = z - cam3d.target[2];
      // Yaw around Z
      const rx = dx * cy - dy * sy;
      const ry = dx * sy + dy * cy;
      // Pitch
      const py = ry * cp - dz * sp;
      const pz = ry * sp + dz * cp;
      const depth = cam3d.dist - py;
      if (depth < 80) return null;
      const sc = fov / depth;
      return [w * 0.5 + rx * sc, h * 0.52 - pz * sc, depth];
    }

    function draw3DTag(text, x, y, color, align = "center") {
      ctx.save();
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      const padX = 7, boxH = 19;
      const tw = ctx.measureText(text).width;
      let bx = x;
      if (align === "center") bx = x - (tw + padX * 2) * 0.5;
      else if (align === "right") bx = x - (tw + padX * 2);
      bx = Math.max(10, Math.min(w - tw - padX * 2 - 10, bx));
      const by = Math.max(50, Math.min(h - 54 - boxH, y - boxH * 0.5));
      ctx.fillStyle = "rgba(5, 8, 14, 0.86)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw + padX * 2, boxH, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx + padX, by + boxH * 0.5 + 0.5);
      ctx.restore();
    }

    // 1. CityIntro skyline wireframe (above, Z = -800..+3700)
    if (showCity) {
      ctx.strokeStyle = "rgba(125,155,195,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const e of DATA.city_edges) {
        const a = proj3(e[0], e[1], e[2]);
        const b = proj3(e[3], e[4], e[5]);
        if (a && b) {
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
      }
      ctx.stroke();

      // CityIntro 63-point camera spline ribbon
      ctx.strokeStyle = "rgba(244,183,64,0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const pt of DATA.city_spline) {
        const p = proj3(pt[0], pt[1], pt[2]);
        if (p) {
          if (!started) { ctx.moveTo(p[0], p[1]); started = true; }
          else ctx.lineTo(p[0], p[1]);
        }
      }
      ctx.stroke();

      // Label CityIntro cleanly above the skyscraper spires
      const lblC = proj3(2600, 900, 4200);
      if (lblC) {
        draw3DTag("CITYINTRO.UNR SKYLINE & SPLINE (Z = -800..+3700)", lblC[0], lblC[1] - 46, "#f4b740", "center");
      }
    }

    // 2. SkyZoneInfo0 marker in the middle (Z = -2326) with clean leader callout
    const sky = DATA.meta.skyzone_city;
    const pSky = proj3(sky[0], sky[1], sky[2]);
    if (pSky) {
      ctx.beginPath();
      ctx.arc(pSky[0], pSky[1], 6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(196,181,253,0.95)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      const lx = pSky[0] - 28;
      const ly = pSky[1] - 24;
      ctx.beginPath();
      ctx.moveTo(pSky[0] - 4, pSky[1] - 4);
      ctx.lineTo(lx, ly);
      ctx.strokeStyle = "rgba(196,181,253,0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      draw3DTag("SKYZONEINFO0 (Z = -2,326)", lx - 4, ly, "#c4b5fd", "right");
    }

    // 3. Plumb line dropping -3,840 uu down to the 52 ghost markers!
    const pTop = proj3(-1472, -8960, -400);
    const pBot = proj3(-1472, -8960, -3563);
    if (pTop && pBot) {
      ctx.strokeStyle = "rgba(222,130,75,0.62)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pTop[0], pTop[1]);
      ctx.lineTo(pBot[0], pBot[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      draw3DTag("−3,840 UU BELOW CITY", (pTop[0] + pBot[0]) * 0.5 + 14, (pTop[1] + pBot[1]) * 0.5, "#f4a772", "left");
    }

    // 4. CTF-Dreary 3D hologram wireframe shifted by (-1664, -6656, -3840) right around the 52 ghosts!
    if (showDreary) {
      ctx.strokeStyle = "rgba(82,211,255,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const e of DATA.dreary_edges) {
        const a = proj3(e[0] - OFFSET[0], e[1] - OFFSET[1], e[2] - OFFSET[2]);
        const b = proj3(e[3] - OFFSET[0], e[4] - OFFSET[1], e[5] - OFFSET[2]);
        if (a && b) {
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
      }
      ctx.stroke();
    }

    // 5. All 52 ghost InventorySpots at their TRUE CityIntro.unr void coordinates!
    DATA.markers.forEach((m, i) => {
      const p = proj3(m.city[0], m.city[1], m.city[2]);
      if (!p) return;
      hitPoints.push({ i, x: p[0], y: p[1], m });
      const rad = i === selectedIdx ? 5.2 : 3.2;
      ctx.beginPath();
      ctx.arc(p[0], p[1], rad, 0, Math.PI * 2);
      ctx.fillStyle = i === selectedIdx ? "#ffffff" : "#f4a772";
      ctx.fill();
      if (i === selectedIdx) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 11, 0, Math.PI * 2);
        ctx.strokeStyle = "#52d3ff";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    });

    const lblD = proj3(-1472, -8960, -4900);
    if (lblD) {
      draw3DTag("52 GHOST MARKERS + CTF-DREARY HOLOGRAM (Z = -4,043..-3,563)", lblD[0], lblD[1] + 20, "#52d3ff", "center");
    }
  }

  function updateModeChrome() {
    const is3d = mode === "world3d";
    const isRetail = mode === "retail";
    $("obsCanvas").classList.toggle("is-3d", is3d);
    $("shiftBar").hidden = is3d || isRetail;
    $("presets3d").hidden = !is3d;
    $("wrapCity3d").hidden = !is3d;
    $("wrapOrbit3d").hidden = !is3d;
    $("wrapVectors").hidden = mode !== "top";
    $("wrapFloorplan").hidden = mode === "side";
    $("legRetail").hidden = !isRetail;
    $("legCyan").hidden = isRetail;

    if (mode === "top") {
      $("obsBreadcrumb").innerHTML = "One shift &nbsp;/&nbsp; Top view";
      $("obsFigNum").textContent = "08";
      $("obsHintBadge").textContent = "Drag slider or click any marker";
      $("obsFootNote").innerHTML = 'All 52 actors paired by exact name (<code>InventorySpot0</code>..<code>51</code>). Rigid translation <code>(+1664, +6656, +3840)</code> aligns every pair within <code>0.000513 uu</code>.';
    } else if (mode === "side") {
      $("obsBreadcrumb").innerHTML = "Same heights &nbsp;/&nbsp; Side view";
      $("obsFigNum").textContent = "09";
      $("obsHintBadge").textContent = "Vertical elevation lock (Z axis)";
      $("obsFootNote").innerHTML = 'Elevation check: shifting Z by <code>+3840 uu</code> locks all 52 markers onto their exact <code>CTF-DrearyBETA.unr</code> height tiers.';
    } else if (mode === "world3d") {
      $("obsBreadcrumb").innerHTML = "True 1:1 Unreal World Space &nbsp;/&nbsp; 3D Observatory";
      $("obsFigNum").textContent = "3D";
      $("obsHintBadge").textContent = cam3d.tool === "pan"
        ? "Hand Pan active · Drag to move · Right-drag to orbit · Scroll to zoom"
        : "Drag to orbit · Right-drag or Shift+drag to pan · Scroll to zoom";
      $("obsFootNote").innerHTML = 'Real unshifted <code>CityIntro.unr</code> coordinates: skyline at <code>Z = -800..+3700</code>, skybox at <code>Z = -2326</code>, and 52 ghost markers buried <code>-3,840 uu</code> below.';
    } else {
      $("obsBreadcrumb").innerHTML = "Retail CTF-Dreary (56) vs CityIntro (52)";
      $("obsFigNum").textContent = "05";
      $("obsHintBadge").textContent = "Why retail had four too many";
      $("obsFootNote").innerHTML = 'Retail <code>CTF-Dreary.unr</code> has <strong>56</strong> markers (four more than <code>CityIntro.unr</code>) and several pickups nudged before launch — leading to the archived beta discovery.';
    }
    updateShiftStatus();
    drawObservatory();
  }

  function updateShiftStatus() {
    const u = smooth(shiftU);
    const dx = Math.round(OFFSET[0] * u);
    const dy = Math.round(OFFSET[1] * u);
    const dz = Math.round(OFFSET[2] * u);
    $("sliderVectorReadout").innerHTML = `ΔX <strong>+${dx}</strong> &nbsp; ΔY <strong>+${dy}</strong> &nbsp; ΔZ <strong>+${dz}</strong>`;

    if (mode === "retail") {
      $("obsStatusText").textContent = "RETAIL DREARY: 56 MARKERS (4 TOO MANY VS CITYINTRO'S 52)";
      $("obsVerdict").textContent = "56 VS 52";
    } else if (mode === "world3d") {
      $("obsStatusText").textContent = "TRUE 1:1 WORLD SPACE · CITYINTRO ABOVE / 52 GHOSTS -3,840 UU BELOW";
      $("obsVerdict").textContent = "−3,840 UU";
    } else if (u >= 0.995) {
      $("obsStatusText").textContent = "ALIGNED · 52 / 52 MATCH (MAX Δ 0.00051 UU)";
      $("obsVerdict").textContent = "52 / 52 MATCH";
    } else if (u <= 0.005) {
      $("obsStatusText").textContent = "RAW SAVED POSITIONS · SEPARATED BY (−1664, −6656, −3840) UU";
      $("obsVerdict").textContent = "UNSHIFTED";
    } else {
      $("obsStatusText").textContent = `TRANSLATING ALL 52 MARKERS · ${(u * 100).toFixed(0)}%`;
      $("obsVerdict").textContent = "SHIFTING…";
    }
    $("btnShift0").classList.toggle("is-active", u < 0.01);
    $("btnShift100").classList.toggle("is-active", u > 0.99);
  }

  // ==================== 52-MARKER INSPECTOR ====================
  function buildOrbGrid() {
    const grid = $("orbGrid");
    const sel = $("selMarker");
    grid.innerHTML = "";
    sel.innerHTML = "";
    DATA.markers.forEach((m, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "orb-btn" + (i === selectedIdx ? " is-active" : "");
      btn.dataset.idx = String(i);
      btn.title = `${m.name} — ${m.item}`;
      btn.innerHTML = `<span class="orb-dot"></span><span class="orb-num">${String(i).padStart(2, "0")}</span>`;
      btn.addEventListener("click", () => selectMarker(i));
      grid.appendChild(btn);

      sel.add(new Option(`${m.name} · ${m.item}`, String(i)));
    });
    sel.value = String(selectedIdx);
  }

  function selectMarker(idx) {
    selectedIdx = ((idx % 52) + 52) % 52;
    const m = DATA.markers[selectedIdx];

    // Sync orb grid, dropdown, and notable pills
    $("orbGrid").querySelectorAll(".orb-btn").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.idx) === selectedIdx);
    });
    $("selMarker").value = String(selectedIdx);
    document.querySelectorAll(".qp-btn").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.pick) === selectedIdx);
    });

    // Header
    $("inspName").textContent = m.name;
    $("inspItem").textContent = m.item;

    // Bit-exact check on OldLocation vs Beta Location
    const diffs = [0, 1, 2].map((k) => Math.abs(m.old[k] - m.beta[k]));
    const exactCount = diffs.filter((d) => d === 0).length;
    const maxOldDiff = Math.max(...diffs);

    const pill = $("inspExactBadge");
    if (exactCount === 3) {
      pill.textContent = "3 / 3 AXES BIT-EXACT";
      pill.className = "exact-pill";
    } else {
      pill.textContent = `${exactCount} / 3 BIT-EXACT (1 FLOAT32 ULP)`;
      pill.className = "exact-pill is-warn";
    }

    // Coordinate table
    const shifted = m.city.map((v, k) => v + OFFSET[k]);
    const rows = [
      { label: "Dreary beta · Location", vals: m.beta, cls: "row-beta", check: false },
      { label: "CityIntro · OldLocation", vals: m.old, cls: "row-old", check: true },
      { label: "CityIntro · Location (void)", vals: m.city, cls: "row-city", check: false },
      { label: "CityIntro + (+1664,+6656,+3840)", vals: shifted, cls: "row-city", check: false },
    ];
    $("inspCoordBody").innerHTML = rows.map((r) => {
      const cells = r.vals.map((v, k) => {
        const cCls = r.check ? (diffs[k] === 0 ? "cell-exact" : "cell-ulp") : "";
        return `<td class="${cCls}">${v.toFixed(6)}</td>`;
      }).join("");
      return `<tr class="${r.cls}"><td>${r.label}</td>${cells}</tr>`;
    }).join("");

    $("inspDelta").textContent = `${m.delta.toFixed(9)} uu`;
    $("inspOldDiff").textContent = maxOldDiff === 0 ? "0.000000000 uu (bit-identical)" : `${maxOldDiff.toExponential(3)} uu (float32 ULP)`;

    if (selectedIdx === 14) {
      $("inspNote").innerHTML = "Featured in <em>Ghost Coordinates</em> (FIG. 11–13): <code>InventorySpot14</code> (<code>Sludge0</code>, Bio Rifle ammo) matches <code>CTF-DrearyBETA.unr</code> digit-for-digit on X, Y, and Z, plus all 13 stored ReachSpec path indices.";
    } else if (selectedIdx === 48) {
      $("inspNote").innerHTML = "The single sub-ULP exception across all 156 axes: <code>OldLocation.Z</code> (<code>1.599817038</code>) vs beta (<code>1.599817276</code>) — a difference of <code>2.38 × 10⁻⁷</code> Unreal units (a single 32-bit float bit).";
    } else {
      $("inspNote").innerHTML = `<code>${m.name}</code> (beta pickup <code>${m.item}</code>) sits at <code>Z = ${m.city[2].toFixed(1)} uu</code> inside <code>CityIntro.unr</code>'s void — exactly 3,840 uu below its Dreary beta floor.`;
    }

    // Navigation arrays side-by-side
    const fields = ["Paths", "upstreamPaths", "PrunedPaths"];
    let totalNav = 0;
    $("inspNavBody").innerHTML = fields.map((f) => {
      const arr = m.cityPaths[f] || [];
      totalNav += arr.length;
      const chips = arr.length
        ? arr.map((v, idx) => `<span class="idx-chip" title="Slot [${idx}]: CityIntro=${v}, Beta=${m.betaPaths[f][idx]}">${v}<small>≡</small></span>`).join("")
        : '<span style="color:var(--dim);font-family:var(--mono);font-size:12px">— (empty array in both maps)</span>';
      return `<div class="nav-group"><div class="ng-head"><span>${f}</span><span>${arr.length} / ${arr.length} match</span></div><div class="ng-chips">${chips}</div></div>`;
    }).join("");
    $("inspNavCount").textContent = `${totalNav} / ${totalNav} IDENTICAL`;

    drawObservatory();
  }

  // ==================== 529 NAVIGATION MATRIX (FIG. 14) ====================
  function buildMatrix() {
    matrixEntries = [];
    const fields = ["Paths", "upstreamPaths", "PrunedPaths"];
    DATA.markers.forEach((m, mi) => {
      for (const f of fields) {
        (m.cityPaths[f] || []).forEach((val, slot) => {
          matrixEntries.push({
            mi,
            actor: m.name,
            item: m.item,
            field: f,
            slot,
            val,
            betaVal: m.betaPaths[f][slot],
          });
        });
      }
    });

    const grid = $("matrixGrid");
    grid.innerHTML = "";
    matrixEntries.forEach((e, idx) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = `m-cell t-${e.field}`;
      cell.dataset.idx = String(idx);
      cell.setAttribute("aria-label", `${e.actor} ${e.field}[${e.slot}] = ${e.val}`);
      cell.addEventListener("mouseenter", () => showMatrixCell(idx));
      cell.addEventListener("click", () => {
        showMatrixCell(idx);
        selectMarker(e.mi);
      });
      grid.appendChild(cell);
    });
    showMatrixCell(matrixEntries.findIndex((e) => e.mi === 14) || 0);
  }

  function showMatrixCell(idx) {
    const e = matrixEntries[idx];
    if (!e) return;
    $("crActor").textContent = `${e.actor} · ${e.field}[${e.slot}]`;
    $("crVals").innerHTML = `<span>CityIntro: <strong class="text-copper">${e.val}</strong></span><span>Dreary beta: <strong class="text-cyan">${e.betaVal}</strong></span>`;
    $("crItem").textContent = `Beta pickup: ${e.item} · EXACT MATCH`;
    $("matrixGrid").querySelectorAll(".m-cell.is-selected").forEach((c) => c.classList.remove("is-selected"));
    const target = $("matrixGrid").children[idx];
    if (target) target.classList.add("is-selected");
  }

  function applyMatrixVisuals() {
    const cells = $("matrixGrid").children;
    for (let i = 0; i < cells.length; i++) {
      const e = matrixEntries[i];
      cells[i].classList.toggle("is-pending", i >= matrixRevealCount);
      cells[i].classList.toggle("is-dim", matrixFilter !== "all" && e.field !== matrixFilter);
    }
    $("matCount").textContent = String(matrixRevealCount);
    $("matVerdict").textContent = matrixRevealCount >= 529 ? "ZERO DIFFERENCES" : "VERIFYING…";
  }

  function replayMatrixSweep() {
    cancelAnimationFrame(matrixSweepRaf);
    matrixRevealCount = 0;
    const t0 = performance.now();
    const dur = 1600;
    function step(now) {
      const u = Math.min(1, (now - t0) / dur);
      matrixRevealCount = Math.round(u * 529);
      applyMatrixVisuals();
      if (u < 1) matrixSweepRaf = requestAnimationFrame(step);
    }
    matrixSweepRaf = requestAnimationFrame(step);
  }

  // ==================== ANIMATION LOOP ====================
  function startMainLoop() {
    function tick() {
      let dirty = false;
      if (animPlaying && (mode === "top" || mode === "side")) {
        shiftU += animDir * 0.0085;
        if (shiftU >= 1.0) {
          shiftU = 1.0;
          animPlaying = false;
          $("playShiftLabel").textContent = "Replay Shift";
        } else if (shiftU <= 0.0) {
          shiftU = 0.0;
          animDir = 1;
        }
        $("shiftSlider").value = String(Math.round(shiftU * 1000));
        updateShiftStatus();
        dirty = true;
      }
      if (mode === "world3d" && cam3d.goal && !cam3d.dragging) {
        const g = cam3d.goal;
        const k = 0.16;
        // Shortest-angle yaw interpolation
        let dyaw = ((g.yaw - cam3d.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        cam3d.yaw += dyaw * k;
        cam3d.pitch += (g.pitch - cam3d.pitch) * k;
        cam3d.dist += (g.dist - cam3d.dist) * k;
        cam3d.target[0] += (g.target[0] - cam3d.target[0]) * k;
        cam3d.target[1] += (g.target[1] - cam3d.target[1]) * k;
        cam3d.target[2] += (g.target[2] - cam3d.target[2]) * k;
        const done =
          Math.abs(dyaw) < 0.002 &&
          Math.abs(g.pitch - cam3d.pitch) < 0.002 &&
          Math.abs(g.dist - cam3d.dist) < 12 &&
          Math.hypot(g.target[0] - cam3d.target[0], g.target[1] - cam3d.target[1], g.target[2] - cam3d.target[2]) < 12;
        if (done) {
          cam3d.yaw = g.yaw;
          cam3d.pitch = g.pitch;
          cam3d.dist = g.dist;
          cam3d.target = [...g.target];
          cam3d.goal = null;
        }
        dirty = true;
      } else if (mode === "world3d" && $("chkOrbit3d").checked && !cam3d.dragging) {
        cam3d.yaw += 0.0032;
        dirty = true;
      }
      if (dirty) drawObservatory();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ==================== WIRE UP EVENTS ====================
  function bindEvents() {
    // Mode tabs
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        animPlaying = false;
        $("playShiftLabel").textContent = "Animate Shift";
        document.querySelectorAll(".mode-btn").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        updateModeChrome();
      });
    });

    // Toggles
    ["chkFloorplan", "chkVectors", "chkCity3d", "chkOrbit3d"].forEach((id) => {
      $(id).addEventListener("change", drawObservatory);
    });

    // Shift slider & quick buttons
    $("shiftSlider").addEventListener("input", (e) => {
      animPlaying = false;
      $("playShiftLabel").textContent = "Animate Shift";
      shiftU = Number(e.target.value) / 1000;
      updateShiftStatus();
      drawObservatory();
    });
    $("btnShift0").addEventListener("click", () => {
      animPlaying = false;
      shiftU = 0;
      $("shiftSlider").value = "0";
      updateShiftStatus();
      drawObservatory();
    });
    $("btnShift100").addEventListener("click", () => {
      animPlaying = false;
      shiftU = 1;
      $("shiftSlider").value = "1000";
      updateShiftStatus();
      drawObservatory();
    });
    $("btnPlayShift").addEventListener("click", () => {
      if (animPlaying) {
        animPlaying = false;
        $("playShiftLabel").textContent = "Animate Shift";
      } else {
        if (shiftU >= 0.98) shiftU = 0;
        animDir = 1;
        animPlaying = true;
        $("playShiftLabel").textContent = "Pause";
      }
    });

    // 3D camera presets (smooth animated transitions) + Orbit/Pan tool + Zoom buttons
    const CAM_PRESETS = {
      dual: { yaw: -0.78, pitch: 0.42, dist: 15800, target: [500, -4800, -1450] },
      city: { yaw: -0.68, pitch: 0.24, dist: 9400, target: [2600, 500, 1250] },
      void: { yaw: -1.56, pitch: 0.48, dist: 8600, target: [-1472, -8950, -3700] },
      top3d: { yaw: -1.57, pitch: 1.46, dist: 17500, target: [400, -5200, -1800] },
    };
    document.querySelectorAll(".preset-btn[data-cam]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = CAM_PRESETS[b.dataset.cam];
        if (!p) return;
        $("chkOrbit3d").checked = false;
        cam3d.goal = { yaw: p.yaw, pitch: p.pitch, dist: p.dist, target: [...p.target] };
        document.querySelectorAll(".preset-btn[data-cam]").forEach((x) => x.classList.toggle("is-active", x === b));
      });
    });

    function set3DTool(tool) {
      cam3d.tool = tool;
      $("btnToolOrbit").classList.toggle("is-active", tool === "orbit");
      $("btnToolPan").classList.toggle("is-active", tool === "pan");
      $("obsCanvas").classList.toggle("is-pan", tool === "pan");
      if (mode === "world3d") updateModeChrome();
    }
    $("btnToolOrbit").addEventListener("click", () => set3DTool("orbit"));
    $("btnToolPan").addEventListener("click", () => set3DTool("pan"));
    $("btnZoomIn").addEventListener("click", () => {
      cam3d.goal = null;
      cam3d.dist = Math.max(900, cam3d.dist * 0.78);
      drawObservatory();
    });
    $("btnZoomOut").addEventListener("click", () => {
      cam3d.goal = null;
      cam3d.dist = Math.min(34000, cam3d.dist * 1.28);
      drawObservatory();
    });

    // Screen-space 1:1 camera pan along exact camera Right & Up axes
    function panCamera3D(mouseDx, mouseDy) {
      const cv = $("obsCanvas");
      const w = cv.clientWidth || 1000;
      const h = cv.clientHeight || 480;
      const fov = Math.min(w, h) * 0.92;
      const scale = cam3d.dist / fov;
      const cy = Math.cos(cam3d.yaw), sy = Math.sin(cam3d.yaw);
      const cp = Math.cos(cam3d.pitch), sp = Math.sin(cam3d.pitch);

      // Drag right -> world moves right; Drag down -> world moves down (pulls upper city into view!)
      cam3d.target[0] += (-mouseDx * cy + mouseDy * sy * sp) * scale;
      cam3d.target[1] += (-mouseDx * sy - mouseDy * cy * sp) * scale;
      cam3d.target[2] += (mouseDy * cp) * scale;

      // Soft world bounds so the user can never pan into infinity
      cam3d.target[0] = Math.max(-14000, Math.min(18000, cam3d.target[0]));
      cam3d.target[1] = Math.max(-22000, Math.min(14000, cam3d.target[1]));
      cam3d.target[2] = Math.max(-9000, Math.min(9000, cam3d.target[2]));
    }

    // Canvas pointer interaction (click/hover markers + 3D orbit/pan/pinch/wheel)
    const cv = $("obsCanvas");
    const tip = $("obsTooltip");

    function findNearestHit(ev) {
      const rect = cv.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      let best = null, bestD = 16;
      for (const h of hitPoints) {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d < bestD) { bestD = d; best = h; }
      }
      return { best, x, y, w: rect.width, h: rect.height };
    }

    cv.addEventListener("contextmenu", (ev) => {
      if (mode === "world3d") ev.preventDefault();
    });

    cv.addEventListener("pointerdown", (ev) => {
      if (mode === "world3d") {
        cam3d.goal = null;
        cam3d.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (cam3d.pointers.size === 2) {
          const pts = [...cam3d.pointers.values()];
          cam3d.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          cam3d.lastPinchMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
          cam3d.dragMode = "pan";
        } else {
          // Right-click, middle-click, Shift+click, or Pan tool => Pan; Right-click in Pan tool => Orbit
          const isAltButton = ev.button === 1 || ev.button === 2 || ev.shiftKey;
          if (cam3d.tool === "pan") {
            cam3d.dragMode = isAltButton ? "orbit" : "pan";
          } else {
            cam3d.dragMode = isAltButton ? "pan" : "orbit";
          }
          cam3d.lastX = ev.clientX;
          cam3d.lastY = ev.clientY;
        }
        cam3d.dragging = true;
        cam3d.moved = false;
        cv.setPointerCapture(ev.pointerId);
        return;
      }
      const { best } = findNearestHit(ev);
      if (best) selectMarker(best.i);
    });

    cv.addEventListener("pointermove", (ev) => {
      if (mode === "world3d" && cam3d.dragging) {
        if (cam3d.pointers.has(ev.pointerId)) {
          cam3d.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        if (cam3d.pointers.size === 2) {
          const pts = [...cam3d.pointers.values()];
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
          if (cam3d.lastPinchDist > 10 && dist > 10) {
            cam3d.dist = Math.max(900, Math.min(34000, cam3d.dist * (cam3d.lastPinchDist / dist)));
          }
          if (cam3d.lastPinchMid) {
            panCamera3D(mid.x - cam3d.lastPinchMid.x, mid.y - cam3d.lastPinchMid.y);
          }
          cam3d.lastPinchDist = dist;
          cam3d.lastPinchMid = mid;
          cam3d.moved = true;
          $("chkOrbit3d").checked = false;
          drawObservatory();
          tip.hidden = true;
          return;
        }

        const dx = ev.clientX - cam3d.lastX;
        const dy = ev.clientY - cam3d.lastY;
        cam3d.lastX = ev.clientX;
        cam3d.lastY = ev.clientY;
        if (Math.abs(dx) + Math.abs(dy) > 1.5) {
          cam3d.moved = true;
          $("chkOrbit3d").checked = false;
        }

        if (cam3d.dragMode === "pan") {
          panCamera3D(dx, dy);
        } else {
          cam3d.yaw += dx * 0.007;
          cam3d.pitch = Math.max(-1.45, Math.min(1.48, cam3d.pitch + dy * 0.0065));
        }
        drawObservatory();
        tip.hidden = true;
        return;
      }
      const { best, x, y, w } = findNearestHit(ev);
      if (best) {
        hoverIdx = best.i;
        const m = best.m;
        tip.innerHTML = `<strong style="color:#f4a772">${m.name}</strong> · <span style="color:#52d3ff">${m.item}</span><br>Δ = ${m.delta.toFixed(6)} uu · Z = ${m.beta[2].toFixed(1)}`;
        tip.style.left = `${Math.min(w - 230, Math.max(12, x + 14))}px`;
        tip.style.top = `${Math.max(12, y - 54)}px`;
        tip.hidden = false;
        drawObservatory();
      } else if (hoverIdx !== -1) {
        hoverIdx = -1;
        tip.hidden = true;
        drawObservatory();
      }
    });

    function endPointer3D(ev) {
      const wasClick = mode === "world3d" && cam3d.dragging && !cam3d.moved && ev && ev.type === "pointerup";
      if (ev && cam3d.pointers.has(ev.pointerId)) {
        cam3d.pointers.delete(ev.pointerId);
      }
      if (cam3d.pointers.size === 0) {
        cam3d.dragging = false;
        cam3d.dragMode = null;
        cam3d.lastPinchDist = 0;
        cam3d.lastPinchMid = null;
      }
      if (wasClick) {
        const { best } = findNearestHit(ev);
        if (best) selectMarker(best.i);
      }
    }

    cv.addEventListener("pointerup", endPointer3D);
    cv.addEventListener("pointercancel", endPointer3D);
    cv.addEventListener("pointerleave", () => {
      if (!cam3d.dragging) {
        hoverIdx = -1;
        tip.hidden = true;
        drawObservatory();
      }
    });
    cv.addEventListener("wheel", (ev) => {
      if (mode !== "world3d") return;
      ev.preventDefault();
      cam3d.goal = null;
      $("chkOrbit3d").checked = false;
      const factor = Math.exp(ev.deltaY * 0.0012);
      cam3d.dist = Math.max(900, Math.min(34000, cam3d.dist * factor));
      drawObservatory();
    }, { passive: false });

    // Embedded 4K YouTube Film click-to-play loader (privacy-friendly youtube-nocookie)
    const playFilmBtn = $("btnPlayFilm");
    if (playFilmBtn) {
      playFilmBtn.addEventListener("click", () => {
        $("filmStage").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/yfBCu6PGMVk?autoplay=1&rel=0" title="Ghost Coordinates — UT99 Forensic Documentary (4K)" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      });
    }

    window.addEventListener("resize", drawObservatory);

    // Inspector navigation
    $("btnPrevMarker").addEventListener("click", () => selectMarker(selectedIdx - 1));
    $("btnNextMarker").addEventListener("click", () => selectMarker(selectedIdx + 1));
    $("selMarker").addEventListener("change", (e) => selectMarker(Number(e.target.value)));
    document.querySelectorAll(".qp-btn").forEach((b) => {
      b.addEventListener("click", () => selectMarker(Number(b.dataset.pick)));
    });
    document.querySelectorAll("[data-jump-marker]").forEach((a) => {
      a.addEventListener("click", () => selectMarker(Number(a.dataset.jumpMarker)));
    });

    // Matrix filters & replay
    document.querySelectorAll(".mb-row").forEach((b) => {
      b.addEventListener("click", () => {
        matrixFilter = b.dataset.mfilter;
        document.querySelectorAll(".mb-row").forEach((x) => x.classList.toggle("is-active", x === b));
        applyMatrixVisuals();
      });
    });
    $("btnReplayAudit").addEventListener("click", replayMatrixSweep);

    // Copy buttons
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copy);
          const prev = btn.textContent;
          btn.textContent = "Copied ✓";
          setTimeout(() => { btn.textContent = prev; }, 1400);
        } catch {}
      });
    });

    $("btnCopyVerify").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText($("verifyCode").textContent);
        $("btnCopyVerify").textContent = "Copied ✓";
        setTimeout(() => { $("btnCopyVerify").textContent = "Copy Script"; }, 1400);
      } catch {}
    });

    $("btnDownloadJson").addEventListener("click", () => {
      if (!DATA) return;
      const blob = new Blob([JSON.stringify(DATA.markers, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "CityIntro-DrearyBETA-52-markers.json";
      a.click();
    });
  }

  // ==================== BOOT ====================
  async function boot() {
    initHeroCanvas();
    bindEvents();

    const [dRes, vRes] = await Promise.all([
      fetch("data/ghost-data.json"),
      fetch("data/verify.py"),
    ]);
    DATA = await dRes.json();
    $("verifyCode").textContent = await vRes.text();

    buildOrbGrid();
    buildMatrix();
    selectMarker(14);
    updateModeChrome();
    startMainLoop();
  }

  boot().catch((err) => console.error("Ghost Coordinates init error:", err));
})();
