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

  // Map-Atlas-identical 3D World Space camera (Unreal (x,y,z) -> GL (x,z,y) + mat4Perspective/LookAt)
  const WORLD_CENTER = [1000, -4500, -800];
  const WORLD_SCALE = 2.0 / 14000;
  function worldToGl(ux, uy, uz) {
    return [
      (ux - WORLD_CENTER[0]) * WORLD_SCALE,
      (uz - WORLD_CENTER[2]) * WORLD_SCALE,
      (uy - WORLD_CENTER[1]) * WORLD_SCALE,
    ];
  }

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  const cam3d = {
    yaw: -0.62,
    pitch: 0.42,
    dist: 2.75,
    target: worldToGl(500, -4500, -1100),
    tool: "orbit", // "orbit" | "pan" (Right-drag / Middle-drag / Shift+drag ALWAYS pans!)
    dragMode: null,
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    pointers: new Map(),
    lastPinchDist: 0,
    lastPinchMid: null,
    keys: new Set(),
    goal: null,
    orbit(dx, dy) {
      this.yaw -= dx * 0.0075;
      this.pitch = Math.max(-1.54, Math.min(1.54, this.pitch + dy * 0.0068));
    },
    pan(dx, dy) {
      const panSpeed = this.dist * 0.0018;
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
      const rx = cy, rz = -sy;
      const ux = -sy * sp, uy = cp, uz = -cy * sp;
      this.target[0] += (-dx * rx + dy * ux) * panSpeed;
      this.target[1] += (dy * uy) * panSpeed;
      this.target[2] += (-dx * rz + dy * uz) * panSpeed;
    },
    zoom(factor) {
      this.dist = Math.max(0.08, Math.min(5.5, this.dist / factor));
    },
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
    const aspect = w / Math.max(1, h);
    const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.015, 40.0);
    const sy = Math.sin(cam3d.yaw), cy = Math.cos(cam3d.yaw);
    const sp = Math.sin(cam3d.pitch), cp = Math.cos(cam3d.pitch);
    const camPos = [
      cam3d.target[0] + sy * cp * cam3d.dist,
      cam3d.target[1] + sp * cam3d.dist,
      cam3d.target[2] + cy * cp * cam3d.dist,
    ];
    const vp = mat4Mul(proj, mat4LookAt(camPos, cam3d.target, [0, 1, 0]));

    function toClip(ux, uy, uz) {
      const gx = (ux - WORLD_CENTER[0]) * WORLD_SCALE;
      const gy = (uz - WORLD_CENTER[2]) * WORLD_SCALE;
      const gz = (uy - WORLD_CENTER[1]) * WORLD_SCALE;
      return [
        vp[0] * gx + vp[4] * gy + vp[8] * gz + vp[12],
        vp[1] * gx + vp[5] * gy + vp[9] * gz + vp[13],
        vp[2] * gx + vp[6] * gy + vp[10] * gz + vp[14],
        vp[3] * gx + vp[7] * gy + vp[11] * gz + vp[15],
      ];
    }

    function proj3(ux, uy, uz) {
      const c = toClip(ux, uy, uz);
      if (c[3] <= 0.02) return null;
      return [(c[0] / c[3] * 0.5 + 0.5) * w, (0.5 - c[1] / c[3] * 0.5) * h, c[3]];
    }

    function traceEdge(ux1, uy1, uz1, ux2, uy2, uz2) {
      const NEAR = 0.02;
      const a = toClip(ux1, uy1, uz1);
      const b = toClip(ux2, uy2, uz2);
      let ax = a[0], ay = a[1], aw = a[3];
      let bx = b[0], by = b[1], bw = b[3];
      if (aw < NEAR && bw < NEAR) return;
      if (aw < NEAR) {
        const t = (NEAR - aw) / (bw - aw);
        ax += (bx - ax) * t;
        ay += (by - ay) * t;
        aw = NEAR;
      } else if (bw < NEAR) {
        const t = (NEAR - bw) / (aw - bw);
        bx += (ax - bx) * t;
        by += (ay - by) * t;
        bw = NEAR;
      }
      ctx.moveTo((ax / aw * 0.5 + 0.5) * w, (0.5 - ay / aw * 0.5) * h);
      ctx.lineTo((bx / bw * 0.5 + 0.5) * w, (0.5 - by / bw * 0.5) * h);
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
      const by = Math.max(58, Math.min(h - 56 - boxH, y - boxH * 0.5));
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
      // 1. CityIntro skyline wireframe (above, Z = -800..+3700)
      ctx.strokeStyle = "rgba(125,155,195,0.20)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const e of DATA.city_edges) {
        traceEdge(e[0], e[1], e[2], e[3], e[4], e[5]);
      }
      ctx.stroke();

      // CityIntro 63-point camera spline ribbon
      ctx.strokeStyle = "rgba(244,183,64,0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 1; i < DATA.city_spline.length; i++) {
        const a = DATA.city_spline[i - 1];
        const b = DATA.city_spline[i];
        traceEdge(a[0], a[1], a[2], b[0], b[1], b[2]);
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
        traceEdge(
          e[0] - OFFSET[0], e[1] - OFFSET[1], e[2] - OFFSET[2],
          e[3] - OFFSET[0], e[4] - OFFSET[1], e[5] - OFFSET[2]
        );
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
        ? "Hand Pan · Drag to pan · Right-drag to orbit · Scroll zoom · WASD/QE"
        : "Drag orbit · Right-drag or Shift+drag pan · Scroll zoom · WASD/QE";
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
    let lastNow = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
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
      if (mode === "world3d") {
        if (cam3d.goal && !cam3d.dragging) {
          const g = cam3d.goal;
          const k = 0.16;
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
            Math.abs(g.dist - cam3d.dist) < 0.003 &&
            Math.hypot(g.target[0] - cam3d.target[0], g.target[1] - cam3d.target[1], g.target[2] - cam3d.target[2]) < 0.003;
          if (done) {
            cam3d.yaw = g.yaw;
            cam3d.pitch = g.pitch;
            cam3d.dist = g.dist;
            cam3d.target = [...g.target];
            cam3d.goal = null;
          }
          dirty = true;
        } else if (cam3d.keys.size > 0) {
          // Exact Map-Atlas WASD / Arrows / Q-E fly step
          const speed = Math.max(0.24, cam3d.dist * 0.72) * dt;
          const sy = Math.sin(cam3d.yaw), cy = Math.cos(cam3d.yaw);
          const sp = Math.sin(cam3d.pitch), cp = Math.cos(cam3d.pitch);
          const fx = -sy * cp, fy = -sp, fz = -cy * cp;
          const rx = cy, rz = -sy;
          if (cam3d.keys.has("w") || cam3d.keys.has("arrowup")) {
            cam3d.target[0] += fx * speed;
            cam3d.target[1] += fy * speed;
            cam3d.target[2] += fz * speed;
          }
          if (cam3d.keys.has("s") || cam3d.keys.has("arrowdown")) {
            cam3d.target[0] -= fx * speed;
            cam3d.target[1] -= fy * speed;
            cam3d.target[2] -= fz * speed;
          }
          if (cam3d.keys.has("d") || cam3d.keys.has("arrowright")) {
            cam3d.target[0] += rx * speed;
            cam3d.target[2] += rz * speed;
          }
          if (cam3d.keys.has("a") || cam3d.keys.has("arrowleft")) {
            cam3d.target[0] -= rx * speed;
            cam3d.target[2] -= rz * speed;
          }
          if (cam3d.keys.has("e")) cam3d.target[1] += speed;
          if (cam3d.keys.has("q")) cam3d.target[1] -= speed;
          dirty = true;
        } else if ($("chkOrbit3d").checked && !cam3d.dragging) {
          cam3d.yaw += dt * 0.18;
          dirty = true;
        }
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

    // 3D camera presets (normalized GL coords matching map-atlas/map3d.js)
    const CAM_PRESETS = {
      dual: { yaw: -0.62, pitch: 0.42, dist: 2.75, target: worldToGl(500, -4500, -1100) },
      city: { yaw: -0.58, pitch: 0.28, dist: 1.25, target: worldToGl(2600, 500, 1250) },
      void: { yaw: -1.56, pitch: 0.48, dist: 1.15, target: worldToGl(-1472, -8950, -3700) },
      top3d: { yaw: -1.57, pitch: 1.48, dist: 2.45, target: worldToGl(400, -5200, -1800) },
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
      $("chkOrbit3d").checked = false;
      cam3d.zoom(1.28);
      drawObservatory();
    });
    $("btnZoomOut").addEventListener("click", () => {
      cam3d.goal = null;
      $("chkOrbit3d").checked = false;
      cam3d.zoom(1 / 1.28);
      drawObservatory();
    });

    // Keyboard WASD / Arrows / Q-E fly & R reset (exact Map Atlas bindings)
    const FLY_KEYS = new Set(["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
    window.addEventListener("keydown", (e) => {
      if (mode !== "world3d") return;
      if (e.target && e.target.matches && e.target.matches("input, select, textarea")) return;
      const k = e.key.toLowerCase();
      if (FLY_KEYS.has(k)) {
        if (k.startsWith("arrow")) e.preventDefault();
        cam3d.goal = null;
        $("chkOrbit3d").checked = false;
        cam3d.keys.add(k);
        return;
      }
      if (k === "r") {
        const p = CAM_PRESETS.dual;
        cam3d.goal = { yaw: p.yaw, pitch: p.pitch, dist: p.dist, target: [...p.target] };
      }
    });
    window.addEventListener("keyup", (e) => cam3d.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => cam3d.keys.clear());

    // Canvas pointer interaction (exact Map Atlas orbit / pan / pinch / wheel feel)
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
          const isAltButton = ev.button === 1 || ev.button === 2 || ev.shiftKey;
          cam3d.dragMode = cam3d.tool === "pan"
            ? (isAltButton ? "orbit" : "pan")
            : (isAltButton ? "pan" : "orbit");
          cam3d.lastX = ev.clientX;
          cam3d.lastY = ev.clientY;
        }
        cam3d.dragging = true;
        cam3d.moved = false;
        try { cv.setPointerCapture(ev.pointerId); } catch {}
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
            cam3d.zoom(dist / cam3d.lastPinchDist);
          }
          if (cam3d.lastPinchMid) {
            cam3d.pan(mid.x - cam3d.lastPinchMid.x, mid.y - cam3d.lastPinchMid.y);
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

        if (cam3d.dragMode === "pan") cam3d.pan(dx, dy);
        else cam3d.orbit(dx, dy);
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
      const factor = ev.deltaY < 0 ? 1.14 : 1 / 1.14;
      cam3d.zoom(factor);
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
