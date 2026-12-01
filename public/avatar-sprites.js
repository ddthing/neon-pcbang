// 16×32 pastel chibi animation sheet. Wardrobe codes retain their stored meaning.
// Species: 사람, 고양이, 곰, 토끼, 쥐, 기린, 호랑이, 강아지, 다람쥐, 펭귄, 돌고래

export const AVATAR_WARDROBE = {
  skins: [
    { id: 0, name: "사람", species: "human", base: "#ffd8be", hi: "#ffefe4", shade: "#e0a587", muzzle: "#ffd8be", iris: "#593b33" },
    { id: 1, name: "고양이", species: "cat", base: "#fff4e8", hi: "#f7efe5", shade: "#dec8c2", muzzle: "#f7efe5", iris: "#4f7c6b" },
    { id: 2, name: "곰", species: "bear", base: "#d99d6a", hi: "#f0be90", shade: "#a86f44", muzzle: "#fff1de", iris: "#3d2824" },
    { id: 3, name: "토끼", species: "bunny", base: "#fff6f6", hi: "#f7efe5", shade: "#ebd0d8", muzzle: "#f7efe5", iris: "#b5526c" },
    { id: 4, name: "쥐", species: "mouse", base: "#e2dde6", hi: "#f7f5fa", shade: "#b3abbf", muzzle: "#fff7fc", iris: "#47374f" },
    { id: 5, name: "기린", species: "giraffe", base: "#f5cc62", hi: "#ffe699", shade: "#c9963a", muzzle: "#fff3d6", iris: "#593b29" },
    { id: 6, name: "호랑이", species: "tiger", base: "#f2914b", hi: "#ffb87a", shade: "#bd5d28", muzzle: "#fff4e6", iris: "#8f4722" },
    { id: 7, name: "강아지", species: "dog", base: "#e6c391", hi: "#f7e3c3", shade: "#996945", muzzle: "#fff5e4", iris: "#4a3228" },
    { id: 8, name: "다람쥐", species: "squirrel", base: "#b87a52", hi: "#d9a279", shade: "#7d4b31", muzzle: "#f7e4cd", iris: "#422b23" },
    { id: 9, name: "펭귄", species: "penguin", base: "#5b6275", hi: "#828aa0", shade: "#3f4454", muzzle: "#f7efe5", iris: "#3d2c28", beak: "#f0a95b" },
    { id: 10, name: "돌고래", species: "dolphin", base: "#89b7db", hi: "#b8daf2", shade: "#5e8ab0", muzzle: "#edf5fa", iris: "#3d2c28" },
  ],
  hairs: [
    { id: 0, name: "내추럴 숏컷" },
    { id: 1, name: "포근 단발뱅" },
    { id: 2, name: "롱 웨이브" },
    { id: 3, name: "트윈 만두머리" },
    { id: 4, name: "삐죽 숏컷" },
    { id: 5, name: "코지 비니" },
    { id: 6, name: "리본 반묶음" },
  ],
  hairColors: [
    { id: 0, name: "코코아 브라운", base: "#784f44", hi: "#a67563", sh: "#52322d" },
    { id: 1, name: "에스프레소 블랙", base: "#43323b", hi: "#6b525e", sh: "#291d24" },
    { id: 2, name: "밀크 카라멜", base: "#c97a49", hi: "#eba26e", sh: "#8f4e2b" },
    { id: 3, name: "허니 블론드", base: "#f2c663", hi: "#ffebb3", sh: "#c4933b" },
    { id: 4, name: "딸기 로즈", base: "#db6580", hi: "#f79cb3", sh: "#a13b54" },
    { id: 5, name: "말차 민트", base: "#549c79", hi: "#82c4a3", sh: "#376e53" },
  ],
  outfits: [
    { id: 0, name: "기본 멜빵", style: "overalls", body: "#549c79", hi: "#79bf9d", sub: "#376b51", accent: "#f7ede2", tie: "#e6b85c" },
    { id: 1, name: "일상 멜빵", style: "overalls_daily", body: "#6f9fd6", hi: "#97beef", sub: "#4a72a3", accent: "#fff3e4", tie: "#ef9460" },
    { id: 2, name: "캐주얼 후드", style: "hoodie", body: "#e36d86", hi: "#f59cb0", sub: "#ad475e", accent: "#fff3e6", tie: "#ffdf85" },
    { id: 3, name: "포근한 잠옷", style: "pajama", body: "#8ec7bf", hi: "#b8e3dc", sub: "#5e948c", accent: "#fff6ec", tie: "#f2a5b6" },
    { id: 4, name: "꿈나라 요정", style: "fairy", body: "#a88be0", hi: "#cbb5f5", sub: "#7558b0", accent: "#ffe999", tie: "#f7a8c8" },
    { id: 5, name: "봄·외출 피크닉", style: "picnic", body: "#f0a5b8", hi: "#ffc8d6", sub: "#bd6f85", accent: "#fff5eb", tie: "#8fc295" },
    { id: 6, name: "여름 바캉스", style: "vacation", body: "#59a7d6", hi: "#84c7ef", sub: "#3b79a3", accent: "#fff6eb", tie: "#eb7863" },
    { id: 7, name: "비 오는 날 우비", style: "raincoat", body: "#f2c84b", hi: "#ffe382", sub: "#c49424", accent: "#8d75c9", tie: "#644f9c" },
    { id: 8, name: "가을 캠핑·탐험", style: "camping", body: "#b57d52", hi: "#d49c70", sub: "#7d5131", accent: "#748c58", tie: "#d96654" },
    { id: 9, name: "겨울 방한복", style: "winter", body: "#4f729c", hi: "#7498c4", sub: "#334d6e", accent: "#f2d6b3", tie: "#e06d64" },
    { id: 10, name: "학교 교복", style: "school", body: "#434c6b", hi: "#636f96", sub: "#2d334a", accent: "#fff4eb", tie: "#c95367" },
    { id: 11, name: "꼬마 요리사", style: "chef", body: "#f7ede2", hi: "#fcf5ed", sub: "#cfc0b0", accent: "#d95b6e", tie: "#66768f" },
    { id: 12, name: "새싹 가드너", style: "gardener", body: "#74a66a", hi: "#97c78d", sub: "#4d7545", accent: "#e8c88e", tie: "#5f85ad" },
    { id: 13, name: "K-Pop 아이돌", style: "idol", body: "#8c57b8", hi: "#b482de", sub: "#5e3682", accent: "#ffdf78", tie: "#f06aa8" },
    { id: 14, name: "할로윈 축제", style: "halloween", body: "#624885", hi: "#8667ad", sub: "#3f2c59", accent: "#f08a3e", tie: "#ffd066" },
    { id: 15, name: "크리스마스", style: "christmas", body: "#cf4b58", hi: "#ed7480", sub: "#962e38", accent: "#4d9468", tie: "#fff2e0" },
  ],
  headsets: [
    { id: 0, name: "착용 안 함", color: null },
    { id: 1, name: "게이밍 헤드셋", kind: "headset", color: "#549c79", band: "#3b2c33" },
    { id: 2, name: "고양이귀 헤드폰", kind: "catphone", color: "#e86f8c", band: "#52383e", ears: true },
    { id: 3, name: "아기자기 베레모", kind: "beret", color: "#d95b6e", band: "#873342" },
    { id: 4, name: "봄날 꽃 화관", kind: "flower", color: "#f5a3ba", band: "#6aa872" },
    { id: 5, name: "수면 나이트캡", kind: "sleepcap", color: "#8ec7bf", band: "#fff2e4" },
    { id: 6, name: "꼬마 셰프 모자", kind: "chefhat", color: "#f7efe5", band: "#cfc0b0" },
    { id: 7, name: "새싹 밀짚모자", kind: "strawhat", color: "#ebd08d", band: "#74a66a" },
    { id: 8, name: "사파리 탐험모", kind: "safari", color: "#b59062", band: "#6e4e30" },
    { id: 9, name: "가을 털 비니", kind: "beanie", color: "#d67256", band: "#91412c" },
    { id: 10, name: "겨울 방한 귀마개", kind: "earmuffs", color: "#f28599", band: "#704d57" },
    { id: 11, name: "할로윈 마녀모자", kind: "witch", color: "#5f4382", band: "#eb893f" },
    { id: 12, name: "산타 모자", kind: "santa", color: "#d44a57", band: "#fff2e4" },
    { id: 13, name: "바캉스 버킷햇", kind: "bucket", color: "#e6c9a5", band: "#59a7d6" },
    { id: 14, name: "우비 후드", kind: "rainhood", color: "#f2c84b", band: "#8d75c9" },
    { id: 15, name: "아이돌 미니 왕관", kind: "crown", color: "#f5c542", band: "#bd8320", crown: true },
  ],
  accessories: [
    { id: 0, name: "없음" },
    { id: 1, name: "동글 안경" },
    { id: 2, name: "바캉스 선글라스·튜브" },
    { id: 3, name: "포근 겨울 목도리" },
    { id: 4, name: "나비넥타이·리본" },
    { id: 5, name: "피크닉 가방·카메라" },
    { id: 6, name: "모험가 배낭" },
    { id: 7, name: "K-Pop 마이크" },
    { id: 8, name: "뱀파이어 망토·호박" },
    { id: 9, name: "가을 따뜻한 텀블러" },
    { id: 10, name: "꿈나라 요정 날개" },
    { id: 11, name: "사탕 홍조 스파클" },
  ],
};

