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

  async function init() {
    resizeHero();
    window.addEventListener("resize", resizeHero);
    new IntersectionObserver((e) => (heroVisible = e[0].isIntersecting), { threshold: 0.02 }).observe($(".hero"));

    const [catU1, cat99, cat03, cat04, cat3, cat4] = await Promise.all([
      fetch("unreal/data/catalog.json").then((r) => r.json()),
      fetch("ut99/data/catalog.json").then((r) => r.json()),
      fetch("ut2003/data/catalog.json").then((r) => r.json()),
      fetch("ut2004/data/catalog.json").then((r) => r.json()),
      fetch("ut3/data/catalog.json").then((r) => r.json()),
      fetch("ut4/data/catalog.json").then((r) => r.json()),
    ]);

    const byU1 = new Map(catU1.maps.map((m) => [m.id, m]));
    const by99 = new Map(cat99.maps.map((m) => [m.id, m]));
    const by03 = new Map(cat03.maps.map((m) => [m.id, m]));
    const by04 = new Map(cat04.maps.map((m) => [m.id, m]));
    const by3 = new Map(cat3.maps.map((m) => [m.id, m]));
    const by4 = new Map(cat4.maps.map((m) => [m.id, m]));

    // Populate scanner cycling all 6 eras: Unreal (Mint), UT99 (Gold), UT2003 (Violet), UT2004 (Blue), UT3 (Ember) & UT4 (Emerald)
    const scanOrder = [
      [by3.get("dm-deck"), "UT3", "#ff7b29"],
      [byU1.get("nyleve"), "UNREAL", "#7fe3c8"],
      [by99.get("ctf-face"), "UT99", "#f4b740"],
      [by03.get("dm-asbestos"), "UT2003", "#b57dff"],
      [by04.get("ons-torlan"), "UT2004", "#38b6ff"],
      [by4.get("dm-outpost23"), "UT4", "#2ee68a"],
      [by3.get("war-torlan"), "UT3", "#ff7b29"],
      [byU1.get("thesunspire"), "UNREAL", "#7fe3c8"],
      [by99.get("dm-deck16-2"), "UT99", "#f4b740"],
      [by03.get("br-anubis"), "UT2003", "#b57dff"],
      [by04.get("dm-rankin"), "UT2004", "#38b6ff"],
      [by3.get("ctf-coret"), "UT3", "#ff7b29"],
      [by4.get("ctf-face"), "UT4", "#2ee68a"],
      [byU1.get("dmdeck16"), "UNREAL", "#7fe3c8"],
      [by03.get("ctf-face3"), "UT2003", "#b57dff"],
      [by99.get("dm-morpheus"), "UT99", "#f4b740"],
      [by04.get("as-convoy"), "UT2004", "#38b6ff"],
      [by3.get("vctf-suspense"), "UT3", "#ff7b29"],
      [by4.get("fr-fort"), "UT4", "#2ee68a"],
    ];
    for (const [map, era, col] of scanOrder) {
      if (map) scannerMaps.push({ map, era, col });
    }

    // Combined KPIs across all 6 live eras
    const cats = [catU1, cat99, cat03, cat04, cat3, cat4];
    $("#combMaps").textContent = fmtInt(cats.reduce((a, c) => a + (c.totals.maps || 0), 0));
    $("#combSvgs").textContent = fmtInt(cats.reduce((a, c) => a + (c.totals.svgs || 0), 0));
    $("#combThings").textContent = fmtInt(cats.reduce((a, c) => a + (c.totals.things || 0), 0));
    $("#combLinks").textContent = fmtInt(cats.reduce((a, c) => a + (c.totals.navLinks || 0), 0));

    // Unreal (1998) Portal KPIs & preview thumbs
    $("#kpiU1Maps").textContent = fmtInt(catU1.totals.maps);
    $("#kpiU1Svgs").textContent = fmtInt(catU1.totals.svgs);
    $("#kpiU1Monsters").textContent = fmtInt(catU1.totals.monsters);
    $("#kpiU1Links").textContent = fmtInt(catU1.totals.navLinks);
    $("#thumbsU1").innerHTML = ["nyleve", "thesunspire", "dmdeck16"]
      .map((id) => byU1.get(id))
      .filter(Boolean)
      .map(
        (m) => `
        <a class="pthumb" href="unreal/#map=${m.id}" title="Inspect ${esc(m.name)} in Unreal (1998) Map Atlas">
          ${buildThumbSvg(m, "#7fe3c8")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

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
          ${buildThumbSvg(m, "#f4b740")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

    // UT2003 Portal KPIs & preview thumbs
    $("#kpi03Maps").textContent = fmtInt(cat03.totals.maps);
    $("#kpi03Svgs").textContent = fmtInt(cat03.totals.svgs);
    $("#kpi03Things").textContent = fmtInt(cat03.totals.things);
    $("#kpi03Links").textContent = fmtInt(cat03.totals.navLinks);
    $("#thumbs03").innerHTML = ["dm-asbestos", "ctf-face3", "br-anubis"]
      .map((id) => by03.get(id))
      .filter(Boolean)
      .map(
        (m) => `
        <a class="pthumb" href="ut2003/#map=${m.id}" title="Inspect ${esc(m.name)} in UT2003 Map Atlas">
          ${buildThumbSvg(m, "#b57dff")}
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
          ${buildThumbSvg(m, "#38b6ff")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

    // UT3 Portal KPIs & preview thumbs
    $("#kpi3Maps").textContent = fmtInt(cat3.totals.maps);
    $("#kpi3Svgs").textContent = fmtInt(cat3.totals.svgs);
    $("#kpi3Vehicles").textContent = fmtInt(cat3.totals.vehicles);
    $("#kpi3Links").textContent = fmtInt(cat3.totals.navLinks);
    $("#thumbs3").innerHTML = ["dm-deck", "war-torlan", "ctf-coret"]
      .map((id) => by3.get(id))
      .filter(Boolean)
      .map(
        (m) => `
        <a class="pthumb" href="ut3/#map=${m.id}" title="Inspect ${esc(m.name)} in UT3 Map Atlas">
          ${buildThumbSvg(m, "#ff7b29")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

    // UT4 Portal KPIs & preview thumbs
    $("#kpi4Maps").textContent = fmtInt(cat4.totals.maps);
    $("#kpi4Svgs").textContent = fmtInt(cat4.totals.svgs);
    $("#kpi4Things").textContent = fmtInt(cat4.totals.things);
    $("#kpi4Links").textContent = fmtInt(cat4.totals.navLinks);
    $("#thumbs4").innerHTML = ["dm-outpost23", "ctf-face", "dm-chill"]
      .map((id) => by4.get(id))
      .filter(Boolean)
      .map(
        (m) => `
        <a class="pthumb" href="ut4/#map=${m.id}" title="Inspect ${esc(m.name)} in UT4 Map Atlas">
          ${buildThumbSvg(m, "#2ee68a")}
          <span>${esc(m.name)}</span>
        </a>`
      )
      .join("");

    // Classic Remakes — 5-Era Facing Worlds & Deck 16, 4-Era Curse, 3-Era Morbias + Cross-Era Pairs
    const renderHalf = (m, era, href, col, badgeCls) => `
      <a class="remake-half" href="${href}">
        <div class="remake-svg">${buildThumbSvg(m, col)}</div>
        <div class="remake-name-row">
          <span class="remake-map">${esc(m.name)}</span>
          <span class="uni-era ${badgeCls}">${era}</span>
        </div>
        <div class="remake-metrics">
          <span>${fmtInt(m.areaM2)} m²</span>
          <span>ΔZ ${uuToM(m.dims[2], era)} m</span>
          <span>${m.levels}L</span>
        </div>
      </a>`;

    const multiEra = [
      {
        label: "Facing Worlds · Five Generations",
        tag: "UE1 (1999) → UE2 (2002) → UE2 (2004) → UE3 (2007) → UE4",
        cls: "is-penta",
        items: [
          { m: by99.get("ctf-face"), era: "UT99", href: "ut99/#map=ctf-face", col: "#f4b740", cls: "e99" },
          { m: by03.get("ctf-face3"), era: "UT2003", href: "ut2003/#map=ctf-face3", col: "#b57dff", cls: "e03" },
          { m: by04.get("ctf-faceclassic"), era: "UT2004", href: "ut2004/#map=ctf-faceclassic", col: "#38b6ff", cls: "e04" },
          { m: by3.get("ctf-facingworlds"), era: "UT3", href: "ut3/#map=ctf-facingworlds", col: "#ff7b29", cls: "e3" },
          { m: by4.get("ctf-face"), era: "UT4", href: "ut4/#map=ctf-face", col: "#2ee68a", cls: "e4" },
        ],
      },
      {
        label: "Deck 16 · Five Generations (1998 → UT99 → UT2004 → UT3 → UT4)",
        tag: "UE1 (1998) → UE1 (1999) → UE2 (2004) → UE3 (2007) → UE4",
        cls: "is-penta",
        items: [
          { m: byU1.get("dmdeck16"), era: "Unreal", href: "unreal/#map=dmdeck16", col: "#7fe3c8", cls: "eu1" },
          { m: by99.get("dm-deck16-2"), era: "UT99", href: "ut99/#map=dm-deck16-2", col: "#f4b740", cls: "e99" },
          { m: by04.get("dm-deck17"), era: "UT2004", href: "ut2004/#map=dm-deck17", col: "#38b6ff", cls: "e04" },
          { m: by3.get("dm-deck"), era: "UT3", href: "ut3/#map=dm-deck", col: "#ff7b29", cls: "e3" },
          { m: by4.get("dm-decktest"), era: "UT4", href: "ut4/#map=dm-decktest", col: "#2ee68a", cls: "e4" },
        ],
      },
      {
        label: "Curse · Four Generations (1998 → Curse][ → Curse3 → Curse4)",
        tag: "UE1 (1998) → UE1 (1999) → UE2 (2002) → UE2 (2004)",
        cls: "is-quad",
        items: [
          { m: byU1.get("dmcurse"), era: "Unreal", href: "unreal/#map=dmcurse", col: "#7fe3c8", cls: "eu1" },
          { m: by99.get("dm-curse-2"), era: "UT99", href: "ut99/#map=dm-curse-2", col: "#f4b740", cls: "e99" },
          { m: by03.get("dm-curse3"), era: "UT2003", href: "ut2003/#map=dm-curse3", col: "#b57dff", cls: "e03" },
          { m: by04.get("dm-curse4"), era: "UT2004", href: "ut2004/#map=dm-curse4", col: "#38b6ff", cls: "e04" },
        ],
      },
      {
        label: "Morbias · Three Generations (1998 → Morbias][ → UT3)",
        tag: "UE1 (1998) → UE1 (1999) → UE3 (2007)",
        cls: "is-trio",
        items: [
          { m: byU1.get("dmmorbias"), era: "Unreal", href: "unreal/#map=dmmorbias", col: "#7fe3c8", cls: "eu1" },
          { m: by99.get("dm-morbias-2"), era: "UT99", href: "ut99/#map=dm-morbias-2", col: "#f4b740", cls: "e99" },
          { m: by3.get("dm-morbias"), era: "UT3", href: "ut3/#map=dm-morbias", col: "#ff7b29", cls: "e3" },
        ],
      },
    ];

    const pairs = [
      { label: "Torlan", tag: "UE2 Onslaught (2004) → UE3 Warfare (2007)", items: [
        { m: by04.get("ons-torlan"), era: "UT2004", href: "ut2004/#map=ons-torlan", col: "#38b6ff", cls: "e04" },
        { m: by3.get("war-torlan"), era: "UT3", href: "ut3/#map=war-torlan", col: "#ff7b29", cls: "e3" },
      ]},
      { label: "Coret Facility", tag: "UE1 (1999) → UE3 (2007)", items: [
        { m: by99.get("ctf-coret"), era: "UT99", href: "ut99/#map=ctf-coret", col: "#f4b740", cls: "e99" },
        { m: by3.get("ctf-coret"), era: "UT3", href: "ut3/#map=ctf-coret", col: "#ff7b29", cls: "e3" },
      ]},
      { label: "Turbine", tag: "UE1 (1999) → UE3 (2007)", items: [
        { m: by99.get("dm-turbine"), era: "UT99", href: "ut99/#map=dm-turbine", col: "#f4b740", cls: "e99" },
        { m: by3.get("dm-turbine"), era: "UT3", href: "ut3/#map=dm-turbine", col: "#ff7b29", cls: "e3" },
      ]},
      { label: "Lava Giant", tag: "UE1 (1999) → UE2 (2002)", items: [
        { m: by99.get("ctf-lavagiant"), era: "UT99", href: "ut99/#map=ctf-lavagiant", col: "#f4b740", cls: "e99" },
        { m: by03.get("ctf-de-lavagiant2"), era: "UT2003", href: "ut2003/#map=ctf-de-lavagiant2", col: "#b57dff", cls: "e03" },
      ]},
      { label: "Pistola Battle Grounds", tag: "UE2 (2004) → UE4", items: [
        { m: by04.get("ctf-bp2-pistola"), era: "UT2004", href: "ut2004/#map=ctf-bp2-pistola", col: "#38b6ff", cls: "e04" },
        { m: by4.get("ctf-pistola"), era: "UT4", href: "ut4/#map=ctf-pistola", col: "#2ee68a", cls: "e4" },
      ]},
      { label: "Morpheus", tag: "UE1 (1999) → UE2 (2004)", items: [
        { m: by99.get("dm-morpheus"), era: "UT99", href: "ut99/#map=dm-morpheus", col: "#f4b740", cls: "e99" },
        { m: by04.get("dm-morpheus3"), era: "UT2004", href: "ut2004/#map=dm-morpheus3", col: "#38b6ff", cls: "e04" },
      ]},
    ];

    const multiHtml = multiEra
      .filter((t) => t.items.every((x) => x.m))
      .map(
        (t) => `
          <article class="remake-card is-trilogy">
            <div class="remake-head">
              <span class="remake-title">${esc(t.label)}</span>
              <span class="remake-delta">${esc(t.tag)}</span>
            </div>
            <div class="remake-pair ${t.cls}">
              ${t.items.map((x) => renderHalf(x.m, x.era, x.href, x.col, x.cls)).join("")}
            </div>
          </article>`
      )
      .join("");

    const pairHtml = pairs
      .filter((p) => p.items.every((x) => x.m))
      .map(
        (p) => `
          <article class="remake-card">
            <div class="remake-head">
              <span class="remake-title">${esc(p.label)}</span>
              <span class="remake-delta">${esc(p.tag)}</span>
            </div>
            <div class="remake-pair">
              ${p.items.map((x) => renderHalf(x.m, x.era, x.href, x.col, x.cls)).join("")}
            </div>
          </article>`
      )
      .join("");

    $("#remakeGrid").innerHTML = multiHtml + pairHtml;

    // Unified Cross-Era Search across all 433 maps
    const allMaps = [
      ...catU1.maps.map((m) => ({
        ...m,
        era: "Unreal",
        eraCls: "eu1",
        cardCls: "is-unreal",
        strokeCol: "#7fe3c8",
        href: `unreal/#map=${m.id}`,
        hay: `unreal 1998 gold na pali rtnp campaign ${m.campaign?.name || ""} ${m.name} ${m.title} ${m.author} ${m.mode} ${m.song || ""} ${(m.weaponList || []).join(" ")} ${Object.keys(m.monsterFamilies || {}).join(" ")}`.toLowerCase(),
      })),
      ...cat99.maps.map((m) => ({
        ...m,
        era: "UT99",
        eraCls: "e99",
        cardCls: "",
        strokeCol: "#f4b740",
        href: `ut99/#map=${m.id}`,
        hay: `ut99 1999 ${m.name} ${m.title} ${m.author} ${m.mode} ${m.song || ""} ${(m.weaponList || []).join(" ")}`.toLowerCase(),
      })),
      ...cat03.maps.map((m) => ({
        ...m,
        era: "UT2003",
        eraCls: "e03",
        cardCls: "is-ut2k3",
        strokeCol: "#b57dff",
        href: `ut2003/#map=${m.id}`,
        hay: `ut2003 2002 2003 bombing run double domination ${m.name} ${m.title} ${m.author} ${m.mode} ${m.edition || ""} ${m.song || ""} ${(m.weaponList || []).join(" ")}`.toLowerCase(),
      })),
      ...cat04.maps.map((m) => ({
        ...m,
        era: "UT2004",
        eraCls: "e04",
        cardCls: "is-ut2k4",
        strokeCol: "#38b6ff",
        href: `ut2004/#map=${m.id}`,
        hay: `ut2004 2004 ${m.name} ${m.title} ${m.author} ${m.mode} ${m.edition || ""} ${m.song || ""} ${(m.weaponList || []).join(" ")} ${(m.vehicleList || []).join(" ")}`.toLowerCase(),
      })),
      ...cat3.maps.map((m) => ({
        ...m,
        era: "UT3",
        eraCls: "e3",
        cardCls: "is-ut3",
        strokeCol: "#ff7b29",
        href: `ut3/#map=${m.id}`,
        hay: `ut3 ue3 2007 titan black warfare vctf necris axon ${m.name} ${m.title} ${m.mode} ${m.song || ""} ${(m.weaponList || []).join(" ")} ${(m.vehicleList || []).join(" ")} ${(m.powerupList || []).join(" ")}`.toLowerCase(),
      })),
      ...cat4.maps.map((m) => ({
        ...m,
        era: "UT4",
        eraCls: "e4",
        cardCls: "is-ut4",
        strokeCol: "#2ee68a",
        href: `ut4/#map=${m.id}`,
        hay: `ut4 ue4 pre-alpha flag run blitz ${m.name} ${m.title} ${m.author} ${m.mode} ${m.edition || ""} ${(m.weaponList || []).join(" ")}`.toLowerCase(),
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
        resBox.innerHTML = `<div style="grid-column:1/-1;padding:18px;color:var(--muted);font-family:var(--mono);font-size:12px;">No Unreal, UT99, UT2003, UT2004, UT3, or UT4 maps match "${esc(inp.value)}".</div>`;
        return;
      }
      resBox.innerHTML = hits
        .map(
          (m) => `
          <a class="uni-card ${m.cardCls}" href="${m.href}">
            <div class="uni-svg">${buildThumbSvg(m, m.strokeCol)}</div>
            <div class="uni-info">
              <div class="uni-top">
                <span class="uni-era ${m.eraCls}">${m.era}</span>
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
