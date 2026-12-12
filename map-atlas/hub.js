/* Map Atlas Hub — Dual-Era Loader, Ambient Scanner, Cross-Era Search & Classic Remakes */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const fmtInt = (n) => Number(n || 0).toLocaleString("en-US");
  const uuToM = (uu) => (uu / 52.5).toFixed(0);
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
          : cat === "powerup" ? "#ec5cdc"
          : cat === "controlpoint" ? "#84f55a"
          : cat === "objective" ? "#3ee6a8"
          : "#ffbe3b";
        const r = cat === "flag" || cat === "controlpoint" || cat === "objective" ? 6.2 : 4;
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#060a13" stroke-width="1.4"/>`;
      })
      .join("");
    return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${paths}${marks}</svg>`;
  }

  // Hero ambient scanner cycling UT99 & UT2004 icons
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
      const period = 6.5;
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

  async function init() {
    resizeHero();
    window.addEventListener("resize", resizeHero);
    new IntersectionObserver((e) => (heroVisible = e[0].isIntersecting), { threshold: 0.02 }).observe($(".hero"));

    const [cat99, cat04] = await Promise.all([
      fetch("ut99/data/catalog.json").then((r) => r.json()),
      fetch("ut2004/data/catalog.json").then((r) => r.json()),
    ]);

    const by99 = new Map(cat99.maps.map((m) => [m.id, m]));
    const by04 = new Map(cat04.maps.map((m) => [m.id, m]));

    // Populate scanner alternating UT99 & UT2004 icons
    const scanOrder = [
      [by99.get("ctf-face"), "UT99", "#52d3ff"],
      [by04.get("ons-torlan"), "UT2004", "#f4b740"],
      [by99.get("dm-deck16-2"), "UT99", "#52d3ff"],
      [by04.get("dm-rankin"), "UT2004", "#f4b740"],
      [by99.get("dm-morpheus"), "UT99", "#52d3ff"],
      [by04.get("as-convoy"), "UT2004", "#f4b740"],
    ];
    for (const [map, era, col] of scanOrder) {
      if (map) scannerMaps.push({ map, era, col });
    }

    // Combined KPIs
    $("#combMaps").textContent = fmtInt(cat99.totals.maps + cat04.totals.maps);
    $("#combSvgs").textContent = fmtInt(cat99.totals.svgs + cat04.totals.svgs);
    $("#combThings").textContent = fmtInt(cat99.totals.things + cat04.totals.things);
    $("#combLinks").textContent = fmtInt(cat99.totals.navLinks + cat04.totals.navLinks);

    // UT99 Portal KPIs & preview thumbs
    $("#kpi99Maps").textContent = fmtInt(cat99.totals.maps);
    $("#kpi99Svgs").textContent = fmtInt(cat99.totals.svgs);
    $("#kpi99Things").textContent = fmtInt(cat99.totals.things);
    $("#kpi99Links").textContent = fmtInt(cat99.totals.navLinks);
    $("#thumbs99").innerHTML = ["ctf-face", "dm-deck16-2", "dm-morpheus"]
      .map((id) => by99.get(id))
      .filter(Boolean)
      .map(
        (m) => `
        <a class="pthumb" href="ut99/#map=${m.id}" title="Inspect ${esc(m.name)} in UT99 Map Atlas">
          ${buildThumbSvg(m, "#52d3ff")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

    // UT2004 Portal KPIs & preview thumbs
    $("#kpi04Maps").textContent = fmtInt(cat04.totals.maps);
    $("#kpi04Svgs").textContent = fmtInt(cat04.totals.svgs);
    $("#kpi04Vehicles").textContent = fmtInt(cat04.totals.vehicles);
    $("#kpi04Links").textContent = fmtInt(cat04.totals.navLinks);
    $("#thumbs04").innerHTML = ["ons-torlan", "dm-rankin", "ctf-faceclassic"]
      .map((id) => by04.get(id))
      .filter(Boolean)
      .map(
        (m) => `
        <a class="pthumb" href="ut2004/#map=${m.id}" title="Inspect ${esc(m.name)} in UT2004 Map Atlas">
          ${buildThumbSvg(m, "#f4b740")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

    // Classic Remakes Side-by-Side Comparison
    const pairs = [
      { label: "Facing Worlds", a: "ctf-face", b: "ctf-faceclassic" },
      { label: "Deck 16 → Deck 17", a: "dm-deck16-2", b: "dm-deck17" },
      { label: "Morpheus", a: "dm-morpheus", b: "dm-morpheus3" },
      { label: "Curse", a: "dm-curse-2", b: "dm-curse4" },
      { label: "Phobos Moon", a: "dm-phobos", b: "dm-phobos2" },
      { label: "HyperBlast", a: "dm-hyperblast", b: "dm-hyperblast2" },
    ];
    $("#remakeGrid").innerHTML = pairs
      .map(({ label, a, b }) => {
        const m99 = by99.get(a);
        const m04 = by04.get(b);
        if (!m99 || !m04) return "";
        const ratio = m99.areaM2 ? (m04.areaM2 / m99.areaM2).toFixed(2) + "× area" : "";
        return `
          <article class="remake-card">
            <div class="remake-head">
              <span class="remake-title">${esc(label)}</span>
              <span class="remake-delta">${ratio} · UE1 → UE2</span>
            </div>
            <div class="remake-pair">
              <a class="remake-half" href="ut99/#map=${m99.id}">
                <div class="remake-svg">${buildThumbSvg(m99, "#52d3ff")}</div>
                <div class="remake-name-row">
                  <span class="remake-map">${esc(m99.name)}</span>
                  <span class="uni-era e99">UT99</span>
                </div>
                <div class="remake-metrics">
                  <span>${fmtInt(m99.areaM2)} m²</span>
                  <span>ΔZ ${uuToM(m99.dims[2])} m</span>
                  <span>${m99.levels}L</span>
                </div>
              </a>
              <a class="remake-half" href="ut2004/#map=${m04.id}">
                <div class="remake-svg">${buildThumbSvg(m04, "#f4b740")}</div>
                <div class="remake-name-row">
                  <span class="remake-map">${esc(m04.name)}</span>
                  <span class="uni-era e04">UT2004</span>
                </div>
                <div class="remake-metrics">
                  <span>${fmtInt(m04.areaM2)} m²</span>
                  <span>ΔZ ${uuToM(m04.dims[2])} m</span>
                  <span>${m04.levels}L</span>
                </div>
              </a>
            </div>
          </article>`;
      })
      .join("");

    // Unified Cross-Era Search across all 183 maps
    const allMaps = [
      ...cat99.maps.map((m) => ({
        ...m,
        era: "UT99",
        href: `ut99/#map=${m.id}`,
        hay: `ut99 1999 ${m.name} ${m.title} ${m.author} ${m.mode} ${m.song} ${(m.weaponList || []).join(" ")}`.toLowerCase(),
      })),
      ...cat04.maps.map((m) => ({
        ...m,
        era: "UT2004",
        href: `ut2004/#map=${m.id}`,
        hay: `ut2004 2004 ${m.name} ${m.title} ${m.author} ${m.mode} ${m.song} ${(m.weaponList || []).join(" ")} ${(m.vehicleList || []).join(" ")}`.toLowerCase(),
      })),
    ];

    const inp = $("#uniSearch");
    const clr = $("#uniClear");
    const resBox = $("#uniResults");

    function runSearch() {
      const q = inp.value.trim().toLowerCase();
      clr.hidden = !q;
      if (!q) {
        resBox.innerHTML = "";
        return;
      }
      const hits = allMaps.filter((m) => m.hay.includes(q)).slice(0, 12);
      if (!hits.length) {
        resBox.innerHTML = `<div style="grid-column:1/-1;padding:18px;color:var(--muted);font-family:var(--mono);font-size:12px;">No UT99 or UT2004 arenas match "${esc(inp.value)}".</div>`;
        return;
      }
      resBox.innerHTML = hits
        .map(
          (m) => `
          <a class="uni-card ${m.era === "UT2004" ? "is-ut2k4" : ""}" href="${m.href}">
            <div class="uni-svg">${buildThumbSvg(m, m.era === "UT2004" ? "#f4b740" : "#52d3ff")}</div>
            <div class="uni-info">
              <div class="uni-top">
                <span class="uni-era ${m.era === "UT2004" ? "e04" : "e99"}">${m.era}</span>
                <span class="uni-name">${esc(m.name)}</span>
              </div>
              <div class="uni-sub">${esc(m.title)} · ${fmtInt(m.areaM2)} m² · ${m.mode}</div>
            </div>
          </a>`
        )
        .join("");
    }

    inp.addEventListener("input", runSearch);
    clr.addEventListener("click", () => {
      inp.value = "";
      runSearch();
      inp.focus();
    });

    requestAnimationFrame(tick);
  }

  init().catch((err) => console.error("Hub boot error:", err));
})();