export function normalizeAvatarCode(code, fallbackColor = 0) {
  if (typeof code === "string" && /^[0-9a-f]{6}$/i.test(code)) {
    return {
      skin: parseInt(code[0], 16) % AVATAR_WARDROBE.skins.length,
      hair: parseInt(code[1], 16) % AVATAR_WARDROBE.hairs.length,
      hairColor: parseInt(code[2], 16) % AVATAR_WARDROBE.hairColors.length,
      outfit: parseInt(code[3], 16) % AVATAR_WARDROBE.outfits.length,
      headset: parseInt(code[4], 16) % AVATAR_WARDROBE.headsets.length,
      accessory: parseInt(code[5], 16) % AVATAR_WARDROBE.accessories.length,
    };
  }
  const seed = Number.isInteger(fallbackColor) ? Math.abs(fallbackColor) : 0;
  return {
    skin: seed % AVATAR_WARDROBE.skins.length,
    hair: seed % AVATAR_WARDROBE.hairs.length,
    hairColor: seed % AVATAR_WARDROBE.hairColors.length,
    outfit: seed % AVATAR_WARDROBE.outfits.length,
    headset: seed % 5 === 1 ? 1 : 0,
    accessory: 0,
  };
}

export function encodeAvatarCode(cfg) {
  return [
    (cfg.skin ?? 0) % AVATAR_WARDROBE.skins.length,
    (cfg.hair ?? 0) % AVATAR_WARDROBE.hairs.length,
    (cfg.hairColor ?? 0) % AVATAR_WARDROBE.hairColors.length,
    (cfg.outfit ?? 0) % AVATAR_WARDROBE.outfits.length,
    (cfg.headset ?? 0) % AVATAR_WARDROBE.headsets.length,
    (cfg.accessory ?? 0) % AVATAR_WARDROBE.accessories.length,
  ].map((n) => n.toString(16)).join("");
}

const WIDTH = 16;
const HEIGHT = 32;
const CELL_W = 32;
const CELL_H = 64;
const SHEET_CELL_W = 32;
const SHEET_CELL_H = 48;
const OUTLINE = "#3b2820";
const CREAM = "#f7efe5";
const PINK = "#f4c2d7";
const LAVENDER = "#c8b6e2";
const spriteCache = new Map();
const serviceActions = ["idle", "cook", "plate", "lift", "carry", "serve", "walk"];
export const BUILTIN_AVATAR_CODES = new Set(Array.from({ length: 16 }, (_, seed) =>
  encodeAvatarCode(normalizeAvatarCode(null, seed))));

let speciesSheet = null;
let speciesMetrics = null;

function analyzeSpeciesMetrics(img) {
  const cols = AVATAR_WARDROBE.skins.length;
  const rows = 4;
  const cw = SHEET_CELL_W;
  const ch = SHEET_CELL_H - 1;
  const probe = document.createElement("canvas");
  probe.width = img.width;
  probe.height = img.height;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  pctx.drawImage(img, 0, 0);
  const grid = Array.from({ length: cols }, () => new Array(rows));

  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      const { data } = pctx.getImageData(col * cw, row * SHEET_CELL_H, cw, ch);
      const opaque = new Uint8Array(cw * ch);
      const interior = new Uint8Array(cw * ch);
      const outline = new Uint8Array(cw * ch);
      const opqSpan = new Array(ch).fill(null);
      const intSpan = new Array(ch).fill(null);
      const torsoSpan = new Array(ch).fill(null);

      for (let y = 0; y < ch; y++) {
        let oMin = cw, oMax = -1, iMin = cw, iMax = -1;
        for (let x = 0; x < cw; x++) {
          const i = (y * cw + x) * 4;
          const a = data[i + 3];
          if (a < 120) continue;
          opaque[y * cw + x] = 1;
          if (x < oMin) oMin = x;
          if (x > oMax) oMax = x;
          const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (luma < 82) {
            outline[y * cw + x] = 1;
          } else {
            interior[y * cw + x] = 1;
            if (x < iMin) iMin = x;
            if (x > iMax) iMax = x;
          }
        }
        if (oMax >= oMin) opqSpan[y] = [oMin, oMax];
        if (iMax >= iMin) intSpan[y] = [iMin, iMax];
      }

      let headTopY = 12;
      for (let y = 5; y < ch; y++) {
        if (opqSpan[y] && opqSpan[y][1] - opqSpan[y][0] >= 3) { headTopY = y; break; }
      }
      let footY = 45;
      for (let y = ch - 1; y >= 24; y--) {
        if (opqSpan[y] && opqSpan[y][1] - opqSpan[y][0] >= 2) { footY = y; break; }
      }

      let cxSum = 0, cxCount = 0;
      for (let y = Math.min(ch - 10, headTopY + 6); y <= Math.min(ch - 6, headTopY + 13); y++) {
        if (intSpan[y]) {
          cxSum += (intSpan[y][0] + intSpan[y][1]) * 0.5;
          cxCount++;
        }
      }
      const centerX = cxCount ? Math.round(cxSum / cxCount) : 16;

      let crownY = headTopY;
      const minSolidSkullW = col === 10 ? 6 : 8;
      for (let y = Math.max(6, headTopY); y < ch - 14; y++) {
        if (
          opaque[y * cw + centerX] &&
          opaque[y * cw + Math.max(0, centerX - 1)] &&
          opaque[y * cw + Math.min(cw - 1, centerX + 1)]
        ) {
          let lx = centerX, rx = centerX;
          while (lx > 0 && opaque[y * cw + lx - 1]) lx--;
          while (rx < cw - 1 && opaque[y * cw + rx + 1]) rx++;
          if (rx - lx + 1 >= minSolidSkullW) { crownY = y; break; }
        }
      }

      for (let y = 0; y < ch; y++) {
        if (!intSpan[y]) continue;
        let sx = -1;
        for (let d = 0; d <= 5; d++) {
          if (centerX + d < cw && interior[y * cw + centerX + d]) { sx = centerX + d; break; }
          if (centerX - d >= 0 && interior[y * cw + centerX - d]) { sx = centerX - d; break; }
        }
        if (sx < 0) continue;
        let l = sx, r = sx;
        while (l > 0 && interior[y * cw + l - 1] && centerX - (l - 1) <= 7) l--;
        while (r < cw - 1 && interior[y * cw + r + 1] && (r + 1) - centerX <= 7) r++;
        torsoSpan[y] = [l, r];
      }

      const neckStart = Math.max(crownY + 8, row === 3 ? 31 : 28);
      const neckEnd = Math.min(footY - 5, row === 3 ? 38 : 36);
      let neckY = row === 3 ? 34 : 31;
      let bestW = 999;
      for (let y = neckStart; y <= neckEnd; y++) {
        const sp = torsoSpan[y] || intSpan[y];
        if (!sp) continue;
        const w = sp[1] - sp[0] + 1;
        if (w < bestW) { bestW = w; neckY = y; }
      }
      if (col === 10 && row !== 3) neckY = Math.min(neckY, 31);

      const eyeY = Math.min(neckY - 3, crownY + (col === 0 ? 8 : 7));
      grid[col][row] = {
        opaque, interior, outline, opqSpan, intSpan, torsoSpan,
        headTopY, crownY, neckY, footY, centerX, eyeY,
      };
    }
  }
  return grid;
}

if (typeof Image !== "undefined" && typeof document !== "undefined") {
  const sheetImg = new Image();
  sheetImg.onload = () => {
    speciesSheet = sheetImg;
    speciesMetrics = analyzeSpeciesMetrics(sheetImg);
    spriteCache.clear();
    document.dispatchEvent(new Event("cafe-avatar-sheet-ready"));
  };
  sheetImg.src = "./assets/chars/species-base-11x4.png";
}

export function isSpeciesSheetReady() {
  return Boolean(speciesSheet);
}
const head = [
  "....oooooooo....",
  "...o########o...",
  "..o##########o..",
  ".o############o.",
  "o##############o",
  "o##############o",
  "o##############o",
  "o##############o",
  "o##############o",
  ".o############o.",
  ".o############o.",
  "..o##########o..",
  "...oooooooooo...",
];

function pastel(hex, cream = .29) {
  const value = parseInt(hex.slice(1), 16);
  const rgb = [value >> 16, (value >> 8) & 255, value & 255];
  return "rgb(" + rgb.map((channel, index) => Math.round(channel * (1 - cream) + [247, 239, 229][index] * cream)).join(",") + ")";
}

