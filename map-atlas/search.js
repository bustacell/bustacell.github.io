/* Map Atlas Hub — cross-era search engine (no DOM, no dependencies).
 * Every match comes from the map's own catalog entry. Nothing is attached to a whole game except its name and year.
 * Loaded as a classic script (window.AtlasSearch) and by scripts/test-search.mjs. */
(function (root) {
  "use strict";

  const GAMES = [
    { key: "unreal", label: "Unreal", names: ["unreal", "unreal gold", "unreal 1998", "1998", "ue1"] },
    { key: "ut99", label: "UT99", names: ["ut99", "ut 99", "ut1999", "1999", "unreal tournament 99", "unreal tournament 1999", "ue1"] },
    { key: "ut2003", label: "UT2003", names: ["ut2003", "ut 2003", "ut2k3", "2k3", "2002", "2003", "unreal tournament 2003", "ue2"] },
    { key: "ut2004", label: "UT2004", names: ["ut2004", "ut 2004", "ut2k4", "2k4", "2004", "unreal tournament 2004", "ue2"] },
    { key: "ut3", label: "UT3", names: ["ut3", "ut 3", "2007", "unreal tournament 3", "ue3"] },
    { key: "ut4", label: "UT4", names: ["ut4", "ut 4", "unreal tournament 4", "ue4"] },
  ];

  const MODES = [
    { key: "DM", label: "Deathmatch", names: ["dm", "deathmatch", "death match"] },
    { key: "CTF", label: "Capture the Flag", names: ["ctf", "capture the flag"] },
    { key: "VCTF", label: "Vehicle CTF", names: ["vctf", "vehicle ctf", "vehicle capture the flag"] },
    { key: "DOM", label: "Domination", names: ["dom", "domination"] },
    { key: "AS", label: "Assault", names: ["as", "assault"] },
    { key: "BR", label: "Bombing Run", names: ["br", "bombing run", "bombing"] },
    { key: "ONS", label: "Onslaught", names: ["ons", "onslaught"] },
    { key: "WAR", label: "Warfare", names: ["war", "warfare"] },
    { key: "FR", label: "Flag Run", names: ["fr", "flag run", "flagrun", "blitz"] },
    { key: "SP", label: "Single Player", names: ["sp", "single player", "singleplayer", "campaign"] },
    { key: "MISC", label: "Misc", names: ["misc"] },
  ];

  // Same lineages as the Classics section: a remake is also found by the name of its original.
  const ALIASES = {
    "unreal:dmdeck16": "Deck 16",
    "ut99:dm-deck16-2": "Deck 16",
    "ut2004:dm-deck17": "Deck 16",
    "ut3:dm-deck": "Deck 16",
    "ut4:dm-decktest": "Deck 16",
    "ut99:ctf-face": "Face Facing Worlds",
    "ut2003:ctf-face3": "Face Facing Worlds",
    "ut2004:ctf-face3": "Face Facing Worlds",
    "ut2004:ctf-faceclassic": "Face Facing Worlds",
    "ut3:ctf-facingworlds": "Face Facing Worlds",
    "ut4:ctf-face": "Face Facing Worlds",
  };

  // Ignored next to real terms ("maps with the Redeemer").
  const FILLER = new Set(["a", "an", "and", "the", "of", "in", "on", "with", "for", "map", "maps"]);
  const MAX_TERMS = 24;

  /** Lower-case words. "][" is Epic's way to write II, so Deck16][ becomes "deck16 2". */
  const plain = (s) =>
    String(s ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f'’`]/g, "")
      .replace(/\]\[/g, " 2 ")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();

  /** Same, with CamelCase and letter/digit borders split: LavaGiant2 becomes "lava giant 2". */
  const split = (s) =>
    plain(
      String(s ?? "")
        .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
        .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
        .replace(/(\p{L})(\p{N})/gu, "$1 $2")
        .replace(/(\p{N})(\p{L})/gu, "$1 $2")
    );

  const compact = (s) => plain(s).replace(/ /g, "");
  const words = (list) => {
    const out = new Set();
    for (const s of list) {
      for (const w of `${plain(s)} ${split(s)}`.split(" ")) if (w) out.add(w);
      const c = compact(s);
      if (c) out.add(c);
    }
    return [...out];
  };

  function buildPhrases(defs) {
    const phrases = new Map();
    for (const d of defs) {
      for (const n of d.names) {
        if (!phrases.has(n)) phrases.set(n, []);
        phrases.get(n).push(d.key);
      }
    }
    return phrases;
  }
  const GAME_PHRASES = buildPhrases(GAMES);
  const TOURNAMENTS = GAMES.slice(1).map((g) => g.key);
  GAME_PHRASES.set("ut", TOURNAMENTS);
  GAME_PHRASES.set("unreal tournament", TOURNAMENTS);
  const MODE_PHRASES = buildPhrases(MODES);
  MODE_PHRASES.set("double domination", ["DOM"]);

  /** catalogs: { ut99: catalog, … }. Missing games are simply not searched. */
  function createIndex(catalogs) {
    const entries = [];
    const itemPhrases = new Set();
    GAMES.forEach((g, gameOrder) => {
      for (const map of catalogs[g.key]?.maps || []) {
        const items = [...(map.weaponList || []), ...(map.vehicleList || []), ...(map.powerupList || [])]
          .filter((x) => x !== "NewWeaponBase"); // empty spawner class, not a weapon
        for (const it of items) {
          const p = plain(it);
          if (p.includes(" ")) itemPhrases.add(p);
        }
        const core = String(map.name).replace(/^(?:(?:vctf|ctf|dm|dom|as|br|ons|war|fr)-|Dm(?=[A-Z]))/i, "");
        entries.push({
          map,
          game: g.key,
          gameOrder,
          mode: map.mode,
          core: compact(core),
          full: compact(map.name),
          titleFull: compact(map.title),
          name: words([map.name, core]),
          title: words([map.title]),
          alias: words([ALIASES[`${g.key}:${map.id}`] || ""]),
          edition: words([map.edition || ""]),
          items: words(items.concat(map.hasUDamage ? ["UDamage"] : [])),
          itemText: items.map((x) => ` ${plain(x)} | ${split(x)} |`).join(""),
          rest: words([
            map.author || "",
            map.song || "",
            map.campaign?.name || "",
            map.campaign?.name === "Return to Na Pali" ? "RTNP" : "",
            ...Object.keys(map.monsterFamilies || {}),
          ]),
        });
      }
    });
    return { entries, itemPhrases };
  }

  /** Splits a query into games, modes, item names ("assault rifle") and free words. */
  function parse(query, itemPhrases = new Set()) {
    const tokens = plain(query).split(" ").filter(Boolean).slice(0, MAX_TERMS);
    const out = { games: new Set(), modes: new Set(), items: [], words: [], doubleDom: false, empty: !tokens.length };
    const filler = [];
    for (let i = 0; i < tokens.length; ) {
      let used = 0;
      for (let n = Math.min(5, tokens.length - i); n > 0 && !used; n--) {
        const p = tokens.slice(i, i + n).join(" ");
        if (itemPhrases.has(p)) out.items.push(p);
        else if (GAME_PHRASES.has(p)) GAME_PHRASES.get(p).forEach((k) => out.games.add(k));
        else if (MODE_PHRASES.has(p)) {
          if (p === "double domination") out.doubleDom = true;
          MODE_PHRASES.get(p).forEach((k) => out.modes.add(k));
        }
        else continue;
        used = n;
      }
      if (!used) {
        (FILLER.has(tokens[i]) ? filler : out.words).push(tokens[i]);
        used = 1;
      }
      i += used;
    }
    if (!out.words.length && !out.items.length && !out.games.size && !out.modes.size) out.words = filler;
    return out;
  }

  const startsAny = (list, w) => list.some((t) => t.startsWith(w));

  // Unfinished words: "warf" already finds Warfare, "ut2" finds UT2003 and UT2004.
  function unfinished(phrases, w) {
    const keys = new Set();
    if (w.length < 3 || /^\d/.test(w) || FILLER.has(w)) return keys;
    for (const [p, ks] of phrases) {
      if (p.split(" ").some((x) => x.length > w.length && x.startsWith(w))) ks.forEach((k) => keys.add(k));
      else if (p.includes(" ") && p.split(" ").includes(w) && !GAME_PHRASES.has(p)) ks.forEach((k) => keys.add(k));
    }
    return keys;
  }

  /** 0 = this word is nowhere on the map. */
  function scoreWord(e, w, soft) {
    if (e.name.includes(w)) return 60;
    if (e.title.includes(w)) return 50;
    if (startsAny(e.name, w)) return 40;
    if (startsAny(e.title, w)) return 35;
    if (w === "ii" && e.name.includes("2")) return 35;
    if (w.length >= 4 && (e.full.includes(w) || e.titleFull.includes(w))) return 25;
    if (startsAny(e.alias, w)) return 20;
    if (e.edition.includes(w)) return 8;
    // Lone digits and letters would hit half the songs, weapons and editions ("2" in "UT2004 Stock").
    if (w.length < 2 || /^\d+$/.test(w)) return 0;
    if (startsAny(e.edition, w)) return 8;
    if (startsAny(e.items, w)) return 10;
    const originalDom = e.game === "ut99" && e.mode === "DOM" && "double".startsWith(w);
    if ((!originalDom && soft.modes.has(e.mode)) || soft.games.has(e.game)) return 9;
    if (startsAny(e.rest, w)) return 6;
    return 0;
  }

  /**
   * search(index, { q, game, mode }) → { hits, games, modes, active }
   * games / modes hold the number of matches per filter value, each ignoring its own filter.
   */
  function search(index, { q = "", game = "", mode = "" } = {}) {
    const typed = String(q).trim() !== "";
    const active = typed || !!game || !!mode;
    const query = parse(q, index.itemPhrases);
    const joined = query.words.join("");
    const whole = compact(q);
    const soft = query.words.map((w) => ({ games: unfinished(GAME_PHRASES, w), modes: unfinished(MODE_PHRASES, w) }));
    const games = {};
    const modes = {};
    const hits = [];
    for (const e of index.entries) {
      if (typed && query.empty) break; // only punctuation
      if (query.games.size && !query.games.has(e.game)) continue;
      if (query.modes.size && !query.modes.has(e.mode)) continue;
      // UT99 shares the DOM filename prefix but has the original rules.
      if (query.doubleDom && e.mode === "DOM" && e.game === "ut99") continue;
      if (!query.items.every((p) => e.itemText.includes(` ${p}`))) continue;
      let score = 0;
      let ok = true;
      for (let i = 0; i < query.words.length; i++) {
        const s = scoreWord(e, query.words[i], soft[i]);
        if (!s) { ok = false; break; }
        score += s;
      }
      if (!ok) continue;
      if (whole && whole === e.full) score += 300; // also the map that is called "Unreal"
      else if (joined && (joined === e.core || joined === e.full)) score += 200;
      else if (joined && joined === e.titleFull) score += 150;
      const gameOk = !game || e.game === game;
      const modeOk = !mode || e.mode === mode;
      if (modeOk) games[e.game] = (games[e.game] || 0) + 1;
      if (gameOk) modes[e.mode] = (modes[e.mode] || 0) + 1;
      if (active && gameOk && modeOk) hits.push({ entry: e, score });
    }
    hits.sort((a, b) =>
      b.score - a.score || a.entry.gameOrder - b.entry.gameOrder || (a.entry.map.name < b.entry.map.name ? -1 : 1));
    return { hits: hits.map((h) => h.entry), games, modes, active };
  }

  root.AtlasSearch = { GAMES, MODES, createIndex, parse, search };
})(globalThis);
