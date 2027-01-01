/* Map Comparison Lab — page logic: pickers, shared camera, measurements, image export and links. */
(() => {
  "use strict";
  const C = globalThis.CompareCore, R = globalThis.CompareRender;
  const { ERAS, DEFAULTS, NUM, clamp, wrapDeg } = C;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const int = (n) => Math.round(n).toLocaleString("en-US");
  const metres = (n) => (n < 10 ? n.toFixed(1) : int(n));
  const ROOT = "../";

  const canvas = $("#view"), ctx = canvas.getContext("2d");
  const stage = R.createStage();
  const byRef = new Map();           // "ut99:ctf-face" -> catalog entry
  const list = [];                   // all maps in era order
  const details = new Map();         // ref -> Promise(det)
  const sides = { a: null, b: null };
  const wanted = { a: 0, b: 0 };
  let st = C.parseState(location.search);
  let quarter = 0, frames = null;
  let drawQueued = false, urlTimer = 0, pairFailed = false;

  // ---------- status ----------
  const say = (msg, bad = false) => { const el = $("#status"); el.textContent = msg; el.classList.toggle("is-bad", bad); };
  const note = (msg) => { const el = $("#stageNote"); el.hidden = !msg; el.textContent = msg || ""; };

  // ---------- data ----------
  const getJson = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  };
  function detail(ref) {
    if (!details.has(ref)) {
      const { era, id } = C.parseRef(ref);
      const p = getJson(`${ROOT}${era}/data/maps/${encodeURIComponent(id)}.json`);
      p.catch(() => details.delete(ref));
      details.set(ref, p);
    }
    return details.get(ref);
  }

  async function loadSide(k) {
    const ref = st[k], turn = ++wanted[k], cat = byRef.get(ref), { era, id } = C.parseRef(ref), eraInfo = ERAS[era];
    sides[k] = null;
    stage.gl?.upload(k, null);
    const det = await detail(ref);
    if (turn !== wanted[k]) return false;
    const hs = C.heightStats(det, eraInfo.upm);
    if (!hs) throw new Error("no floor data");
    sides[k] = { ref, era, id, cat, det, eraInfo, upm: eraInfo.upm, hs, walk: C.walkStats(det, era), frame: null };
    if (stage.gl) loadMesh(k, turn);
    return true;
  }

  async function loadMesh(k, turn) {
    const s = sides[k];
    try {
      const mesh = await R.loadMesh(`${ROOT}${s.era}/data/m3d/${encodeURIComponent(s.id)}.m3d.gz`);
      if (turn !== wanted[k]) return;
      s.mesh = mesh;
      stage.gl.upload(k, mesh);
    } catch (e) {
      if (turn !== wanted[k]) return;
      console.warn("3D data:", s.ref, e);
      s.meshFailed = true;
      say(`The 3D model of ${s.cat.name} did not load. The floor plan is shown instead.`, true);
    }
    syncNote();
    queueDraw();
  }

  function syncNote() {
    if (pairFailed) return note("The map data did not load.");
    if (!sides.a || !sides.b) return note("Loading maps…");
    if (st.view !== "3d") return note("");
    if (!stage.gl) return note("3D needs WebGL 2. Showing the floor plan.");
    const waiting = ["a", "b"].filter((k) => !sides[k].mesh && !sides[k].meshFailed);
    note(waiting.length ? "Loading 3D models…" : "");
  }

  // ---------- alignment ----------
  function pickQuarter() {
    quarter = 0;
    if (st.align !== "auto" || (C.teamBases(sides.a.det) && C.teamBases(sides.b.det))) return;
    const score = [0, 1, 2, 3].map((q) => {
      const f = C.makeFrames(sides.a, sides.b, { align: "auto", scale: "match", rot: 0, quarter: q });
      return R.overlap(R.footprint(sides.a, f.a), R.footprint(sides.b, f.b));
    });
    const best = score.indexOf(Math.max(...score));
    if (score[best] > score[0] + 0.03) quarter = best; // stay with the original heading unless a turn is clearly better
  }
  function align() {
    frames = C.makeFrames(sides.a, sides.b, { align: st.align, scale: st.scale, rot: st.rot, quarter });
    sides.a.frame = frames.a;
    sides.b.frame = frames.b;
    const ov = R.overlap(R.footprint(sides.a, frames.a), R.footprint(sides.b, frames.b));
    const how = {
      bases: "Both team bases lie on one line.",
      footprint: `No pair of team bases, so the floor outlines are matched${quarter ? ` (B turned ${quarter * 90}°)` : ""}.`,
      centre: "Centre on centre, no turn.",
    }[frames.how];
    const size = Math.abs(frames.sizeB - 1) > 0.005 ? ` B is drawn at ${(frames.sizeB * 100).toFixed(0)}% of its size.` : "";
    $("#alignNote").textContent = `${how}${size} Outlines overlap ${Math.round(ov * 100)}%.`;
  }

  // ---------- drawing ----------
  function queueDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; drawNow(); });
  }
  const drawState = () => ({ ...st, sizeB: frames?.sizeB ?? 1 });
  function drawNow() {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!sides.a || !sides.b || !sides.a.frame || !sides.b.frame) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#070b14"; ctx.fillRect(0, 0, w, h);
      return;
    }
    stage.draw(ctx, W, H, dpr, drawState(), sides);
  }

  // ---------- link ----------
  const linkNow = () => `${location.origin}${location.pathname}${C.stateToQuery(st)}`;
  let lastSearch = location.search;
  function syncUrl(push = false) {
    clearTimeout(urlTimer);
    const write = () => {
      const url = `${location.pathname}${C.stateToQuery(st)}${location.hash}`;
      if (push) history.pushState(null, "", url); else history.replaceState(null, "", url);
      lastSearch = location.search;
    };
    if (push) write(); else urlTimer = setTimeout(write, 300);
  }

  // ---------- controls ----------
  const zoomToSlider = (z) => Math.round(Math.log2(z) * 100);
  const sliderToZoom = (v) => 2 ** (v / 100);
  const heightText = (pct) => {
    if (!sides.a || !sides.b) return `${pct}%`;
    const m = (s) => metres((s.hs.spanM * pct) / 100);
    return `${pct}% (A ${m(sides.a)} m, B ${m(sides.b)} m)`;
  };
  function syncControls() {
    for (const k of ["mode", "view", "scale"]) $$(`input[name="${k}"]`).forEach((i) => (i.checked = i.value === st[k]));
    $("#selAlign").value = st.align;
    const set = (id, v, text) => {
      const r = $(`#r${id}`);
      r.value = v;
      $(`#o${id}`).textContent = text;
      r.setAttribute("aria-valuetext", text);
    };
    set("Op", st.op, st.op === 0 ? "only A" : st.op === 100 ? "only B" : `${st.op}% B`);
    set("Yaw", Math.round(st.yaw ?? 0), `${Math.round(st.yaw ?? 0)}°`);
    set("Pitch", Math.round(st.pitch), `${Math.round(st.pitch)}°`);
    set("Zoom", zoomToSlider(st.zoom), `${st.zoom.toFixed(st.zoom < 10 ? 1 : 0)}×`);
    set("Hi", st.hi, st.hi >= 100 ? "off" : heightText(st.hi));
    set("Lo", st.lo, st.lo <= 0 ? "off" : heightText(st.lo));
    set("Rot", Math.round(st.rot), `${Math.round(st.rot)}°`);
    $$(".only-overlay").forEach((e) => (e.hidden = st.mode !== "overlay"));
    $$(".only-3d").forEach((e) => (e.hidden = st.view !== "3d"));
    $$("#layers button").forEach((b) => b.setAttribute("aria-pressed", String(st.show.includes(b.dataset.layer))));
  }

  /* One way in for every change, so sliders, keys, pointer and link always agree. */
  function update(patch) {
    const next = { ...st, ...patch };
    for (const k in NUM) if (k in patch && next[k] !== null) next[k] = C.round(k, clamp(k === "yaw" || k === "rot" ? wrapDeg(next[k]) : next[k], NUM[k][0], NUM[k][1]));
    if ("hi" in patch && next.hi <= next.lo) next.lo = next.hi - 1;
    if ("lo" in patch && next.lo >= next.hi) next.hi = next.lo + 1;
    st = next;
    if (sides.a && sides.b && ("align" in patch || "scale" in patch || "rot" in patch)) {
      if ("align" in patch) pickQuarter();
      align();
    }
    syncControls();
    syncNote();
    syncUrl();
    queueDraw();
  }
  const resetPatch = () => ({
    yaw: sides.a ? C.defaultYaw(sides.a) : null, pitch: DEFAULTS.pitch, zoom: 1, px: 0, py: 0, lo: 0, hi: 100, rot: 0, op: 50,
  });

  function moveView(dx, dy) { // screen pixels -> ground plane
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const pane = st.mode === "overlay" ? Math.min(W / 2, H * 0.675) : W < 620 ? Math.min(W / 2, H * 0.3375) : Math.min(W / 4, H * 0.675);
    const s = 1 / (pane * st.zoom), y = (st.yaw * Math.PI) / 180;
    const tilt = st.view === "3d" ? Math.max(0.35, Math.sin((st.pitch * Math.PI) / 180)) : 1;
    const x = -dx * s, z = (-dy * s) / tilt;
    update({ px: st.px + x * Math.cos(y) + z * Math.sin(y), py: st.py - x * Math.sin(y) + z * Math.cos(y) });
  }

  function bindStage() {
    const pts = new Map();
    let pinch = null;
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pinch = null;
      canvas.classList.add("is-drag");
      if (e.pointerType === "mouse") canvas.focus({ preventScroll: true });
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) {
        const [u, v] = [...pts.values()];
        const now = { d: Math.hypot(u.x - v.x, u.y - v.y), x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 };
        if (pinch && pinch.d > 0) {
          update({ zoom: st.zoom * (now.d / pinch.d) });
          moveView(now.x - pinch.x, now.y - pinch.y);
        }
        pinch = now;
      } else if (e.shiftKey || e.buttons & 6) moveView(dx, dy);
      else if (st.view === "plan") update({ yaw: st.yaw + dx * 0.4 });
      else update({ yaw: st.yaw - dx * 0.4, pitch: e.pointerType === "touch" ? st.pitch : st.pitch + dy * 0.35 });
    });
    const end = (e) => { pts.delete(e.pointerId); pinch = null; if (!pts.size) canvas.classList.remove("is-drag"); };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    // Plain scrolling belongs to the page until the view has the focus.
    canvas.addEventListener("wheel", (e) => {
      if (!e.ctrlKey && document.activeElement !== canvas) return;
      e.preventDefault();
      update({ zoom: st.zoom * Math.exp(-clamp(e.deltaY, -120, 120) * 0.0016) });
    }, { passive: false });
    canvas.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (arrows && e.shiftKey) moveView(-arrows[0] * 40, -arrows[1] * 40);
      else if (arrows) update({ yaw: st.yaw + arrows[0] * 5, ...(st.view === "3d" ? { pitch: st.pitch - arrows[1] * 4 } : {}) });
      else if (e.key === "+" || e.key === "=") update({ zoom: st.zoom * 1.15 });
      else if (e.key === "-" || e.key === "_") update({ zoom: st.zoom / 1.15 });
      else if (e.key === "[") update({ hi: st.hi - 4 });
      else if (e.key === "]") update({ hi: st.hi + 4 });
      else if (e.key === "0") update(resetPatch());
      else return;
      e.preventDefault();
    });
    new ResizeObserver(queueDraw).observe(canvas);
    if (stage.gl) {
      stage.gl.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); note("The 3D view was interrupted."); });
      stage.gl.canvas.addEventListener("webglcontextrestored", () => {
        stage.gl.restore();
        for (const k of ["a", "b"]) if (sides[k]?.mesh) stage.gl.upload(k, sides[k].mesh);
        syncNote();
        queueDraw();
      });
    }
  }

  function bindControls() {
    const LAYERS = [
      ["w", "Weapons", '<rect x="2" y="2" width="10" height="10" fill="#ffbe3b"/>'],
      ["h", "Health", '<path d="M5 1h4v4h4v4H9v4H5V9H1V5h4z" fill="#5fe08c"/>'],
      ["a", "Armour", '<path d="M1 2h12L7 13z" fill="#7fb2ff"/>'],
      ["p", "Power-ups", '<path d="M7 0l7 7-7 7-7-7z" fill="#ec5cdc"/>'],
      ["s", "Spawns", '<circle cx="7" cy="7" r="4" fill="#e8eefb"/>'],
      ["o", "Flags and objectives", '<circle cx="4.5" cy="7" r="4.5" fill="#ef4840"/><circle cx="9.5" cy="7" r="4.5" fill="#408cf5"/>'],
      ["r", "Base to base route", '<path d="M1 12L5 5l4 4 4-7" fill="none" stroke="#eef1f7" stroke-width="2"/>'],
    ];
    $("#layers").innerHTML = LAYERS.map(([k, t, g]) => `<button type="button" data-layer="${k}" aria-pressed="false"><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">${g}</svg>${t}</button>`).join("");
    $("#layers").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const l = b.dataset.layer;
      update({ show: [...C.LAYERS].filter((c) => (c === l ? !st.show.includes(l) : st.show.includes(c))).join("") });
    });
    $$(".seg input").forEach((i) => i.addEventListener("change", () => update({ [i.name]: i.value })));
    $$(".ctl input[type=range]").forEach((r) => r.addEventListener("input", () => {
      const v = Number(r.value);
      update({ [r.dataset.key]: r.dataset.key === "zoom" ? sliderToZoom(v) : v });
    }));
    $("#selAlign").addEventListener("change", (e) => update({ align: e.target.value }));
    $("#btnReset").addEventListener("click", () => { update(resetPatch()); say("View reset."); });
    $("#btnSwap").addEventListener("click", () => setMaps({ a: st.b, b: st.a }));
    $("#btnShare").addEventListener("click", share);
    $("#btnExport").addEventListener("click", exportImage);
    $("#onlyDiff").addEventListener("change", renderItems);
  }

  async function share() {
    syncUrl();
    const url = linkNow();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch {
      const t = document.createElement("textarea");
      t.value = url; t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch { /* shown below */ }
      t.remove();
      $("#btnShare").focus();
    }
    say(ok ? "Link copied. It opens exactly this view." : `Copying was blocked. Link: ${url}`, !ok);
  }

  // ---------- picker ----------
  function buildPicker(k) {
    const K = k.toUpperCase(), input = $(`#in${K}`), ul = $(`#list${K}`), era = $(`#era${K}`);
    era.innerHTML = `<option value="">All games</option>` + Object.entries(ERAS).map(([id, e]) => `<option value="${id}">${e.label}</option>`).join("");
    let hits = [], act = -1;
    const close = () => { ul.hidden = true; act = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
    const mark = (i) => {
      act = i;
      $$("li[role=option]", ul).forEach((li, n) => li.setAttribute("aria-selected", String(n === i)));
      const li = i >= 0 ? ul.children[i] : null;
      if (li) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
    };
    const open = (query) => {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      hits = list.filter((m) => (!era.value || m.era === era.value) && words.every((w) => m.hay.includes(w)));
      if (words.length) { // names that start with the query first
        const q = words.join(" "), rank = (m) => (m.cat.name.toLowerCase().replace(/^[a-z0-9]+-/, "").startsWith(q) || m.cat.name.toLowerCase().startsWith(q) ? 0 : 1);
        hits.sort((x, y) => rank(x) - rank(y));
      }
      ul.innerHTML = hits.length
        ? hits.map((m, i) => `<li role="option" id="opt${K}${i}" aria-selected="false" data-i="${i}"><span class="uni-era ${ERAS[m.era].cls}">${ERAS[m.era].label}</span><strong>${esc(m.cat.name)}</strong><small>${esc(m.cat.title && m.cat.title !== m.cat.name ? m.cat.title : m.cat.mode)}</small></li>`).join("")
        : `<li class="none" role="option" aria-disabled="true" aria-selected="false">No map found</li>`;
      ul.hidden = false;
      ul.scrollTop = 0;
      input.setAttribute("aria-expanded", "true");
      mark(hits.length && words.length ? 0 : hits.findIndex((m) => m.ref === st[k]));
    };
    const choose = (i) => { if (!hits[i]) return; const ref = hits[i].ref; close(); setMaps({ [k]: ref }); };
    const showName = () => { input.value = byRef.get(st[k])?.name || ""; };
    input.addEventListener("focus", () => input.select());
    input.addEventListener("click", () => ul.hidden && open(""));
    input.addEventListener("input", () => open(input.value));
    input.addEventListener("blur", () => { close(); showName(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (ul.hidden) return open("");
        if (hits.length) mark((act + (e.key === "ArrowDown" ? 1 : act < 0 ? 0 : -1) + hits.length) % hits.length);
      } else if (e.key === "Enter" && !ul.hidden) { e.preventDefault(); choose(act); }
      else if (e.key === "Escape" && !ul.hidden) { e.preventDefault(); close(); showName(); }
    });
    ul.addEventListener("pointerdown", (e) => e.preventDefault()); // keep the focus in the field
    ul.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) choose(Number(li.dataset.i)); });
    era.addEventListener("change", () => { input.focus(); open(""); });
    return { showName };
  }
  const pickers = {};

  async function setMaps(patch, { push = true, keepView = false } = {}) {
    st = { ...st, ...patch };
    if (!keepView) Object.assign(st, { yaw: null, pitch: DEFAULTS.pitch, zoom: 1, px: 0, py: 0, lo: 0, hi: 100, rot: 0 });
    if (push) syncUrl(true);
    await loadPair();
  }

  let pairTurn = 0;
  async function loadPair() {
    const turn = ++pairTurn;
    pairFailed = false;
    for (const k of ["a", "b"]) {
      if (sides[k]?.ref !== st[k]) sides[k] = null;
      pickers[k].showName();
    }
    syncGens();
    syncNote();
    queueDraw();
    const names = `${byRef.get(st.a).name} and ${byRef.get(st.b).name}`;
    say(`Loading ${names}…`);
    $("#measBox").setAttribute("aria-busy", "true");
    try {
      await Promise.all(["a", "b"].map((k) => (sides[k] ? true : loadSide(k))));
    } catch (e) {
      if (turn !== pairTurn) return;
      console.warn("Comparison data:", e);
      pairFailed = true;
      for (const k of ["a", "b"]) ++wanted[k];
      // Discard both pending loads so a late mesh cannot clear the error note.
      sides.a = sides.b = null;
      $("#measBox").removeAttribute("aria-busy");
      $("#measBox").textContent = "Measurements unavailable. Choose the maps again to retry.";
      $("#profileBox").replaceChildren();
      $("#itemBox").replaceChildren();
      document.title = "Map Comparison Lab";
      canvas.setAttribute("aria-label", "Map data unavailable");
      queueDraw();
      note("The map data did not load.");
      say("The map data did not load. Check the connection and pick the map again.", true);
      return;
    }
    if (turn !== pairTurn || !sides.a || !sides.b) return;
    if (st.yaw === null) st.yaw = C.round("yaw", C.defaultYaw(sides.a));
    pickQuarter();
    align();
    syncControls();
    syncNote();
    const noRoute = !sides.a.walk.base?.pts && !sides.b.walk.base?.pts;
    const rb = $('#layers [data-layer="r"]');
    rb.disabled = noRoute;
    rb.title = noRoute ? "These maps have no measured route between two team bases" : "";
    renderMeasures();
    renderItems();
    $("#measBox").removeAttribute("aria-busy");
    document.title = `${sides.a.cat.name} (${sides.a.eraInfo.label}) vs ${sides.b.cat.name} (${sides.b.eraInfo.label}) — Map Comparison Lab`;
    canvas.setAttribute("aria-label", `Comparison view of ${sides.a.cat.name} from ${sides.a.eraInfo.label} and ${sides.b.cat.name} from ${sides.b.eraInfo.label}`);
    say(startNote || `Comparing ${names}.`, !!startNote);
    startNote = "";
    drawNow();
  }

  // ---------- measurements ----------
  const delta = (a, b) => {
    if (a == null || b == null || a === 0) return '<span class="na">–</span>';
    const p = ((b - a) / a) * 100;
    return Math.abs(p) < 0.5 ? '<span class="same">same</span>' : `${p > 0 ? "+" : "−"}${Math.abs(p) >= 1000 ? int(Math.abs(p)) : Math.abs(p).toFixed(0)}%`;
  };
  const NA = '<span class="na">Not measurable</span>';

  function measureRows(a, b) {
    const w = (s) => s.walk, secs = (x) => (x == null ? "" : `<small>${x.toFixed(1)} s running</small>`);
    const val = (v, unit, extra = "") => (v == null ? NA : `${metres(v)} ${unit}${extra}`);
    const rows = [];
    // sheet: also printed on the exported image
    const add = (name, sub, va, vb, html, sheet = false) => rows.push({ name, sub, va, vb, ha: html(a), hb: html(b), sheet });
    rows.push({ group: "Playable area" });
    add("Walkable floor", "", a.cat.areaM2, b.cat.areaM2, (s) => `${int(s.cat.areaM2)} m²`, true);
    const foot = (s) => [s.cat.dims[0] / s.upm, s.cat.dims[1] / s.upm];
    add("Length × width", "outer edges of the floor", null, null, (s) => foot(s).sort((x, y) => y - x).map((v) => int(v)).join(" × ") + " m");
    rows.push({ group: "Height" });
    add("Lowest to highest floor", "", a.hs.spanM, b.hs.spanM, (s) => val(s.hs.spanM, "m"), true);
    add("Middle 80% of the floor", "height range", a.hs.mid80M, b.hs.mid80M, (s) => val(s.hs.mid80M, "m"));
    add("Floor levels", "as split in the atlas", a.cat.levels, b.cat.levels, (s) => int(s.cat.levels));
    rows.push({ group: "Walking distance (estimate along bot paths)" });
    const ba = w(a).base, bb = w(b).base;
    if (ba || bb) {
      const names = [...new Set([ba?.what, bb?.what].filter(Boolean))].join(" / ");
      const none = '<span class="na">No team bases</span>';
      const cell = (s, f) => (w(s).base ? f(w(s).base) : none);
      add(names, "shortest route on foot", ba?.walkM, bb?.walkM, (s) => cell(s, (x) => val(x.walkM, "m", secs(x.runS))), true);
      add(`${names}, straight line`, "through walls", ba?.straightM, bb?.straightM, (s) => cell(s, (x) => val(x.straightM, "m")));
    }
    const pairText = (x) => `<small>${int(x.n)} of ${int(x.of)} pairs joined on foot</small>`;
    add("Spawn to spawn", "middle value (median)", w(a).spawnSpawn?.m, w(b).spawnSpawn?.m, (s) => { const x = w(s).spawnSpawn; return x ? val(x.m, "m", secs(x.runS) + pairText(x)) : NA; }, true);
    add("Farthest two spawns", "", w(a).spawnSpawn?.maxM, w(b).spawnSpawn?.maxM, (s) => val(w(s).spawnSpawn?.maxM, "m"));
    add("Spawn to nearest weapon", "middle value (median)", w(a).spawnWeapon?.m, w(b).spawnWeapon?.m, (s) => { const x = w(s).spawnWeapon; return x ? val(x.m, "m", `${secs(x.runS)}<small>${x.n} of ${x.of} spawns</small>`) : NA; }, true);
    return rows;
  }

  const headCell = (k) => `<th scope="col"><span class="in-${k}">${k.toUpperCase()}</span> ${esc(sides[k].cat.name)}<small>${sides[k].eraInfo.label} · ${sides[k].eraInfo.year}</small></th>`;

  function renderMeasures() {
    const { a, b } = sides;
    const rows = measureRows(a, b);
    const why = [a, b].filter((s) => !s.walk.hasPaths).map((s) => `${s.cat.name} has no bot paths, so nothing can be measured on foot.`);
    for (const s of [a, b]) if (s.walk.spawnSample < s.walk.spawnCount) {
      why.push(`${s.cat.name} (${s.eraInfo.label}) uses a sample of ${s.walk.spawnSample} of ${s.walk.spawnCount} spawns for distances. Pickup counts include all spawn points.`);
    }
    for (const s of [a, b]) if (s.walk.hasPaths && s.walk.base && s.walk.base.walkM == null) why.push(`In ${s.cat.name} (${s.eraInfo.label}) the stored bot paths do not join the two bases on foot, so there is no route.`);
    $("#measBox").innerHTML = `<table class="meas"><thead><tr><td></td>${headCell("a")}${headCell("b")}<th scope="col">B against A</th></tr></thead><tbody>${rows
      .map((r) => r.group
        ? `<tr class="grp"><th colspan="4" scope="colgroup">${r.group}</th></tr>`
        : `<tr><th scope="row">${esc(r.name)}${r.sub ? `<small>${r.sub}</small>` : ""}</th><td>${r.ha}</td><td>${r.hb}</td><td>${delta(r.va, r.vb)}</td></tr>`)
      .join("")}</tbody></table>${why.map((t) => `<p class="ctl-note">${esc(t)}</p>`).join("")}`;

    const top = Math.max(a.hs.spanM, b.hs.spanM, 0.1), pa = a.hs.profile(top), pb = b.hs.profile(top), max = Math.max(...pa, ...pb, 0.01), n = pa.length;
    const line = (i) => {
      const lo = (top * i) / n, hi = (top * (i + 1)) / n, t = `${lo.toFixed(0)}–${hi.toFixed(0)} m`;
      return `<div class="prow" title="${t}: A ${(pa[i] * 100).toFixed(0)}%, B ${(pb[i] * 100).toFixed(0)}%"><i style="width:${((pa[i] / max) * 100).toFixed(1)}%"></i><span>${t}</span><i style="width:${((pb[i] / max) * 100).toFixed(1)}%"></i></div>`;
    };
    const top3 = (p) => { const i = p.indexOf(Math.max(...p)); return `${(p[i] * 100).toFixed(0)}% between ${((top * i) / n).toFixed(0)} and ${((top * (i + 1)) / n).toFixed(0)} m`; };
    $("#profileBox").innerHTML = `<h3>Where the floor is</h3><p>Share of floor area at each height above the lowest floor. <span class="in-a">A</span> left, <span class="in-b">B</span> right.</p><div role="img" aria-label="Most floor of A: ${top3(pa)}. Most floor of B: ${top3(pb)}.">${Array.from({ length: n }, (_, i) => line(n - 1 - i)).join("")}</div>`;
  }

  function renderItems() {
    if (!sides.a || !sides.b) return;
    const only = $("#onlyDiff").checked;
    const d = (a, b) => (a === b ? '<td class="same">0</td>' : `<td class="${b > a ? "up" : "down"}">${b > a ? "+" : "−"}${Math.abs(b - a)}</td>`);
    const groups = C.diffItems(sides.a.det, sides.a.era, sides.b.det, sides.b.era)
      .map((g) => ({ ...g, items: g.items.filter((i) => !only || i.a !== i.b) }))
      .filter((g) => !only || g.a !== g.b || g.items.length);
    $("#itemBox").innerHTML = groups.length
      ? `<div class="items">${groups.map((g) => `<table><thead><tr><th scope="col">${g.label}</th><th scope="col" class="in-a"><span aria-hidden="true">A</span><span class="sr">Map A</span></th><th scope="col" class="in-b"><span aria-hidden="true">B</span><span class="sr">Map B</span></th><th scope="col">Change</th></tr></thead><tbody><tr><th scope="row"><strong>Total</strong></th><td><strong>${g.a}</strong></td><td><strong>${g.b}</strong></td>${d(g.a, g.b)}</tr>${g.items.length > 1 || g.items[0]?.name !== undefined && g.items[0].name.replace(/s$/, "") !== g.label.replace(/s$/, "") ? g.items.map((i) => `<tr><th scope="row">${esc(i.name.replace(/^Ammo: /, ""))}</th><td>${i.a}</td><td>${i.b}</td>${d(i.a, i.b)}</tr>`).join("") : ""}</tbody></table>`).join("")}</div>`
      : "<p>No differences in the counts.</p>";
  }

  // ---------- Facing Worlds ----------
  const FW = C.CLASSICS[0].maps;
  function thumb(cat, col) {
    const t = cat.thumb || {};
    return `<svg viewBox="0 0 400 240" aria-hidden="true">${(t.paths || []).map((d) => `<path d="${esc(d)}" fill="rgba(40,126,154,.34)" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join("")}</svg>`;
  }
  function syncGens() {
    $$("#gens button").forEach((b) => b.setAttribute("aria-pressed", String(st[b.dataset.set] === b.dataset.ref)));
  }
  function buildShowcase() {
    $("#gens").innerHTML = FW.map((ref) => {
      const m = byRef.get(ref), e = ERAS[C.parseRef(ref).era];
      return `<li class="gen">${thumb(m, e.col)}<h3>${esc(m.name)}</h3><p>${e.label} · ${e.year}</p><div><button type="button" data-set="a" data-ref="${ref}" aria-label="Show ${esc(m.name)} from ${e.label} as map A">A</button><button type="button" data-set="b" data-ref="${ref}" aria-label="Show ${esc(m.name)} from ${e.label} as map B">B</button></div></li>`;
    }).join("");
    $("#gens").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setMaps({ [b.dataset.set]: b.dataset.ref }); });
    $("#classics").innerHTML = C.CLASSICS.slice(1).map((c) => {
      const g = c.maps.map((r) => ERAS[C.parseRef(r).era].label);
      return `<button type="button" data-a="${c.maps[0]}" data-b="${c.maps.at(-1)}">${c.label}<small>${g[0]} and ${g.at(-1)}</small></button>`;
    }).join("");
    $("#classics").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      setMaps({ a: b.dataset.a, b: b.dataset.b });
      $("#lab").scrollIntoView();
      $("#lab").focus({ preventScroll: true });
    });
    new IntersectionObserver((en, ob) => { if (en.some((x) => x.isIntersecting)) { ob.disconnect(); fillGenTable(); } }, { rootMargin: "400px" }).observe($("#facing-worlds"));
  }
  async function fillGenTable() {
    const box = $("#genTable");
    box.innerHTML = '<p class="loading">Measuring five maps…</p>';
    try {
      const all = await Promise.all(FW.map(async (ref) => {
        const { era } = C.parseRef(ref), det = await detail(ref);
        return { cat: byRef.get(ref), e: ERAS[era], hs: C.heightStats(det, ERAS[era].upm), w: C.walkStats(det, era).base, det };
      }));
      const n = (s, c) => s.det.things.filter((t) => t.c === c).length;
      const rows = [
        ["Walkable floor", (s) => `${int(s.cat.areaM2)} m²`],
        ["Lowest to highest floor", (s) => `${metres(s.hs.spanM)} m`],
        ["Flag to flag, straight line", (s) => `${int(s.w.straightM)} m`],
        ["Flag to flag on foot (estimate)", (s) => (s.w.walkM == null ? '<span class="na">Not measurable</span>' : `${int(s.w.walkM)} m`)],
        ["Running time (estimate)", (s) => (s.w.runS == null ? '<span class="na">–</span>' : `${s.w.runS.toFixed(0)} s`)],
        ["Weapons", (s) => n(s, "weapon")],
        ["Spawn points", (s) => n(s, "spawn")],
      ];
      const gaps = all.filter((s) => s.w.walkM == null).map((s) => s.e.label);
      box.innerHTML = `<table><thead><tr><td></td>${all.map((s) => `<th scope="col">${s.e.label}<small>${esc(s.cat.name)}</small></th>`).join("")}</tr></thead><tbody>${rows.map(([t, f]) => `<tr><th scope="row">${t}</th>${all.map((s) => `<td>${f(s)}</td>`).join("")}</tr>`).join("")}</tbody></table>${gaps.length ? `<p class="ctl-note">${gaps.join(" and ")}: the stored navigation data does not join the two flags on foot, so there is no walking distance.</p>` : ""}`;
    } catch (e) {
      console.error(e);
      box.innerHTML = '<p class="loading">The measurements did not load. Reload the page to try again.</p>';
    }
  }

  // ---------- image ----------
  function paintSheet() {
    const W = 1920, H = 1200, top = 96, foot = 236, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d"), sh = H - top - foot;
    const view = document.createElement("canvas");
    view.width = W; view.height = sh;
    stage.draw(view.getContext("2d"), W, sh, 1, drawState(), sides);
    x.fillStyle = "#05070c"; x.fillRect(0, 0, W, H);
    x.drawImage(view, 0, top);
    x.textBaseline = "middle";
    const part = (t, px, font, col) => { x.font = font; x.fillStyle = col; x.fillText(t, px, top / 2); return px + x.measureText(t).width; };
    let px = 48;
    for (const k of ["a", "b"]) {
      if (k === "b") px = part("vs", px + 24, `500 26px ${R.DISPLAY}`, "#a1acc2") + 24;
      px = part(sides[k].cat.name, px, `700 38px ${R.DISPLAY}`, R.SIDE[k].hex);
      px = part(sides[k].eraInfo.label, px + 14, `500 20px ${R.MONO}`, "#a1acc2");
    }
    const plain = (html) => html.replace(/<small>.*?<\/small>/g, "").replace(/<[^>]+>/g, "");
    const pick = measureRows(sides.a, sides.b).filter((r) => r.sheet);
    const colW = (W - 96) / pick.length, y0 = H - foot;
    pick.forEach((r, i) => {
      const cx = 48 + i * colW;
      const line = (t, dy, font, col) => { x.font = font; x.fillStyle = col; x.fillText(t, cx, y0 + dy, colW - 24); };
      line(r.name, 44, `500 21px ${R.DISPLAY}`, "#a1acc2");
      line(plain(r.ha), 86, `700 29px ${R.DISPLAY}`, R.SIDE.a.hex);
      line(plain(r.hb), 126, `700 29px ${R.DISPLAY}`, R.SIDE.b.hex);
    });
    x.font = `500 17px ${R.MONO}`; x.fillStyle = "#929fb8";
    x.fillText("bustacell.github.io/map-atlas/compare", 48, H - 40);
    x.textAlign = "right";
    x.fillText(`Distances are estimates along bot paths · B ${Math.abs(frames.sizeB - 1) > 0.005 ? "resized to match A" : "at true scale"}`, W - 48, H - 40);
    return c;
  }
  async function exportImage() {
    if (pairFailed) return say("Choose the maps again before exporting.", true);
    if (!sides.a?.frame || !sides.b?.frame) return say("The maps are still loading.", true);
    const btn = $("#btnExport");
    btn.setAttribute("aria-busy", "true");
    try {
      await document.fonts?.ready;
      const blob = await new Promise((r) => paintSheet().toBlob(r, "image/png"));
      if (!blob) throw new Error("no image");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `compare-${sides.a.era}-${sides.a.id}-vs-${sides.b.era}-${sides.b.id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      say(`Image saved as ${a.download}.`);
    } catch (e) {
      console.error(e);
      say("The image could not be made.", true);
    } finally {
      btn.removeAttribute("aria-busy");
      queueDraw();
    }
  }

  // ---------- start ----------
  let startNote = "";
  function checkRefs() {
    const bad = [];
    for (const k of ["a", "b"]) {
      const r = C.parseRef(st[k]), ref = r && `${r.era}:${r.id}`;
      if (ref && byRef.has(ref)) st[k] = ref;
      else { bad.push(st[k]); st[k] = DEFAULTS[k]; }
    }
    startNote = bad.length ? `Not in the atlas: ${bad.join(", ")}. Showing ${bad.length > 1 ? "the standard pair" : "a standard map"} instead.` : "";
  }

  async function init() {
    syncControls();
    note("Loading maps…");
    bindStage();
    bindControls();
    const ids = Object.keys(ERAS);
    const cats = await Promise.all(ids.map((e) => getJson(`${ROOT}${e}/data/catalog.json`)));
    cats.forEach((cat, i) => {
      for (const m of cat.maps.slice().sort((p, q) => p.name.localeCompare(q.name))) {
        const ref = `${ids[i]}:${m.id}`;
        byRef.set(ref, m);
        list.push({ ref, era: ids[i], cat: m, hay: `${m.name} ${m.title || ""} ${m.mode} ${ERAS[ids[i]].label} ${ERAS[ids[i]].year} ${m.author || ""}`.toLowerCase() });
      }
    });
    for (const k of ["a", "b"]) pickers[k] = buildPicker(k);
    checkRefs();
    buildShowcase();
    addEventListener("popstate", () => {
      if (location.search === lastSearch) return;
      clearTimeout(urlTimer);
      lastSearch = location.search;
      st = C.parseState(location.search);
      checkRefs();
      setMaps({}, { push: false, keepView: true });
    });
    await setMaps({}, { push: false, keepView: true });
    document.fonts?.ready.then(queueDraw);
    document.fonts?.addEventListener?.("loadingdone", queueDraw); // labels are canvas text
  }
  init().catch((e) => {
    console.error(e);
    note("The map list did not load.");
    say("The map list did not load. Reload the page to try again.", true);
  });

  // For scripts/test-compare.mjs
  window.COMPARE_LAB = { state: () => ({ ...st }), sides, paintSheet, link: linkNow, has3d: () => !!stage.gl, ready: () => !!(sides.a?.frame && sides.b?.frame && (!stage.gl || (sides.a.mesh && sides.b.mesh))) };
})();
