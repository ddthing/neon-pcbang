// 길모퉁이 PC방 — 길 건너 경쟁 PC방(번개 PC존 등) 3D 컷어웨이 디오라마 에셋
// STYLE_GUIDE.md (NDS Soft Low-Poly Plushie 매트 셰이더 · 코지 파스텔 · 순흑/PBR/flatShading 금지) 준수.
// 순수 데이터 + Batch.add() 드로잉 헬퍼만 포함하며 Three.js 객체를 직접 생성하지 않는다.

// 길 건너 대지 (씬 단위, Lv.3 최대 크기 기준). x·z 는 대지 한가운데.
export const RIVAL_FOOTPRINT = Object.freeze({
  x: -4.4,
  z: 41.9,
  w: 18.2,
  d: 17.8,
  x0: -13.5,
  x1: 4.7,
  z0: 33,
  z1: 50.8,
});
/** 디오라마 전체 배율: 예전엔 손님이 0.84배 미니어처였다. 1.2배로 키워 본 매장과 같은 사람 크기로 맞춘다 */
export const RIVAL_SCALE = 1.2;
/** 건물 원점(첫 PC섬 한가운데)의 씬 좌표. 도로 쪽 벽은 여기서 고정되고 레벨이 오르면 안쪽(+Z)으로 깊어진다 */
export const RIVAL_ORIGIN = Object.freeze({ x: -4.4, z: 36.78 });

export const RIVAL_ART_PALETTE = Object.freeze({
  cream: "#FFF8F0",
  white: "#FFFDF8",
  woodWarm: "#E6CCB2",
  woodDeep: "#C89F7B",
  plum: "#5E5370",
  ink: "#4A3A48",
  glass: "#E6F3FC",
  butter: "#F7D478",
  gold: "#E8BC5D",
  pink: "#F4C2D7",
  coral: "#F28B80",
  mint: "#B8E0D2",
  mintDeep: "#6EB79B",
  lavender: "#C8B6E2",
  lavenderDeep: "#8E73BE",
  sky: "#CFE4F7",
  skyDeep: "#7FA5D8",
  peach: "#F6C9A8",
  leaf: "#A8D5B9",
  leafDeep: "#7EB998",
  shutter: "#D6CFC8",
  shutterRib: "#BDB5AC",
  storm: "#7D7496",
  amber: "#FFD166",
});

export const RIVAL_THEMES = Object.freeze([
  {
    level: 1,
    wall: "#DCE8F7",
    wain: "#CBD9EC",
    floorA: "#EEF4FB",
    floorB: "#E3ECF7",
    grout: "#CBD9EC",
    trim: "#8FAAD4",
    sign: "#6E8EC4",
    accent: "#F7D478",
    awning: "#8FB3E0",
    chair: "#9BBCE3",
    carpet: "#D6E5F7",
    screenDay: "#D6ECFF",
    screenNight: "#B8DBFF",
    deskCap: "#F0DFC8",
  },
  {
    level: 2,
    wall: "#DFF1E8",
    wain: "#C9E4D7",
    floorA: "#EEF8F3",
    floorB: "#E1F1E9",
    grout: "#C6E0D3",
    trim: "#7DB9A0",
    sign: "#549B7E",
    accent: "#F6C9A8",
    awning: "#7EC2A6",
    chair: "#8ECBB1",
    carpet: "#D2EDE0",
    screenDay: "#D2F4EA",
    screenNight: "#A8F0DB",
    deskCap: "#EFE1CF",
  },
  {
    level: 3,
    wall: "#EBE2F7",
    wain: "#D9C9EF",
    floorA: "#F5EFFC",
    floorB: "#EAE0F7",
    grout: "#D5C6EC",
    trim: "#A88FD4",
    sign: "#7F63B8",
    accent: "#F7D478",
    awning: "#B399DE",
    chair: "#BCA4E3",
    carpet: "#E3D6F7",
    screenDay: "#E8DEFF",
    screenNight: "#D2BEFF",
    deskCap: "#F3E6D8",
  },
]);

export const RIVAL_STYLE_ACCENTS = Object.freeze({
  budget: {
    name: "저가형",
    trim: "#F4A28C",
    badge: "#F7D478",
    glow: "#FFE69E",
  },
  tech: {
    name: "고사양형",
    trim: "#7ED3BC",
    badge: "#B79CE8",
    glow: "#B8F2E6",
  },
  showman: {
    name: "이벤트형",
    trim: "#F49EC4",
    badge: "#F7D478",
    glow: "#FFDDF0",
  },
});

const GAME_GLOWS = Object.freeze([
  "#BFE6F5",
  "#CFF2E4",
  "#F9D9E6",
  "#FFF0C2",
  "#DCD6FA",
  "#FFE1B8",
]);

// 레벨이 오를수록 건물이 넓고 깊어진다: 폭 10.3 → 12.5 → 14.5, PC섬(2열 묶음) 2 → 3 → 3줄 = 12 · 24 · 30석.
// RIVAL_FOOTPRINT 는 가장 큰 Lv.3 기준 대지이고, 왼쪽 카운터·오른쪽 입구는 각 벽에 붙어서 같이 움직인다.
const BASE_HALF_W = 6.25;
const HALF_W = Object.freeze({ 1: 5.15, 2: 6.25, 3: 7.25 });
const clampLevel = (level) => Math.min(3, Math.max(1, Number(level) || 1));

/** 경쟁점 레벨별 건물 반폭 (씬 단위) */
export function rivalHalfWidth(level = 1) {
  return HALF_W[clampLevel(level)];
}

const COLUMN_XS = Object.freeze({
  1: Object.freeze([-1.25, 0.65, 2.55]),
  2: Object.freeze([-1.75, -0.05, 1.65, 3.35]),
  3: Object.freeze([-2.4, -0.7, 1.0, 2.7, 4.4]),
});
const BAY_W = Object.freeze({ 1: 1.72, 2: 1.54, 3: 1.54 });
const ISLANDS = Object.freeze({ 1: 2, 2: 3, 3: 3 });
const ISLAND_PITCH = 4.4;
const BASE_DEPTH = 5.5;

/** 레벨별 건물 깊이 (씬 단위, 배율 적용 전) */
export function rivalDepth(level = 1) {
  return BASE_DEPTH + (ISLANDS[clampLevel(level)] - 1) * ISLAND_PITCH;
}

// Lv.2 기준 자리. 다른 레벨은 rivalClerkSpot / rivalVisitorSpots 로 벽에 맞춰 옮긴 값을 쓴다.
export const RIVAL_CLERK_SPOT = Object.freeze({
  dx: -5.05,
  dz: -0.35,
  yaw: Math.PI / 2,
});

