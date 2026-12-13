/* 50 Caps, One Race — Interactive Telemetry Observatory Engine */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const fmtTime = (s) => `${Number(s).toFixed(3)} s`;
  const fmtShort = (s) => `${Number(s).toFixed(2)}s`;
  const fmtRank = (r) => `#${String(r).padStart(2, "0")}`;

  // Global App State
  const state = {
    data: null,
    arenaIdx: 0,
    view: "3d",          // "3d" | "top" | "side"
    trailMode: "live",   // "live" | "full" | "top10"
    playing: true,
    speed: 1.0,
    clock: 0,
    focusedRank: null,   // rank number (1..50) in active arena
    // 3D Orbit Camera
    yaw: -0.34,
    pitch: 0.42,
    zoom: 1.0,
    panX: 0,
    panY: 0,
    dragging: false,
    dragMode: "orbit",
    lastPtr: null,
    // Ledger State
    ledgerScope: "w00t", // "w00t" | "bolt" | "duku" | "all"
    ledgerFilter: "all", // "all" | "podium" | "multi"
    ledgerSearch: "",
    sortKey: "rank",
    sortDir: 1,          // 1 asc, -1 desc
    expandedKey: null,   // `${arenaId}:${rank}`
    // Lookup
    playerAppearances: new Map(),
    allRunsFlat: [],
    heroVisible: true,
  };

  // DOM References
  const canvas = $("#raceCanvas");
  const ctx = canvas.getContext("2d");
  const canvasWrap = $("#canvasWrap");
  const heroCanvas = $("#heroCanvas");
  const heroCtx = heroCanvas.getContext("2d");

  // Interpolate run position & instantaneous speed at time t
  function sampleRun(run, t) {
    const pts = run.pts;
    const n = pts.length;
    if (t <= pts[0][0]) return { u: pts[0][1], v: pts[0][2], w: pts[0][3], spd: 0, idx: 0 };
    const last = pts[n - 1];
    if (t >= last[0]) return { u: last[1], v: last[2], w: last[3], spd: 0, idx: n - 1 };

    // Binary search for segment
    let lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = pts[lo], b = pts[hi];
    const dt = b[0] - a[0] || 0.001;
    const f = Math.max(0, Math.min(1, (t - a[0]) / dt));
    const u = a[1] + (b[1] - a[1]) * f;
    const v = a[2] + (b[2] - a[2]) * f;
    const w = a[3] + (b[3] - a[3]) * f;
    const dist = Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]);
    const spd = Math.min(60, dist / dt);
    return { u, v, w, spd, idx: lo };
  }

  function getActiveArena() {
    return state.data.arenas[state.arenaIdx];
  }

  function getMaxClock(arena) {
    return arena.stats.slowest + 1.4;
  }

  // ==================== HERO AMBIENT CANVAS ====================
  let heroT = 0;
  function resizeHeroCanvas() {
    const rect = heroCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    heroCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    heroCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderHeroAmbient(dt) {
    if (!state.data || !state.heroVisible) return;
    const arena = state.data.arenas[0]; // w00t arcs
    const rect = heroCanvas.parentElement.getBoundingClientRect();
    const W = rect.width, H = rect.height;
    heroCtx.clearRect(0, 0, W, H);

    heroT = (heroT + dt * 0.62) % (arena.stats.fastest + 4.5);
    const uMin = arena.bounds.u[0] - 4, uMax = arena.bounds.u[1] + 4;
    const wMin = arena.bounds.w[0] - 4, wMax = arena.bounds.w[1] + 6;

    const mapPt = (u, w) => {
      const x = W * 0.36 + ((u - uMin) / (uMax - uMin)) * (W * 0.62);
      const y = H * 0.78 - ((w - wMin) / (wMax - wMin)) * (H * 0.64);
      return [x, y];
    };

    // Draw top 16 w00t elevation arcs drifting gently across right half of hero
    for (let i = 15; i >= 0; i--) {
      const run = arena.runs[i];
      const isWinner = run.rank === 1;
      const pts = run.pts;
      heroCtx.beginPath();
      let started = false;
      for (let k = 0; k < pts.length; k++) {
        if (pts[k][0] > heroT) break;
        const [x, y] = mapPt(pts[k][1], pts[k][3]);
        if (!started) { heroCtx.moveTo(x, y); started = true; }
        else heroCtx.lineTo(x, y);
      }
      if (heroT > 0 && heroT < run.dur) {
        const cur = sampleRun(run, heroT);
        const [x, y] = mapPt(cur.u, cur.w);
        if (!started) heroCtx.moveTo(x, y);
        else heroCtx.lineTo(x, y);
      }
      heroCtx.strokeStyle = isWinner ? "rgba(255, 190, 59, 0.85)" : "rgba(56, 226, 255, 0.22)";
      heroCtx.lineWidth = isWinner ? 2.6 : 1.1;
      heroCtx.stroke();

      if (heroT > 0.05 && heroT <= run.dur + 0.3) {
        const cur = sampleRun(run, Math.min(heroT, run.dur));
        const [hx, hy] = mapPt(cur.u, cur.w);
        heroCtx.beginPath();
        heroCtx.arc(hx, hy, isWinner ? 4.2 : 2.1, 0, Math.PI * 2);
        heroCtx.fillStyle = isWinner ? "#ffe08a" : "#38e2ff";
        heroCtx.fill();
      }
    }
  }

  // ==================== MAIN REPLAY CANVAS ====================
  function resizeRaceCanvas() {
    const rect = canvasWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeProjector(arena, W, H) {
    const bu = arena.bounds.u, bv = arena.bounds.v, bw = arena.bounds.w;
    const cu = (bu[0] + bu[1]) * 0.5;
    const cv = (bv[0] + bv[1]) * 0.5;
    const cw = (bw[0] + bw[1]) * 0.5;
    const spanU = Math.max(10, bu[1] - bu[0]);
    const spanV = Math.max(10, bv[1] - bv[0]);
    const spanW = Math.max(6, bw[1] - bw[0]);

    if (state.view === "top") {
      const padX = 68, padY = 54;
      const scale = Math.min((W - padX * 2) / spanU, (H - padY * 2) / Math.max(spanV, spanU * 0.35)) * state.zoom;
      return (u, v, _w) => ({
        x: W * 0.5 + (u - cu) * scale,
        y: H * 0.5 + (v - cv) * scale,
        depth: 0,
        scale,
      });
    }

    if (state.view === "side") {
      const padX = 68, padY = 64;
      // Gently boost vertical readability on flat arenas like Bolt while staying honest
      const vStretch = arena.id === "bolt" ? 2.4 : 1.35;
      const scaleX = (W - padX * 2) / spanU;
      const scaleY = (H - padY * 2) / Math.max(spanW * vStretch, 14);
      const scale = Math.min(scaleX, scaleY) * state.zoom;
      return (u, _v, w) => ({
        x: W * 0.5 + (u - cu) * scale,
        y: H * 0.56 - (w - cw) * scale * vStretch,
        depth: 0,
        scale,
      });
    }

    // 3D Perspective Orbit Projection
    const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const radius = Math.hypot(spanU, spanV, spanW) * 0.56;
    const camDist = radius * 1.78 / state.zoom;
    const fov = Math.min(W, H) * 1.32;
    const zBoost = arena.id === "bolt" ? 1.85 : 1.18;
    const screenCx = W * 0.5 + state.panX;
    const screenCy = H * 0.52 + state.panY;

    return (u, v, w) => {
      const x0 = u - cu;
      const y0 = v - cv;
      const z0 = (w - cw) * zBoost;
      // Rotate around Z (yaw)
      const xr = x0 * cy - y0 * sy;
      const yr = x0 * sy + y0 * cy;
      // Tilt around X (pitch): Unreal left-handed (+u forward, +v runner's right/foreground, +w up)
      // +pitch orbits above looking down, -pitch orbits below looking up
      const y2 = yr * cp + z0 * sp;
      const z2 = z0 * cp - yr * sp;
      const d = Math.max(12, camDist - y2);
      const k = fov / d;
      return {
        x: screenCx + xr * k,
        y: screenCy - z2 * k,
        depth: y2,
        scale: k,
      };
    };
  }

  function drawGridAndBeacons(arena, proj, W, H) {
    const bu = arena.bounds.u, bv = arena.bounds.v;
    const step = arena.directDist > 100 ? 20 : 10;

    ctx.save();
    if (state.view === "side") {
      // Elevation horizontal reference lines
      const wMin = Math.floor(arena.bounds.w[0] / 5) * 5;
      const wMax = Math.ceil(arena.bounds.w[1] / 5) * 5 + 5;
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      for (let w = wMin; w <= wMax; w += 5) {
        const a = proj(bu[0] - 4, 0, w);
        const b = proj(bu[1] + 4, 0, w);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = w === 0 ? "rgba(56, 226, 255, 0.24)" : "rgba(255, 255, 255, 0.055)";
        ctx.lineWidth = w === 0 ? 1.2 : 1;
        ctx.stroke();
        ctx.fillStyle = w === 0 ? "rgba(56, 226, 255, 0.65)" : "rgba(147, 160, 184, 0.45)";
        ctx.fillText(`${w >= 0 ? "+" : ""}${w}m`, Math.max(12, a.x - 36), a.y + 3);
      }
      // Vertical distance ticks
      for (let u = 0; u <= Math.ceil(arena.directDist / step) * step; u += step) {
        const a = proj(u, 0, wMin);
        const b = proj(u, 0, wMax);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
        ctx.stroke();
      }
    } else {
      // Floor grid in (u, v) at w = 0
      const uStart = Math.floor((bu[0] - 8) / step) * step;
      const uEnd = Math.ceil((bu[1] + 8) / step) * step;
      const vStart = Math.floor((bv[0] - 8) / step) * step;
      const vEnd = Math.ceil((bv[1] + 8) / step) * step;

      for (let u = uStart; u <= uEnd; u += step) {
        const a = proj(u, vStart, 0);
        const b = proj(u, vEnd, 0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = u === 0 ? "rgba(255,255,255,0.14)" : "rgba(255, 255, 255, 0.05)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (let v = vStart; v <= vEnd; v += step) {
        const a = proj(uStart, v, 0);
        const b = proj(uEnd, v, 0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = v === 0 ? "rgba(56, 226, 255, 0.16)" : "rgba(255, 255, 255, 0.05)";
        ctx.lineWidth = v === 0 ? 1.2 : 1;
        ctx.stroke();
      }
    }

    // Direct Start -> Finish dashed axis
    const pStart = proj(arena.startPos[0], arena.startPos[1], arena.startPos[2]);
    const pEnd = proj(arena.endPos[0], arena.endPos[1], arena.endPos[2]);
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Start & Finish Flag Beacons
    const drawBeacon = (pos, color, label, sub) => {
      const base = proj(pos[0], pos[1], pos[2]);
      const top = proj(pos[0], pos[1], pos[2] + (state.view === "top" ? 0 : 9));

      // Glow rings
      ctx.beginPath();
      ctx.arc(base.x, base.y, 16, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(base.x, base.y, 7, 0, Math.PI * 2);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = color;
      ctx.fill();

      // Pylon beam in 3D / side view
      if (state.view !== "top") {
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.lineTo(top.x, top.y);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      const lx = Math.max(58, Math.min(W - 58, top.x));
      const ly = Math.max(26, Math.min(H - 28, top.y - 14));
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillText(label, lx, ly);
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(180, 194, 218, 0.72)";
      ctx.fillText(sub, lx, ly + 12);
    };

    const startColor = arena.startTeam === "red" ? "#ff5263" : "#4a8cff";
    const endColor = arena.endTeam === "red" ? "#ff5263" : "#4a8cff";
    drawBeacon(arena.startPos, startColor, "START · PICKUP", `${arena.startTeam.toUpperCase()} FLAG`);
    drawBeacon(arena.endPos, endColor, "FINISH · CAP", `${arena.endTeam.toUpperCase()} BASE`);
    ctx.restore();
  }

  function renderRaceCanvas() {
    if (!state.data) return;
    const arena = getActiveArena();
    const rect = canvasWrap.getBoundingClientRect();
    const W = rect.width, H = rect.height;
    ctx.clearRect(0, 0, W, H);

    const proj = makeProjector(arena, W, H);
    drawGridAndBeacons(arena, proj, W, H);

    const t = state.clock;
    const focusRank = state.focusedRank;
    const runs = arena.runs;

    // Determine draw order: field first, then top10, then #1, then focused runner on top
    const drawList = [];
    for (let i = runs.length - 1; i >= 0; i--) {
      const r = runs[i];
      if (state.trailMode === "top10" && r.rank > 10 && r.rank !== focusRank) continue;
      if (r.rank === 1 || r.rank === focusRank) continue;
      drawList.push(r);
    }
    const leader = runs[0];
    if (leader && leader.rank !== focusRank) drawList.push(leader);
    if (focusRank) {
      const fr = runs.find((r) => r.rank === focusRank);
      if (fr) drawList.push(fr);
    }

    const pEnd = proj(arena.endPos[0], arena.endPos[1], arena.endPos[2]);

    for (const run of drawList) {
      const isWinner = run.rank === 1;
      const isFocus = run.rank === focusRank;
      const isPodium = run.rank <= 3;
      const dimmed = focusRank !== null && !isFocus && !isWinner;

      const pts = run.pts;
      const showFull = state.trailMode === "full";
      const tLimit = showFull ? run.dur : Math.min(t, run.dur);

      // Draw ribbon
      if (tLimit > 0.005 || showFull) {
        ctx.save();
        ctx.beginPath();
        let moved = false;
        for (let k = 0; k < pts.length; k++) {
          if (pts[k][0] > tLimit) break;
          const p = proj(pts[k][1], pts[k][2], pts[k][3]);
          if (!moved) { ctx.moveTo(p.x, p.y); moved = true; }
          else ctx.lineTo(p.x, p.y);
        }
        if (!showFull && t > 0 && t < run.dur) {
          const cur = sampleRun(run, t);
          const p = proj(cur.u, cur.v, cur.w);
          if (!moved) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }

        if (isFocus) {
          ctx.strokeStyle = "#ff4f79";
          ctx.lineWidth = 3.2;
          ctx.shadowColor = "rgba(255, 79, 121, 0.85)";
          ctx.shadowBlur = 14;
        } else if (isWinner) {
          ctx.strokeStyle = "#ffbe3b";
          ctx.lineWidth = 2.9;
          ctx.shadowColor = "rgba(255, 190, 59, 0.8)";
          ctx.shadowBlur = 12;
        } else if (isPodium) {
          ctx.strokeStyle = dimmed ? "rgba(56, 226, 255, 0.12)" : "rgba(155, 242, 255, 0.52)";
          ctx.lineWidth = 1.5;
        } else {
          const alpha = dimmed ? 0.08 : (state.trailMode === "full" ? 0.22 : 0.28);
          ctx.strokeStyle = `rgba(56, 226, 255, ${alpha})`;
          ctx.lineWidth = 1.05;
        }
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.restore();
      }

      // Draw runner head orb
      if (t >= 0) {
        const clampedT = Math.min(t, run.dur);
        const cur = sampleRun(run, clampedT);
        const hp = proj(cur.u, cur.v, cur.w);
        const finished = t >= run.dur;
        const sinceFin = t - run.dur;

        // Finish burst ring
        if (finished && sinceFin >= 0 && sinceFin < 0.75) {
          const prog = sinceFin / 0.75;
          ctx.save();
          ctx.beginPath();
          ctx.arc(pEnd.x, pEnd.y, 7 + prog * (isWinner || isFocus ? 34 : 18), 0, Math.PI * 2);
          ctx.strokeStyle = isFocus ? "#ff4f79" : isWinner ? "#ffbe3b" : "#38e2ff";
          ctx.globalAlpha = (1 - prog) * (isWinner || isFocus ? 0.9 : 0.35);
          ctx.lineWidth = isWinner || isFocus ? 2.4 : 1.2;
          ctx.stroke();
          ctx.restore();
        }

        if (!finished || isWinner || isFocus) {
          ctx.save();
          const rDot = isFocus ? 5.6 : isWinner ? 5.2 : dimmed ? 1.8 : 2.8;
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, rDot, 0, Math.PI * 2);
          if (isFocus) {
            ctx.fillStyle = "#ff789a";
            ctx.shadowColor = "#ff4f79";
            ctx.shadowBlur = 16;
          } else if (isWinner) {
            ctx.fillStyle = "#ffe08a";
            ctx.shadowColor = "#ffbe3b";
            ctx.shadowBlur = 15;
          } else {
            ctx.fillStyle = dimmed ? "rgba(56, 226, 255, 0.22)" : "#7eeeff";
          }
          ctx.fill();

          // Floating label for Leader & Focus runner
          if (isWinner || isFocus) {
            const tag = `${fmtRank(run.rank)} ${run.player}`;
            ctx.shadowBlur = 0;
            ctx.font = '600 11px "JetBrains Mono", monospace';
            const tw = ctx.measureText(tag).width + 14;
            const bx = Math.max(8, Math.min(W - tw - 8, hp.x - tw * 0.5));
            const by = Math.max(12, Math.min(H - 28, hp.y - (isFocus ? 30 : 26)));
            ctx.fillStyle = "rgba(5, 8, 15, 0.86)";
            ctx.strokeStyle = isFocus ? "rgba(255, 79, 121, 0.85)" : "rgba(255, 190, 59, 0.85)";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.roundRect(bx, by, tw, 20, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isFocus ? "#ff9fb6" : "#ffe08a";
            ctx.textAlign = "left";
            ctx.fillText(tag, bx + 7, by + 13.5);
          }
          ctx.restore();
        }
      }
    }
  }

  // ==================== HUD & TIMING TOWER UPDATES ====================
  function updateLiveHud() {
    const arena = getActiveArena();
    const maxT = getMaxClock(arena);
    const t = state.clock;

    $("#clockVal").textContent = `${t.toFixed(3).padStart(6, "0")} s`;
    let finCount = 0;
    for (const r of arena.runs) {
      if (t >= r.dur) finCount++;
    }
    $("#clockFin").textContent = String(finCount).padStart(2, "0");

    // Scrubber
    const pct = Math.max(0, Math.min(100, (t / maxT) * 100));
    $("#scrubberFill").style.width = `${pct}%`;
    $("#scrubberThumb").style.left = `${pct}%`;
    $("#scrubberTrack").setAttribute("aria-valuenow", Math.round(pct));

    // Focus Runner HUD
    const hud = $("#focusHud");
    if (state.focusedRank) {
      const fr = arena.runs.find((r) => r.rank === state.focusedRank);
      if (fr) {
        hud.hidden = false;
        const cur = sampleRun(fr, Math.min(t, fr.dur));
        $("#focusRank").textContent = fmtRank(fr.rank);
        $("#focusName").textContent = fr.player;
        $("#focusDur").textContent = fmtTime(fr.dur);
        $("#focusGap").textContent = fr.rank === 1 ? "LEADER" : `+${fr.gap.toFixed(3)} s`;
        $("#focusSpd").textContent = t >= fr.dur ? "FINISHED" : `${cur.spd.toFixed(1)} m/s`;
        $("#focusAlt").textContent = `${cur.w >= 0 ? "+" : ""}${cur.w.toFixed(1)} m`;
      }
    } else {
      hud.hidden = true;
    }

    // Update Timing Tower rows efficiently without rebuilding DOM
    const rows = $$(".tower-row", $("#towerList"));
    for (let i = 0; i < rows.length; i++) {
      const el = rows[i];
      const r = arena.runs[i];
      if (!r) continue;
      const fin = t >= r.dur;
      const prog = Math.min(100, (t / r.dur) * 100);
      el.classList.toggle("is-finished", fin);
      el.classList.toggle("is-focused", state.focusedRank === r.rank);
      const bar = el.firstElementChild;
      if (bar) bar.style.width = `${prog.toFixed(1)}%`;
      const timeEl = el.lastElementChild;
      if (timeEl) {
        timeEl.textContent = fin ? fmtShort(r.dur) : `${Math.round(prog)}%`;
      }
    }
  }

  // ==================== RENDER ARENA UI COMPONENTS ====================
  function renderArenaTabs() {
    const wrap = $("#arenaTabs");
    wrap.innerHTML = state.data.arenas
      .map((a, idx) => {
        const w = a.runs[0];
        return `
          <button class="arena-tab ${idx === state.arenaIdx ? "active" : ""}" data-idx="${idx}" type="button" role="tab" aria-selected="${idx === state.arenaIdx}">
            <img src="${a.image}" alt="" class="arena-tab-bg">
            <div class="arena-tab-scrim"></div>
            <div class="arena-tab-body">
              <div class="arena-tab-top">
                <span class="arena-heat">HEAT ${a.heat}</span>
                <span class="arena-dir">${esc(a.direction)}</span>
              </div>
              <div class="arena-tab-name">${esc(a.map)}</div>
              <div class="arena-tab-meta">
                <span>#1 <strong>${esc(w.player)}</strong></span>
                <span>${fmtTime(w.dur)}</span>
              </div>
            </div>
          </button>
        `;
      })
      .join("");

    $$(".arena-tab", wrap).forEach((btn) => {
      btn.addEventListener("click", () => selectArena(Number(btn.dataset.idx)));
    });
  }

  function buildTimingTower() {
    const arena = getActiveArena();
    const list = $("#towerList");
    list.innerHTML = arena.runs
      .map(
        (r) => `
        <div class="tower-row ${r.rank === 1 ? "is-leader" : ""} ${state.focusedRank === r.rank ? "is-focused" : ""}" data-rank="${r.rank}" role="button" tabindex="0">
          <div class="tr-bar" style="width:0%"></div>
          <span class="tr-rank">${String(r.rank).padStart(2, "0")}</span>
          <span class="tr-name">${esc(r.player)}</span>
          <span class="tr-time">${fmtShort(r.dur)}</span>
        </div>
      `
      )
      .join("");

    $$(".tower-row", list).forEach((row) => {
      const toggle = () => {
        const rk = Number(row.dataset.rank);
        setFocusedRank(state.focusedRank === rk ? null : rk);
      };
      row.addEventListener("click", toggle);
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });
  }

  function buildScrubberTicks() {
    const arena = getActiveArena();
    const maxT = getMaxClock(arena);
    const ticks = $("#scrubberTicks");
    ticks.innerHTML = arena.runs
      .map((r) => {
        const left = (r.dur / maxT) * 100;
        const cls = r.rank === state.focusedRank ? "is-focus" : r.rank === 1 ? "is-winner" : "";
        return `<span class="scrub-tick ${cls}" style="left:${left.toFixed(2)}%" title="#${r.rank} ${esc(r.player)} · ${fmtTime(r.dur)}"></span>`;
      })
      .join("");

    $("#scrubberLeadMark").textContent = `#1 finishes @ ${fmtTime(arena.stats.fastest)}`;
    $("#scrubberEnd").textContent = `${arena.stats.slowest.toFixed(2)} s`;
  }

  function renderDistributionSvg() {
    const arena = getActiveArena();
    const runs = arena.runs;
    const minT = arena.stats.fastest;
    const maxT = arena.stats.slowest;
    const padL = 24, padR = 24, W = 720, H = 114;
    const xOf = (t) => padL + ((t - minT) / Math.max(0.1, maxT - minT)) * (W - padL - padR);
    const medX = xOf(arena.stats.median);

    // Subtle beeswarm vertical jitter for overlapping dots
    const placed = [];
    const circles = runs.map((r) => {
      const cx = xOf(r.dur);
      let cy = 54;
      for (let attempt = 0; attempt < 9; attempt++) {
        const off = attempt === 0 ? 0 : (attempt % 2 === 1 ? 1 : -1) * Math.ceil(attempt / 2) * 8.5;
        const candY = 54 + off;
        const clash = placed.some((p) => Math.hypot(p.x - cx, p.y - candY) < 8.5);
        if (!clash) { cy = candY; break; }
      }
      placed.push({ x: cx, y: cy });
      const isFocus = r.rank === state.focusedRank;
      const isWin = r.rank === 1;
      const fill = isFocus ? "#ff4f79" : isWin ? "#ffbe3b" : "#38e2ff";
      const rad = isFocus ? 6.2 : isWin ? 5.8 : 3.8;
      return `
        <circle class="dist-dot" data-rank="${r.rank}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad}"
          fill="${fill}" fill-opacity="${isFocus || isWin ? 1 : 0.72}" stroke="#05070c" stroke-width="1" style="cursor:pointer">
          <title>#${r.rank} ${esc(r.player)} — ${fmtTime(r.dur)} (${r.route})</title>
        </circle>
      `;
    });

    $("#distSvgWrap").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Finish time distribution for ${esc(arena.map)}">
        <line x1="${padL}" y1="54" x2="${W - padR}" y2="54" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
        <line x1="${medX.toFixed(1)}" y1="14" x2="${medX.toFixed(1)}" y2="92" stroke="rgba(255,190,59,0.45)" stroke-dasharray="3 4"/>
        <text x="${medX.toFixed(1)}" y="11" fill="#ffe08a" font-family="JetBrains Mono, monospace" font-size="10.5" text-anchor="middle">MEDIAN ${arena.stats.median.toFixed(2)}s</text>
        <text x="${padL}" y="108" fill="#ffbe3b" font-family="JetBrains Mono, monospace" font-size="10.5" text-anchor="start">FASTEST ${minT.toFixed(3)}s</text>
        <text x="${W - padR}" y="108" fill="#93a0b8" font-family="JetBrains Mono, monospace" font-size="10.5" text-anchor="end">SLOWEST ${maxT.toFixed(3)}s (SPREAD ${arena.stats.spread.toFixed(2)}s)</text>
        ${circles.join("")}
      </svg>
    `;

    $$(".dist-dot", $("#distSvgWrap")).forEach((dot) => {
      dot.addEventListener("click", () => {
        const rk = Number(dot.dataset.rank);
        setFocusedRank(state.focusedRank === rk ? null : rk);
      });
    });
  }

  function renderArenaRecords() {
    const arena = getActiveArena();
    const runs = arena.runs;
    const fastest = runs[0];
    const runnerUp = runs[1];
    const highest = runs.reduce((a, b) => (b.peakAlt > a.peakAlt ? b : a), runs[0]);
    const topSpd = runs.reduce((a, b) => (b.avgSpd > a.avgSpd ? b : a), runs[0]);
    const cleanest = runs.reduce((a, b) => (b.eff > a.eff ? b : a), runs[0]);

    const cards = [
      {
        k: "Podium Margin (#1 vs #2)",
        v: `+${arena.stats.podiumGap.toFixed(3)} s`,
        color: "var(--gold)",
        who: `<strong>${esc(fastest.player)}</strong> over ${esc(runnerUp.player)}`,
        rank: 1,
      },
      {
        k: "Highest Avg Speed",
        v: `${topSpd.avgSpd.toFixed(1)} m/s`,
        color: "var(--cyan)",
        who: `<strong>${esc(topSpd.player)}</strong> (#${topSpd.rank} · ${topSpd.dist} m)`,
        rank: topSpd.rank,
      },
      {
        k: "Peak Altitude Record",
        v: `+${highest.peakAlt.toFixed(1)} m`,
        color: "#a78bfa",
        who: `<strong>${esc(highest.player)}</strong> (#${highest.rank} · ${highest.route})`,
        rank: highest.rank,
      },
      {
        k: "Most Direct Line",
        v: `${cleanest.eff.toFixed(1)}%`,
        color: "#4ade80",
        who: `<strong>${esc(cleanest.player)}</strong> (${cleanest.dist} m vs ${arena.directDist} m)`,
        rank: cleanest.rank,
      },
    ];

    $("#arenaRecords").innerHTML = cards
      .map(
        (c) => `
        <div class="rec-card" data-rank="${c.rank}" role="button" tabindex="0" title="Click to spotlight on replay">
          <div>
            <div class="rec-k">${c.k}</div>
            <div class="rec-v" style="color:${c.color}">${c.v}</div>
          </div>
          <div class="rec-who">${c.who}</div>
        </div>
      `
      )
      .join("");

    $$(".rec-card", $("#arenaRecords")).forEach((card) => {
      card.addEventListener("click", () => setFocusedRank(Number(card.dataset.rank)));
    });
  }

  function setFocusedRank(rank) {
    state.focusedRank = rank;
    buildScrubberTicks();
    renderDistributionSvg();
    updateLiveHud();
    renderRaceCanvas();
  }

  function selectArena(idx, keepFocus = false) {
    state.arenaIdx = idx;
    const arena = getActiveArena();
    if (!keepFocus) state.focusedRank = null;
    state.clock = 0;
    state.playing = true;
    syncPlayButton();

    // Update top HUD
    $("#stageHeat").textContent = `HEAT ${arena.heat}`;
    $("#stageMapName").textContent = arena.map;
    $("#stageMapSub").textContent = `${arena.direction} · ${arena.directDist} m direct · ${arena.pool} verified pool`;

    renderArenaTabs();
    buildTimingTower();
    buildScrubberTicks();
    renderDistributionSvg();
    renderArenaRecords();
    updateLiveHud();
    renderRaceCanvas();
  }

  function syncPlayButton() {
    $("#iconPlay").hidden = state.playing;
    $("#iconPause").hidden = !state.playing;
    $("#btnPlayText").textContent = state.playing ? "Pause" : "Play";
  }

  // ==================== 150-CAP LEDGER ====================
  function buildSparklineSvg(values, color, unit) {
    if (!values.length) return "";
    const W = 280, H = 64, pad = 6;
    const min = Math.min(...values), max = Math.max(...values);
    const span = Math.max(0.1, max - min);
    const pts = values.map((v, i) => {
      const x = pad + (i / Math.max(1, values.length - 1)) * (W - pad * 2);
      const y = H - pad - ((v - min) / span) * (H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const area = `${pad},${H - pad} ${pts.join(" ")} ${W - pad},${H - pad}`;
    return `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" aria-hidden="true">
        <polygon points="${area}" fill="${color}" fill-opacity="0.14"/>
        <polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  function computeRunProfiles(run) {
    const spds = [];
    const alts = [];
    const pts = run.pts;
    for (let i = 0; i < pts.length; i++) {
      alts.push(pts[i][3]);
      if (i > 0) {
        const dt = Math.max(0.02, pts[i][0] - pts[i - 1][0]);
        const d = Math.hypot(pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2], pts[i][3] - pts[i - 1][3]);
        spds.push(Math.min(55, d / dt));
      } else {
        spds.push(0);
      }
    }
    return { spds, alts };
  }

  function renderLedger() {
    const scope = state.ledgerScope;
    const isAll = scope === "all";
    $("#thArena").hidden = !isAll;

    let rows = isAll
      ? state.allRunsFlat.slice()
      : state.allRunsFlat.filter((r) => r.arenaId === scope);

    if (state.ledgerFilter === "podium") {
      rows = rows.filter((r) => r.rank <= 3);
    } else if (state.ledgerFilter === "multi") {
      rows = rows.filter((r) => r.appearances >= 2);
    }

    const q = state.ledgerSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (r) =>
          r.player.toLowerCase().includes(q) ||
          r.route.toLowerCase().includes(q) ||
          r.arenaShort.toLowerCase().includes(q)
      );
    }

    const key = state.sortKey;
    const dir = state.sortDir;
    rows.sort((a, b) => {
      if (key === "player") return dir * a.player.localeCompare(b.player);
      const av = a[key], bv = b[key];
      if (av !== bv) return dir * (av - bv);
      return a.dur - b.dur;
    });

    const totalScope = isAll ? 150 : 50;
    $("#ledgerResultCount").textContent = `Showing ${rows.length} of ${totalScope} captures`;

    const tbody = $("#ledgerBody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="${isAll ? 12 : 11}" style="padding:36px;text-align:center;color:var(--muted)">No captures match your filter.</td></tr>`;
      return;
    }

    const html = [];
    for (const r of rows) {
      const rowKey = `${r.arenaId}:${r.rank}`;
      const expanded = state.expandedKey === rowKey;
      const rkCls = r.rank === 1 ? "rank-1" : r.rank === 2 ? "rank-2" : r.rank === 3 ? "rank-3" : "";
      const pacePct = Math.max(14, Math.min(100, (r.arenaFastest / r.dur) * 100));
      const badge =
        r.appearances === 3
          ? `<span class="multi-badge multi-3" title="Appears in all 3 arenas">3× IRONMAN</span>`
          : r.appearances === 2
          ? `<span class="multi-badge multi-2" title="Appears in 2 arenas">2× ARENAS</span>`
          : "";

      html.push(`
        <tr class="ledger-row ${r.rank === 1 ? "is-rank1" : ""} ${expanded ? "is-expanded" : ""}" data-key="${rowKey}">
          <td><span class="rank-pill ${rkCls}">${fmtRank(r.rank)}</span></td>
          ${isAll ? `<td><span class="arena-chip">${esc(r.arenaShort)}</span></td>` : ""}
          <td><span class="player-cell">${esc(r.player)} ${badge}</span></td>
          <td>
            <div class="dur-cell">
              <span class="dur-num">${fmtTime(r.dur)}</span>
              <div class="pace-bar"><div class="pace-fill" style="width:${pacePct.toFixed(1)}%"></div></div>
            </div>
          </td>
          <td>${r.rank === 1 ? `<span class="gap-lead">LEADER</span>` : `<span class="gap-num">+${r.gap.toFixed(3)} s</span>`}</td>
          <td class="mono-num">${r.dist.toFixed(1)} m</td>
          <td class="mono-num">${r.avgSpd.toFixed(1)} m/s</td>
          <td class="mono-num">${r.peakSpd.toFixed(1)} m/s</td>
          <td class="mono-num">${r.peakAlt >= 0 ? "+" : ""}${r.peakAlt.toFixed(1)} m</td>
          <td class="mono-num">${r.eff.toFixed(1)}%</td>
          <td><span class="route-tag">${esc(r.route)}</span></td>
          <td><button class="row-btn" data-spotlight="${rowKey}" type="button">Replay ↗</button></td>
        </tr>
      `);

      if (expanded) {
        const { spds, alts } = computeRunProfiles(r);
        const apps = state.playerAppearances.get(r.player.toLowerCase()) || [];
        const crossHtml =
          apps.length > 1
            ? `<div class="detail-cross"><span>All arena appearances:</span>${apps
                .map(
                  (a) =>
                    `<button class="cross-pill" data-jump="${a.arena}:${a.rank}" type="button">${esc(a.shortName)} ${fmtRank(a.rank)} · ${fmtTime(a.duration)}</button>`
                )
                .join("")}</div>`
            : `<div class="detail-cross">Single-arena appearance · ${esc(r.arenaMap)} (${esc(r.arenaDir)})</div>`;

        html.push(`
          <tr class="detail-row">
            <td colspan="${isAll ? 12 : 11}">
              <div class="detail-panel">
                <div class="spark-grid">
                  <div class="spark-card">
                    <div class="spark-head">
                      <span class="spark-title">3D VELOCITY PROFILE</span>
                      <span class="spark-peak">PEAK ${r.peakSpd.toFixed(1)} m/s</span>
                    </div>
                    ${buildSparklineSvg(spds, "#38e2ff", "m/s")}
                  </div>
                  <div class="spark-card">
                    <div class="spark-head">
                      <span class="spark-title">ALTITUDE ABOVE FLAGBASE</span>
                      <span class="spark-peak" style="color:var(--gold-2)">MAX +${r.peakAlt.toFixed(1)} m</span>
                    </div>
                    ${buildSparklineSvg(alts, "#ffbe3b", "m")}
                  </div>
                </div>
                <div class="detail-summary">
                  <div class="detail-stats">
                    <div class="ds-box"><div class="ds-k">3D PATH</div><div class="ds-v">${r.dist.toFixed(1)} m</div></div>
                    <div class="ds-box"><div class="ds-k">DIRECT LINE</div><div class="ds-v">${r.arenaDirect.toFixed(1)} m</div></div>
                    <div class="ds-box"><div class="ds-k">MAX FLANK</div><div class="ds-v">${r.maxLat.toFixed(1)} m</div></div>
                  </div>
                  ${crossHtml}
                  <div class="detail-actions">
                    <button class="btn btn-gold btn-sm" data-spotlight="${rowKey}" type="button">Spotlight in 3D Replay ↑</button>
                    <button class="btn btn-ghost btn-sm" data-close-detail="1" type="button">Close</button>
                  </div>
                </div>
              </div>
            </td>
          </tr>
        `);
      }
    }

    tbody.innerHTML = html.join("");

    // Bind row clicks
    $$(".ledger-row", tbody).forEach((tr) => {
      tr.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        const k = tr.dataset.key;
        state.expandedKey = state.expandedKey === k ? null : k;
        renderLedger();
      });
    });

    $$("[data-spotlight]", tbody).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const [aid, rkStr] = btn.dataset.spotlight.split(":");
        jumpToReplay(aid, Number(rkStr));
      });
    });

    $$("[data-jump]", tbody).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const [aid, rkStr] = btn.dataset.jump.split(":");
        state.ledgerScope = aid;
        state.expandedKey = `${aid}:${rkStr}`;
        syncLedgerScopeTabs();
        renderLedger();
      });
    });

    $$("[data-close-detail]", tbody).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.expandedKey = null;
        renderLedger();
      });
    });
  }

  function jumpToReplay(arenaId, rank) {
    const idx = state.data.arenas.findIndex((a) => a.id === arenaId);
    if (idx === -1) return;
    if (idx !== state.arenaIdx) {
      selectArena(idx, true);
    }
    setFocusedRank(rank);
    const run = state.data.arenas[idx].runs.find((r) => r.rank === rank);
    state.clock = run ? Math.max(0, run.dur * 0.65) : 0;
    state.playing = true;
    syncPlayButton();
    updateLiveHud();
    renderRaceCanvas();
    $("#observatory").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function syncLedgerScopeTabs() {
    $$(".scope-btn", $("#ledgerScopeTabs")).forEach((b) => {
      b.classList.toggle("active", b.dataset.scope === state.ledgerScope);
    });
  }

  // ==================== CROSS-ARENA IRONMEN ====================
  function renderIronmenSection() {
    const triples = state.data.multiPlayers.filter((p) => p.count === 3);
    const duals = state.data.multiPlayers.filter((p) => p.count === 2);

    $("#ironmenGrid").innerHTML = triples
      .map(
        (p) => `
        <article class="iron-card">
          <div class="iron-head">
            <div class="iron-name">${esc(p.player)}</div>
            <span class="iron-tag">3 / 3 ARENAS</span>
          </div>
          <div class="iron-runs">
            ${p.entries
              .map(
                (e) => `
                <button class="iron-run-row" data-jump-replay="${e.arena}:${e.rank}" type="button">
                  <span class="ir-map">${esc(e.shortName)}</span>
                  <span class="ir-rank">${fmtRank(e.rank)}</span>
                  <span class="ir-dur">${fmtTime(e.duration)}</span>
                </button>
              `
              )
              .join("")}
          </div>
        </article>
      `
      )
      .join("");

    $$("[data-jump-replay]", $("#ironmenGrid")).forEach((btn) => {
      btn.addEventListener("click", () => {
        const [aid, rk] = btn.dataset.jumpReplay.split(":");
        jumpToReplay(aid, Number(rk));
      });
    });

    $("#dualChips").innerHTML = duals
      .map(
        (p) => `
        <button class="dual-chip" data-filter-player="${esc(p.player)}" type="button">
          ${esc(p.player)}
          <span>${p.entries.map((e) => `${e.shortName.slice(0, 4)} #${e.rank}`).join(" · ")}</span>
        </button>
      `
      )
      .join("");

    $$("[data-filter-player]", $("#dualChips")).forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.filterPlayer;
        state.ledgerScope = "all";
        state.ledgerFilter = "all";
        state.ledgerSearch = name;
        $("#ledgerSearch").value = name;
        $("#searchClear").hidden = false;
        syncLedgerScopeTabs();
        $$(".qpill", $("#ledgerQuickFilters")).forEach((q) =>
          q.classList.toggle("active", q.dataset.filter === "all")
        );
        renderLedger();
        $("#ledger").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // ==================== 4K FILM STILLS ====================
  function renderFilmSection() {
    const ytBase = state.data.meta.youtubeUrl;
    $("#stillsGrid").innerHTML = state.data.arenas
      .map(
        (a) => `
        <article class="still-card">
          <div class="still-media">
            <img src="${a.image}" alt="${esc(a.map)} 4K visualization still" loading="lazy">
            <span class="still-chap">CHAPTER ${a.chapter}</span>
          </div>
          <div class="still-body">
            <div class="still-title">${esc(a.map)}</div>
            <p class="still-desc">${esc(a.summary)}</p>
            <div class="still-foot">
              <span style="color:var(--gold-2)">#1 ${esc(a.runs[0].player)} · ${fmtTime(a.runs[0].dur)}</span>
              <a href="${ytBase}?t=${a.chapterSec}" target="_blank" rel="noopener">Jump to ${a.chapter} ↗</a>
            </div>
          </div>
        </article>
      `
      )
      .join("");

    $("#playYoutubeBtn").addEventListener("click", () => {
      const facade = $("#videoFacade");
      const id = state.data.meta.youtubeId;
      facade.innerHTML = `<iframe class="video-iframe" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="50 Caps, One Race — 4K Visualization" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    });
  }

  // ==================== INTERACTIONS & ANIMATION LOOP ====================
  function bindControls() {
    // View mode buttons
    $$(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        $$(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
        canvasWrap.classList.toggle("mode-2d", state.view !== "3d");
        $("#canvasHint").textContent =
          state.view === "3d"
            ? "Drag to orbit 360° (above & below) · Right/Shift+Drag pan · Shift+Scroll zoom · Double-click reset"
            : "Shift+Scroll to zoom · Double-click to reset · Click any runner in the tower to spotlight";
        renderRaceCanvas();
      });
    });

    // Play / Pause / Restart / Reset Cam
    $("#btnPlay").addEventListener("click", () => {
      const maxT = getMaxClock(getActiveArena());
      if (!state.playing && state.clock >= maxT - 0.05) state.clock = 0;
      state.playing = !state.playing;
      syncPlayButton();
    });

    $("#btnRestart").addEventListener("click", () => {
      state.clock = 0;
      state.playing = true;
      syncPlayButton();
      updateLiveHud();
      renderRaceCanvas();
    });

    $("#btnResetCam").addEventListener("click", () => {
      state.yaw = -0.34;
      state.pitch = 0.42;
      state.zoom = 1.0;
      state.panX = 0;
      state.panY = 0;
      renderRaceCanvas();
    });

    $("#focusClear").addEventListener("click", () => setFocusedRank(null));

    // Speed pills
    $$("#speedGroup .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.speed = Number(btn.dataset.speed);
        $$("#speedGroup .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    // Trail mode pills
    $$("#trailGroup .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.trailMode = btn.dataset.trail;
        $$("#trailGroup .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderRaceCanvas();
      });
    });

    // Scrubber drag
    const track = $("#scrubberTrack");
    let scrubbing = false;
    const seekFromEvent = (clientX) => {
      const rect = track.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      state.clock = frac * getMaxClock(getActiveArena());
      updateLiveHud();
      renderRaceCanvas();
    };
    track.addEventListener("pointerdown", (e) => {
      scrubbing = true;
      state.playing = false;
      syncPlayButton();
      track.setPointerCapture(e.pointerId);
      seekFromEvent(e.clientX);
    });
    track.addEventListener("pointermove", (e) => {
      if (scrubbing) seekFromEvent(e.clientX);
    });
    track.addEventListener("pointerup", () => { scrubbing = false; });

    // 3D Canvas Orbit Drag + Pan + Zoom
    canvasWrap.addEventListener("contextmenu", (e) => {
      if (state.view === "3d") e.preventDefault();
    });
    canvasWrap.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".focus-hud")) return;
      if (state.view !== "3d") return;
      state.dragging = true;
      state.dragMode = e.button === 2 || e.button === 1 || e.shiftKey ? "pan" : "orbit";
      state.lastPtr = { x: e.clientX, y: e.clientY };
      canvasWrap.classList.add("dragging");
      canvasWrap.setPointerCapture(e.pointerId);
    });
    canvasWrap.addEventListener("pointermove", (e) => {
      if (!state.dragging || !state.lastPtr) return;
      const dx = e.clientX - state.lastPtr.x;
      const dy = e.clientY - state.lastPtr.y;
      state.lastPtr = { x: e.clientX, y: e.clientY };
      if (state.dragMode === "pan") {
        state.panX += dx;
        state.panY += dy;
      } else {
        state.yaw -= dx * 0.0075;
        state.pitch = Math.max(-1.55, Math.min(1.55, state.pitch + dy * 0.0065));
      }
      renderRaceCanvas();
    });
    canvasWrap.addEventListener("pointerup", () => {
      state.dragging = false;
      canvasWrap.classList.remove("dragging");
    });
    canvasWrap.addEventListener("pointercancel", () => {
      state.dragging = false;
      canvasWrap.classList.remove("dragging");
    });
    canvasWrap.addEventListener("dblclick", () => {
      state.yaw = -0.34;
      state.pitch = 0.42;
      state.zoom = 1.0;
      state.panX = 0;
      state.panY = 0;
      renderRaceCanvas();
    });
    canvasWrap.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
        // Only zoom if pointer is over canvas and user uses pinch or shift/alt or deliberate wheel
        if (e.shiftKey || e.ctrlKey) {
          e.preventDefault();
          state.zoom = Math.max(0.55, Math.min(3.0, state.zoom - e.deltaY * 0.0015));
          renderRaceCanvas();
        }
      },
      { passive: false }
    );

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "Space" && document.activeElement === document.body) {
        e.preventDefault();
        $("#btnPlay").click();
      } else if (e.key === "r" || e.key === "R") {
        $("#btnRestart").click();
      }
    });

    // Ledger Scope Tabs
    $$(".scope-btn", $("#ledgerScopeTabs")).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.ledgerScope = btn.dataset.scope;
        state.expandedKey = null;
        syncLedgerScopeTabs();
        renderLedger();
      });
    });

    // Ledger Quick Filters
    $$(".qpill", $("#ledgerQuickFilters")).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.ledgerFilter = btn.dataset.filter;
        $$(".qpill", $("#ledgerQuickFilters")).forEach((b) => b.classList.toggle("active", b === btn));
        renderLedger();
      });
    });

    // Ledger Search
    const searchInput = $("#ledgerSearch");
    const searchClear = $("#searchClear");
    searchInput.addEventListener("input", () => {
      state.ledgerSearch = searchInput.value;
      searchClear.hidden = !state.ledgerSearch;
      renderLedger();
    });
    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      state.ledgerSearch = "";
      searchClear.hidden = true;
      renderLedger();
    });

    // Ledger Column Sorting
    $$("th.sortable", $("#ledgerTable")).forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.dataset.sort;
        if (state.sortKey === k) {
          state.sortDir *= -1;
        } else {
          state.sortKey = k;
          state.sortDir = k === "avgSpd" || k === "peakSpd" || k === "peakAlt" || k === "eff" ? -1 : 1;
        }
        $$("th.sortable", $("#ledgerTable")).forEach((h) => {
          const active = h.dataset.sort === state.sortKey;
          h.classList.toggle("active-sort", active);
          const ic = $(".sort-ic", h);
          if (ic) ic.textContent = active ? (state.sortDir === 1 ? "▲" : "▼") : "";
        });
        renderLedger();
      });
    });

    // Observe hero visibility to save GPU/CPU when scrolled past
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          state.heroVisible = entries[0].isIntersecting;
        },
        { threshold: 0.05 }
      );
      obs.observe($(".hero"));
    }

    // Copy Server IP buttons
    $$("[data-copy-ip]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ip = btn.dataset.copyIp;
        try {
          await navigator.clipboard.writeText(ip);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = ip;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        const label = btn.querySelector("[data-copy-label]") || btn;
        const prev = label.textContent;
        label.textContent = "Copied ✓";
        btn.classList.add("is-copied");
        clearTimeout(btn._copyT);
        btn._copyT = setTimeout(() => {
          label.textContent = prev;
          btn.classList.remove("is-copied");
        }, 1800);
      });
    });

    window.addEventListener("resize", () => {
      resizeHeroCanvas();
      resizeRaceCanvas();
      renderRaceCanvas();
    });
  }

  let lastFrame = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (state.data) {
      renderHeroAmbient(dt);
      if (state.playing) {
        const arena = getActiveArena();
        const maxT = getMaxClock(arena);
        state.clock += dt * state.speed;
        if (state.clock > maxT) {
          state.clock = 0; // loop seamlessly
        }
        updateLiveHud();
        renderRaceCanvas();
      }
    }
    requestAnimationFrame(tick);
  }

  // ==================== BOOT ====================
  async function init() {
    try {
      const res = await fetch("data/race-data.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();

      // Build cross-arena lookup & flat 150-run array
      for (const a of state.data.arenas) {
        for (const r of a.runs) {
          const key = r.player.toLowerCase();
          if (!state.playerAppearances.has(key)) state.playerAppearances.set(key, []);
          state.playerAppearances.get(key).push({
            arena: a.id,
            shortName: a.shortName,
            map: a.map,
            rank: r.rank,
            duration: r.dur,
          });
          state.allRunsFlat.push({
            ...r,
            arenaId: a.id,
            arenaMap: a.map,
            arenaShort: a.shortName,
            arenaDir: a.direction,
            arenaFastest: a.stats.fastest,
            arenaDirect: a.directDist,
          });
        }
      }

      $("#heroStatCaps").textContent = state.data.meta.totalCaps;
      $("#heroStatPlayers").textContent = state.data.meta.uniquePlayers;

      resizeHeroCanvas();
      resizeRaceCanvas();
      bindControls();
      selectArena(0);
      renderLedger();
      renderIronmenSection();
      renderFilmSection();
      requestAnimationFrame(tick);
    } catch (err) {
      console.error("Failed to load telemetry data:", err);
      $("#canvasWrap").innerHTML = `<div style="display:grid;place-items:center;height:100%;color:var(--muted);padding:24px;text-align:center">Failed to load race telemetry dataset. Please open via HTTP server or GitHub Pages.</div>`;
    }
  }

  init();
})();
