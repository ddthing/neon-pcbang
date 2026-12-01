// Cozy Pastel PC방 Tycoon v2 60fps Canvas Renderer, Sprite Sheet Cache & Owner Free-Pan Camera
import { drawAvatarSheet16x24, TYCOON_CHAR_W, TYCOON_CHAR_H, normalizeAvatarCode, encodeAvatarCode } from "./avatar-sprites.js";
import {
  WORLD_W, WORLD_H, TILE, GRID_COLS, GRID_ROWS, COUNTER_BOX, COUNTER_CHECKOUT_POINT, ENTRANCE, KIOSK_POINT,
  ZONES, FURNITURE_CATALOG, RECIPES, SEASONS, canPlaceFurniture, isPeakTime, bossSkin, hasAutoCheckout,
  STAIRS_POINT, FUSEBOX_POINT, FLOOR2_FACILITIES, isFloor2Unlocked,
} from "./tycoon-engine.mjs";
import { facilityUpgradeCost } from "./tycoon-floors.mjs";
import { createFxLayer } from "./tycoon-fx.js";
import { createCharSheet } from "./tycoon-chars.js";
import { createZonePlates } from "./tycoon-zones.js";
import { createPropsSheet } from "./tycoon-props.js";
import { computeNoise } from "./tycoon-noise.mjs";
import { createSpriteStore, withSpriteOverrides } from "./sprite-store.mjs";
import { createLightingLayer } from "./tycoon-lighting.mjs";
import { drawIcon, hasIcon } from "./pixel-icons.mjs";
import { drawTile16, drawDotShadow, hexToRgb, thresholdAlpha1Bit } from "./pixel-tiles-tycoon.mjs";
import {
  cameraFit, clampCenterFloat, lerpCamera, stepScaleK, computeBlit, worldToCss, cssToWorld, TOP_HUD_PAD_WORLD,
} from "./tycoon-camera.mjs";
import { eventEffects } from "./tycoon-events.mjs";

const INK = "#3b2820";
const CREAM = "#f7efe5";
const CREAM_HI = "#fff3e4";
const WOOD_LIGHT = "#ecd9c0";
const WOOD_MID = "#e3cca8";
const WOOD_DARK = "#cfa882";
const BORDER_BROWN = "#5c3d30";
// Step 3 비트맵 폰트 규칙: 캔버스(간판·팻말·말풍선·플로팅 숫자)는 갈무리(Galmuri11/Galmuri9) 원크기 + 1비트 알파 임계 처리
const DISPLAY_FONT_FAMILY = "'Galmuri11', 'Mabiyet', monospace";
const PIXEL_FONT_FAMILY = "'Galmuri9', 'Mabiyet', monospace";

const bitmapTextCache = new Map();
let bitmapFontGen = 0;

function clearBitmapTextCache() {
  bitmapTextCache.clear();
  bitmapFontGen += 1;
}

/**
 * 1비트 알파(0 또는 255) 비트맵 글자 스프라이트 생성 및 캐시.
 * 안티앨리어싱 반투명 번짐 없이 1:1 도트 격자에 딱 맞게 찍는다.
 */
function getBitmapTextCanvas(text, size, family, fill, outline = null) {
  const str = String(text ?? "");
  const key = `${bitmapFontGen}|${size}|${family}|${fill}|${outline || ""}|${str}`;
  const cached = bitmapTextCache.get(key);
  if (cached) return cached;
  if (typeof document === "undefined" || !str) return null;

  const pad = outline ? 2 : 1;
  const probe = document.createElement("canvas");
  const pctx = probe.getContext("2d");
  if (!pctx) return null;
  pctx.font = `${size}px ${family}`;
  const tw = Math.max(1, Math.ceil(pctx.measureText(str).width));
  const w = tw + pad * 2 + 2;
  const h = Math.ceil(size * 1.45) + pad * 2;
  probe.width = w;
  probe.height = h;

  const gctx = probe.getContext("2d", { willReadFrequently: true });
  if (!gctx) return null;
  gctx.clearRect(0, 0, w, h);
  gctx.font = `${size}px ${family}`;
  gctx.textAlign = "center";
  gctx.textBaseline = "middle";
  gctx.fillStyle = "#3b2820";
  gctx.fillText(str, Math.floor(w / 2), Math.floor(h / 2) + 1);

  const img = gctx.getImageData(0, 0, w, h);
  const bin = thresholdAlpha1Bit(img.data, w, h, hexToRgb(fill), outline ? hexToRgb(outline) : null, 92);
  img.data.set(bin);
  gctx.putImageData(img, 0, 0);

  const entry = { cvs: probe, w, h, tw };
  if (bitmapTextCache.size > 256) bitmapTextCache.clear();
  bitmapTextCache.set(key, entry);
  return entry;
}

function drawBitmapText(ctx, text, x, y, { fill = INK, outline = null, size = 9, family = PIXEL_FONT_FAMILY, align = "center" } = {}) {
  const entry = getBitmapTextCanvas(text, size, family, fill, outline);
  if (!entry) return 0;
  const dx = align === "left" ? Math.round(x) - (outline ? 2 : 1) : Math.round(x - entry.w / 2);
  const dy = Math.round(y - entry.h / 2);
  ctx.drawImage(entry.cvs, dx, dy);
  return entry.tw;
}

function drawPixelTag(ctx, text, x, y, fill = CREAM_HI, outline = INK, size = 9, family = PIXEL_FONT_FAMILY) {
  drawBitmapText(ctx, text, x, y, { fill, outline, size, family, align: "center" });
}

function drawWovenRug(ctx, x, y, w, h, main, border, trim = CREAM_HI) {
  r(ctx, x, y, w, h, INK);
  r(ctx, x + 1, y + 1, w - 2, h - 2, border);
  r(ctx, x + 3, y + 3, w - 6, h - 6, trim);
  r(ctx, x + 4, y + 4, w - 8, h - 8, main);
  // Subtle pixel weave pattern
  for (let py = y + 6; py < y + h - 6; py += 4) {
    for (let px = x + 6 + ((py / 4) % 2) * 2; px < x + w - 6; px += 6) {
      r(ctx, px, py, 2, 1, "rgba(255, 247, 236, 0.35)");
    }
  }
  // Cute fringe tassels left & right
  for (let py = y + 3; py < y + h - 3; py += 3) {
    r(ctx, x - 2, py, 2, 1, trim);
    r(ctx, x + w, py, 2, 1, trim);
  }
}

function drawArchRoomBorder(ctx, x, y, w, h, doorX = null, doorW = 34) {
  // 3/4 탑다운 건축 벽: 윗면(크림 캡) + 정면 두께(우드·스톤 페이스) + 진갈색 #3B2820 외곽선 + 1px 접지 그림자
  const cap = CREAM_HI;
  const face = "#d6c3b2";
  const faceShade = "#c2ab96";
  // 상단 벽 (윗면 3px + 정면 두께 3px)
  r(ctx, x, y, w, 7, INK);
  r(ctx, x + 1, y + 1, w - 2, 2, cap);
  r(ctx, x + 1, y + 3, w - 2, 1, INK);
  r(ctx, x + 1, y + 4, w - 2, 2, face);
  r(ctx, x + 1, y + 7, w - 2, 2, "rgba(59, 40, 32, 0.16)");
  // 좌·우측 벽 (윗면 캡 + 안쪽 측면 명암)
  r(ctx, x, y, 5, h, INK);
  r(ctx, x + 1, y + 1, 2, h - 2, cap);
  r(ctx, x + 3, y + 1, 1, h - 2, faceShade);
  r(ctx, x + w - 5, y, 5, h, INK);
  r(ctx, x + w - 4, y + 1, 2, h - 2, cap);
  r(ctx, x + w - 2, y + 1, 1, h - 2, faceShade);
  // 하단 벽 (윗면 2px + 정면 두께 3px + 출입구 문지방)
  const drawBottomSeg = (sx, sw) => {
    if (sw < 4) return;
    r(ctx, sx, y + h - 7, sw, 7, INK);
    r(ctx, sx + 1, y + h - 6, sw - 2, 2, cap);
    r(ctx, sx + 1, y + h - 4, sw - 2, 1, INK);
    r(ctx, sx + 1, y + h - 3, sw - 2, 2, face);
    r(ctx, sx + 1, y + h, sw - 2, 2, "rgba(59, 40, 32, 0.16)");
  };
  if (doorX === null) {
    drawBottomSeg(x, w);
  } else {
    const leftW = Math.max(5, doorX - x);
    const rightX = doorX + doorW;
    const rightW = Math.max(5, x + w - rightX);
    drawBottomSeg(x, leftW);
    drawBottomSeg(rightX, rightW);
    r(ctx, doorX, y + h - 4, doorW, 4, INK);
    r(ctx, doorX, y + h - 3, doorW, 2, WOOD_MID);
  }
}

function drawLockedConstructionZone(ctx, zone, canAfford, worldToScreen, pushHitTarget) {
  const { x, y, w, h: zh } = zone.rect;
  // 가벼운 공사 구역 바닥 음영 (반투명 양피지·점선·책상 실루엣 완전 제거)
  r(ctx, x + 6, y + 6, w - 12, zh - 12, "rgba(59, 40, 32, 0.05)");

  // 입구 방향(중앙 통로 쪽)에 32px 여백을 두고 16×16 나무 바리케이드 펜스 배치
  const gapW = 32;
  const bottomGap = zone.id === "island" || zone.id === "guild";
  const rightGap = zone.id === "solo" || zone.id === "vip";
  const leftGap = zone.id === "couple";
  const hGapStart = Math.round(x + (w - gapW) / 2);
  const vGapStart = Math.round(y + (zh - gapW) / 2);

  // 상단·하단 가로 펜스 (모서리 말뚝까지 빈틈없이 연결)
  const hPositions = [];
  for (let fx = x + 16; fx <= x + w - 32; fx += 16) hPositions.push(fx);
  if (hPositions.length && hPositions[hPositions.length - 1] < x + w - 32) hPositions.push(x + w - 32);
  for (const fx of hPositions) {
    drawTile16(ctx, "fence_h", fx, y);
    if (!(bottomGap && fx + 8 >= hGapStart && fx < hGapStart + gapW)) {
      drawDotShadow(ctx, fx + 8, y + zh - 1, 7, 1);
      drawTile16(ctx, "fence_h", fx, y + zh - 16);
    }
  }
  // 좌측·우측 세로 펜스 (모서리 말뚝까지 빈틈없이 연결)
  const vPositions = [];
  for (let fy = y + 16; fy <= y + zh - 32; fy += 16) vPositions.push(fy);
  if (vPositions.length && vPositions[vPositions.length - 1] < y + zh - 32) vPositions.push(y + zh - 32);
  for (const fy of vPositions) {
    if (!(leftGap && fy + 8 >= vGapStart && fy < vGapStart + gapW)) {
      drawTile16(ctx, "fence_v", x, fy);
    }
    if (!(rightGap && fy + 8 >= vGapStart && fy < vGapStart + gapW)) {
      drawTile16(ctx, "fence_v", x + w - 16, fy);
    }
  }
  // 네 모서리 튼튼한 나무 말뚝 + 접지 도트 그림자
  for (const [px, py] of [[x, y], [x + w - 16, y], [x, y + zh - 16], [x + w - 16, y + zh - 16]]) {
    drawDotShadow(ctx, px + 8, py + 15, 5, 1);
    drawTile16(ctx, "fence_post", px, py);
  }

  // 모서리 포장 박스 더미 + 미니 안전콘 (3/4 입체 소품 + 도트 그림자)
  const crateSpots = [
    [x + 18, y + 18, "crate_stack"],
    [x + 34, y + 20, "crate_small"],
    [x + w - 36, y + zh - 36, "crate_stack"],
    [x + w - 52, y + zh - 34, "cone_small"],
  ];
  for (const [cx, cy, tileId] of crateSpots) {
    if (cx + 16 < x + w - 12 && cy + 16 < y + zh - 12) {
      drawDotShadow(ctx, cx + 8, cy + 15, 6, 1);
      drawTile16(ctx, tileId, cx, cy);
    }
  }

  // 자물쇠 해금 나무 팻말 (3/4 나무 액자 + 다리 기둥 + 도트 그림자, 클릭 판정 유지)
  const signW = 144;
  const signH = 34;
  const bx = Math.round(x + (w - signW) / 2);
  const by = Math.round(y + (zh - signH) / 2) - 2;
  // 나무 팻말 다리 + 도트 접지 그림자
  drawDotShadow(ctx, bx + 24, by + signH + 6, 6, 1);
  drawDotShadow(ctx, bx + signW - 24, by + signH + 6, 6, 1);
  r(ctx, bx + 21, by + signH - 1, 6, 7, INK);
  r(ctx, bx + 22, by + signH - 1, 4, 6, WOOD_DARK);
  r(ctx, bx + 22, by + signH - 1, 2, 6, WOOD_MID);
  r(ctx, bx + signW - 27, by + signH - 1, 6, 7, INK);
  r(ctx, bx + signW - 26, by + signH - 1, 4, 6, WOOD_DARK);
  r(ctx, bx + signW - 26, by + signH - 1, 2, 6, WOOD_MID);
  // 팻말 본체 (진갈색 외곽선 + 3/4 나무 프레임 + 크림/골드 안내판)
  r(ctx, bx, by, signW, signH, INK);
  r(ctx, bx + 1, by + 1, signW - 2, signH - 2, WOOD_DARK);
  r(ctx, bx + 1, by + 1, signW - 2, 2, WOOD_LIGHT);
  r(ctx, bx + 3, by + 3, signW - 6, signH - 6, INK);
  r(ctx, bx + 4, by + 4, signW - 8, signH - 8, canAfford ? "#ffe082" : CREAM_HI);
  r(ctx, bx + 4, by + 4, signW - 8, 2, canAfford ? "#fff3e4" : "#fffbf5");

  const nameEntry = getBitmapTextCanvas(zone.name, 11, DISPLAY_FONT_FAMILY, INK, null);
  const nameW = nameEntry ? nameEntry.tw : zone.name.length * 10;
  const startX = Math.round(x + w / 2 - (nameW + 15) / 2);
  drawIcon(ctx, "lock", startX, by + 6, 1);
  drawBitmapText(ctx, zone.name, startX + 15 + nameW / 2, by + 12, { fill: INK, size: 12, family: DISPLAY_FONT_FAMILY });
  drawBitmapText(ctx, `${zone.cost.toLocaleString("ko-KR")} G 해금`, x + w / 2, by + 24, { fill: INK, size: 9, family: PIXEL_FONT_FAMILY });

  if (worldToScreen && pushHitTarget) {
    const tl = worldToScreen(bx, by);
    const br = worldToScreen(bx + signW, by + signH + 6);
    pushHitTarget(tl, br, { kind: "unlock-zone", zoneId: zone.id });
  }
}

