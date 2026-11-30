import { FLOOR, LANDMARKS, ROOMS, WORLD, center, roomPartitions, toPercent, toPixels } from "./cafe-map.mjs";

const T = window.cafePixelTiles;
const { PAL } = T;
const scene = document.querySelector(".scene");
const viewport = scene.parentElement;
const avatars = document.getElementById("cafe-avatars");
const clerk = document.getElementById("cafe-delivery-clerk");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const { width: WIDTH, height: HEIGHT } = WORLD;
const pixel = (point) => {
  const { x, y } = toPixels(point);
  return { x: Math.round(x), y: Math.round(y) };
};
const xPct = (x) => x / WIDTH * 100;
const yPct = (y) => y / HEIGHT * 100;

function makeCanvas(className, width = WIDTH, height = HEIGHT) {
  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("aria-hidden", "true");
  canvas.getContext("2d").imageSmoothingEnabled = false;
  return canvas;
}

const backdrop = makeCanvas("cafe-art-base");
const effects = makeCanvas("cafe-art-effects");
const base = backdrop.getContext("2d");
const overlay = effects.getContext("2d");
const shade = document.createElement("div");
shade.className = "cafe-art-shade";
shade.setAttribute("aria-hidden", "true");
shade.hidden = true;
scene.prepend(backdrop);
clerk.after(shade, effects);
avatars.append(clerk);
scene.dataset.canvasWorld = "";

let ready = false;
let area = "";
let layout = [];
let glass = [];
let screens = new Map();
const loungeSeats = new Map();
const loungeTargets = document.createElement("div");
loungeTargets.className = "world-seat-targets";
scene.append(loungeTargets);
let occupied = new Set();
let npcSeats = new Set();
let away = new Set();
let activeSeat = null;
let equippedProps = [];
let tycoonDecor = new Set(["bear-rugs", "vip-rugs", "garlands", "planters"]);
let currentSeason = "spring";
let bootAt = 0;
let lastPhase;
let lastWeather;
let doorAt = -Infinity;
let relaxZones;

function placeTarget(element, anchor) {
  const point = center(anchor);
  element.style.setProperty("--x", xPct(point.x) + "%");
  element.style.setProperty("--y", yPct(point.y) + "%");
  element.style.left = xPct(point.x) + "%";
  element.style.top = yPct(point.y) + "%";
}
placeTarget(document.getElementById("kiosk-pin"), LANDMARKS.kiosk);
placeTarget(document.querySelector(".snack-counter"), { x: 512, y: 448, w: 32, h: 16 });
placeTarget(document.getElementById("cafe-board-pin"), LANDMARKS.board);

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(0, Math.round(w)), Math.max(0, Math.round(h)));
}

function foreground(layer, x, y, depth) {
  Object.assign(layer.style, {
    left: xPct(x) + "%", top: yPct(y) + "%",
    width: xPct(layer.width) + "%", height: yPct(layer.height) + "%",
    zIndex: String(Math.round(yPct(depth) * 10) + 1),
  });
  avatars.append(layer);
}

function paintShop() {
  const { x, y, w, h } = LANDMARKS.counter;
  // Crisp enclosed kitchen & snack-bar bay (clear distinction from main wooden hall floor)
  rect(base, x - 2, y - 2, w + 4, h + 4, PAL.k);
  T.floor(base, x, y, w, h, true);
  // Back wall + left upper stub (leaves clerk exit open at bottom-left) + right enclosing wall
  T.partition(base, { x, y, w, h: 16 }, true);
  T.partition(base, { x, y: y + 16, w: 16, h: 32 }, true);
  T.partition(base, { x: x + w - 16, y: y + 16, w: 16, h: h - 16 }, true);

  // Cozy pastel striped awning & "매점" signboard along back wall
  const signW = 96;
  const signX = x + Math.round((w - signW) / 2);
  const signY = y - 6;
  rect(base, signX - 2, signY - 2, signW + 4, 16, PAL.k);
  for (let i = 0; i < signW; i += 8) {
    rect(base, signX + i, signY, 8, 12, (i / 8) % 2 === 0 ? PAL.r3 : PAL.p3);
  }
  rect(base, signX + 12, signY + 1, signW - 24, 10, PAL.k);
  rect(base, signX + 13, signY + 2, signW - 26, 8, PAL.p3);
  base.save();
  base.fillStyle = PAL.k;
  base.font = "bold 8px sans-serif";
  base.textAlign = "center";
  base.textBaseline = "middle";
  base.fillText("매점 · SNACK", x + w / 2, signY + 6.5);
  base.restore();

  // Properly aligned back kitchen fixtures (all feet aligned at y + 48)
  T.prop(base, "fridge_drinks_S", x + 16, y, "mint");
  T.prop(base, "stove_S", x + 32, y + 16, "lavender");
  T.prop(base, "prep_table_S", x + 48, y + 16, "wood");
  T.prop(base, "sink_double_S", x + 80, y, "cream");
  T.prop(base, "espresso_S", x + 112, y + 16, "rose");
  T.prop(base, "mat_S", x, y + 48, "wood");

  // Front service counter with POS register, cups, glass bakery showcase & pastry tray (zero loose floor food!)
  const counterW = w - 32;
  const front = makeCanvas("cafe-art-prop-front", counterW, 32);
  const ctx = front.getContext("2d");
  for (let col = 0; col < counterW; col += 16) T.prop(ctx, "counter_S", col, 0, "wood");
  T.prop(ctx, "register_S", 0, 0, "cream");
  T.prop(ctx, "cups_stack_S", 16, 0, "cream");
  T.prop(ctx, "cake_case_S", 48, 0, "rose");
  T.prop(ctx, "cake_case_S", 64, 0, "mint");
  T.prop(ctx, "pastry_tray_S", 80, 0, "wood");
  T.prop(ctx, "napkins_S", 96, 0, "cream");
  foreground(front, x + 16, y + 48, y + 70);
}

