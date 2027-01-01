/* Map Comparison Lab — data, measurements and link state. No DOM, so scripts/test-compare.mjs can run it in Node. */
(() => {
  "use strict";

  // Metres per unit and run speeds are the same values the six atlas pages use.
  const ERAS = {
    unreal: { label: "Unreal", year: "1998", cls: "eu1", col: "#7fe3c8", upm: 52.5, speed: 400 },
    ut99: { label: "UT99", year: "1999", cls: "e99", col: "#f4b740", upm: 52.5, speed: 400 },
    ut2003: { label: "UT2003", year: "2002", cls: "e03", col: "#b57dff", upm: 52.5, speed: 440 },
    ut2004: { label: "UT2004", year: "2004", cls: "e04", col: "#38b6ff", upm: 52.5, speed: 440 },
    ut3: { label: "UT3", year: "2007", cls: "e3", col: "#ff7b29", upm: 52.5, speed: 440 },
    ut4: { label: "UT4", year: "UE4", cls: "e4", col: "#2ee68a", upm: 100, speed: 940 },
  };

  // Same maps as the "Classics" section of the atlas hub (../hub.js).
  const CLASSICS = [
    { label: "Facing Worlds", maps: ["ut99:ctf-face", "ut2003:ctf-face3", "ut2004:ctf-faceclassic", "ut3:ctf-facingworlds", "ut4:ctf-face"] },
    { label: "Deck 16", maps: ["unreal:dmdeck16", "ut99:dm-deck16-2", "ut2004:dm-deck17", "ut3:dm-deck", "ut4:dm-decktest"] },
    { label: "Curse", maps: ["unreal:dmcurse", "ut99:dm-curse-2", "ut2003:dm-curse3", "ut2004:dm-curse4"] },
    { label: "Morbias", maps: ["unreal:dmmorbias", "ut99:dm-morbias-2", "ut3:dm-morbias"] },
    { label: "Torlan", maps: ["ut2004:ons-torlan", "ut3:war-torlan"] },
    { label: "Coret", maps: ["ut99:ctf-coret", "ut3:ctf-coret"] },
    { label: "Turbine", maps: ["ut99:dm-turbine", "ut3:dm-turbine"] },
    { label: "Lava Giant", maps: ["ut99:ctf-lavagiant", "ut2003:ctf-de-lavagiant2"] },
    { label: "Pistola", maps: ["ut2004:ctf-bp2-pistola", "ut4:ctf-pistola"] },
    { label: "Morpheus", maps: ["ut99:dm-morpheus", "ut2004:dm-morpheus3"] },
  ];

  // ---------- link state ----------
  const DEFAULTS = {
    a: "ut99:ctf-face", b: "ut4:ctf-face",
    view: "3d", mode: "split", scale: "true", align: "auto",
    yaw: null, pitch: 38, zoom: 1, px: 0, py: 0,
    lo: 0, hi: 100, op: 50, rot: 0, show: "wpor",
  };
  const NUM = { yaw: [-180, 180], pitch: [8, 90], zoom: [0.5, 24], px: [-4, 4], py: [-4, 4], lo: [0, 99], hi: [1, 100], op: [0, 100], rot: [-180, 180] };
  const ENUM = { view: ["3d", "plan"], mode: ["split", "overlay"], scale: ["true", "match"], align: ["auto", "centre"] };
  const LAYERS = "whapsor"; // weapons, health, armour, power-ups, spawns, objectives, route

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const wrapDeg = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

  function parseRef(s) {
    const m = /^([a-z0-9]+):([a-z0-9_.\-]+)$/i.exec(String(s || "").trim());
    if (!m) return null;
    const era = m[1].toLowerCase();
    return Object.hasOwn(ERAS, era) ? { era, id: m[2].toLowerCase() } : null;
  }

  function parseState(search) {
    const q = new URLSearchParams(search);
    const s = { ...DEFAULTS };
    for (const k of ["a", "b"]) if (q.has(k)) s[k] = q.get(k);
    for (const k in ENUM) if (ENUM[k].includes(q.get(k))) s[k] = q.get(k);
    for (const k in NUM) {
      const raw = q.get(k);
      if (raw === null || raw.trim() === "" || !Number.isFinite(Number(raw))) continue;
      s[k] = clamp(Number(raw), NUM[k][0], NUM[k][1]);
    }
    if (q.has("show")) s.show = [...LAYERS].filter((c) => q.get("show").includes(c)).join("");
    if (s.lo >= s.hi) { s.lo = DEFAULTS.lo; s.hi = DEFAULTS.hi; }
    return s;
  }

  // The page rounds to these digits too, so a link reproduces the view exactly.
  const DIGITS = { zoom: 3, px: 3, py: 3, yaw: 1, pitch: 1, rot: 1, lo: 0, hi: 0, op: 0 };
  const round = (k, v) => Number(Number(v).toFixed(DIGITS[k]));

  function stateToQuery(s) {
    const out = [`a=${s.a}`, `b=${s.b}`];
    for (const k of ["view", "mode", "scale", "align", "yaw", "pitch", "zoom", "px", "py", "lo", "hi", "op", "rot", "show"]) {
      let v = s[k];
      if (v === null || v === undefined) continue;
      if (k in DIGITS) v = round(k, v);
      if (v === DEFAULTS[k]) continue;
      out.push(`${k}=${encodeURIComponent(v)}`);
    }
    return `?${out.join("&")}`;
  }

  // ---------- helpers ----------
  const median = (arr) => {
    if (!arr.length) return null;
    const s = arr.slice().sort((x, y) => x - y);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const polyArea = (pts) => {
    let a = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
    return Math.abs(a) / 2;
  };
  const dist3 = (p, q) => Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
  const at = (t) => [t.x, t.y, t.z];

  // ---------- height ----------
  function heightStats(det, upm, bins = 12) {
    let zmin = Infinity, zmax = -Infinity, total = 0;
    const fl = [];
    for (const [pts, z] of det.floors) {
      const a = polyArea(pts) / (upm * upm);
      fl.push([z, a]);
      total += a;
      if (z < zmin) zmin = z;
      if (z > zmax) zmax = z;
    }
    if (!fl.length) return null;
    fl.sort((p, q) => p[0] - q[0]);
    const quant = (f) => {
      let acc = 0;
      for (const [z, a] of fl) { acc += a; if (acc >= f * total) return z; }
      return zmax;
    };
    const p10 = quant(0.1), p50 = quant(0.5), p90 = quant(0.9);
    const spanM = (zmax - zmin) / upm;
    const profile = (topM) => {
      const h = new Array(bins).fill(0);
      for (const [z, a] of fl) h[Math.min(bins - 1, Math.floor(((z - zmin) / upm / Math.max(topM, 1e-6)) * bins))] += a;
      return h.map((v) => (total ? v / total : 0));
    };
    return { zmin, zmax, zMedian: p50, spanM, mid80M: (p90 - p10) / upm, profile };
  }

  // ---------- walking ----------
  // A link counts as walking only when its stored length is about as long as the gap it covers.
  // Teleporters, jump pads and some lifts are stored as 0, 100 or 500 units, far below the real gap.
  const isWalkLink = (stored, straight) => stored >= straight * 0.9 - 20;

  function buildGraph(det) {
    const nodes = det.nav?.nodes || [];
    const adj = nodes.map(() => []);
    const seen = new Set();
    let skipped = 0, links = 0;
    for (const [a, b, len] of det.nav?.edges || []) {
      if (!nodes[a] || !nodes[b] || a === b) continue;
      const straight = dist3(nodes[a], nodes[b]);
      const key = a < b ? a * 65536 + b : b * 65536 + a;
      if (!isWalkLink(len, straight)) { skipped++; continue; }
      if (seen.has(key)) continue;
      seen.add(key);
      adj[a].push([b, straight]);
      adj[b].push([a, straight]);
      links++;
    }
    return { nodes, adj, links, skipped };
  }

  // Dijkstra with a binary heap in typed arrays. seeds: [[node, startDistance]]
  function dijkstra(g, seeds) {
    const D = new Float64Array(g.nodes.length).fill(Infinity);
    const prev = new Int32Array(g.nodes.length).fill(-1);
    const cap = 2 * g.links + seeds.length + 1;
    const key = (g.heapKey ||= new Float64Array(cap + 1024)), val = (g.heapVal ||= new Int32Array(cap + 1024));
    let n = 0;
    const push = (d, v) => {
      let i = n++;
      while (i) {
        const p = (i - 1) >> 1;
        if (key[p] <= d) break;
        key[i] = key[p]; val[i] = val[p];
        i = p;
      }
      key[i] = d; val[i] = v;
    };
    for (const [v, d] of seeds) if (d < D[v]) { D[v] = d; push(d, v); }
    while (n) {
      const d = key[0], u = val[0], kd = key[--n], kv = val[n];
      for (let i = 0; n;) {
        let c = 2 * i + 1;
        if (c + 1 < n && key[c + 1] < key[c]) c++;
        if (c >= n || kd <= key[c]) { key[i] = kd; val[i] = kv; break; }
        key[i] = key[c]; val[i] = val[c];
        i = c;
      }
      if (d > D[u]) continue;
      for (const [v, w] of g.adj[u]) {
        const nd = d + w;
        if (nd < D[v]) { D[v] = nd; prev[v] = u; push(nd, v); }
      }
    }
    return { D, prev };
  }

  const SNAP_M = 10;   // a point further than this from any bot path point is not measured
  const ISLAND_M = 6;  // second try: any path point this close (flag stands can be little islands)

  function snap(g, p, upm) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < g.nodes.length; i++) {
      if (!g.adj[i].length) continue;
      const d = dist3(g.nodes[i], p);
      if (d < bd) { bd = d; best = i; }
    }
    return best >= 0 && bd <= SNAP_M * upm ? [[best, bd]] : [];
  }
  function snapWide(g, p, upm) {
    const out = snap(g, p, upm);
    for (let i = 0; i < g.nodes.length; i++) {
      if (!g.adj[i].length) continue;
      const d = dist3(g.nodes[i], p);
      if (d <= ISLAND_M * upm) out.push([i, d]);
    }
    return out;
  }
  const reach = (D, targets) => {
    let best = Infinity, node = -1;
    for (const [n, d] of targets) if (D[n] + d < best) { best = D[n] + d; node = n; }
    return { d: best, node };
  };

  function route(g, p, q, upm) {
    for (const fn of [snap, snapWide]) {
      const S = fn(g, p, upm), T = fn(g, q, upm);
      if (!S.length || !T.length) return null;
      const { D, prev } = dijkstra(g, S);
      const r = reach(D, T);
      if (!Number.isFinite(r.d)) continue;
      const pts = [q];
      for (let n = r.node; n !== -1; n = prev[n]) pts.push(g.nodes[n]);
      pts.push(p);
      return { m: r.d / upm, pts: pts.reverse() };
    }
    return null;
  }

  // The two team bases: flags, else power cores, else ball goals. Needs exactly one per team.
  function teamBases(det) {
    for (const [c, what] of [["flag", "Flag to flag"], ["core", "Core to core"], ["goal", "Goal to goal"]]) {
      const red = det.things.filter((t) => t.c === c && t.tm === 0);
      const blue = det.things.filter((t) => t.c === c && t.tm === 1);
      if (red.length === 1 && blue.length === 1) return { what, red: at(red[0]), blue: at(blue[0]) };
    }
    return null;
  }

  const MAX_SPAWNS = 60;

  function walkStats(det, eraId) {
    const { upm, speed } = ERAS[eraId];
    const g = buildGraph(det);
    const res = { hasPaths: g.links > 0, skipped: g.skipped, base: null, spawnSpawn: null, spawnWeapon: null };
    const secs = (m) => (m * upm) / speed;
    const bases = teamBases(det);
    if (bases) {
      const r = g.links ? route(g, bases.red, bases.blue, upm) : null;
      res.base = {
        what: bases.what,
        straightM: dist3(bases.red, bases.blue) / upm,
        walkM: r ? r.m : null,
        runS: r ? secs(r.m) : null,
        pts: r ? r.pts : null,
      };
    }
    if (!g.links) return res;

    const allSpawns = det.things.filter((t) => t.c === "spawn" || t.c === "start");
    const step = Math.max(1, allSpawns.length / MAX_SPAWNS);
    const spawns = [];
    for (let i = 0; i < allSpawns.length && spawns.length < MAX_SPAWNS; i += step) spawns.push(allSpawns[Math.floor(i)]);
    res.spawnSample = spawns.length;
    res.spawnCount = allSpawns.length;
    const weapons = det.things.filter((t) => t.c === "weapon");
    const sp = spawns.map((t) => snap(g, at(t), upm));
    const wp = weapons.map((t) => snap(g, at(t), upm)).filter((x) => x.length);
    const pair = [], toWeapon = [];
    for (let i = 0; i < sp.length; i++) {
      if (!sp[i].length) continue;
      const { D } = dijkstra(g, sp[i]);
      for (let j = i + 1; j < sp.length; j++) {
        const r = reach(D, sp[j]).d;
        if (Number.isFinite(r)) pair.push(r / upm);
      }
      let best = Infinity;
      for (const w of wp) best = Math.min(best, reach(D, w).d);
      if (Number.isFinite(best)) toWeapon.push(best / upm);
    }
    const nPairs = (spawns.length * (spawns.length - 1)) / 2;
    if (pair.length) {
      const m = median(pair);
      res.spawnSpawn = { m, runS: secs(m), maxM: pair.reduce((x, y) => Math.max(x, y), 0), n: pair.length, of: nPairs, sampled: spawns.length < allSpawns.length };
    }
    if (toWeapon.length) {
      const m = median(toWeapon);
      res.spawnWeapon = { m, runS: secs(m), n: toWeapon.length, of: spawns.length };
    }
    return res;
  }

  // ---------- pickups ----------
  const CATS = [
    ["spawn", "Spawn points"], ["weapon", "Weapons"], ["ammo", "Ammo"], ["health", "Health"], ["armor", "Armour"],
    ["powerup", "Power-ups"], ["adrenaline", "Adrenaline"], ["vehicle", "Vehicles"], ["turret", "Turrets"],
    ["jumppad", "Jump pads"], ["teleporter", "Teleporters"], ["monster", "Monsters"],
  ];
  // Only different labels for one and the same item are merged. Successors (Ripper, Razorjack…) stay apart.
  const SAME = {
    "ges bio rifle": "Bio Rifle", gesbiorifle: "Bio Rifle", "bio-rifle": "Bio Rifle", "bio rifle": "Bio Rifle",
    eightball: "Rocket Launcher", asmd: "ASMD Shock Rifle", "damage amplifier": "Damage Amplifier",
    "udamage amplifier": "Damage Amplifier", "damage amp": "Damage Amplifier", "antigrav boots": "Jump Boots",
    health: "Health Pack", "big keg o' health": "Big Keg O' Health", "player spawn": "Spawn (no team)",
    spawn: "Spawn (no team)", "player start": "Spawn (no team)", "level start": "Level start",
    newweaponbase: "Weapon base (type not stored)", newhealthcharger: "Health charger", newsuperhealthcharger: "Super health charger",
  };
  const AMMO = [
    [/flak/, "Flak"], [/bio|sludge/, "Bio"], [/shock|asmd/, "Shock / ASMD"], [/rocket|rlammo/, "Rockets"],
    [/rifle|sniper|lightning/, "Sniper"], [/pammo/, "Pulse"], [/link/, "Link"], [/razor|blade/, "Blades"],
    [/mini|bullet|eclip|shells|enforcer/, "Minigun / bullets"], [/stinger/, "Stinger"], [/grenade|glammo/, "Grenades"], [/a ?v ?ri ?l/, "AVRiL"],
    [/assault/, "Assault rifle"], [/^mine/, "Mines"], [/warhead/, "Redeemer warheads"],
  ];
  // Some games mark every deathmatch spawn as "red". Colours mean something only if both teams have spawns.
  const hasTeamSpawns = (det) => [0, 1].every((tm) => det.things.some((t) => t.c === "spawn" && t.tm === tm));

  function itemName(t, eraId, teams = true) {
    const raw = String(t.l || t.cls || "?");
    if (t.c === "ammo") {
      const low = raw.toLowerCase();
      if (eraId === "ut3" && low === "bio rifle") return "Ammo: Bio";
      for (const [re, name] of AMMO) if (re.test(low)) return `Ammo: ${name}`;
      return `Ammo: ${raw}`;
    }
    if (/^weapon locker/i.test(raw)) return "Weapon locker";
    const base = raw.replace(/\s*\(\+\d+[^)]*\)\s*$/, "");
    if (t.c === "spawn") {
      if (!teams) return "Spawn (no team)";
      if (/^red/i.test(base)) return "Spawn (red)";
      if (/^blue/i.test(base)) return "Spawn (blue)";
    }
    return SAME[base.toLowerCase()] || base;
  }

  function diffItems(detA, eraA, detB, eraB) {
    const count = (det, era) => {
      const m = new Map(), teams = hasTeamSpawns(det);
      for (const t of det.things) {
        const c = t.c === "start" ? "spawn" : t.c;
        if (!m.has(c)) m.set(c, new Map());
        const name = itemName(t, era, teams);
        m.get(c).set(name, (m.get(c).get(name) || 0) + 1);
      }
      return m;
    };
    const A = count(detA, eraA), B = count(detB, eraB);
    const sum = (m) => (m ? [...m.values()].reduce((x, y) => x + y, 0) : 0);
    return CATS.map(([c, label]) => {
      const a = A.get(c), b = B.get(c);
      const names = new Set([...(a?.keys() || []), ...(b?.keys() || [])]);
      const items = [...names]
        .map((n) => ({ name: n, a: a?.get(n) || 0, b: b?.get(n) || 0 }))
        .sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b) || x.name.localeCompare(y.name));
      return { c, label, a: sum(a), b: sum(b), items };
    }).filter((g) => g.a || g.b);
  }

  // ---------- alignment ----------
  const centreOf = (det, hs) => [(det.bounds[0] + det.bounds[3]) / 2, (det.bounds[1] + det.bounds[4]) / 2, hs.zMedian];
  const radiusM = (det, upm) => Math.hypot(det.bounds[3] - det.bounds[0], det.bounds[4] - det.bounds[1]) / 2 / upm;

  /* Frames put both maps into one view space: v = Rot(rot) * (p - c) * k.
   * side = { det, upm, hs }; quarter = rotation picked from the footprint when there are no team bases. */
  function makeFrames(A, B, { align, scale, rot, quarter = 0 }) {
    const rA = Math.max(1, radiusM(A.det, A.upm)), rB = Math.max(1, radiusM(B.det, B.upm));
    const ba = teamBases(A.det), bb = teamBases(B.det);
    const byBases = align === "auto" && ba && bb;
    const mid = (x) => [0, 1, 2].map((i) => (x.red[i] + x.blue[i]) / 2);
    const head = (x) => Math.atan2(x.blue[1] - x.red[1], x.blue[0] - x.red[0]);
    const flat = (x) => Math.hypot(x.blue[0] - x.red[0], x.blue[1] - x.red[1]);
    let phi = (rot * Math.PI) / 180;
    let cA = centreOf(A.det, A.hs), cB = centreOf(B.det, B.hs), ratio = rA / rB;
    if (byBases) {
      cA = mid(ba); cB = mid(bb);
      phi += head(ba) - head(bb);
      if (flat(ba) > 1 && flat(bb) > 1) ratio = flat(ba) / A.upm / (flat(bb) / B.upm);
    } else if (align === "auto") phi += (quarter * Math.PI) / 2;
    // Radius seen from the alignment centre, so nothing starts outside the picture.
    const far = (s, c) => {
      const b = s.det.bounds;
      return Math.max(...[[0, 1], [0, 4], [3, 1], [3, 4]].map(([i, j]) => Math.hypot(b[i] - c[0], b[j] - c[1]))) / s.upm;
    };
    const sB = scale === "match" ? ratio : 1;
    const R = Math.max(far(A, cA), far(B, cB) * sB, 1);
    return {
      how: byBases ? "bases" : align === "auto" ? "footprint" : "centre",
      a: { c: cA, rot: 0, k: 1 / A.upm / R },
      b: { c: cB, rot: phi, k: sB / B.upm / R },
      sizeB: sB,
    };
  }

  const toView = (f, x, y, z) => {
    const dx = (x - f.c[0]) * f.k, dy = (y - f.c[1]) * f.k;
    const c = Math.cos(f.rot), s = Math.sin(f.rot);
    return [dx * c - dy * s, (z - f.c[2]) * f.k, dx * s + dy * c];
  };

  // Heading that lays the long side of map A across the screen.
  function defaultYaw(A) {
    const b = teamBases(A.det);
    if (b) return wrapDeg((-Math.atan2(b.blue[1] - b.red[1], b.blue[0] - b.red[0]) * 180) / Math.PI);
    const bd = A.det.bounds;
    return bd[4] - bd[1] > bd[3] - bd[0] ? 90 : 0;
  }

  globalThis.CompareCore = {
    ERAS, CLASSICS, DEFAULTS, NUM, LAYERS, round, clamp, wrapDeg, parseRef, parseState, stateToQuery,
    heightStats, buildGraph, route, teamBases, walkStats, hasTeamSpawns, itemName, diffItems, makeFrames, toView, defaultYaw,
  };
})();