export const RIVAL_VISITOR_SPOTS = Object.freeze([
  Object.freeze({ dx: 4.85, dz: -1.15, yaw: 0.42 }),
  Object.freeze({ dx: -3.25, dz: 1.25, yaw: -1.85 }),
]);

const SPOTS_BY_LEVEL = Object.freeze([1, 2, 3].map((lv) => {
  const sh = BASE_HALF_W - HALF_W[lv];
  return Object.freeze({
    clerk: Object.freeze({ ...RIVAL_CLERK_SPOT, dx: RIVAL_CLERK_SPOT.dx + sh }),
    visitors: Object.freeze(RIVAL_VISITOR_SPOTS.map((sp) => Object.freeze({ ...sp, dx: sp.dx + (sp.dx < 0 ? sh : -sh) }))),
  });
}));

/** 레벨별 알바 자리 (왼쪽 벽 카운터 뒤) */
export function rivalClerkSpot(level = 1) {
  return SPOTS_BY_LEVEL[clampLevel(level) - 1].clerk;
}
/** 레벨별 서 있는 손님 자리 (입구 안쪽 · 카운터 앞) */
export function rivalVisitorSpots(level = 1) {
  return SPOTS_BY_LEVEL[clampLevel(level) - 1].visitors;
}

/** 경쟁점 레벨(1~3+) 기준 2열 좌석 목록 (로컬 오프셋 dx, dz, 의자 회전 yaw) */
export function getRivalSeats(level = 1) {
  const lv = Math.min(3, Math.max(1, Number(level) || 1));
  const cols = COLUMN_XS[lv];
  const seats = [];
  for (let k = 0; k < ISLANDS[lv]; k++) {
    const kz = k * ISLAND_PITCH;
    // 뒷줄: 카메라(+Z)를 향해 앉아 봉제 얼굴이 정면으로 보인다
    for (let i = 0; i < cols.length; i++) {
      seats.push({ id: `rv${k}_b${i}`, island: k, row: 0, col: i, dx: cols[i], dz: kz - 1.55, deskDx: cols[i], deskDz: kz - 0.58, dirZ: -1, yaw: 0 });
    }
    // 앞줄: 중앙 파티션을 향해 앉는다
    for (let i = 0; i < cols.length; i++) {
      seats.push({ id: `rv${k}_f${i}`, island: k, row: 1, col: i, dx: cols[i], dz: kz + 1.45, deskDx: cols[i], deskDz: kz + 0.48, dirZ: 1, yaw: Math.PI });
    }
  }
  return seats;
}

/** 현재 영업 상태·레벨·PC 등급·행사 여부에 따라 매장 안에 그려질 손님 수 */
export function rivalGuestCount(rv, day = 1) {
  if (!rv || rv.disabled || rv.status !== "open") return 0;
  const maxSeats = getRivalSeats(rv.level).length;
  const promo = rv.promo && rv.promo.until >= day ? rv.promo.kind : null;
  if (promo === "mishap") return Math.min(2, maxSeats);
  const tier = Math.min(3, Math.max(1, Number(rv.tier) || 1));
  // 평소엔 좌석의 45~65%, 행사 중엔 20%p 더 찬다
  const busy = promo === "pricewar" || promo === "event" || promo === "tourney" || promo === "opening" ? 0.2 : 0;
  return Math.min(maxSeats, Math.round(maxSeats * (0.45 + (tier - 1) * 0.1 + busy)));
}

function themeFor(level = 1) {
  const idx = Math.min(RIVAL_THEMES.length - 1, Math.max(0, (Number(level) || 1) - 1));
  return RIVAL_THEMES[idx];
}

function addPlant(b, x, z, s = 1, pick = null) {
  b.add("plane", "shade", RIVAL_ART_PALETTE.white, x, 0.02, z, 0.72 * s, 1, 0.72 * s);
  b.add("cyl", "plush", "#E8B7A4", x, 0.2 * s, z, 0.4 * s, 0.4 * s, 0.4 * s, 0, 0, 0, pick);
  b.add("cyl", "plush", "#DBA08B", x, 0.41 * s, z, 0.46 * s, 0.08 * s, 0.46 * s, 0, 0, 0, pick);
  b.add("bush", "plush", RIVAL_ART_PALETTE.leafDeep, x, 0.7 * s, z, 0.66 * s, 0.56 * s, 0.66 * s, 0.4, 0, 0, pick);
  b.add("bush", "plush", RIVAL_ART_PALETTE.leaf, x + 0.1 * s, 0.94 * s, z - 0.06 * s, 0.46 * s, 0.42 * s, 0.46 * s, 1.3, 0, 0, pick);
}

