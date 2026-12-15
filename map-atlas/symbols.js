/* Shared UT99, UT2004 & UT4 Map Atlas — Unified Distinct Symbol Library
 * Declarative vector primitives in normalized [-1, +1] icon space so the exact same
 * crisp symbols render on the 2D Blueprint Canvas AND inside the Symbol Legend panel.
 */
(() => {
  "use strict";

  const INK = "#080d18";
  const TEAM_COL = {
    0: "#ef4840",
    1: "#408cf5",
    2: "#5ac878",
    3: "#f0c83c",
    255: "#c8ced8",
  };

  function starPts(r1, r2, n = 5, rot = -Math.PI / 2) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i * Math.PI) / n;
      const r = i % 2 === 0 ? r1 : r2;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }

  function regPoly(n, r, rot = 0) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rot + (i * Math.PI * 2) / n;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }

  function gearPts(n, rOut, rIn) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n;
      const r = i % 2 === 0 ? rOut : rIn;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }

  function classify(it, game = "ut2004") {
    const c = (it.c || "").toLowerCase();
    const cls = (it.cls || "").toLowerCase();
    const s = (it.s || "").toUpperCase();
    const tm = it.tm ?? 255;

    if (c === "weapon") {
      if ((it.locker && it.locker.length) || cls === "weaponlocker") {
        return { key: "wpn_locker", group: "weapons", color: "#52d3ff", radius: 7.4, legendName: "Weapon Locker" };
      }
      if (cls === "redeemer" || cls === "warheadlauncher") {
        return { key: "wpn_redeemer", group: "weapons", color: "#ffd166", radius: 8.6, legendName: "Redeemer" };
      }
      if (cls === "painter" || cls === "onspainter") {
        return { key: "wpn_painter", group: "weapons", color: "#52d3ff", radius: 8.2, legendName: "Ion Painter" };
      }
      if (cls === "shockrifle" || cls === "asmd" || cls === "supershockrifle") {
        return { key: "wpn_shock", group: "weapons", color: "#c084fc", radius: 7.0, legendName: cls === "asmd" ? "ASMD" : "Shock Rifle" };
      }
      if (cls === "flakcannon" || cls === "ut_flakcannon") {
        return { key: "wpn_flak", group: "weapons", color: "#ffab38", radius: 7.0, legendName: "Flak Cannon" };
      }
      if (cls === "rocketlauncher" || cls === "ut_eightball" || cls === "eightball") {
        return { key: "wpn_rocket", group: "weapons", color: "#ff5e5e", radius: 7.2, legendName: "Rocket Launcher" };
      }
      if ((cls === "sniperrifle" && game === "ut2004") || cls === "lightningrifle") {
        return { key: "wpn_lightning", group: "weapons", color: "#5ce8ff", radius: 7.2, legendName: cls === "lightningrifle" ? "Lightning Rifle" : "Lightning Gun" };
      }
      if (cls === "classicsniperrifle" || cls === "sniperrifle" || cls === "sniper" || cls === "rifle") {
        return { key: "wpn_sniper", group: "weapons", color: "#e8f1ff", radius: 7.0, legendName: "Sniper Rifle" };
      }
      if (cls === "linkgun" || cls === "pulsegun") {
        return { key: "wpn_link", group: "weapons", color: "#56f082", radius: 7.0, legendName: cls === "pulsegun" ? "Pulse Gun" : "Link Gun" };
      }
      if (cls === "minigun" || cls === "minigun2" || cls === "miniguncannon") {
        return { key: "wpn_minigun", group: "weapons", color: "#f5df78", radius: 7.0, legendName: "Minigun" };
      }
      if (cls === "biorifle" || cls === "ut_biorifle" || cls === "gesbiorifle") {
        return { key: "wpn_bio", group: "weapons", color: "#a4ff3d", radius: 7.0, legendName: "Bio-Rifle" };
      }
      if (cls === "ripper" || cls === "razorjack") {
        return { key: "wpn_ripper", group: "weapons", color: "#9ad8ff", radius: 7.0, legendName: "Ripper" };
      }
      if (cls === "onsavril") {
        return { key: "wpn_avril", group: "weapons", color: "#ff844b", radius: 7.2, legendName: "AVRiL" };
      }
      if (cls === "onsgrenadelauncher" || cls === "grenadelauncher") {
        return { key: "wpn_grenade", group: "weapons", color: "#e8b85a", radius: 7.0, legendName: cls === "grenadelauncher" ? "Bio-Grenade Launcher" : "Grenade Launcher" };
      }
      if (cls === "onsminelayer") {
        return { key: "wpn_mines", group: "weapons", color: "#ff7597", radius: 7.2, legendName: "Mine Layer" };
      }
      return { key: "wpn_generic", group: "weapons", color: "#f8fafc", radius: 6.5, legendName: it.l || "Weapon" };
    }

    if (c === "vehicle") {
      if (cls.includes("hovercraft") || s === "MANTA")
        return { key: "veh_manta", group: "vehicles", color: "#ff9c42", radius: 8.8, oriented: true, legendName: "Manta Hovercraft" };
      if (cls.includes("onsrv") || s === "SCORPION")
        return { key: "veh_scorpion", group: "vehicles", color: "#ffb84d", radius: 8.4, oriented: true, legendName: "Scorpion Buggy" };
      if (cls.includes("prv") || s === "HELLBENDER")
        return { key: "veh_hellbender", group: "vehicles", color: "#ff8438", radius: 8.8, oriented: true, legendName: "Hellbender" };
      if (cls.includes("shocktank") || s === "PALADIN")
        return { key: "veh_paladin", group: "vehicles", color: "#6cd4ff", radius: 9.2, oriented: true, legendName: "Paladin Tank" };
      if (cls.includes("tank") || s === "GOLIATH")
        return { key: "veh_goliath", group: "vehicles", color: "#ff6629", radius: 9.2, oriented: true, legendName: "Goliath Tank" };
      if (cls.includes("dualattackcraft") || s === "CICADA")
        return { key: "veh_cicada", group: "vehicles", color: "#ff926b", radius: 9.2, oriented: true, legendName: "Cicada Bomber" };
      if (cls.includes("attackcraft") || s === "RAPTOR")
        return { key: "veh_raptor", group: "vehicles", color: "#ffaa55", radius: 8.8, oriented: true, legendName: "Raptor Fighter" };
      if (cls.includes("artillery") || s === "SPMA")
        return { key: "veh_spma", group: "vehicles", color: "#ff7a48", radius: 9.0, oriented: true, legendName: "SPMA Artillery" };
      if (cls.includes("mas") || s === "LEVIATHAN")
        return { key: "veh_leviathan", group: "vehicles", color: "#ff4f38", radius: 10.4, oriented: true, legendName: "Leviathan" };
      return { key: "veh_hellbender", group: "vehicles", color: "#ff8c38", radius: 8.5, oriented: true, legendName: it.l || "Vehicle" };
    }

    if (c === "turret") {
      return { key: "veh_turret", group: "vehicles", color: "#ffb366", radius: 6.4, oriented: true, legendName: "Defense Turret" };
    }

    if (c === "health") {
      if (s === "KEG" || cls.includes("superhealth") || cls === "healthpack" || cls === "health_large") {
        return { key: "hlth_keg", group: "pickups", color: "#5cdc8c", radius: 7.4, legendName: "Big Keg O' Health (+100)" };
      }
      if (cls.includes("minihealth") || cls.includes("vial") || cls === "health_small") {
        return { key: "hlth_vial", group: "pickups", color: "#6ef2c4", radius: 4.8, legendName: "Health Vial (+5)" };
      }
      return { key: "hlth_pack", group: "pickups", color: "#5cdc8c", radius: 5.5, legendName: it.l || "Health Pack" };
    }

    if (c === "armor") {
      if (cls.includes("supershield") || cls.includes("shieldbelt") || s === "BELT" || s === "+100 SHIELD") {
        return { key: "arm_super", group: "pickups", color: "#ffd147", radius: 7.2, legendName: it.l || "Super Shield" };
      }
      if (cls.includes("thighpads") || s === "PADS") {
        return { key: "arm_pads", group: "pickups", color: "#e6b84c", radius: 6.2, legendName: "Thigh Pads" };
      }
      return { key: "arm_shield", group: "pickups", color: "#fac446", radius: 6.2, legendName: it.l || "Shield / Armor" };
    }

    if (c === "powerup") {
      if (cls.includes("invis") || cls.includes("stealth")) {
        return { key: "pwr_invis", group: "pickups", color: "#b59eff", radius: 7.8, legendName: "Invisibility" };
      }
      if (cls.includes("jumpboot")) {
        return { key: "pwr_boots", group: "pickups", color: "#ff8ae2", radius: 7.8, legendName: game === "ut4" ? "Jump Boots" : "AntiGrav Boots" };
      }
      if (cls.includes("berserk")) {
        return { key: "pwr_berserk", group: "pickups", color: "#ff6b4a", radius: 8.0, legendName: "Berserk" };
      }
      return { key: "pwr_udamage", group: "pickups", color: "#ec5cdc", radius: 8.2, legendName: "Damage Amplifier" };
    }

    if (c === "ammo") {
      return { key: "ammo_mag", group: "pickups", color: "#9bb2d4", radius: 4.4, legendName: "Ammo / Magazine" };
    }

    if (c === "adrenaline") {
      return { key: "adren_pill", group: "pickups", color: "#64f0e8", radius: 4.4, legendName: "Adrenaline" };
    }

    if (c === "core") {
      return { key: "obj_core", group: "objectives", color: TEAM_COL[tm] || "#ff5a48", radius: 13.0, legendName: it.l || "Power Core" };
    }
    if (c === "node") {
      return { key: "obj_node", group: "objectives", color: "#84f55a", radius: 9.8, legendName: "Power Node" };
    }
    if (c === "flag") {
      return { key: "obj_flag", group: "objectives", color: TEAM_COL[tm] || "#ff5263", radius: 11.2, legendName: it.l || "Flag" };
    }
    if (c === "goal") {
      return { key: "obj_goal", group: "objectives", color: TEAM_COL[tm] || "#ff8c38", radius: 11.4, legendName: it.l || "Ball Goal" };
    }
    if (c === "bomb") {
      return { key: "obj_bomb", group: "objectives", color: "#ffbe3b", radius: 9.5, legendName: "Ball Spawn" };
    }
    if (c === "controlpoint") {
      const badge = s && s.length <= 2 ? s : "";
      return { key: "obj_dom", group: "objectives", color: "#d86dff", radius: 10.0, badge, legendName: it.l || "Domination Point" };
    }
    if (c === "objective") {
      const badge = it.ord > 0 ? String(it.ord) : "!";
      return { key: "obj_as", group: "objectives", color: "#3ee6a8", radius: 10.0, badge, legendName: it.l || "Assault Objective" };
    }
    if (c === "teleporter") {
      return { key: "nav_tele", group: "navigation", color: "#6ce6ff", radius: 7.0, legendName: it.l || "Teleporter" };
    }
    if (c === "jumppad") {
      return { key: "nav_jump", group: "navigation", color: "#ff963c", radius: 6.5, legendName: "Jump Pad" };
    }
    if (c === "lift") {
      return { key: "nav_lift", group: "navigation", color: "#9bb8ff", radius: 7.0, legendName: "Lift" };
    }
    if (c === "spawn") {
      return { key: "nav_spawn", group: "navigation", color: TEAM_COL[tm] || TEAM_COL[255], radius: 5.2, oriented: true, legendName: it.l || "Player Spawn" };
    }

    return { key: "wpn_generic", group: "pickups", color: "#ffffff", radius: 6.0, legendName: it.l || c || "Item" };
  }

  /* Normalized primitive builder in [-1, +1] coordinates */
  function getPrimitives(spec) {
    const col = spec.color;
    switch (spec.key) {
      // ---------- WEAPONS ----------
      case "wpn_locker":
        return [
          { t: "rect", x: -0.96, y: -0.82, w: 1.92, h: 1.64, rx: 0.24, fill: INK, stroke: col, sw: 0.22 },
          { t: "line", x1: -0.56, y1: -0.36, x2: 0.56, y2: -0.36, stroke: col, sw: 0.18 },
          { t: "line", x1: -0.56, y1: 0.0, x2: 0.56, y2: 0.0, stroke: "#ffffff", sw: 0.18 },
          { t: "line", x1: -0.56, y1: 0.36, x2: 0.56, y2: 0.36, stroke: col, sw: 0.18 },
        ];

      case "wpn_redeemer":
        return [
          { t: "circle", x: 0, y: 0, r: 1.28, fill: col, alpha: 0.18 },
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.2 },
          // 3 radiation / nuclear blades
          { t: "poly", pts: [[0, 0], [-0.36, -0.74], [0.36, -0.74]], fill: col },
          { t: "poly", pts: [[0, 0], [0.76, 0.06], [0.42, 0.68]], fill: col },
          { t: "poly", pts: [[0, 0], [-0.42, 0.68], [-0.76, 0.06]], fill: col },
          { t: "circle", x: 0, y: 0, r: 0.26, fill: INK },
          { t: "circle", x: 0, y: 0, r: 0.14, fill: "#ff5c5c" },
        ];

      case "wpn_painter":
        return [
          { t: "circle", x: 0, y: 0, r: 1.2, fill: col, alpha: 0.16 },
          { t: "circle", x: 0, y: 0, r: 0.96, fill: INK, stroke: col, sw: 0.18 },
          { t: "circle", x: 0, y: 0, r: 0.48, stroke: col, sw: 0.15 },
          { t: "line", x1: 0, y1: -1.0, x2: 0, y2: 0.0, stroke: "#ffbe3b", sw: 0.22 },
          { t: "circle", x: 0, y: 0, r: 0.2, fill: "#ffbe3b" },
        ];

      case "wpn_shock":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.2 },
          { t: "circle", x: 0, y: 0, r: 0.56, stroke: col, sw: 0.16 },
          { t: "circle", x: 0, y: 0, r: 0.24, fill: "#ffffff" },
          { t: "line", x1: -0.68, y1: -0.68, x2: -0.44, y2: -0.44, stroke: col, sw: 0.16 },
          { t: "line", x1: 0.68, y1: -0.68, x2: 0.44, y2: -0.44, stroke: col, sw: 0.16 },
          { t: "line", x1: -0.68, y1: 0.68, x2: -0.44, y2: 0.44, stroke: col, sw: 0.16 },
          { t: "line", x1: 0.68, y1: 0.68, x2: 0.44, y2: 0.44, stroke: col, sw: 0.16 },
        ];

      case "wpn_flak":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          // 3 diverging flak shards
          { t: "poly", pts: [[0, 0.56], [-0.18, -0.68], [0.18, -0.68]], fill: col },
          { t: "poly", pts: [[-0.14, 0.52], [-0.72, -0.28], [-0.42, -0.52]], fill: col },
          { t: "poly", pts: [[0.14, 0.52], [0.42, -0.52], [0.72, -0.28]], fill: col },
        ];

      case "wpn_rocket":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          // crisp upward rocket
          { t: "poly", pts: [[0, -0.76], [0.28, -0.22], [0.28, 0.38], [0.58, 0.66], [0.22, 0.54], [0, 0.72], [-0.22, 0.54], [-0.58, 0.66], [-0.28, 0.38], [-0.28, -0.22]], fill: col },
          { t: "circle", x: 0, y: -0.1, r: 0.14, fill: "#ffffff" },
        ];

      case "wpn_lightning":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          // bold lightning bolt
          { t: "poly", pts: [[0.16, -0.78], [-0.46, 0.08], [0.02, 0.08], [-0.18, 0.78], [0.48, -0.1], [0.0, -0.1]], fill: col },
        ];

      case "wpn_sniper":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          { t: "circle", x: 0, y: 0, r: 0.54, stroke: col, sw: 0.14 },
          { t: "line", x1: 0, y1: -0.92, x2: 0, y2: -0.28, stroke: col, sw: 0.15 },
          { t: "line", x1: 0, y1: 0.28, x2: 0, y2: 0.92, stroke: col, sw: 0.15 },
          { t: "line", x1: -0.92, y1: 0, x2: -0.28, y2: 0, stroke: col, sw: 0.15 },
          { t: "line", x1: 0.28, y1: 0, x2: 0.92, y2: 0, stroke: col, sw: 0.15 },
          { t: "circle", x: 0, y: 0, r: 0.12, fill: "#ff5c5c" },
        ];

      case "wpn_link":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          // interlocking plasma link chevrons + beam
          { t: "poly", pts: [[-0.22, -0.48], [-0.66, 0], [-0.22, 0.48]], stroke: col, sw: 0.2, close: false },
          { t: "poly", pts: [[0.22, -0.48], [0.66, 0], [0.22, 0.48]], stroke: col, sw: 0.2, close: false },
          { t: "line", x1: -0.46, y1: 0, x2: 0.46, y2: 0, stroke: "#ffffff", sw: 0.18 },
        ];

      case "wpn_minigun": {
        const prims = [{ t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 }];
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          prims.push({ t: "circle", x: Math.cos(a) * 0.5, y: Math.sin(a) * 0.5, r: 0.18, fill: col });
        }
        prims.push({ t: "circle", x: 0, y: 0, r: 0.16, fill: "#ffffff" });
        return prims;
      }

      case "wpn_bio":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          { t: "circle", x: 0, y: -0.36, r: 0.29, fill: col },
          { t: "circle", x: -0.34, y: 0.28, r: 0.29, fill: col },
          { t: "circle", x: 0.34, y: 0.28, r: 0.29, fill: col },
        ];

      case "wpn_ripper":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.16 },
          { t: "poly", pts: gearPts(6, 0.78, 0.46), fill: col },
          { t: "circle", x: 0, y: 0, r: 0.24, fill: INK },
        ];

      case "wpn_avril":
        return [
          { t: "rect", x: -0.92, y: -0.92, w: 1.84, h: 1.84, rx: 0.22, fill: INK, stroke: col, sw: 0.2 },
          // lock-on upward warhead arrow
          { t: "poly", pts: [[0, -0.62], [0.5, 0.16], [0.18, 0.16], [0.18, 0.62], [-0.18, 0.62], [-0.18, 0.16], [-0.5, 0.16]], fill: col },
        ];

      case "wpn_grenade":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          { t: "rect", x: -0.44, y: -0.34, w: 0.88, h: 0.96, rx: 0.34, fill: col },
          { t: "line", x1: -0.42, y1: 0.12, x2: 0.42, y2: 0.12, stroke: INK, sw: 0.16 },
          { t: "rect", x: -0.2, y: -0.64, w: 0.4, h: 0.26, rx: 0.06, fill: "#ffffff" },
          { t: "line", x1: 0.18, y1: -0.54, x2: 0.5, y2: -0.68, stroke: "#ffffff", sw: 0.14 },
        ];

      case "wpn_mines":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          { t: "line", x1: -0.7, y1: -0.48, x2: 0.7, y2: 0.48, stroke: col, sw: 0.16 },
          { t: "line", x1: -0.7, y1: 0.48, x2: 0.7, y2: -0.48, stroke: col, sw: 0.16 },
          { t: "line", x1: 0, y1: -0.74, x2: 0, y2: 0.74, stroke: col, sw: 0.14 },
          { t: "circle", x: 0, y: 0, r: 0.38, fill: col, stroke: INK, sw: 0.12 },
        ];

      case "wpn_generic":
        return [
          { t: "poly", pts: [[0, -1], [1, 0], [0, 1], [-1, 0]], fill: INK, stroke: col, sw: 0.24 },
          { t: "circle", x: 0, y: 0, r: 0.32, fill: col },
        ];

      // ---------- VEHICLES (pointing right along +X) ----------
      case "veh_manta":
        return [
          { t: "circle", x: 0, y: 0, r: 1.06, fill: INK, alpha: 0.85 },
          // wide manta-ray swept wings
          { t: "poly", pts: [[0.92, 0], [0.1, -0.96], [-0.72, -0.82], [-0.36, -0.2], [-0.88, 0], [-0.36, 0.2], [-0.72, 0.82], [0.1, 0.96]], fill: INK, stroke: col, sw: 0.2 },
          { t: "circle", x: 0.12, y: 0, r: 0.24, fill: col },
        ];

      case "veh_scorpion":
        return [
          { t: "circle", x: 0, y: 0, r: 1.02, fill: INK, alpha: 0.85 },
          // buggy body + twin front blades
          { t: "poly", pts: [[0.96, -0.44], [0.35, -0.58], [-0.76, -0.58], [-0.88, -0.26], [-0.88, 0.26], [-0.76, 0.58], [0.35, 0.58], [0.96, 0.44], [0.46, 0.16], [0.46, -0.16]], fill: INK, stroke: col, sw: 0.2 },
          { t: "circle", x: -0.18, y: 0, r: 0.24, fill: col },
        ];

      case "veh_hellbender":
        return [
          { t: "circle", x: 0, y: 0, r: 1.04, fill: INK, alpha: 0.85 },
          // boxy armored 4x4 truck + rear turret
          { t: "rect", x: -0.88, y: -0.62, w: 1.76, h: 1.24, rx: 0.22, fill: INK, stroke: col, sw: 0.2 },
          { t: "line", x1: 0.36, y1: -0.46, x2: 0.36, y2: 0.46, stroke: col, sw: 0.18 },
          { t: "circle", x: -0.32, y: 0, r: 0.26, fill: col },
        ];

      case "veh_goliath":
        return [
          { t: "circle", x: 0, y: 0, r: 1.08, fill: INK, alpha: 0.85 },
          // tank treads + hull + turret + long cannon
          { t: "rect", x: -0.86, y: -0.74, w: 1.46, h: 1.48, rx: 0.16, fill: INK, stroke: col, sw: 0.2 },
          { t: "line", x1: -0.12, y1: 0, x2: 1.04, y2: 0, stroke: "#ffffff", sw: 0.24 },
          { t: "circle", x: -0.14, y: 0, r: 0.36, fill: col, stroke: INK, sw: 0.1 },
        ];

      case "veh_paladin":
        return [
          { t: "circle", x: 0, y: 0, r: 1.1, fill: INK, alpha: 0.85 },
          // armored hull + glowing cyan front energy shield arc
          { t: "rect", x: -0.88, y: -0.6, w: 1.32, h: 1.2, rx: 0.16, fill: INK, stroke: "#ff8c38", sw: 0.2 },
          { t: "circle", x: -0.24, y: 0, r: 0.28, fill: "#ff8c38" },
          { t: "arc", x: 0.22, y: 0, r: 0.78, a0: -1.1, a1: 1.1, stroke: col, sw: 0.24 },
        ];

      case "veh_raptor":
        return [
          { t: "circle", x: 0, y: 0, r: 1.06, fill: INK, alpha: 0.85 },
          // swept delta starfighter
          { t: "poly", pts: [[1.0, 0], [-0.48, -0.92], [-0.22, -0.22], [-0.88, -0.44], [-0.7, 0], [-0.88, 0.44], [-0.22, 0.22], [-0.48, 0.92]], fill: INK, stroke: col, sw: 0.2 },
          { t: "circle", x: 0.18, y: 0, r: 0.18, fill: "#ffffff" },
        ];

      case "veh_cicada":
        return [
          { t: "circle", x: 0, y: 0, r: 1.08, fill: INK, alpha: 0.85 },
          // twin-nacelle gunship bomber
          { t: "poly", pts: [[0.92, 0], [0.22, -0.3], [0.06, -0.96], [-0.42, -0.88], [-0.36, -0.22], [-0.94, -0.34], [-0.94, 0.34], [-0.36, 0.22], [-0.42, 0.88], [0.06, 0.96], [0.22, 0.3]], fill: INK, stroke: col, sw: 0.19 },
          { t: "circle", x: 0.28, y: 0, r: 0.2, fill: col },
        ];

      case "veh_spma":
        return [
          { t: "circle", x: 0, y: 0, r: 1.06, fill: INK, alpha: 0.85 },
          { t: "rect", x: -0.92, y: -0.58, w: 1.84, h: 1.16, rx: 0.18, fill: INK, stroke: col, sw: 0.2 },
          { t: "circle", x: -0.36, y: 0, r: 0.34, stroke: "#ffffff", sw: 0.18 },
          { t: "line", x1: -0.36, y1: 0, x2: 0.72, y2: 0, stroke: col, sw: 0.22 },
        ];

      case "veh_leviathan":
        return [
          { t: "circle", x: 0, y: 0, r: 1.14, fill: col, alpha: 0.16 },
          { t: "poly", pts: regPoly(8, 0.98, Math.PI / 8), fill: INK, stroke: col, sw: 0.22 },
          { t: "line", x1: 0, y1: 0, x2: 0.96, y2: 0, stroke: "#ffffff", sw: 0.24 },
          { t: "circle", x: 0, y: 0, r: 0.32, fill: col },
        ];

      case "veh_turret":
        return [
          { t: "circle", x: 0, y: 0, r: 0.86, fill: INK, stroke: col, sw: 0.24 },
          { t: "line", x1: -1.1, y1: 0, x2: 1.15, y2: 0, stroke: col, sw: 0.22 },
          { t: "line", x1: 0, y1: -1.05, x2: 0, y2: 1.05, stroke: col, sw: 0.16 },
          { t: "circle", x: 0, y: 0, r: 0.32, fill: col },
        ];

      // ---------- HEALTH ----------
      case "hlth_keg":
        return [
          { t: "circle", x: 0, y: 0, r: 1.24, fill: "#ffd166", alpha: 0.18 },
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: "#ffd166", sw: 0.22 },
          { t: "rect", x: -0.24, y: -0.66, w: 0.48, h: 1.32, fill: col },
          { t: "rect", x: -0.66, y: -0.24, w: 1.32, h: 0.48, fill: col },
        ];

      case "hlth_pack":
        return [
          { t: "circle", x: 0, y: 0, r: 1.04, fill: INK },
          { t: "rect", x: -0.28, y: -0.82, w: 0.56, h: 1.64, fill: col },
          { t: "rect", x: -0.82, y: -0.28, w: 1.64, h: 0.56, fill: col },
        ];

      case "hlth_vial":
        return [
          { t: "rect", x: -0.56, y: -0.96, w: 1.12, h: 1.92, rx: 0.46, fill: INK, stroke: col, sw: 0.26 },
          { t: "rect", x: -0.28, y: -0.2, w: 0.56, h: 0.86, rx: 0.24, fill: col },
          { t: "line", x1: -0.36, y1: -0.94, x2: 0.36, y2: -0.94, stroke: "#ffffff", sw: 0.24 },
        ];

      // ---------- ARMOR / SHIELDS ----------
      case "arm_super":
        return [
          { t: "circle", x: 0, y: 0, r: 1.22, fill: col, alpha: 0.18 },
          { t: "poly", pts: [[-0.92, -0.84], [0.92, -0.84], [0.8, 0.18], [0, 1.02], [-0.8, 0.18]], fill: col, stroke: "#ffffff", sw: 0.2 },
          { t: "poly", pts: [[-0.46, -0.2], [0, 0.34], [0.46, -0.2]], stroke: INK, sw: 0.24, close: false },
        ];

      case "arm_shield":
        return [
          { t: "poly", pts: [[-0.92, -0.82], [0.92, -0.82], [0.78, 0.18], [0, 1.0], [-0.78, 0.18]], fill: col, stroke: INK, sw: 0.22 },
        ];

      case "arm_pads":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, alpha: 0.85 },
          // twin side-by-side thigh armor plates
          { t: "poly", pts: [[-0.86, -0.72], [-0.14, -0.72], [-0.22, 0.72], [-0.78, 0.44]], fill: col, stroke: INK, sw: 0.14 },
          { t: "poly", pts: [[0.14, -0.72], [0.86, -0.72], [0.78, 0.44], [0.22, 0.72]], fill: col, stroke: INK, sw: 0.14 },
        ];

      // ---------- POWER-UPS ----------
      case "pwr_udamage":
        return [
          { t: "circle", x: 0, y: 0, r: 1.24, stroke: col, sw: 0.16, alpha: 0.6 },
          { t: "poly", pts: starPts(0.96, 0.42, 5), fill: col, stroke: INK, sw: 0.16 },
        ];

      case "pwr_invis":
        return [
          { t: "circle", x: 0, y: 0, r: 1.04, fill: INK, stroke: col, sw: 0.2, dash: [0.32, 0.24] },
          { t: "poly", pts: [[-0.68, 0], [0, -0.44], [0.68, 0], [0, 0.44]], stroke: col, sw: 0.18 },
          { t: "circle", x: 0, y: 0, r: 0.2, fill: col },
        ];

      case "pwr_boots":
        return [
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.18 },
          { t: "poly", pts: [[-0.56, 0.08], [0, -0.54], [0.56, 0.08]], stroke: col, sw: 0.24, close: false },
          { t: "poly", pts: [[-0.56, 0.56], [0, -0.06], [0.56, 0.56]], stroke: col, sw: 0.24, close: false },
        ];

      case "pwr_berserk":
        return [
          { t: "circle", x: 0, y: 0, r: 1.24, fill: col, alpha: 0.18 },
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.2 },
          { t: "poly", pts: [[0.14, -0.78], [-0.46, 0.06], [0.02, 0.06], [-0.14, 0.78], [0.46, -0.06], [-0.02, -0.06]], fill: col },
        ];

      // ---------- AMMO / ADRENALINE ----------
      case "ammo_mag":
        return [
          { t: "rect", x: -0.92, y: -0.82, w: 1.84, h: 1.64, rx: 0.2, fill: INK, stroke: col, sw: 0.26 },
          { t: "line", x1: -0.42, y1: -0.44, x2: -0.42, y2: 0.44, stroke: col, sw: 0.26 },
          { t: "line", x1: 0.0, y1: -0.44, x2: 0.0, y2: 0.44, stroke: col, sw: 0.26 },
          { t: "line", x1: 0.42, y1: -0.44, x2: 0.42, y2: 0.44, stroke: col, sw: 0.26 },
        ];

      case "adren_pill":
        return [
          { t: "rect", x: -0.96, y: -0.54, w: 1.92, h: 1.08, rx: 0.52, fill: INK, stroke: col, sw: 0.26 },
          { t: "rect", x: -0.78, y: -0.34, w: 0.78, h: 0.68, rx: 0.3, fill: col },
        ];

      // ---------- OBJECTIVES ----------
      case "obj_core":
        return [
          { t: "circle", x: 0, y: 0, r: 1.48, fill: col, alpha: 0.16 },
          { t: "poly", pts: regPoly(6, 1.0, 0), fill: INK, stroke: col, sw: 0.22 },
          { t: "circle", x: 0, y: 0, r: 0.38, fill: col },
        ];

      case "obj_node":
        return [
          { t: "circle", x: 0, y: 0, r: 1.4, fill: col, alpha: 0.14 },
          { t: "poly", pts: regPoly(8, 1.0, Math.PI / 8), fill: INK, stroke: col, sw: 0.22 },
          { t: "poly", pts: starPts(0.54, 0.2, 4), fill: col },
        ];

      case "obj_flag":
        return [
          { t: "circle", x: 0, y: 0, r: 1.5, fill: col, alpha: 0.15 },
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.22 },
          { t: "line", x1: -0.28, y1: 0.52, x2: -0.28, y2: -0.56, stroke: "#e2eaf5", sw: 0.16 },
          { t: "poly", pts: [[-0.28, -0.56], [0.54, -0.26], [-0.28, 0.04]], fill: col },
        ];

      case "obj_goal":
        return [
          { t: "circle", x: 0, y: 0, r: 1.44, fill: col, alpha: 0.16 },
          { t: "circle", x: 0, y: 0, r: 1.0, fill: INK, stroke: col, sw: 0.24 },
          { t: "circle", x: 0, y: 0, r: 0.46, stroke: "#ffffff", sw: 0.16 },
        ];

      case "obj_bomb":
        return [
          { t: "circle", x: 0, y: 0, r: 1.42, fill: col, alpha: 0.18 },
          { t: "circle", x: 0, y: 0, r: 0.96, fill: col, stroke: INK, sw: 0.2 },
          { t: "line", x1: -0.82, y1: 0, x2: 0.82, y2: 0, stroke: INK, sw: 0.18 },
          { t: "circle", x: 0, y: 0, r: 0.24, fill: INK },
        ];

      case "obj_dom": {
        const out = [
          { t: "circle", x: 0, y: 0, r: 1.38, fill: col, alpha: 0.15 },
          { t: "poly", pts: [[0, -1], [1, 0], [0, 1], [-1, 0]], fill: INK, stroke: col, sw: 0.22 },
        ];
        if (spec.badge) {
          out.push({ t: "text", x: 0, y: 0.06, text: spec.badge, fill: col, size: 0.95 });
        } else {
          out.push({ t: "circle", x: 0, y: 0, r: 0.3, fill: col });
        }
        return out;
      }

      case "obj_as": {
        const out = [
          { t: "circle", x: 0, y: 0, r: 1.38, fill: col, alpha: 0.15 },
          { t: "poly", pts: [[0, -1], [1, 0], [0, 1], [-1, 0]], fill: INK, stroke: col, sw: 0.22 },
          { t: "text", x: 0, y: 0.06, text: spec.badge || "!", fill: col, size: 0.92 },
        ];
        return out;
      }

      // ---------- NAVIGATION ----------
      case "nav_tele":
        return [
          { t: "circle", x: 0, y: 0, r: 0.96, fill: INK, stroke: col, sw: 0.26 },
          { t: "circle", x: 0, y: 0, r: 0.44, stroke: col, sw: 0.18 },
        ];

      case "nav_jump":
        return [
          { t: "poly", pts: [[-0.58, 0.1], [0, -0.52], [0.58, 0.1]], stroke: col, sw: 0.28, close: false },
          { t: "poly", pts: [[-0.58, 0.64], [0, 0.02], [0.58, 0.64]], stroke: col, sw: 0.28, close: false },
        ];

      case "nav_lift":
        return [
          { t: "rect", x: -0.92, y: -0.78, w: 1.84, h: 1.56, rx: 0.16, fill: "#283a62", stroke: col, sw: 0.22 },
          { t: "poly", pts: [[-0.36, -0.14], [0, -0.5], [0.36, -0.14]], stroke: "#ffffff", sw: 0.18, close: false },
          { t: "poly", pts: [[-0.36, 0.18], [0, 0.54], [0.36, 0.18]], stroke: "#ffffff", sw: 0.18, close: false },
        ];

      case "nav_spawn":
        return [
          { t: "poly", pts: [[1.1, 0], [-0.55, 0.72], [-0.18, 0], [-0.55, -0.72]], fill: col, stroke: INK, sw: 0.2 },
        ];

      default:
        return [
          { t: "circle", x: 0, y: 0, r: 0.85, fill: INK, stroke: col, sw: 0.22 },
          { t: "circle", x: 0, y: 0, r: 0.3, fill: col },
        ];
    }
  }

  function roundedRectPath(c, x, y, w, h, rx) {
    const r = Math.min(rx || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawPrimitivesCanvas(c, prims, r) {
    for (const p of prims) {
      c.save();
      if (p.alpha != null) c.globalAlpha = p.alpha;
      if (p.dash) c.setLineDash(p.dash.map((v) => v * r));
      c.lineCap = "round";
      c.lineJoin = "round";

      if (p.t === "circle") {
        c.beginPath();
        c.arc((p.x || 0) * r, (p.y || 0) * r, p.r * r, 0, Math.PI * 2);
        if (p.fill) { c.fillStyle = p.fill; c.fill(); }
        if (p.stroke) { c.strokeStyle = p.stroke; c.lineWidth = Math.max(0.9, (p.sw || 0.2) * r); c.stroke(); }
      } else if (p.t === "rect") {
        roundedRectPath(c, p.x * r, p.y * r, p.w * r, p.h * r, (p.rx || 0) * r);
        if (p.fill) { c.fillStyle = p.fill; c.fill(); }
        if (p.stroke) { c.strokeStyle = p.stroke; c.lineWidth = Math.max(0.9, (p.sw || 0.2) * r); c.stroke(); }
      } else if (p.t === "line") {
        c.beginPath();
        c.moveTo(p.x1 * r, p.y1 * r);
        c.lineTo(p.x2 * r, p.y2 * r);
        c.strokeStyle = p.stroke;
        c.lineWidth = Math.max(1.0, (p.sw || 0.2) * r);
        c.stroke();
      } else if (p.t === "arc") {
        c.beginPath();
        c.arc((p.x || 0) * r, (p.y || 0) * r, p.r * r, p.a0, p.a1);
        c.strokeStyle = p.stroke;
        c.lineWidth = Math.max(1.0, (p.sw || 0.2) * r);
        c.stroke();
      } else if (p.t === "poly") {
        c.beginPath();
        for (let i = 0; i < p.pts.length; i++) {
          const px = p.pts[i][0] * r;
          const py = p.pts[i][1] * r;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        if (p.close !== false) c.closePath();
        if (p.fill && p.close !== false) { c.fillStyle = p.fill; c.fill(); }
        if (p.stroke) { c.strokeStyle = p.stroke; c.lineWidth = Math.max(0.9, (p.sw || 0.2) * r); c.stroke(); }
      } else if (p.t === "text") {
        c.font = `700 ${(p.size || 0.9) * r}px "JetBrains Mono", monospace`;
        c.fillStyle = p.fill;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(p.text, (p.x || 0) * r, (p.y || 0) * r);
      }
      c.restore();
    }
  }

  function drawCanvas(c, it, x, y, opts = {}) {
    const game = opts.game || "ut2004";
    const boost = opts.hovered ? 1.32 : (opts.pinged ? 1.18 : 1.0);
    const tf = opts.tf;
    const lev = opts.lev;
    const zInLevel = opts.zInLevel;
    const spec = classify(it, game);
    const r = (opts.radius || spec.radius) * boost;

    // Special map-space dashed connections for teleporters & jump pads
    if (spec.key === "nav_tele" && tf && it.to && (!lev || !zInLevel || zInLevel(it.to[2], lev))) {
      const [tx, ty] = tf.toScreen(it.to[0], it.to[1]);
      c.save();
      c.beginPath();
      c.setLineDash([5, 5]);
      c.moveTo(x, y);
      c.lineTo(tx, ty);
      c.strokeStyle = "rgba(108, 230, 255, 0.55)";
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    }

    if (spec.key === "nav_jump") {
      if (tf && it.to && (!lev || !zInLevel || zInLevel(it.to[2], lev))) {
        const [tx, ty] = tf.toScreen(it.to[0], it.to[1]);
        const sdx = tx - x, sdy = ty - y;
        const slen = Math.hypot(sdx, sdy);
        if (slen > 6) {
          c.save();
          c.setLineDash([3, 5]);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(tx, ty);
          c.strokeStyle = "rgba(255, 150, 60, 0.72)";
          c.lineWidth = 1.6;
          c.stroke();
          c.restore();
        }
        c.save();
        c.translate(x, y);
        c.rotate(slen > 1 ? Math.atan2(sdy, sdx) + Math.PI / 2 : 0);
        drawPrimitivesCanvas(c, getPrimitives(spec), r);
        c.restore();
        return;
      }
      const k = it.k || [0, -1, 400];
      const h = Math.hypot(k[0], k[1]);
      const dx = h > 1 ? k[0] / h : 0;
      const dy = h > 1 ? k[1] / h : -1;
      if (tf) {
        const reach = Math.min(900, h * ((2 * Math.max(k[2], 1)) / 950)) * tf.s;
        if (reach > 6) {
          c.save();
          c.setLineDash([3, 5]);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + dx * reach, y + dy * reach);
          c.strokeStyle = "rgba(255, 150, 60, 0.72)";
          c.lineWidth = 1.6;
          c.stroke();
          c.restore();
        }
      }
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      drawPrimitivesCanvas(c, getPrimitives(spec), r);
      c.restore();
      return;
    }

    c.save();
    c.translate(x, y);
    if (spec.oriented) {
      const dx = it.dx ?? 1;
      const dy = it.dy ?? 0;
      c.rotate(Math.atan2(dy, dx));
    }
    drawPrimitivesCanvas(c, getPrimitives(spec), r);
    c.restore();
  }

  function escAttr(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function toSvgHtml(itOrSpec, opts = {}) {
    const game = opts.game || "ut2004";
    const spec = itOrSpec && itOrSpec.key ? itOrSpec : classify(itOrSpec || {}, game);
    const size = opts.size || 18;
    const scale = 7.6;
    const prims = getPrimitives(spec);
    const parts = [];

    for (const p of prims) {
      const op = p.alpha != null ? ` opacity="${p.alpha}"` : "";
      const dash = p.dash ? ` stroke-dasharray="${p.dash.map((v) => (v * scale).toFixed(1)).join(" ")}"` : "";
      const fill = p.fill ? p.fill : "none";
      const stroke = p.stroke ? ` stroke="${p.stroke}" stroke-width="${Math.max(0.9, (p.sw || 0.2) * scale).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"${dash}` : "";

      if (p.t === "circle") {
        parts.push(`<circle cx="${((p.x || 0) * scale).toFixed(2)}" cy="${((p.y || 0) * scale).toFixed(2)}" r="${(p.r * scale).toFixed(2)}" fill="${fill}"${stroke}${op}/>`);
      } else if (p.t === "rect") {
        const rx = p.rx ? ` rx="${(p.rx * scale).toFixed(2)}"` : "";
        parts.push(`<rect x="${(p.x * scale).toFixed(2)}" y="${(p.y * scale).toFixed(2)}" width="${(p.w * scale).toFixed(2)}" height="${(p.h * scale).toFixed(2)}"${rx} fill="${fill}"${stroke}${op}/>`);
      } else if (p.t === "line") {
        parts.push(`<line x1="${(p.x1 * scale).toFixed(2)}" y1="${(p.y1 * scale).toFixed(2)}" x2="${(p.x2 * scale).toFixed(2)}" y2="${(p.y2 * scale).toFixed(2)}"${stroke}${op}/>`);
      } else if (p.t === "arc") {
        const cx = (p.x || 0) * scale;
        const cy = (p.y || 0) * scale;
        const rr = p.r * scale;
        const x1 = cx + Math.cos(p.a0) * rr;
        const y1 = cy + Math.sin(p.a0) * rr;
        const x2 = cx + Math.cos(p.a1) * rr;
        const y2 = cy + Math.sin(p.a1) * rr;
        const large = Math.abs(p.a1 - p.a0) > Math.PI ? 1 : 0;
        parts.push(`<path d="M${x1.toFixed(2)},${y1.toFixed(2)} A${rr.toFixed(2)},${rr.toFixed(2)} 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)}" fill="none"${stroke}${op}/>`);
      } else if (p.t === "poly") {
        const pts = p.pts.map(([px, py]) => `${(px * scale).toFixed(2)},${(py * scale).toFixed(2)}`).join(" ");
        const tag = p.close === false ? "polyline" : "polygon";
        parts.push(`<${tag} points="${pts}" fill="${p.close === false ? "none" : fill}"${stroke}${op}/>`);
      } else if (p.t === "text") {
        parts.push(`<text x="${((p.x || 0) * scale).toFixed(2)}" y="${((p.y || 0) * scale).toFixed(2)}" fill="${p.fill}" font-family="JetBrains Mono,monospace" font-size="${((p.size || 0.9) * scale).toFixed(1)}" font-weight="700" text-anchor="middle" dominant-baseline="central">${escAttr(p.text)}</text>`);
      }
    }

    return `<svg class="sym-ic" width="${size}" height="${size}" viewBox="-12 -12 24 24" aria-hidden="true">${parts.join("")}</svg>`;
  }

  function lineLegendSvg(color, dashed = false) {
    const dash = dashed ? ' stroke-dasharray="4 3"' : "";
    return `<svg class="sym-ic sym-line-ic" width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><line x1="1" y1="6" x2="17" y2="6" stroke="${color}" stroke-width="2.4" stroke-linecap="round"${dash}/></svg>`;
  }

  window.UTAtlasSymbols = {
    classify,
    getPrimitives,
    drawCanvas,
    toSvgHtml,
    lineLegendSvg,
  };
})();