function buildStaticWorldCanvas(phase, season, shopName) {
  if (typeof document === "undefined") return null;
  const cvs = document.createElement("canvas");
  cvs.width = WORLD_W;
  cvs.height = WORLD_H;
  const c = cvs.getContext("2d");
  c.imageSmoothingEnabled = false;

  // 1. 저채도 3톤 세로 원목 판자 바닥 (가구·캐릭터 대비 확보, 이음매 부드럽게)
  const tones = ["#e2d5c4", "#dcd0be", "#d8cab8"];
  r(c, 0, 48, WORLD_W, WORLD_H - 48, "#ded1bf");
  for (let px = 14; px < WORLD_W - 14; px += 6) {
    const colIdx = Math.floor((px - 14) / 6);
    const offset = (colIdx * 11) % 24;
    for (let py = 48 - offset; py < WORLD_H - 14; py += 24) {
      const y0 = Math.max(48, py);
      const y1 = Math.min(WORLD_H - 14, py + 24);
      if (y1 <= y0) continue;
      const tone = tones[(colIdx * 3 + Math.floor((py + 48) / 24) * 5) % tones.length];
      r(c, px, y0, 5, y1 - y0, tone);
      r(c, px + 5, y0, 1, y1 - y0, "#cfc2af"); // 은은한 세로 판자 이음매
      if (py >= 48) {
        r(c, px, y0, 5, 1, "#cabca9"); // 은은한 가로 이음매
        if (y1 - y0 > 2) r(c, px, y0 + 1, 5, 1, "#e9dfd0"); // 약한 상단 하이라이트
      }
      if ((colIdx + Math.floor(y0 / 8)) % 5 === 0 && y1 - y0 > 10) {
        r(c, px + 2, y0 + 6, 1, 3, "#d3c5b2");
      }
    }
  }

  // 2. 차분한 파스텔 벽돌 뒷벽 (y = 0..48) + 3/4 걸레받이 두께
  r(c, 0, 0, WORLD_W, 48, "#ebe0d2");
  for (let row = 0; row < 6; row++) {
    const by = 6 + row * 6;
    const shift = (row % 2) * 7;
    r(c, 0, by + 5, WORLD_W, 1, "#d8cab8"); // 가로 줄눈
    for (let bx = -shift; bx < WORLD_W; bx += 14) {
      const bTone = (row * 5 + Math.floor((bx + 14) / 14) * 3) % 3 === 0 ? "#f0e7da" : "#e7dac9";
      r(c, bx + 1, by, 12, 5, bTone);
      r(c, bx, by, 1, 5, "#d8cab8"); // 세로 줄눈
    }
  }
  // 3/4 걸레받이 (윗면 1px 하이라이트 + 정면 두께 3px + #3B2820 하단선 + 2단 접지 그림자)
  r(c, 0, 42, WORLD_W, 1, INK);
  r(c, 0, 43, WORLD_W, 1, WOOD_LIGHT);
  r(c, 0, 44, WORLD_W, 3, WOOD_DARK);
  r(c, 0, 47, WORLD_W, 1, INK);
  r(c, 14, 48, WORLD_W - 28, 3, "rgba(59, 40, 32, 0.14)");
  r(c, 14, 51, WORLD_W - 28, 1, "rgba(59, 40, 32, 0.06)");

  // 3/4 외벽: 윗면(크림 캡) + 정면/측면 두께(우드·스톤 3단 명암) + 진갈색 #3B2820 외곽선
  r(c, 0, 0, WORLD_W, 6, INK);
  r(c, 2, 1, WORLD_W - 4, 3, CREAM_HI);
  r(c, 2, 4, WORLD_W - 4, 1, "#e2d4c2");

  // 좌측 외벽 (외곽선 + 윗면 캡 + 안쪽 정면 두께)
  r(c, 0, 0, 14, WORLD_H, INK);
  r(c, 2, 2, 6, WORLD_H - 4, CREAM_HI);
  r(c, 8, 2, 1, WORLD_H - 4, INK);
  r(c, 9, 2, 3, WORLD_H - 4, "#d3bfb0");
  r(c, 11, 2, 1, WORLD_H - 4, "#bfa897");

  // 우측 외벽 (안쪽 정면 두께 + 윗면 캡 + 외곽선)
  r(c, WORLD_W - 14, 0, 14, WORLD_H, INK);
  r(c, WORLD_W - 12, 2, 3, WORLD_H - 4, "#d3bfb0");
  r(c, WORLD_W - 12, 2, 1, WORLD_H - 4, "#bfa897");
  r(c, WORLD_W - 9, 2, 1, WORLD_H - 4, INK);
  r(c, WORLD_W - 8, 2, 6, WORLD_H - 4, CREAM_HI);

  // 하단 외벽 (3/4 윗면 캡 + 정면 벽체 두께 + 출입구 x = 376..424)
  const drawBottomOuterWall = (sx, sw) => {
    r(c, sx, WORLD_H - 14, sw, 14, INK);
    r(c, sx + 2, WORLD_H - 12, sw - 4, 4, CREAM_HI);
    r(c, sx + 2, WORLD_H - 8, sw - 4, 1, INK);
    r(c, sx + 2, WORLD_H - 7, sw - 4, 5, "#d3bfb0");
    r(c, sx + 2, WORLD_H - 3, sw - 4, 1, "#bfa897");
  };
  drawBottomOuterWall(0, 376);
  drawBottomOuterWall(424, WORLD_W - 424);
  // 좌·우 외벽 바닥 접지 그림자
  r(c, 14, 48, 3, WORLD_H - 62, "rgba(59, 40, 32, 0.10)");
  r(c, WORLD_W - 17, 48, 3, WORLD_H - 62, "rgba(59, 40, 32, 0.10)");

  // 3. Detailed Multi-Pane Lattice Windows with Curtains + 3/4 Recessed Frame & Windowsill
  const winSky = phase === "night" ? "#3b355c" : phase === "dusk" ? "#f2b296" : "#bce4f7";
  const winCloud = phase === "night" ? "#ffe99e" : phase === "dusk" ? "#ffe1c4" : "#fff9f0";
  const winSlots = [44, 124, 214, 514, 604, 686];
  for (const wx of winSlots) {
    const ww = 54, wh = 29, wy = 10;
    r(c, wx, wy, ww, wh, INK);
    r(c, wx + 1, wy + 1, ww - 2, wh - 2, CREAM_HI);
    r(c, wx + 3, wy + 3, ww - 6, wh - 6, winSky);
    // 3/4 상단 창틀 그림자 (깊이감)
    r(c, wx + 3, wy + 3, ww - 6, 2, "rgba(59, 40, 32, 0.16)");
    // Clouds or stars inside glass
    if (phase === "night") {
      for (const [sx, sy] of [[9, 7], [22, 11], [38, 6], [44, 15], [15, 19]]) {
        r(c, wx + sx, wy + sy, 2, 2, winCloud);
      }
    } else {
      r(c, wx + 7, wy + 15, 16, 5, winCloud);
      r(c, wx + 11, wy + 12, 9, 4, winCloud);
      r(c, wx + 30, wy + 17, 15, 4, winCloud);
      r(c, wx + 34, wy + 14, 8, 4, winCloud);
    }
    // Crisp lattice mullions
    for (const mx of [17, 35]) r(c, wx + mx, wy + 2, 2, wh - 4, INK);
    r(c, wx + 2, wy + 14, ww - 4, 2, INK);
    // Soft side curtains
    r(c, wx + 2, wy + 2, 5, wh - 5, "#f7e3d4");
    r(c, wx + 6, wy + 2, 1, wh - 5, "#d8bfa9");
    r(c, wx + ww - 7, wy + 2, 5, wh - 5, "#f7e3d4");
    r(c, wx + ww - 8, wy + 2, 1, wh - 5, "#d8bfa9");
    // 3/4 나무 창틀 선반 (윗면 하이라이트 + 정면 두께 + 바닥 그림자)
    r(c, wx - 2, wy + wh - 1, ww + 4, 5, INK);
    r(c, wx - 1, wy + wh, ww + 2, 1, WOOD_LIGHT);
    r(c, wx - 1, wy + wh + 1, ww + 2, 2, WOOD_DARK);
    r(c, wx - 1, wy + wh + 4, ww + 2, 1, "rgba(59, 40, 32, 0.18)");
  }

  // Wall decor between windows: cozy corkboard (left) & wall clock + mini frames (right)
  // Corkboard at x=282..314
  r(c, 282, 13, 30, 24, INK);
  r(c, 283, 14, 28, 22, "#c68b59");
  r(c, 285, 16, 24, 18, "#e3b382");
  r(c, 287, 18, 7, 9, CREAM_HI);
  r(c, 296, 17, 8, 7, "#f4c2d7");
  r(c, 298, 26, 9, 6, "#bce4f7");
  r(c, 288, 29, 6, 4, "#ffe082");
  // Mini framed posters + wall clock at x=474..502
  r(c, 478, 14, 16, 16, INK);
  r(c, 479, 15, 14, 14, "#b87a4e");
  r(c, 481, 17, 10, 10, CREAM_HI);
  r(c, 485, 19, 2, 4, INK);
  r(c, 486, 22, 3, 1, "#d96b6b");

  // Wooden shop nameplate sign in center (x=314..486) — Galmuri11 네이티브 12px로 '방' ㅏ 획 손실 방지
  r(c, 314, 10, 172, 28, INK);
  r(c, 316, 12, 168, 24, "#b87a4e");
  r(c, 318, 14, 164, 20, "#f9d0df");
  r(c, 318, 14, 164, 2, "#ffeaf1");
  r(c, 321, 17, 2, 2, INK);
  r(c, 477, 17, 2, 2, INK);
  r(c, 321, 29, 2, 2, INK);
  r(c, 477, 29, 2, 2, INK);
  drawPixelTag(c, shopName || "길모퉁이 PC방", 400, 24, CREAM_HI, INK, 12, DISPLAY_FONT_FAMILY);

  // 4. Entrance Checkered Doormat + Central Woven Runner Rug
  for (let my = 0; my < 14; my += 4) {
    for (let mx = 0; mx < 44; mx += 4) {
      const alt = ((mx / 4 + my / 4) | 0) % 2 === 0;
      r(c, 378 + mx, WORLD_H - 24 + my, 4, 4, alt ? "#f4c2d7" : CREAM_HI);
    }
  }
  r(c, 377, WORLD_H - 25, 46, 1, INK);
  r(c, 377, WORLD_H - 11, 46, 1, INK);
  r(c, 377, WORLD_H - 25, 1, 15, INK);
  r(c, 422, WORLD_H - 25, 1, 15, INK);

  drawWovenRug(c, 386, 206, 28, 320, "#d8ebd9", "#9cc5a8", CREAM_HI);
  for (let ry = 220; ry < 512; ry += 22) {
    r(c, 397, ry, 6, 4, "#f4c2d7");
    r(c, 398, ry + 1, 4, 2, "#ffe5ee");
  }

  // Wall-mounted Fusebox / Breaker Panel at x=592..608 (above FUSEBOX_POINT 600,62)
  r(c, 591, 16, 18, 22, INK);
  r(c, 592, 17, 16, 20, "#d6c3b2");
  r(c, 593, 18, 14, 2, CREAM_HI);
  r(c, 594, 21, 12, 13, "#b8a89a");
  r(c, 596, 23, 3, 4, "#7bc496"); // normal green power LED
  r(c, 601, 24, 3, 8, INK);
  r(c, 602, 25, 1, 6, "#ffe082");

  // 5. Lobby Lounge Woven Rug (bottom-left below guild) & Right Waiting Lounge Rug (moved above Snack Bar)
  drawWovenRug(c, 222, 392, 110, 48, "#d4eadc", "#98c4a6", CREAM_HI);
  drawWovenRug(c, 646, 330, 108, 48, "#e5dcf5", "#b8a3d9", CREAM_HI);

  // 6. Open Kitchen & Consolidated Snack Bar Enclosure (COUNTER_BOX: x=464..640 + Self-Bar Extension: x=640..768)
  const cb = COUNTER_BOX;
  r(c, cb.x - 2, cb.y - 2, cb.w + 4, cb.h + 4, INK);
  for (let ky = 0; ky < cb.h; ky += 8) {
    for (let kx = 0; kx < cb.w; kx += 8) {
      const alt = ((kx / 8 + ky / 8) | 0) % 2 === 0;
      r(c, cb.x + kx, cb.y + ky, 8, 8, alt ? "#f5ece0" : "#e8dccb");
    }
  }
  // North doorway opening (x=496..528, directly below Starter Hall exit) with cozy threshold mat
  r(c, cb.x + 32, cb.y - 2, 32, 4, "#f5ece0");
  r(c, cb.x + 34, cb.y - 2, 28, 3, "#ffe082");
  r(c, cb.x + 32, cb.y - 2, 2, 4, INK);
  r(c, cb.x + 62, cb.y - 2, 2, 4, INK);
  // Connected Snack Self-Bar tile floor directly adjoining COUNTER_BOX (x=640..768, y=446..528)
  r(c, 640, 444, 130, 86, INK);
  for (let ky = 0; ky < 82; ky += 8) {
    for (let kx = 0; kx < 126; kx += 8) {
      const alt = ((kx / 8 + ky / 8) | 0) % 2 === 0;
      r(c, 642 + kx, 446 + ky, 8, 8, alt ? "#faefe4" : "#efe0d0");
    }
  }
  // Crisp white-capped architectural half-wall along left & right edges of kitchen
  r(c, cb.x - 2, cb.y - 2, 4, cb.h + 4, INK);
  r(c, cb.x - 1, cb.y - 1, 2, cb.h + 2, "#fff5e6");
  r(c, cb.x + cb.w - 2, cb.y - 2, 4, cb.h + 4, INK);
  r(c, cb.x + cb.w - 1, cb.y - 1, 2, cb.h + 2, "#fff5e6");
  r(c, cb.x, cb.y + cb.h + 2, cb.w + 130, 3, "rgba(59, 40, 32, 0.16)");

  return cvs;
}

