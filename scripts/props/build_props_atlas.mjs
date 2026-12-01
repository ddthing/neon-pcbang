#!/usr/bin/env node
// Step 3: 1:1 단일 격자 소품 아틀라스 빌더 (fast-pixelizer snap + pixelate + 하우스 팔레트 16색 양자화).
// 입력: art/props/src/gemini-props-sheet-{a,b}.webp (워터마크 제거 + 마젠타 키잉)
// 출력: public/assets/props/pcbang-props.png, public/assets/props/props.json (drawW/drawH 없음 = 1x1 고정)
// 실행: node scripts/props/build_props_atlas.mjs
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import sharp from "sharp";
import { snap, pixelate } from "fast-pixelizer";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SRC_A = join(ROOT, "art", "props", "src", "gemini-props-sheet-a.webp"); // 시설/로비/매점 (Sheet 2)
const SRC_B = join(ROOT, "art", "props", "src", "gemini-props-sheet-b.webp"); // PC 책상/의자/음식/말풍선 (Sheet 1)
const OUT_DIR = join(ROOT, "public", "assets", "props");

const PALETTE_HEX = JSON.parse(readFileSync(join(ROOT, "art", "palette", "palette.json"), "utf8"))
  .colors.map((c) => c.hex.toUpperCase());
const PALETTE = PALETTE_HEX.map((h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
]);
const INK_RGB = PALETTE[0]; // #3B2820
const CREAM_HI_RGB = PALETTE[3]; // #FFF3E4

// (name, sheetIdx: 1=sheet-b / 2=sheet-a, 1024x571 기준 크롭 박스, 1:1 월드 목표 크기 [w, h])
const SPRITE_SPECS = [
  // --- Sheet 1 (gemini-props-sheet-b): PC Desks ---
  ["desk_dual_blue", 1, [19, 17, 137, 148], [34, 34]],
  ["desk_dual_dark", 1, [144, 17, 265, 147], [34, 34]],
  ["desk_basic_on", 1, [272, 18, 391, 131], [32, 30]],
  ["desk_basic_off", 1, [271, 164, 391, 280], [32, 30]],
  ["desk_tower_on", 1, [642, 164, 760, 280], [32, 30]],
  ["desk_tower_off", 1, [642, 18, 760, 131], [32, 30]],
  ["desk_headset_on", 1, [518, 16, 636, 131], [32, 30]],
  ["desk_pro_pink", 1, [518, 160, 636, 280], [32, 30]],
  ["desk_pro_blue", 1, [766, 16, 884, 131], [32, 30]],
  ["desk_side_basic", 1, [416, 16, 487, 131], [20, 32]],
  ["desk_side_tower", 1, [416, 158, 487, 280], [20, 32]],

  // --- Sheet 1: Gaming Chairs ---
  ["chair_up_blue", 1, [48, 292, 107, 387], [18, 28]],
  ["chair_up_plum", 1, [546, 292, 606, 387], [18, 28]],
  ["chair_right_blue", 1, [175, 292, 231, 387], [17, 28]],
  ["chair_right_pink", 1, [300, 292, 356, 387], [17, 28]],
  ["chair_right_lav", 1, [674, 292, 730, 387], [17, 28]],
  ["chair_down_lav", 1, [424, 292, 485, 387], [18, 28]],
  ["chair_down_pink", 1, [795, 292, 856, 387], [18, 28]],

  // --- Sheet 1: Food & Trash ---
  ["food_ramen", 1, [40, 397, 107, 468], [18, 18]],
  ["food_hotdog", 1, [128, 418, 194, 468], [18, 14]],
  ["food_drink", 1, [232, 407, 265, 468], [10, 18]],
  ["food_snack", 1, [318, 422, 352, 461], [12, 13]],
  ["trash_tray", 1, [390, 416, 457, 468], [18, 14]],

  // --- Sheet 1: Status Bubbles ---
  ["bubble_coin", 1, [40, 488, 107, 555], [22, 22]],
  ["bubble_repair", 1, [128, 488, 194, 555], [22, 22]],
  ["bubble_angry", 1, [215, 488, 282, 555], [22, 22]],
  ["bubble_heart", 1, [303, 488, 369, 555], [22, 22]],
  ["bubble_food", 1, [390, 488, 457, 555], [22, 22]],
  ["bubble_clean", 1, [478, 488, 544, 555], [22, 22]],
  ["bubble_wifi", 1, [569, 488, 636, 555], [22, 22]],

  // --- Sheet 2 (gemini-props-sheet-a): Counter & Kitchen ---
  ["counter_pos_front", 2, [19, 29, 141, 135], [36, 30]],
  ["counter_pos_iso", 2, [151, 19, 265, 141], [34, 34]],
  ["counter_panel_4", 2, [277, 57, 521, 135], [68, 22]],
  ["counter_corner_l", 2, [531, 21, 645, 137], [32, 32]],
  ["counter_corner_r", 2, [663, 21, 751, 137], [26, 32]],
  ["kitchen_sink_stove", 2, [759, 19, 1005, 133], [68, 32]],

  // --- Sheet 2: Fridge, Snack Racks, Ramen Stove ---
  ["fridge_front", 2, [23, 155, 137, 280], [30, 34]],
  ["fridge_iso", 2, [160, 149, 256, 286], [26, 36]],
  ["snack_rack_1", 2, [281, 160, 393, 280], [30, 32]],
  ["snack_rack_2", 2, [405, 160, 517, 280], [30, 32]],
  ["snack_rack_ramen", 2, [674, 160, 811, 280], [36, 32]],
  ["ramen_stove_3", 2, [844, 189, 999, 280], [42, 24]],

  // --- Sheet 2: Convenience ---
  ["kiosk_front", 2, [34, 300, 94, 418], [20, 34]],
  ["kiosk_iso", 2, [123, 296, 182, 420], [20, 34]],
  ["water_cooler", 2, [542, 294, 587, 418], [16, 34]],
  ["cup_stand", 2, [606, 307, 666, 418], [18, 30]],
  ["microwave_rack", 2, [678, 315, 804, 418], [36, 28]],
  ["recycle_bins", 2, [838, 328, 988, 418], [42, 26]],

  // --- Sheet 2: Lobby & Props ---
  ["sofa_1", 2, [30, 465, 103, 545], [22, 24]],
  ["sofa_mint", 2, [119, 465, 276, 545], [44, 24]],
  ["sofa_lav", 2, [292, 465, 446, 545], [44, 24]],
  ["arcade_cab", 2, [484, 434, 557, 549], [20, 32]],
  ["gacha_machine", 2, [580, 437, 634, 549], [16, 32]],
  ["vending_pink", 2, [655, 443, 713, 549], [18, 32]],
  ["change_machine", 2, [734, 446, 792, 549], [18, 32]],
  ["plant_tall", 2, [804, 435, 873, 549], [20, 32]],
  ["plant_small", 2, [877, 482, 926, 549], [16, 20]],
  ["plant_tree", 2, [934, 439, 990, 549], [18, 32]],
];

