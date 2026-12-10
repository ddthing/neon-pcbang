// 길모퉁이 PC방 — 옷장 꾸미기 파츠 20종(공용 8종 + 인기 종족 전용 12종) 3D 로우폴리 모델
// STYLE_GUIDE.md (NDS Soft Low-Poly Plushie 매트 셰이더 · 1.5~2등신 SD · 실루엣 구분 · 순흑/PBR 금지) 준수.
// 순수 데이터 + Batch.add() 드로잉 헬퍼만 포함하며 Three.js 객체를 직접 생성하지 않는다.

export const COSMETIC_PALETTE = {
  butter: "#F7D478",
  gold: "#E8BC5D",
  amber: "#E5A54B",
  honey: "#F2C464",
  woodWarm: "#DFB88C",
  woodDeep: "#B5855A",
  pink: "#F4B4CB",
  pinkDeep: "#DE7C9C",
  coral: "#ED8E96",
  mint: "#B8E0D2",
  mintDeep: "#7CB79C",
  lavender: "#C8B6E2",
  lavenderDeep: "#9D84C8",
  sky: "#BBE2F5",
  ice: "#9BD5F2",
  iceGlow: "#E4F7FF",
  cream: "#FFF7EB",
  white: "#FFFDF8",
  plum: "#5B4E6B",
  cocoa: "#7D5843",
  acornCap: "#8C6348",
  leafGreen: "#8FC99E",
  carrot: "#F09458",
  carrotLeaf: "#7AC08B",
  flameCyan: "#A4EFE4",
  flameLilac: "#CBB8F4",
};

/**
 * 꾸미기 파츠 카탈로그 20종 (전부 상시 판매: limited === false).
 * 공용 8종(300~800G) + 인기 종족 전용 12종(500~1,200G · 곰/고양이/다람쥐/여우(tiger)/토끼/펭귄).
 */