function drawProceduralChibi(ctx, ox, oy, cfg, dir, action, frame) {
  const skin = AVATAR_WARDROBE.skins[cfg.skin];
  const hair = AVATAR_WARDROBE.hairColors[cfg.hairColor];
  const outfit = AVATAR_WARDROBE.outfits[cfg.outfit];
  const hat = AVATAR_WARDROBE.headsets[cfg.headset];
  const side = dir === "left" || dir === "right";
  const back = dir === "up";
  const sitting = action === "sit" || action === "eat";
  const isWalk = action === "walk" || action === "carry";
  const isSmoke = action === "smoke";
  const isCoffee = action === "coffee";
  const isCandy = action === "candy";
  const fMod = frame % 2;
  const stride = isWalk ? [0, 1, 2, 0, -1, -2][frame % 6] : 0;
  const legSpread = isWalk && side ? [0, 1, 2, 0, -1, -2][frame % 6] : 0;
  const drop = sitting ? 4 : action === "sit-transition" ? frame + 1 : 0;
  const headBob = isWalk ? (Math.abs(stride) === 2 ? -1 : 0) : (isSmoke || isCoffee || isCandy) && fMod === 1 ? 1 : 0;
  const top = 3 + drop + headBob;
  const face = pastel(skin.base, .16);
  const shadeColor = pastel(skin.shade, .16);
  const muzzleColor = pastel(skin.muzzle || CREAM, .12);
  const hairColor = pastel(hair.base);
  const clothes = pastel(outfit.body, .44);
  const accent = pastel(outfit.accent, .36);
  const point = (x, y, color) => {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
    ctx.fillStyle = color;
    ctx.fillRect(ox + (dir === "left" ? WIDTH - 1 - x : x), oy + y, 1, 1);
  };
  const block = (x, y, w, h, color) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) point(x + dx, y + dy, color);
    }
  };

  // Legs & expressive stride shoes (species-specific feet for penguin & dolphin)
  const hips = 24 + Math.floor(drop / 2);
  const leftLegX = (side ? 5 : 4) + legSpread;
  const rightLegX = (side ? 8 : 9) - legSpread;
  const shoeTone = skin.species === "penguin" ? skin.beak : skin.species === "dolphin" ? face : CREAM;
  for (const [lx, step] of [[leftLegX, stride], [rightLegX, -stride]]) {
    const lift = isWalk ? Math.max(0, step) : 0;
    const shoeY = sitting ? 28 : 29 - lift;
    block(lx, hips, 3, Math.max(1, shoeY - hips), OUTLINE);
    block(lx + 1, hips, 1, Math.max(1, shoeY - hips), skin.species === "dolphin" ? face : LAVENDER);
    block(lx, shoeY, 4, 2, OUTLINE);
    block(lx + 1, shoeY, 2, 1, shoeTone);
  }
  block(side ? 4 : 3, top + 12, side ? 8 : 10, 11 - Math.floor(drop / 2), OUTLINE);
  block(side ? 5 : 4, top + 13, side ? 6 : 8, 9 - Math.floor(drop / 2), clothes);
  if (cfg.outfit % 2 === 0) block(6, top + 15, 4, 4, accent);
  else {
    block(6, top + 14, 4, 1, accent);
    block(6, top + 18, 4, 1, accent);
  }

  // Opposite-phase arm swing when walking + expressive break poses!
  if (isSmoke || isCoffee || isCandy) {
    block(2, top + 15, 3, 6, OUTLINE);
    block(3, top + 16, 1, 3, clothes);
    point(3, top + 19, face);
    const rightArmY = top + (fMod === 0 ? (isSmoke ? 10 : 12) : (isCoffee || isCandy ? 10 : 14));
    block(11, rightArmY, 3, 5, OUTLINE);
    block(12, rightArmY + 1, 1, 2, clothes);
    point(12, rightArmY + 1, face);
    if (isSmoke) {
      if (fMod === 0) {
        block(10, top + 9, 3, 1, CREAM);
        point(13, top + 9, "#e6915c");
      } else {
        block(13, rightArmY, 3, 1, CREAM);
        point(15, rightArmY, "#e6915c");
        point(10, top + 7, CREAM);
        point(11, top + 5, LAVENDER);
        point(12, top + 3, CREAM);
        point(13, top + 1, LAVENDER);
      }
    } else if (isCoffee) {
      const cupY = fMod === 0 ? top + 12 : top + 9;
      block(11, cupY, 3, 4, OUTLINE);
      block(11, cupY + 1, 3, 2, "#a67e68");
      block(11, cupY, 3, 1, CREAM);
      point(12, cupY - 2, CREAM);
      point(13, cupY - 4, LAVENDER);
    } else if (isCandy) {
      const candY = fMod === 0 ? top + 11 : top + 9;
      block(11, candY + 2, 1, 3, CREAM);
      block(11, candY, 3, 2, PINK);
    }
  } else {
    const swing = isWalk ? Math.round(stride * 1.1) : 0;
    const sideSwingX = isWalk && side ? -stride : 0;
    const arms = side
      ? [[9 + sideSwingX, top + 15 - Math.abs(swing)]]
      : [[2, top + 15 + swing], [11, top + 15 - swing]];
    for (const [armX, baseArmY] of arms) {
      const sitBump = sitting ? frame % 2 : ["carry", "lift"].includes(action) ? 3 : ["cook", "plate", "serve"].includes(action) ? 2 + fMod : 0;
      const arm = baseArmY - sitBump;
      block(armX, arm, 3, 6, OUTLINE);
      block(armX + 1, arm + 1, 1, 3, clothes);
      point(armX + 1, arm + 4, face);
    }
  }

  head.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === ".") return;
    const fringe = back || y < 3 || (cfg.hair % 3 === 1 && y === 3 && x < 9)
      || (cfg.hair % 3 === 2 && y < 7 && (x < 4 || (!side && x > 11)));
    let fill = skin.species === "human" && fringe ? hairColor : face;
    if (skin.species === "penguin" && !back) {
      const inMask = side
        ? y >= 4 && y <= 11 && x >= 8 && x <= 14
        : y >= 5 && y <= 11 && x >= 3 && x <= 12 && !(y === 5 && x >= 7 && x <= 8);
      if (inMask) fill = muzzleColor;
    } else if (skin.species === "squirrel" && !back && y >= 8 && y <= 11 && x >= 4 && x <= 11) {
      fill = muzzleColor;
    }
    point(x, top + y, pixel === "o" ? OUTLINE : fill);
  }));

  if (cfg.skin !== 0) {
    const sp = skin.species;
    if (sp === "dog") {
      if (side) {
        block(3, top + 5, 4, 5, OUTLINE);
        block(4, top + 6, 2, 3, shadeColor);
      } else {
        for (const ex of [0, 13]) {
          block(ex, top + 4, 3, 6, OUTLINE);
          block(ex + 1, top + 5, 1, 4, shadeColor);
        }
      }
      if (side) point(2, top + 19, shadeColor);
      else if (back) block(7, top + 19, 2, 2, shadeColor);
      else point(2, top + 19, shadeColor);
    } else if (sp === "penguin") {
      if (side) {
        block(1, top + 18, 2, 2, OUTLINE);
        point(2, top + 19, shadeColor);
      } else if (back) {
        block(7, top + 20, 2, 1, shadeColor);
      }
    } else if (sp === "dolphin") {
      if (side) {
        block(13, top + 8, 3, 3, OUTLINE);
        block(13, top + 9, 2, 1, face);
        point(13, top + 10, muzzleColor);
        block(2, top + 14, 2, 3, OUTLINE);
        point(3, top + 15, shadeColor);
      } else if (back) {
        block(7, top + 14, 2, 5, OUTLINE);
        block(7, top + 15, 2, 3, shadeColor);
      }
    } else if (sp === "squirrel") {
      for (const x of [2, 11]) {
        block(x, top - 1, 3, 3, OUTLINE);
        point(x + 1, top, shadeColor);
      }
      if (side) {
        block(0, top + 11, 4, 9, OUTLINE);
        block(1, top + 12, 2, 7, face);
        point(2, top + 14, shadeColor);
      } else if (back) {
        block(5, top + 13, 5, 8, OUTLINE);
        block(6, top + 14, 3, 6, face);
        block(7, top + 15, 1, 3, shadeColor);
      } else {
        block(0, top + 14, 3, 6, OUTLINE);
        block(1, top + 15, 1, 4, face);
      }
    } else {
      const earHeight = sp === "bunny" ? 4 : 3;
      const earWidth = sp === "mouse" ? 4 : 3;
      const earXs = sp === "mouse" ? [1, 11] : [2, 11];
      for (const x of earXs) {
        block(x, top - earHeight + 1, earWidth, earHeight, OUTLINE);
        block(x + 1, top - earHeight + 2, earWidth - 2, earHeight - 1, sp === "bear" ? shadeColor : PINK);
      }
      if (sp === "giraffe") {
        point(6, top - 2, OUTLINE);
        point(9, top - 2, OUTLINE);
      }
      if (sp === "tiger" || sp === "giraffe") {
        point(6, top + 3, shadeColor);
        point(9, top + 4, shadeColor);
        if (back) {
          point(5, top + 6, shadeColor);
          point(10, top + 7, shadeColor);
        }
      }
      if (sp === "mouse" || sp === "cat") point(1, top + 18, shadeColor);
      if (sp === "bunny" && back) block(7, top + 19, 2, 2, CREAM);
    }
  } else if (cfg.hair >= 3) {
    const x = cfg.hair % 2 ? 2 : 11;
    block(x, top - 1, 3, 3, OUTLINE);
    point(x + 1, top, hairColor);
  }
  if (!back) {
    const eyes = side ? [10] : [5, 10];
    for (const x of eyes) {
      if ((isSmoke && fMod === 0) || ((isCoffee || isCandy) && fMod === 1)) {
        block(x - 1, top + 7, 2, 1, OUTLINE);
      } else {
        point(x, top + 7, OUTLINE);
      }
      point(x + (x < 8 ? -1 : 1), top + 9, PINK);
      if (cfg.accessory === 1 || cfg.accessory === 2) {
        block(x - 1, top + 6, 3, 1, OUTLINE);
        point(x - 1, top + 7, OUTLINE);
        point(x + 1, top + 7, OUTLINE);
      }
    }
    if (isSmoke && fMod === 1) {
      block(8, top + 9, 2, 1, OUTLINE);
    } else if (skin.species === "penguin") {
      block(side ? 13 : 7, top + 8, 2, 2, skin.beak);
    } else {
      point(side ? 13 : 8, top + 9, OUTLINE);
    }
  }
  if (cfg.accessory >= 3) block(5, top + 12, 6, 2, PINK);
  if (hat.color) {
    const color = pastel(hat.color, .43);
    if (cfg.headset < 3) {
      block(3, top, 10, 1, color);
      block(1, top + 4, 2, 4, color);
      if (!side) block(13, top + 4, 2, 4, color);
      if (hat.ears) {
        block(3, top - 2, 3, 2, color);
        block(10, top - 2, 3, 2, color);
      }
    } else {
      block(4, top - 1, 8, 2, OUTLINE);
      block(5, top - 1, 6, 2, color);
      block(3, top + 1, 10, 1, color);
    }
  }
}

