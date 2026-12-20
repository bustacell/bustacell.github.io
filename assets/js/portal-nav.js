/* bustacell.github.io — Unified Collapsible Sidebar Navigation
 * Slim persistent rail on desktop (60px -> 268px), slide-out drawer on mobile.
 * Intentionally excludes unlisted dashboards (/insights, /youtube) and removes ~ / ⌘K modals.
 */
(() => {
  "use strict";

  const body = document.body;
  const CURRENT = body.dataset.portalPage || "";
  const ROOT = body.dataset.portalRoot !== undefined ? body.dataset.portalRoot : "./";
  const SITE = body.dataset.portalSite === "obs" ? "obs" : "main";

  const BASES = {
    main: "https://bustacell.github.io/",
    obs: "https://unreal-observatory.github.io/",
  };
  const on = (site, rel) => (site === SITE ? ROOT + rel : BASES[site] + rel);
  const M = (rel) => on("main", rel);
  const O = (rel) => on("obs", rel);

  const ERAS = [
    { id: "unreal", code: "U1", name: "Unreal", year: "1998", maps: 103, accent: "#7fe3c8" },
    { id: "ut99",   code: "99", name: "UT99",   year: "1999", maps: 64,  accent: "#f4b740" },
    { id: "ut2003", code: "03", name: "UT2003", year: "2002", maps: 53,  accent: "#b57dff" },
    { id: "ut2004", code: "04", name: "UT2004", year: "2004", maps: 119, accent: "#38b6ff" },
    { id: "ut3",    code: "U3", name: "UT3",    year: "2007", maps: 62,  accent: "#ff7b29" },
    { id: "ut4",    code: "U4", name: "UT4",    year: "UE4",  maps: 32,  accent: "#2ee68a" },
  ];

  // Detect active era from CURRENT (e.g. "era-ut99", "toolkit-ut99", "map-atlas-ut99")
  const activeEraId = (() => {
    for (const e of ERAS) {
      if (
        CURRENT === `era-${e.id}` ||
        CURRENT === `toolkit-${e.id}` ||
        CURRENT === `map-atlas-${e.id}`
      ) {
        return e.id;
      }
    }
    return "";
  })();

  const ICONS = {
    panel: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3" width="15" height="14" rx="2.5"/><path d="M7.5 3v14"/><path d="M11 8l2 2-2 2"/></svg>`,
    menu: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13"/></svg>`,
    home: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5L10 3.5l7 6"/><path d="M5 8.5v7.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8.5"/></svg>`,
    toolkit: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"/><path d="M6.5 8l2.5 2-2.5 2"/><path d="M11 12h3"/></svg>`,
    atlas: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5.2L7.5 3.5l5 2 5-1.7v11l-5 1.7-5-2-5 1.7v-11z"/><path d="M7.5 3.5v11"/><path d="M12.5 5.5v11"/></svg>`,
    discords: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5v6A2.5 2.5 0 0 1 13.5 14H8l-3.5 3v-3H6.5A2.5 2.5 0 0 1 4 11.5v-6z"/></svg>`,
    race: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 3v14"/><path d="M4.5 4h10l-2.2 3.5L14.5 11h-10"/></svg>`,
    obs: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3"/><path d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5"/><path d="M17.5 10a7.5 7.5 0 0 1-7.5 7.5"/><path d="M10 17.5A7.5 7.5 0 0 1 2.5 10"/><path d="M2.5 10A7.5 7.5 0 0 1 10 2.5" stroke-dasharray="2.5 2.5"/></svg>`,
    chevron: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>`,
  };

  body.classList.add("has-snav");

  // Scrim for click-away collapse
  const scrim = document.createElement("div");
  scrim.className = "snav-scrim";
  scrim.setAttribute("aria-hidden", "true");

  // Build Sidebar DOM
  const aside = document.createElement("aside");
  aside.className = "snav";
  aside.id = "siteSidebar";
  aside.setAttribute("aria-label", "Site navigation");

  const renderEraItem = (e) => {
    const isEraHub = CURRENT === `era-${e.id}`;
    const isTk = CURRENT === `toolkit-${e.id}`;
    const isAt = CURRENT === `map-atlas-${e.id}`;
    const isAny = isEraHub || isTk || isAt;
    return `
      <div class="snav-item-wrap${isAny ? " is-sub-open" : ""}" style="--item-accent:${e.accent}">
        <div class="snav-row">
          <a class="snav-link${isAny ? " is-active" : ""}" href="${M(e.id + "/")}" data-tooltip="${e.name} (${e.year})"${isEraHub ? ' aria-current="page"' : ""}>
            <span class="snav-era-badge" aria-hidden="true">${e.code}</span>
            <span class="snav-label">${e.name}</span>
            <span class="snav-meta">${e.year}</span>
          </a>
          <button type="button" class="snav-caret-btn" data-snav-sub aria-expanded="${isAny ? "true" : "false"}" aria-label="Toggle ${e.name} links">
            ${ICONS.chevron}
          </button>
        </div>
        <div class="snav-sublist">
          <a class="snav-sublink${isEraHub ? " is-active" : ""}" href="${M(e.id + "/")}"${isEraHub ? ' aria-current="page"' : ""}>
            <span>Era Overview</span><span>/${e.id}/</span>
          </a>
          <a class="snav-sublink${isTk ? " is-active" : ""}" href="${M("toolkit/" + e.id + "/")}"${isTk ? ' aria-current="page"' : ""}>
            <span>AI Toolkit</span><span>MIT</span>
          </a>
          <a class="snav-sublink${isAt ? " is-active" : ""}" href="${M("map-atlas/" + e.id + "/")}"${isAt ? ' aria-current="page"' : ""}>
            <span>Map Atlas</span><span>${e.maps}</span>
          </a>
        </div>
      </div>
    `;
  };

  aside.innerHTML = `
    <div class="snav-top">
      <a class="snav-brand" href="${M("")}" aria-label="bustacell home">
        <img src="${M("assets/img/logo-96.png")}" alt="" width="26" height="26">
        <span class="snav-brand-text">
          <span class="snav-brand-name">BUSTACELL</span>
          <span class="snav-brand-sub">UNREAL · 1998—2026</span>
        </span>
      </a>
      <button type="button" class="snav-toggle" id="snavToggleBtn" aria-expanded="false" aria-controls="siteSidebar" aria-label="Expand navigation sidebar" title="Toggle sidebar">
        ${ICONS.panel}
      </button>
    </div>

    <nav class="snav-body" aria-label="Primary site sections">
      <div class="snav-group">
        <a class="snav-link${CURRENT === "home" ? " is-active" : ""}" href="${M("")}" data-tooltip="Home · Six Eras" style="--item-accent:#f4b740"${CURRENT === "home" ? ' aria-current="page"' : ""}>
          <span class="snav-ico">${ICONS.home}</span>
          <span class="snav-label">Home</span>
          <span class="snav-meta">6 Eras</span>
        </a>
      </div>

      <div class="snav-group">
        <span class="snav-section-label">Unreal Eras</span>
        ${ERAS.map(renderEraItem).join("")}
      </div>

      <div class="snav-group">
        <span class="snav-section-label">Compare All 6 Eras</span>
        <a class="snav-link${CURRENT === "toolkit" ? " is-active" : ""}" href="${M("toolkit/")}" data-tooltip="All 6 AI Toolkits" style="--item-accent:#f4b740"${CURRENT === "toolkit" ? ' aria-current="page"' : ""}>
          <span class="snav-ico">${ICONS.toolkit}</span>
          <span class="snav-label">AI Toolkits</span>
          <span class="snav-meta">6 Repos</span>
        </a>
        <a class="snav-link${CURRENT === "map-atlas" ? " is-active" : ""}" href="${M("map-atlas/")}" data-tooltip="433-Map Atlas Hub" style="--item-accent:#38b6ff"${CURRENT === "map-atlas" ? ' aria-current="page"' : ""}>
          <span class="snav-ico">${ICONS.atlas}</span>
          <span class="snav-label">Map Atlas</span>
          <span class="snav-meta">433</span>
        </a>
      </div>

      <div class="snav-group">
        <span class="snav-section-label">Community &amp; Features</span>
        <a class="snav-link${CURRENT === "discords" ? " is-active" : ""}" href="${M("discords/")}" data-tooltip="UT99 Discords (20)" style="--item-accent:#6c7aff"${CURRENT === "discords" ? ' aria-current="page"' : ""}>
          <span class="snav-ico">${ICONS.discords}</span>
          <span class="snav-label">UT99 Discords</span>
          <span class="snav-meta">20</span>
        </a>
        <a class="snav-link${CURRENT === "50-caps" ? " is-active" : ""}" href="${M("50-caps-one-race/")}" data-tooltip="50 Caps, One Race" style="--item-accent:#ff5a48"${CURRENT === "50-caps" ? ' aria-current="page"' : ""}>
          <span class="snav-ico">${ICONS.race}</span>
          <span class="snav-label">50 Caps, One Race</span>
          <span class="snav-meta">3D</span>
        </a>
      </div>
    </nav>

    <div class="snav-foot">
      <a class="snav-obs-card" href="${O("")}" target="_blank" rel="noopener" data-tooltip="Unreal Observatory · Bots &amp; Audio ↗" title="Unreal Observatory — 387 Bots &amp; 182 Soundtracks">
        <span class="snav-ico" style="color:#ff8c38">${ICONS.obs}</span>
        <span class="snav-obs-text">
          <strong>Unreal Observatory ↗</strong>
          <span>387 Bots · 182 Tracks</span>
        </span>
      </a>
      <div class="snav-foot-links">
        <a href="https://github.com/bustacell" target="_blank" rel="noopener">GitHub ↗</a>
        <a href="https://www.youtube.com/channel/UC4-L5hYz8TsFAzuUN4xvjNg" target="_blank" rel="noopener">YouTube ↗</a>
      </div>
    </div>
  `;

  body.appendChild(scrim);
  body.appendChild(aside);

  // Normalize any existing [data-pnav-open] header buttons into clean mobile menu toggles
  const openTriggers = [...document.querySelectorAll("[data-pnav-open]")];
  openTriggers.forEach((btn) => {
    btn.setAttribute("aria-controls", "siteSidebar");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Open navigation menu");
    if (btn.classList.contains("pnav-trigger")) {
      btn.innerHTML = `${ICONS.menu}`;
      btn.title = "Navigation menu";
    }
  });

  // Fallback floating mobile trigger if a page had no [data-pnav-open] button
  let floatBtn = null;
  if (!openTriggers.length) {
    floatBtn = document.createElement("button");
    floatBtn.type = "button";
    floatBtn.className = "snav-float-btn is-visible";
    floatBtn.setAttribute("aria-label", "Open navigation menu");
    floatBtn.setAttribute("aria-controls", "siteSidebar");
    floatBtn.setAttribute("aria-expanded", "false");
    floatBtn.innerHTML = ICONS.menu;
    body.appendChild(floatBtn);
    openTriggers.push(floatBtn);
  }

  const toggleBtn = aside.querySelector("#snavToggleBtn");
  let isExpanded = false;
  let lastOpener = null;

  const setExpanded = (next, opener = null) => {
    isExpanded = Boolean(next);
    aside.classList.toggle("is-expanded", isExpanded);
    scrim.classList.toggle("is-open", isExpanded);
    toggleBtn?.setAttribute("aria-expanded", String(isExpanded));
    toggleBtn?.setAttribute("aria-label", isExpanded ? "Collapse navigation sidebar" : "Expand navigation sidebar");
    openTriggers.forEach((b) => b.setAttribute("aria-expanded", String(isExpanded)));
    if (isExpanded) {
      lastOpener = opener || document.activeElement;
    } else if (lastOpener && typeof lastOpener.focus === "function" && window.innerWidth < 960) {
      lastOpener.focus();
      lastOpener = null;
    }
  };

  toggleBtn?.addEventListener("click", () => setExpanded(!isExpanded, toggleBtn));
  openTriggers.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      setExpanded(!isExpanded, btn);
    });
  });
  scrim.addEventListener("click", () => setExpanded(false));

  // Era sub-menu toggles
  aside.querySelectorAll("[data-snav-sub]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const wrap = btn.closest(".snav-item-wrap");
      if (!wrap) return;
      const open = wrap.classList.toggle("is-sub-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  // Escape closes expanded sidebar
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isExpanded) {
      e.preventDefault();
      setExpanded(false);
    }
  });

  // Expose minimal API if any page wants to inspect active era
  window.BUSTACELL_NAV = {
    activeEraId,
    open: () => setExpanded(true),
    close: () => setExpanded(false),
    toggle: () => setExpanded(!isExpanded),
  };
})();