function magDist(r, g, b) {
  const dr = r - 255, db = b - 255;
  return Math.sqrt(dr * dr + g * g + db * db);
}

function luma(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function nearestPalette(r, g, b, allowInk = true) {
  let best = allowInk ? 0 : 1;
  let bd = Infinity;
  const isWarmWood = r > b + 18 && r >= g;
  for (let i = allowInk ? 0 : 1; i < PALETTE.length; i++) {
    const [pr, pg, pb] = PALETTE[i];
    const rm = 0.5 * (r + pr);
    const dr = r - pr, dg = g - pg, db = b - pb;
    let d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    // 따뜻한 갈색/우드 계열이 차가운 보라빛(#6B5B7B, #9987BA)으로 매핑되지 않도록 보정
    if (isWarmWood && pb > pr + 6) d *= 2.4;
    if (d < bd) { bd = d; best = i; }
  }
  return PALETTE[best];
}

async function loadKeyedSheet(path) {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const rgba = new Uint8ClampedArray(data);

  // 1) 우측 하단 Gemini 반짝이 워터마크 제거 (키잉 전에 마젠타로 칠함)
  const wmX = Math.floor(w * (976 / 1024));
  const wmY = Math.floor(h * (518 / 571));
  for (let y = wmY; y < h; y++) {
    for (let x = wmX; x < w; x++) {
      const o = (y * w + x) * 4;
      rgba[o] = 255; rgba[o + 1] = 0; rgba[o + 2] = 255; rgba[o + 3] = 255;
    }
  }

  // 2) 외곽 4-연결 홍수 채우기로 배경 마젠타만 정확히 투명화 (내부 핑크/라벤더 보호)
  const bg = new Uint8Array(w * h);
  const cand = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    if (magDist(rgba[o], rgba[o + 1], rgba[o + 2]) < 112) cand[i] = 1;
  }
  const q = new Int32Array(w * h);
  let qh = 0, qt = 0;
  const push = (idx) => { if (!bg[idx] && cand[idx]) { bg[idx] = 1; q[qt++] = idx; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }
  while (qh < qt) {
    const idx = q[qh++];
    const x = idx % w, y = (idx / w) | 0;
    if (y > 0) push(idx - w);
    if (y + 1 < h) push(idx + w);
    if (x > 0) push(idx - 1);
    if (x + 1 < w) push(idx + 1);
  }

  // 3) 배경과 1px 맞닿은 마젠타 테두리 번짐 정리
  const fg = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) fg[i] = bg[i] ? 0 : 1;
  const halo = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!fg[i]) continue;
      if (!fg[i - 1] || !fg[i + 1] || !fg[i - w] || !fg[i + w]) {
        const o = i * 4;
        const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
        if (magDist(r, g, b) < 168 && r > g + 35 && b > g + 35) halo[i] = 1;
      }
    }
  }
  for (let i = 0; i < w * h; i++) if (halo[i]) fg[i] = 0;
  return { w, h, rgba, fg };
}