function drawChibiFrame(ctx, ox, oy, cfg, dir, action, frame) {
  if (!speciesSheet) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // 시트 로드 전 대체 드로잉도 2x 확대(2px 믹셀) 없이 1:1 도트 크기로 중앙 정렬
    drawProceduralChibi(ctx, Math.round(ox + 8), Math.round(oy + 24), cfg, dir, action, frame);
    ctx.restore();
    return;
  }

  const skin = AVATAR_WARDROBE.skins[cfg.skin];
  const hair = AVATAR_WARDROBE.hairColors[cfg.hairColor];
  const outfit = AVATAR_WARDROBE.outfits[cfg.outfit];
  const hat = AVATAR_WARDROBE.headsets[cfg.headset];
  const side = dir === "left" || dir === "right";
  const back = dir === "up";
  const isSit = action === "sit";
  const isEat = action === "eat";
  const isSitTrans = action === "sit-transition";
  const sitting = isSit || isEat;
  const isWalk = action === "walk" || action === "carry";
  const isSmoke = action === "smoke";
  const isCoffee = action === "coffee";
  const isCandy = action === "candy";
  const fMod = frame % 2;

  const sheetCol = cfg.skin % AVATAR_WARDROBE.skins.length;
  const sheetRow = back
    ? (sitting || (isSitTrans && frame >= 1) ? 3 : 2)
    : side ? 1 : 0;

  const m = speciesMetrics?.[sheetCol]?.[sheetRow] || {
    crownY: sheetRow === 3 ? 15 : 13,
    headTopY: sheetRow === 3 ? 15 : 12,
    neckY: sheetRow === 3 ? 34 : 32,
    footY: 45,
    centerX: 16,
    eyeY: sheetRow === 3 ? 25 : 22,
    opaque: null,
    interior: null,
    outline: null,
    opqSpan: [],
    intSpan: [],
    torsoSpan: [],
  };

  const bobY = isWalk
    ? [0, -2, -3, 0, -2, -3][frame % 6]
    : (isSmoke || isCoffee || isCandy) && fMod === 1 ? 1
    : isSitTrans ? [-2, 2, back ? 1 : 3][frame % 3]
    : sitting && !back ? (isEat ? [3, 2, 3, 4][frame % 4] : [3, 4, 3, 4][frame % 4])
    : sitting && back ? [0, -1, 0, -1][frame % 4]
    : 0;
  const bobX = isWalk && side
    ? [0, 1, 2, 0, -1, -2][frame % 6]
    : isWalk ? [-1, 0, 1, 1, 0, -1][frame % 6] : 0;

  // Draw crisp extracted paper-doll base sprite (crop dangling standing legs on front/side sit poses)
  const baseX = 0;
  const baseY = 15 + bobY;
  const drawH = sitting && !back
    ? Math.min(SHEET_CELL_H - 1, Math.max(30, m.footY - 3))
    : SHEET_CELL_H - 1;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(ox, oy);
  if (dir === "left") {
    ctx.translate(CELL_W, 0);
    ctx.scale(-1, 1);
  }
  ctx.translate(bobX, 0);
  ctx.drawImage(
    speciesSheet,
    sheetCol * SHEET_CELL_W,
    sheetRow * SHEET_CELL_H,
    SHEET_CELL_W,
    drawH,
    baseX,
    baseY,
    SHEET_CELL_W,
    drawH,
  );

  // Clean helpers inside mirrored/shifted local 32x64 coordinate space
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(baseY + y), 1, 1);
  };

  const cx = m.centerX;
  const neckY = m.neckY;
  const baseMaxY = cfg.skin === 10
    ? Math.min(44, m.footY - 3, neckY + (sitting ? 7 : 9))
    : Math.min(45, m.footY - (sitting ? 1 : 2));
  const maxBodyY = sitting && !back ? Math.min(baseMaxY, m.footY - 4) : baseMaxY;
  const torsoH = Math.max(5, maxBodyY - neckY + 1);
  const waistY = neckY + Math.max(3, Math.round(torsoH * 0.56));
  const spanAt = (y) => {
    const ts = m.torsoSpan[y];
    const is = m.intSpan[y];
    const ml = ts ? ts[0] : (is ? is[0] : cx - (side ? 3 : 5));
    const mr = ts ? ts[1] : (is ? is[1] : cx + (side ? 3 : 5));
    const al = is ? Math.max(cx - 8, is[0]) : ml;
    const ar = is ? Math.min(cx + 8, is[1]) : mr;
    return [ml, mr, al, ar];
  };
  const isInt = (x, y) => {
    if (!m.interior || x < 0 || x >= 32 || y < 0 || y >= 47) return true;
    return Boolean(m.interior[y * 32 + x]);
  };
  const isOpq = (x, y) => {
    if (!m.opaque || x < 0 || x >= 32 || y < 0 || y >= 47) return false;
    return Boolean(m.opaque[y * 32 + x]);
  };

  const bodyCol = pastel(outfit.body, .18);
  const hiCol = pastel(outfit.hi || outfit.body, .15);
  const subCol = pastel(outfit.sub || OUTLINE, .15);
  const accCol = pastel(outfit.accent || CREAM, .15);
  const tieCol = pastel(outfit.tie || PINK, .15);
  const goldCol = pastel("#f2c663", .12);

  // 1. Silhouette-fitted pixel paper-doll outfit (respects outline & species tails/fins at all 4 angles)
  const st = outfit.style || "overalls";
  const isBib = st === "overalls" || st === "overalls_daily" || st === "gardener";
  const isFlaredSkirt = st === "fairy" || st === "picnic" || st === "raincoat" || st === "idol";
  for (let y = neckY; y <= maxBodyY; y++) {
    const [ml, mr, al, ar] = spanAt(y);
    const yRel = y - neckY;
    const rowL = (isFlaredSkirt && y > waistY && !sitting && !side && cfg.skin !== 10) ? Math.max(4, ml - 1) : al;
    const rowR = (isFlaredSkirt && y > waistY && !sitting && !side && cfg.skin !== 10) ? Math.min(27, mr + 1) : ar;

    for (let x = rowL; x <= rowR; x++) {
      const flaredEdge = (x < al || x > ar);
      if (flaredEdge && isOpq(x, y)) continue;
      if (!flaredEdge && !isInt(x, y)) continue;
      const inCore = x >= ml && x <= mr;
      const isArm = !inCore && !flaredEdge;
      const dx = x - cx;
      let c = null;

      if (isBib) {
        if (y <= neckY + 1) {
          c = (Math.abs(dx) === (side ? 0 : 2) && inCore) ? bodyCol : accCol;
          if (!back && st === "gardener" && dx === 0 && y === neckY) c = tieCol;
        } else if (y <= waistY) {
          if (isArm) {
            if (y <= neckY + 3) c = y === neckY + 3 ? subCol : accCol;
          } else {
            c = yRel === 2 ? hiCol : bodyCol;
            if (!back && Math.abs(dx) <= (side ? 1 : 2) && y >= neckY + 3) {
              c = (st === "gardener" && dx === 0 && y === neckY + 3) ? "#549c79" : accCol;
            }
          }
        } else if (inCore) {
          if (!side && !sitting && dx === 0 && y > waistY + 1 && y < maxBodyY) c = subCol;
          else if (y === maxBodyY) c = hiCol;
          else c = bodyCol;
        }
      } else if (st === "camping") {
        if (y <= neckY + 1) {
          c = ((x + y) % 2 === 0) ? tieCol : accCol;
        } else if (y <= waistY) {
          if (isArm) c = y === waistY ? hiCol : (((x + y) % 2 === 0) ? tieCol : bodyCol);
          else if (!back && dx === 0) c = tieCol;
          else if (y === waistY) c = dx === 0 && !back ? goldCol : subCol;
          else c = (yRel % 2 === 1 && Math.abs(dx) >= 2) ? accCol : bodyCol;
        } else if (inCore) {
          c = y === maxBodyY ? subCol : accCol;
        }
      } else if (st === "hoodie") {
        if (y <= waistY + 1) {
          if (back && y <= neckY + 2 && inCore) c = y === neckY + 2 ? OUTLINE : subCol;
          else if (!back && y <= neckY + 2 && Math.abs(dx) === 1 && inCore) c = accCol;
          else if (!back && y >= waistY - 1 && y <= waistY && Math.abs(dx) <= 2 && inCore) c = hiCol;
          else if (isArm && y === waistY + 1) c = accCol;
          else c = yRel <= 1 ? hiCol : bodyCol;
        } else if (inCore) {
          c = subCol;
        }
      } else if (st === "pajama") {
        if (y <= waistY + 1 || inCore) {
          c = (x % 2 === 0) ? bodyCol : accCol;
          if (y === neckY || (y === waistY && inCore)) c = tieCol;
          if (!back && dx === 0 && y > neckY && y < waistY && y % 2 === 1) c = tieCol;
        }
      } else if (st === "fairy") {
        if (y <= waistY) {
          if (isArm && y === waistY) continue;
          c = y === waistY ? accCol : (yRel <= 1 ? hiCol : bodyCol);
          if (!back && y === neckY + 1 && dx === 0) c = accCol;
        } else if (flaredEdge || inCore) {
          c = (y === maxBodyY - 1 || (x + y) % 3 === 0) ? hiCol : ((dx % 2 === 0) ? bodyCol : subCol);
          if (y === maxBodyY && cfg.skin !== 10) c = tieCol;
        }
      } else if (st === "picnic") {
        if (y <= waistY) {
          c = (!back && inCore && Math.abs(dx) <= 1) ? (y === neckY ? tieCol : accCol) : (yRel <= 1 ? hiCol : bodyCol);
        } else if (flaredEdge || inCore) {
          c = (y === maxBodyY) ? accCol : (dx % 2 === 0 ? subCol : bodyCol);
        }
      } else if (st === "vacation") {
        if (y <= waistY) {
          c = (yRel % 2 === 0) ? bodyCol : accCol;
          if (!back && y <= neckY + 1 && Math.abs(dx) <= 1) c = tieCol;
        } else if (inCore) {
          c = (y === maxBodyY && cfg.skin !== 10) ? subCol : tieCol;
        }
      } else if (st === "raincoat") {
        if (y <= maxBodyY - 1 && (y <= waistY || inCore || flaredEdge)) {
          if (isArm && y >= waistY - 1) c = accCol;
          else if (!back && dx === 0) c = y % 2 === 0 ? subCol : tieCol;
          else if (y === maxBodyY - 1) c = accCol;
          else c = yRel <= 1 ? hiCol : bodyCol;
        } else if (inCore) {
          c = tieCol;
        }
      } else if (st === "winter") {
        if (y <= waistY + 1) {
          if (y <= neckY + 1 && inCore) c = accCol;
          else if (!back && dx === 0) c = subCol;
          else if (y === waistY && Math.abs(dx) >= 2 && inCore) c = tieCol;
          else c = (yRel % 2 === 0) ? bodyCol : hiCol;
        } else if (inCore) {
          c = subCol;
        }
      } else if (st === "school") {
        if (y <= waistY) {
          if (!back && inCore && Math.abs(dx) <= 1 && y <= neckY + 2) {
            c = dx === 0 && y >= neckY + 1 ? tieCol : accCol;
          } else if (!back && inCore && dx === 0 && y <= waistY - 1) {
            c = tieCol;
          } else {
            c = yRel <= 1 ? hiCol : bodyCol;
          }
        } else if (inCore) {
          c = (x % 2 === 0) ? subCol : bodyCol;
        }
      } else if (st === "chef") {
        if (y <= waistY - 1) {
          c = (y === neckY && Math.abs(dx) <= 2) ? accCol : bodyCol;
          if (!back && Math.abs(dx) === 1 && y >= neckY + 1 && y % 2 === 1) c = subCol;
        } else if (inCore) {
          c = (y === waistY - 1) ? subCol : ((x % 2 === 0) ? tieCol : hiCol);
        }
      } else if (st === "idol") {
        if (y <= waistY) {
          if (y === waistY && inCore) c = tieCol;
          else if (y === neckY || (!back && Math.abs(dx) === 2 && inCore)) c = accCol;
          else c = (yRel <= 1 ? hiCol : bodyCol);
        } else if (flaredEdge || inCore) {
          c = (x + y) % 2 === 0 ? subCol : bodyCol;
          if (y === maxBodyY) c = accCol;
        }
      } else if (st === "halloween") {
        if (y <= waistY + 1) {
          if (y === waistY && inCore) c = accCol;
          else if (!back && inCore && y >= neckY + 2 && y <= waistY - 1 && Math.abs(dx) <= 1) c = accCol;
          else c = yRel <= 1 ? hiCol : bodyCol;
        } else if (inCore) {
          c = subCol;
        }
      } else if (st === "christmas") {
        if (y <= waistY + 1) {
          if ((y <= neckY + 1 || y === waistY + 1) && inCore) c = tieCol;
          else if (y === waistY && inCore) c = (!back && Math.abs(dx) <= 1) ? goldCol : accCol;
          else c = yRel <= 2 ? hiCol : bodyCol;
        } else if (inCore) {
          c = subCol;
        }
      }

      if (c) px(x, y, c);
    }
  }

  // 1b. Tucked seated knees/paws + lively 4-frame typing / gaming / eating pose motion
  if (sitting || (isSitTrans && frame >= 1)) {
    const tuckY = Math.min(43, m.footY - 5);
    const shoeCol = pastel(outfit.sub || OUTLINE, .08);
    if (!back) {
      if (side) {
        rect(cx + 2, baseY + tuckY, 4, 2, OUTLINE);
        rect(cx + 3, baseY + tuckY, 2, 1, shoeCol);
      } else {
        rect(cx - 5, baseY + tuckY, 3, 2, OUTLINE);
        rect(cx + 2, baseY + tuckY, 3, 2, OUTLINE);
        px(cx - 4, tuckY + 1, shoeCol);
        px(cx + 3, tuckY + 1, shoeCol);
      }
      if (isSit) {
        const pawCol = skin.species === "human" ? pastel(skin.base, .06) : pastel(skin.hi || skin.base, .08);
        if (side) {
          const push = frame % 2 === 0 ? 1 : 0;
          rect(cx + 3 + push, baseY + waistY - 1, 3, 2, OUTLINE);
          px(cx + 4 + push, waistY - 1, pawCol);
        } else {
          const lTap = frame % 2 === 0 ? -1 : 0;
          const rTap = frame % 2 === 1 ? -1 : 0;
          rect(cx - 6, baseY + waistY + lTap, 2, 2, OUTLINE);
          px(cx - 5, waistY + lTap, pawCol);
          rect(cx + 4, baseY + waistY + rTap, 2, 2, OUTLINE);
          px(cx + 4, waistY + rTap, pawCol);
        }
      } else if (isEat && frame % 2 === 1) {
        rect(cx + 3, baseY + m.eyeY + 2, 3, 3, OUTLINE);
        px(cx + 4, m.eyeY + 3, PINK);
      }
    } else if (isSit) {
      const [nml, nmr] = [cx - 5, cx + 5];
      if (frame % 2 === 0) {
        px(nml, neckY + 2, bodyCol);
        px(nmr, neckY + 3, subCol);
      } else {
        px(nml, neckY + 3, subCol);
        px(nmr, neckY + 2, hiCol);
        px(nmr + 1, neckY + 2, OUTLINE);
      }
    }
  }

  // 2. Human subtle hair color & top style accents (animals keep sheet head/ears untouched!)
  const headTop = m.crownY;
  if (cfg.skin === 0) {
    const hColor = pastel(hair.base, .12);
    const hShade = pastel(hair.sh || hair.base, .12);
    if (cfg.hair === 1 || cfg.hair === 2) {
      rect(cx - 10, baseY + headTop + 2, 3, 12, OUTLINE);
      rect(cx - 9, baseY + headTop + 3, 2, 10, hColor);
      if (!side) {
        rect(cx + 7, baseY + headTop + 2, 3, 12, OUTLINE);
        rect(cx + 7, baseY + headTop + 3, 2, 10, hColor);
      }
    } else if (cfg.hair === 3) {
      rect(cx - 10, baseY + Math.max(2, headTop - 4), 5, 5, OUTLINE);
      rect(cx - 9, baseY + Math.max(3, headTop - 3), 3, 3, hColor);
      if (!side) {
        rect(cx + 5, baseY + Math.max(2, headTop - 4), 5, 5, OUTLINE);
        rect(cx + 6, baseY + Math.max(3, headTop - 3), 3, 3, hColor);
      }
    } else if (cfg.hair === 5 && cfg.headset === 0) {
      rect(cx - 9, baseY + Math.max(2, headTop - 3), 18, 6, OUTLINE);
      rect(cx - 8, baseY + Math.max(3, headTop - 2), 16, 4, hColor);
      rect(cx - 9, baseY + headTop + 1, 18, 2, hShade);
    } else if (cfg.hair === 6 && !side) {
      rect(cx + 5, baseY + headTop, 5, 3, OUTLINE);
      rect(cx + 6, baseY + headTop + 1, 3, 1, PINK);
    }
  }

  // 3. Fitted Accessories (0..11) across eyes, neck, waist & back
  const eyeY = baseY + m.eyeY;
  const [nml, nmr] = spanAt(neckY);
  const [wml, wmr] = spanAt(Math.min(maxBodyY, waistY));
  if (!back && (cfg.accessory === 1 || cfg.accessory === 2)) {
    const isSun = cfg.accessory === 2;
    const glCol = isSun ? "#3d2c36" : OUTLINE;
    const lensCol = isSun ? "#4f3a47" : CREAM;
    if (side) {
      rect(cx + 1, eyeY - 1, 6, 4, glCol);
      rect(cx + 2, eyeY, 4, 2, lensCol);
    } else {
      rect(cx - 7, eyeY - 1, 5, 4, glCol);
      rect(cx + 2, eyeY - 1, 5, 4, glCol);
      rect(cx - 2, eyeY, 4, 1, glCol);
      rect(cx - 6, eyeY, 3, 2, lensCol);
      rect(cx + 3, eyeY, 3, 2, lensCol);
      if (isSun) {
        px(cx - 5, m.eyeY, CREAM);
        px(cx + 4, m.eyeY, CREAM);
      }
    }
  }
  if (cfg.accessory === 2 && cfg.skin !== 10) {
    // Inflatable summer swim tube hugging waist in all 4 views
    const tL = Math.max(2, wml - 2);
    const tR = Math.min(29, wmr + 2);
    const tW = tR - tL + 1;
    rect(tL, baseY + waistY - 1, tW, 4, OUTLINE);
    for (let x = tL + 1; x <= tR - 1; x++) {
      const stripe = (x - tL) % 3 === 0 ? CREAM : "#eb6b7b";
      px(x, waistY, stripe);
      px(x, waistY + 1, (x - tL) % 3 === 0 ? "#d9c2b8" : "#c74859");
    }
  } else if (cfg.accessory === 3) {
    // Cozy knit scarf wrapping neck with trailing end
    const sL = Math.max(4, nml - 1);
    const sR = Math.min(27, nmr + 1);
    rect(sL, baseY + neckY - 1, sR - sL + 1, 3, OUTLINE);
    rect(sL + 1, baseY + neckY, sR - sL - 1, 1, "#e86f84");
    const tailX = side ? sL + 1 : cx + 1;
    rect(tailX, baseY + neckY + 2, 3, 4, OUTLINE);
    rect(tailX + 1, baseY + neckY + 2, 1, 3, "#e86f84");
  } else if (cfg.accessory === 4 && !back) {
    // Classic bow / school ribbon
    const bowY = baseY + neckY - 1;
    rect(cx - 3, bowY, 7, 3, OUTLINE);
    rect(cx - 2, bowY + 1, 2, 1, "#d95b6e");
    rect(cx + 1, bowY + 1, 2, 1, "#d95b6e");
    rect(cx, bowY + 1, 1, 1, CREAM);
  } else if (cfg.accessory === 5) {
    // Crossbody picnic bag & mini camera
    if (!back) {
      for (let i = 0; i <= 4; i++) {
        const sx = Math.min(wmr, Math.max(nml, nml + i));
        if (isInt(sx, neckY + i)) px(sx, neckY + i, "#8f6142");
      }
      rect(wmr - 1, baseY + waistY, 4, 4, OUTLINE);
      rect(wmr, baseY + waistY + 1, 2, 2, "#ebd08d");
      rect(cx - 2, baseY + neckY + 2, 4, 3, OUTLINE);
      rect(cx - 1, baseY + neckY + 3, 2, 1, "#a69ca8");
    } else {
      rect(nml + 1, baseY + neckY + 1, nmr - nml - 1, 4, "#8f6142");
      rect(wmr - 2, baseY + waistY, 4, 4, OUTLINE);
      rect(wmr - 1, baseY + waistY + 1, 2, 2, "#ebd08d");
    }
  } else if (cfg.accessory === 6) {
    // Explorer backpack hugging back on side/back views, straps on front
    if (back) {
      const bL = Math.max(6, nml);
      const bW = Math.max(6, nmr - nml + 1);
      rect(bL, baseY + neckY + 1, bW, 7, OUTLINE);
      rect(bL + 1, baseY + neckY + 2, bW - 2, 5, "#b58555");
      rect(bL + 1, baseY + neckY + 2, bW - 2, 2, "#d4a574");
      rect(cx - 1, baseY + neckY + 4, 2, 1, goldCol);
    } else if (side) {
      rect(nml - 4, baseY + neckY + 1, 4, 7, OUTLINE);
      rect(nml - 3, baseY + neckY + 2, 2, 5, "#b58555");
    } else {
      px(nml + 1, neckY + 1, "#8f6142");
      px(nml + 1, neckY + 2, "#8f6142");
      px(nmr - 1, neckY + 1, "#8f6142");
      px(nmr - 1, neckY + 2, "#8f6142");
    }
  } else if (cfg.accessory === 7) {
    // K-Pop mic
    if (!back) {
      const mx = side ? cx + 3 : wmr + 2;
      rect(mx, baseY + neckY + 1, 2, 4, OUTLINE);
      rect(mx, baseY + neckY, 3, 3, OUTLINE);
      px(mx + 1, neckY + 1, LAVENDER);
    }
  } else if (cfg.accessory === 8) {
    // Vampire cape behind torso + glowing pumpkin badge
    const cL = Math.max(3, wml - 2);
    const cR = Math.min(28, wmr + 2);
    for (let y = neckY; y <= Math.min(44, maxBodyY); y++) {
      for (let x = cL; x <= cR; x++) {
        if (back ? (isInt(x, y) || !isOpq(x, y)) : !isOpq(x, y)) {
          const edge = x === cL || x === cR || y === maxBodyY;
          px(x, y, edge ? OUTLINE : (x === cL + 1 || x === cR - 1 ? "#8c3852" : "#593b6e"));
        }
      }
    }
    if (!back) {
      rect(cx - 2, baseY + neckY, 4, 3, OUTLINE);
      rect(cx - 1, baseY + neckY + 1, 2, 1, "#f08a3e");
    }
  } else if (cfg.accessory === 9 && !back) {
    // Autumn warm coffee tumbler held at side
    const tx = side ? cx + 4 : wmr + 1;
    rect(tx, baseY + waistY - 1, 4, 5, OUTLINE);
    rect(tx + 1, baseY + waistY, 2, 3, "#a67554");
    rect(tx + 1, baseY + waistY - 1, 2, 1, CREAM);
    px(tx + 1, waistY - 3, CREAM);
  } else if (cfg.accessory === 10) {
    // Shimmering translucent fairy wings behind shoulders
    for (let y = neckY + 1; y <= neckY + 6; y++) {
      const span = y <= neckY + 3 ? 4 : 3;
      for (let d = 1; d <= span; d++) {
        const edge = d === span || y === neckY + 1 || y === neckY + 6;
        const wingC = edge ? "#9e86cc" : (y % 2 === 0 ? "#f2e6ff" : "#d9e8ff");
        if (!isOpq(nml - d, y) || back) px(nml - d, y, wingC);
        if (!side && (!isOpq(nmr + d, y) || back)) px(nmr + d, y, wingC);
      }
    }
  } else if (cfg.accessory === 11 && !back) {
    // Sweet blush & pastel sparkles
    px(cx - (side ? 0 : 4), m.eyeY + 2, "#f08ea8");
    if (!side) px(cx + 4, m.eyeY + 2, "#f08ea8");
    px(cx - 9, headTop - 1, goldCol);
    px(cx + 9, neckY - 2, PINK);
  }

  // 4. Silhouette-anchored Hats & Headsets (0..15) centered on skull (cx, crownY)
  if (hat.color) {
    const hCol = pastel(hat.color, .22);
    const hBand = pastel(hat.band || OUTLINE, .15);
    const k = hat.kind || "beret";
    const isFittedHat = ["beret", "flower", "sleepcap", "strawhat", "safari", "bucket", "beanie", "witch", "santa", "rainhood"].includes(k);
    const hY = Math.max(2, baseY + headTop + (isFittedHat ? 1 : 0));
    const hatCellY = Math.round(hY - baseY);
    const earY = Math.max(hY + 5, eyeY - 1);
    const hSpan = m.opqSpan[Math.min(46, headTop + 6)] || [cx - 7, cx + 7];
    const hL = hSpan[0];
    const hR = hSpan[1];

    if (k === "headset" || k === "catphone") {
      rect(cx - 8, hY, 16, 2, hBand);
      rect(cx - 7, hY, 14, 1, hCol);
      if (side) {
        rect(cx - 3, earY, 5, 7, OUTLINE);
        rect(cx - 2, earY + 1, 3, 5, hCol);
      } else {
        rect(Math.max(1, hL - 2), earY, 3, 7, OUTLINE);
        rect(Math.max(2, hL - 1), earY + 1, 2, 5, hCol);
        rect(Math.min(28, hR), earY, 3, 7, OUTLINE);
        rect(Math.min(28, hR), earY + 1, 2, 5, hCol);
      }
      if (k === "catphone") {
        rect(cx - 8, Math.max(0, hY - 4), 5, 4, OUTLINE);
        rect(cx - 7, Math.max(1, hY - 3), 3, 3, hCol);
        rect(cx + 3, Math.max(0, hY - 4), 5, 4, OUTLINE);
        rect(cx + 4, Math.max(1, hY - 3), 3, 3, hCol);
      }
    } else if (k === "crown") {
      rect(cx - 5, Math.max(0, hY - 4), 10, 4, OUTLINE);
      rect(cx - 4, Math.max(1, hY - 3), 8, 2, hCol);
      rect(cx - 4, Math.max(0, hY - 5), 2, 2, hCol);
      rect(cx - 1, Math.max(0, hY - 5), 2, 2, hCol);
      rect(cx + 2, Math.max(0, hY - 5), 2, 2, hCol);
      rect(cx - 1, Math.max(1, hY - 3), 2, 1, PINK);
    } else if (k === "beret") {
      rect(cx - 6, Math.max(0, hY - 4), 12, 4, OUTLINE);
      rect(cx - 5, Math.max(1, hY - 3), 10, 3, hCol);
      rect(cx - 1, Math.max(0, hY - 5), 2, 1, hBand);
      rect(cx - 7, hY, 14, 1, hBand);
    } else if (k === "flower") {
      rect(cx - 7, hY - 1, 14, 3, hBand);
      rect(cx - 6, hY - 2, 3, 3, hCol);
      rect(cx - 1, hY - 2, 3, 3, CREAM);
      rect(cx + 4, hY - 2, 3, 3, goldCol);
      px(cx - 5, hatCellY - 1, goldCol);
      px(cx, hatCellY - 1, PINK);
    } else if (k === "sleepcap") {
      rect(cx - 6, Math.max(0, hY - 4), 11, 5, OUTLINE);
      rect(cx - 5, Math.max(1, hY - 3), 9, 3, hCol);
      rect(cx - 7, hY, 13, 2, hBand);
      rect(cx + 5, Math.max(1, hY - 2), 3, 3, OUTLINE);
      rect(cx + 6, Math.max(1, hY - 1), 2, 2, hBand);
    } else if (k === "chefhat") {
      rect(cx - 6, Math.max(0, hY - 6), 12, 6, OUTLINE);
      rect(cx - 5, Math.max(1, hY - 5), 10, 4, hCol);
      px(cx - 2, hatCellY - 4, hBand);
      px(cx + 2, hatCellY - 4, hBand);
      rect(cx - 5, hY - 1, 10, 2, hBand);
    } else if (k === "strawhat" || k === "safari" || k === "bucket") {
      rect(cx - 5, Math.max(0, hY - 4), 10, 4, OUTLINE);
      rect(cx - 4, Math.max(1, hY - 3), 8, 3, hCol);
      rect(cx - 8, hY, 16, 2, OUTLINE);
      rect(cx - 7, hY, 14, 1, hCol);
      rect(cx - 5, hY - 1, 10, 1, hBand);
      if (k === "strawhat") {
        px(cx, hatCellY - 5, hBand);
        px(cx - 1, hatCellY - 6, hBand);
        px(cx + 1, hatCellY - 6, hBand);
      }
    } else if (k === "beanie") {
      rect(cx - 7, Math.max(0, hY - 4), 14, 5, OUTLINE);
      rect(cx - 6, Math.max(1, hY - 3), 12, 3, hCol);
      rect(cx - 7, hY, 14, 2, hBand);
      rect(cx - 2, Math.max(0, hY - 6), 4, 2, OUTLINE);
      rect(cx - 1, Math.max(0, hY - 5), 2, 1, CREAM);
    } else if (k === "earmuffs") {
      rect(cx - 7, hY - 1, 14, 2, hBand);
      if (side) {
        rect(cx - 3, earY, 5, 5, OUTLINE);
        rect(cx - 2, earY + 1, 3, 3, hCol);
      } else {
        rect(Math.max(1, hL - 2), earY, 4, 5, OUTLINE);
        rect(Math.max(2, hL - 1), earY + 1, 2, 3, hCol);
        rect(Math.min(27, hR - 1), earY, 4, 5, OUTLINE);
        rect(Math.min(27, hR), earY + 1, 2, 3, hCol);
      }
    } else if (k === "witch") {
      rect(cx - 8, hY, 16, 2, OUTLINE);
      rect(cx - 7, hY, 14, 1, hCol);
      rect(cx - 5, Math.max(0, hY - 3), 10, 3, OUTLINE);
      rect(cx - 4, Math.max(1, hY - 2), 8, 2, hCol);
      rect(cx - 3, Math.max(0, hY - 6), 6, 3, OUTLINE);
      rect(cx - 2, Math.max(0, hY - 5), 4, 2, hCol);
      rect(cx - 4, hY - 1, 8, 1, hBand);
    } else if (k === "santa") {
      rect(cx - 5, Math.max(0, hY - 4), 9, 4, OUTLINE);
      rect(cx - 4, Math.max(1, hY - 3), 7, 3, hCol);
      rect(cx - 6, hY - 1, 12, 3, OUTLINE);
      rect(cx - 5, hY, 10, 1, hBand);
      rect(cx + 4, Math.max(0, hY - 3), 3, 3, OUTLINE);
      rect(cx + 5, Math.max(1, hY - 2), 2, 1, hBand);
    } else if (k === "rainhood") {
      rect(cx - 8, Math.max(0, hY - 3), 16, 4, OUTLINE);
      rect(cx - 7, Math.max(1, hY - 2), 14, 3, hCol);
      rect(cx - 7, hY, 14, 1, hBand);
      if (!side || back) {
        rect(Math.max(2, hL - 1), hY + 1, 2, 8, hCol);
        if (!side) rect(Math.min(28, hR), hY + 1, 2, 8, hCol);
      }
    }
  }

  // 5. Smoking / Coffee / Candy Props (clearly animated in 2 frames!)
  if (isSmoke || isCoffee || isCandy) {
    if (isSmoke) {
      const cigY = fMod === 0 ? eyeY + 3 : baseY + neckY + 2;
      const cigX = fMod === 0 ? cx + 4 : cx + 6;
      rect(cigX, cigY, 5, 2, OUTLINE);
      rect(cigX + 1, cigY, 3, 1, CREAM);
      rect(cigX + 4, cigY, 2, 2, "#e6915c");
      if (fMod === 1) {
        rect(cx + 6, eyeY - 2, 2, 2, CREAM);
        rect(cx + 8, eyeY - 6, 2, 2, LAVENDER);
        rect(cx + 9, eyeY - 10, 2, 2, CREAM);
        rect(cx + 11, eyeY - 13, 2, 2, LAVENDER);
      }
    } else if (isCoffee) {
      const cupY = fMod === 0 ? baseY + neckY - 1 : eyeY + 3;
      rect(cx + 5, cupY, 5, 6, OUTLINE);
      rect(cx + 6, cupY + 1, 3, 4, "#a67e68");
      rect(cx + 6, cupY, 3, 1, CREAM);
      rect(cx + 7, cupY - 3, 2, 2, CREAM);
    } else if (isCandy) {
      const candY = fMod === 0 ? baseY + neckY - 1 : eyeY + 3;
      rect(cx + 7, candY + 3, 1, 5, CREAM);
      rect(cx + 5, candY, 5, 4, OUTLINE);
      rect(cx + 6, candY + 1, 3, 2, PINK);
    }
  }

  ctx.restore();
}

