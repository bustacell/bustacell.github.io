/* Map Atlas Hub — 6-Era Loader (Unreal · UT99 · UT2003 · UT2004 · UT3 · UT4), Ambient Scanner, Cross-Era Search & Classics Evolution */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const fmtInt = (n) => Number(n || 0).toLocaleString("en-US");
  const uuToM = (uu, era = "UT99") => (uu / (era === "UT4" ? 100.0 : 52.5)).toFixed(0);
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const TEAM_COL = { 0: "#ef4840", 1: "#408cf5", 2: "#5ac878", 3: "#f0c83c", 255: "#c8ced8" };

  function buildThumbSvg(map, strokeCol) {
    const paths = (map.thumb?.paths || [])
      .map((d) => `<path d="${d}" fill="rgba(40,126,154,0.34)" stroke="${strokeCol}" stroke-width="2.1" vector-effect="non-scaling-stroke"/>`)
      .join("");
    const marks = (map.thumb?.marks || [])
      .map(([x, y, cat, tm]) => {
        const col = cat === "flag" ? (TEAM_COL[tm] || "#ff5263")
          : cat === "start" ? "#3ee6a8"
          : cat === "exit" ? "#ffd166"
          : cat === "boss" ? "#ff4f64"
          : cat === "powerup" ? "#ec5cdc"
          : cat === "controlpoint" ? "#3ee6a8"
          : cat === "objective" ? "#3ee6a8"
          : "#ffbe3b";
        const r = cat === "flag" || cat === "controlpoint" || cat === "objective" || cat === "start" || cat === "exit" || cat === "boss" ? 6.2 : 4;
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#060a13" stroke-width="1.4"/>`;
      })
      .join("");
    return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${paths}${marks}</svg>`;
  }

  // Hero ambient scanner cycling all 6 Unreal eras
  const heroCanvas = $("#heroCanvas");
  const heroCtx = heroCanvas.getContext("2d");
  const scannerMaps = [];
  let heroClock = 0;
  let heroVisible = true;

  function resizeHero() {
    const r = heroCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    heroCanvas.width = Math.max(1, Math.floor(r.width * dpr));
    heroCanvas.height = Math.max(1, Math.floor(r.height * dpr));
    heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let lastT = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (heroVisible && scannerMaps.length) {
      heroClock += dt;
      const period = 6.0;
      const idx = Math.floor(heroClock / period) % scannerMaps.length;
      const localT = (heroClock % period) / period;
      const { map, era, col } = scannerMaps[idx];

      const scanEl = $("#heroScanText");
      const tag = `SCANNING · ${era} · ${map.name.toUpperCase()}`;
      if (scanEl && scanEl.textContent !== tag) scanEl.textContent = tag;

      const r = heroCanvas.parentElement.getBoundingClientRect();
      const W = r.width, H = r.height;
      heroCtx.clearRect(0, 0, W, H);

      let fade = 1;
      if (localT < 0.08) fade = localT / 0.08;
      else if (localT > 0.9) fade = (1 - localT) / 0.1;

      const boxW = W > 860 ? W * 0.56 : W * 0.9;
      const boxH = H * 0.58;
      const bx = W > 860 ? W * 0.42 : W * 0.05;
      const by = H * 0.06;
      const sc = Math.min(boxW / 400, boxH / 240);
      const ox = bx + (boxW - 400 * sc) * 0.5;
      const oy = by + (boxH - 240 * sc) * 0.5;

      heroCtx.save();
      heroCtx.globalAlpha = fade;
      heroCtx.translate(ox + Math.sin(heroClock * 0.32) * 8, oy + Math.cos(heroClock * 0.25) * 5);
      heroCtx.scale(sc, sc);

      for (const d of map.thumb.paths) {
        const p = new Path2D(d);
        heroCtx.fillStyle = "rgba(38, 128, 158, 0.18)";
        heroCtx.fill(p);
        heroCtx.strokeStyle = col;
        heroCtx.globalAlpha = fade * 0.55;
        heroCtx.lineWidth = 1.25 / sc;
        heroCtx.stroke(p);
        heroCtx.globalAlpha = fade;
      }

      const scanX = localT * 460 - 30;
      const grad = heroCtx.createLinearGradient(scanX - 50, 0, scanX + 4, 0);
      grad.addColorStop(0, "rgba(82, 211, 255, 0)");
      grad.addColorStop(0.85, "rgba(82, 211, 255, 0.16)");
      grad.addColorStop(1, col);
      heroCtx.fillStyle = grad;
      heroCtx.fillRect(scanX - 50, 0, 54, 240);
      heroCtx.restore();
    }

    requestAnimationFrame(tick);
  }

  const GAMES = {
    unreal: { era: "Unreal", scan: "UNREAL", col: "#7fe3c8", badge: "eu1", card: "is-unreal", kpi: "U1", third: "Monsters", long: "Unreal (1998)", thumbs: ["nyleve", "thesunspire", "dmdeck16"] },
    ut99: { era: "UT99", scan: "UT99", col: "#f4b740", badge: "e99", card: "", kpi: "99", third: "Things", long: "UT99", thumbs: ["ctf-face", "dm-deck16-2", "dm-morpheus"] },
    ut2003: { era: "UT2003", scan: "UT2003", col: "#b57dff", badge: "e03", card: "is-ut2k3", kpi: "03", third: "Things", long: "UT2003", thumbs: ["dm-asbestos", "ctf-face3", "br-anubis"] },
    ut2004: { era: "UT2004", scan: "UT2004", col: "#38b6ff", badge: "e04", card: "is-ut2k4", kpi: "04", third: "Vehicles", long: "UT2004", thumbs: ["ons-torlan", "dm-rankin", "ctf-faceclassic"] },
    ut3: { era: "UT3", scan: "UT3", col: "#ff7b29", badge: "e3", card: "is-ut3", kpi: "3", third: "Vehicles", long: "UT3", thumbs: ["dm-deck", "war-torlan", "ctf-coret"] },
    ut4: { era: "UT4", scan: "UT4", col: "#2ee68a", badge: "e4", card: "is-ut4", kpi: "4", third: "Things", long: "UT4", thumbs: ["dm-outpost23", "ctf-face", "dm-chill"] },
  };
  const KEYS = Object.keys(GAMES);

  // Scanner order and Classics: "game:map id"
  const SCAN_ORDER = [
    "ut3:dm-deck",
    "unreal:nyleve",
    "ut99:ctf-face",
    "ut2003:dm-asbestos",
    "ut2004:ons-torlan",
    "ut4:dm-outpost23",
    "ut3:war-torlan",
    "unreal:thesunspire",
    "ut99:dm-deck16-2",
    "ut2003:br-anubis",
    "ut2004:dm-rankin",
    "ut3:ctf-coret",
    "ut4:ctf-face",
    "unreal:dmdeck16",
    "ut2003:ctf-face3",
    "ut99:dm-morpheus",
    "ut2004:as-convoy",
    "ut3:vctf-suspense",
    "ut4:fr-fort",
  ];

  const MULTI_ERA = [
    {
      label: "Facing Worlds · Five Generations",
      tag: "UE1 (1999) → UE2 (2002) → UE2 (2004) → UE3 (2007) → UE4",
      cls: "is-penta",
      items: [
        "ut99:ctf-face",
        "ut2003:ctf-face3",
        "ut2004:ctf-faceclassic",
        "ut3:ctf-facingworlds",
        "ut4:ctf-face",
      ],
    },
    {
      label: "Deck 16 · Five Generations (1998 → UT99 → UT2004 → UT3 → UT4)",
      tag: "UE1 (1998) → UE1 (1999) → UE2 (2004) → UE3 (2007) → UE4",
      cls: "is-penta",
      items: [
        "unreal:dmdeck16",
        "ut99:dm-deck16-2",
        "ut2004:dm-deck17",
        "ut3:dm-deck",
        "ut4:dm-decktest",
      ],
    },
    {
      label: "Curse · Four Generations (1998 → Curse][ → Curse3 → Curse4)",
      tag: "UE1 (1998) → UE1 (1999) → UE2 (2002) → UE2 (2004)",
      cls: "is-quad",
      items: [
        "unreal:dmcurse",
        "ut99:dm-curse-2",
        "ut2003:dm-curse3",
        "ut2004:dm-curse4",
      ],
    },
    {
      label: "Morbias · Three Generations (1998 → Morbias][ → UT3)",
      tag: "UE1 (1998) → UE1 (1999) → UE3 (2007)",
      cls: "is-trio",
      items: [
        "unreal:dmmorbias",
        "ut99:dm-morbias-2",
        "ut3:dm-morbias",
      ],
    },
  ];

  const PAIRS = [
    { label: "Torlan", tag: "UE2 Onslaught (2004) → UE3 Warfare (2007)", items: [
      "ut2004:ons-torlan",
      "ut3:war-torlan",
    ]},
    { label: "Coret Facility", tag: "UE1 (1999) → UE3 (2007)", items: [
      "ut99:ctf-coret",
      "ut3:ctf-coret",
    ]},
    { label: "Turbine", tag: "UE1 (1999) → UE3 (2007)", items: [
      "ut99:dm-turbine",
      "ut3:dm-turbine",
    ]},
    { label: "Lava Giant", tag: "UE1 (1999) → UE2 (2002)", items: [
      "ut99:ctf-lavagiant",
      "ut2003:ctf-de-lavagiant2",
    ]},
    { label: "Pistola Battle Grounds", tag: "UE2 (2004) → UE4", items: [
      "ut2004:ctf-bp2-pistola",
      "ut4:ctf-pistola",
    ]},
    { label: "Morpheus", tag: "UE1 (1999) → UE2 (2004)", items: [
      "ut99:dm-morpheus",
      "ut2004:dm-morpheus3",
    ]},
  ];

  // ---------- Catalogs: each game loads on its own, one broken file never takes the page down
  const catalogs = {};
  const mapsById = {};

  async function loadGame(key) {
    const r = await fetch(`${key}/data/catalog.json`, { signal: AbortSignal.timeout?.(30000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const cat = await r.json();
    if (!Array.isArray(cat?.maps)) throw new Error("no map list");
    catalogs[key] = cat;
    mapsById[key] = new Map(cat.maps.map((m) => [m.id, m]));
  }

  const lookup = (ref) => {
    const [key, id] = ref.split(":");
    const m = mapsById[key]?.get(id);
    return m && { m, key, ref, g: GAMES[key], href: `${key}/#map=${id}` };
  };

  function renderPortals() {
    for (const key of KEYS) {
      const cat = catalogs[key];
      if (!cat) continue;
      const g = GAMES[key];
      $(`#kpi${g.kpi}Maps`).textContent = fmtInt(cat.totals.maps);
      $(`#kpi${g.kpi}Svgs`).textContent = fmtInt(cat.totals.svgs);
      $(`#kpi${g.kpi}${g.third}`).textContent = fmtInt(cat.totals[g.third.toLowerCase()]);
      $(`#kpi${g.kpi}Links`).textContent = fmtInt(cat.totals.navLinks);
      $(`#thumbs${g.kpi}`).innerHTML = g.thumbs
        .map((id) => lookup(`${key}:${id}`))
        .filter(Boolean)
        .map(
          (x) => `
        <a class="pthumb" href="${x.href}" title="Inspect ${esc(x.m.name)} in ${g.long} Map Atlas">
          ${buildThumbSvg(x.m, g.col)}
          <span>${esc(x.m.name)}</span>
        </a>`
        )
        .join("");
    }

    // Totals over all six games: only when all six are there, a partial sum would be wrong
    if (KEYS.every((k) => catalogs[k])) {
      const sum = (f) => fmtInt(KEYS.reduce((a, k) => a + (catalogs[k].totals[f] || 0), 0));
      $("#combMaps").textContent = sum("maps");
      $("#combSvgs").textContent = sum("svgs");
      $("#combThings").textContent = sum("things");
      $("#combLinks").textContent = sum("navLinks");
    }

    scannerMaps.length = 0;
    for (const x of SCAN_ORDER.map(lookup)) {
      if (x?.m.thumb?.paths) scannerMaps.push({ map: x.m, era: x.g.scan, col: x.g.col });
    }
  }

  function renderClassics() {
    const half = ({ m, g, href }) => `
      <a class="remake-half" href="${href}">
        <div class="remake-svg">${buildThumbSvg(m, g.col)}</div>
        <div class="remake-name-row">
          <span class="remake-map">${esc(m.name)}</span>
          <span class="uni-era ${g.badge}">${g.era}</span>
        </div>
        <div class="remake-metrics">
          <span>${fmtInt(m.areaM2)} m²</span>
          <span>ΔZ ${uuToM(m.dims[2], g.era)} m</span>
          <span>${m.levels}L</span>
        </div>
      </a>`;
    const card = (t, cardCls) => {
      const items = t.items.map(lookup);
      if (!items.every(Boolean)) return "";
      const a = items[0];
      const b = items[items.length - 1];
      return `
          <article class="remake-card ${cardCls}">
            <div class="remake-head">
              <span class="remake-title">${esc(t.label)}</span>
              <span class="remake-delta">${esc(t.tag)}</span>
              <a class="remake-compare" href="compare/?a=${a.ref}&amp;b=${b.ref}" aria-label="Compare ${esc(a.m.name)} (${a.g.era}) with ${esc(b.m.name)} (${b.g.era})">Compare ${a.g.era} and ${b.g.era} →</a>
            </div>
            <div class="remake-pair ${t.cls || ""}">
              ${items.map(half).join("")}
            </div>
          </article>`;
    };
    $("#remakeGrid").innerHTML =
      MULTI_ERA.map((t) => card(t, "is-trilogy")).join("") + PAIRS.map((t) => card(t, "")).join("");
  }

  // ---------- Search
  const PAGE = 12;
  const form = $("#uniForm");
  const inp = $("#uniSearch");
  const gameSel = $("#uniGame");
  const modeSel = $("#uniMode");
  const clr = $("#uniClear");
  const reset = $("#uniReset");
  const resBox = $("#uniResults");
  const more = $("#uniMore");
  const statusEl = $("#uniStatus");
  const optionLabels = new Map([...gameSel.options, ...modeSel.options].map((o) => [o, o.textContent]));
  let index = null;
  let loading = true;
  let showAll = false;
  let commitTimer = 0;
  let liveTimer = 0;

  const plural = (n) => `${fmtInt(n)} ${n === 1 ? "map" : "maps"}`;

  function setStatus(text) {
    statusEl.textContent = text;
    // Screen readers hear the result once typing pauses, not on every key
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => ($("#uniLive").textContent = text), 600);
  }

  function updateOptions(sel, counts) {
    for (const o of sel.options) {
      if (!o.value) continue;
      const n = counts[o.value] || 0;
      o.textContent = `${optionLabels.get(o)} (${n})`;
      o.disabled = !n && !o.selected;
    }
  }

  const resultCard = ({ map: m, game }) => {
    const g = GAMES[game];
    return `
          <li><a class="uni-card ${g.card}" href="${game}/#map=${esc(m.id)}">
            <div class="uni-svg">${buildThumbSvg(m, g.col)}</div>
            <div class="uni-info">
              <div class="uni-top">
                <span class="uni-era ${g.badge}">${g.era}</span>
                <span class="uni-name">${esc(m.name)}</span>
              </div>
              <div class="uni-sub">${esc(m.title)} · ${fmtInt(m.areaM2)} m² · ${esc(m.mode)}</div>
            </div>
          </a></li>`;
  };

  function runSearch() {
    const f = { q: inp.value, game: gameSel.value, mode: modeSel.value };
    clr.hidden = !inp.value;
    reset.hidden = !(f.game || f.mode);
    gameSel.classList.toggle("is-set", !!f.game);
    modeSel.classList.toggle("is-set", !!f.mode);
    resBox.setAttribute("aria-busy", String(loading));
    if (loading || !index) {
      if (loading) setStatus("Loading the map catalogs…");
      resBox.innerHTML = "";
      more.hidden = true;
      return;
    }
    const r = AtlasSearch.search(index, f);
    updateOptions(gameSel, r.games);
    updateOptions(modeSel, r.modes);
    const total = r.hits.length;
    const shown = showAll ? r.hits : r.hits.slice(0, PAGE);
    resBox.innerHTML = shown.map(resultCard).join("");
    more.hidden = total <= PAGE;
    more.textContent = showAll ? "Show fewer" : `Show all ${plural(total)}`;
    if (!r.active) setStatus(`${plural(index.entries.length)} ready. Type a name, or pick a game or mode.`);
    else if (!total) setStatus(`No maps match${f.q.trim() ? ` “${f.q.trim()}”` : ""}${f.game || f.mode ? " with these filters" : ""}.`);
    else if (shown.length < total) setStatus(`${plural(total)} found, showing the first ${shown.length}.`);
    else setStatus(`${plural(total)} found.`);
  }

  // ---------- URL state: ?q=&game=&mode=&all=1
  function stateUrl() {
    const u = new URL(location.href);
    const set = (k, v) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
    set("q", inp.value.trim());
    set("game", gameSel.value);
    set("mode", modeSel.value);
    set("all", showAll ? "1" : "");
    return u;
  }

  function readUrl() {
    const p = new URLSearchParams(location.search);
    const pick = (sel, v) => {
      const o = [...sel.options].find((x) => x.value.toLowerCase() === (v || "").toLowerCase());
      if (o) o.disabled = false;
      sel.value = o ? o.value : "";
    };
    inp.value = (p.get("q") || "").slice(0, 200);
    pick(gameSel, p.get("game"));
    pick(modeSel, p.get("mode"));
    showAll = p.get("all") === "1";
  }

  let committed = location.search;
  function commit() {
    clearTimeout(commitTimer);
    commitTimer = 0;
    const u = stateUrl();
    // Compare normalised, so a hand-typed ?q=a%20b is not pushed a second time as ?q=a+b
    if (String(u.searchParams) === String(new URLSearchParams(location.search))) return;
    u.hash = "search";
    history.pushState(null, "", u);
    committed = location.search;
  }

  inp.addEventListener("input", () => {
    showAll = false;
    runSearch();
    clearTimeout(commitTimer);
    commitTimer = setTimeout(commit, 700);
  });
  const flush = () => commitTimer && commit();
  inp.addEventListener("change", flush);
  resBox.addEventListener("click", flush, true); // so that Back returns to this search
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    commit();
  });
  for (const sel of [gameSel, modeSel]) {
    sel.addEventListener("change", () => {
      showAll = false;
      runSearch();
      commit();
    });
  }
  clr.addEventListener("click", () => {
    inp.value = "";
    showAll = false;
    runSearch();
    commit();
    inp.focus();
  });
  reset.addEventListener("click", () => {
    gameSel.value = modeSel.value = "";
    showAll = false;
    runSearch();
    commit();
    inp.focus();
  });
  more.addEventListener("click", () => {
    showAll = !showAll;
    runSearch();
    commit();
    if (showAll) resBox.children[PAGE]?.querySelector("a").focus({ preventScroll: true });
    else form.scrollIntoView({ block: "nearest" });
  });
  window.addEventListener("popstate", () => {
    if (location.search === committed) return; // only the #hash changed
    clearTimeout(commitTimer);
    commitTimer = 0;
    committed = location.search;
    readUrl();
    runSearch();
  });

  // ---------- Boot
  let userMoved = false;
  for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    window.addEventListener(ev, () => (userMoved = true), { once: true, passive: true });
  }

  async function load() {
    loading = true;
    $("#uniError").hidden = true;
    runSearch();
    const missing = KEYS.filter((k) => !catalogs[k]);
    const results = await Promise.allSettled(missing.map(loadGame));
    const failed = missing.filter((k, i) => results[i].status === "rejected");
    results.forEach((r, i) => r.reason && console.warn(`Map catalog ${missing[i]}:`, r.reason));
    loading = false;

    const searchable = !!globalThis.AtlasSearch;
    index = searchable && failed.length < KEYS.length ? AtlasSearch.createIndex(catalogs) : null;
    runSearch();
    if (!index) setStatus("");
    if (failed.length || !searchable) {
      $("#uniErrorText").textContent = !searchable
        ? "The search could not be loaded. Please reload the page."
        : failed.length === KEYS.length
          ? "The map catalogs could not be loaded. Check your connection."
          : `Could not load ${failed.map((k) => GAMES[k].era).join(", ")}. Maps from there are missing in the results.`;
      $("#uniRetry").hidden = !searchable;
      $("#uniError").hidden = false;
    }
    renderPortals();
    renderClassics();
  }

  $("#uniRetry").addEventListener("click", async () => {
    inp.focus();
    await load();
  });

  async function init() {
    resizeHero();
    window.addEventListener("resize", resizeHero);
    new IntersectionObserver((e) => (heroVisible = e[0].isIntersecting), { threshold: 0.02 }).observe($(".hero"));
    requestAnimationFrame(tick);

    // Keep what was typed before this script ran, unless the URL carries a search
    if (/[?&](?:q|game|mode|all)=/.test(location.search) || !inp.value) readUrl();
    await load();

    // The previews above the search have grown by now: bring a shared search link back into view
    const nav = performance.getEntriesByType("navigation")[0]?.type;
    const target = { "#search": "#search", "#remakes": "#remakes" }[location.hash]
      || (!location.hash && stateUrl().search.match(/[?&](?:q|game|mode)=/) ? "#search" : "");
    if (target && !userMoved && nav !== "reload") $(target).scrollIntoView({ behavior: "instant" });
    requestAnimationFrame(() => document.documentElement.classList.add("is-ready"));
  }

  init().catch((err) => console.error("Hub boot error:", err));
})();
