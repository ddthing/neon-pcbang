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
    { id: 0, name: "세이지 앞치마", body: "#549c79", hi: "#79bf9d", sub: "#376b51", accent: "#fff3e6", tie: "#f7dfc8" },
    { id: 1, name: "오버핏 후드티", body: "#e36d86", hi: "#f59cb0", sub: "#ad475e", accent: "#fff3e6", tie: "#ffdf85" },
    { id: 2, name: "체크 멜빵바지", body: "#5f85ad", hi: "#84a9cf", sub: "#3f5d7d", accent: "#fff5eb", tie: "#f2c663" },
    { id: 3, name: "스트라이프 니트", body: "#f0c360", hi: "#ffe39c", sub: "#bf8c34", accent: "#fff7ec", tie: "#ad475e" },
    { id: 4, name: "바시티 과잠", body: "#628c68", hi: "#86b38b", sub: "#3e5e44", accent: "#fff3e6", tie: "#e36d86" },
    { id: 5, name: "크림 세일러", body: "#fff2e4", hi: "#f7efe5", sub: "#d9c2c6", accent: "#5278a3", tie: "#e36d86" },
    { id: 6, name: "데님 자켓", body: "#597aa1", hi: "#7c9fc7", sub: "#3a5473", accent: "#f7e0c8", tie: "#d98f5f" },
    { id: 7, name: "곰돌이 파자마", body: "#f5b8c8", hi: "#ffd9e4", sub: "#cc8699", accent: "#fff5f7", tie: "#ffdf85" },
  ],
  headsets: [
    { id: 0, name: "착용 안 함", color: null },
    { id: 1, name: "게이밍 헤드셋", color: "#549c79", band: "#3b2c33" },
    { id: 2, name: "고양이귀 헤드폰", color: "#e86f8c", band: "#52383e", ears: true },
    { id: 3, name: "딸기 베레모", color: "#d95b6e", band: "#873342", beret: true },
    { id: 4, name: "코지 버킷햇", color: "#e6c9a5", band: "#9c7054", bucket: true },
    { id: 5, name: "미니 왕관", color: "#f5c542", band: "#bd8320", crown: true },
  ],
  accessories: [
    { id: 0, name: "없음" },
    { id: 1, name: "동글 안경" },
    { id: 2, name: "하트 선글라스" },
    { id: 3, name: "포근 목도리" },
    { id: 4, name: "나비넥타이" },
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
const OUTLINE = "#5c4742";
const CREAM = "#f7efe5";
const PINK = "#f4c2d7";
const LAVENDER = "#c8b6e2";
const spriteCache = new Map();
const serviceActions = ["idle", "cook", "plate", "lift", "carry", "serve", "walk"];
export const BUILTIN_AVATAR_CODES = new Set(Array.from({ length: 16 }, (_, seed) =>
  encodeAvatarCode(normalizeAvatarCode(null, seed))));

let speciesSheet = null;
if (typeof Image !== "undefined" && typeof document !== "undefined") {
  const sheetImg = new Image();
  sheetImg.onload = () => {
    speciesSheet = sheetImg;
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
    ctx.translate(ox, oy);
    ctx.scale(2, 2);
    drawProceduralChibi(ctx, 0, 0, cfg, dir, action, frame);
    ctx.restore();
    return;
  }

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

  const sheetCol = cfg.skin % AVATAR_WARDROBE.skins.length;
  const sheetRow = back
    ? (sitting || (action === "sit-transition" && frame >= 1) ? 3 : 2)
    : side ? 1 : 0;

  const bobY = isWalk
    ? [0, -2, -3, 0, -2, -3][frame % 6]
    : (isSmoke || isCoffee || isCandy) && fMod === 1 ? 1
    : sitting && !back ? 4
    : action === "sit-transition" && !back ? frame + 1
    : sitting && back ? [0, -1, 0, 1][frame % 4]
    : 0;
  const bobX = isWalk && side
    ? [0, 1, 2, 0, -1, -2][frame % 6]
    : isWalk ? [-1, 0, 1, 1, 0, -1][frame % 6] : 0;

  // Draw crisp 32x47 extracted paper-doll base sprite at y = 15..62 in 32x64 frame
  const baseX = 0;
  const baseY = 15 + bobY;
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
    SHEET_CELL_H - 1,
    baseX,
    baseY,
    SHEET_CELL_W,
    SHEET_CELL_H - 1,
  );

  // Clean helpers inside mirrored/shifted local 32x64 coordinate space
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // 1. Fitted paper-doll outfit over chest-to-waist torso (preserving face, ears, arms, paws & tails!)
  const torsoTop = sheetRow === 3 ? baseY + 34 : baseY + 32;
  const isSlim = side || skin.species === "dolphin";
  const tx = side ? 12 : (skin.species === "dolphin" ? 12 : 10);
  const tw = side ? 8 : (skin.species === "dolphin" ? 8 : 12);
  const th = sheetRow === 3 ? 8 : 9;
  const bodyCol = pastel(outfit.body, .18);
  const hiCol = pastel(outfit.hi || outfit.body, .15);
  const subCol = pastel(outfit.sub || OUTLINE, .15);
  const accCol = pastel(outfit.accent || CREAM, .15);
  const tieCol = pastel(outfit.tie || PINK, .15);

  if (cfg.skin !== 10 || !back) {
    rect(tx, torsoTop, tw, th, OUTLINE);
    rect(tx + 1, torsoTop + 1, tw - 2, th - 2, bodyCol);
    rect(tx + 1, torsoTop + 1, tw - 2, 2, hiCol);
    rect(tx + 1, torsoTop + th - 2, tw - 2, 1, subCol);
    if (!isSlim && cfg.outfit % 2 === 0) {
      // Straps / apron bib detail
      rect(tx + 2, torsoTop - 1, 2, 2, bodyCol);
      rect(tx + tw - 4, torsoTop - 1, 2, 2, bodyCol);
      if (!back) rect(tx + Math.floor(tw / 2) - 2, torsoTop + 3, 4, 3, accCol);
    } else if (!back) {
      // Hoodie pocket / collar / stripe detail
      rect(tx + 2, torsoTop + 1, tw - 4, 1, accCol);
      rect(tx + Math.floor(tw / 2) - 1, torsoTop + 2, 2, 2, tieCol);
    }
  }

  // 2. Human subtle hair color & top style accents (animals keep sheet head/ears untouched!)
  if (cfg.skin === 0) {
    const hColor = pastel(hair.base, .12);
    const hShade = pastel(hair.sh || hair.base, .12);
    if (cfg.hair === 1 || cfg.hair === 2) {
      // Side bangs / bob hair
      rect(6, baseY + 13, 3, 12, OUTLINE);
      rect(7, baseY + 14, 2, 10, hColor);
      if (!side) {
        rect(23, baseY + 13, 3, 12, OUTLINE);
        rect(23, baseY + 14, 2, 10, hColor);
      }
    } else if (cfg.hair === 3) {
      // Twin buns
      rect(6, baseY + 7, 5, 5, OUTLINE);
      rect(7, baseY + 8, 3, 3, hColor);
      if (!side) {
        rect(21, baseY + 7, 5, 5, OUTLINE);
        rect(22, baseY + 8, 3, 3, hColor);
      }
    } else if (cfg.hair === 5) {
      // Cozy knit beanie
      rect(7, baseY + 8, 18, 6, OUTLINE);
      rect(8, baseY + 9, 16, 4, hColor);
      rect(7, baseY + 12, 18, 2, hShade);
    } else if (cfg.hair === 6 && !side) {
      // Ribbon hair clip
      rect(21, baseY + 11, 5, 3, OUTLINE);
      rect(22, baseY + 12, 3, 1, PINK);
    }
  }

  // 3. Accessories (glasses across eyes / cozy scarf or bow around neck)
  const headTop = sheetRow === 3 ? baseY + 15 : baseY + 11;
  if (!back && (cfg.accessory === 1 || cfg.accessory === 2)) {
    const glCol = cfg.accessory === 2 ? "#bd4664" : OUTLINE;
    const eyeY = headTop + 12;
    if (side) {
      rect(18, eyeY, 6, 4, glCol);
      rect(19, eyeY + 1, 4, 2, CREAM);
    } else {
      rect(9, eyeY, 5, 4, glCol);
      rect(18, eyeY, 5, 4, glCol);
      rect(14, eyeY + 1, 4, 1, glCol);
      rect(10, eyeY + 1, 3, 2, CREAM);
      rect(19, eyeY + 1, 3, 2, CREAM);
    }
  }
  if (cfg.accessory >= 3) {
    const scarfY = torsoTop - 1;
    const scarfCol = cfg.accessory === 4 ? "#bd4664" : PINK;
    rect(tx + 1, scarfY, tw - 2, 3, OUTLINE);
    rect(tx + 2, scarfY + 1, tw - 4, 1, scarfCol);
  }

  // 4. Hats & Gaming Headsets
  if (hat.color) {
    const hCol = pastel(hat.color, .22);
    const hBand = pastel(hat.band || OUTLINE, .15);
    const hatY = Math.max(2, headTop - 1);
    if (cfg.headset < 3) {
      rect(7, hatY, 18, 2, hBand);
      rect(8, hatY, 16, 1, hCol);
      if (side) {
        rect(12, hatY + 8, 5, 8, OUTLINE);
        rect(13, hatY + 9, 3, 6, hCol);
      } else {
        rect(4, hatY + 8, 3, 8, OUTLINE);
        rect(5, hatY + 9, 2, 6, hCol);
        rect(25, hatY + 8, 3, 8, OUTLINE);
        rect(25, hatY + 9, 2, 6, hCol);
      }
      if (hat.ears) {
        rect(7, Math.max(0, hatY - 4), 5, 4, OUTLINE);
        rect(8, Math.max(1, hatY - 3), 3, 3, hCol);
        rect(20, Math.max(0, hatY - 4), 5, 4, OUTLINE);
        rect(21, Math.max(1, hatY - 3), 3, 3, hCol);
      }
    } else if (hat.crown) {
      rect(10, Math.max(0, hatY - 4), 12, 4, OUTLINE);
      rect(11, Math.max(1, hatY - 3), 10, 2, hCol);
      rect(15, Math.max(1, hatY - 3), 2, 1, PINK);
    } else {
      rect(8, Math.max(0, hatY - 3), 16, 5, OUTLINE);
      rect(9, Math.max(1, hatY - 2), 14, 3, hCol);
      rect(6, hatY + 1, 20, 2, hBand);
    }
  }

  // 5. Smoking / Coffee / Candy Props (clearly animated in 2 frames!)
  if (isSmoke || isCoffee || isCandy) {
    if (isSmoke) {
      const cigY = fMod === 0 ? headTop + 16 : torsoTop + 2;
      const cigX = fMod === 0 ? 20 : 22;
      rect(cigX, cigY, 5, 2, OUTLINE);
      rect(cigX + 1, cigY, 3, 1, CREAM);
      rect(cigX + 4, cigY, 2, 2, "#e6915c");
      if (fMod === 1) {
        rect(22, headTop + 11, 2, 2, CREAM);
        rect(24, headTop + 7, 2, 2, LAVENDER);
        rect(25, headTop + 3, 2, 2, CREAM);
        rect(27, headTop, 2, 2, LAVENDER);
      }
    } else if (isCoffee) {
      const cupY = fMod === 0 ? torsoTop - 1 : headTop + 15;
      rect(21, cupY, 5, 6, OUTLINE);
      rect(22, cupY + 1, 3, 4, "#a67e68");
      rect(22, cupY, 3, 1, CREAM);
      rect(23, cupY - 3, 2, 2, CREAM);
    } else if (isCandy) {
      const candY = fMod === 0 ? torsoTop - 1 : headTop + 15;
      rect(23, candY + 3, 1, 5, CREAM);
      rect(21, candY, 5, 4, OUTLINE);
      rect(22, candY + 1, 3, 2, PINK);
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