export function drawAvatarSheet(canvas, avatarCode) {
  const cfg = normalizeAvatarCode(avatarCode);
  canvas.width = CELL_W * 7;
  canvas.height = CELL_H * 13;
  const ctx = canvas.getContext("2d");
  const draw = (col, row, dir, action, frame) => drawChibiFrame(ctx, col * CELL_W, row * CELL_H, cfg, dir, action, frame);

  ["down", "up", "right", "left"].forEach((dir, row) => {
    draw(0, row, dir, "idle", 0);
    for (let frame = 0; frame < 6; frame++) draw(frame + 1, row, dir, "walk", frame);
  });
  ["up", "right", "left"].forEach((dir, index) => {
    for (let frame = 0; frame < 4; frame++) {
      draw(frame, index + 4, dir, "sit", frame);
      draw(frame, index + 8, dir, "eat", frame);
    }
    for (let frame = 0; frame < 3; frame++) draw(frame + 4, index + 4, dir, "sit-transition", frame);
  });
  ["coffee", "candy", "smoke"].forEach((action, index) => {
    for (let frame = 0; frame < 2; frame++) draw(2 * index + frame, 7, "down", action, frame);
  });
  for (let frame = 0; frame < 4; frame++) {
    draw(frame, 11, "down", "sit", frame);
    draw(frame, 12, "down", "eat", frame);
  }
  for (let frame = 0; frame < 3; frame++) draw(frame + 4, 11, "down", "sit-transition", frame);
}