function paintLoungeSeat(name, x, y, tone, label) {
  T.prop(base, name, x, y, tone);
  const { w, h, seats } = T.seatObject(name, x, y);
  const front = makeCanvas("cafe-art-prop-front", w, h);
  T.furnitureFront(front.getContext("2d"), name, tone);
  foreground(front, x, y, Math.max(...seats.map(seat => seat.y)));
  for (const seat of seats) {
    const key = "lounge:" + loungeSeats.size;
    const point = toPercent(seat);
    const stand = toPercent({ x: seat.x, y: seat.y + 14 });
    loungeSeats.set(key, { point, stand, direction: seat.direction });
    const button = document.createElement("button");
    button.type = "button";
    button.className = "world-target";
    button.dataset.tip = label;
    button.setAttribute("aria-label", label + " " + (loungeSeats.size));
    button.style.left = point.x + "%";
    button.style.top = point.y + "%";
    button.addEventListener("click", () => window.cafeWorld?.toggleLoungeSeat(key));
    loungeTargets.append(button);
  }
}

function drawHeartRug(ctx, cx, cy, _r = 13, fill = "#f7b5ca", trim = "#fbe0ea") {
  const rx = Math.round(cx), ry = Math.round(cy);
  const rows = [
    [-9, [-7, -2], [2, 7]],
    [-8, [-9, -1], [1, 9]],
    [-7, [-10, 10]],
    [-6, [-11, 11]],
    [-5, [-11, 11]],
    [-4, [-11, 11]],
    [-3, [-10, 10]],
    [-2, [-10, 10]],
    [-1, [-9, 9]],
    [0, [-8, 8]],
    [1, [-7, 7]],
    [2, [-6, 6]],
    [3, [-5, 5]],
    [4, [-4, 4]],
    [5, [-3, 3]],
    [6, [-2, 2]],
    [7, [-1, 1]],
    [8, [0, 0]],
  ];
  const on = (x, y) => rows.some(([ry0, ...segs]) => ry0 === y && segs.some(([a, b]) => x >= a && x <= b));
  for (const [dy, ...segs] of rows) {
    for (const [x0, x1] of segs) {
      for (let dx = x0; dx <= x1; dx++) {
        const border = !on(dx - 1, dy) || !on(dx + 1, dy) || !on(dx, dy - 1) || !on(dx, dy + 1);
        const inner = dy >= -4 && dy <= 2 && Math.abs(dx) <= 6 - Math.max(0, dy);
        ctx.fillStyle = border ? PAL.k : (inner ? trim : fill);
        ctx.fillRect(rx + dx, ry + dy, 1, 1);
      }
    }
  }
}

function drawBearRug(ctx, cx, cy) {
  const rx = Math.round(cx), ry = Math.round(cy);
  const ears = [[-9, -7], [9, -7]];
  for (const [ex, ey] of ears) {
    rect(ctx, rx + ex - 4, ry + ey - 3, 8, 7, PAL.k);
    rect(ctx, rx + ex - 3, ry + ey - 2, 6, 5, "#ba8054");
    rect(ctx, rx + ex - 2, ry + ey - 1, 4, 3, "#e6b48a");
  }
  rect(ctx, rx - 12, ry - 7, 24, 16, PAL.k);
  rect(ctx, rx - 11, ry - 6, 22, 14, "#c98d5e");
  rect(ctx, rx - 9, ry - 5, 18, 11, "#dba172");
  rect(ctx, rx - 5, ry + 1, 10, 6, "#f7efe5");
  rect(ctx, rx - 2, ry + 2, 4, 2, PAL.k);
  rect(ctx, rx - 1, ry + 4, 2, 1, PAL.k);
  rect(ctx, rx - 6, ry - 2, 2, 2, PAL.k);
  rect(ctx, rx + 4, ry - 2, 2, 2, PAL.k);
  rect(ctx, rx - 8, ry + 1, 2, 1, "#f09ab0");
  rect(ctx, rx + 6, ry + 1, 2, 1, "#f09ab0");
}

