/* Unreal Discoveries: header state and "Surprise me".
 * /discover/?random=1 replaces itself with the chosen page, so Back returns to where the visitor came from.
 * The button on this page navigates normally, so Back returns here.
 */
(() => {
  "use strict";

  const root = document.documentElement;
  const SEEN_KEY = "bustacell.discover.seen";
  const SEEN_MAX = 250;
  const ERAS = [...document.querySelectorAll(".dc-table [data-era]")].map((row) => ({
    id: row.dataset.era,
    maps: Number(row.querySelector('[data-v="maps"]').textContent.replace(/\D/g, "")),
  }));

  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---- what can be picked ---- */
  const abs = (href) => new URL(href, location.origin + location.pathname).href;
  const pool = { map: [], investigation: [], film: [], download: [], comparison: [] };
  const add = (kind, href) => {
    const url = abs(href);
    if (pool[kind] && !pool[kind].includes(url)) pool[kind].push(url);
  };
  document.querySelectorAll("[data-kind]:not([data-no-surprise])").forEach((card) => {
    const link = card.querySelector("h2 a, h3 a");
    if (link) add(card.dataset.kind, link.getAttribute("href"));
  });
  const extra = JSON.parse(document.getElementById("surprisePool").textContent);
  for (const [kind, urls] of Object.entries(extra)) urls.forEach((url) => add(kind, url));

  /* ---- memory: [kind, url] pairs, newest last ---- */
  let seen = [];
  const readSeen = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(SEEN_KEY));
      if (Array.isArray(saved)) seen = saved.filter((e) => Array.isArray(e) && e.length === 2);
    } catch { /* storage blocked or damaged: repeats are avoided within this page view only */ }
  };
  const remember = (kind, url) => {
    seen = [...seen.filter((e) => e[1] !== url), [kind, url]].slice(-SEEN_MAX);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch { /* see readSeen */ }
  };

  const any = (list) => list[Math.floor(Math.random() * list.length)];
  // Unseen first. When everything of a kind was seen, take one from the older half.
  const fresh = (urls) => {
    const order = new Map(seen.map((e, i) => [e[1], i]));
    const unseen = urls.filter((url) => !order.has(url));
    if (unseen.length) return any(unseen);
    const old = [...urls].sort((a, b) => order.get(a) - order.get(b));
    return any(old.slice(0, Math.max(1, Math.floor(old.length / 2))));
  };

  // Every map has the same chance: games are weighted by their map count, then one catalogue is loaded.
  const pickMap = async () => {
    let n = Math.random() * ERAS.reduce((sum, e) => sum + e.maps, 0);
    const era = ERAS.find((e) => (n -= e.maps) < 0) || ERAS[0];
    const res = await fetch(abs(`../map-atlas/${era.id}/data/catalog.json`), { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`catalogue ${era.id}: ${res.status}`);
    const { maps } = await res.json();
    return fresh(maps.map((m) => abs(`../map-atlas/${era.id}/#map=${encodeURIComponent(m.id)}`)));
  };

  const pick = async () => {
    readSeen();
    const last = seen.length ? seen[seen.length - 1][0] : "";
    const kinds = Object.keys(pool).filter((k) => k !== last && (k === "map" || pool[k].length));
    let kind = any(kinds);
    let url;
    if (kind === "map") {
      try { url = await pickMap(); } catch { kind = any(kinds.filter((k) => k !== "map")); }
    }
    url = url || fresh(pool[kind]);
    remember(kind, url);
    return url;
  };

  /* ---- buttons ---- */
  const buttons = [...document.querySelectorAll("[data-surprise]")];
  const status = document.querySelector("[data-surprise-status]");
  const hint = status.textContent;
  let busy = false;
  const setBusy = (on) => {
    busy = on;
    buttons.forEach((b) => (on ? b.setAttribute("aria-disabled", "true") : b.removeAttribute("aria-disabled")));
    status.textContent = on ? "Picking something for you…" : hint;
  };
  buttons.forEach((b) => b.addEventListener("click", async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; // new tab: ?random=1 does the work there
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try { location.assign(await pick()); } catch { setBusy(false); }
  }));
  // Coming back from the browser's page cache
  window.addEventListener("pageshow", (e) => { if (e.persisted) setBusy(false); });

  /* ---- /discover/?random=1 ---- */
  if (new URLSearchParams(location.search).get("random") === "1") {
    const note = document.createElement("p");
    note.className = "dc-picking";
    note.setAttribute("role", "status");
    note.textContent = "Picking something for you…";
    document.body.append(note);
    const showPage = () => {
      root.classList.remove("is-picking");
      note.remove();
      history.replaceState(null, "", location.pathname);
    };
    pick().then((url) => {
      // If the target never answers, the page must not stay blank.
      setTimeout(showPage, 8000);
      location.replace(url);
    }).catch(showPage);
  }
})();