export const COSMETIC_PARTS_CATALOG = [
  // ── 공용 파츠 8종 (300 ~ 800G) ───────────────────────────────────────────
  {
    id: "cp_univ_star_halo",
    name: "별빛 헤일로",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "head",
    anchor: "head",
    suggestedCost: 650,
    limited: false,
    desc: "머리 위로 둥실 떠 있는 샴페인 골드 빛의 링과 큰 별 장식",
  },
  {
    id: "cp_univ_propeller_cap",
    name: "프로펠러 캡",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "head",
    anchor: "head",
    suggestedCost: 420,
    limited: false,
    desc: "앞챙이 도드라진 파스텔 모자 꼭대기에 2날개 바람개비가 빙글빙글",
  },
  {
    id: "cp_univ_star_shades",
    name: "스타 선글라스",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "face",
    anchor: "head",
    suggestedCost: 380,
    limited: false,
    desc: "얼굴 윤곽 바깥으로 뾰족하게 뻗어 나오는 오버사이즈 별 모양 선글라스",
  },
  {
    id: "cp_univ_monocle_chain",
    name: "황금 단안경",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "face",
    anchor: "head",
    suggestedCost: 320,
    limited: false,
    desc: "오른쪽 눈만 감싸는 큼직한 금테 단안경과 뺨 옆으로 늘어진 구슬 체인",
  },
  {
    id: "cp_univ_cloud_cape",
    name: "구름 숄 망토",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "neck",
    anchor: "body",
    suggestedCost: 580,
    limited: false,
    desc: "어깨 양옆으로 몽글몽글 뻗은 구름 칼라와 등 뒤의 포근한 숄 망토",
  },
  {
    id: "cp_univ_star_backpack",
    name: "별빛 인형 배낭",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "back",
    anchor: "body",
    suggestedCost: 520,
    limited: false,
    desc: "다섯 꼭짓점이 시원하게 드러나는 커다란 봉제 별 배낭",
  },
  {
    id: "cp_univ_angel_wings",
    name: "천사 깃털 날개",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "back",
    anchor: "body",
    suggestedCost: 780,
    limited: false,
    desc: "어깨 너머로 3단 깃털이 시원하게 펼쳐지는 폭신한 천사 날개",
  },
  {
    id: "cp_univ_plush_ribbon_back",
    name: "왕리본 등 장식",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "back",
    anchor: "body",
    suggestedCost: 480,
    limited: false,
    desc: "등 양옆으로 크게 퍼지는 봉제 왕리본과 하트 매듭 장식",
  },

  // ── 인기 종족 전용 파츠 12종 (500 ~ 1,200G) ───────────────────────────────
  {
    id: "cp_bear_honey_pot_hat",
    name: "꿀단지 모자",
    scope: "species",
    species: "bear",
    speciesLabel: "곰",
    slot: "head",
    anchor: "head",
    suggestedCost: 720,
    limited: false,
    desc: "둥근 곰 귀 사이에 쏙 올라앉은 황금 꿀단지와 비스듬히 꽂힌 꿀스푼",
  },
  {
    id: "cp_bear_honey_backpack",
    name: "벌꿀통 배낭",
    scope: "species",
    species: "bear",
    speciesLabel: "곰",
    slot: "back",
    anchor: "body",
    suggestedCost: 850,
    limited: false,
    desc: "꿀이 넘실대는 오크 꿀통 배낭과 오른쪽 위를 맴도는 아기 꿀벌",
  },
  {
    id: "cp_cat_bell_collar",
    name: "황금 방울 목걸이",
    scope: "species",
    species: "cat",
    speciesLabel: "고양이",
    slot: "neck",
    anchor: "body",
    suggestedCost: 550,
    limited: false,
    desc: "코랄 목줄 앞쪽으로 달랑달랑 튀어나온 큼직한 황금 방울과 리본 끝",
  },
  {
    id: "cp_cat_fish_hat",
    name: "붕어빵 머리장식",
    scope: "species",
    species: "cat",
    speciesLabel: "고양이",
    slot: "head",
    anchor: "head",
    suggestedCost: 920,
    limited: false,
    desc: "고양이 귀 위로 지느러미와 두 갈래 꼬리가 뻗은 통통한 붕어빵 봉제 모자",
  },
  {
    id: "cp_squirrel_acorn_beret",
    name: "도토리 껍질 모자",
    scope: "species",
    species: "squirrel",
    speciesLabel: "다람쥐",
    slot: "head",
    anchor: "head",
    suggestedCost: 640,
    limited: false,
    desc: "볼록한 도토리 껍질 모자 위에 굵은 꼭지와 참나무 잎사귀가 돋은 베레모",
  },
  {
    id: "cp_squirrel_nut_satchel",
    name: "도토리 포대 배낭",
    scope: "species",
    species: "squirrel",
    speciesLabel: "다람쥐",
    slot: "back",
    anchor: "body",
    suggestedCost: 880,
    limited: false,
    desc: "풍성한 다람쥐 꼬리를 피해 오른쪽 옆구리로 비스듬히 멘 도토리 포대 가방",
  },
  {
    id: "cp_fox_spirit_mask",
    name: "여우 가면 머리띠",
    scope: "species",
    species: "tiger",
    speciesLabel: "여우",
    slot: "head",
    anchor: "head",
    suggestedCost: 1120,
    limited: false,
    desc: "여우 귀 옆 관자놀이에 비스듬히 얹은 축제 여우 가면과 늘어뜨린 술",
  },
  {
    id: "cp_fox_willow_flame",
    name: "여우구슬 도깨비불",
    scope: "species",
    species: "tiger",
    speciesLabel: "여우",
    slot: "tail",
    anchor: "tail",
    suggestedCost: 1180,
    limited: false,
    desc: "여우 꼬리 양옆 허공에 둥실 떠서 일렁이는 민트·라일락 빛 도깨비불 3방울",
  },
  {
    id: "cp_bunny_ear_ribbons",
    name: "토끼 귀 리본 한 쌍",
    scope: "species",
    species: "bunny",
    speciesLabel: "토끼",
    slot: "ear",
    anchor: "ear",
    suggestedCost: 580,
    limited: false,
    desc: "긴 토끼 귀 양옆 바깥으로 시원하게 뻗어 함께 흔들리는 왕리본 한 쌍",
  },
  {
    id: "cp_bunny_carrot_pack",
    name: "당근 봉제 배낭",
    scope: "species",
    species: "bunny",
    speciesLabel: "토끼",
    slot: "back",
    anchor: "body",
    suggestedCost: 960,
    limited: false,
    desc: "어깨 위쪽으로 초록 잎 줄기가 솟아오른 큼직한 대각선 당근 배낭",
  },
  {
    id: "cp_penguin_ice_crown",
    name: "얼음 결정 티아라",
    scope: "species",
    species: "penguin",
    speciesLabel: "펭귄",
    slot: "head",
    anchor: "head",
    suggestedCost: 1080,
    limited: false,
    desc: "둥근 펭귄 머리 위에 세 개의 뾰족한 수정 결정과 별이 솟은 얼음 왕관",
  },
  {
    id: "cp_penguin_snow_tube",
    name: "눈꽃 튜브 링",
    scope: "species",
    species: "penguin",
    speciesLabel: "펭귄",
    slot: "body",
    anchor: "body",
    suggestedCost: 760,
    limited: false,
    desc: "팔 바깥까지 감싸는 포근한 아기 펭귄 뱃머리 장식 눈꽃 구명 튜브",
  },
  // ── 신년 한정 2종 (제야의 종 행, 클로드 12-07): 팔지 않고 새해 첫 주(1/1~1/7)에 접속하면 받는다 ──
  {
    id: "cp_newyear_wool_hat",
    name: "2027 양털 모자",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "head",
    anchor: "head",
    suggestedCost: 0,
    limited: true,
    desc: "2027 양의 해 기념. 몽글몽글한 양털 뭉치에 작은 뿔이 달린 포근한 모자",
  },
  {
    id: "cp_national_taegeuk_flag",
    name: "손 태극기",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "back",
    anchor: "body",
    suggestedCost: 0,
    limited: true,
    desc: "삼일절·광복절 기념. 어깨 너머로 살랑이는 작은 태극기",
  },
  {
    id: "cp_seol_hanbok",
    name: "설빔 저고리",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "body",
    anchor: "body",
    suggestedCost: 0,
    limited: true,
    desc: "설 연휴 기념. 하얀 동정에 다홍 고름을 길게 늘어뜨린 고운 저고리",
  },
  {
    id: "cp_newyear_lucky_pouch",
    name: "2027 복주머니",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "neck",
    anchor: "body",
    suggestedCost: 0,
    limited: true,
    desc: "2027 새해 기념. 금빛 끈으로 목에 건 통통한 다홍 복주머니",
  },
  // ── 크리스마스 한정 6종 (제미나이 모델 12-09, 클로드 통합): 팔지 않고 12/18~12/31 영업 마감마다 하나씩 받는다 (tycoon-xmas.mjs) ──
  {
    id: "cp_xmas_snowman_hat",
    name: "눈사람 모자",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "head",
    anchor: "head",
    suggestedCost: 0,
    limited: true,
    desc: "눈 뭉치 위에 얹은 큰 자두색 실크햇. 호랑가시 잎과 열매 장식",
  },
  {
    id: "cp_xmas_carrot_nose",
    name: "당근 코",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "face",
    anchor: "head",
    suggestedCost: 0,
    limited: true,
    desc: "얼굴에 쏙 꽂은 눈사람 당근 코",
  },
  {
    id: "cp_xmas_snowman_suit",
    name: "눈사람 옷",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "body",
    anchor: "body",
    suggestedCost: 0,
    limited: true,
    desc: "눈덩이 몸통에 자두색 단추 셋, 코랄·민트 줄무늬 목도리",
  },
  {
    id: "cp_xmas_antler_band",
    name: "루돌프 뿔 머리띠",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "head",
    anchor: "head",
    suggestedCost: 0,
    limited: true,
    desc: "코랄 머리띠에 세 갈래 사슴뿔과 금방울",
  },
  {
    id: "cp_xmas_rudolph_nose",
    name: "루돌프 빨간 코",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "face",
    anchor: "head",
    suggestedCost: 0,
    limited: true,
    desc: "어두운 밤에도 빛나는 동그란 빨간 코",
  },
  {
    id: "cp_xmas_rudolph_suit",
    name: "루돌프 옷",
    scope: "universal",
    species: null,
    speciesLabel: "공용",
    slot: "body",
    anchor: "body",
    suggestedCost: 0,
    limited: true,
    desc: "따뜻한 갈색 순록 옷에 크림 배털, 금빛 방울 목줄",
  },
];

/** 귀를 모자 속에 넣는 파츠 (12-09 사용자: 옆에서 보면 긴·뾰족한 귀가 실크햇을 뚫고 나옴). 종족 → 숨김 */
export const PART_HIDES_EARS = Object.freeze({
  cp_xmas_snowman_hat: new Set(["bunny", "cat", "tiger"]),
});
export function partsHideEars(partIds, species) {
  if (!Array.isArray(partIds)) return false;
  return partIds.some((p) => {
    const id = typeof p === "string" ? p : p?.id;
    return PART_HIDES_EARS[id]?.has(species) || LAB.hideEars.has(id);
  });
}

export const COSMETIC_PART_BY_ID = new Map(COSMETIC_PARTS_CATALOG.map((p) => [p.id, p]));

/**
 * 의상 미리보기(테스트 서버 /outfit-lab.html) 전용 임시 파츠. 웹 제미나이가 그린 case 코드를 붙여 넣으면
 * 그 페이지가 setOutfitLab 으로 등록해 실제 캐릭터 11종에 입혀 본다. 게임 화면은 이 함수를 부르지 않는다(비어 있으면 아무 일 없음).
 * parts: [{ id, anchor: "head" | "body", sleeve?: "#hex", hideEars?: bool, hideTail?: bool }]
 * head(b, C, y, faceZ, look, id, t) / body(b, C, bodyY, sb, fz, bz, look, id, t): 붙여 넣은 case 묶음을 감싼 함수
 */