function drawStarRug(ctx, cx, cy, fill = "#ffe082", trim = "#fff3c4") {
  const rx = Math.round(cx), ry = Math.round(cy);
  const rows = [
    [-11, 2], [-10, 3], [-9, 4], [-8, 5], [-7, 6],
    [-6, 13], [-5, 12], [-4, 11], [-3, 10], [-2, 9],
    [-1, 8], [0, 8], [1, 9], [2, 10], [3, 10], [4, 11], [5, 11],
    [6, 8], [7, 6], [8, 4], [9, 2],
  ];
  for (const [dy, half] of rows) {
    rect(ctx, rx - half - 1, ry + dy, half * 2 + 2, 1, PAL.k);
    rect(ctx, rx - half, ry + dy, half * 2, 1, fill);
    if (half > 4 && Math.abs(dy) < 5) rect(ctx, rx - Math.max(1, half - 4), ry + dy, Math.max(2, (half - 4) * 2), 1, trim);
  }
}

function drawPawPrints(ctx, coords) {
  for (const [px, py] of coords) {
    const x = Math.round(px), y = Math.round(py);
    rect(ctx, x - 2, y, 4, 3, "#a8836e");
    rect(ctx, x - 3, y - 3, 2, 2, "#a8836e");
    rect(ctx, x, y - 4, 2, 2, "#a8836e");
    rect(ctx, x + 2, y - 2, 2, 2, "#a8836e");
  }
}

function drawGarland(ctx, x, y, w) {
  const colors = ["#f2a2b8", "#ffe082", "#9ed4b1", "#cbb6eb"];
  rect(ctx, x, y, w, 1, PAL.k);
  for (let i = 0; i < Math.floor(w / 8); i++) {
    const fx = x + i * 8 + 2;
    const c = colors[i % colors.length];
    rect(ctx, fx, y + 1, 5, 1, PAL.k);
    rect(ctx, fx + 1, y + 2, 3, 2, c);
    rect(ctx, fx + 2, y + 4, 1, 1, PAL.k);
  }
}

function paintZoneMat(ctx, x, y, w, h, fill, border) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, PAL.k);
  rect(ctx, x, y, w, h, border);
  rect(ctx, x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4), fill);
}