function addSignEmblem(b, level, tier, styleKey, x, y, z, night, mishap, pick) {
  const P = RIVAL_ART_PALETTE;
  const glowMat = mishap ? "std" : "glow";
  const brightHex = mishap ? "#C4B79C" : P.amber;
  const sideMat = night && !mishap ? "glow" : "plush";

  // 양쪽 면(+Z 카메라 방향, -Z 길 건너 방향) 모두 로고 장식을 얹는다
  for (const dir of [1, -1]) {
    const fz = z + dir * 0.16;
    if (level <= 1) {
      // 번개 PC존: 선명한 3단 황금 번개 + 양옆 미니 모니터
      b.add("box", glowMat, brightHex, x - 0.14, y + 0.2, fz + dir * 0.01, 0.58, 0.15, 0.08, 0, 0, 0.92, pick);
      b.add("box", glowMat, brightHex, x, y + 0.02, fz + dir * 0.02, 0.54, 0.14, 0.08, 0, 0, -0.25, pick);
      b.add("box", glowMat, brightHex, x + 0.14, y - 0.18, fz + dir * 0.01, 0.58, 0.15, 0.08, 0, 0, 0.92, pick);
      for (const sx of [-1.45, 1.45]) {
        b.add("box", "std", P.plum, x + sx, y + 0.04, fz, 0.62, 0.42, 0.05, 0, 0, 0, pick);
        b.add("box", sideMat, mishap ? "#A49BB2" : "#BFE6F5", x + sx, y + 0.04, fz + dir * 0.03, 0.48, 0.28, 0.02, 0, 0, 0, pick);
      }
    } else if (level === 2) {
      // 제로핑 PC방: 둥근 과녁 링 + 빛나는 코어 + 양옆 상승 신호 막대
      b.add("ring", glowMat, mishap ? "#A49BB2" : P.mint, x, y, fz, 0.66, 0.66, 0.45, 0, 0, 0, pick);
      b.add("ball", glowMat, brightHex, x, y, fz + dir * 0.02, 0.28, 0.28, 0.14, 0, 0, 0, pick);
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const bh = 0.18 + k * 0.12;
          b.add("box", sideMat, mishap ? "#B5AEC2" : [P.mint, P.butter, P.pink][k], x + sx * (1.05 + k * 0.26), y - 0.18 + bh / 2, fz, 0.15, bh, 0.06, 0, 0, 0, pick);
        }
      }
    } else {
      // 풀옵 게임라운지 / 스타 24시: 큼직한 황금 별 왕관 + 양옆 날개 바
      b.add("star", glowMat, brightHex, x, y + 0.02, fz + dir * 0.02, 0.72, 0.72, 0.22, dir > 0 ? 0 : Math.PI, 0, 0, pick);
      for (const sx of [-1, 1]) {
        b.add("box", sideMat, mishap ? "#B5AEC2" : P.lavender, x + sx * 1.1, y + 0.12, fz, 0.72, 0.12, 0.06, 0, 0, sx * 0.14, pick);
        b.add("box", sideMat, mishap ? "#B5AEC2" : P.pink, x + sx * 1.0, y - 0.1, fz, 0.56, 0.11, 0.06, 0, 0, -sx * 0.1, pick);
      }
    }
  }

  // 상단 티어 별 배지 (PC Lv.1~3)
  const stars = Math.min(3, Math.max(1, tier));
  for (let i = 0; i < stars; i++) {
    const sx = x + (i - (stars - 1) / 2) * 0.72;
    b.add("star", glowMat, brightHex, sx, y + 0.84, z, 0.42, 0.42, 0.18, 0, 0, 0, pick);
  }

  // 성격별 간판 꼭대기 포인트
  const st = RIVAL_STYLE_ACCENTS[styleKey];
  if (styleKey === "tech") {
    for (const sx of [-2.2, 2.2]) {
      b.add("cyl", "std", P.plum, x + sx, y + 0.82, z, 0.06, 0.44, 0.06, 0, 0, 0, pick);
      b.add("ball", glowMat, st.glow, x + sx, y + 1.08, z, 0.14, 0.14, 0.14, 0, 0, 0, pick);
    }
  } else if (styleKey === "showman") {
    for (const sx of [-2.35, 2.35]) {
      b.add("ball", "plush", st.trim, x + sx, y + 0.76, z, 0.26, 0.26, 0.26, 0, 0, 0, pick);
    }
  } else if (styleKey === "budget") {
    b.add("box", "std", st.badge, x, y - 0.74, z, 2.6, 0.14, 0.32, 0, 0, 0, pick);
  }
}

function drawConstruction(b, rv, ox, oz, pick) {
  const P = RIVAL_ART_PALETTE;
  const theme = themeFor(rv.level || 1);
  const k = rivalHalfWidth(rv.level) / BASE_HALF_W; // 지어질 건물 폭에 맞춘 가로 비율
  const kz = rivalDepth(rv.level) / BASE_DEPTH; // 깊이 비율
  const zc = oz + (rivalDepth(rv.level) - BASE_DEPTH) / 2;
  // 콘크리트 기초판 + 타프 안전 띠 (바닥면 y = 0.0)
  b.add("box", "std", "#EAE3D7", ox, -0.09, zc, 12.2 * k, 0.18, 5.4 * kz, 0, 0, 0, pick);
  b.add("box", "std", P.butter, ox, 0.015, zc - 2.62 * kz, 12.2 * k, 0.03, 0.16, 0, 0, 0, pick);
  b.add("box", "std", P.butter, ox, 0.015, zc + 2.62 * kz, 12.2 * k, 0.03, 0.16, 0, 0, 0, pick);

  // 모서리 철골 기둥 + 상단 들보 (-Z/-X 쪽을 높게, +Z/+X 쪽은 낮게 열어 내부가 보인다)
  for (const [dx, dz, h] of [[-5.9, -2.55, 3.2], [5.9, -2.55, 3.2], [-5.9, 2.55, 1.2], [5.9, 2.55, 1.2]]) {
    b.add("box", "std", "#C9BFAE", ox + dx * k, h / 2, zc + dz * kz, 0.24, h, 0.24, 0, 0, 0, pick);
  }
  b.add("box", "std", "#C9BFAE", ox, 3.15, zc - 2.55 * kz, 12.0 * k, 0.2, 0.22, 0, 0, 0, pick);
  b.add("box", "std", "#C9BFAE", ox - 5.9 * k, 1.15, zc, 0.2, 0.18, 5.2 * kz, 0, 0, 0, pick);

  // 줄무늬 공사 안전 가림막 (-Z 길 쪽 + 낮은 +Z 안전 콘)
  b.add("box", "std", "#F3E6D6", ox - 0.8 * k, 1.1, zc - 2.55 * kz, 9.8 * k, 2.2, 0.1, 0, 0, 0, pick);
  for (let i = 0; i < 6; i++) {
    b.add("box", "std", i % 2 ? P.butter : "#E8B768", ox + (-4.8 + i * 1.6) * k, 1.3, zc - 2.48 * kz, 0.9, 0.22, 0.04, 0, 0, 0.45, pick);
  }
  for (let i = 0; i < 5; i++) {
    const cx = ox + (-4.8 + i * 2.4) * k;
    b.add("cone", "plush", i % 2 ? P.coral : P.butter, cx, 0.28, zc + 2.45 * kz, 0.38, 0.56, 0.38, 0, 0, 0, pick);
    b.add("cyl", "std", P.cream, cx, 0.03, zc + 2.45 * kz, 0.44, 0.06, 0.44, 0, 0, 0, pick);
  }

  // 내부 자재: 천 덮인 PC 책상 더미 · 나무 상자 · 설계도 거치대 · 노란 미니 크레인
  for (const dx of [-1.8, 0.4, 2.4]) {
    b.add("box", "std", P.woodWarm, ox + dx, 0.35, zc - 0.4 * kz, 1.4, 0.7, 0.85, 0, 0, 0, pick);
    b.add("box", "plush", theme.wall, ox + dx, 0.73, zc - 0.4 * kz, 1.5, 0.14, 0.94, 0, 0, 0, pick);
  }
  for (let i = 0; i < 3; i++) {
    const bx = ox - 4.6 * k + (i % 2) * 0.72;
    const bz = zc + 0.8 * kz - Math.floor(i / 2) * 0.65;
    b.add("box", "std", P.woodDeep, bx, 0.29, bz, 0.64, 0.58, 0.64, 0.18 * i, 0, 0, pick);
    b.add("box", "std", P.woodWarm, bx, 0.6, bz, 0.58, 0.05, 0.58, 0.18 * i, 0, 0, pick);
  }
  // 설계도 스탠드
  b.add("box", "std", P.woodDeep, ox + 4.3 * k, 0.6, zc + 0.6 * kz, 0.1, 1.2, 0.1, 0, 0, 0, pick);
  b.add("box", "std", P.sky, ox + 4.3 * k, 1.1, zc + 0.6 * kz, 1.1, 0.06, 0.8, 0, -0.35, 0, pick);
  b.add("box", "std", P.white, ox + 4.3 * k, 1.14, zc + 0.58 * kz, 0.9, 0.02, 0.6, 0, -0.35, 0, pick);

  // 미니 크레인 팔
  b.add("box", "std", P.butter, ox + 4.8 * k, 2.65, zc - 2.35 * kz, 0.28, 3.6, 0.28, 0, 0, 0, pick);
  b.add("box", "std", P.butter, ox + 2.1 * k + 0.3, 4.35, zc - 2.35 * kz, 5.4 * k, 0.24, 0.24, 0, 0, 0, pick);
  b.add("cyl", "std", P.plum, ox + 0.6, 3.8, zc - 2.35 * kz, 0.04, 1.0, 0.04, 0, 0, 0, pick);
  b.add("box", "std", P.woodWarm, ox + 0.6, 3.2, zc - 2.35 * kz, 0.75, 0.36, 0.55, 0, 0, 0, pick);
}