/**
 * Native 1:1 16x24 Stardew-scale pixel chibi frame (body width 12-14px, feet on y=23, crisp 1px #3B2820 outline).
 * Zero drawImage scaling / zero mixels — used directly by tycoon-renderer.js!
 */
export const TYCOON_CHAR_W = 16;
export const TYCOON_CHAR_H = 24;

function drawChibi16x24(ctx, ox, oy, cfg, dir, action, frame) {
  const skin = AVATAR_WARDROBE.skins[cfg.skin];
  const hair = AVATAR_WARDROBE.hairColors[cfg.hairColor];
  const outfit = AVATAR_WARDROBE.outfits[cfg.outfit];
  const hat = AVATAR_WARDROBE.headsets[cfg.headset];
  const side = dir === "left" || dir === "right";
  const back = dir === "up";
  const sitting = action === "sit" || action === "eat";
  const isWalk = action === "walk";
  const stride = isWalk ? [0, 1, 1, 0, -1, -1][frame % 6] : 0;
  const bobY = isWalk ? (frame % 3 === 1 ? -1 : 0) : sitting ? 2 : 0;

  const face = skin.base;
  const faceHi = skin.hi;
  const faceSh = skin.shade;
  const muzzle = skin.muzzle || CREAM;
  const clothes = outfit.body;
  const clothesHi = outfit.hi;
  const clothesSh = outfit.sub;
  const accent = outfit.accent;
  const hairCol = hair.base;
  const hairHi = hair.hi;

  const p = (x, y, col) => {
    const rx = dir === "left" ? (TYCOON_CHAR_W - 1 - x) : x;
    if (rx < 0 || rx >= TYCOON_CHAR_W || y < 0 || y >= TYCOON_CHAR_H) return;
    ctx.fillStyle = col;
    ctx.fillRect(ox + rx, oy + y, 1, 1);
  };
  const rect = (x, y, w, h, col) => {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) p(x + dx, y + dy, col);
  };
  const box = (x, y, w, h, fill, border = OUTLINE) => {
    rect(x, y, w, h, border);
    if (w > 2 && h > 2) rect(x + 1, y + 1, w - 2, h - 2, fill);
  };

  // 1. Legs & Shoes (feet anchored solidly on y = 23 when standing!)
  if (!sitting) {
    const leftLift = stride > 0 ? 1 : 0;
    const rightLift = stride < 0 ? 1 : 0;
    const lx = side ? 5 : 4;
    const rx = side ? 8 : 9;
    const ly = 20 - leftLift;
    const ry = 20 - rightLift;
    box(lx, ly, 3, 24 - ly, clothesSh);
    p(lx + 1, 22 - leftLift, CREAM);
    box(rx, ry, 3, 24 - ry, clothesSh);
    p(rx + 1, 22 - rightLift, CREAM);
  } else {
    // Seated feet tucked slightly higher
    box(4, 21, 3, 3, clothesSh);
    box(9, 21, 3, 3, clothesSh);
  }

  // 2. Torso / Outfit (width 10-12px including outline, centered x=2..13)
  const bodyY = 14 + bobY;
  const bw = side ? 8 : 10;
  const bx = side ? 4 : 3;
  box(bx, bodyY, bw, 7, clothes);
  rect(bx + 1, bodyY + 1, bw - 2, 1, clothesHi);
  rect(bx + 1, bodyY + 5, bw - 2, 1, clothesSh);
  if (!back) {
    rect(side ? 6 : 6, bodyY + 2, side ? 3 : 4, 2, accent);
    p(7, bodyY + 1, outfit.tie || GOLD_ACCENT);
  }
  // Arms (1px swing when walking)
  const armL = bodyY + 1 + (stride > 0 ? 1 : 0);
  const armR = bodyY + 1 + (stride < 0 ? 1 : 0);
  if (!side) {
    box(2, armL, 2, 5, clothesSh);
    p(2, armL + 3, face);
    box(12, armR, 2, 5, clothesSh);
    p(13, armR + 3, face);
  } else {
    box(6, bodyY + 2, 3, 4, clothesHi);
    p(7, bodyY + 4, face);
  }

  // 3. Species Ears / Crown Silhouette (behind or atop head)
  const hy = 4 + bobY;
  const sp = skin.species;
  if (sp === "bunny") {
    box(4, hy - 3, 3, 5, face);
    p(5, hy - 2, PINK);
    box(9, hy - 3, 3, 5, face);
    p(10, hy - 2, PINK);
  } else if (sp === "cat" || sp === "tiger" || sp === "squirrel") {
    box(3, hy - 2, 3, 4, face);
    p(4, hy - 1, PINK);
    box(10, hy - 2, 3, 4, face);
    p(11, hy - 1, PINK);
  } else if (sp === "bear" || sp === "mouse") {
    box(2, hy - 1, 4, 4, face);
    p(3, hy, faceSh);
    box(10, hy - 1, 4, 4, face);
    p(12, hy, faceSh);
  } else if (sp === "dog") {
    box(2, hy + 2, 3, 6, faceSh);
    box(11, hy + 2, 3, 6, faceSh);
  } else if (sp === "giraffe") {
    rect(5, hy - 2, 1, 3, OUTLINE);
    p(5, hy - 2, faceSh);
    rect(10, hy - 2, 1, 3, OUTLINE);
    p(10, hy - 2, faceSh);
  }

  // 4. Head (width 12px x=2..13, height 10px y=hy..hy+9, rounded 1px corners)
  rect(3, hy, 10, 1, OUTLINE);
  rect(2, hy + 1, 12, 8, OUTLINE);
  rect(3, hy + 9, 10, 1, OUTLINE);
  rect(3, hy + 1, 10, 8, face);
  rect(4, hy + 2, 8, 2, faceHi);
  rect(3, hy + 8, 10, 1, faceSh);

  // 5. Hair / Species Markings
  if (sp === "human" || cfg.hair > 0) {
    if (back) {
      rect(3, hy + 1, 10, 7, hairCol);
      rect(4, hy + 2, 8, 2, hairHi);
    } else if (sp === "human") {
      rect(3, hy + 1, 10, 3, hairCol);
      rect(4, hy + 1, 6, 1, hairHi);
      p(3, hy + 4, hairCol);
      p(12, hy + 4, hairCol);
      if (cfg.hair === 2 || cfg.hair === 6) {
        rect(2, hy + 4, 2, 5, hairCol);
        rect(12, hy + 4, 2, 5, hairCol);
      } else if (cfg.hair === 3) {
        box(1, hy - 1, 3, 3, hairCol);
        box(12, hy - 1, 3, 3, hairCol);
      }
    } else if (sp === "tiger") {
      p(6, hy + 2, OUTLINE);
      p(8, hy + 2, OUTLINE);
      p(9, hy + 2, OUTLINE);
    } else if (sp === "penguin") {
      rect(4, hy + 4, 8, 5, CREAM);
    } else if (sp === "dolphin") {
      rect(4, hy + 6, 8, 3, CREAM);
    }
  }

  // 6. Crisp 1px Eyes, Cheeks & Snout/Beak (front & side)
  if (!back) {
    const ey = hy + 5;
    if (!side) {
      p(5, ey, OUTLINE);
      p(10, ey, OUTLINE);
      p(4, ey + 1, PINK);
      p(11, ey + 1, PINK);
      if (sp === "penguin") {
        rect(7, ey + 1, 2, 2, skin.beak || "#f0a95b");
      } else if (sp !== "human") {
        rect(6, ey + 1, 4, 2, muzzle);
        p(7, ey + 1, OUTLINE);
      }
    } else {
      p(9, ey, OUTLINE);
      p(8, ey + 1, PINK);
      if (sp === "penguin") rect(10, ey + 1, 2, 1, skin.beak || "#f0a95b");
    }
  }

  // 7. Hat / Headset (crisp 1px accent)
  if (hat && hat.color) {
    if (hat.kind === "headset" || hat.kind === "catphone") {
      rect(4, hy - 1, 8, 1, hat.band || OUTLINE);
      rect(2, hy + 4, 2, 3, hat.color);
      rect(12, hy + 4, 2, 3, hat.color);
    } else if (hat.crown) {
      rect(5, hy - 2, 6, 2, hat.color);
      p(5, hy - 3, hat.color);
      p(8, hy - 3, hat.color);
      p(10, hy - 3, hat.color);
    } else {
      box(3, hy - 2, 10, 4, hat.color);
      rect(4, hy - 1, 8, 1, hat.band || CREAM);
    }
  }

  // 8. Accessory (glasses / scarf)
  if (!back && cfg.accessory === 1) {
    p(4, hy + 5, OUTLINE);
    p(6, hy + 5, OUTLINE);
    p(9, hy + 5, OUTLINE);
    p(11, hy + 5, OUTLINE);
    rect(7, hy + 5, 2, 1, OUTLINE);
  } else if (cfg.accessory === 3) {
    rect(4, bodyY, 8, 2, PINK);
  }
}