function paintHall() {
  T.floor(base, FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h);
  // Subtle ambient contact shadow under north baseboard & perimeter walls
  rect(base, 16, 48, 736, 5, "rgba(76, 56, 61, 0.14)");

  // Cozy woven runner carpet down central aisle & pastel zone carpets under the 6 PC banks
  paintZoneMat(base, 394, 58, 28, 412, "#d8ebd9", "#f4c2d7");
  rect(base, 398, 60, 20, 408, "#e6f2e4");
  for (let ry = 70; ry < 462; ry += 18) {
    rect(base, 405, ry, 6, 4, "#f4c2d7");
    rect(base, 406, ry - 1, 4, 6, "#f7efe5");
  }
  const bankStyles = [
    ["#d8eddf", "#b2d9bf"], // top row: mint-sage
    ["#f7e8ca", "#edd09d"], // mid-left: butter cream
    ["#daf0df", "#b6dbbe"], // mid-right: soft mint
    ["#e8ddf5", "#cbb5e6"], // bot-left: lavender
    ["#fae0ea", "#f0b6ca"], // bot-right: baby pink
  ];
  const bankOffsets = [[16, 5], [16, 12], [27, 12], [16, 19], [27, 19]];
  bankOffsets.forEach(([tx, ty], i) => {
    paintZoneMat(base, tx * 16 - 6, ty * 16 - 5, 8 * 16 + 12, 4 * 16 + 10, bankStyles[i][0], bankStyles[i][1]);
  });
  paintZoneMat(base, 27 * 16 - 6, 5 * 16 - 5, 8 * 16 + 12, 4 * 16 + 10, "#d8eddf", "#b2d9bf");
  for (const [, ty] of [[16, 5], [27, 5], [16, 12], [27, 12], [16, 19], [27, 19]]) {
    const bx = _bIdx => _bIdx;
    void bx;
  }
  for (const [bx, by] of [[16, 5], [27, 5], [16, 12], [27, 12], [16, 19], [27, 19]]) {
    rect(base, bx * 16 - 2, (by + 4) * 16 + 1, 8 * 16 + 4, 4, "rgba(76, 56, 61, 0.14)");
  }

  T.wall(base, 0, 0, WIDTH, 16, "cream", false, true);
  T.wall(base, 0, 496, 368, 16, "cream", false, true);
  T.wall(base, 400, 496, 368, 16, "cream", false, true);
  T.wall(base, 16, 16, 736, 32, "cream");
  T.wall(base, 0, 16, 16, 480, "lavender", false, true);
  T.wall(base, 752, 16, 16, 480, "lavender", false, true);
  glass.push(...T.windowPanel(base, 48, 16, 192, 32), ...T.windowPanel(base, 528, 16, 192, 32));
  // Rich top-wall cafe signage, clocks, shelves & pastel garlands
  T.prop(base, "picture_S", 256, 16, "rose");
  T.prop(base, "shelf_wall_S", 288, 16, "wood");
  T.prop(base, "clock_S", 336, 16, "cream");
  T.prop(base, "clock_S", 432, 16, "lavender");
  T.prop(base, "shelf_wall_S", 464, 16, "wood");
  T.prop(base, "picture_S", 496, 16, "mint");
  rect(base, 362, 16, 60, 13, PAL.k);
  rect(base, 363, 17, 58, 11, "#f7c5d8");
  base.save();
  base.fillStyle = PAL.k;
  base.font = "bold 7px sans-serif";
  base.textAlign = "center";
  base.textBaseline = "middle";
  base.fillText("길모퉁이 PC", 392, 22.5);
  base.restore();
  for (const [x, y] of [[240, 48], [352, 48], [416, 48], [512, 48]]) {
    T.prop(base, "pendant_S", x, y - 32, "cream");
  }
  if (tycoonDecor.has("garlands")) {
    drawGarland(base, 48, 16, 192);
    drawGarland(base, 528, 16, 192);
  }
  if (tycoonDecor.has("arcade")) {
    T.workstation(base, "vending", 272, 16, 1);
    T.prop(base, "bookshelf_S", 480, 16, "wood");
  }

  const accents = { solo: "rose", duo: "mint", team: "lavender", squad: "rose" };
  for (const room of ROOMS) {
    const { x, y, w, h } = room.rect;
    T.rug(base, x + 16, y + 16, w - 32, h - 16, accents[room.space]);
    for (const part of roomPartitions(room)) {
      const useWood = part.h === 16 || room.space === "squad" || room.space === "team";
      T.partition(base, part, useWood);
      if (part.h === 16) rect(base, part.x, part.y + part.h, part.w, 3, "rgba(76, 56, 61, 0.12)");
    }
    if (room.side === "south") T.prop(base, "mat_S", room.door.x, room.door.y, accents[room.space]);
    if (room.space !== "solo") {
      T.prop(base, "picture_S", x + Math.floor(w / 2 / 16) * 16, y - 16, accents[room.space]);
    }
    if (tycoonDecor.has("garlands")) {
      drawGarland(base, x + 18, y + 16, Math.max(24, w - 36));
    }
  }
  // Signature cozy Tycoon shaped rugs inside rooms & hallways
  drawHeartRug(base, 72, 118, 12, "#f7b5ca", "#fde3ec");
  drawHeartRug(base, 72, 230, 11, "#f7b5ca", "#fde3ec");
  drawBearRug(base, 152, 118);
  drawBearRug(base, 152, 230);
  if (tycoonDecor.has("vip-rugs")) {
    drawHeartRug(base, 86, 366, 14, "#f7b5ca", "#fde3ec");
    drawStarRug(base, 146, 366);
    drawBearRug(base, 108, 444);
    drawHeartRug(base, 686, 120, 11, "#f7b5ca", "#fde3ec");
    drawBearRug(base, 686, 232);
    drawStarRug(base, 686, 356);
  }
  if (tycoonDecor.has("bear-rugs")) {
    drawBearRug(base, 408, 174);
    drawBearRug(base, 408, 286);
    drawPawPrints(base, [
      [226, 120], [226, 168], [226, 228], [226, 300], [226, 368],
      [584, 120], [584, 228], [584, 340], [384, 474],
    ]);
  }
  // Cozy room decor between desks & non-walkable walls (keeps doorways and seat approaches open)
  T.prop(base, "plant_small_S", 42 * 16, 5 * 16, "mint");     // duo-1 between desks
  T.prop(base, "plant_small_S", 42 * 16, 12 * 16, "mint");    // duo-2 between desks
  T.prop(base, "bookshelf_S", 40 * 16, 18 * 16, "wood");      // team-1 north wall shelf
  T.prop(base, "lamp_floor_S", 46 * 16 - 16, 19 * 16, "cream");
  T.prop(base, "plant_small_S", 40 * 16, 27 * 16, "mint");    // team-1 lower-left corner
  T.prop(base, "bookshelf_S", 4 * 16, 18 * 16, "wood");       // squad-1 north wall shelf
  T.prop(base, "side_table_S", 4 * 16, 19 * 16, "wood");      // squad-1 between top desks
  T.prop(base, "cup_S", 4 * 16, 19 * 16, "rose");
  T.prop(base, "side_table_S", 8 * 16, 19 * 16, "wood");      // squad-1 between top desks
  T.prop(base, "plant_small_S", 4 * 16, 24 * 16, "mint");     // squad-1 between bottom desks
  T.prop(base, "lamp_floor_S", 8 * 16, 24 * 16, "cream");     // squad-1 warm lamp between bottom desks

  const lounge = LANDMARKS.lounge;
  T.rug(base, lounge.x, lounge.y, lounge.w - 16, lounge.h, "lavender");
  paintLoungeSeat("sofa2_S", lounge.x + 16, lounge.y, "rose", "라운지 소파");
  T.prop(base, "table_round_S", lounge.x + 48, lounge.y + 16, "wood");
  paintLoungeSeat("armchair_E", lounge.x + 64, lounge.y + 16, "mint", "라운지 안락의자");
  T.prop(base, "plant_small_S", lounge.x, lounge.y + 32, "mint");
  paintShop();

  const booth = LANDMARKS.booth;
  T.rug(base, booth.x, booth.y, booth.w, booth.h, "mint");
  T.partition(base, { x: booth.x, y: booth.y, w: booth.w, h: 16 });
  T.partition(base, { x: booth.x, y: booth.y + 16, w: 16, h: 32 });
  T.prop(base, "hood_S", booth.x + 16, booth.y - 16, "cream");
  T.prop(base, "mat_S", booth.x + 16, booth.y + 32, "mint");
  T.jamb(base, booth.x + 16, booth.y + 48, 16);
  T.workstation(base, "ashtray", booth.x + 16, booth.y + 16, 1);

  const { kiosk, board, entrance, terrace } = LANDMARKS;
  T.workstation(base, "kiosk", kiosk.x, kiosk.y, 1);
  T.prop(base, "menu_board_S", board.x, board.y - 16, "rose");
  T.prop(base, "mat_S", entrance.x, entrance.y - 16, "rose");
  T.jamb(base, entrance.x, entrance.y, 16);
  T.prop(base, "mat_S", terrace.x, terrace.y, "mint");
  T.prop(base, "plant_tall_S", 704, 432, "mint");
  T.prop(base, "plant_small_S", 208, 368, "mint");
  T.prop(base, "plant_tall_S", 80, 432, "mint");
  T.prop(base, "plant_small_S", 656, 432, "mint");
  T.prop(base, "menu_stand_S", 336, 464, "wood");
  T.prop(base, "bin_S", 688, 448, "cream");
  if (tycoonDecor.has("planters")) {
    T.prop(base, "plant_small_S", 224, 64, "mint");
    T.prop(base, "plant_small_S", 576, 64, "mint");
    T.prop(base, "plant_small_S", 224, 304, "mint");
    T.prop(base, "plant_small_S", 576, 304, "mint");
  }

  // Depth-sorted chair fronts: grouped per seat row so foreground chairs never clip walking guests or down-facing seats!
  const chairRows = new Map();
  for (const seat of layout) {
    const panel = T.desk(base, seat);
    screens.set(seat.key, panel);
    if (seat.direction === "down") continue;
    const { x, y } = T.chairPosition(seat);
    const rowY = Math.round(seat.foot.y);
    let entry = chairRows.get(rowY);
    if (!entry) {
      const canvas = makeCanvas("cafe-art-chairs");
      canvas.style.zIndex = String(Math.round(yPct(rowY) * 10) + 1);
      entry = { canvas, ctx: canvas.getContext("2d") };
      chairRows.set(rowY, entry);
      avatars.append(canvas);
    }
    T.chairFront(entry.ctx, seat, false, Math.round(x), Math.round(y));
  }
}