function drawClosed(b, rv, ox, oz, pick) {
  const P = RIVAL_ART_PALETTE;
  const theme = themeFor(rv.level || 1);
  const k = rivalHalfWidth(rv.level) / BASE_HALF_W;
  const kz = rivalDepth(rv.level) / BASE_DEPTH; // 깊이 비율
  const zc = oz + (rivalDepth(rv.level) - BASE_DEPTH) / 2;
  const wallH = 3.1 + Math.min(2, Math.max(0, (rv.level || 1) - 1)) * 0.3;

  // 바닥 슬래브 + 먼지 천 덮인 PC 더미 + 이사 박스 (바닥면 y = 0.0)
  b.add("box", "std", "#CFC8C0", ox, -0.1, zc, 12.4 * k, 0.2, 5.5 * kz, 0, 0, 0, pick);
  b.add("box", "std", "#DFD8D0", ox, 0.005, zc, 12.0 * k, 0.01, 5.1 * kz, 0, 0, 0, pick);

  // 뒷벽(-Z) · 왼쪽 벽(-X) · 낮은 컷어웨이 앞/오른쪽 벽
  b.add("box", "std", theme.wall, ox, wallH / 2, zc - 2.6 * kz, 12.4 * k, wallH, 0.28, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, ox, wallH + 0.06, zc - 2.6 * kz, 12.6 * k, 0.14, 0.36, 0, 0, 0, pick);
  b.add("box", "std", theme.wall, ox - 6.08 * k, wallH / 2, zc, 0.28, wallH, 5.4 * kz, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, ox - 6.08 * k, wallH + 0.06, zc, 0.36, 0.14, 5.55 * kz, 0, 0, 0, pick);
  b.add("box", "std", theme.wall, ox, 0.22, zc + 2.6 * kz, 12.4 * k, 0.44, 0.22, 0, 0, 0, pick);
  b.add("box", "std", theme.wall, ox + 6.08 * k, 0.22, zc, 0.22, 0.44, 5.4 * kz, 0, 0, 0, pick);

  // 닫힌 파스텔 셔터 (-Z 정면)
  b.add("box", "std", P.shutter, ox, 1.18, zc - 2.42 * kz, 11.2 * k, 2.35, 0.1, 0, 0, 0, pick);
  for (let i = 0; i < 8; i++) {
    b.add("box", "std", P.shutterRib, ox, 0.2 + i * 0.27, zc - 2.35 * kz, 11.1 * k, 0.04, 0.04, 0, 0, 0, pick);
  }

  // 내부 천 덮인 책상 + 이사 박스
  for (const dx of [-2.2, 0.2, 2.6]) {
    b.add("box", "std", "#E5DDD3", ox + dx * k, 0.39, zc - 0.1 * kz, 1.6, 0.78, 1.2, 0, 0, 0, pick);
  }
  for (const [bx, bz] of [[-4.5, 0.6], [-3.8, 1.2], [4.5, 0.9]]) {
    b.add("box", "std", P.woodWarm, ox + bx * k, 0.26, zc + bz * kz, 0.66, 0.52, 0.62, 0.2, 0, 0, pick);
  }

  // 옥상 "임대" 느낌 붉은/크림 현수막 프레임 (빈 상자 대신 줄무늬 띠)
  b.add("box", "std", P.woodDeep, ox, wallH + 0.64, zc - 2.52 * kz, 4.4, 0.96, 0.18, 0, 0, 0, pick);
  b.add("box", "std", P.white, ox, wallH + 0.64, zc - 2.52 * kz, 4.0, 0.72, 0.22, 0, 0, 0, pick);
  b.add("box", "std", P.coral, ox, wallH + 0.84, zc - 2.52 * kz, 3.8, 0.16, 0.24, 0, 0, 0, pick);
  b.add("box", "std", P.coral, ox, wallH + 0.44, zc - 2.52 * kz, 3.8, 0.14, 0.24, 0, 0, 0, pick);
}

/**
 * 길 건너 경쟁 PC방 3D 디오라마 전체 그리기.
 * originX/originZ 를 기준으로 (-6.5..+6.5, -3..+3) 범위 안에 맞춘다.
 */