const GOLD_ACCENT = "#ffd166";

export function drawAvatarSheet16x24(canvas, avatarCode) {
  const cfg = normalizeAvatarCode(avatarCode);
  canvas.width = TYCOON_CHAR_W * 7;
  canvas.height = TYCOON_CHAR_H * 13;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const draw = (col, row, dir, action, frame) => drawChibi16x24(ctx, col * TYCOON_CHAR_W, row * TYCOON_CHAR_H, cfg, dir, action, frame);

  ["down", "up", "right", "left"].forEach((dir, row) => {
    draw(0, row, dir, "idle", 0);
    for (let frame = 0; frame < 6; frame++) draw(frame + 1, row, dir, "walk", frame);
  });
  ["up", "right", "left"].forEach((dir, index) => {
    for (let frame = 0; frame < 4; frame++) {
      draw(frame, index + 4, dir, "sit", frame);
      draw(frame, index + 8, dir, "eat", frame);
    }
    for (let frame = 0; frame < 3; frame++) draw(frame + 4, index + 4, dir, "sit-transition", frame);
  });
  ["coffee", "candy", "smoke"].forEach((action, index) => {
    for (let frame = 0; frame < 2; frame++) draw(2 * index + frame, 7, "down", action, frame);
  });
  for (let frame = 0; frame < 4; frame++) {
    draw(frame, 11, "down", "sit", frame);
    draw(frame, 12, "down", "eat", frame);
  }
  for (let frame = 0; frame < 3; frame++) draw(frame + 4, 11, "down", "sit-transition", frame);
}