const LAB = { head: null, body: null, ids: new Set(), saved: new Map(), sleeve: new Map(), hideEars: new Set(), hideTail: new Set() };
export function setOutfitLab({ parts = [], head = null, body = null } = {}) {
  for (const id of LAB.ids) {
    if (LAB.saved.has(id)) COSMETIC_PART_BY_ID.set(id, LAB.saved.get(id));
    else COSMETIC_PART_BY_ID.delete(id);
  }
  LAB.ids.clear(); LAB.saved.clear(); LAB.sleeve.clear(); LAB.hideEars.clear(); LAB.hideTail.clear();
  LAB.head = head;
  LAB.body = body;
  for (const p of parts) {
    if (!p?.id || (p.anchor !== "head" && p.anchor !== "body")) continue;
    if (COSMETIC_PART_BY_ID.has(p.id)) LAB.saved.set(p.id, COSMETIC_PART_BY_ID.get(p.id));
    COSMETIC_PART_BY_ID.set(p.id, { id: p.id, name: p.id, scope: "universal", species: null, slot: p.anchor, anchor: p.anchor, suggestedCost: 0, limited: true, desc: "" });
    LAB.ids.add(p.id);
    if (p.sleeve) LAB.sleeve.set(p.id, p.sleeve);
    if (p.hideEars) LAB.hideEars.add(p.id);
    if (p.hideTail) LAB.hideTail.add(p.id);
  }
}
/** 미리보기 파츠의 소매색 (없으면 null) */
export function labSleeve(id) {
  return LAB.sleeve.get(id) || null;
}
/** 의상 꼬리를 그린 파츠를 끼면 종족 꼬리를 숨긴다 (지금은 미리보기 파츠만) */
export function partsHideTail(partIds) {
  if (!Array.isArray(partIds) || !LAB.hideTail.size) return false;
  return partIds.some((p) => LAB.hideTail.has(typeof p === "string" ? p : p?.id));
}
export const COSMETIC_UNIVERSAL_PARTS = COSMETIC_PARTS_CATALOG.filter((p) => p.scope === "universal");
export const COSMETIC_SPECIES_PARTS = COSMETIC_PARTS_CATALOG.filter((p) => p.scope === "species");

export function isPartCompatibleWithSpecies(partOrId, species) {
  const part = typeof partOrId === "string" ? COSMETIC_PART_BY_ID.get(partOrId) : partOrId;
  if (!part) return false;
  if (!part.species) return true;
  return part.species === species;
}