function drawGuildTableBase(ctx, zone) {
  // Unified warm octagonal/rounded wooden centerpiece table connecting all 5 guild seats
  const { x, y } = zone.rect;
  const tx = x + 30, ty = y + 52, tw = 96, th = 64;
  // Soft shadow on yellow rug
  r(ctx, tx + 3, ty + 4, tw, th, "rgba(70, 55, 56, 0.18)");
  // Octagonal chamfered silhouette
  r(ctx, tx + 6, ty, tw - 12, th, INK);
  r(ctx, tx, ty + 6, tw, th - 12, INK);
  r(ctx, tx + 7, ty + 1, tw - 14, th - 2, "#b57647");
  r(ctx, tx + 1, ty + 7, tw - 2, th - 14, "#b57647");
  r(ctx, tx + 7, ty + 2, tw - 14, th - 6, "#d99e6c");
  r(ctx, tx + 2, ty + 7, tw - 4, th - 16, "#d99e6c");
  r(ctx, tx + 8, ty + 3, tw - 16, 3, "#ecc092"); // top wood highlight
  // Center LAN hub & snack coaster accent
  r(ctx, tx + 38, ty + 24, 20, 14, INK);
  r(ctx, tx + 39, ty + 25, 18, 12, "#c8b6e2");
  r(ctx, tx + 42, ty + 28, 12, 6, "#ffe082");
}

const sheetCache = new Map();
if (typeof document !== "undefined") {
  document.addEventListener("cafe-avatar-sheet-ready", () => sheetCache.clear());
}

