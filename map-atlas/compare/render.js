/* Map Comparison Lab — draws two maps with one shared camera (WebGL2 for 3D, canvas for the plan). */
(() => {
  "use strict";
  const { clamp, toView, hasTeamSpawns } = globalThis.CompareCore;

  const SIDE = { a: { hex: "#f4b740", rgb: [0.957, 0.718, 0.251] }, b: { hex: "#52d3ff", rgb: [0.322, 0.827, 1] } };
  const TEAM = { 0: "#ef4840", 1: "#408cf5" };
  const MONO = '"JetBrains Mono", Consolas, monospace';
  const DISPLAY = '"Chakra Petch", "Segoe UI", sans-serif';
  const FOV = (38 * Math.PI) / 180;

  // ---------- mesh file (.m3d.gz, format written by the toolkits' map atlas) ----------
  async function loadMesh(url) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    let buf = await resp.arrayBuffer();
    const head = new Uint8Array(buf, 0, 2);
    if (head[0] === 0x1f && head[1] === 0x8b) {
      if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot unpack the 3D data");
      buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    }
    const dv = new DataView(buf);
    if (dv.getUint32(0, false) !== 0x55544d33) throw new Error("Not a UTM3 mesh"); // "UTM3"
    const wide = dv.getUint32(4, true) === 2;
    const b = [8, 12, 16, 20, 24, 28].map((o) => dv.getFloat32(o, true));
    const [nVerts, nTris, floor, wall] = [32, 36, 40, 44].map((o) => dv.getUint32(o, true));
    const q = new Uint16Array(buf, 52, nVerts * 3);
    const at = 52 + nVerts * 6;
    const idx = wide ? new Uint32Array(buf.slice(at, at + nTris * 12)) : new Uint16Array(buf.slice(at, at + nTris * 6));
    return { b, q, idx, wide, floor, wall, tris: nTris };
  }

  // ---------- WebGL ----------
  const VS = `#version 300 es
    in vec3 aQ;
    uniform vec3 uMin, uSize, uC;
    uniform vec2 uRot;
    uniform float uK;
    uniform mat4 uVp;
    out vec3 vP;
    out float vZ;
    void main() {
      vec3 p = uMin + aQ * uSize;
      vec3 d = (p - uC) * uK;
      vP = vec3(d.x * uRot.x - d.y * uRot.y, d.z, d.x * uRot.y + d.y * uRot.x);
      vZ = p.z;
      gl_Position = uVp * vec4(vP, 1.0);
    }`;
  const FS = `#version 300 es
    precision highp float;
    in vec3 vP;
    in float vZ;
    uniform vec3 uCam, uTint;
    uniform vec2 uCut, uElev;
    uniform int uPart, uByHeight;
    out vec4 o;
    vec3 pal(float t) {
      t = clamp(t, 0.0, 1.0);
      vec3 c0 = vec3(.10,.24,.42), c1 = vec3(.14,.48,.62), c2 = vec3(.32,.76,.84), c3 = vec3(.97,.79,.34);
      return t < .38 ? mix(c0,c1,t/.38) : t < .75 ? mix(c1,c2,(t-.38)/.37) : mix(c2,c3,(t-.75)/.25);
    }
    void main() {
      if (vZ < uCut.x || vZ > uCut.y) discard;
      vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
      vec3 V = normalize(uCam - vP);
      if (dot(N, V) < 0.0) N = -N;
      float t = (vZ - uElev.x) / max(uElev.y, 1.0);
      vec3 floorC = uByHeight == 1 ? pal(t) : uTint * mix(.42, 1.0, clamp(t, 0.0, 1.0));
      vec3 wallC = uByHeight == 1 ? mix(vec3(.15,.22,.33), vec3(.36,.48,.64), clamp(t,0.,1.)) : mix(uTint, vec3(.30,.36,.46), .62) * .8;
      vec3 base = uPart == 0 ? floorC : wallC;
      float key = max(dot(N, normalize(vec3(.55,.82,.42))), 0.0);
      float fill = max(dot(N, normalize(vec3(-.68,.35,-.52))), 0.0);
      float rim = pow(1.0 - abs(dot(N, V)), 2.4);
      vec3 c = base * (vec3(.44,.47,.52) + vec3(.6,.58,.54) * key + vec3(.16,.22,.28) * fill) + (uByHeight == 1 ? vec3(.3,.8,1.) : uTint) * rim * .12;
      o = vec4(c, 1.0);
    }`;

  function createGl() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    let prog, u;
    const meshes = { a: null, b: null };
    const init = () => {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(prog, 0, "aQ");
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      u = {};
      for (const n of ["uMin", "uSize", "uC", "uRot", "uK", "uVp", "uCam", "uTint", "uCut", "uElev", "uPart", "uByHeight"]) u[n] = gl.getUniformLocation(prog, n);
    };
    try { init(); } catch (e) { console.warn("Compare 3D unavailable:", e); return null; }

    const upload = (side, mesh) => {
      const old = meshes[side];
      if (old && !gl.isContextLost()) { gl.deleteBuffer(old.vb); gl.deleteBuffer(old.ib); gl.deleteVertexArray(old.vao); }
      if (!mesh) { meshes[side] = null; return; }
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.q, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      meshes[side] = { ...mesh, vao, vb, ib };
    };

    const draw = (side, w, h, cam, s, cut, elev, byHeight) => {
      const m = meshes[side];
      if (!m || gl.isContextLost()) return null;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE); // back faces off: looking into rooms from outside
      gl.cullFace(gl.BACK);
      gl.useProgram(prog);
      const b = m.b, f = s.frame;
      gl.uniform3f(u.uMin, b[0], b[1], b[2]);
      gl.uniform3f(u.uSize, b[3] - b[0], b[4] - b[1], b[5] - b[2]);
      gl.uniform3f(u.uC, f.c[0], f.c[1], f.c[2]);
      gl.uniform2f(u.uRot, Math.cos(f.rot), Math.sin(f.rot));
      gl.uniform1f(u.uK, f.k);
      gl.uniformMatrix4fv(u.uVp, false, cam.vp);
      gl.uniform3fv(u.uCam, cam.eye);
      gl.uniform3fv(u.uTint, SIDE[side].rgb);
      gl.uniform2f(u.uCut, cut[0], cut[1]);
      gl.uniform2f(u.uElev, elev[0], elev[1]);
      gl.uniform1i(u.uByHeight, byHeight ? 1 : 0);
      gl.bindVertexArray(m.vao);
      const type = m.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, size = m.wide ? 4 : 2;
      gl.uniform1i(u.uPart, 0);
      if (m.floor) gl.drawElements(gl.TRIANGLES, m.floor * 3, type, 0);
      gl.uniform1i(u.uPart, 1);
      if (m.wall) gl.drawElements(gl.TRIANGLES, m.wall * 3, type, m.floor * 3 * size);
      gl.bindVertexArray(null);
      return canvas;
    };
    return { canvas, gl, upload, draw, restore: () => { meshes.a = meshes.b = null; init(); }, has: (s) => !!meshes[s] };
  }

  // ---------- camera ----------
  function makeCamera(st, W, H, ty) {
    const a = W / H, yaw = (st.yaw * Math.PI) / 180, pitch = (Math.min(st.pitch, 89.5) * Math.PI) / 180;
    const dist = 1.12 / Math.tan(FOV / 2) / Math.min(a, 1.5) / st.zoom;
    const T = [st.px, ty, st.py];
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const z = [sy * cp, sp, cy * cp];            // towards the viewer
    const x = [cy, 0, -sy];
    const y = [-sy * sp, cp, -cy * sp];
    const eye = [0, 1, 2].map((i) => T[i] + z[i] * dist);
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const near = Math.max(0.002, dist * 0.04), far = dist + 6, f = 1 / Math.tan(FOV / 2), nf = 1 / (near - far);
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
    const P = [f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
    const vp = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) vp[c * 4 + r] = P[r] * V[c * 4] + P[4 + r] * V[c * 4 + 1] + P[8 + r] * V[c * 4 + 2] + P[12 + r] * V[c * 4 + 3];
    const clip = (v) => [0, 1, 3].map((r) => vp[r] * v[0] + vp[4 + r] * v[1] + vp[8 + r] * v[2] + vp[12 + r]);
    const scr = (c) => [(c[0] / c[2] * 0.5 + 0.5) * W, (0.5 - c[1] / c[2] * 0.5) * H];
    return {
      vp, eye,
      point: (v) => { const c = clip(v); return c[2] > near ? scr(c) : null; },
      line: (p, q) => {
        let c = clip(p), d = clip(q);
        if (c[2] < near && d[2] < near) return null;
        const cut = (i, o) => { const t = (near - i[2]) / (o[2] - i[2]); return i.map((v, k) => v + (o[k] - v) * t); };
        if (c[2] < near) c = cut(c, d); else if (d[2] < near) d = cut(d, c);
        return [scr(c), scr(d)];
      },
    };
  }

  function makePlan(st, W, H) {
    const S = 0.94 * Math.min(W / 2, H * 0.675) * st.zoom;
    const yaw = (st.yaw * Math.PI) / 180, c = Math.cos(yaw), s = Math.sin(yaw);
    const point = (v) => {
      const x = (v[0] - st.px) * S, y = (v[2] - st.py) * S;
      return [W / 2 + x * c - y * s, H / 2 + x * s + y * c];
    };
    return { S, yaw, point, line: (p, q) => [point(p), point(q)] };
  }

  // ---------- plan paths ----------
  const BINS = 14;
  const STOPS = [[0, 26, 61, 107], [0.38, 36, 122, 158], [0.75, 82, 194, 214], [1, 247, 201, 87]];
  function heightColour(t) {
    t = clamp(t, 0, 1);
    const i = t <= 0.38 ? 0 : t <= 0.75 ? 1 : 2;
    const [t0, ...a] = STOPS[i], [t1, ...b] = STOPS[i + 1];
    const f = (t - t0) / (t1 - t0);
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
  }
  const sideColour = (side, t) => `rgb(${SIDE[side].rgb.map((v) => Math.round(v * 255 * (0.38 + 0.62 * clamp(t, 0, 1)))).join(",")})`;

  function planPaths(s, cut) {
    const key = cut.join();
    if (s.planKey === key) return s.planCache;
    const { zmin, zmax } = s.hs, span = Math.max(1, zmax - zmin);
    const bins = Array.from({ length: BINS }, () => null);
    const trace = (path, pts) => {
      pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
      path.closePath();
    };
    for (const [pts, z] of s.det.floors) {
      if (z < cut[0] || z > cut[1]) continue;
      const i = Math.min(BINS - 1, Math.floor(((z - zmin) / span) * BINS));
      trace((bins[i] ||= new Path2D()), pts);
    }
    const rings = new Path2D();
    for (const lv of s.det.levels) if (lv.z1 >= cut[0] && lv.z0 <= cut[1]) for (const r of lv.rings) if (r.length > 2) trace(rings, r);
    s.planKey = key;
    return (s.planCache = { bins, rings });
  }

  // ---------- markers ----------
  const LAYER_OF = {
    weapon: "w", health: "h", armor: "a", powerup: "p", spawn: "s", start: "s",
    flag: "o", core: "o", goal: "o", node: "o", bomb: "o", controlpoint: "o", objective: "o", orb: "o", exit: "o",
  };
  const MARK = { weapon: "#ffbe3b", health: "#5fe08c", armor: "#7fb2ff", powerup: "#ec5cdc", spawn: "#e8eefb", start: "#e8eefb" };

  function glyph(ctx, cat, x, y, r) {
    ctx.beginPath();
    if (cat === "weapon") ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else if (cat === "powerup") { ctx.moveTo(x, y - r * 1.25); ctx.lineTo(x + r * 1.25, y); ctx.lineTo(x, y + r * 1.25); ctx.lineTo(x - r * 1.25, y); ctx.closePath(); }
    else if (cat === "armor") { ctx.moveTo(x, y + r * 1.1); ctx.lineTo(x + r * 1.1, y - r * 0.8); ctx.lineTo(x - r * 1.1, y - r * 0.8); ctx.closePath(); }
    else if (cat === "health") {
      const a = r * 1.1, b = r * 0.42;
      [[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]].forEach((p, i) => (i ? ctx.lineTo(x + p[0], y + p[1]) : ctx.moveTo(x + p[0], y + p[1])));
      ctx.closePath();
    } else ctx.arc(x, y, r, 0, Math.PI * 2);
  }

  function drawMarks(ctx, side, s, proj, st, cut, overlay, u) {
    const teams = (s.teamSpawns ??= hasTeamSpawns(s.det));
    for (const t of s.det.things) {
      const l = LAYER_OF[t.c];
      if (!l || !st.show.includes(l) || t.z < cut[0] || t.z > cut[1]) continue;
      const p = proj.point(toView(s.frame, t.x, t.y, t.z));
      if (!p) continue;
      const big = l === "o", r = (big ? 5.5 : t.c === "spawn" || t.c === "start" ? 2.7 : 3.6) * u;
      ctx.fillStyle = (big || (l === "s" && teams)) && TEAM[t.tm] ? TEAM[t.tm] : MARK[t.c] || "#3ee6a8";
      glyph(ctx, t.c, p[0], p[1], r);
      ctx.lineWidth = (overlay ? 4.4 : 2.6) * u;
      ctx.strokeStyle = "#05070c";
      ctx.stroke();
      if (overlay) { ctx.lineWidth = 2 * u; ctx.strokeStyle = SIDE[side].hex; ctx.stroke(); }
      ctx.fill();
    }
  }

  function drawRoute(ctx, side, s, proj, u) {
    const pts = s.walk?.base?.pts;
    if (!pts) return;
    const lift = 0.5 * s.upm;
    const v = pts.map((p) => toView(s.frame, p[0], p[1], p[2] + lift));
    ctx.beginPath();
    for (let i = 1; i < v.length; i++) {
      const l = proj.line(v[i - 1], v[i]);
      if (l) { ctx.moveTo(l[0][0], l[0][1]); ctx.lineTo(l[1][0], l[1][1]); }
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(5,7,12,.85)"; ctx.lineWidth = 5 * u; ctx.stroke();
    ctx.strokeStyle = SIDE[side].hex; ctx.lineWidth = 2.2 * u; ctx.stroke();
  }

  function niceStep(m) {
    const p = 10 ** Math.floor(Math.log10(m));
    return p * (m / p >= 5 ? 5 : m / p >= 2 ? 2 : 1);
  }
  function drawGrid(ctx, s, proj, st, u) {
    const perM = s.upm * s.frame.k, stepM = niceStep(0.5 / perM / Math.max(1, st.zoom * 0.75));
    const g = stepM * perM, y = (s.hs.zmin - s.frame.c[2]) * s.frame.k - 0.003;
    const ext = clamp(1.5 / Math.max(1, st.zoom * 0.6), 0.1, 1.5), N = Math.min(40, Math.ceil(ext / g));
    const ox = Math.round(st.px / g), oz = Math.round(st.py / g);
    ctx.beginPath();
    for (let i = -N; i <= N; i++) {
      for (const [p, q] of [
        [[(ox + i) * g, y, (oz - N) * g], [(ox + i) * g, y, (oz + N) * g]],
        [[(ox - N) * g, y, (oz + i) * g], [(ox + N) * g, y, (oz + i) * g]],
      ]) {
        const l = proj.line(p, q);
        if (l) { ctx.moveTo(l[0][0], l[0][1]); ctx.lineTo(l[1][0], l[1][1]); }
      }
    }
    ctx.strokeStyle = "rgba(82,211,255,.11)"; ctx.lineWidth = u; ctx.stroke();
    return stepM;
  }

  // ---------- stage ----------
  function createStage() {
    const glr = createGl();
    const layer = document.createElement("canvas");

    function layerFor(side, s, W, H, dpr, st, range, overlay, use3d) {
      layer.width = Math.round(W * dpr); layer.height = Math.round(H * dpr);
      const c = layer.getContext("2d");
      const cut = cutOf(s, st);
      const scaleZ = overlay ? Math.max(1, s.hs.zmax - s.hs.zmin) : range * s.upm;
      const proj = use3d ? makeCamera(st, W, H, st.ty) : makePlan(st, W, H);
      if (use3d) {
        const img = glr.draw(side, layer.width, layer.height, proj, s, cut, [s.hs.zmin, scaleZ], !overlay);
        if (img) c.drawImage(img, 0, 0);
      } else {
        const { bins, rings } = planPaths(s, cut), f = s.frame;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.translate(W / 2, H / 2); c.rotate(proj.yaw); c.scale(proj.S, proj.S); c.translate(-st.px, -st.py);
        c.rotate(f.rot); c.scale(f.k, f.k); c.translate(-f.c[0], -f.c[1]);
        const px = 1 / (proj.S * f.k), span = Math.max(1, s.hs.zmax - s.hs.zmin);
        bins.forEach((p, i) => {
          if (!p) return;
          const t = (i + 0.5) / BINS;
          c.fillStyle = c.strokeStyle = overlay ? sideColour(side, t) : heightColour((t * span) / scaleZ);
          c.lineWidth = 0.7 * px;
          c.fill(p); c.stroke(p);
        });
        c.strokeStyle = overlay ? SIDE[side].hex : "rgba(226,234,245,.85)";
        c.lineWidth = 1.2 * px; c.lineJoin = "round"; c.stroke(rings);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const u = clamp(Math.sqrt(W * H) / 620, 0.8, 1.7);
      if (st.show.includes("r")) drawRoute(c, side, s, proj, u);
      drawMarks(c, side, s, proj, st, cut, overlay, u);
      return { proj, layer };
    }

    function label(ctx, side, s, x, y, u, maxW) {
      ctx.textBaseline = "top";
      ctx.fillStyle = SIDE[side].hex;
      ctx.fillRect(x, y, 22 * u, 22 * u);
      ctx.fillStyle = "#05070c"; ctx.font = `700 ${15 * u}px ${DISPLAY}`; ctx.textAlign = "center";
      ctx.fillText(side.toUpperCase(), x + 11 * u, y + 3.5 * u);
      ctx.textAlign = "left"; ctx.fillStyle = "#eef1f7"; ctx.font = `700 ${17 * u}px ${DISPLAY}`;
      ctx.shadowColor = "#05070c"; ctx.shadowBlur = 6 * u;
      ctx.fillText(s.cat.name, x + 30 * u, y + 2 * u, maxW - 30 * u);
      ctx.fillStyle = "#a1acc2"; ctx.font = `500 ${11 * u}px ${MONO}`;
      ctx.fillText(`${s.eraInfo.label} · ${s.eraInfo.year}`, x + 30 * u, y + 23 * u, maxW - 30 * u);
      ctx.shadowBlur = 0;
    }

    function draw(ctx, W, H, dpr, st, sides) {
      const overlay = st.mode === "overlay";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#070b14"; ctx.fillRect(0, 0, W, H);
      const u = clamp(W / 1100, 0.82, 1.5);
      const stack = !overlay && W < 620;
      const panes = overlay ? [["ab", 0, 0, W, H]] : stack ? [["a", 0, 0, W, H / 2], ["b", 0, H / 2, W, H / 2]] : [["a", 0, 0, W / 2, H], ["b", W / 2, 0, W / 2, H]];
      const range = Math.max(...["a", "b"].map((k) => sides[k]?.hs.spanM || 0), 1);
      for (const [who, x, y, w, h] of panes) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y);
        const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.7);
        g.addColorStop(0, "#101a2b"); g.addColorStop(1, "#070b14");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const list = [...who].filter((k) => sides[k]);
        // Both layers and their grid must use one projection, even while a mesh loads.
        const pane3d = st.view === "3d" && glr && list.every(k => glr.has(k));
        const mids = list.map((k) => ((sides[k].hs.zmin + sides[k].hs.zmax) / 2 - sides[k].frame.c[2]) * sides[k].frame.k);
        const pst = { ...st, ty: mids.length ? mids.reduce((p, q) => p + q, 0) / mids.length : 0 };
        let step = null;
        list.forEach((k, i) => {
          const t = st.op / 100, alpha = !overlay ? 1 : k === "a" ? Math.min(1, 2 * (1 - t)) : t;
          const s = sides[k];
          if (!i) {
            const proj = pane3d ? makeCamera(pst, w, h, pst.ty) : makePlan(pst, w, h);
            step = drawGrid(ctx, s, proj, pst, u);
          }
          if (alpha <= 0) return;
          const r = layerFor(k, s, w, h, dpr, pst, range, overlay, pane3d);
          ctx.globalAlpha = alpha;
          ctx.drawImage(r.layer, 0, 0, w, h);
          ctx.globalAlpha = 1;
        });
        list.forEach((k, i) => label(ctx, k, sides[k], 14 * u, 14 * u + i * 44 * u, u, w - 28 * u));
        if (step) {
          ctx.textBaseline = "bottom"; ctx.textAlign = "right"; ctx.font = `500 ${11 * u}px ${MONO}`; ctx.fillStyle = "#a1acc2";
          ctx.fillText(`${overlay && sides.b && Math.abs(st.sizeB - 1) > 0.001 ? "grid (A) " : "grid "}${step >= 1 ? step : step.toFixed(1)} m`, w - 12 * u, h - 10 * u);
        }
        ctx.restore();
      }
      if (!overlay) {
        ctx.fillStyle = "rgba(255,255,255,.15)";
        if (stack) ctx.fillRect(0, H / 2 - 0.5, W, 1); else ctx.fillRect(W / 2 - 0.5, 0, 1, H);
        // shared height key
        const kw = 92 * u, kx = 14 * u, ky = (stack ? H / 2 : H) - 20 * u;
        const grad = ctx.createLinearGradient(kx, 0, kx + kw, 0);
        for (const [t, ...c] of STOPS) grad.addColorStop(t, `rgb(${c.join(",")})`);
        ctx.fillStyle = grad; ctx.fillRect(kx, ky, kw, 6 * u);
        ctx.fillStyle = "#a1acc2"; ctx.font = `500 ${11 * u}px ${MONO}`; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
        ctx.fillText(`floor height 0–${Math.round(range)} m`, kx, ky - 3 * u);
      }
    }

    return { gl: glr, draw };
  }

  /* Height window in the map's own units. The ends stay open so walls and roofs are only cut when asked. */
  function cutOf(s, st) {
    const span = s.hs.zmax - s.hs.zmin, pad = 0.15 * s.upm;
    return [st.lo <= 0 ? -1e9 : s.hs.zmin + (span * st.lo) / 100 - pad, st.hi >= 100 ? 1e9 : s.hs.zmin + (span * st.hi) / 100 + pad];
  }

  /* Footprint comparison on a raster: best quarter turn, and the overlap at the current alignment. */
  function footprint(s, frame, size = 128) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.translate(size / 2, size / 2); x.scale(size / 2, size / 2);
    x.rotate(frame.rot); x.scale(frame.k, frame.k); x.translate(-frame.c[0], -frame.c[1]);
    x.fillStyle = "#fff";
    for (const p of planPaths(s, [-1e9, 1e9]).bins) if (p) x.fill(p);
    const d = x.getImageData(0, 0, size, size).data, out = new Uint8Array(size * size);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    return out;
  }
  function overlap(p, q) {
    let both = 0, any = 0;
    for (let i = 0; i < p.length; i++) { both += p[i] & q[i]; any += p[i] | q[i]; }
    return any ? both / any : 0;
  }

  globalThis.CompareRender = { createStage, loadMesh, cutOf, footprint, overlap, SIDE, MONO, DISPLAY };
})();