export function normalizeCosmeticPartIds(parts, species = null) {
  if (!Array.isArray(parts)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of parts) {
    const id = typeof raw === "string" ? raw : raw?.id;
    if (!id || seen.has(id)) continue;
    const part = COSMETIC_PART_BY_ID.get(id);
    if (!part) continue;
    if (species && !isPartCompatibleWithSpecies(part, species)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function resolveRenderParts(partIds, species, anchor) {
  if (!Array.isArray(partIds) || !partIds.length) return [];
  const out = [];
  const seen = new Set();
  for (const raw of partIds) {
    const id = typeof raw === "string" ? raw : raw?.id;
    if (!id || seen.has(id)) continue;
    const part = COSMETIC_PART_BY_ID.get(id);
    if (!part || part.anchor !== anchor) continue;
    if (!isPartCompatibleWithSpecies(part, species)) continue;
    seen.add(id);
    out.push(part);
  }
  return out;
}

/**
 * 몸통(목·등·허리) 기준 꾸미기 파츠 그리기 (addCharacter 본체 transform 안)
 */
export function drawCosmeticPartsBody(b, partIds, look, bodyY, sb, t = 0) {
  const parts = resolveRenderParts(partIds, look?.species, "body");
  if (!parts.length) return 0;
  const C = COSMETIC_PALETTE;
  const fz = 0.34 * sb.sz;
  const bz = -0.36 * sb.sz;

  for (const part of parts) {
    if (LAB.ids.has(part.id)) {
      LAB.body?.(b, C, bodyY, sb, fz, bz, look, part.id, t);
      continue;
    }
    switch (part.id) {
      case "cp_univ_cloud_cape": {
        // 어깨 양옆 바깥으로 크게 뻗는 6개 구름 칼라 + 등 뒤 부채꼴 구름 망토
        for (let i = 0; i < 6; i++) {
          const a = -2.2 + (i / 5) * 4.4;
          const cx = Math.sin(a) * 0.52 * sb.sx;
          const cz = Math.cos(a) * 0.38 * sb.sz;
          b.add("ball", "plush", C.white, cx, bodyY + 0.21 * sb.sy, cz, 0.32, 0.25, 0.28);
        }
        b.add("ball", "plush", C.cream, 0, bodyY + 0.04 * sb.sy, bz - 0.08, 1.06 * sb.sx, 0.5 * sb.sy, 0.4 * sb.sz);
        for (const s of [-1, 1]) {
          b.add("ball", "plush", C.sky, s * 0.46 * sb.sx, bodyY - 0.02 * sb.sy, bz - 0.08, 0.44, 0.4, 0.32);
        }
        b.add("star", "glow", C.butter, 0, bodyY + 0.16 * sb.sy, fz + 0.02, 0.18, 0.18, 0.08);
        break;
      }
      case "cp_univ_star_backpack": {
        // 다섯 꼭짓점이 어깨·양옆으로 시원하게 돌출되는 초대형 별 배낭
        for (const s of [-1, 1]) {
          b.add("pill", "plush", C.cream, s * 0.22 * sb.sx, bodyY + 0.08 * sb.sy, 0.18 * sb.sz, 0.06, 0.32 * sb.sy, 0.22, 0, -0.15);
        }
        b.add("star", "plush", C.butter, 0, bodyY + 0.22 * sb.sy, bz - 0.18, 1.22, 1.22, 0.46);
        b.add("star", "plush", C.pink, 0, bodyY + 0.22 * sb.sy, bz - 0.32, 0.58, 0.58, 0.16);
        b.add("ring", "plush", C.gold, 0, bodyY + 0.64 * sb.sy, bz - 0.14, 0.24, 0.24, 0.2);
        break;
      }
      case "cp_univ_angel_wings": {
        // 정면·측면 모두에서 어깨 너머로 크게 펼쳐지는 3단 깃털 날개
        const flap = Math.sin(t * 3.4) * 0.07;
        for (const s of [-1, 1]) {
          b.add("pill", "plush", C.white, s * 0.62 * sb.sx, bodyY + 0.48 * sb.sy, bz - 0.12, 0.24, 0.76, 0.14, s * 0.18, 0, -s * (0.92 + flap));
          b.add("pill", "plush", C.cream, s * 0.78 * sb.sx, bodyY + 0.3 * sb.sy, bz - 0.13, 0.22, 0.66, 0.12, s * 0.16, 0, -s * (1.18 + flap));
          b.add("pill", "plush", C.sky, s * 0.64 * sb.sx, bodyY + 0.12 * sb.sy, bz - 0.14, 0.18, 0.52, 0.11, s * 0.14, 0, -s * (1.42 + flap));
        }
        b.add("heart", "plush", C.gold, 0, bodyY + 0.22 * sb.sy, bz - 0.06, 0.24, 0.24, 0.12);
        break;
      }
      case "cp_univ_plush_ribbon_back": {
        // 정면에서도 양옆 날개가 또렷이 뻗어 나오는 초대형 왕리본
        for (const s of [-1, 1]) {
          b.add("ball", "plush", C.pink, s * 0.48 * sb.sx, bodyY + 0.24 * sb.sy, bz - 0.1, 0.68, 0.46, 0.22, 0, 0, -s * 0.34);
          b.add("pill", "plush", C.pinkDeep, s * 0.42 * sb.sx, bodyY - 0.12 * sb.sy, bz - 0.12, 0.15, 0.58, 0.1, 0, 0, s * 0.52);
        }
        b.add("heart", "plush", C.cream, 0, bodyY + 0.2 * sb.sy, bz - 0.17, 0.28, 0.28, 0.14);
        break;
      }
      case "cp_bear_honey_backpack": {
        // 오크 벌꿀통 + 넘치는 꿀 돔 + 허공 바깥에서 맴도는 꿀벌
        b.add("cyl6", "plush", C.woodWarm, 0, bodyY + 0.06 * sb.sy, bz - 0.1, 0.52, 0.5, 0.52);
        b.add("ring", "plush", C.woodDeep, 0, bodyY - 0.08 * sb.sy, bz - 0.1, 0.54, 0.54, 0.46, 0, Math.PI / 2);
        b.add("ring", "plush", C.woodDeep, 0, bodyY + 0.2 * sb.sy, bz - 0.1, 0.54, 0.54, 0.46, 0, Math.PI / 2);
        b.add("dome", "plush", C.butter, 0, bodyY + 0.31 * sb.sy, bz - 0.1, 0.46, 0.26, 0.46);
        const bx = 0.64 * sb.sx, by = bodyY + 0.5 * sb.sy + Math.sin(t * 4.5) * 0.04, bzz = bz - 0.02;
        b.add("ball", "plush", C.butter, bx, by, bzz, 0.24, 0.19, 0.22);
        b.add("ring", "plush", C.cocoa, bx, by, bzz, 0.22, 0.2, 0.24);
        b.add("earCat", "glass", C.white, bx - 0.09, by + 0.14, bzz, 0.18, 0.22, 0.06, 0, 0, 0.55);
        b.add("earCat", "glass", C.white, bx + 0.09, by + 0.14, bzz, 0.18, 0.22, 0.06, 0, 0, -0.55);
        break;
      }
      case "cp_newyear_lucky_pouch": {
        // 금빛 목끈 + 가슴 앞 통통한 다홍 복주머니 (윗단 주름 · 금 매듭 · 술)
        b.add("ring", "plush", C.gold, 0, bodyY + 0.23 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.5, 0, Math.PI / 2);
        b.add("ball", "plush", C.coral, 0, bodyY + 0.02 * sb.sy, fz + 0.14, 0.36, 0.34, 0.26);
        b.add("cyl", "plush", C.pinkDeep, 0, bodyY + 0.2 * sb.sy, fz + 0.14, 0.24, 0.1, 0.18);
        b.add("ball", "plush", C.gold, 0, bodyY + 0.15 * sb.sy, fz + 0.24, 0.1, 0.1, 0.08);
        b.add("ball", "plush", C.butter, 0, bodyY + 0.02 * sb.sy, fz + 0.27, 0.12, 0.12, 0.05);
        for (const s of [-1, 1]) b.add("pill", "plush", C.gold, s * 0.07, bodyY + 0.09 * sb.sy, fz + 0.25, 0.04, 0.14, 0.04, 0, 0, s * 0.5);
        break;
      }
      case "cp_national_taegeuk_flag": {
        // 어깨 너머 작은 태극기: 나무 깃대 + 금 깃봉 + 태극기 천
        // 등에 사선 멜빵 띠로 고정(허공에 뜨지 않게) + 천은 깃대 쪽 끝을 경첩 삼아 흔들린다 (제미나이 검수 12-08)
        const px = 0.5 * sb.sx, py = bodyY + 0.44 * sb.sy, pz = bz - 0.06;
        const sway = Math.sin(t * 3) * 0.06;
        const dx = Math.cos(sway) * 0.31, dz = -Math.sin(sway) * 0.31;
        b.add("ring", "plush", C.woodWarm, 0, bodyY + 0.14 * sb.sy, 0, 0.64 * sb.sx, 0.64 * sb.sz, 0.4, 0, 1.15, 0.35);
        b.add("cyl", "plush", C.woodDeep, px, py, pz, 0.05, 0.96, 0.05, 0, 0, -0.08);
        b.add("ball", "plush", C.gold, px + 0.04, py + 0.49, pz, 0.1, 0.1, 0.1);
        // 천은 규격대로 그린 태극기 텍스처 한 장 (렌더러 createTaegeukTexture)
        b.add("plane", "flag", C.white, px + dx + 0.02, py + 0.28, pz + dz, 0.6, 1, 0.4, sway, Math.PI / 2);
        break;
      }
      case "cp_seol_hanbok": {
        // 22차 제미나이 재설계 (12-09 사용자 「너 한복이 뭔지 모름?」): 다홍빛 치마(하체) + 짧은 연노랑 저고리(상체) 2단 구성
        // 소매는 렌더러가 저고리 색으로 칠한다 (hasHanbokTop · HANBOK_SLEEVE)
        // (클로드 반영 검수: 치마가 짧아 멜빵바지 밑단이 보여 아래로 늘림 0.56 → 0.66, 중심 -0.05 → -0.09)
        b.add("outfitShell", "plush", "#EC7B66", 0, bodyY - 0.09 * sb.sy, 0, 0.8 * sb.sx, 0.66 * sb.sy, 0.8 * sb.sz);
        b.add("outfitShell", "plush", "#F7E3A8", 0, bodyY + 0.12 * sb.sy, 0, 0.78 * sb.sx, 0.3 * sb.sy, 0.78 * sb.sz);
        // 사진처럼 목에서 가슴 중앙으로 모이는 V자 다홍 깃 + 안쪽 하얀 동정 (rz 부호 교정: -s)
        for (const s of [-1, 1]) {
          b.add("pill", "plush", "#C45B62", s * 0.105 * sb.sx, bodyY + 0.14 * sb.sy, fz * 1.04, 0.11, 0.24 * sb.sy, 0.08, s * 0.24, -0.42, -s * 0.46);
          b.add("pill", "plush", C.white, s * 0.068 * sb.sx, bodyY + 0.155 * sb.sy, fz * 1.07, 0.08, 0.21 * sb.sy, 0.08, s * 0.16, -0.42, -s * 0.46);
        }
        // V자 끝 살구빛 고름 매듭 + 한쪽 리본 고 + 치마 위로 길게 내려오는 가닥
        // (클로드 반영 검수: 옆에서 보면 고름이 몸에서 떠 앞으로 튀어나와 몸판 쪽으로 붙임 fz × 1.2~1.26 → 1.08~1.12)
        b.add("ball", "plush", "#F5B79E", 0.04 * sb.sx, bodyY + 0.045 * sb.sy, fz * 1.12, 0.11, 0.1, 0.09);
        b.add("pill", "plush", "#F5B79E", -0.06 * sb.sx, bodyY + 0.065 * sb.sy, fz * 1.09, 0.1, 0.18 * sb.sx, 0.08, -0.15, -0.35, 1.15);
        b.add("pill", "plush", "#F5B79E", 0.12 * sb.sx, bodyY - 0.1 * sb.sy, fz * 1.1, 0.1, 0.34 * sb.sy, 0.08, 0.3, -0.2, 0.42);
        break;
      }
      case "cp_cat_bell_collar": {
        // 고양이용 코랄 목줄 + 좌우 크게 뻗은 리본 날개 + 앞으로 돌출된 황금 방울
        b.add("ring", "plush", C.coral, 0, bodyY + 0.23 * sb.sy, 0, 0.64 * sb.sx, 0.64 * sb.sz, 0.68, 0, Math.PI / 2);
        for (const s of [-1, 1]) {
          b.add("ball", "plush", C.coral, s * 0.48 * sb.sx, bodyY + 0.2 * sb.sy, fz - 0.16, 0.24, 0.16, 0.14, 0, 0, -s * 0.25);
          b.add("pill", "plush", C.pinkDeep, s * 0.54 * sb.sx, bodyY + 0.08 * sb.sy, fz - 0.16, 0.09, 0.24, 0.09, 0, 0, s * 0.55);
        }
        b.add("ball", "plush", C.gold, 0, bodyY + 0.13 * sb.sy, fz + 0.15, 0.28, 0.28, 0.28);
        b.add("ball", "glow", C.butter, 0, bodyY + 0.16 * sb.sy, fz + 0.26, 0.1, 0.1, 0.06);
        break;
      }
      case "cp_squirrel_nut_satchel": {
        // 다람쥐의 큰 꼬리를 피해 오른쪽 옆구리 바깥으로 매단 도토리 포대 배낭
        b.add("ring", "plush", C.cocoa, 0.08 * sb.sx, bodyY + 0.06 * sb.sy, 0, 0.74 * sb.sx, 0.74 * sb.sz, 0.45, 0, 1.08, 0.42);
        const sx = 0.58 * sb.sx, sy = bodyY - 0.02 * sb.sy, sz = -0.05 * sb.sz;
        b.add("ball", "plush", C.cream, sx, sy, sz, 0.4, 0.46, 0.36);
        b.add("ring", "plush", C.coral, sx, sy + 0.2, sz, 0.24, 0.24, 0.42, 0, Math.PI / 2);
        b.add("ball", "plush", C.woodWarm, sx - 0.06, sy + 0.31, sz + 0.05, 0.16, 0.18, 0.16);
        b.add("dome", "plush", C.acornCap, sx - 0.06, sy + 0.36, sz + 0.05, 0.19, 0.14, 0.19);
        b.add("ball", "plush", C.woodWarm, sx + 0.09, sy + 0.29, sz - 0.06, 0.15, 0.17, 0.15);
        b.add("dome", "plush", C.acornCap, sx + 0.09, sy + 0.34, sz - 0.06, 0.18, 0.13, 0.18);
        break;
      }
      case "cp_bunny_carrot_pack": {
        // 대각선 기울인 초대형 당근 + 오른쪽 어깨 위로 크게 뻗어 오르는 3갈래 초록 잎
        for (const s of [-1, 1]) {
          b.add("pill", "plush", C.cream, s * 0.2 * sb.sx, bodyY + 0.08 * sb.sy, 0.18 * sb.sz, 0.055, 0.3 * sb.sy, 0.2, 0, -0.15);
        }
        b.add("cone", "plush", C.carrot, 0.06 * sb.sx, bodyY + 0.16 * sb.sy, bz - 0.12, 0.48, 0.96, 0.48, 0, 0.18, 2.38);
        b.add("ball", "plush", C.carrot, 0.26 * sb.sx, bodyY + 0.42 * sb.sy, bz - 0.14, 0.4, 0.3, 0.4);
        for (const [ang, len] of [[-0.22, 0.48], [-0.58, 0.58], [-0.98, 0.48]]) {
          b.add("pill", "plush", C.carrotLeaf, 0.46 * sb.sx - Math.sin(ang) * 0.16, bodyY + 0.68 * sb.sy, bz - 0.14, 0.16, len, 0.15, 0, 0.08, ang);
        }
        break;
      }
      case "cp_penguin_snow_tube": {
        // 양팔 바깥으로 넓게 돌출된 파스텔 펭귄 구명 튜브 + 왼쪽 앞 아기새 부리 뱃머리
        b.add("ring", "plush", C.ice, 0, bodyY - 0.06 * sb.sy, 0.02, 1.38 * sb.sx, 1.38 * sb.sz, 1.75, 0, Math.PI / 2);
        b.add("ring", "plush", C.white, 0, bodyY - 0.02 * sb.sy, 0.02, 1.38 * sb.sx, 1.38 * sb.sz, 0.85, 0, Math.PI / 2);
        // 아기새 머리 프로우 (앞-왼쪽)
        const px = -0.46 * sb.sx, py = bodyY + 0.05 * sb.sy, pz = 0.38 * sb.sz;
        b.add("ball", "plush", C.white, px, py, pz, 0.3, 0.28, 0.28);
        b.add("cone", "plush", C.butter, px - 0.1, py - 0.02, pz + 0.15, 0.11, 0.16, 0.11, 0.5, 1.45, 0);
        b.add("star", "plush", C.sky, 0.42 * sb.sx, bodyY - 0.04 * sb.sy, 0.38 * sb.sz, 0.22, 0.22, 0.12, 0, 0, 0.2);
        break;
      }
      case "cp_xmas_snowman_suit": {
        // 발끝(y 0.09 아래)을 남기고 몸 전체를 동그랗게 감싸는 큰 눈덩이 공
        b.add("ball", "plush", C.white, 0, bodyY + 0.06 * sb.sy, 0, 0.9 * sb.sx, 0.78 * sb.sy, 0.9 * sb.sz);
        // 공 곡면을 따라 세로로 붙은 큰 자두색 단추 3개
        b.add("ball", "plush", C.plum, 0, bodyY + 0.14 * sb.sy, 0.44 * sb.sz, 0.13, 0.13, 0.1);
        b.add("ball", "plush", C.plum, 0, bodyY + 0.01 * sb.sy, 0.446 * sb.sz, 0.13, 0.13, 0.1);
        b.add("ball", "plush", C.plum, 0, bodyY - 0.12 * sb.sy, 0.4 * sb.sz, 0.13, 0.13, 0.1);
        // 커진 눈덩이 목선에 맞춘 코랄·민트 줄무늬 목도리 + 공 옆면을 따라 늘어진 끝자락
        b.add("ring", "plush", "#E2706F", 0, bodyY + 0.22 * sb.sy, 0, 0.84 * sb.sx, 0.84 * sb.sz, 0.78, 0, Math.PI / 2, 0);
        b.add("ring", "plush", C.mint, 0, bodyY + 0.225 * sb.sy, 0, 0.86 * sb.sx, 0.86 * sb.sz, 0.26, 0, Math.PI / 2, 0);
        b.add("pill", "plush", "#E2706F", 0.21 * sb.sx, bodyY + 0.05 * sb.sy, 0.41 * sb.sz, 0.18, 0.36 * sb.sy, 0.11, 0.48, -0.05, 0.12);
        b.add("ball", "plush", C.mint, 0.23 * sb.sx, bodyY - 0.09 * sb.sy, 0.38 * sb.sz, 0.16, 0.09, 0.1, 0.48, 0.15, 0.12);
        break;
      }

      case "cp_xmas_rudolph_suit": {
        // 따뜻한 갈색 순록 몸통 + 크림 배털 + 코랄 목줄과 큰 금빛 방울
        b.add("outfitShell", "plush", "#9E6E4C", 0, bodyY, 0, 0.77 * sb.sx, 0.6 * sb.sy, 0.77 * sb.sz);
        b.add("ball", "plush", C.cream, 0, bodyY - 0.04 * sb.sy, fz * 0.92, 0.48 * sb.sx, 0.42 * sb.sy, 0.24, 0, -0.2, 0);
        b.add("ring", "plush", "#E2706F", 0, bodyY + 0.2 * sb.sy, 0, 0.67 * sb.sx, 0.67 * sb.sz, 0.45, 0, Math.PI / 2, 0);
        b.add("ball", "plush", C.gold, 0, bodyY + 0.15 * sb.sy, fz * 1.03, 0.17, 0.17, 0.16);
        b.add("ball", "plush", C.plum, 0, bodyY + 0.11 * sb.sy, fz * 1.16, 0.08, 0.08, 0.08);
        break;
      }
      default:
        break;
    }
  }
  return parts.length;
}

/**
 * 꼬리 기준 꾸미기 파츠 그리기 (addCharacter tailParts 직후)
 */
export function drawCosmeticPartsTail(b, partIds, look, bodyY, sb, tailWag = 0, t = 0) {
  const parts = resolveRenderParts(partIds, look?.species, "tail");
  if (!parts.length) return 0;
  const C = COSMETIC_PALETTE;
  const tz = sb.tailZ;

  for (const part of parts) {
    if (part.id === "cp_fox_willow_flame") {
      // 여우 꼬리 바깥 양옆·상단 허공에 떠 있는 3개의 봉제 도깨비불 (꼬리 실루엣과 겹치지 않음)
      const wisps = [
        { x: -0.68, y: bodyY + 0.38, z: tz - 0.16, s: 0.34, col: C.flameCyan, phase: 0 },
        { x: 0.66, y: bodyY + 0.48, z: tz - 0.24, s: 0.38, col: C.flameLilac, phase: 2.1 },
        { x: 0.46, y: bodyY + 0.04, z: tz - 0.44, s: 0.28, col: C.flameCyan, phase: 4.2 },
      ];
      for (const w of wisps) {
        const dy = Math.sin(t * 3.8 + w.phase) * 0.06;
        const sway = Math.cos(t * 3.1 + w.phase) * 0.05 + tailWag * 0.25;
        b.add("flame", "plush", w.col, w.x + sway, w.y + dy, w.z, w.s, w.s * 1.28, w.s, 0.2 * w.phase);
        b.add("ball", "glow", C.white, w.x + sway, w.y + dy - 0.02, w.z, w.s * 0.46, w.s * 0.5, w.s * 0.46);
      }
    }
  }
  return parts.length;
}

/**
 * 머리/얼굴 기준 꾸미기 파츠 그리기 (addCharacter hairAndHatParts 직후, earLagY 이전)
 */
export function drawCosmeticPartsHead(b, partIds, look, t = 0, dy = 0) {
  const parts = resolveRenderParts(partIds, look?.species, "head");
  if (!parts.length) return 0;
  const C = COSMETIC_PALETTE;
  const y = (v) => v + dy;
  const faceZ = look?.species === "penguin" ? 0.54 : 0.505;

  for (const part of parts) {
    if (LAB.ids.has(part.id)) {
      LAB.head?.(b, C, y, faceZ, look, part.id, t);
      continue;
    }
    switch (part.id) {
      case "cp_univ_star_halo": {
        // 모든 종 귀/모자 위로 또렷이 떠 있는 헤일로 링 + 상단 별 + 양옆 미니 별
        const bob = Math.sin(t * 2.8) * 0.03;
        b.add("ring", "glow", C.butter, 0, y(1.94 + bob), -0.02, 0.86, 0.86, 0.8, 0, Math.PI / 2 - 0.16, 0.12);
        b.add("star", "plush", C.gold, 0, y(2.04 + bob), 0.18, 0.34, 0.34, 0.16, 0, -0.1, 0);
        b.add("star", "glow", C.white, -0.54, y(1.9 + bob), 0, 0.18, 0.18, 0.1);
        b.add("star", "glow", C.white, 0.54, y(1.9 + bob), 0, 0.18, 0.18, 0.1);
        break;
      }
      case "cp_univ_propeller_cap": {
        // 앞챙 돌출 야구모 + 긴 프로펠러 기둥 + 넓은 2날개 프로펠러
        b.add("dome", "plush", C.mint, 0, y(1.48), -0.02, 0.96, 0.56, 0.94);
        b.add("disc", "plush", C.butter, 0, y(1.47), 0.42, 0.62, 0.06, 0.5, 0, 0.12);
        b.add("cyl", "plush", C.plum, 0, y(1.82), -0.02, 0.07, 0.24, 0.07);
        const spin = t * 5.2;
        b.add("pill", "plush", C.coral, 0, y(1.94), -0.02, 0.13, 0.9, 0.09, spin, Math.PI / 2);
        b.add("pill", "plush", C.butter, 0, y(1.94), -0.02, 0.13, 0.9, 0.09, spin + Math.PI / 2, Math.PI / 2);
        b.add("ball", "plush", C.white, 0, y(1.96), -0.02, 0.15, 0.15, 0.15);
        break;
      }
      case "cp_newyear_wool_hat": {
        // 양털 뭉치 모자: 귀까지 푹 덮는 풍성한 털 뭉치(긴 귀가 삐져나오지 않게 위로 높다) + 양옆 작은 뿔
        b.add("dome", "plush", C.cream, 0, y(1.44), -0.02, 1.04, 0.7, 1.02);
        b.add("ball", "plush", C.white, 0, y(1.78), -0.04, 0.9, 0.76, 0.86);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          b.add("ball", "plush", C.white, Math.sin(a) * 0.46, y(1.5), -0.02 + Math.cos(a) * 0.45, 0.34, 0.3, 0.34);
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.3;
          b.add("ball", "plush", C.white, Math.sin(a) * 0.36, y(1.78), -0.04 + Math.cos(a) * 0.34, 0.36, 0.34, 0.36);
        }
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          b.add("ball", "plush", C.white, Math.sin(a) * 0.22, y(2.02), -0.04 + Math.cos(a) * 0.2, 0.34, 0.32, 0.34);
        }
        b.add("ball", "plush", C.white, 0, y(2.16), -0.04, 0.36, 0.3, 0.36);
        for (const s of [-1, 1]) {
          b.add("ring", "plush", C.woodWarm, s * 0.58, y(1.56), 0, 0.3, 0.3, 0.6);
          b.add("ball", "plush", C.woodDeep, s * 0.58, y(1.56), 0, 0.1, 0.1, 0.1);
        }
        break;
      }
      case "cp_univ_star_shades": {
        // 얼굴 양옆 윤곽 바깥으로 별 꼭짓점이 뚜렷하게 돌출되는 오버사이즈 별 선글라스
        for (const s of [-1, 1]) {
          b.add("star", "plush", C.pinkDeep, s * 0.32, y(1.11), faceZ + 0.025, 0.64, 0.62, 0.12, 0, 0, s * 0.08);
          b.add("star", "plush", C.plum, s * 0.32, y(1.11), faceZ + 0.055, 0.38, 0.38, 0.06, 0, 0, s * 0.08);
          b.add("pill", "plush", C.pinkDeep, s * 0.45, y(1.11), faceZ - 0.18, 0.04, 0.34, 0.04, 0, Math.PI / 2, s * 0.16);
        }
        b.add("pill", "plush", C.gold, 0, y(1.12), faceZ + 0.03, 0.048, 0.18, 0.048, 0, 0, Math.PI / 2);
        break;
      }
      case "cp_univ_monocle_chain": {
        // 오른쪽 눈 대형 금테 단안경 + 뺨 바깥 허공으로 크게 휘어진 구슬 체인 + 별 참
        b.add("ring", "plush", C.gold, 0.24, y(1.09), faceZ + 0.025, 0.34, 0.34, 0.38);
        b.add("disc", "glass", C.iceGlow, 0.24, y(1.09), faceZ + 0.02, 0.28, 0.03, 0.28, 0, Math.PI / 2);
        b.add("ball", "plush", C.gold, 0.43, y(1.08), faceZ - 0.02, 0.085, 0.085, 0.085);
        const chain = [
          [0.52, 1.02, faceZ - 0.06],
          [0.64, 0.94, faceZ - 0.09],
          [0.68, 0.83, faceZ - 0.12],
          [0.62, 0.72, faceZ - 0.14],
        ];
        for (const [cx, cy, cz] of chain) {
          b.add("ball", "plush", C.butter, cx, y(cy), cz, 0.085, 0.085, 0.085);
        }
        b.add("star", "plush", C.gold, 0.66, y(0.68), faceZ - 0.14, 0.22, 0.22, 0.08);
        break;
      }
      case "cp_bear_honey_pot_hat": {
        // 곰 둥근 귀(±0.39, 1.48) 사이 정수리 위에 얹힌 꿀단지 + 비스듬히 꽂힌 꿀스푼
        b.add("ball", "plush", C.honey, 0, y(1.68), -0.02, 0.56, 0.44, 0.54);
        b.add("ring", "plush", C.cream, 0, y(1.86), -0.02, 0.46, 0.46, 0.75, 0, Math.PI / 2);
        b.add("disc", "plush", C.butter, 0, y(1.88), -0.02, 0.38, 0.06, 0.38);
        b.add("ball", "plush", C.butter, -0.14, y(1.74), 0.21, 0.12, 0.2, 0.1);
        b.add("pill", "plush", C.woodWarm, 0.22, y(2.04), -0.02, 0.075, 0.46, 0.075, 0, 0, -0.58);
        b.add("ball", "plush", C.woodDeep, 0.34, y(2.18), -0.02, 0.15, 0.15, 0.15);
        break;
      }
      case "cp_cat_fish_hat": {
        // 고양이 귀 사이 정수리에 통통한 붕어빵(타이야키) 모자 + 오른쪽 V자 꼬리지느러미 돌출
        b.add("ball", "plush", C.honey, -0.04, y(1.73), 0.01, 0.66, 0.4, 0.38, 0, 0, 0.08);
        b.add("ball", "plush", C.cream, 0.02, y(1.72), 0.17, 0.42, 0.22, 0.12);
        // 등지느러미
        b.add("earCat", "plush", C.amber, -0.04, y(1.94), 0, 0.24, 0.22, 0.12, 0, 0, 0.12);
        // 오른쪽으로 뻗은 2갈래 V자 꼬리지느러미
        b.add("earCat", "plush", C.amber, 0.44, y(1.85), 0, 0.26, 0.36, 0.14, 0, 0, -1.05);
        b.add("earCat", "plush", C.amber, 0.43, y(1.65), 0, 0.24, 0.34, 0.14, 0, 0, -2.08);
        b.add("ball", "plush", C.plum, -0.22, y(1.76), 0.16, 0.08, 0.08, 0.06);
        break;
      }
      case "cp_squirrel_acorn_beret": {
        // 도토리 껍질 돔 모자 + 굵은 꼭지 + 왼쪽 위로 뻗은 참나무 잎
        b.add("dome", "plush", C.acornCap, 0.02, y(1.6), -0.02, 0.68, 0.48, 0.66, 0, 0, -0.14);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          b.add("ball", "plush", C.cocoa, Math.cos(a) * 0.3, y(1.6), Math.sin(a) * 0.28 - 0.02, 0.16, 0.13, 0.16);
        }
        b.add("pill", "plush", C.woodDeep, 0.06, y(1.95), -0.02, 0.12, 0.3, 0.12, 0, 0, -0.22);
        b.add("earCat", "plush", C.leafGreen, -0.28, y(1.9), 0.04, 0.24, 0.38, 0.11, 0, 0, 1.18);
        break;
      }
      case "cp_fox_spirit_mask": {
        // 여우 긴 귀 옆 왼쪽 관자놀이에 비스듬히 쓴 여우 가면 + 왼쪽 늘어진 장식 술
        b.add("band", "plush", C.coral, 0, y(1.2), 0.04, 1.15, 1.06, 1.08);
        const mx = -0.46, my = 1.5, mz = 0.26;
        b.add("head", "plush", C.white, mx, y(my), mz, 0.36, 0.34, 0.16, -0.5, 0, 0.26);
        b.add("earCat", "plush", C.white, mx - 0.15, y(my + 0.2), mz - 0.05, 0.16, 0.24, 0.1, -0.5, 0, 0.48);
        b.add("earCat", "plush", C.white, mx + 0.06, y(my + 0.24), mz + 0.04, 0.16, 0.24, 0.1, -0.5, 0, 0.02);
        b.add("box", "plush", C.coral, mx - 0.1, y(my + 0.03), mz + 0.07, 0.09, 0.035, 0.03, -0.5, 0, 0.4);
        b.add("box", "plush", C.coral, mx + 0.06, y(my + 0.06), mz + 0.11, 0.09, 0.035, 0.03, -0.5, 0, 0.1);
        b.add("pill", "plush", C.coral, -0.63, y(1.2), 0.14, 0.09, 0.28, 0.09, 0, 0, 0.18);
        break;
      }
      case "cp_penguin_ice_crown": {
        // 펭귄 둥근 머리 위 얼음 결정 3단 첨탑 왕관 + 빛나는 눈꽃 별
        b.add("ring", "plush", C.ice, 0, y(1.56), 0, 0.62, 0.62, 0.72, 0, Math.PI / 2);
        b.add("cone", "plush", C.sky, 0, y(1.78), 0.06, 0.22, 0.44, 0.22);
        b.add("star", "glow", C.iceGlow, 0, y(2.0), 0.06, 0.28, 0.28, 0.14);
        for (const s of [-1, 1]) {
          b.add("cone", "plush", C.ice, s * 0.28, y(1.72), 0.02, 0.18, 0.36, 0.18, 0, 0, -s * 0.45);
          b.add("ball", "glow", C.iceGlow, s * 0.34, y(1.86), 0.02, 0.11, 0.11, 0.11);
        }
        break;
      }
      case "cp_xmas_snowman_hat": {
        // 정수리 위로 몽글몽글 솟은 눈 더미 (공 4개 겹침, 최고점 y 1.70 · 폭 ±0.40)
        b.add("ball", "plush", C.white, 0, y(1.53), 0.03, 0.56, 0.34, 0.5);
        b.add("ball", "plush", C.white, -0.22, y(1.49), 0.06, 0.36, 0.28, 0.36);
        b.add("ball", "plush", C.white, 0.22, y(1.49), 0.06, 0.36, 0.28, 0.36);
        b.add("ball", "plush", C.cream, 0, y(1.47), 0.22, 0.42, 0.24, 0.3);
        // 눈 더미 위에 밀착한 자두색 실크햇(높이 0.44) + 코랄 띠
        b.add("disc", "plush", C.plum, 0, y(1.69), 0.05, 0.58, 0.08, 0.58, 0, 0.06, 0);
        b.add("cyl", "plush", C.plum, 0, y(1.91), 0.07, 0.38, 0.44, 0.38, 0, 0.06, 0);
        b.add("cyl", "plush", "#E2706F", 0, y(1.76), 0.06, 0.4, 0.1, 0.4, 0, 0.06, 0);
        // 띠 옆 호랑가시 잎 2장 + 코랄 열매 2알
        b.add("earCat", "plush", "#6FAE88", 0.18, y(1.78), 0.25, 0.14, 0.18, 0.08, 0.3, 0, -0.75);
        b.add("earCat", "plush", "#6FAE88", 0.16, y(1.74), 0.26, 0.14, 0.16, 0.08, 0.3, 0, -1.45);
        b.add("ball", "plush", "#E2706F", 0.14, y(1.77), 0.28, 0.09, 0.09, 0.09);
        b.add("ball", "plush", "#E2706F", 0.21, y(1.75), 0.27, 0.09, 0.09, 0.09);
        break;
      }

      case "cp_xmas_carrot_nose": {
        // 얼굴 면 안쪽으로 0.04 꽂혀 앞으로 길게 뻗은 큰 당근 코(길이 0.60, 굵기 0.28)
        b.add("cone", "plush", C.carrot, 0, y(0.97), faceZ + 0.26, 0.28, 0.6, 0.28, 0, Math.PI / 2 + 0.08, 0);
        // 당근 결 짙은 주황 띠 2개
        b.add("ring", "plush", "#D9773E", 0, y(0.97), faceZ + 0.14, 0.2, 0.2, 0.22, 0, 0.08, 0);
        b.add("ring", "plush", "#D9773E", 0, y(0.955), faceZ + 0.32, 0.12, 0.12, 0.18, 0, 0.08, 0);
        // 키운 초록 잎 꼭지 2장 (눈을 가리지 않게 옆으로 눕힘)
        for (const s of [-1, 1]) {
          b.add("earCat", "plush", C.carrotLeaf, s * 0.07, y(1.04), faceZ + 0.01, 0.16, 0.18, 0.09, 0, 0.15, -s * 0.65);
        }
        break;
      }

      case "cp_xmas_antler_band": {
        // 코랄 머리띠(정수리에 붙게 낮춤 12-09: 높이 1.12 → 0.8, 위로 떠 있던 것) + 동물 귀 바깥(x ±0.48)으로 뻗은 3갈래 사슴뿔 + 밑동 금방울
        b.add("band", "plush", "#E2706F", 0, y(1.16), 0.04, 1.24, 0.8, 1.06);
        for (const s of [-1, 1]) {
          b.add("pill", "plush", C.cocoa, s * 0.48, y(1.68), 0.04, 0.12, 0.48, 0.12, 0, 0, -s * 0.38);
          b.add("pill", "plush", C.woodDeep, s * 0.46, y(1.86), 0.06, 0.09, 0.24, 0.09, 0, 0.15, s * 0.35);
          b.add("pill", "plush", C.woodDeep, s * 0.61, y(1.74), 0.04, 0.09, 0.24, 0.09, 0, 0, -s * 0.92);
          b.add("ball", "plush", C.gold, s * 0.41, y(1.49), 0.1, 0.12, 0.12, 0.12);
        }
        break;
      }

      case "cp_xmas_rudolph_nose": {
        // 앞으로 볼록 튀어나온 빛나는 빨간 코 + 위쪽 하얀 반사점
        b.add("ball", "glow", "#E2706F", 0, y(0.98), faceZ + 0.06, 0.21, 0.2, 0.2);
        b.add("ball", "plush", C.white, -0.04, y(1.03), faceZ + 0.13, 0.08, 0.08, 0.08);
        break;
      }
      default:
        break;
    }
  }
  return parts.length;
}