function buildOneSprite(sheet, box1024, targetW, targetH, name) {
  const sxScale = sheet.w / 1024;
  const syScale = sheet.h / 571;
  const bx0 = Math.max(0, Math.floor(box1024[0] * sxScale));
  const by0 = Math.max(0, Math.floor(box1024[1] * syScale));
  const bx1 = Math.min(sheet.w, Math.ceil(box1024[2] * sxScale));
  const by1 = Math.min(sheet.h, Math.ceil(box1024[3] * syScale));

  // 타이트 전경 바운딩 박스
  let minX = bx1, maxX = bx0 - 1, minY = by1, maxY = by0 - 1;
  for (let y = by0; y < by1; y++) {
    for (let x = bx0; x < bx1; x++) {
      if (sheet.fg[y * sheet.w + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return { w: targetW, h: targetH, data: new Uint8ClampedArray(targetW * targetH * 4) };
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropData = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((minY + y) * sheet.w + (minX + x));
      const doff = (y * cw + x) * 4;
      if (sheet.fg[si]) {
        cropData[doff] = sheet.rgba[si * 4];
        cropData[doff + 1] = sheet.rgba[si * 4 + 1];
        cropData[doff + 2] = sheet.rgba[si * 4 + 2];
        cropData[doff + 3] = 255;
      } else {
        // fast-pixelizer snap()가 배경을 한 색으로 인식하도록 마젠타 유지
        cropData[doff] = 255; cropData[doff + 1] = 0; cropData[doff + 2] = 255; cropData[doff + 3] = 255;
      }
    }
  }

  // 1단계: fast-pixelizer snap()으로 WebP 압축 노이즈 및 서브픽셀 어긋남 정리
  const snapped = snap({ data: cropData, width: cw, height: ch }, { colorVariety: 48, output: "resized" });
  // 격자 검출이 과도하게 뭉개진 경우(예: 반복 패턴 스낵 랙) 원본 크롭으로 안전 폴백
  const snapValid = snapped.width >= Math.round(targetW * 1.2) && snapped.height >= Math.round(targetH * 1.2);
  let sw = snapValid ? snapped.width : cw;
  let sh = snapValid ? snapped.height : ch;
  let sData = snapValid ? new Uint8ClampedArray(snapped.data) : new Uint8ClampedArray(cropData);

  // snap 결과에서 마젠타 배경 투명화 + 색상 붕괴 여부 검사
  let sFg = new Uint8Array(sw * sh);
  const uniqColors = new Set();
  for (let i = 0; i < sw * sh; i++) {
    const o = i * 4;
    if (magDist(sData[o], sData[o + 1], sData[o + 2]) >= 125) {
      sFg[i] = 1;
      uniqColors.add(((sData[o] >> 4) << 8) | ((sData[o + 1] >> 4) << 4) | (sData[o + 2] >> 4));
    } else {
      sData[o] = 0; sData[o + 1] = 0; sData[o + 2] = 0; sData[o + 3] = 0;
    }
  }
  if (snapValid && uniqColors.size < 4) {
    sw = cw; sh = ch;
    sData = new Uint8ClampedArray(cropData);
    sFg = new Uint8Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
      const o = i * 4;
      if (magDist(sData[o], sData[o + 1], sData[o + 2]) >= 125) sFg[i] = 1;
      else { sData[o] = 0; sData[o + 1] = 0; sData[o + 2] = 0; sData[o + 3] = 0; }
    }
  }

  // 2단계: fast-pixelizer pixelate(mode: "clean")로 목표 1:1 월드 해상도 기준 색 추출
  const pix = pixelate(
    { data: sData, width: sw, height: sh },
    { resolution: { cols: targetW, rows: targetH }, mode: "clean", output: "resized" },
  );

  // 3단계: 각 목표 셀(targetW × targetH)에 대해 알파 이진화 + 1px 외곽선 보존 + 16색 팔레트 양자화
  const out = new Uint8ClampedArray(targetW * targetH * 4);
  for (let ty = 0; ty < targetH; ty++) {
    const y0 = Math.floor((ty * sh) / targetH);
    const y1 = Math.max(y0 + 1, Math.floor(((ty + 1) * sh) / targetH));
    for (let tx = 0; tx < targetW; tx++) {
      const x0 = Math.floor((tx * sw) / targetW);
      const x1 = Math.max(x0 + 1, Math.floor(((tx + 1) * sw) / targetW));

      let total = 0, fgCnt = 0, darkCnt = 0;
      let sumR = 0, sumG = 0, sumB = 0, brightCnt = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          total++;
          const si = sy * sw + sx;
          if (!sFg[si]) continue;
          fgCnt++;
          const r = sData[si * 4], g = sData[si * 4 + 1], b = sData[si * 4 + 2];
          if (luma(r, g, b) < 76) darkCnt++;
          else { sumR += r; sumG += g; sumB += b; brightCnt++; }
        }
      }
      if (fgCnt / Math.max(1, total) < 0.36) continue;

      const oo = (ty * targetW + tx) * 4;
      // 셀에 진한 외곽선 픽셀이 충분히 있으면 #3B2820 외곽선으로 선명하게 고정
      if (darkCnt / fgCnt >= 0.30) {
        out[oo] = INK_RGB[0]; out[oo + 1] = INK_RGB[1]; out[oo + 2] = INK_RGB[2]; out[oo + 3] = 255;
        continue;
      }

      // fast-pixelizer clean 모드의 대표 색 우선, 배경(투명/마젠타)이면 셀 내 비-어두운 픽셀 평균 사용
      const po = (ty * targetW + tx) * 4;
      let rr = pix.data[po], gg = pix.data[po + 1], bb = pix.data[po + 2], pa = pix.data[po + 3];
      if (pa < 128 || magDist(rr, gg, bb) < 125) {
        if (brightCnt > 0) {
          rr = Math.round(sumR / brightCnt);
          gg = Math.round(sumG / brightCnt);
          bb = Math.round(sumB / brightCnt);
        } else {
          rr = INK_RGB[0]; gg = INK_RGB[1]; bb = INK_RGB[2];
        }
      }
      const allowInk = luma(rr, gg, bb) < 78;
      const mapped = nearestPalette(rr, gg, bb, allowInk);
      out[oo] = mapped[0]; out[oo + 1] = mapped[1]; out[oo + 2] = mapped[2]; out[oo + 3] = 255;
    }
  }

  // 라면 김/수증기 마젠타 틴트 정리 & plant_tree 화분 우하단 대칭 정리
  if (name === "food_ramen" || name === "ramen_stove_3") {
    const topRows = Math.min(6, Math.floor(targetH * 0.32));
    for (let y = 0; y < topRows; y++) {
      for (let x = 0; x < targetW; x++) {
        const o = (y * targetW + x) * 4;
        if (out[o + 3] === 255 && (out[o] === 244 || out[o] === 242 || out[o] === 200)) {
          out[o] = CREAM_HI_RGB[0]; out[o + 1] = CREAM_HI_RGB[1]; out[o + 2] = CREAM_HI_RGB[2];
        }
      }
    }
  } else if (name === "plant_tree") {
    const potY = Math.floor(targetH * 0.68);
    const midX = Math.floor(targetW / 2);
    for (let y = potY; y < targetH; y++) {
      for (let x = midX; x < targetW; x++) {
        const mx = targetW - 1 - x;
        const dst = (y * targetW + x) * 4;
        const src = (y * targetW + mx) * 4;
        out[dst] = out[src]; out[dst + 1] = out[src + 1]; out[dst + 2] = out[src + 2]; out[dst + 3] = out[src + 3];
      }
    }
  }

  // 고립된 1px 점(4방향 모두 투명) 제거 + 외곽 경계 어두운 색 #3B2820 정렬
  const snapCopy = new Uint8ClampedArray(out);
  for (let y = 0; y < targetH; y++) {
    for (let x = 0; x < targetW; x++) {
      const o = (y * targetW + x) * 4;
      if (snapCopy[o + 3] !== 255) continue;
      let nOpaque = 0;
      if (x > 0 && snapCopy[(y * targetW + x - 1) * 4 + 3] === 255) nOpaque++;
      if (x + 1 < targetW && snapCopy[(y * targetW + x + 1) * 4 + 3] === 255) nOpaque++;
      if (y > 0 && snapCopy[((y - 1) * targetW + x) * 4 + 3] === 255) nOpaque++;
      if (y + 1 < targetH && snapCopy[((y + 1) * targetW + x) * 4 + 3] === 255) nOpaque++;
      if (nOpaque === 0) {
        out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; out[o + 3] = 0;
      } else if (nOpaque < 4 && luma(out[o], out[o + 1], out[o + 2]) < 125) {
        out[o] = INK_RGB[0]; out[o + 1] = INK_RGB[1]; out[o + 2] = INK_RGB[2];
      }
    }
  }

  return { w: targetW, h: targetH, data: out };
}