function paintBreakArea() {
  const outside = area === "terrace";
  const config = relaxZones[area];
  const machine = pixel(config.spots.find(({ mode }) => mode === (outside ? "coffee" : "candy")));
  const door = pixel(config.door);
  const doorX = T.snap(door.x - 16);

  if (outside) {
    // 2F Outdoor Rooftop Terrace: open sky/skyline + balustrade + warm wood deck + cozy café cluster
    T.skyline(base, 0, 0, WIDTH, 240, lastPhase, lastWeather);
    T.floor(base, 48, 256, 672, 240, true, false, "tile");
    T.floor(base, 128, 256, 512, 128, false, false, "wood");
    T.rug(base, 256, 288, 240, 80, "mint");
    // Balustrade & perimeter patio borders with bottom doorway at relaxZones.terrace.door
    T.partition(base, { x: 112, y: 240, w: 544, h: 16 }, true);
    T.partition(base, { x: 112, y: 256, w: 16, h: 144 }, true);
    T.partition(base, { x: 640, y: 256, w: 16, h: 144 }, true);
    if (doorX > 128) T.partition(base, { x: 128, y: 384, w: doorX - 128, h: 16 }, true);
    if (doorX + 32 < 640) T.partition(base, { x: doorX + 32, y: 384, w: 640 - (doorX + 32), h: 16 }, true);
    T.jamb(base, doorX, 384, 16);
    T.prop(base, "mat_S", doorX, 368, "mint");
    // Skyline benches, cafe table cluster, lanterns, plants & coffee machine
    T.prop(base, "bench_S", 272, 264, "mint");
    T.prop(base, "bench_S", 432, 264, "lavender");
    T.prop(base, "table_round_S", 192, 320, "wood");
    T.prop(base, "armchair_E", 160, 320, "mint");
    T.prop(base, "side_table_S", 512, 288, "wood");
    T.workstation(base, "ashtray", 528, 280, 1);
    T.prop(base, "plant_tall_S", 128, 336, "mint");
    T.prop(base, "plant_tall_S", 608, 336, "mint");
    T.prop(base, "plant_small_S", 608, 264, "mint");
    for (const lx of [224, 384, 544]) T.prop(base, "pendant_S", lx, 224, "cream");
  } else {
    // Indoor Smoking Booth: enclosed 4 walls + panoramic skyline windows + exhaust hoods + plush lounge
    T.floor(base, 80, 240, 608, 112);
    T.wall(base, 64, 144, 640, 96, "cream");
    glass.push(...T.windowPanel(base, 144, 160, 480, 48));
    for (const hx of [208, 352, 560]) T.prop(base, "hood_S", hx, 160, "cream");
    T.prop(base, "picture_S", 96, 160, "rose");
    T.prop(base, "picture_S", 640, 160, "rose");
    T.partition(base, { x: 64, y: 240, w: 16, h: 128 }, true);
    T.partition(base, { x: 688, y: 240, w: 16, h: 128 }, true);
    if (doorX > 80) T.partition(base, { x: 80, y: 352, w: doorX - 80, h: 16 }, true);
    if (doorX + 32 < 688) T.partition(base, { x: doorX + 32, y: 352, w: 688 - (doorX + 32), h: 16 }, true);
    T.jamb(base, doorX, 352, 16);
    T.prop(base, "mat_S", doorX, 336, "rose");

    T.rug(base, 112, 256, 208, 80, "rose");
    T.prop(base, "sofa2_S", 128, 256, "rose");
    T.prop(base, "table_round_S", 176, 288, "wood");
    T.prop(base, "armchair_E", 224, 288, "mint");
    T.prop(base, "bench_S", 288, 256, "lavender");
    T.prop(base, "bench_S", 496, 256, "mint");
    T.workstation(base, "ashtray", 344, 232, 1);
    T.workstation(base, "ashtray", 592, 232, 1);
    T.prop(base, "plant_tall_S", 96, 304, "mint");
    T.prop(base, "plant_tall_S", 656, 304, "mint");
    T.prop(base, "plant_small_S", 416, 256, "mint");
  }
  T.workstation(base, "vending", T.snap(machine.x - 16), T.snap(machine.y - 64), 2);
}

