// Cozy Pastel PC방 Tycoon v2 60fps Canvas Renderer, Sprite Sheet Cache & Owner Free-Pan Camera
import { drawAvatarSheet, normalizeAvatarCode, encodeAvatarCode } from "./avatar-sprites.js";
import {
  WORLD_W, WORLD_H, TILE, GRID_COLS, GRID_ROWS, COUNTER_BOX, ENTRANCE, KIOSK_POINT,
  ZONES, FURNITURE_CATALOG, RECIPES, SEASONS, canPlaceFurniture, isPeakTime, bossSkin,
} from "./tycoon-engine.mjs";
import { createFxLayer } from "./tycoon-fx.js";
import { createCharSheet } from "./tycoon-chars.js";
import { createZonePlates } from "./tycoon-zones.js";
import { createPropsSheet } from "./tycoon-props.js";

const INK = "#5c4742";
const CREAM = "#f7efe5";
const WOOD_LIGHT = "#ecd9c0";
const WOOD_MID = "#e3cca8";
const WOOD_DARK = "#cfa882";
const BORDER_BROWN = "#6e4e42";

const sheetCache = new Map();
if (typeof document !== "undefined") {
  document.addEventListener("cafe-avatar-sheet-ready", () => sheetCache.clear());
}

function getSpriteSheet(code) {
  const norm = encodeAvatarCode(normalizeAvatarCode(code, 0));
  if (!sheetCache.has(norm)) {
    const cvs = document.createElement("canvas");
    drawAvatarSheet(cvs, norm);
    sheetCache.set(norm, cvs);
  }
  return sheetCache.get(norm);
}

function r(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(0, Math.round(w)), Math.max(0, Math.round(h)));
}

function drawRoundedPanel(ctx, x, y, w, h, fill, stroke = INK) {
  r(ctx, x + 1, y, w - 2, h, stroke);
  r(ctx, x, y + 1, w, h - 2, stroke);
  r(ctx, x + 2, y + 2, w - 4, h - 4, fill);
}

function drawBearRug(ctx, cx, cy) {
  const rx = Math.round(cx), ry = Math.round(cy);
  for (const [ex, ey] of [[-9, -7], [9, -7]]) {
    r(ctx, rx + ex - 4, ry + ey - 3, 8, 7, INK);
    r(ctx, rx + ex - 3, ry + ey - 2, 6, 5, "#ba8054");
    r(ctx, rx + ex - 2, ry + ey - 1, 4, 3, "#e6b48a");
  }
  r(ctx, rx - 12, ry - 7, 24, 16, INK);
  r(ctx, rx - 11, ry - 6, 22, 14, "#c98d5e");
  r(ctx, rx - 9, ry - 5, 18, 11, "#dba172");
  r(ctx, rx - 5, ry + 1, 10, 6, CREAM);
  r(ctx, rx - 2, ry + 2, 4, 2, INK);
  r(ctx, rx - 6, ry - 2, 2, 2, INK);
  r(ctx, rx + 4, ry - 2, 2, 2, INK);
  r(ctx, rx - 8, ry + 1, 2, 1, "#f09ab0");
  r(ctx, rx + 6, ry + 1, 2, 1, "#f09ab0");
}

function drawHeartRug(ctx, cx, cy, fill = "#f7b5ca", trim = "#fde3ec") {
  const rx = Math.round(cx), ry = Math.round(cy);
  const rows = [
    [-8, [-6, -2], [2, 6]], [-7, [-8, -1], [1, 8]], [-6, [-9, 9]], [-5, [-10, 10]],
    [-4, [-10, 10]], [-3, [-10, 10]], [-2, [-9, 9]], [-1, [-8, 8]], [0, [-7, 7]],
    [1, [-6, 6]], [2, [-5, 5]], [3, [-4, 4]], [4, [-3, 3]], [5, [-2, 2]], [6, [-1, 1]], [7, [0, 0]],
  ];
  const on = (x, y) => rows.some(([ry0, ...segs]) => ry0 === y && segs.some(([a, b]) => x >= a && x <= b));
  for (const [dy, ...segs] of rows) {
    for (const [x0, x1] of segs) {
      for (let dx = x0; dx <= x1; dx++) {
        const border = !on(dx - 1, dy) || !on(dx + 1, dy) || !on(dx, dy - 1) || !on(dx, dy + 1);
        const inner = dy >= -4 && dy <= 1 && Math.abs(dx) <= 5 - Math.max(0, dy);
        ctx.fillStyle = border ? INK : (inner ? trim : fill);
        ctx.fillRect(rx + dx, ry + dy, 1, 1);
      }
    }
  }
}

function drawStarRug(ctx, cx, cy) {
  const rx = Math.round(cx), ry = Math.round(cy);
  const rows = [
    [-10, 2], [-9, 3], [-8, 4], [-7, 5], [-6, 12], [-5, 11], [-4, 10], [-3, 9],
    [-2, 8], [-1, 7], [0, 7], [1, 8], [2, 9], [3, 9], [4, 10], [5, 7], [6, 5], [7, 3], [8, 2],
  ];
  for (const [dy, half] of rows) {
    r(ctx, rx - half - 1, ry + dy, half * 2 + 2, 1, INK);
    r(ctx, rx - half, ry + dy, half * 2, 1, "#ffe082");
    if (half > 4 && Math.abs(dy) < 4) r(ctx, rx - Math.max(1, half - 4), ry + dy, Math.max(2, (half - 4) * 2), 1, "#fff3c4");
  }
}