function getSpriteSheet(code) {
  const norm = encodeAvatarCode(normalizeAvatarCode(code, 0));
  if (!sheetCache.has(norm)) {
    const cvs = document.createElement("canvas");
    drawAvatarSheet16x24(cvs, norm);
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
      drawDotShadow(ctx, x, y + 3, 7, 1, "rgba(59, 40, 32, 0.18)");
      if (propsSheet.draw(ctx, name, x - 9, y - 18)) return;
    } else if (dir === "left" || dir === "right") {
      const names = ["chair_right_blue", "chair_right_pink", "chair_right_lav"];
      const name = names[idx % names.length];
      drawDotShadow(ctx, x, y + 3, 7, 1, "rgba(59, 40, 32, 0.18)");
      if (propsSheet.draw(ctx, name, x - 9, y - 18, { flipX: dir === "left" })) return;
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

function drawChairSeatDown(ctx, x, y, tint = "#c8b6e2", shade = "#9987ba", propsSheet = null, idx = 0, zoneId = "") {
  if (propsSheet?.ready) {
    const name = idx % 2 === 0 ? "chair_down_lav" : "chair_down_pink";
    const chY = zoneId === "island" ? y - 15 : y - 17;
    drawDotShadow(ctx, x, chY + 21, 7, 1, "rgba(59, 40, 32, 0.18)");
    if (propsSheet.draw(ctx, name, x - 9, chY)) return;
  }
  r(ctx, x - 9, y - 16, 18, 15, INK);
  r(ctx, x - 8, y - 15, 16, 13, shade);
  r(ctx, x - 7, y - 14, 14, 8, tint);
  r(ctx, x - 8, y - 4, 16, 5, INK);
  r(ctx, x - 7, y - 3, 14, 3, tint);
}

function drawMonitorAndDesk(ctx, seat, tier, stateSeat, now, propsSheet = null, idx = 0, zoneId = "") {
  const dx = seat.deskX;
  const dy = seat.deskY;
  const vertical = seat.dir === "left" || seat.dir === "right";
  const occupied = Boolean(stateSeat?.occupantId);
  const broken = stateSeat?.need === "repair";

  if (propsSheet?.ready) {
    if (vertical) {
      const sprite = tier >= 2 ? "desk_side_tower" : "desk_side_basic";
      r(ctx, dx + 2, dy + 30, 16, 3, "rgba(59, 40, 32, 0.18)");
      if (propsSheet.draw(ctx, sprite, dx, dy, { flipX: seat.dir === "left" })) {
        if (broken) {
          const sx = seat.dir === "left" ? dx + 4 : dx + 12;
          r(ctx, sx, dy + 6, 4, 14, Math.floor(now / 180) % 2 === 0 ? "#4d78d6" : "#8ab4ff");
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
      // Separate facing pairs slightly in island so both rows' monitors read clearly
      let deskYOff = seat.dir === "down" ? dy - 3 : dy - 2;
      if (zoneId === "island") deskYOff = seat.dir === "down" ? dy - 5 : dy + 1;
      r(ctx, dx + 2, deskYOff + 30, 28, 3, "rgba(59, 40, 32, 0.18)");
      if (propsSheet.draw(ctx, sprite, dx, deskYOff)) {
        if (broken) {
          const bx = (tier >= 2) ? dx + 6 : dx + 9;
          const bw = (tier >= 3) ? 14 : 12;
          r(ctx, bx, deskYOff + 4, bw, 7, Math.floor(now / 180) % 2 === 0 ? "#4d78d6" : "#8ab4ff");
        }
        if (stateSeat?.dirty && !occupied) {
          propsSheet.draw(ctx, "trash_tray", dx + 7, deskYOff + 13);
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
    // ── v3 업적 보상 기능성 가구 ──
    case "induction":
      r(ctx, x + 1, y + 3, 14, 11, INK);
      r(ctx, x + 2, y + 4, 12, 9, "#e8eef7");
      r(ctx, x + 4, y + 6, 8, 5, "#5c4742");
      r(ctx, x + 5, y + 7, 6, 3, Math.floor(now / 400) % 2 ? "#f28b6b" : "#e86a4f");
      break;
    case "golden_ladle":
      r(ctx, x + 7, y + 1, 2, 9, INK);
      r(ctx, x + 7, y + 2, 1, 7, "#ffd86b");
      r(ctx, x + 3, y + 9, 10, 6, INK);
      r(ctx, x + 4, y + 10, 8, 4, "#ffd86b");
      r(ctx, x + 5, y + 10, 3, 1, "#fff4c2");
      break;
    case "pro_cooler":
      r(ctx, x + 1, y + 1, 14, 14, INK);
      r(ctx, x + 2, y + 2, 12, 12, "#b9d8ef");
      r(ctx, x + 4, y + 4, 8, 8, "#5c4742");
      r(ctx, x + (Math.floor(now / 120) % 2 ? 5 : 7), y + 5, 4, 2, "#e8eef7");
      r(ctx, x + 7, y + (Math.floor(now / 120) % 2 ? 7 : 5), 2, 4, "#e8eef7");
      break;
    case "self_kiosk":
      r(ctx, x + 2, y + 1, 12, 30, INK);
      r(ctx, x + 3, y + 2, 10, 28, "#f4c2d7");
      r(ctx, x + 4, y + 4, 8, 10, "#2f3a4f");
      r(ctx, x + 5, y + 5, 6, 2, "#9ed4b1");
      r(ctx, x + 5, y + 9, 4, 1, "#e8eef7");
      r(ctx, x + 5, y + 18, 6, 3, CREAM);
      break;
    case "red_carpet":
      r(ctx, x + 1, y + 1, 30, 30, INK);
      r(ctx, x + 2, y + 2, 28, 28, "#c8474f");
      r(ctx, x + 4, y + 4, 24, 24, "#e06b6f");
      r(ctx, x + 2, y + 2, 28, 1, "#ffd86b");
      r(ctx, x + 2, y + 29, 28, 1, "#ffd86b");
      break;
    case "rest_sofa":
      r(ctx, x + 1, y + 2, 30, 13, INK);
      r(ctx, x + 2, y + 3, 28, 5, "#9987ba");
      r(ctx, x + 2, y + 8, 28, 6, "#c8b6e2");
      r(ctx, x + 2, y + 8, 3, 6, "#9987ba");
      r(ctx, x + 27, y + 8, 3, 6, "#9987ba");
      break;
    case "sound_panel":
      r(ctx, x + 2, y + 1, 12, 30, INK);
      r(ctx, x + 3, y + 2, 10, 28, "#a8836e");
      for (let i = 0; i < 6; i++) r(ctx, x + 4 + (i % 2) * 4, y + 4 + i * 4, 4, 3, "#6e4e42");
      break;
    // ── Phase 2 방음 가구 ──
    case "partition":
    case "partition2": {
      const face = item.itemId === "partition2" ? "#9987ba" : "#c8b6e2";
      const trim = item.itemId === "partition2" ? "#cbb6eb" : "#e8ddf5";
      r(ctx, x + 3, y + 1, 10, 30, INK);
      r(ctx, x + 4, y + 2, 8, 27, face);
      for (let i = 0; i < 4; i++) r(ctx, x + 5, y + 4 + i * 7, 6, 2, trim);
      r(ctx, x + 2, y + 29, 12, 2, INK);
      break;
    }
    case "white_noise":
      r(ctx, x + 2, y + 4, 12, 10, INK);
      r(ctx, x + 3, y + 5, 10, 8, "#e8eef7");
      r(ctx, x + 5, y + 7, 6, 4, "#9ec3e0");
      if (Math.floor(now / 500) % 2) r(ctx, x + 13, y + 2, 2, 2, "#9ec3e0");
      break;
  }
}

export function createTycoonRenderer(canvas) {
  const sctx = canvas.getContext("2d");
  // 고정 논리 해상도 800×560 오프스크린 월드 캔버스 (1:1 픽셀 드로잉 전용)
  const worldCanvas = document.createElement("canvas");
  worldCanvas.width = WORLD_W;
  worldCanvas.height = WORLD_H;
  const ctx = worldCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const camera = {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    fx: WORLD_W / 2,
    fy: WORLD_H / 2,
    k: 2,
    zoom: 2,
    mode: "fill",
    fitAll: false,
    followBoss: true,
    lastBossX: null,
    lastBossY: null,
    lastCamNow: null,
    vw: 1280,
    vh: 800,
    dpr: 1,
    deviceW: 1280,
    deviceH: 800,
    blit: computeBlit({ worldW: WORLD_W, worldH: WORLD_H, deviceW: 1280, deviceH: 800, cx: WORLD_W / 2, cy: WORLD_H / 2, k: 2 }),
  };

  // 정확한 기기 픽셀 백버퍼 측정 (소수 DPR 1.25 / 1.5 포함)
  let observedDevW = 0;
  let observedDevH = 0;
  let pinchAccum = 1;
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const dp = entry.devicePixelContentBoxSize?.[0];
        if (dp && dp.inlineSize > 0 && dp.blockSize > 0) {
          observedDevW = Math.round(dp.inlineSize);
          observedDevH = Math.round(dp.blockSize);
        } else {
          observedDevW = 0;
          observedDevH = 0;
        }
      }
    });
    try { ro.observe(canvas, { box: "device-pixel-content-box" }); }
    catch { try { ro.observe(canvas); } catch {} }
  }

  let hitTargets = []; // clickable boxes in screen coordinates: { x, y, w, h, kind, data }
  function pushHitTarget(tl, br, extra) {
    const rawW = br.sx - tl.sx;
    const rawH = br.sy - tl.sy;
    const minHit = camera.vw <= 768 ? 44 : 34; // 모바일 터치 최소 44px
    const w = Math.max(minHit, rawW);
    const h = Math.max(minHit, rawH);
    const x = tl.sx - (w - rawW) / 2;
    const y = tl.sy - (h - rawH) / 2;
    hitTargets.push({ x, y, w, h, ...extra });
  }
  const fxLayer = createFxLayer();
  const bossSheet = createCharSheet("boss");
  // 생성 스프라이트(public/assets/sprites)가 있으면 그것을, 없으면 기존 아틀라스를 그린다
  const spriteStore = createSpriteStore();
  const propsSheet = withSpriteOverrides(createPropsSheet(), spriteStore);
  const lighting = createLightingLayer({ width: WORLD_W, height: WORLD_H });

  /** 광원 목록: 사용 중 모니터, 고사양 본체 RGB, 천장 가랜드, 매점 간판·조리대, 자판기·오락기·키오스크, 플로어 램프 */
  function collectLights(state, unlockedSet, now) {
    const lights = [];
    const t = now / 1000;
    for (const zone of ZONES) {
      if (!unlockedSet.has(zone.id)) continue;
      const tier = state.zonePcTier?.[zone.id] || 1;
      for (const s of zone.seats) {
        const ss = state.seatStates[s.id];
        if (ss?.occupantId) {
          const repair = ss.need === "repair";
          lights.push({ x: s.deskX + 16, y: s.deskY + 8, radius: 14, color: repair ? [96, 150, 255] : [170, 225, 255], intensity: repair ? 0.75 : 0.5, flicker: repair });
        }
        if (tier >= 2) {
          // 본체 RGB: 색이 천천히 돈다 (분홍 → 라벤더 → 민트)
          const hue = [[244, 160, 210], [190, 160, 255], [140, 230, 200]][Math.floor(t * 0.6 + s.deskX / 40) % 3];
          lights.push({ x: s.deskX + 28, y: s.deskY + 16, radius: 5, color: hue, intensity: 0.6 });
        }
      }
    }
    // 천장 가랜드 전구 (drawGarland 위치와 같은 줄)
    for (const [x0, w] of [[18, 260], [514, 264]]) {
      for (let gx = x0 + 6; gx < x0 + w; gx += 18) lights.push({ x: gx, y: 13, radius: 6, color: [255, 214, 150], intensity: 0.5, flicker: true });
    }
    lights.push({ x: COUNTER_BOX.x + 88, y: COUNTER_BOX.y - 2, radius: 22, color: [255, 150, 200], intensity: 0.55 }); // 매점 간판
    lights.push({ x: COUNTER_BOX.x + 62, y: COUNTER_BOX.y + 30, radius: 26, color: [255, 200, 130], intensity: 0.5 }); // 조리대
    lights.push({ x: 228, y: 514, radius: 14, color: [190, 160, 255], intensity: 0.7, flicker: true }); // 오락기 화면
    lights.push({ x: 270, y: 514, radius: 12, color: [255, 170, 210], intensity: 0.55 }); // 자판기
    lights.push({ x: KIOSK_POINT.x, y: KIOSK_POINT.y - 20, radius: 14, color: [160, 225, 255], intensity: 0.55 }); // 키오스크
    for (const f of state.placedFurniture || []) {
      if (f.itemId === "floor_lamp") lights.push({ x: f.tx * TILE + 8, y: f.ty * TILE + 8, radius: 30, color: [255, 224, 150], intensity: 0.65 });
      if (f.itemId === "arcade_cab" || f.itemId === "vending") lights.push({ x: f.tx * TILE + 8, y: f.ty * TILE + 10, radius: 12, color: [200, 170, 255], intensity: 0.5 });
    }
    return lights;
  }
  // Drawn staff sheets (public/assets/chars/<name>/); staff without one keep the code-drawn chibi
  // Zone floor plates (Notion 7-C step 3); zones without a plate keep the code-drawn floor
  const zonePlates = createZonePlates(["solo", "couple", "guild", "island", "vip"]);
  const staffSheets = { bear_cleaner: createCharSheet("bear"), cat_server: createCharSheet("calico"), tech_squirrel: createCharSheet("squirrel"), dog_manager: createCharSheet("dog") };
  let bossPose = null; // { name, pending: true } until the boss stops walking, then { name, until }
  let lastFxNow = null;
  let staticWorldCache = { key: "", cvs: null };
  let semiStaticCache = { key: "", cvs: null };
  const layerStats = { staticBuilds: 0, semiBuilds: 0, frames: 0, lastFrameMs: 0, avgFrameMs: 0 };
  let lastHudScaleKey = "";
  if (typeof document !== "undefined" && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      clearBitmapTextCache();
      staticWorldCache.key = "";
      semiStaticCache.key = "";
    }).catch(() => {});
  }

  function syncHudIconScale() {
    // DESIGN_SYSTEM.md: HUD/모달 UI 크기는 카메라 줌(k)과 완전히 분리해 절대 변하지 않게 유지
    const key = `fixed@${camera.dpr}`;
    if (key === lastHudScaleKey || typeof document === "undefined") return;
    lastHudScaleKey = key;
    const root = document.getElementById("tycoon-v2-root");
    if (!root) return;
    root.style.setProperty("--tv2-hud-px", "2");
    root.dataset.worldK = String(camera.k);
  }

  function updateViewport(bossPos = null, now = null) {
    const rect = canvas.getBoundingClientRect();
    camera.vw = Math.max(300, rect.width || window.innerWidth);
    camera.vh = Math.max(300, rect.height || window.innerHeight);
    camera.dpr = Math.max(0.5, window.devicePixelRatio || 1);
    const approxW = Math.round(camera.vw * camera.dpr);
    const approxH = Math.round(camera.vh * camera.dpr);
    const targetW = observedDevW > 0 && Math.abs(observedDevW - approxW) <= 2 ? observedDevW : approxW;
    const targetH = observedDevH > 0 && Math.abs(observedDevH - approxH) <= 2 ? observedDevH : approxH;
    camera.deviceW = targetW;
    camera.deviceH = targetH;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const sizeKey = `${targetW}x${targetH}@${camera.dpr}`;
    if (sizeKey !== camera.sizeKey) {
      camera.sizeKey = sizeKey;
      camera.fit = cameraFit({
        vw: camera.vw, vh: camera.vh, dpr: camera.dpr,
        deviceW: targetW, deviceH: targetH, worldW: WORLD_W, worldH: WORLD_H,
      });
      if (camera.userK != null) {
        camera.userK = Math.max(camera.fit.minK, Math.min(camera.fit.maxK, Math.round(camera.userK)));
      }
    }
    const f = camera.fit;
    const nextK = camera.userK != null
      ? Math.max(f.minK, Math.min(f.maxK, Math.round(camera.userK)))
      : f.defaultK;
    camera.k = nextK;
    camera.zoom = nextK / camera.dpr;
    camera.mode = "fill";
    camera.fitAll = false;

    if (bossPos) {
      if (!camera.centered) {
        camera.fx = bossPos.x;
        camera.fy = bossPos.y;
        camera.lastBossX = bossPos.x;
        camera.lastBossY = bossPos.y;
        camera.centered = true;
      } else {
        const moved = camera.lastBossX !== null && Math.hypot(bossPos.x - camera.lastBossX, bossPos.y - camera.lastBossY) > 0.4;
        if (moved) camera.followBoss = true;
        camera.lastBossX = bossPos.x;
        camera.lastBossY = bossPos.y;
        if (camera.followBoss) {
          const dt = now != null && camera.lastCamNow != null ? Math.min(0.1, Math.max(0.001, (now - camera.lastCamNow) / 1000)) : 1 / 60;
          const next = lerpCamera(camera.fx, camera.fy, bossPos.x, bossPos.y, dt, 8.5);
          camera.fx = next.x;
          camera.fy = next.y;
        }
      }
      if (now != null) camera.lastCamNow = now;
    } else if (!camera.centered) {
      camera.fx = 420;
      camera.fy = 440;
      camera.centered = true;
    }

    const topPadWorld = TOP_HUD_PAD_WORLD;
    const c = clampCenterFloat({
      x: camera.fx, y: camera.fy, k: camera.k,
      vw: camera.vw, vh: camera.vh, dpr: camera.dpr,
      deviceW: targetW, deviceH: targetH, worldW: WORLD_W, worldH: WORLD_H,
      topPadWorld,
    });
    camera.fx = c.x;
    camera.fy = c.y;
    camera.x = Math.round(c.x);
    camera.y = Math.round(c.y);
    camera.blit = computeBlit({
      worldW: WORLD_W, worldH: WORLD_H,
      deviceW: targetW, deviceH: targetH,
      cx: camera.fx, cy: camera.fy, k: camera.k,
      topPadWorld,
    });
    syncHudIconScale();
  }

  function resetSmartCamera() {
    camera.sizeKey = "";
    camera.mode = "fill";
    camera.userK = null;
    camera.centered = false;
    camera.followBoss = true;
    camera.lastCamNow = null;
    pinchAccum = 1;
    updateViewport();
  }

  function setCameraMode() {
    // 풀블리드 추적 카메라로 통일 (하위 호환용 유지)
    camera.mode = "fill";
    camera.userK = null;
    camera.followBoss = true;
    pinchAccum = 1;
    updateViewport();
    return camera.mode;
  }

  function getCameraInfo() {
    const b = camera.blit;
    const canPan = WORLD_W * camera.k > camera.deviceW || WORLD_H * camera.k > camera.deviceH;
    return {
      mode: camera.mode,
      k: camera.k,
      zoom: camera.zoom,
      dpr: camera.dpr,
      deviceW: camera.deviceW,
      deviceH: camera.deviceH,
      x: camera.x,
      y: camera.y,
      fx: camera.fx,
      fy: camera.fy,
      followBoss: camera.followBoss,
      blit: b,
      fit: camera.fit,
      canPan,
    };
  }

  /** 화면 픽셀만큼 시점 이동 (수동 드래그 시 추적 일시 해제, 사장님 이동 시 자동 복귀) */
  function panBy(dxScreen, dyScreen) {
    const dxDev = dxScreen * (camera.deviceW / camera.vw);
    const dyDev = dyScreen * (camera.deviceH / camera.vh);
    camera.followBoss = false;
    camera.fx -= dxDev / camera.k;
    camera.fy -= dyDev / camera.k;
    camera.centered = true;
    updateViewport();
  }

  /** 정수 배율 k를 delta(+1 / -1)만큼 단계 변경 (화면 좌표 sx, sy 기준점 고정) */
  function stepZoom(delta, sx = camera.vw / 2, sy = camera.vh / 2) {
    const f = camera.fit;
    const nextK = stepScaleK(camera.k, delta, { minK: f.minK, maxK: f.maxK });
    if (nextK === camera.k) return false;
    const before = cssToWorld({
      cssX: sx, cssY: sy, blit: camera.blit,
      cssW: camera.vw, cssH: camera.vh, deviceW: camera.deviceW, deviceH: camera.deviceH,
    });
    const devX = sx * (camera.deviceW / camera.vw);
    const devY = sy * (camera.deviceH / camera.vh);
    camera.userK = nextK;
    camera.mode = "fill";
    camera.fx = before.wx - (devX - Math.floor(camera.deviceW / 2)) / nextK;
    camera.fy = before.wy - (devY - Math.floor(camera.deviceH / 2)) / nextK;
    camera.centered = true;
    updateViewport();
    return true;
  }

  /** 핀치 제스처: 연속 소수 배율 없이 임계치를 넘을 때마다 정수 k를 한 단계씩 변경 */
  function zoomAt(factor, sx, sy) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    pinchAccum *= factor;
    if (pinchAccum >= 1.25) {
      stepZoom(1, sx, sy);
      pinchAccum = 1;
    } else if (pinchAccum <= 0.8) {
      stepZoom(-1, sx, sy);
      pinchAccum = 1;
    }
  }

  /** 핀치 종료: 누적치 초기화 (배율은 이미 항상 정수 k) */
  function endZoomGesture() {
    pinchAccum = 1;
  }

  /** 월드 좌표가 화면 가운데 오도록 (정수 스냅) */
  function centerOn(wx, wy) {
    camera.fx = Math.round(wx);
    camera.fy = Math.round(wy);
    camera.centered = true;
    updateViewport();
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { wx, wy } = cssToWorld({
      cssX: sx, cssY: sy, blit: camera.blit,
      cssW: camera.vw, cssH: camera.vh, deviceW: camera.deviceW, deviceH: camera.deviceH,
    });
    return { wx, wy, sx, sy };
  }

  function worldToScreen(wx, wy) {
    return worldToCss({
      wx, wy, blit: camera.blit,
      cssW: camera.vw, cssH: camera.vh, deviceW: camera.deviceW, deviceH: camera.deviceH,
    });
  }

  /** 소음 히트맵: 구역별 초과분을 붉게, 소음원→피해 구역 화살표 */
  function drawNoiseOverlay(state) {
    const noise = computeNoise(state);
    for (const z of ZONES) {
      const n = noise[z.id];
      if (!n) continue;
      const { x, y, w, h } = z.rect;
      const ratio = Math.min(1, n.excess / 4);
      ctx.fillStyle = n.excess > 0 ? `rgba(226, 87, 76, ${0.12 + ratio * 0.3})` : "rgba(124, 198, 143, 0.14)";
      ctx.fillRect(x, y, w, h);
      const label = n.excess > 0 ? `소음 ${n.felt.toFixed(1)} / 허용 ${n.tol}` : `조용함 ${n.felt.toFixed(1)} / ${n.tol}`;
      drawPixelTag(ctx, label, x + w / 2, y + h - 10, n.excess > 0 ? "#ffd2cc" : "#dff3e5", INK, 8);
      for (const src of n.sources) {
        if (src.amount < 1) continue;
        const o = ZONES.find((zz) => zz.id === src.from);
        const a = { x: o.rect.x + o.rect.w / 2, y: o.rect.y + o.rect.h / 2 };
        const b = { x: x + w / 2, y: y + h / 2 };
        ctx.save();
        ctx.strokeStyle = "rgba(226, 87, 76, 0.55)";
        ctx.lineWidth = Math.min(4, 1 + src.amount / 2);
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function render(state, { buildItemId = null, hoverTile = null, now = performance.now(), showNoise = false, nearestInteractable = null } = {}) {
    const frameStart = performance.now();
    updateViewport(state.boss, now);
    hitTargets = [];

    const h = Math.floor(state.minutes / 60) % 24;
    const phase = h >= 19 || h < 6 ? "night" : h >= 16 ? "dusk" : "day";
    const season = SEASONS[(state.seasonIndex || 0) % SEASONS.length].id;

    // Pass (a): 고정 800×560 오프스크린 월드 캔버스에 1:1 픽셀로 전부 그리기 (변환·소수 배율 없음)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);

    // 2층 복합 놀이공간 활성 시 전용 멀티맵 렌더러 실행
    if (state.activeFloor === 2) {
      renderFloor2World(state, { phase, season, now, nearestInteractable });
      const b2 = camera.blit;
      const outerBg2 = phase === "night" ? "#1b1722" : phase === "dusk" ? "#261f2c" : "#2b2630";
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.imageSmoothingEnabled = false;
      sctx.fillStyle = outerBg2;
      sctx.fillRect(0, 0, camera.deviceW, camera.deviceH);
      if (b2.sw > 0 && b2.sh > 0) {
        sctx.drawImage(worldCanvas, b2.sx, b2.sy, b2.sw, b2.sh, b2.dx, b2.dy, b2.dw, b2.dh);
      }
      layerStats.frames += 1;
      return;
    }

    // Layer 1 (정적 캐시): 바닥 판자 · 벽돌 뒷벽 · 창문 · 3/4 외벽 · 기본 러그 · 주방 바닥 · 간판
    const shopTitle = state.shopName || "길모퉁이 PC방";
    const bgKey = `${phase}|${season}|${shopTitle}|${bitmapFontGen}`;
    if (staticWorldCache.key !== bgKey || !staticWorldCache.cvs) {
      staticWorldCache = { key: bgKey, cvs: buildStaticWorldCanvas(phase, season, shopTitle) };
      layerStats.staticBuilds += 1;
    }

    // Layer 2 (반정적 캐시): 정적 배경 + 로비/매점 고정 소품 + 존 플레이트 + 공사 펜스/박스/팻말 + 배치 러그
    const unlockedSet = new Set(state.unlockedZones || ["starter"]);
    zonePlates.track(unlockedSet, now);
    let anyRevealing = false;
    let plateReadyBits = 0;
    let affordBits = 0;
    ZONES.forEach((z, idx) => {
      if (zonePlates.has(z.id)) plateReadyBits |= (1 << idx);
      if (zonePlates.isRevealing(z.id)) anyRevealing = true;
      if (!unlockedSet.has(z.id) && state.gold >= z.cost) affordBits |= (1 << idx);
    });
    const unlockedKey = [...unlockedSet].sort().join(",");
    const rugKey = (state.placedFurniture || [])
      .filter((f) => FURNITURE_CATALOG.find((item) => item.id === f.itemId)?.category === "rug")
      .map((f) => `${f.itemId}@${f.tx},${f.ty}`)
      .join(";");
    const semiKey = `${bgKey}|p${propsSheet.ready ? 1 : 0}|z${plateReadyBits}|u${unlockedKey}|a${affordBits}|r${rugKey}`;

    const paintSemiStatic = (targetCtx) => {
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.imageSmoothingEnabled = false;
      targetCtx.clearRect(0, 0, WORLD_W, WORLD_H);
      if (staticWorldCache.cvs) targetCtx.drawImage(staticWorldCache.cvs, 0, 0);

      // 1:1 고정 소품 + 1px 계단형 도트 접지 그림자
      const placeProp = (name, px, py, opts = {}) => {
        const sp = propsSheet.get(name);
        const dw = sp?.w ?? 20;
        const dh = sp?.h ?? 24;
        drawDotShadow(targetCtx, px + dw / 2, py + dh - 1, Math.max(4, dw / 2 - 2), 1, "rgba(59, 40, 32, 0.18)");
        return propsSheet.draw(targetCtx, name, px, py, opts);
      };

      // 로비·매점 고정 시설 (16px 배수 정렬 + 접지 그림자)
      if (propsSheet.ready) {
        placeProp("kiosk_front", KIOSK_POINT.x - 8, KIOSK_POINT.y - 30);
        placeProp("plant_tall", 216, 386);
        placeProp("sofa_mint", 240, 396);
        placeProp("sofa_1", 296, 396);
        placeProp("arcade_cab", 216, 508);
        placeProp("gacha_machine", 236, 508);
        placeProp("vending_pink", 256, 508);
        placeProp("change_machine", 276, 508);
        placeProp("plant_small", 298, 518);

        // 우측 상단 대기 라운지 (소파 + 화분)
        placeProp("sofa_lav", 660, 340);
        placeProp("plant_tree", 752, 332);

        // 매점·SNACK 통합 셀프바 구역 (COUNTER_BOX 우측 직결: x=644..768, y=448..528)
        placeProp("snack_rack_1", 644, 448);
        placeProp("snack_rack_2", 676, 448);
        placeProp("microwave_rack", 708, 448);
        placeProp("water_cooler", 748, 448);
        placeProp("cup_stand", 748, 488);
        placeProp("recycle_bins", 652, 502);
        placeProp("plant_tall", 718, 496);
      } else {
        r(targetCtx, KIOSK_POINT.x - 8, KIOSK_POINT.y - 24, 16, 26, INK);
        r(targetCtx, KIOSK_POINT.x - 7, KIOSK_POINT.y - 23, 14, 24, "#cbb6eb");
        r(targetCtx, KIOSK_POINT.x - 5, KIOSK_POINT.y - 20, 10, 9, "#9ed4b1");
      }

      const cb = COUNTER_BOX;
      if (propsSheet.ready) {
        // 상단 행: 좌측 냉장고 | 중앙 북쪽 출입구 개방 (x=496..528) | 싱크·조리대 | 라면 진열대
        placeProp("fridge_front", cb.x, cb.y);
        placeProp("kitchen_sink_stove", cb.x + 64, cb.y);
        placeProp("snack_rack_ramen", cb.x + 128, cb.y);
        placeProp("plant_small", cb.x + 160, cb.y + 8);
        // 하단 서비스 카운터 행 (내부 통로 y=480..496 확보)
        placeProp("ramen_stove_3", cb.x + 16, cb.y + 52);
        placeProp("counter_pos_front", cb.x + 72, cb.y + 46);
        placeProp("counter_panel_4", cb.x + 108, cb.y + 52);
        placeProp("food_ramen", cb.x + 120, cb.y + 44);
        placeProp("food_hotdog", cb.x + 146, cb.y + 48);
        // 매점 간판은 북쪽 출입구 우측 상단에 배치해 캐릭터·출입구와 겹침 방지
        drawPixelTag(targetCtx, "매점 · SNACK", cb.x + 124, cb.y - 9, "#ffe082", INK, 9);
      } else {
        r(targetCtx, cb.x + 12, cb.y + 24, 24, 24, INK);
        r(targetCtx, cb.x + 14, cb.y + 26, 20, 20, "#9ed4b1");
        r(targetCtx, cb.x + 44, cb.y + 24, 36, 24, INK);
        r(targetCtx, cb.x + 46, cb.y + 26, 32, 20, "#8f99ad");
        r(targetCtx, cb.x + 92, cb.y + 24, 72, 22, INK);
        r(targetCtx, cb.x + 94, cb.y + 26, 68, 18, "#d99d6a");
      }

      // 구역 바닥 플레이트 · 스타터 홀 · 길드 테이블 · 미해금 공사 펜스/박스/자물쇠 팻말
      for (const zone of ZONES) {
        const unlocked = unlockedSet.has(zone.id);
        const { x, y, w, h: zh } = zone.rect;
        if (!unlocked) {
          drawLockedConstructionZone(targetCtx, zone, state.gold >= zone.cost, null, null);
          continue;
        }
        if (zone.id === "starter") {
          drawArchRoomBorder(targetCtx, x, y, w, zh, x + w / 2 - 20, 40);
          drawWovenRug(targetCtx, x + 12, y + 12, w - 24, zh - 24, "#e6f0de", "#b0cfb2", CREAM_HI);
          if (propsSheet.ready) {
            placeProp("plant_small", x + 8, y + zh - 26);
            placeProp("plant_small", x + w - 24, y + zh - 26);
          }
          continue;
        }
        if (!zonePlates.isRevealing(zone.id)) {
          zonePlates.draw(targetCtx, zone, now);
          if (zone.id === "guild") drawGuildTableBase(targetCtx, zone);
        }
      }

      // Layer-0 배치 러그
      for (const f of state.placedFurniture || []) {
        const def = FURNITURE_CATALOG.find((item) => item.id === f.itemId);
        if (def?.category === "rug") drawFurnitureProp(targetCtx, f, f.tx * TILE, f.ty * TILE, 0, propsSheet);
      }
    };

    if (!anyRevealing && typeof document !== "undefined") {
      if (semiStaticCache.key !== semiKey || !semiStaticCache.cvs) {
        if (!semiStaticCache.cvs) {
          semiStaticCache.cvs = document.createElement("canvas");
          semiStaticCache.cvs.width = WORLD_W;
          semiStaticCache.cvs.height = WORLD_H;
        }
        paintSemiStatic(semiStaticCache.cvs.getContext("2d"));
        semiStaticCache.key = semiKey;
        layerStats.semiBuilds += 1;
      }
      ctx.drawImage(semiStaticCache.cvs, 0, 0);
    } else {
      paintSemiStatic(ctx);
    }

    // Layer 3 (동적 레이어): 가랜드 · 해금 상승 애니메이션 · PC 모니터/책상 · 클릭 판정 · 캐릭터 · 조명 · 말풍선
    drawGarland(ctx, 18, 9, 260, now, phase !== "day");
    drawGarland(ctx, 514, 9, 264, now, phase !== "day");

    for (const zone of ZONES) {
      const unlocked = unlockedSet.has(zone.id);
      if (!unlocked) {
        const { x, y, w, h: zh } = zone.rect;
        const signW = 144, signH = 34;
        const bx = Math.round(x + (w - signW) / 2);
        const by = Math.round(y + (zh - signH) / 2) - 2;
        pushHitTarget(worldToScreen(bx, by), worldToScreen(bx + signW, by + signH + 6), { kind: "unlock-zone", zoneId: zone.id });
        continue;
      }
      if (zonePlates.isRevealing(zone.id)) {
        zonePlates.draw(ctx, zone, now);
        if (zone.id === "guild") drawGuildTableBase(ctx, zone);
      }
      const tier = state.zonePcTier[zone.id] || 1;
      zone.seats.forEach((s, idx) => drawMonitorAndDesk(ctx, s, tier, state.seatStates[s.id], now, propsSheet, idx, zone.id));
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
          drawables.push({ y: s.y - 8, fn: () => drawChairSeatDown(ctx, s.x, s.y, cTint, cShade, propsSheet, idx, zone.id) });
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
        drawDotShadow(ctx, x, y, 7, 2, "rgba(122, 184, 133, 0.50)");
      } else {
        drawDotShadow(ctx, x, y, 6, 1, "rgba(59, 40, 32, 0.24)");
      }
      ctx.drawImage(
        sheet,
        col * TYCOON_CHAR_W,
        row * TYCOON_CHAR_H,
        TYCOON_CHAR_W,
        TYCOON_CHAR_H,
        Math.round(x - TYCOON_CHAR_W / 2),
        Math.round(y - (TYCOON_CHAR_H - 1)),
        TYCOON_CHAR_W,
        TYCOON_CHAR_H,
      );

      if (badge) {
        drawPixelTag(ctx, badge, x, y + 7, highlight ? "#ffe99e" : CREAM_HI, INK, 8);
      }
      if (clickKind) {
        const tl = worldToScreen(x - 10, y - 25);
        const br = worldToScreen(x + 10, y + 6);
        pushHitTarget(tl, br, { kind: clickKind, data: clickData });
      }
    };

    const animTick = Math.floor(now / 150);
    // Boss playable owner character
    const bossMoving = Boolean(state.boss.movingUntil && now < state.boss.movingUntil)
      || (state.boss.path?.length > 0)
      || Math.hypot(state.boss.targetX - state.boss.x, state.boss.targetY - state.boss.y) > 2;
    if (bossPose?.pending && !bossMoving) bossPose = { name: bossPose.name, until: now + 1000 };
    if (bossPose && !bossPose.pending && now > bossPose.until) bossPose = null;
    const useCat = bossSkin(state) === "cat" && bossSheet.ready;
    const ownerLabel = (state.ownerName || "").trim() || "사장님";
    const drawBossDish = (bx, by) => {
      if (!state.boss.carryingRecipeId) return;
      const rec = RECIPES.find((item) => item.id === state.boss.carryingRecipeId) || RECIPES[0];
      const dy = Math.round(by - 38 + Math.sin(now / 180) * 1.5);
      r(ctx, bx - 9, dy - 2, 18, 16, INK);
      r(ctx, bx - 8, dy - 1, 16, 14, "#fff6dc");
      drawIcon(ctx, rec.cookIcon || "bowl", bx - 6, dy, 1);
    };

    // 1층 -> 2층 계단 포털 (2층 해금 시 로비 좌측에 표시)
    if (isFloor2Unlocked(state)) {
      const sx = STAIRS_POINT.x - 16;
      const sy = STAIRS_POINT.y - 14;
      r(ctx, sx, sy, 32, 26, INK);
      r(ctx, sx + 1, sy + 1, 30, 24, WOOD_DARK);
      for (let st = 0; st < 4; st++) {
        r(ctx, sx + 3, sy + 3 + st * 5, 26, 4, st % 2 === 0 ? WOOD_LIGHT : WOOD_MID);
        r(ctx, sx + 3, sy + 7 + st * 5, 26, 1, INK);
      }
      drawPixelTag(ctx, "2F 계단", STAIRS_POINT.x, sy - 6, "#ffe082", INK, 9);
      pushHitTarget(worldToScreen(sx - 4, sy - 10), worldToScreen(sx + 36, sy + 30), { kind: "stairs", toFloor: 2 });
    }

    drawables.push({
      y: state.boss.y,
      fn: () => {
        if (!useCat) {
          drawChibiEntity(state.avatar, state.boss.x, state.boss.y, state.boss.dir, bossMoving ? "walk" : "idle", animTick, ownerLabel, true);
          drawBossDish(state.boss.x, state.boss.y);
          return;
        }
        const { x, y } = state.boss;
        drawDotShadow(ctx, x, y, 7, 2, "rgba(122, 184, 133, 0.50)");
        const anim = bossMoving ? `walk_${state.boss.dir}` : (bossPose && !bossPose.pending ? bossPose.name : `idle_${state.boss.dir}`);
        bossSheet.draw(ctx, anim, x, y, now);
        drawPixelTag(ctx, ownerLabel, x, y + 7, "#ffe99e", INK, 8);
        drawBossDish(x, y);
      },
    });

    // Physically walking staff
    for (const stf of state.staffEntities || []) {
      const mgmt = state.staffMgmt?.[stf.type];
      if (mgmt?.offDay === state.day) continue; // 결근·교육 중
      const fatigue = mgmt?.fatigue || 0;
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
          drawDotShadow(ctx, stf.x, stf.y, 6, 1, "rgba(59, 40, 32, 0.24)");
          sheet.draw(ctx, `${moving ? "walk" : "idle"}_${stf.dir || "down"}`, stf.x, stf.y, now);
          drawPixelTag(ctx, tag, stf.x, stf.y + 7, CREAM_HI, INK, 8);
          // 피로 게이지 (40 이상일 때만): 초록 → 노랑 → 빨강
          if (fatigue >= 40) {
            const w = 14, fill = Math.round((fatigue / 100) * (w - 2));
            r(ctx, stf.x - w / 2, stf.y + 13, w, 4, INK);
            r(ctx, stf.x - w / 2 + 1, stf.y + 14, fill, 2, fatigue >= 90 ? "#e2574c" : fatigue >= 70 ? "#f2b84b" : "#7cc68f");
          }
        },
      });
    }

    // Customers (real arrival -> sit + mood motion -> manual checkout -> leave lifecycle!)
    (state.customers || []).forEach((c, idx) => {
      const action = c.state === "sitting" ? "sit" : c.state === "checkout_wait" ? "idle" : "walk";
      const sitBob = c.state === "sitting" ? (Math.floor(now / 420 + idx) % 2) : 0;
      drawables.push({
        y: c.y,
        fn: () => {
          drawChibiEntity(c.avatar, c.x, c.y - sitBob, c.dir, action, animTick + (c.seatId?.charCodeAt(0) || 0), null, false, "npc", c);
          // 착석 중 감정 모션 (만족도 높음 = 반짝이, 낮음 = 땀방울)
          if (c.state === "sitting") {
            const ss = state.seatStates?.[c.seatId];
            if (!ss?.need) {
              const sat = c.sat ?? 70;
              if (sat >= 80 && (Math.floor(now / 1200) + idx) % 3 === 0) {
                drawIcon(ctx, "sparkle", Math.round(c.x + 7), Math.round(c.y - 25 - sitBob), 1);
              } else if (sat < 48) {
                const sy = Math.round(c.y - 24 + (Math.floor(now / 320 + idx) % 2));
                r(ctx, c.x + 7, sy, 4, 5, INK);
                r(ctx, c.x + 8, sy + 1, 2, 3, "#9ec3e0");
              }
            }
          }
        },
      });
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    // 단체 예약석 표시 / 소음 히트맵 (배치 모드이거나 토글 시)
    const evFx = eventEffects(state);
    if (evFx.reservedZone) {
      const z = ZONES.find((zz) => zz.id === evFx.reservedZone);
      if (z) {
        ctx.save();
        ctx.strokeStyle = "#f2b84b";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(z.rect.x + 2, z.rect.y + 2, z.rect.w - 4, z.rect.h - 4);
        ctx.restore();
        drawPixelTag(ctx, "단체 예약석 (19시)", z.rect.x + z.rect.w / 2, z.rect.y + 12, "#fff1c2", INK, 8);
      }
    }
    if (showNoise || buildItemId) drawNoiseOverlay(state);

    // 9. 상호작용 말풍선 수집 (그리기는 조명·이펙트 다음 = 밤에도 어두워지지 않고 이펙트에 가리지 않음)
    const bob = Math.round(Math.sin(now / 260) * 2.5);
    const bubbles = collectBubbles(state, unlockedSet, bob);

    // 수동 카운터 정산 대기 말풍선 (초반 Lv.1~2 키오스크/매니저 미보유 시에만 표시)
    if (state.counterQueue?.length > 0 && !hasAutoCheckout(state)) {
      const qCount = state.counterQueue.length;
      const cx = COUNTER_CHECKOUT_POINT.x;
      const cy = COUNTER_CHECKOUT_POINT.y - 40 + bob;
      bubbles.push({
        seatId: null,
        kind: "checkout",
        caption: qCount > 1 ? `정산×${qCount}` : "정산",
        sat: null,
        wx: cx,
        x: Math.round(cx - 11),
        y: Math.round(cy),
      });
    }

    // 정전 위기: 배전반(두꺼비집) 점멸 경고 말풍선
    if (state.blackout) {
      const fx = FUSEBOX_POINT.x;
      const fy = 40 + bob;
      const blink = Math.floor(now / 280) % 2 === 0;
      r(ctx, 596, 23, 3, 4, blink ? "#e2574c" : "#ffe082"); // 빨간 경고 LED 점멸
      bubbles.push({
        seatId: null,
        kind: "fusebox",
        caption: "정전 복구!",
        sat: null,
        wx: fx,
        x: Math.round(fx - 11),
        y: Math.round(fy),
      });
    }

    // 10. Atmospheric Day Sunbeams / Dusk Sunset / Night Twilight + Monitor & Lamp Glows + Seasonal Particles
    if (phase === "day") {
      // Soft diagonal sunbeams streaming from top lattice windows
      ctx.save();
      ctx.fillStyle = "rgba(255, 248, 224, 0.08)";
      for (const wx of [44, 124, 214, 514, 604, 686]) {
        ctx.beginPath();
        ctx.moveTo(wx + 4, 42);
        ctx.lineTo(wx + 50, 42);
        ctx.lineTo(wx + 72, 128);
        ctx.lineTo(wx + 24, 128);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    // 시간대 색온도 + 픽셀 글로우 광원 + 먼지/네온 빛방울 (tycoon-lighting.mjs)
    lighting.render(ctx, { minutes: state.minutes, lights: collectLights(state, unlockedSet, now), now });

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

    // 10.5 정전 위기 연출: 어두운 정전 베일 + 사장님 주변 손전등 불빛 + 배전반 붉은 경고등
    if (state.blackout) {
      r(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(22, 18, 28, 0.58)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glow2 = (x, y, rad, col) => {
        const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      };
      glow2(state.boss.x, state.boss.y - 16, 76, "rgba(255, 232, 170, 0.34)");
      glow2(FUSEBOX_POINT.x, 34, 46, Math.floor(now / 280) % 2 === 0 ? "rgba(235, 90, 78, 0.38)" : "rgba(255, 224, 130, 0.25)");
      ctx.restore();
    }

    // 11. pixelfx effect layer (above characters, bubbles and lighting), world pixels at 30 fps
    fxLayer.update(lastFxNow === null ? 0 : now - lastFxNow);
    lastFxNow = now;
    fxLayer.draw(ctx);

    // 12. 말풍선 (조명 위) → 12.2 매점 조리대 활성 하이라이트 → 12.4 키오스크 코인 비행 연출 → 12.5 주변 상호작용 [E] → 13. 플로팅 숫자
    const hasPendingOrder = bubbles.some((b) => b.kind === "order" || b.kind === "vip");
    if (hasPendingOrder && !buildItemId) {
      const cb = COUNTER_BOX;
      const sx = cb.x + 14;
      const sy = cb.y + 50;
      const sw = 52;
      const sh = 28;
      const blink = Math.floor(now / 260) % 2 === 0;
      const borderCol = blink ? "#ffe082" : "#ffd166";
      // 2px 외곽 점멸 픽셀 테두리
      r(ctx, sx - 1, sy - 1, sw + 2, 1, INK);
      r(ctx, sx - 1, sy + sh, sw + 2, 1, INK);
      r(ctx, sx - 1, sy, 1, sh, INK);
      r(ctx, sx + sw, sy, 1, sh, INK);
      r(ctx, sx, sy, sw, 1, borderCol);
      r(ctx, sx, sy + sh - 1, sw, 1, borderCol);
      r(ctx, sx, sy, 1, sh, borderCol);
      r(ctx, sx + sw - 1, sy, 1, sh, borderCol);
      // 조리대 상단 바운스 픽셀 화살표 + '조리' 안내 태그
      const arrowY = sy - 14 + Math.round(Math.sin(now / 190) * 2);
      const ax = cb.x + 40;
      r(ctx, ax - 4, arrowY, 9, 2, INK);
      r(ctx, ax - 3, arrowY + 2, 7, 2, INK);
      r(ctx, ax - 2, arrowY + 4, 5, 2, INK);
      r(ctx, ax - 1, arrowY + 6, 3, 2, INK);
      r(ctx, ax - 3, arrowY + 1, 7, 1, borderCol);
      r(ctx, ax - 2, arrowY + 2, 5, 2, borderCol);
      r(ctx, ax - 1, arrowY + 4, 3, 2, borderCol);
      drawPixelTag(ctx, "조리", ax, arrowY - 7, borderCol, INK, 8);
    }
    drawBubbles(bubbles, now);
    drawFlyingCoins(now);
    if (nearestInteractable && !buildItemId) {
      const ix = Math.round(nearestInteractable.x);
      const iy = Math.round(nearestInteractable.y);
      const pulse = Math.floor(now / 360) % 2;
      const bw = 24 + pulse * 2;
      const bh = 24 + pulse * 2;
      const bx = ix - Math.floor(bw / 2);
      const by = iy - Math.floor(bh / 2) - 4;
      // 4모서리 1px 픽셀 브래킷 (따뜻한 버터 옐로우 + #3B2820 외곽)
      const corner = (cx, cy, dx, dy) => {
        r(ctx, cx, cy, dx * 5, 1, INK);
        r(ctx, cx, cy, 1, dy * 5, INK);
        r(ctx, cx + (dx > 0 ? 1 : -4), cy + (dy > 0 ? 1 : -1), 4, 1, "#ffe082");
        r(ctx, cx + (dx > 0 ? 1 : -1), cy + (dy > 0 ? 1 : -4), 1, 4, "#ffe082");
      };
      corner(bx, by, 1, 1);
      corner(bx + bw, by, -1, 1);
      corner(bx, by + bh, 1, -1);
      corner(bx + bw, by + bh, -1, -1);
      // 작은 [E] 키캡 배지 (캐릭터 이름표·간판과 Y-오프셋 완전 분리: 대상 머리 위 ky = by - 16)
      const kx = ix - 7;
      const ky = Math.max(48, by - 16);
      r(ctx, kx, ky, 15, 13, INK);
      r(ctx, kx + 1, ky + 1, 13, 11, "#ffe082");
      r(ctx, kx + 1, ky + 1, 13, 1, CREAM_HI);
      // 5×7 pixel 'E' centered at (ix - 2, ky + 3)
      const ex = ix - 2;
      const ey = ky + 3;
      r(ctx, ex, ey, 1, 7, INK);
      r(ctx, ex + 1, ey, 4, 1, INK);
      r(ctx, ex + 1, ey + 3, 3, 1, INK);
      r(ctx, ex + 1, ey + 6, 4, 1, INK);
    }
    drawFloats(now);

    // Pass (b): 기기 픽셀 백버퍼에 다크 프레임(레터박스) + 1단 테두리 + 정수 배율 k 단일 복사
    const outerBg = phase === "night" ? "#1b1722" : phase === "dusk" ? "#261f2c" : "#2b2630";
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.imageSmoothingEnabled = false;
    sctx.fillStyle = outerBg;
    sctx.fillRect(0, 0, camera.deviceW, camera.deviceH);

    const b = camera.blit;
    // 월드 외곽 1단 다크 프레임 + 1월드픽셀 잉크 테두리 (전부 정수 k 배수)
    sctx.fillStyle = "#19151e";
    sctx.fillRect(b.originX - 2 * b.k, b.originY - 2 * b.k, (WORLD_W + 4) * b.k, (WORLD_H + 4) * b.k);
    sctx.fillStyle = INK;
    sctx.fillRect(b.originX - b.k, b.originY - b.k, (WORLD_W + 2) * b.k, (WORLD_H + 2) * b.k);

    if (b.sw > 0 && b.sh > 0) {
      sctx.drawImage(worldCanvas, b.sx, b.sy, b.sw, b.sh, b.dx, b.dy, b.dw, b.dh);
    }

    // 14. 화면 밖 업무 표시 (크게 보기에서 잘린 좌석, 기기 픽셀 정수 정렬)
    drawOffscreenMarkers(bubbles);

    const elapsed = performance.now() - frameStart;
    layerStats.frames += 1;
    layerStats.lastFrameMs = Number(elapsed.toFixed(3));
    layerStats.avgFrameMs = Number(((layerStats.avgFrameMs * (Math.min(layerStats.frames, 60) - 1) + elapsed) / Math.min(layerStats.frames, 60)).toFixed(3));
  }

  /** 2층 복합 놀이공간 (가챠샵 · 인형뽑기 · 오락실 · 코인노래방) 1:1 픽셀 맵 렌더러 */
  function renderFloor2World(state, { phase, season, now, nearestInteractable }) {
    const f2 = state.floors?.[2] || { unlocked: false, facilities: {}, pendingGold: 0, guests: [] };
    // 1. 따뜻한 파스텔 원목 바닥 & 상단 벽돌 벽
    r(ctx, 0, 0, WORLD_W, WORLD_H, WOOD_MID);
    for (let ty = 3; ty < GRID_ROWS; ty++) {
      for (let tx = 1; tx < GRID_COLS - 1; tx++) {
        drawTile16(ctx, (tx + ty) % 2 === 0 ? "wood_a" : "wood_b", tx * TILE, ty * TILE);
      }
    }
    r(ctx, 0, 0, WORLD_W, 48, "#e6d2bf");
    for (let wx = 0; wx < WORLD_W; wx += 16) {
      drawTile16(ctx, "wall_brick", wx, 0);
      drawTile16(ctx, "wall_brick", wx, 16);
      drawTile16(ctx, "wall_brick", wx, 32);
    }
    // 2층 외벽 테두리
    r(ctx, 0, 0, WORLD_W, 6, INK);
    r(ctx, 0, 46, WORLD_W, 2, INK);
    r(ctx, 0, 0, 14, WORLD_H, INK);
    r(ctx, 1, 1, 12, WORLD_H - 2, "#d6c3b2");
    r(ctx, WORLD_W - 14, 0, 14, WORLD_H, INK);
    r(ctx, WORLD_W - 13, 1, 12, WORLD_H - 2, "#d6c3b2");
    r(ctx, 0, WORLD_H - 12, WORLD_W, 12, INK);
    r(ctx, 1, WORLD_H - 11, WORLD_W - 2, 10, "#d6c3b2");

    // 상단 2F 간판 ("2F 복합 놀이공간")
    r(ctx, 304, 10, 192, 28, INK);
    r(ctx, 306, 12, 188, 24, "#b87a4e");
    r(ctx, 308, 14, 184, 20, "#e2d6f5");
    r(ctx, 308, 14, 184, 2, "#f3ecff");
    drawPixelTag(ctx, "2F 복합 놀이공간", 400, 24, CREAM_HI, INK, 12, DISPLAY_FONT_FAMILY);

    // 1층으로 내려가는 계단 포털 (STAIRS_POINT)
    const sx = STAIRS_POINT.x - 16;
    const sy = STAIRS_POINT.y - 14;
    r(ctx, sx, sy, 32, 26, INK);
    r(ctx, sx + 1, sy + 1, 30, 24, WOOD_DARK);
    for (let st = 0; st < 4; st++) {
      r(ctx, sx + 3, sy + 3 + st * 5, 26, 4, st % 2 === 0 ? "#bfe3c8" : WOOD_LIGHT);
      r(ctx, sx + 3, sy + 7 + st * 5, 26, 1, INK);
    }
    drawPixelTag(ctx, "1F PC방으로", STAIRS_POINT.x, sy - 6, "#bfe3c8", INK, 9);
    pushHitTarget(worldToScreen(sx - 4, sy - 10), worldToScreen(sx + 36, sy + 30), { kind: "stairs", toFloor: 1 });

    // 중앙 파스텔 러너
    drawWovenRug(ctx, 376, 62, 48, 444, "#f4e1ee", "#d8a8c8", CREAM_HI);

    // 2. 4개 2층 시설 구역 (가챠샵 / 인형뽑기 / 오락실 / 코인노래방)
    for (const def of FLOOR2_FACILITIES) {
      const lv = f2.facilities?.[def.id] || 0;
      const { x, y, w, h } = def.rect;
      r(ctx, x, y, w, h, INK);
      r(ctx, x + 2, y + 2, w - 4, h - 4, lv > 0 ? def.floorColor : "#e6dcd0");
      r(ctx, x + 2, y + 2, w - 4, 4, lv > 0 ? def.accent : WOOD_DARK);

      if (lv === 0) {
        // 미설치 시설: 공사 팻말 + 클릭 설치
        const cost = facilityUpgradeCost(def, 0);
        const canAfford = state.gold >= cost;
        const bw = 152, bh = 36;
        const bx = x + Math.floor((w - bw) / 2);
        const by = y + Math.floor((h - bh) / 2);
        r(ctx, bx, by, bw, bh, INK);
        r(ctx, bx + 2, by + 2, bw - 4, bh - 4, canAfford ? "#ffe082" : CREAM_HI);
        drawBitmapText(ctx, `${def.name} 설치`, bx + bw / 2, by + 12, { fill: INK, size: 12, family: DISPLAY_FONT_FAMILY });
        drawBitmapText(ctx, `${cost.toLocaleString("ko-KR")} G · ${def.subtitle}`, bx + bw / 2, by + 25, { fill: INK, size: 9, family: PIXEL_FONT_FAMILY });
        pushHitTarget(worldToScreen(bx, by), worldToScreen(bx + bw, by + bh), { kind: "floor2-upgrade", facilityId: def.id });
      } else {
        // 설치된 시설: 레벨별 픽셀 머신/부스 배치 (lv 1..3 -> 2/4/6대)
        const count = lv * 2;
        const cols = 3;
        for (let m = 0; m < count; m++) {
          const mx = x + 34 + (m % cols) * 92;
          const my = y + 36 + Math.floor(m / cols) * 62;
          drawDotShadow(ctx, mx + 22, my + 42, 18, 2, "rgba(59, 40, 32, 0.2)");
          r(ctx, mx, my, 44, 40, INK);
          r(ctx, mx + 2, my + 2, 40, 36, def.accent);
          r(ctx, mx + 4, my + 4, 36, 18, CREAM_HI);
          if (def.id === "gacha") {
            // 캡슐 볼 6개
            const colsArr = ["#f4c2d7", "#ffe082", "#bfe3c8", "#9ec3e0", "#e2d6f5", "#f28b6b"];
            for (let b = 0; b < 6; b++) {
              r(ctx, mx + 8 + (b % 3) * 10, my + 6 + Math.floor(b / 3) * 7, 7, 6, colsArr[b]);
            }
            r(ctx, mx + 18, my + 26, 8, 8, INK);
            r(ctx, mx + 19, my + 27, 6, 6, "#ffe082");
          } else if (def.id === "claw") {
            // 크레인 집게 + 곰돌이 인형
            r(ctx, mx + 20, my + 4, 2, 7, INK);
            r(ctx, mx + 17, my + 10, 8, 2, INK);
            r(ctx, mx + 12, my + 14, 8, 7, "#cfa882");
            r(ctx, mx + 24, my + 14, 8, 7, "#f4c2d7");
            r(ctx, mx + 16, my + 26, 12, 8, INK);
            r(ctx, mx + 18, my + 28, 8, 4, "#bfe3c8");
          } else if (def.id === "arcade") {
            // 오락기 화면 + 조이스틱
            r(ctx, mx + 6, my + 6, 32, 14, "#3b2820");
            r(ctx, mx + 8, my + 8, 28, 10, Math.floor(now / 380 + m) % 2 === 0 ? "#9ec3e0" : "#ffe082");
            r(ctx, mx + 11, my + 25, 4, 6, INK);
            r(ctx, mx + 10, my + 24, 6, 3, "#e2574c");
            r(ctx, mx + 25, my + 27, 4, 4, "#bfe3c8");
            r(ctx, mx + 31, my + 27, 4, 4, "#f4c2d7");
          } else {
            // 코인노래방 미러볼 & 모니터 부스
            r(ctx, mx + 6, my + 6, 32, 14, "#4b3869");
            r(ctx, mx + 19, my + 7, 6, 6, Math.floor(now / 300 + m) % 2 === 0 ? "#ffe082" : "#f4c2d7");
            r(ctx, mx + 8, my + 26, 28, 8, "#cfa882");
            r(ctx, mx + 18, my + 24, 8, 4, "#e2d6f5");
          }
        }
        // 시설 이름표
        drawPixelTag(ctx, `${def.name} Lv.${lv}`, x + w / 2, y + 14, CREAM_HI, INK, 10, DISPLAY_FONT_FAMILY);
        if (lv < def.maxLv) {
          const nextCost = facilityUpgradeCost(def, lv);
          const tagY = y + h - 12;
          drawPixelTag(ctx, `강화 ${nextCost}G`, x + w / 2, tagY, state.gold >= nextCost ? "#ffe082" : CREAM_HI, INK, 9);
          pushHitTarget(worldToScreen(x + w / 2 - 42, tagY - 10), worldToScreen(x + w / 2 + 42, tagY + 10), { kind: "floor2-upgrade", facilityId: def.id });
        }
      }
    }

    // 3. 2층 구경 손님 + 사장님 캐릭터
    const animTick = Math.floor(now / 150);
    const drawables2 = [];
    for (const g of f2.guests || []) {
      drawables2.push({
        y: g.y,
        fn: () => {
          const sheet = getSpriteSheet(g.avatar || "300545");
          const row = ({ down: 0, up: 1, right: 2, left: 3 }[g.dir] ?? 0);
          const col = g.wait > 0 ? 0 : (1 + (animTick % 6));
          drawDotShadow(ctx, g.x, g.y, 6, 1, "rgba(59, 40, 32, 0.24)");
          ctx.drawImage(sheet, col * TYCOON_CHAR_W, row * TYCOON_CHAR_H, TYCOON_CHAR_W, TYCOON_CHAR_H, Math.round(g.x - TYCOON_CHAR_W / 2), Math.round(g.y - (TYCOON_CHAR_H - 1)), TYCOON_CHAR_W, TYCOON_CHAR_H);
        },
      });
    }
    const bossMoving2 = Boolean(state.boss.movingUntil && now < state.boss.movingUntil)
      || (state.boss.path?.length > 0)
      || Math.hypot(state.boss.targetX - state.boss.x, state.boss.targetY - state.boss.y) > 2;
    const useCat2 = bossSkin(state) === "cat" && bossSheet.ready;
    const ownerLabel2 = (state.ownerName || "").trim() || "사장님";
    drawables2.push({
      y: state.boss.y,
      fn: () => {
        if (!useCat2) {
          const sheet = getSpriteSheet(state.avatar);
          const row = ({ down: 0, up: 1, right: 2, left: 3 }[state.boss.dir] ?? 0);
          const col = bossMoving2 ? (1 + (animTick % 6)) : 0;
          drawDotShadow(ctx, state.boss.x, state.boss.y, 7, 2, "rgba(122, 184, 133, 0.50)");
          ctx.drawImage(sheet, col * TYCOON_CHAR_W, row * TYCOON_CHAR_H, TYCOON_CHAR_W, TYCOON_CHAR_H, Math.round(state.boss.x - TYCOON_CHAR_W / 2), Math.round(state.boss.y - (TYCOON_CHAR_H - 1)), TYCOON_CHAR_W, TYCOON_CHAR_H);
          drawPixelTag(ctx, ownerLabel2, state.boss.x, state.boss.y + 7, "#ffe99e", INK, 8);
        } else {
          drawDotShadow(ctx, state.boss.x, state.boss.y, 7, 2, "rgba(122, 184, 133, 0.50)");
          bossSheet.draw(ctx, bossMoving2 ? `walk_${state.boss.dir}` : `idle_${state.boss.dir}`, state.boss.x, state.boss.y, now);
          drawPixelTag(ctx, ownerLabel2, state.boss.x, state.boss.y + 7, "#ffe99e", INK, 8);
        }
      },
    });
    drawables2.sort((a, b) => a.y - b.y);
    for (const d of drawables2) d.fn();

    // 4. 2층 동전 수거 보너스 말풍선 (직접 방문 수거 +20% 보너스!)
    const pend = Math.floor(f2.pendingGold || 0);
    if (pend >= 5) {
      const bob2 = Math.round(Math.sin(now / 260) * 2.5);
      const bx = 400;
      const by = 264 + bob2;
      r(ctx, bx - 44, by - 12, 88, 22, INK);
      r(ctx, bx - 42, by - 10, 84, 18, "#ffe082");
      drawIcon(ctx, "gold", bx - 38, by - 7, 1);
      drawBitmapText(ctx, `+${Math.round(pend * 1.2)}G 수거`, bx + 6, by - 1, { fill: INK, size: 9, family: PIXEL_FONT_FAMILY });
      pushHitTarget(worldToScreen(bx - 46, by - 14), worldToScreen(bx + 46, by + 14), { kind: "floor2-collect" });
    }

    // 5. 주변 상호작용 하이라이트
    if (nearestInteractable) {
      const ix = Math.round(nearestInteractable.x);
      const iy = Math.round(nearestInteractable.y);
      const kx = ix - 7;
      const ky = iy - 26;
      r(ctx, kx, ky, 15, 13, INK);
      r(ctx, kx + 1, ky + 1, 13, 11, "#ffe082");
      r(ctx, ix - 2, ky + 3, 1, 7, INK);
      r(ctx, ix - 1, ky + 3, 4, 1, INK);
      r(ctx, ix - 1, ky + 6, 3, 1, INK);
      r(ctx, ix - 1, ky + 9, 4, 1, INK);
    }

    // 밤/노을/정전 톤 적용
    if (phase === "dusk") r(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(244, 168, 128, 0.14)");
    else if (phase === "night") r(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(38, 30, 56, 0.28)");
    if (state.blackout) r(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(22, 18, 28, 0.52)");

    fxLayer.update(lastFxNow === null ? 0 : now - lastFxNow);
    lastFxNow = now;
    fxLayer.draw(ctx);
    drawFloats(now);
  }

  // ── 말풍선 ─────────────────────────────────────────────
  const BUBBLE_SPRITE = { repair: "bubble_repair", vip: "bubble_coin", order: "bubble_food", clean: "bubble_clean", checkout: "bubble_coin", fusebox: "bubble_repair" };
  const BUBBLE_ICON = { repair: "wrench", vip: "crown", order: "bowl", clean: "broom", checkout: "gold", fusebox: "bolt" };
  const BUBBLE_PRIORITY = { fusebox: -2, checkout: -1, repair: 0, vip: 1, order: 2, clean: 3 };

  function collectBubbles(state, unlockedSet, bob) {
    const list = [];
    for (const zone of ZONES) {
      if (!unlockedSet.has(zone.id)) continue;
      for (const s of zone.seats) {
        const ss = state.seatStates[s.id];
        if (!ss) continue;
        let kind = null, caption = "";
        if (ss.need === "repair") kind = "repair";
        else if (ss.need === "order") {
          kind = ss.vip ? "vip" : "order";
          const rec = RECIPES.find((rc) => rc.id === ss.recipeId);
          caption = ss.vip ? "VIP" : (rec?.name?.split(" ")[0].slice(0, 4) || "주문");
        } else if (ss.dirty && !ss.occupantId) kind = "clean";
        if (!kind) continue;
        const cust = ss.occupantId ? state.customers?.find((c) => c.id === ss.occupantId) : null;
        list.push({ seatId: s.id, kind, caption, sat: cust?.sat ?? null, wx: s.x, x: Math.round(s.x - 11), y: Math.round(s.y - 44 + bob) });
      }
    }
    // 겹치는 말풍선은 위로 엇갈려 배치 (우선순위 높은 쪽이 제자리)
    list.sort((a, b) => BUBBLE_PRIORITY[a.kind] - BUBBLE_PRIORITY[b.kind]);
    const placed = [];
    for (const b of list) {
      for (let tries = 0; tries < 3; tries++) {
        const hit = placed.some((p) => Math.abs(p.x - b.x) < 26 && Math.abs(p.y - b.y) < 24);
        if (!hit) break;
        b.y -= 22;
      }
      placed.push(b);
    }
    return list;
  }

  function drawBubbles(list, now) {
    const blink = Math.floor(now / 320) % 2 === 0;
    // 낮은 우선순위부터 그려서 높은 우선순위가 위에 오게
    for (const b of [...list].reverse()) {
      const bw = 22, bh = 22;
      if (b.kind === "repair" || b.kind === "fusebox") r(ctx, b.x - 2, b.y - 2, bw + 4, bh + 4, blink ? "#e2574c" : "#f28b6b");
      else if (b.kind === "vip" || b.kind === "checkout") r(ctx, b.x - 2, b.y - 2, bw + 4, bh + 4, "#c9963a");
      if (!(propsSheet.ready && propsSheet.draw(ctx, BUBBLE_SPRITE[b.kind], b.x, b.y))) {
        r(ctx, b.x, b.y, bw, bh, INK);
        r(ctx, b.x + 1, b.y + 1, bw - 2, bh - 2, b.kind === "checkout" ? "#ffe082" : CREAM_HI);
        drawIcon(ctx, BUBBLE_ICON[b.kind] || "star", b.x + 5, b.y + 5, 1);
      }
      // 인내심 게이지: 손님 만족도 (대기할수록 줄어듦)
      if (b.sat !== null && (b.kind === "order" || b.kind === "vip" || b.kind === "repair")) {
        const w = 20, fill = Math.max(1, Math.round((b.sat / 100) * (w - 2)));
        r(ctx, b.x + 1, b.y + bh + 1, w, 4, INK);
        r(ctx, b.x + 2, b.y + bh + 2, fill, 2, b.sat < 40 ? "#e2574c" : b.sat < 60 ? "#f2b84b" : "#7cc68f");
      }
      // 캡션은 말풍선 오른쪽 (손님 머리 위 겹침 방지, 1비트 Galmuri9 비트맵)
      if (b.caption) {
        const capFill = (b.kind === "vip" || b.kind === "checkout") ? "#ffe082" : b.kind === "fusebox" ? "#f9a79d" : CREAM_HI;
        const capEntry = getBitmapTextCanvas(b.caption, 9, PIXEL_FONT_FAMILY, capFill, INK);
        const tw = capEntry ? capEntry.tw : b.caption.length * 8;
        drawPixelTag(ctx, b.caption, b.x + bw + 3 + tw / 2, b.y + 8, capFill, INK, 9);
      }
      const tl = worldToScreen(b.x - 4, b.y - 4);
      const br = worldToScreen(b.x + bw + 4, b.y + bh + 6);
      if (b.kind === "checkout") pushHitTarget(tl, br, { kind: "checkout" });
      else if (b.kind === "fusebox") pushHitTarget(tl, br, { kind: "fusebox" });
      else pushHitTarget(tl, br, { kind: "seat-task", seatId: b.seatId });
    }
  }

  // ── 무인 키오스크 자동 결제 코인 비행 연출 ─────────────────────────────────
  let flyingCoins = [];
  const COIN_FLIGHT_MS = 540;
  function spawnKioskCoin(fromX, fromY, toX, toY, gold) {
    flyingCoins.push({
      fromX: Math.round(fromX),
      fromY: Math.round(fromY),
      toX: Math.round(toX),
      toY: Math.round(toY),
      gold: Math.round(gold || 0),
      born: performance.now(),
    });
    if (flyingCoins.length > 24) flyingCoins = flyingCoins.slice(-24);
  }

  function drawFlyingCoins(now) {
    if (!flyingCoins.length) return;
    const t = performance.now();
    const remain = [];
    for (const fc of flyingCoins) {
      const p = (t - fc.born) / COIN_FLIGHT_MS;
      if (p >= 1) {
        if (fc.gold > 0) {
          spawnFloat(`+${fc.gold}G`, fc.toX, fc.toY - 6, { icon: "gold", kind: "gold" });
        }
        fxLayer.spawn("coin", fc.toX, fc.toY);
        continue;
      }
      remain.push(fc);
      const ease = 1 - (1 - p) * (1 - p);
      const cx = Math.round(fc.fromX + (fc.toX - fc.fromX) * ease);
      const arc = Math.round(Math.sin(p * Math.PI) * 28);
      const cy = Math.round(fc.fromY + (fc.toY - fc.fromY) * ease - arc);
      const spinPhase = Math.floor((now - fc.born) / 70) % 4;
      const cw = spinPhase === 1 || spinPhase === 3 ? 4 : spinPhase === 2 ? 2 : 6;
      const ox = cx - Math.floor(cw / 2);
      // Crisp 1px-outlined spinning pixel gold coin
      r(ctx, ox - 1, cy - 4, cw + 2, 8, INK);
      r(ctx, ox, cy - 3, cw, 6, "#ffd166");
      r(ctx, ox, cy - 3, Math.max(1, cw - 1), 2, "#ffe082");
      if (cw >= 4) r(ctx, ox + Math.floor(cw / 2), cy - 1, 1, 3, "#c9963a");
    }
    flyingCoins = remain;
  }

  // ── 플로팅 숫자 (캔버스, 좌석별 레인 · 0.4초 안의 수입 합산) ─────────────
  let floats = [];
  const FLOAT_MS = 1200;
  function spawnFloat(text, wx, wy, { icon = null, kind = "gold" } = {}) {
    const t = performance.now();
    const key = `${Math.round(wx / 8)}:${Math.round(wy / 8)}`;
    const m = /^\+(\d+)G$/.exec(text);
    if (m) {
      const prev = floats.find((f) => f.key === key && f.sum != null && t - f.born < 400);
      if (prev) { prev.sum += Number(m[1]); prev.text = `+${prev.sum}G`; prev.born = t; return; }
    }
    const lane = floats.filter((f) => f.key === key && t - f.born < FLOAT_MS).length;
    floats.push({ key, text, icon: icon && hasIcon(icon) ? icon : null, kind, x: wx, y: wy - Math.min(2, lane) * 13, born: t, sum: m ? Number(m[1]) : null });
    if (floats.length > 40) floats = floats.slice(-40);
  }

  function drawFloats(now) {
    const t = performance.now();
    floats = floats.filter((f) => t - f.born < FLOAT_MS);
    for (const f of floats) {
      const p = (t - f.born) / FLOAT_MS;
      const rise = Math.round(28 * Math.min(1, p * 1.4));
      ctx.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      const entry = getBitmapTextCanvas(f.text, 9, PIXEL_FONT_FAMILY, INK, null);
      const tw = entry ? entry.tw : f.text.length * 7;
      const iw = f.icon ? 14 : 0;
      const w = tw + iw + 8, h = 15;
      const x = Math.round(f.x - w / 2), y = Math.round(f.y - rise - h);
      const bg = f.kind === "heart" ? "#fde0ea" : f.kind === "level" ? "#ffe082" : "#fff6dc";
      r(ctx, x, y, w, h, INK);
      r(ctx, x + 1, y + 1, w - 2, h - 2, bg);
      if (f.icon) drawIcon(ctx, f.icon, x + 3, y + 2, 1);
      drawBitmapText(ctx, f.text, x + 4 + iw, y + h / 2, { fill: INK, size: 9, family: PIXEL_FONT_FAMILY, align: "left" });
    }
    ctx.globalAlpha = 1;
  }

  // ── 화면 밖 업무 마커 ──────────────────────────────────
  function drawOffscreenMarkers(list) {
    if (camera.blit.sw >= WORLD_W && camera.blit.sh >= WORLD_H) return;
    const top = 112, bottom = camera.vh - 92;
    const used = { L: [], R: [] };
    const mScale = Math.max(1, Math.min(4, Math.round(camera.dpr)));
    const scaleX = camera.deviceW / camera.vw;
    const scaleY = camera.deviceH / camera.vh;
    for (const b of list) {
      const p = worldToScreen(b.x + 11, b.y + 11);
      const offL = p.sx < 4, offR = p.sx > camera.vw - 4;
      if (!offL && !offR) continue;
      const side = offL ? "L" : "R";
      const sx = offL ? 6 : camera.vw - 34;
      let sy = Math.max(top, Math.min(bottom, p.sy - 14));
      // 같은 쪽 마커끼리 겹치지 않게 아래로 밀기 (자리가 없으면 생략 — 우선순위 높은 것이 먼저 배치됨)
      while (used[side].some((u) => Math.abs(u - sy) < 32) && sy <= bottom) sy += 32;
      if (sy > bottom) continue;
      used[side].push(sy);
      const dx = Math.round(sx * scaleX);
      const dy = Math.round(sy * scaleY);
      const boxW = 28 * mScale;
      const boxH = 28 * mScale;
      sctx.fillStyle = INK;
      sctx.fillRect(dx, dy, boxW, boxH);
      sctx.fillStyle = b.kind === "repair" ? "#ffd2cc" : b.kind === "vip" ? "#fff1c2" : CREAM_HI;
      sctx.fillRect(dx + mScale, dy + mScale, 26 * mScale, 26 * mScale);
      drawIcon(sctx, offL ? "arrow_l" : "arrow_r", dx + (offL ? 1 : 15) * mScale, dy + 8 * mScale, mScale);
      drawIcon(sctx, BUBBLE_ICON[b.kind], dx + (offL ? 13 : 3) * mScale, dy + 8 * mScale, mScale);
      hitTargets.push({ x: sx - 6, y: sy - 8, w: 40, h: 44, kind: "pan-to", wx: b.wx, wy: b.y + 40 });
    }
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

  function drawBossPortrait(targetCanvas) {
    if (!bossSheet.ready || !targetCanvas) return false;
    const pctx = targetCanvas.getContext("2d");
    if (!pctx) return false;
    pctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    pctx.save();
    pctx.imageSmoothingEnabled = false;
    pctx.scale(2, 2);
    bossSheet.draw(pctx, "idle_down", Math.round(targetCanvas.width / 4), 21, 0);
    pctx.restore();
    return true;
  }

  return {
    camera,
    resetSmartCamera,
    setCameraMode,
    getCameraInfo,
    panBy,
    stepZoom,
    zoomAt,
    endZoomGesture,
    centerOn,
    spawnFloat,
    spawnKioskCoin,
    screenToWorld,
    worldToScreen,
    render,
    hitTest,
    spawnFx,
    preloadFx: fxLayer.preload,
    queueBossPose,
    drawBossPortrait,
    getLayerStats: () => ({ ...layerStats, bitmapCacheSize: bitmapTextCache.size }),
  };
}