function paintBase() {
  screens = new Map();
  loungeSeats.clear();
  loungeTargets.replaceChildren();
  glass = [];
  avatars.querySelectorAll(".cafe-art-chair, .cafe-art-chairs, .cafe-art-prop-front").forEach((node) => node.remove());
  rect(base, 0, 0, WIDTH, HEIGHT, PAL.p2);
  if (area === "hall") paintHall();
  else paintBreakArea();
}

function paintEffects(now) {
  if (!ready || !area || document.hidden) return;
  const phase = document.body.dataset.cafeLight || "night";
  const weather = document.body.dataset.cafeWeather || "rain";
  if (phase !== lastPhase || (area === "terrace" && weather !== lastWeather)) {
    lastPhase = phase;
    lastWeather = weather;
    paintBase();
  }
  const night = phase === "night" || phase === "dusk";
  overlay.clearRect(0, 0, WIDTH, HEIGHT);
  for (const { x, y, w } of glass) {
    for (let offset = 0; offset < w; offset += 16) {
      for (let row = 0; row < 3; row++) {
        const tone = night ? "rgba(199,177,225,.12)" : weather === "rain" ? "rgba(155,185,207,.14)" : "rgba(255,219,155,.18)";
        rect(overlay, x + offset + row * 16, y + 16 + row * 16, 16, 16, tone);
      }
    }
  }
  shade.hidden = !night;
  if (area === "hall") {
    const glowAlpha = night ? 0.14 : 0.05;
    for (const [lx, ly] of [[248, 56], [360, 56], [424, 56], [520, 56], [136, 404], [728, 324]]) {
      rect(overlay, lx - 14, ly - 8, 28, 16, `rgba(255, 224, 155, ${glowAlpha})`);
    }
  }
  const screenPalettes = [
    ["#5773a3", "#ffe082", "#9ed4b1"],
    ["#7b5899", "#f4c2d7", "#fff5eb"],
    ["#4b8a84", "#b8f0d8", "#ffe082"],
    ["#6e564f", "#f7c588", "#d8c2f0"],
  ];
  let scrIdx = 0;
  for (const [key, { x, y, w, h }] of screens) {
    scrIdx++;
    if (key !== activeSeat && !occupied.has(key) && !npcSeats.has(key)) continue;
    const booting = key === activeSeat && !motion.matches && now - bootAt < 800;
    const pal = screenPalettes[scrIdx % screenPalettes.length];
    rect(overlay, x, y, w, h, away.has(key) ? PAL.c1 : pal[0]);
    if (away.has(key)) rect(overlay, x + w / 2 - 1, y + h / 2 - 1, 3, 3, PAL.y3);
    else if (booting) rect(overlay, x + 1, y + h - 2, (w - 2) * Math.max(0, (now - bootAt) / 800), 1, PAL.g3);
    else {
      rect(overlay, x + 1, y + 1, w - 2, 2, pal[1]);
      if (w >= 6 && h >= 4) rect(overlay, x + 2, y + 3, Math.max(2, w - 5), 1, pal[2]);
      rect(overlay, x - 1, y + h, w + 2, 2, "rgba(255, 226, 180, 0.14)");
    }
  }
  if (area === "hall" && activeSeat && equippedProps.length) {
    const activePanel = screens.get(activeSeat);
    if (activePanel) {
      const px = Math.round(activePanel.trayX) - 6;
      const py = Math.round(activePanel.trayY) - 6;
      equippedProps.slice(0, 3).forEach((propId, idx) => {
        const dx = px + (idx - 1) * 6;
        if (propId === "cactus") {
          rect(overlay, dx, py + 2, 4, 3, PAL.y2);
          rect(overlay, dx + 1, py - 1, 2, 3, PAL.g2);
        } else if (propId === "cat") {
          rect(overlay, dx, py, 5, 4, PAL.r3);
          rect(overlay, dx, py - 1, 1, 1, PAL.k);
          rect(overlay, dx + 4, py - 1, 1, 1, PAL.k);
        } else if (propId === "mug") {
          rect(overlay, dx, py + 1, 4, 4, PAL.p3);
          rect(overlay, dx + 1, py, 2, 1, PAL.v);
        } else if (propId === "lamp") {
          rect(overlay, dx + 1, py + 2, 2, 3, PAL.k);
          rect(overlay, dx, py - 1, 4, 3, PAL.y3);
        } else if (propId === "headset") {
          rect(overlay, dx, py + 1, 5, 1, PAL.d);
          rect(overlay, dx, py + 2, 1, 2, PAL.r1);
          rect(overlay, dx + 4, py + 2, 1, 2, PAL.r1);
        } else {
          rect(overlay, dx + 1, py, 3, 5, PAL.t3);
        }
      });
    }
  }
  if (area === "hall" && night) T.animation(overlay, "neon_open", 368, 32, Math.floor(now / (motion.matches ? 480 : 160)));
  if (area === "hall") {
    if (phase === "dusk") {
      rect(overlay, 0, 0, WIDTH, HEIGHT, "rgba(244, 178, 140, 0.11)");
    }
    if (!motion.matches && night && tycoonDecor.has("garlands")) {
      const tw = Math.floor(now / 360) % 2;
      for (let gx = 52; gx <= 708; gx += 24) {
        if (gx > 236 && gx < 528 && gx % 48 !== 0) continue;
        const glow = ((gx / 24 + tw) % 2 === 0) ? "#ffe899" : "#ffd2e4";
        rect(overlay, gx, 19, 2, 2, glow);
        rect(overlay, gx - 2, 17, 6, 6, "rgba(255, 232, 153, 0.14)");
      }
    }
    if (!motion.matches) {
      const t = now * 0.001;
      if (currentSeason === "spring") {
        for (let i = 0; i < 14; i++) {
          const px = ((i * 59 + t * (9 + (i % 4))) % 736) + 16;
          const py = ((i * 41 + Math.sin(t + i) * 14 + t * (6 + (i % 3))) % 460) + 28;
          rect(overlay, px, py, 2, 2, i % 2 === 0 ? "#f7b5ca" : "#fde0ea");
        }
      } else if (currentSeason === "summer") {
        const flyAlpha = night || phase === "dusk" ? 0.85 : 0.45;
        for (let i = 0; i < 12; i++) {
          const px = 44 + ((i * 64 + Math.cos(t * 0.9 + i) * 16) % 680);
          const py = 54 + ((i * 39 + Math.sin(t * 1.1 + i * 2) * 12) % 410);
          const pulse = Math.floor(t * 3 + i) % 2 === 0;
          rect(overlay, px, py, 2, 2, `rgba(255, 234, 138, ${pulse ? flyAlpha : flyAlpha * 0.4})`);
        }
      } else if (currentSeason === "autumn") {
        for (let i = 0; i < 14; i++) {
          const px = ((i * 57 + t * (10 + (i % 3))) % 736) + 16;
          const py = ((i * 37 + Math.sin(t * 0.8 + i) * 10 + t * (8 + (i % 3))) % 460) + 28;
          rect(overlay, px, py, 3, 2, i % 2 === 0 ? "#e88d55" : "#d96654");
        }
      } else if (currentSeason === "winter") {
        for (let i = 0; i < 16; i++) {
          const px = ((i * 53 + Math.sin(t + i) * 8) % 736) + 16;
          const py = ((i * 33 + t * (9 + (i % 4))) % 460) + 28;
          rect(overlay, px, py, 2, 2, i % 3 === 0 ? "#e8eef7" : "#f7efe5");
        }
      }
    }
  }
  if (area === "terrace") {
    T.weatherLoop(overlay, weather, now, motion.matches);
    if (weather !== "clear") T.weatherLoop(overlay, "wind", now, motion.matches);
  } else if (glass.length) {
    // Indoor rooms (hall & booth): clip rain/snow/leaves strictly to exterior glass windows
    overlay.save();
    overlay.beginPath();
    for (const pane of glass) overlay.rect(pane.x, pane.y, pane.w, pane.h);
    overlay.clip();
    T.weatherLoop(overlay, weather, now, motion.matches);
    overlay.restore();
  }
  if (area === "hall" && clerk.dataset.mode === "cook" && !clerk.hidden) {
    T.animation(overlay, "stove", LANDMARKS.counter.x + 32, LANDMARKS.counter.y + 16, Math.floor(now / 125));
    T.animation(overlay, "steam", LANDMARKS.counter.x + 32, LANDMARKS.counter.y, Math.floor(now / 125));
  } else if (area === "hall") {
    T.animation(overlay, "steam", LANDMARKS.counter.x + 32, LANDMARKS.counter.y, Math.floor(now / 180));
  }
  if (area === "hall" && !motion.matches && now - doorAt < 650) {
    const { x, y, w } = LANDMARKS.entrance;
    rect(overlay, x + 3, y, w - 6, 12, "rgba(255, 226, 173, 0.35)");
  }
}