function drawGarland(ctx, x, y, w, now, twinkle) {
  const colors = ["#f2a2b8", "#ffe082", "#9ed4b1", "#cbb6eb"];
  r(ctx, x, y, w, 1, INK);
  const tw = Math.floor(now / 360) % 2;
  for (let i = 0; i < Math.floor(w / 10); i++) {
    const fx = x + i * 10 + 2;
    const c = colors[i % colors.length];
    r(ctx, fx, y + 1, 6, 1, INK);
    r(ctx, fx + 1, y + 2, 4, 2, c);
    r(ctx, fx + 2, y + 4, 2, 1, INK);
    if (twinkle) {
      const lit = (i + tw) % 2 === 0;
      r(ctx, fx + 2, y + 1, 2, 2, lit ? "#ffe899" : "#ffd2e4");
    }
  }
}

function drawChairBack(ctx, x, y, dir, tint = "#c8b6e2", shade = "#9987ba", propsSheet = null, idx = 0) {
  if (propsSheet?.ready) {
    if (dir === "up") {
      const name = idx % 2 === 0 ? "chair_up_blue" : "chair_up_plum";
      if (propsSheet.draw(ctx, name, x - 9, y - 20)) return;
    } else if (dir === "left" || dir === "right") {
      const names = ["chair_right_blue", "chair_right_pink", "chair_right_lav"];
      const name = names[idx % names.length];
      if (propsSheet.draw(ctx, name, x - 8, y - 22, { flipX: dir === "left" })) return;
    }
  }
  if (dir === "up") {
    r(ctx, x - 9, y - 6, 18, 13, INK);
    r(ctx, x - 8, y - 5, 16, 11, tint);
    r(ctx, x - 8, y + 3, 16, 3, shade);
    r(ctx, x - 11, y - 3, 3, 7, INK);
    r(ctx, x - 10, y - 2, 2, 5, shade);
    r(ctx, x + 8, y - 3, 3, 7, INK);
    r(ctx, x + 8, y - 2, 2, 5, shade);
  } else if (dir === "left" || dir === "right") {
    const backSide = dir === "right" ? x - 10 : x + 4;
    r(ctx, backSide, y - 10, 6, 15, INK);
    r(ctx, backSide + 1, y - 9, 4, 13, shade);
    r(ctx, x - 7, y + 1, 14, 5, INK);
    r(ctx, x - 6, y + 2, 12, 3, tint);
  }
}

function drawChairSeatDown(ctx, x, y, tint = "#c8b6e2", shade = "#9987ba", propsSheet = null, idx = 0) {
  if (propsSheet?.ready) {
    const name = idx % 2 === 0 ? "chair_down_lav" : "chair_down_pink";
    if (propsSheet.draw(ctx, name, x - 9, y - 21)) return;
  }
  r(ctx, x - 9, y - 16, 18, 15, INK);
  r(ctx, x - 8, y - 15, 16, 13, shade);
  r(ctx, x - 7, y - 14, 14, 8, tint);
  r(ctx, x - 8, y - 4, 16, 5, INK);
  r(ctx, x - 7, y - 3, 14, 3, tint);
}

function drawMonitorAndDesk(ctx, seat, tier, stateSeat, now, propsSheet = null, idx = 0) {
  const dx = seat.deskX;
  const dy = seat.deskY;
  const vertical = seat.dir === "left" || seat.dir === "right";
  const occupied = Boolean(stateSeat?.occupantId);
  const broken = stateSeat?.need === "repair";

  if (propsSheet?.ready) {
    if (vertical) {
      const sprite = tier >= 2 ? "desk_side_tower" : "desk_side_basic";
      if (propsSheet.draw(ctx, sprite, dx, dy, { flipX: seat.dir === "left" })) {
        if (broken) {
          const sx = seat.dir === "left" ? dx + 10 : dx + 7;
          r(ctx, sx, dy + 8, 3, 9, Math.floor(now / 180) % 2 === 0 ? "#4d78d6" : "#8ab4ff");
        }
        if (stateSeat?.dirty && !occupied) {
          propsSheet.draw(ctx, "trash_tray", dx + 1, dy + 10);
        }
        return;
      }
    } else {
      let sprite;
      if (!occupied && !broken) {
        sprite = tier >= 2 ? "desk_tower_off" : "desk_basic_off";
      } else if (tier >= 3) {
        sprite = idx % 2 === 0 ? "desk_pro_pink" : "desk_pro_blue";
      } else if (tier === 2) {
        sprite = idx % 2 === 0 ? "desk_headset_on" : "desk_tower_on";
      } else {
        sprite = "desk_basic_on";
      }
      const deskYOff = seat.dir === "down" ? dy - 3 : dy - 2;
      if (propsSheet.draw(ctx, sprite, dx, deskYOff)) {
        if (broken) {
          r(ctx, dx + 10, deskYOff + 5, 11, 6, Math.floor(now / 180) % 2 === 0 ? "#4d78d6" : "#8ab4ff");
        }
        if (stateSeat?.dirty && !occupied) {
          propsSheet.draw(ctx, "trash_tray", dx + 7, deskYOff + 10);
        }
        return;
      }
    }
  }

  const w = vertical ? 20 : 32;
  const h = vertical ? 32 : 24;
  // Soft drop shadow
  r(ctx, dx + 2, dy + h, w - 2, 4, "rgba(92, 71, 66, 0.16)");
  r(ctx, dx, dy, w, h, INK);
  r(ctx, dx + 1, dy + 1, w - 2, h - 2, WOOD_MID);
  r(ctx, dx + 2, dy + 2, w - 4, 3, WOOD_LIGHT);

  const pcColor = tier >= 3 ? "#f5c542" : tier === 2 ? "#f4a7c1" : "#c8b6e2";
  const pcScreen = stateSeat?.need === "repair"
    ? (Math.floor(now / 180) % 2 === 0 ? "#4d78d6" : "#8ab4ff")
    : stateSeat?.occupantId ? (tier >= 3 ? "#9ed4b1" : "#89b7db") : "#7a8599";

  // Monitor unit on desk
  if (!vertical) {
    r(ctx, dx + 6, dy + 4, 14, 10, INK);
    r(ctx, dx + 7, dy + 5, 12, 8, pcColor);
    r(ctx, dx + 8, dy + 6, 10, 6, pcScreen);
    if (stateSeat?.occupantId && stateSeat.need !== "repair") {
      r(ctx, dx + 9, dy + 7, 6, 2, CREAM);
    }
    // Keyboard & mouse
    r(ctx, dx + 6, dy + 17, 13, 3, INK);
    r(ctx, dx + 7, dy + 18, 11, 1, CREAM);
    r(ctx, dx + 22, dy + 16, 4, 4, INK);
    r(ctx, dx + 23, dy + 17, 2, 2, "#f4c2d7");
    // PC tower
    r(ctx, dx + 22, dy + 5, 7, 10, INK);
    r(ctx, dx + 23, dy + 6, 5, 8, pcColor);
    r(ctx, dx + 25, dy + 8, 2, 2, stateSeat?.occupantId ? "#84c99b" : "#9987ba");
  } else {
    r(ctx, dx + 4, dy + 7, 12, 12, INK);
    r(ctx, dx + 5, dy + 8, 10, 10, pcColor);
    r(ctx, dx + 6, dy + 9, 8, 8, pcScreen);
    r(ctx, dx + 6, dy + 22, 8, 4, INK);
    r(ctx, dx + 7, dy + 23, 6, 2, CREAM);
  }

  // Messy crumbs / trash when dirty
  if (stateSeat?.dirty && !stateSeat?.occupantId) {
    r(ctx, dx + 9, dy + 12, 5, 4, INK);
    r(ctx, dx + 10, dy + 13, 3, 2, "#f2a5b6");
    r(ctx, dx + 17, dy + 10, 3, 3, "#c9963a");
  }
}