export function getAvatarSheetUrl(avatarCode, fallbackColor = 0) {
  const key = encodeAvatarCode(normalizeAvatarCode(avatarCode, fallbackColor));
  if (!spriteCache.has(key)) {
    const canvas = document.createElement("canvas");
    drawAvatarSheet(canvas, key);
    spriteCache.set(key, canvas.toDataURL("image/png"));
  }
  return spriteCache.get(key);
}

export function drawClerkSheet(canvas) {
  canvas.width = CELL_W * 4;
  canvas.height = CELL_H * serviceActions.length;
  const ctx = canvas.getContext("2d");
  const clerk = normalizeAvatarCode("100040");
  serviceActions.forEach((pose, row) => {
    for (let frame = 0; frame < 4; frame++) {
      drawChibiFrame(ctx, frame * CELL_W, row * CELL_H, clerk, pose === "idle" ? "down" : "left", pose, frame);
    }
  });
}

export function createClerkSprite(action = "idle") {
  const sprite = document.createElement("span");
  sprite.className = "cafe-clerk-sprite";
  sprite.setAttribute("aria-hidden", "true");
  sprite.style.setProperty("--clerk-art", 'url("./assets/chars/clerk.png")');
  sprite.style.setProperty("--clerk-pose", (Math.max(0, serviceActions.indexOf(action)) / (serviceActions.length - 1) * 100) + "%");
  return sprite;
}

function renderAvatar(canvas, avatarCode, action, frame, dir, height) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const source = document.createElement("canvas");
  source.width = CELL_W;
  source.height = CELL_H;
  drawChibiFrame(source.getContext("2d"), 0, 0, normalizeAvatarCode(avatarCode), dir, action, frame);
  const isPortrait = height < HEIGHT;
  const srcY = isPortrait ? 20 : 0;
  const srcH = isPortrait ? 28 : CELL_H;
  const scale = Math.max(1, Math.floor(Math.min(canvas.width / CELL_W, canvas.height / srcH)));
  const x = Math.floor((canvas.width - CELL_W * scale) / 2);
  const y = Math.floor((canvas.height - srcH * scale) / 2);
  ctx.drawImage(source, 0, srcY, CELL_W, srcH, x, y, CELL_W * scale, srcH * scale);
}

export function renderAvatarPreview(canvas, avatarCode, action = "idle", frame = 0, dir = "down") {
  renderAvatar(canvas, avatarCode, action, frame, dir, HEIGHT);
}

export function renderAvatarPortrait(canvas, avatarCode) {
  renderAvatar(canvas, avatarCode, "idle", 0, "down", 16);
}