window.cafeArt = {
  pixel,
  loungeSeat: (key) => loungeSeats.get(key),
  chairDirection: (seat) => ready ? T.chairPosition(seat).direction : seat.direction,
  kitchenClerk: toPercent({ x: 544, y: 443 }),
  place: (point) => toPercent(pixel(point)),
  screen(key) {
    const panel = screens.get(key);
    return panel && { ...toPercent(panel), w: xPct(panel.w), h: yPct(panel.h) };
  },
  tray(key) {
    const panel = screens.get(key);
    return panel && toPercent({ x: panel.trayX, y: panel.trayY });
  },
  show(space, seats) {
    if (area === space) return;
    area = space;
    layout = seats;
    lastPhase = "";
    paintEffects(performance.now());
  },
  updateScreens(seat, seats, awaySeats) {
    if (activeSeat !== seat) bootAt = performance.now();
    activeSeat = seat;
    occupied = seats;
    away = awaySeats;
    paintEffects(performance.now());
  },
  setNpcSeats(seats) {
    npcSeats = seats instanceof Set ? seats : new Set(seats || []);
  },
  setDeskProps(list) {
    equippedProps = Array.isArray(list) ? list.slice(0, 3) : [];
  },
  setTycoonDecor(list) {
    tycoonDecor = list instanceof Set ? new Set(list) : new Set(list || []);
    if (ready && area) {
      paintBase();
      paintEffects(performance.now());
    }
  },
  setSeason(season) {
    if (!season || currentSeason === season) return;
    currentSeason = season;
    if (ready && area) paintEffects(performance.now());
  },
  openDoor() { doorAt = performance.now(); },
};

Promise.all([T.ready, import("./world.js")]).then(([, world]) => {
  relaxZones = world.relaxZones;
  viewport.style.setProperty("--cafe-margin-tile", `url("${T.marginTile()}")`);
  ready = true;
  scene.dataset.artReady = "";
  paintEffects(performance.now());
  document.dispatchEvent(new Event("cafe-art-ready"));
  setInterval(() => paintEffects(performance.now()), 110);
}).catch((error) => {
  const message = document.createElement("p");
  message.className = "cafe-art-message";
  message.setAttribute("role", "status");
  message.textContent = "픽셀 에셋을 불러오지 못했어요.";
  scene.append(message);
  console.error(error);
});