/**
 * 동물 귀(earLagY) 기준 꾸미기 파츠 그리기 (addCharacter earParts 직후)
 */
export function drawCosmeticPartsEar(b, partIds, look, _t = 0) {
  const parts = resolveRenderParts(partIds, look?.species, "ear");
  if (!parts.length) return 0;
  const C = COSMETIC_PALETTE;

  for (const part of parts) {
    if (part.id === "cp_bunny_ear_ribbons") {
      // 토끼 긴 귀(±0.23, 1.74) 양쪽 바깥으로 넓게 뻗은 큰 리본 한 쌍
      for (const s of [-1, 1]) {
        const bx = s * 0.4, by = 1.74, bz = 0.02;
        b.add("ball", "plush", C.pinkDeep, bx + s * 0.12, by + 0.06, bz, 0.24, 0.18, 0.12, 0, 0, -s * 0.28);
        b.add("ball", "plush", C.pink, bx - s * 0.04, by + 0.02, bz + 0.06, 0.18, 0.14, 0.1, 0, 0, s * 0.2);
        b.add("pill", "plush", C.pinkDeep, bx + s * 0.12, by - 0.12, bz, 0.075, 0.26, 0.06, 0, 0, s * 0.32);
        b.add("ball", "plush", C.cream, bx + s * 0.04, by + 0.04, bz + 0.07, 0.1, 0.1, 0.09);
      }
    }
  }
  return parts.length;
}