export function drawRivalBuildingModel(b, rv, {
  night = false,
  day = 1,
  pick = null,
  originX = RIVAL_ORIGIN.x,
  originZ = RIVAL_ORIGIN.z,
} = {}) {
  if (!rv || rv.disabled || rv.status === "none") return false;
  if (rv.status === "announced") {
    drawConstruction(b, rv, originX, originZ, pick);
    return true;
  }
  if (rv.status === "closed") {
    drawClosed(b, rv, originX, originZ, pick);
    return true;
  }

  const P = RIVAL_ART_PALETTE;
  const level = Math.min(3, Math.max(1, Number(rv.level) || 1));
  const tier = Math.min(3, Math.max(1, Number(rv.tier) || 1));
  const styleKey = RIVAL_STYLE_ACCENTS[rv.style] ? rv.style : "budget";
  const styleAcc = RIVAL_STYLE_ACCENTS[styleKey];
  const theme = themeFor(level);
  const promo = rv.promo && rv.promo.until >= day ? rv.promo.kind : null;
  const mishap = promo === "mishap";
  const litMat = night && !mishap ? "glow" : "std";
  const wallH = 3.1 + (level - 1) * 0.32;
  const ox = originX;
  const oz = originZ;
  const HW = HALF_W[level];
  const W = HW * 2;
  const sh = BASE_HALF_W - HW;
  const islands = ISLANDS[level];
  const ext = (islands - 1) * ISLAND_PITCH; // 첫 섬 뒤로(+Z) 늘어난 깊이
  const zc = oz + ext / 2; // 건물 한가운데 z
  const lx = ox + sh; // 왼쪽 벽에 붙는 소품의 기준 x
  const rx = ox - sh; // 오른쪽 벽·입구에 붙는 소품의 기준 x
  const cols = COLUMN_XS[level];
  const bayW = BAY_W[level];
  const spineX = ox + (cols[0] + cols[cols.length - 1]) / 2;
  const spineW = cols[cols.length - 1] - cols[0] + bayW;

  // 1) 바닥 슬래브 + 체크 타일 바닥 + 중앙 러그 + 입구 매트 (바닥면 y = 0.0 — 본 매장과 동일 높이)
  b.add("box", "std", theme.trim, ox, -0.1, zc, W, 0.2, 5.5 + ext, 0, 0, 0, pick);
  b.add("plane", "std", theme.grout, ox, 0.004, zc, W - 0.4, 1, 5.1 + ext, 0, 0, 0, pick);
  const tileN = Math.floor(W - 0.4);
  const tileR = Math.floor(5.1 + ext);
  for (let r = 0; r < tileR; r++) {
    for (let c = 0; c < tileN; c++) {
      b.add(
        "plane",
        "std",
        (r + c) % 2 ? theme.floorB : theme.floorA,
        ox - (tileN - 1) / 2 + c,
        0.008,
        zc - (tileR - 1) / 2 + r,
        0.96,
        1,
        0.96,
        0,
        0,
        0,
        pick,
      );
    }
  }
  // 중앙 PC존 러그 + 입구 매트
  for (let k = 0; k < islands; k++) b.add("box", "plush", theme.carpet, spineX, 0.015, oz + k * ISLAND_PITCH, spineW + 0.96, 0.014, 3.6, 0, 0, 0, pick);
  b.add("box", "plush", theme.accent, rx + 4.85, 0.018, oz - 2.05, 1.3, 0.02, 0.72, 0, 0, 0, pick);

  // 2) 컷어웨이 껍질: 뒷벽(-Z)·왼쪽 벽(-X)은 높게, 앞벽(+Z)·오른쪽 벽(+X)은 낮게 열어 내부가 훤히 보이게
  // -Z 벽: 좌/중 유리 쇼윈도 + 우측 입구 유리문 + 도로 쪽 줄무늬 차양
  b.add("box", "std", theme.wall, ox, 0.28, oz - 2.6, W, 0.56, 0.28, 0, 0, 0, pick);
  b.add("box", "std", theme.wain, ox, 0.28, oz - 2.44, W - 0.4, 0.48, 0.04, 0, 0, 0, pick);
  b.add("box", "std", P.cream, ox, 0.56, oz - 2.44, W - 0.4, 0.06, 0.06, 0, 0, 0, pick);
  // 좌측·중간·우측 기둥
  // 쇼윈도 칸 수는 레벨+1 (2·3·4칸). 기둥은 양 끝 + 칸 경계 + 입구 문틀 옆
  const paneN = level + 1;
  const paneA = -HW + 0.2;
  const paneStep = (3.85 - sh - paneA) / paneN;
  const pillars = [HW - 0.2];
  for (let i = 0; i <= paneN; i++) pillars.push(paneA + i * paneStep);
  for (const px of pillars) {
    b.add("box", "std", theme.wall, ox + px, wallH / 2, oz - 2.6, 0.42, wallH, 0.3, 0, 0, 0, pick);
  }
  // 상인방 + 처마 몰딩
  b.add("box", "std", theme.wall, ox, wallH - 0.38, oz - 2.6, W, 0.75, 0.28, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, ox, wallH + 0.06, oz - 2.6, W + 0.2, 0.14, 0.4, 0, 0, 0, pick);
  // 쇼윈도 유리 + 우측 입구 문틀
  for (let i = 0; i < paneN; i++) {
    const gx = paneA + (i + 0.5) * paneStep;
    const gw = paneStep - 0.42;
    b.add("box", "glass", night && !mishap ? "#DCEEFF" : P.glass, ox + gx, 1.48, oz - 2.6, gw, 1.72, 0.06, 0, 0, 0, pick);
    b.add("box", "std", P.cream, ox + gx, 1.48, oz - 2.6, 0.06, 1.72, 0.09, 0, 0, 0, pick);
  }
  // 우측 출입문 (dx = +4.95)
  b.add("box", "std", theme.trim, rx + 4.95, 1.22, oz - 2.58, 1.48, 2.1, 0.12, 0, 0, 0, pick);
  b.add("box", "glass", P.glass, rx + 4.95, 1.22, oz - 2.58, 1.18, 1.88, 0.04, 0, 0, 0, pick);
  b.add("box", "plush", theme.accent, rx + 4.55, 1.1, oz - 2.5, 0.08, 0.42, 0.1, 0, 0, 0, pick);

  // 도로(-Z) 쪽 줄무늬 차양 (z >= -2.93 로 보도와 겹치지 않음)
  const awnN = Math.round((W - 0.66) / 1.48);
  const awnStep = (W - 0.66) / awnN;
  for (let i = 0; i < awnN; i++) {
    const ax = ox + (i - (awnN - 1) / 2) * awnStep;
    const colHex = i % 2 ? P.white : (styleKey === "budget" ? styleAcc.trim : theme.awning);
    b.add("box", "std", colHex, ax, 2.28, oz - 2.76, awnStep - 0.02, 0.09, 0.34, 0, 0.22, 0, pick);
    b.add("ball", "plush", colHex, ax, 2.2, oz - 2.84, awnStep - 0.06, 0.2, 0.18, 0, 0, 0, pick);
  }

  // -X 왼쪽 벽 (높게 + 안쪽 포스터·선반·시계·LED 띠)
  b.add("box", "std", theme.wall, lx - 6.08, wallH / 2, zc, 0.28, wallH, 5.4 + ext, 0, 0, 0, pick);
  b.add("box", "std", theme.wain, lx - 5.92, 0.4, zc, 0.04, 0.78, 5.0 + ext, 0, 0, 0, pick);
  b.add("box", "std", P.cream, lx - 5.92, 0.82, zc, 0.06, 0.06, 5.0 + ext, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, lx - 6.08, wallH + 0.06, zc, 0.38, 0.14, 5.56 + ext, 0, 0, 0, pick);
  // 왼쪽 벽 게임 포스터 2장 + 벽시계 + LED 무드바
  const posters = [];
  for (let k = 0; k < islands; k++) posters.push([k * ISLAND_PITCH - 1.35, k % 2 ? P.sky : P.pink, P.butter], [k * ISLAND_PITCH + 1.35, k % 2 ? P.butter : P.lavender, P.mint]);
  for (const [pz, bgCol, orbCol] of posters) {
    b.add("box", "std", P.woodDeep, lx - 5.9, 1.72, oz + pz, 0.05, 1.1, 1.45, 0, 0, 0, pick);
    b.add("box", litMat, mishap ? "#B5AEC2" : bgCol, lx - 5.87, 1.72, oz + pz, 0.03, 0.92, 1.25, 0, 0, 0, pick);
    b.add("ball", "plush", orbCol, lx - 5.84, 1.78, oz + pz, 0.06, 0.42, 0.42, 0, 0, 0, pick);
  }
  b.add("cyl", "std", P.white, lx - 5.9, 1.9, oz, 0.52, 0.06, 0.52, 0, 0, Math.PI / 2, pick);
  b.add("ring", "std", theme.trim, lx - 5.86, 1.9, oz, 0.56, 0.56, 0.3, 0, Math.PI / 2, 0, pick);
  b.add("box", litMat, mishap ? "#A49BB2" : styleAcc.glow, lx - 5.88, 2.58, zc, 0.04, 0.07, 4.4 + ext, 0, 0, 0, pick);

  // +Z 앞 벽 · +X 오른쪽 벽: 낮은 컷어웨이 턱 + 슬림 유리 난간
  b.add("box", "std", theme.wall, ox, 0.19, oz + 2.6 + ext, W, 0.38, 0.22, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, ox, 0.4, oz + 2.6 + ext, W + 0.1, 0.07, 0.26, 0, 0, 0, pick);
  b.add("box", "glass", P.glass, ox, 0.55, oz + 2.6 + ext, W - 0.4, 0.24, 0.04, 0, 0, 0, pick);
  b.add("box", "std", theme.wall, rx + 6.08, 0.19, zc, 0.22, 0.38, 5.4 + ext, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, rx + 6.08, 0.4, zc, 0.26, 0.07, 5.5 + ext, 0, 0, 0, pick);
  b.add("box", "glass", P.glass, rx + 6.08, 0.55, zc, 0.04, 0.24, 5.1 + ext, 0, 0, 0, pick);

  // 3) 왼쪽 카운터 · 음료 냉장고 · 스낵 진열
  const cntX = lx - 4.05;
  b.add("box", "std", theme.trim, cntX, 0.38, oz - 0.35, 0.58, 0.76, 2.25, 0, 0, 0, pick);
  b.add("box", "std", P.woodWarm, cntX, 0.8, oz - 0.35, 0.74, 0.08, 2.4, 0, 0, 0, pick);
  // 카운터 L자 끝 + POS 모니터 + 라면 그릇
  b.add("box", "std", theme.trim, lx - 4.75, 0.38, oz - 1.32, 1.4, 0.76, 0.5, 0, 0, 0, pick);
  b.add("box", "std", P.woodWarm, lx - 4.75, 0.8, oz - 1.32, 1.5, 0.08, 0.62, 0, 0, 0, pick);
  b.add("box", "std", P.plum, cntX + 0.04, 1.05, oz - 0.85, 0.1, 0.34, 0.44, 0, 0, 0, pick);
  b.add("box", litMat, mishap ? "#A49BB2" : P.mint, cntX + 0.1, 1.05, oz - 0.85, 0.02, 0.24, 0.36, 0, 0, 0, pick);
  b.add("cyl", "plush", P.cream, cntX + 0.04, 0.94, oz + 0.25, 0.32, 0.2, 0.32, 0, 0, 0, pick);
  b.add("disc", litMat, P.amber, cntX + 0.04, 1.05, oz + 0.25, 0.24, 0.02, 0.24, 0, 0, 0, pick);
  b.add("cyl", "plush", P.pink, cntX - 0.04, 0.96, oz + 0.6, 0.16, 0.24, 0.16, 0, 0, 0, pick);

  // 유리 음료 냉장고 (-Z/-X 구석: 앞유리 안쪽 진열칸·음료가 투명하게 보이게 빈 캐비닛 구조)
  const frX = lx - 5.2, frZ = oz - 2.02;
  b.add("box", "std", P.cream, frX, 0.9, frZ - 0.28, 1.05, 1.76, 0.1, 0, 0, 0, pick);
  b.add("box", litMat, mishap ? "#A49BB2" : "#E4F6FC", frX, 0.94, frZ - 0.21, 0.88, 1.5, 0.03, 0, 0, 0, pick);
  for (const sx of [-0.47, 0.47]) {
    b.add("box", "std", P.cream, frX + sx, 0.9, frZ, 0.1, 1.76, 0.62, 0, 0, 0, pick);
  }
  b.add("box", "std", P.cream, frX, 1.74, frZ, 1.05, 0.1, 0.66, 0, 0, 0, pick);
  b.add("box", "std", theme.trim, frX, 0.12, frZ, 1.05, 0.22, 0.66, 0, 0, 0, pick);
  b.add("box", "glass", "#DFF2FA", frX, 0.96, frZ + 0.31, 0.86, 1.44, 0.03, 0, 0, 0, pick);
  for (let row = 0; row < 3; row++) {
    const sy = 0.44 + row * 0.42;
    b.add("box", "std", P.woodWarm, frX, sy, frZ + 0.04, 0.84, 0.04, 0.48, 0, 0, 0, pick);
    for (let k = 0; k < 4; k++) {
      b.add("cyl", litMat, [P.pink, P.mint, P.butter, P.sky][k], frX - 0.27 + k * 0.18, sy + 0.14, frZ + 0.08, 0.11, 0.22, 0.11, 0, 0, 0, pick);
    }
  }
  addPlant(b, lx - 5.42, oz + 2.0 + ext, 0.9, pick);
  addPlant(b, rx + 5.55, oz + 2.0 + ext, 0.9, pick);

  // 4) PC 게임 좌석 2열 (중앙 칸막이 + 모니터 + 키보드 + 본체 + 봉제 게이밍 의자)
  const seats = getRivalSeats(level);
  for (let k = 0; k < islands; k++) {
    const sz = oz + k * ISLAND_PITCH - 0.05;
    b.add("box", "std", theme.trim, spineX, 0.5, sz, spineW, 0.98, 0.08, 0, 0, 0, pick);
    b.add("box", "std", P.cream, spineX, 1.02, sz, spineW + 0.08, 0.06, 0.12, 0, 0, 0, pick);
    if (styleKey === "tech" || level >= 2) {
      b.add("box", litMat, mishap ? "#A49BB2" : styleAcc.glow, spineX, 1.07, sz, spineW - 0.2, 0.04, 0.05, 0, 0, 0, pick);
    }
  }

  const guests = rivalGuestCount(rv, day);
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    const dx = ox + s.deskDx;
    const dz = oz + s.deskDz;
    const cx = ox + s.dx;
    const cz = oz + s.dz;
    const occupied = i < guests;
    const rot = s.yaw;

    // 책상 상판 + 측판
    b.add("box", "std", P.woodWarm, dx, 0.72, dz, bayW * 0.92, 0.07, 0.68, 0, 0, 0, pick);
    for (const side of [-1, 1]) {
      b.add("box", "std", theme.trim, dx + side * (bayW * 0.43), 0.36, dz, 0.07, 0.7, 0.56, 0, 0, 0, pick);
    }
    // 모니터 받침 + 베젤 + 발광 화면 (고사양형/3티어는 보조 모니터 추가)
    const monZ = dz - s.dirZ * 0.18;
    b.add("cyl6", "std", P.plum, dx, 0.84, monZ, 0.11, 0.16, 0.11, 0, 0, 0, pick);
    b.add("box", "std", P.plum, dx, 1.11, monZ, 0.82, 0.48, 0.06, rot, 0, 0, pick);
    const scrCol = mishap
      ? (i % 2 ? "#7B7290" : "#E8BE7A")
      : occupied
        ? GAME_GLOWS[(i + level + tier) % GAME_GLOWS.length]
        : (night ? theme.screenNight : theme.screenDay);
    b.add("box", occupied || night ? "glow" : "std", scrCol, dx, 1.11, monZ + s.dirZ * 0.036, 0.7, 0.38, 0.02, rot, 0, 0, pick);
    if (tier >= 2 || styleKey === "tech") {
      // 게이밍 모니터 뒷면 RGB 포인트 띠 (카메라에서 뒷줄 모니터가 더 돋보이게)
      b.add("box", mishap ? "std" : "glow", mishap ? "#8C829E" : styleAcc.glow, dx, 1.13, monZ - s.dirZ * 0.036, 0.42, 0.06, 0.02, rot, 0, 0, pick);
    }

    if (tier >= 3 || styleKey === "tech") {
      const subX = dx + (s.dirZ > 0 ? -0.44 : 0.44);
      b.add("box", "std", P.plum, subX, 1.07, monZ + s.dirZ * 0.08, 0.34, 0.38, 0.05, rot + s.dirZ * 0.36, 0, 0, pick);
      b.add("box", "glow", mishap ? "#8C829E" : styleAcc.glow, subX, 1.07, monZ + s.dirZ * 0.1, 0.26, 0.28, 0.02, rot + s.dirZ * 0.36, 0, 0, pick);
    }

    // 키보드 패드 + 크림 키보드 + PC 본체 + LED 띠
    const padZ = dz + s.dirZ * 0.16;
    b.add("box", "std", P.plum, dx, 0.765, padZ, 0.88, 0.014, 0.28, 0, 0, 0, pick);
    b.add("box", "std", P.cream, dx - 0.06, 0.782, padZ, 0.5, 0.028, 0.16, 0, 0, 0, pick);
    const towerX = dx + bayW * 0.31;
    b.add("box", "std", tier >= 3 ? P.butter : tier === 2 ? P.pink : P.lavender, towerX, 0.28, dz - s.dirZ * 0.04, 0.22, 0.56, 0.44, 0, 0, 0, pick);
    if (tier >= 2) {
      b.add("box", mishap ? "std" : "glow", mishap ? "#8C829E" : styleAcc.glow, towerX, 0.32, dz + s.dirZ * 0.19, 0.06, 0.38, 0.02, 0, 0, 0, pick);
    }

    // 게이밍 의자 (받침 · 쿠션 · 등받이 · 목 베개 — 본 매장과 동일 높이 y=0.44)
    b.add("plane", "shade", P.white, cx, 0.02, cz, 0.9, 1, 0.9);
    b.add("cyl", "std", P.plum, cx, 0.04, cz, 0.52, 0.06, 0.52, 0, 0, 0, pick);
    b.add("cyl", "std", P.plum, cx, 0.22, cz, 0.07, 0.34, 0.07, 0, 0, 0, pick);
    b.add("ball", "plush", theme.chair, cx, 0.44, cz, 0.62, 0.2, 0.58, rot, 0, 0, pick);
    const backZ = cz + s.dirZ * 0.26;
    b.add("box", "plush", theme.chair, cx, 0.84, backZ, 0.54, 0.7, 0.12, rot, 0.08, 0, pick);
    b.add("ball", "plush", P.white, cx, 1.08, backZ, 0.4, 0.18, 0.14, rot, 0.08, 0, pick);
  }

  // 5) 우측 구석 소품 (Lv.1 대기 벤치 · Lv.2+ 무인 키오스크 · 화분)
  addPlant(b, rx + 5.55, oz - 2.02, 0.88, pick);
  if (level <= 1) {
    // 폭신한 대기 벤치
    b.add("box", "std", P.woodDeep, rx + 5.28, 0.17, oz + 1.1, 0.86, 0.32, 1.6, 0, 0, 0, pick);
    b.add("box", "plush", theme.chair, rx + 5.24, 0.39, oz + 1.1, 0.8, 0.16, 1.54, 0, 0, 0, pick);
    b.add("ball", "plush", theme.accent, rx + 5.36, 0.56, oz + 0.65, 0.32, 0.28, 0.38, 0, 0, 0, pick);
  } else {
    // 무인 키오스크 + 홍보 입간판
    b.add("box", "std", theme.trim, rx + 5.36, 0.74, oz + 1.15, 0.62, 1.48, 0.72, 0, 0, 0, pick);
    b.add("box", "glow", mishap ? "#A49BB2" : P.mint, rx + 5.04, 1.08, oz + 1.15, 0.04, 0.58, 0.52, 0, 0, 0, pick);
    b.add("box", "std", P.cream, rx + 5.36, 1.52, oz + 1.15, 0.68, 0.1, 0.78, 0, 0, 0, pick);
  }

  // 6) 옥상 입체 조형 간판 (-Z 파라펫 위, +Z 카메라 방향 & -Z 도로 방향 양면 입체 심볼)
  const signY = wallH + 0.86;
  const signZ = oz - 2.52;
  for (const px of [-2.2, 2.2]) {
    b.add("box", "std", theme.trim, ox + px, wallH + 0.25, signZ, 0.2, 0.5, 0.2, 0, 0, 0, pick);
  }
  b.add("box", "std", theme.sign, ox, signY, signZ, 6.2, 1.28, 0.26, 0, 0, 0, pick);
  b.add("box", "std", P.cream, ox, signY, signZ, 5.84, 1.02, 0.3, 0, 0, 0, pick);
  b.add("box", litMat, mishap ? "#A8A0B8" : (night ? "#FFF1D4" : theme.wall), ox, signY, signZ, 5.58, 0.84, 0.32, 0, 0, 0, pick);
  // 간판 테두리 꼬마전구 5개
  for (let i = 0; i < 5; i++) {
    const mx = ox - 2.2 + i * 1.1;
    b.add("ball", mishap ? "std" : "glow", mishap ? "#9E95B0" : P.amber, mx, signY + 0.58, signZ + 0.15, 0.12, 0.12, 0.08, 0, 0, 0, pick);
  }
  addSignEmblem(b, level, tier, styleKey, ox, signY, signZ, night, mishap, pick);

  // 7) 성격·이벤트·사고 연출 (모두 RIVAL_FOOTPRINT 경계 안쪽)
  if (promo === "pricewar" || styleKey === "budget") {
    // 할인 입간판 (입구 앞)
    b.add("box", "std", P.woodDeep, rx + 3.7, 0.44, oz - 1.9, 0.56, 0.84, 0.12, 0.3, 0, 0, pick);
    b.add("box", "std", promo === "pricewar" ? P.coral : P.butter, rx + 3.7, 0.48, oz - 1.84, 0.46, 0.58, 0.04, 0.3, 0, 0, pick);
  }
  if (promo === "pricewar") {
    // 가격 전쟁 코랄 현수막 (-Z 벽 상단)
    b.add("box", "std", P.coral, ox, wallH - 0.28, oz - 2.38, 6.8, 0.44, 0.08, 0, 0, 0, pick);
    b.add("box", "glow", P.butter, ox, wallH - 0.28, oz - 2.33, 5.2, 0.18, 0.03, 0, 0, 0, pick);
  }
  if (promo === "event" || promo === "opening" || styleKey === "showman") {
    // 선물 상자 진열대 (우측 입구 옆)
    b.add("box", "std", P.pink, rx + 5.4, 0.22, oz + 0.1, 0.52, 0.44, 0.52, 0.15, 0, 0, pick);
    b.add("box", "std", P.butter, rx + 5.4, 0.24, oz + 0.1, 0.56, 0.08, 0.14, 0.15, 0, 0, pick);
    b.add("box", "std", P.mint, rx + 5.38, 0.58, oz + 0.1, 0.34, 0.28, 0.34, -0.2, 0, 0, pick);
  }
  if (promo === "event" || promo === "opening") {
    for (const side of [-1, 1]) {
      const bx = ox + side * (HW - 0.53);
      b.add("cyl", "std", P.white, bx, 1.15, oz - 2.15, 0.06, 2.3, 0.06, 0, 0, 0, pick);
      for (let k = 0; k < 3; k++) {
        b.add("ball", "plush", [P.pink, P.butter, P.mint][k], bx + (k - 1) * 0.26, 2.35 + (k % 2) * 0.22, oz - 2.15, 0.34, 0.4, 0.34, 0, 0, 0, pick);
      }
    }
  }
  if (promo === "opening") {
    // 개업 축하 화환
    for (const wx of [rx + 4.05, rx + 5.75]) {
      b.add("cyl", "std", P.woodDeep, wx, 0.55, oz - 1.95, 0.08, 1.1, 0.08, 0, 0, 0, pick);
      b.add("ring", "plush", P.leaf, wx, 1.24, oz - 1.95, 0.62, 0.62, 0.4, 0, 0, 0, pick);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        b.add("ball", "plush", [P.pink, P.butter, P.lavender, P.coral][k], wx + Math.cos(a) * 0.28, 1.24 + Math.sin(a) * 0.28, oz - 1.9, 0.18, 0.18, 0.14, 0, 0, 0, pick);
      }
    }
  }
  if (promo === "tourney") {
    // 유행 게임 대회 트로피 아치 + 스포트라이트
    b.add("cyl", "std", P.plum, rx + 5.25, 0.38, oz - 0.85, 0.42, 0.76, 0.42, 0, 0, 0, pick);
    b.add("cyl", "plush", P.gold, rx + 5.25, 0.98, oz - 0.85, 0.28, 0.38, 0.28, 0, 0, 0, pick);
    b.add("star", "glow", P.amber, rx + 5.25, 1.32, oz - 0.85, 0.36, 0.36, 0.16, 0, 0, 0, pick);
    for (const lx of [-2.4, 2.4]) {
      b.add("cone", "ghost", P.amber, ox + lx, wallH - 0.25, oz - 2.25, 0.75, 0.9, 0.75, 0, 0.25, 0, pick);
    }
  }
  if (mishap) {
    // 사고 경고 콘 + 지붕 위 먹구름과 번개 불꽃
    b.add("cone", "plush", P.amber, lx - 3.15, 0.25, oz + 0.5, 0.36, 0.5, 0.36, 0, 0, 0, pick);
    b.add("ball", "plush", P.storm, ox - 0.4, signY + 1.32, signZ + 0.2, 0.95, 0.54, 0.66, 0, 0, 0, pick);
    b.add("ball", "plush", P.storm, ox + 0.38, signY + 1.24, signZ + 0.2, 0.72, 0.46, 0.58, 0, 0, 0, pick);
    b.add("flame", "glow", P.coral, ox + 0.05, signY + 0.94, signZ + 0.25, 0.24, 0.42, 0.24, 0, 0, -0.25, pick);
  }

  return true;
}