function drawFurnitureProp(ctx, item, x, y, now, propsSheet = null) {
  switch (item.itemId) {
    case "bear_rug": drawBearRug(ctx, x + 16, y + 16); break;
    case "heart_rug": drawHeartRug(ctx, x + 16, y + 16); break;
    case "star_rug": drawStarRug(ctx, x + 16, y + 16); break;
    case "paw_trail":
      r(ctx, x + 5, y + 8, 6, 5, "#a8836e");
      r(ctx, x + 3, y + 4, 2, 3, "#a8836e");
      r(ctx, x + 7, y + 2, 2, 3, "#a8836e");
      r(ctx, x + 11, y + 4, 2, 3, "#a8836e");
      break;
    case "plant_pot":
      if (propsSheet?.draw(ctx, "plant_tall", x - 2, y)) break;
      r(ctx, x + 3, y + 28, 10, 3, "rgba(92,71,66,0.16)");
      r(ctx, x + 3, y + 18, 10, 11, INK);
      r(ctx, x + 4, y + 19, 8, 9, "#d68d67");
      r(ctx, x + 2, y + 6, 12, 13, INK);
      r(ctx, x + 3, y + 7, 10, 11, "#6eb07e");
      r(ctx, x + 5, y + 8, 4, 5, "#9ed4b1");
      break;
    case "floor_lamp":
      r(ctx, x + 4, y + 27, 8, 3, INK);
      r(ctx, x + 7, y + 12, 2, 15, INK);
      r(ctx, x + 2, y + 2, 12, 11, INK);
      r(ctx, x + 3, y + 3, 10, 9, "#ffe7a3");
      break;
    case "bookshelf":
      r(ctx, x + 2, y + 2, 28, 28, INK);
      r(ctx, x + 3, y + 3, 26, 26, "#a67554");
      r(ctx, x + 5, y + 5, 22, 8, "#6e4e42");
      r(ctx, x + 5, y + 16, 22, 9, "#6e4e42");
      for (let i = 0; i < 6; i++) {
        r(ctx, x + 6 + i * 3, y + 6, 2, 7, ["#f4c2d7", "#ffe082", "#9ed4b1", "#cbb6eb"][i % 4]);
        r(ctx, x + 6 + i * 3, y + 17, 2, 8, ["#89b7db", "#f2a5b6", "#ffe082", "#9ed4b1"][i % 4]);
      }
      break;
    case "arcade_cab":
      if (propsSheet?.draw(ctx, "arcade_cab", x - 2, y)) break;
      r(ctx, x + 1, y + 1, 14, 30, INK);
      r(ctx, x + 2, y + 2, 12, 28, "#8c6eb8");
      r(ctx, x + 3, y + 5, 10, 9, Math.floor(now / 320) % 2 === 0 ? "#ffe082" : "#9ed4b1");
      r(ctx, x + 3, y + 16, 10, 3, "#f4c2d7");
      break;
    case "vending":
      if (propsSheet?.draw(ctx, "vending_pink", x - 1, y)) break;
      r(ctx, x + 1, y + 1, 14, 30, INK);
      r(ctx, x + 2, y + 2, 12, 28, "#8abfe0");
      r(ctx, x + 3, y + 4, 10, 14, CREAM);
      r(ctx, x + 4, y + 6, 3, 4, "#f4c2d7");
      r(ctx, x + 8, y + 6, 3, 4, "#9ed4b1");
      r(ctx, x + 4, y + 12, 3, 4, "#ffe082");
      r(ctx, x + 8, y + 12, 3, 4, "#c8b6e2");
      r(ctx, x + 4, y + 22, 8, 5, INK);
      break;
    case "garland_set":
      drawGarland(ctx, x, y + 4, 32, now, true);
      break;
  }
}