// 무손실 RGBA PNG 인코더 (의존성 0, tests/tycoon-props.test.mjs colorType=6 호환)
const CRC = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c;
}
function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let c = -1;
  for (const byte of body) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  const len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE((c ^ -1) >>> 0);
  return Buffer.concat([len, body, crc]);
}
function encodeRgbaPng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

async function main() {
  const [sheet1, sheet2] = await Promise.all([loadKeyedSheet(SRC_B), loadKeyedSheet(SRC_A)]);
  const sprites = new Map();
  for (const [name, sIdx, box, [tw, th]] of SPRITE_SPECS) {
    sprites.set(name, buildOneSprite(sIdx === 1 ? sheet1 : sheet2, box, tw, th, name));
  }

  // 아틀라스 패킹 (maxW = 512, 2px 패딩, drawW/drawH 제거 = 1:1 고정)
  const maxW = 512, pad = 2;
  let x = pad, y = pad, rowH = 0;
  const coords = {};
  const order = [...sprites.keys()].sort((a, b) => sprites.get(b).h - sprites.get(a).h || a.localeCompare(b));
  const placed = [];
  for (const name of order) {
    const sp = sprites.get(name);
    if (x + sp.w + pad > maxW) {
      x = pad;
      y += rowH + pad;
      rowH = 0;
    }
    coords[name] = { x, y, w: sp.w, h: sp.h };
    placed.push({ sp, x, y });
    x += sp.w + pad;
    if (sp.h > rowH) rowH = sp.h;
  }
  const atlasH = y + rowH + pad;
  const atlas = new Uint8ClampedArray(maxW * atlasH * 4);
  for (const { sp, x: px, y: py } of placed) {
    for (let ry = 0; ry < sp.h; ry++) {
      const srcOff = ry * sp.w * 4;
      const dstOff = ((py + ry) * maxW + px) * 4;
      atlas.set(sp.data.subarray(srcOff, srcOff + sp.w * 4), dstOff);
    }
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const pngBuf = encodeRgbaPng(maxW, atlasH, atlas);
  const version = createHash("sha256").update(pngBuf).digest("hex").slice(0, 10);
  writeFileSync(join(OUT_DIR, "pcbang-props.png"), pngBuf);
  writeFileSync(
    join(OUT_DIR, "props.json"),
    JSON.stringify({ image: "pcbang-props.png", version, width: maxW, height: atlasH, sprites: coords }, null, 2) + "\n",
    "utf8",
  );
  console.log(`Built 1:1 props atlas: ${maxW}x${atlasH}, ${order.length} sprites, ${pngBuf.length} bytes, version=${version}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