export function createTycoonRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const camera = {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    zoom: 1,
    fitAll: true,
    vw: 1280,
    vh: 800,
    dpr: 1,
  };

  let hitTargets = []; // clickable boxes in screen coordinates: { x, y, w, h, kind, data }
  function pushHitTarget(tl, br, extra) {
    const rawW = br.sx - tl.sx;
    const rawH = br.sy - tl.sy;
    const minHit = 34;
    const w = Math.max(minHit, rawW);
    const h = Math.max(minHit, rawH);
    const x = tl.sx - (w - rawW) / 2;
    const y = tl.sy - (h - rawH) / 2;
    hitTargets.push({ x, y, w, h, ...extra });
  }
  const fxLayer = createFxLayer();
  const bossSheet = createCharSheet("boss");
  const propsSheet = createPropsSheet();
  // Drawn staff sheets (public/assets/chars/<name>/); staff without one keep the code-drawn chibi
  // Zone floor plates (Notion 7-C step 3); zones without a plate keep the code-drawn floor
  const zonePlates = createZonePlates(["solo", "couple", "guild", "island", "vip"]);
  const staffSheets = { bear_cleaner: createCharSheet("bear"), cat_server: createCharSheet("calico"), tech_squirrel: createCharSheet("squirrel"), dog_manager: createCharSheet("dog") };
  let bossPose = null; // { name, pending: true } until the boss stops walking, then { name, until }
  let lastFxNow = null;

  function updateViewport() {
    const rect = canvas.getBoundingClientRect();
    camera.vw = Math.max(300, rect.width || window.innerWidth);
    camera.vh = Math.max(300, rect.height || window.innerHeight);
    camera.dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(camera.vw * camera.dpr);
    const targetH = Math.round(camera.vh * camera.dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const mobile = camera.vw <= 768;
    const padX = mobile ? 6 : 16;
    const padTop = mobile ? 64 : 68;
    const padBottom = mobile ? 66 : 74;
    const availW = Math.max(180, camera.vw - padX * 2);
    const availH = Math.max(180, camera.vh - padTop - padBottom);
    camera.fitAll = true;
    camera.zoom = Math.max(0.32, Math.min(availW / WORLD_W, availH / WORLD_H));
    camera.x = WORLD_W / 2;
    camera.y = WORLD_H / 2 + (padBottom - padTop) / (2 * camera.zoom);
  }

  function resetSmartCamera() {
    camera.fitAll = true;
    updateViewport();
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      wx: camera.x + (sx - camera.vw / 2) / camera.zoom,
      wy: camera.y + (sy - camera.vh / 2) / camera.zoom,
      sx,
      sy,
    };
  }

  function worldToScreen(wx, wy) {
    return {
      sx: (wx - camera.x) * camera.zoom + camera.vw / 2,
      sy: (wy - camera.y) * camera.zoom + camera.vh / 2,
    };
  }

  function render(state, { buildItemId = null, hoverTile = null, now = performance.now() } = {}) {
    updateViewport();
    hitTargets = [];
    ctx.setTransform(camera.dpr, 0, 0, camera.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const h = Math.floor(state.minutes / 60) % 24;
    const phase = h >= 19 || h < 6 ? "night" : h >= 16 ? "dusk" : "day";
    const season = SEASONS[(state.seasonIndex || 0) % SEASONS.length].id;

    // Outer frame warm cocoa background
    r(ctx, 0, 0, camera.vw, camera.vh, phase === "night" ? "#3b2c38" : "#e9d7c3");

    ctx.save();
    ctx.translate(Math.round(camera.vw / 2), Math.round(camera.vh / 2));
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Exterior Stardew lawn & cobblestone terrace around the PC방
    const lawn = phase === "night" ? "#3c544b" : season === "autumn" ? "#d9c298" : season === "winter" ? "#e5ecf2" : "#b9dcb3";
    r(ctx, -360, -240, WORLD_W + 720, WORLD_H + 540, lawn);
    for (let gy = -120; gy < WORLD_H + 200; gy += 32) {
      for (let gx = -240; gx < WORLD_W + 240; gx += 32) {
        if (((gx + gy) / 32 | 0) % 2 === 0) r(ctx, gx + 4, gy + 4, 6, 4, "rgba(255,248,238,0.18)");
      }
    }
    // Front garden cobblestone walkway + flowerbeds + cozy lamp posts outside door
    r(ctx, -16, WORLD_H, WORLD_W + 32, 88, "#d9ccb8");
    r(ctx, -16, WORLD_H, WORLD_W + 32, 3, INK);
    r(ctx, 372, WORLD_H, 56, 88, "#f0dfc8");
    for (let sy = WORLD_H + 10; sy < WORLD_H + 80; sy += 18) {
      r(ctx, 378, sy, 44, 12, "#e3ceb3");
      r(ctx, 380, sy + 2, 40, 2, "rgba(255,248,238,0.45)");
    }
    for (const fx of [48, 128, 224, 304, 480, 568, 664, 736]) {
      r(ctx, fx, WORLD_H + 14, 46, 26, INK);
      r(ctx, fx + 2, WORLD_H + 16, 42, 22, "#7ab885");
      r(ctx, fx + 8, WORLD_H + 20, 6, 6, season === "autumn" ? "#f09d51" : "#f4c2d7");
      r(ctx, fx + 22, WORLD_H + 24, 6, 6, "#ffe082");
      r(ctx, fx + 34, WORLD_H + 19, 6, 6, "#cbb6eb");
    }

    // 1. Exterior Frame + Warm Honey Oak Floorboards
    r(ctx, -4, -4, WORLD_W + 8, WORLD_H + 8, INK);
    r(ctx, 0, 0, WORLD_W, WORLD_H, WOOD_LIGHT);
    for (let ty = 48; ty < WORLD_H - 16; ty += 16) {
      for (let tx = 16; tx < WORLD_W - 16; tx += 32) {
        if (((tx / 32 + ty / 16) | 0) % 2 === 0) r(ctx, tx, ty, 32, 15, WOOD_MID);
        r(ctx, tx, ty + 15, 32, 1, WOOD_DARK);
      }
    }

    // 2. Perimeter Walls + Panoramic Top Windows + Cafe Sign
    r(ctx, 0, 0, WORLD_W, 48, "#efe0ce");
    r(ctx, 0, 0, WORLD_W, 14, "#8c6758");
    r(ctx, 0, 48, WORLD_W, 5, "rgba(92, 71, 66, 0.14)");
    r(ctx, 0, 14, 16, WORLD_H - 14, "#c8b6e2");
    r(ctx, WORLD_W - 16, 14, 16, WORLD_H - 14, "#c8b6e2");
    r(ctx, 0, WORLD_H - 16, 376, 16, "#8c6758");
    r(ctx, 424, WORLD_H - 16, WORLD_W - 424, 16, "#8c6758");

    // Entrance threshold mat + wood kiosk
    r(ctx, 376, WORLD_H - 22, 48, 12, "#f4c2d7");
    r(ctx, 376, WORLD_H - 22, 48, 2, INK);
    if (!propsSheet.draw(ctx, "kiosk_front", KIOSK_POINT.x - 10, KIOSK_POINT.y - 30)) {
      r(ctx, KIOSK_POINT.x - 10, KIOSK_POINT.y - 24, 20, 26, INK);
      r(ctx, KIOSK_POINT.x - 9, KIOSK_POINT.y - 23, 18, 24, "#cbb6eb");
      r(ctx, KIOSK_POINT.x - 7, KIOSK_POINT.y - 20, 14, 9, "#9ed4b1");
    }

    const winSky = phase === "night" ? "#54476e" : phase === "dusk" ? "#f2b8a2" : "#bfe3f7";
    for (let wx = 40; wx <= WORLD_W - 88; wx += 48) {
      if (wx >= 312 && wx <= 456) continue;
      r(ctx, wx, 14, 38, 28, INK);
      r(ctx, wx + 2, 16, 34, 24, winSky);
      r(ctx, wx + 18, 16, 2, 24, INK);
      r(ctx, wx + 4, 18, 10, 4, "rgba(255, 248, 238, 0.35)");
    }
    drawRoundedPanel(ctx, 326, 14, 148, 26, "#f7c5d8", INK);
    ctx.fillStyle = INK;
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.shopName || "길모퉁이 PC방", 400, 27);

    // 3. Central Walk Aisle Pastel Runner
    r(ctx, 388, 206, 24, 324, INK);
    r(ctx, 390, 208, 20, 320, "#d8ebd9");
    for (let ry = 218; ry < 520; ry += 18) {
      r(ctx, 397, ry, 6, 5, "#f4c2d7");
    }

    // 4. Open Kitchen Snack Counter ("매점 · SNACK")
    const cb = COUNTER_BOX;
    r(ctx, cb.x - 2, cb.y - 2, cb.w + 4, cb.h + 4, INK);
    r(ctx, cb.x, cb.y, cb.w, cb.h, "#f7efe5");
    r(ctx, cb.x, cb.y, cb.w, 16, "#a67554");
    for (let ax = cb.x + 8; ax < cb.x + cb.w - 8; ax += 12) {
      r(ctx, ax, cb.y + 4, 8, 10, (ax / 12 | 0) % 2 === 0 ? "#f4c2d7" : CREAM);
    }
    drawRoundedPanel(ctx, cb.x + 42, cb.y + 2, 92, 15, "#ffe7eb", INK);
    ctx.fillStyle = INK;
    ctx.font = "bold 9px sans-serif";
    ctx.fillText("매점 · SNACK", cb.x + 88, cb.y + 10);
    // Appliances + Bakery showcase + Steaming Ramen pot
    if (propsSheet.ready) {
      propsSheet.draw(ctx, "fridge_front", cb.x + 8, cb.y + 18);
      propsSheet.draw(ctx, "ramen_stove_3", cb.x + 42, cb.y + 24);
      propsSheet.draw(ctx, "counter_pos_front", cb.x + 88, cb.y + 20);
      propsSheet.draw(ctx, "snack_rack_1", cb.x + 128, cb.y + 18);
      propsSheet.draw(ctx, "counter_panel_4", cb.x + 42, cb.y + 52);
      propsSheet.draw(ctx, "recycle_bins", cb.x + cb.w - 46, cb.y + 50);
    } else {
      r(ctx, cb.x + 12, cb.y + 24, 24, 24, INK);
      r(ctx, cb.x + 14, cb.y + 26, 20, 20, "#9ed4b1"); // fridge
      r(ctx, cb.x + 44, cb.y + 24, 36, 24, INK);
      r(ctx, cb.x + 46, cb.y + 26, 32, 20, "#8f99ad"); // ramen stove
      const boil = Math.floor(now / 180) % 3;
      r(ctx, cb.x + 56, cb.y + 18 - boil * 2, 4, 4, "rgba(255,248,238,0.8)");
      r(ctx, cb.x + 92, cb.y + 24, 72, 22, INK);
      r(ctx, cb.x + 94, cb.y + 26, 68, 18, "#d99d6a"); // front serving counter
      r(ctx, cb.x + 100, cb.y + 20, 20, 12, "#f4c2d7"); // cake display
      r(ctx, cb.x + 132, cb.y + 20, 18, 12, "#ffe082");
    }

    // 5. Render 6 Zones (Pastel Floor Rugs, Unique Table Silhouettes, or Locked Veils)
    const unlockedSet = new Set(state.unlockedZones || ["starter"]);
    zonePlates.track(unlockedSet, now);
    const zonePal = {
      starter: ["#e8f2df", "#b2d9bf"],
      solo: ["#fae0ea", "#f0b6ca"],
      couple: ["#daf0df", "#9ed4b1"],
      guild: ["#fff0cb", "#e6c373"],
      island: ["#e6dff7", "#c3aee6"],
      vip: ["#fce3ed", "#d6b8eb"],
    };

    for (const zone of ZONES) {
      const unlocked = unlockedSet.has(zone.id);
      const { x, y, w, h: zh } = zone.rect;
      const pal = zonePal[zone.style] || zonePal.starter;

      if (unlocked && zonePlates.draw(ctx, zone, now)) {
        // plate paints floor, walls, booths and rugs; only the PCs/desks are drawn on top
        const tierP = state.zonePcTier[zone.id] || 1;
        zone.seats.forEach((s, idx) => drawMonitorAndDesk(ctx, s, tierP, state.seatStates[s.id], now, propsSheet, idx));
        continue;
      }

      r(ctx, x, y, w, zh, INK);
      r(ctx, x + 2, y + 2, w - 4, zh - 4, unlocked ? pal[0] : "#dfd5cc");
      r(ctx, x + 4, y + 4, w - 8, zh - 8, unlocked ? pal[0] : "#e8e0d8");
      r(ctx, x + 2, y + 2, w - 4, 4, unlocked ? pal[1] : "#c2b5ab");

      if (!unlocked) {
        // Locked pastel blueprint + construction vibe + clickable unlock ribbon!
        r(ctx, x + 6, y + 6, w - 12, zh - 12, "rgba(244, 225, 210, 0.42)");
        ctx.save();
        ctx.strokeStyle = "#b59a8a";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x + 8, y + 8, w - 16, zh - 16);
        ctx.restore();
        for (const s of zone.seats) {
          r(ctx, s.deskX + 2, s.deskY + 2, 20, 14, "rgba(180, 160, 150, 0.3)");
        }
        const bx = x + w / 2 - 64;
        const by = y + zh / 2 - 16;
        const canAfford = state.gold >= zone.cost;
        drawRoundedPanel(ctx, bx, by, 128, 32, canAfford ? "#ffe082" : CREAM, INK);
        ctx.fillStyle = INK;
        ctx.font = "bold 9px sans-serif";
        ctx.fillText(`🔒 ${zone.name}`, x + w / 2, by + 11);
        ctx.fillText(`${zone.cost} G 해금`, x + w / 2, by + 23);

        const tl = worldToScreen(bx, by);
        const br = worldToScreen(bx + 128, by + 32);
        pushHitTarget(tl, br, { kind: "unlock-zone", zoneId: zone.id });
        continue;
      }

      // Unique non-rigid architectural table accents for unlocked zones
      if (zone.id === "island") {
        // Big 6-seat hollow group table outline & center LAN hub cables!
        r(ctx, x + 36, y + 44, 288, 40, INK);
        r(ctx, x + 38, y + 46, 284, 36, WOOD_MID);
        r(ctx, x + 90, y + 58, 180, 12, "#cbb6eb");
        drawStarRug(ctx, x + w / 2, y + 24);
      } else if (zone.id === "guild") {
        // 5-seat octagonal guild centerpiece table
        r(ctx, x + 34, y + 44, 92, 62, INK);
        r(ctx, x + 36, y + 46, 88, 58, WOOD_MID);
        r(ctx, x + 66, y + 64, 28, 22, "#f4c2d7");
        r(ctx, x + 72, y + 68, 16, 14, "#ffe082");
      } else if (zone.id === "solo") {
        // Private pastel pink dividers + cute heart & bear center rugs
        r(ctx, x + w / 2 - 2, y + 8, 4, zh - 16, "#d99db2");
        drawHeartRug(ctx, x + w / 2, y + 62);
        drawBearRug(ctx, x + w / 2, y + 186);
      } else if (zone.id === "vip") {
        drawHeartRug(ctx, x + 92, y + 114);
        drawStarRug(ctx, x + 144, y + 114);
        drawBearRug(ctx, x + 42, y + 114);
      }

      // Render desks & monitors cleanly for this zone
      const tier = state.zonePcTier[zone.id] || 1;
      zone.seats.forEach((s, idx) => {
        drawMonitorAndDesk(ctx, s, tier, state.seatStates[s.id], now, propsSheet, idx);
      });
    }

    // 6. Layer-0 Rugs (`category === "rug"`)
    for (const f of state.placedFurniture || []) {
      const def = FURNITURE_CATALOG.find((item) => item.id === f.itemId);
      if (def?.category === "rug") drawFurnitureProp(ctx, f, f.tx * TILE, f.ty * TILE, now, propsSheet);
    }

    // 7. Build Mode Grid & Hover Preview
    if (buildItemId) {
      ctx.save();
      for (let ty = 4; ty < GRID_ROWS - 2; ty += 2) {
        for (let tx = 2; tx < GRID_COLS - 2; tx += 2) {
          ctx.strokeStyle = "rgba(92, 71, 66, 0.16)";
          ctx.lineWidth = 1;
          ctx.strokeRect(tx * TILE, ty * TILE, TILE * 2, TILE * 2);
        }
      }
      if (hoverTile) {
        const def = FURNITURE_CATALOG.find((f) => f.id === buildItemId);
        const valid = canPlaceFurniture(state, buildItemId, hoverTile.tx, hoverTile.ty);
        r(ctx, hoverTile.tx * TILE, hoverTile.ty * TILE, (def?.w || 1) * TILE, (def?.h || 1) * TILE, valid ? "rgba(132, 201, 155, 0.48)" : "rgba(235, 118, 128, 0.48)");
        if (valid) drawFurnitureProp(ctx, { itemId: buildItemId }, hoverTile.tx * TILE, hoverTile.ty * TILE, now, propsSheet);
      }
      ctx.restore();
    }

    // 8. Y-Sorted Foreground Entities: Down-facing chair backs, UP/SIDE Chair Backs, Tall Props, Customers, Staff, Boss!
    const drawables = [];

    for (const zone of ZONES) {
      if (!unlockedSet.has(zone.id)) continue;
      const tier = state.zonePcTier[zone.id] || 1;
      const cTint = tier >= 3 ? "#f7d478" : tier === 2 ? "#f7c2d6" : "#c8b6e2";
      const cShade = tier >= 3 ? "#c9963a" : tier === 2 ? "#cf86a1" : "#9987ba";
      zone.seats.forEach((s, idx) => {
        if (s.dir === "down") {
          drawables.push({ y: s.y - 8, fn: () => drawChairSeatDown(ctx, s.x, s.y, cTint, cShade, propsSheet, idx) });
        } else {
          drawables.push({ y: s.y + 4, fn: () => drawChairBack(ctx, s.x, s.y, s.dir, cTint, cShade, propsSheet, idx) });
        }
      });
    }

    for (const f of state.placedFurniture || []) {
      const def = FURNITURE_CATALOG.find((item) => item.id === f.itemId);
      if (def && def.category !== "rug") {
        const px = f.tx * TILE, py = f.ty * TILE;
        drawables.push({ y: py + def.h * TILE, fn: () => drawFurnitureProp(ctx, f, px, py, now, propsSheet) });
      }
    }

    const drawChibiEntity = (code, x, y, dir, action, frame, badge = null, highlight = false, clickKind = null, clickData = null) => {
      const sheet = getSpriteSheet(code);
      const row = action === "sit"
        ? ({ up: 4, right: 5, left: 6, down: 11 }[dir] ?? 4)
        : ({ down: 0, up: 1, right: 2, left: 3 }[dir] ?? 0);
      const col = action === "sit"
        ? (frame % 4)
        : action === "walk" ? (1 + (frame % 6)) : 0;

      if (highlight) {
        r(ctx, x - 9, y - 3, 18, 6, "rgba(132, 201, 155, 0.55)");
      } else {
        r(ctx, x - 8, y - 2, 16, 4, "rgba(92, 71, 66, 0.25)");
      }
      ctx.drawImage(sheet, col * 32, row * 64, 32, 64, Math.round(x - 16), Math.round(y - 54), 32, 64);

      if (badge) {
        drawRoundedPanel(ctx, x - 18, y + 3, 36, 12, CREAM, INK);
        ctx.fillStyle = INK;
        ctx.font = "bold 7px sans-serif";
        ctx.fillText(badge, x, y + 9);
      }
      if (clickKind) {
        const tl = worldToScreen(x - 14, y - 42);
        const br = worldToScreen(x + 14, y + 8);
        pushHitTarget(tl, br, { kind: clickKind, data: clickData });
      }
    };

    const animTick = Math.floor(now / 150);
    // Boss playable owner character
    const bossMoving = Math.hypot(state.boss.targetX - state.boss.x, state.boss.targetY - state.boss.y) > 2;
    if (bossPose?.pending && !bossMoving) bossPose = { name: bossPose.name, until: now + 1000 };
    if (bossPose && !bossPose.pending && now > bossPose.until) bossPose = null;
    const useCat = bossSkin(state) === "cat" && bossSheet.ready;
    drawables.push({
      y: state.boss.y,
      fn: () => {
        if (!useCat) {
          drawChibiEntity(state.avatar, state.boss.x, state.boss.y, state.boss.dir, bossMoving ? "walk" : "idle", animTick, "사장님", true);
          return;
        }
        const { x, y } = state.boss;
        r(ctx, x - 9, y - 3, 18, 6, "rgba(132, 201, 155, 0.55)");
        const anim = bossMoving ? `walk_${state.boss.dir}` : (bossPose && !bossPose.pending ? bossPose.name : `idle_${state.boss.dir}`);
        bossSheet.draw(ctx, anim, x, y, now);
        drawRoundedPanel(ctx, x - 18, y + 3, 36, 12, CREAM, INK);
        ctx.fillStyle = INK;
        ctx.font = "bold 7px sans-serif";
        ctx.fillText("사장님", x, y + 9);
      },
    });

    // Physically walking staff
    for (const stf of state.staffEntities || []) {
      const moving = Boolean(stf.targetSeatId || stf.patrolTarget);
      const code = stf.type === "cat_server" ? "100b60"
        : stf.type === "bear_cleaner" ? "200c70"
        : stf.type === "tech_squirrel" ? "800886" : "741a14";
      const tag = stf.type === "cat_server" ? "서빙"
        : stf.type === "bear_cleaner" ? "청소"
        : stf.type === "tech_squirrel" ? "수리" : "매니저";
      const sheet = staffSheets[stf.type];
      drawables.push({
        y: stf.y,
        fn: () => {
          if (!sheet?.ready) {
            drawChibiEntity(code, stf.x, stf.y, stf.dir, moving ? "walk" : "idle", animTick + 2, tag);
            return;
          }
          r(ctx, stf.x - 8, stf.y - 2, 16, 4, "rgba(92, 71, 66, 0.25)");
          sheet.draw(ctx, `${moving ? "walk" : "idle"}_${stf.dir || "down"}`, stf.x, stf.y, now);
          drawRoundedPanel(ctx, stf.x - 18, stf.y + 3, 36, 12, CREAM, INK);
          ctx.fillStyle = INK;
          ctx.font = "bold 7px sans-serif";
          ctx.fillText(tag, stf.x, stf.y + 9);
        },
      });
    }

    // Customers (real arrival -> sit -> leave lifecycle!)
    for (const c of state.customers || []) {
      const action = c.state === "sitting" ? "sit" : "walk";
      drawables.push({
        y: c.y,
        fn: () => drawChibiEntity(c.avatar, c.x, c.y, c.dir, action, animTick + (c.seatId?.charCodeAt(0) || 0), null, false, "npc", c),
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    // 9. Interactive Floating Seat Task Bubbles ("🍜 짜계치", "👑 VIP!", "🧹 청소!", "🔧 수리!")
    const bob = Math.sin(now / 260) * 3;
    for (const zone of ZONES) {
      if (!unlockedSet.has(zone.id)) continue;
      for (const s of zone.seats) {
        const ss = state.seatStates[s.id];
        if (!ss) continue;
        let label = "", bg = "#fff5d6", iconBubble = "";
        if (ss.need === "order") {
          const rec = RECIPES.find((rc) => rc.id === ss.recipeId);
          label = ss.vip ? `👑 ${rec?.name?.slice(0, 4) || "VIP"}!` : `🍜 ${rec?.name?.slice(0, 4) || "주문"}`;
          bg = ss.vip ? "#ffe082" : "#fff5d6";
          iconBubble = ss.vip ? "bubble_coin" : "bubble_food";
        } else if (ss.need === "repair") {
          label = "🔧 수리!";
          bg = "#d6e8ff";
          iconBubble = "bubble_repair";
        } else if (ss.dirty && !ss.occupantId) {
          label = "🧹 청소!";
          bg = "#ffe0ea";
          iconBubble = "bubble_clean";
        }
        if (!label) continue;
        const bw = 54, bh = 18;
        const bx = s.x - bw / 2;
        const by = s.y - 54 + bob;
        if (iconBubble && propsSheet.ready) {
          propsSheet.draw(ctx, iconBubble, s.x - 10, by - 19);
        }
        drawRoundedPanel(ctx, bx, by, bw, bh, bg, ss.vip ? "#8f4722" : INK);
        ctx.fillStyle = INK;
        ctx.font = "bold 9px sans-serif";
        ctx.fillText(label, s.x, by + 9.5);

        const tl = worldToScreen(bx - 4, by - 4);
        const br = worldToScreen(bx + bw + 4, by + bh + 4);
        pushHitTarget(tl, br, { kind: "seat-task", seatId: s.id });
      }
    }

    // 10. Atmospheric Dusk/Night Lighting + 4-Season Stardew Particles
    if (phase === "dusk") {
      r(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(244, 178, 140, 0.13)");
    } else if (phase === "night") {
      r(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(72, 54, 102, 0.19)");
      for (const f of state.placedFurniture || []) {
        if (f.itemId === "floor_lamp") {
          r(ctx, f.tx * TILE - 18, f.ty * TILE - 8, 52, 42, "rgba(255, 224, 155, 0.22)");
        }
      }
    }

    const t = now * 0.001;
    if (season === "spring") {
      for (let i = 0; i < 16; i++) {
        const px = ((i * 59 + t * (10 + (i % 4))) % (WORLD_W - 32)) + 16;
        const py = ((i * 41 + Math.sin(t + i) * 14 + t * (7 + (i % 3))) % (WORLD_H - 60)) + 48;
        r(ctx, px, py, 3, 2, i % 2 === 0 ? "#f7b5ca" : "#fde0ea");
      }
    } else if (season === "summer") {
      for (let i = 0; i < 14; i++) {
        const px = 40 + ((i * 62 + Math.cos(t * 0.9 + i) * 16) % (WORLD_W - 80));
        const py = 60 + ((i * 39 + Math.sin(t * 1.1 + i * 2) * 12) % (WORLD_H - 120));
        r(ctx, px, py, 3, 3, Math.floor(t * 3 + i) % 2 === 0 ? "rgba(255,234,138,0.85)" : "rgba(255,234,138,0.35)");
      }
    } else if (season === "autumn") {
      for (let i = 0; i < 16; i++) {
        const px = ((i * 57 + t * (11 + (i % 3))) % (WORLD_W - 32)) + 16;
        const py = ((i * 37 + Math.sin(t * 0.8 + i) * 10 + t * (9 + (i % 3))) % (WORLD_H - 60)) + 48;
        r(ctx, px, py, 3, 3, i % 2 === 0 ? "#e88d55" : "#d96654");
      }
    } else {
      for (let i = 0; i < 18; i++) {
        const px = ((i * 53 + Math.sin(t + i) * 10) % (WORLD_W - 32)) + 16;
        const py = ((i * 33 + t * (10 + (i % 4))) % (WORLD_H - 60)) + 48;
        r(ctx, px, py, 3, 3, i % 3 === 0 ? "#e8eef7" : CREAM);
      }
    }

    // 11. pixelfx effect layer (above characters, bubbles and lighting), world pixels at 30 fps
    fxLayer.update(lastFxNow === null ? 0 : now - lastFxNow);
    lastFxNow = now;
    fxLayer.draw(ctx);

    ctx.restore();
  }

  /** Play a boss pose (serve_clean, happy_chat) for 1 s once the boss has finished walking. */
  function queueBossPose(name) {
    bossPose = { name, pending: true };
  }

  /** Spawn a pixel effect at a WORLD position (px). The renderer converts to screen while drawing. */
  function spawnFx(tag, worldX, worldY) {
    return fxLayer.spawn(tag, worldX, worldY);
  }

  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    // Check topmost clickable bubbles/ribbons/NPCs first (reverse insertion order)
    for (let i = hitTargets.length - 1; i >= 0; i--) {
      const t = hitTargets[i];
      if (sx >= t.x && sx <= t.x + t.w && sy >= t.y && sy <= t.y + t.h) return t;
    }
    return null;
  }

  return {
    camera,
    resetSmartCamera,
    screenToWorld,
    worldToScreen,
    render,
    hitTest,
    spawnFx,
    preloadFx: fxLayer.preload,
    queueBossPose,
  };
}
