// 길모퉁이 PC방 — 가게 등급 5단계별 전용 가구 세트(20종) 및 상위 등급 신규 구역(2종) 3D 로우폴리 모델
// STYLE_GUIDE.md (NDS Soft Low-Poly Plushie 매트 셰이더 · 코지 파스텔 · 순흑/PBR/flatShading 금지) 준수.
// 순수 데이터 + Batch.add() 드로잉 헬퍼만 포함하며 Three.js 객체를 직접 생성하지 않는다.

export const RANK_PALETTE = {
  cream: "#F7EFE5",
  woodWarm: "#E6CCB2",
  woodDeep: "#C89F7B",
  wall: "#FFF8F0",
  lavender: "#C8B6E2",
  lavenderDeep: "#A58FCC",
  pink: "#F4C2D7",
  pinkDeep: "#E295B4",
  mint: "#B8E0D2",
  mintDeep: "#84BA9F",
  butter: "#F7D478",
  gold: "#E8BC5D",
  peach: "#F6C9A8",
  sky: "#CFE6F5",
  skyDeep: "#95C3E2",
  plum: "#5E5370",
  ink: "#4A3A48",
  leaf: "#A8D5B9",
  leafDeep: "#85BE9E",
  white: "#FFFDF8",
};

/**
 * 가게 등급(SHOP_RANKS) 5단계별 전용 가구 세트 (등급당 4종, 총 20종).
 * id 는 기존 FURNITURE_CATALOG 와 겹치지 않도록 rk_<rank>_* 접두사를 사용한다.
 */
export const RANK_FURNITURE_SETS = [
  {
    rankId: "alley",
    rankTier: 0,
    rankName: "골목 가게",
    setId: "rank_alley",
    setName: "골목길 레트로 세트",
    items: [
      {
        id: "rk_alley_chalkboard",
        name: "골목 입간판 칠판",
        category: "prop",
        rankId: "alley",
        rankTier: 0,
        setId: "rank_alley",
        setName: "골목길 레트로 세트",
        w: 1,
        h: 1,
        height: 1.35,
        suggestedCost: 80,
        decor: 9,
        desc: "오늘의 요금과 라면 메뉴를 분필로 적어 둔 A형 입간판",
      },
      {
        id: "rk_alley_milk_crate",
        name: "레트로 우유박스 스툴",
        category: "prop",
        rankId: "alley",
        rankTier: 0,
        setId: "rank_alley",
        setName: "골목길 레트로 세트",
        w: 1,
        h: 1,
        height: 0.68,
        suggestedCost: 65,
        decor: 7,
        desc: "폭신한 버터 방석을 얹은 감성 골목 우유상자 의자",
      },
      {
        id: "rk_alley_comic_rack",
        name: "회전 만화책 거치대",
        category: "prop",
        rankId: "alley",
        rankTier: 0,
        setId: "rank_alley",
        setName: "골목길 레트로 세트",
        w: 1,
        h: 1,
        height: 1.72,
        suggestedCost: 110,
        decor: 11,
        desc: "추억의 만화책과 게임 공략집이 꽂힌 3단 회전 스탠드",
      },
      {
        id: "rk_alley_retro_fan",
        name: "빈티지 민트 선풍기",
        category: "prop",
        rankId: "alley",
        rankTier: 0,
        setId: "rank_alley",
        setName: "골목길 레트로 세트",
        w: 1,
        h: 1,
        height: 1.32,
        suggestedCost: 95,
        decor: 10,
        desc: "동글동글 민트빛 둥근 안전망이 돋보이는 스탠드 선풍기",
      },
    ],
  },
  {
    rankId: "town",
    rankTier: 1,
    rankName: "동네 가게",
    setId: "rank_town",
    setName: "동네 아지트 우드 세트",
    items: [
      {
        id: "rk_town_noticeboard",
        name: "동네 코르크 소식판",
        category: "prop",
        rankId: "town",
        rankTier: 1,
        setId: "rank_town",
        setName: "동네 아지트 우드 세트",
        w: 2,
        h: 1,
        height: 1.65,
        suggestedCost: 180,
        decor: 16,
        desc: "파티원 모집 쪽지와 단골 사진이 빼곡한 원목 게시판",
      },
      {
        id: "rk_town_coffee_cart",
        name: "우드 드립 커피 카트",
        category: "prop",
        rankId: "town",
        rankTier: 1,
        setId: "rank_town",
        setName: "동네 아지트 우드 세트",
        w: 2,
        h: 1,
        height: 1.22,
        suggestedCost: 220,
        decor: 18,
        desc: "드리퍼와 파스텔 머그잔, 쿠키 단지가 실린 2단 이동식 카트",
      },
      {
        id: "rk_town_wood_bench",
        name: "쿠션 원목 대기 벤치",
        category: "prop",
        rankId: "town",
        rankTier: 1,
        setId: "rank_town",
        setName: "동네 아지트 우드 세트",
        w: 2,
        h: 1,
        height: 0.98,
        suggestedCost: 190,
        decor: 17,
        desc: "말차 민트 패드와 포근한 쿠션 두 개가 놓인 2인용 원목 벤치",
      },
      {
        id: "rk_town_pendant_arch",
        name: "동네 펜던트 조명 아치",
        category: "prop",
        rankId: "town",
        rankTier: 1,
        setId: "rank_town",
        setName: "동네 아지트 우드 세트",
        w: 2,
        h: 1,
        height: 2.05,
        suggestedCost: 240,
        decor: 20,
        desc: "파스텔 갓등 3개가 따스하게 매달린 아지트 나무 아치",
      },
    ],
  },
  {
    rankId: "hotspot",
    rankTier: 2,
    rankName: "동네 명소",
    setId: "rank_hotspot",
    setName: "명소 포토스팟 세트",
    items: [
      {
        id: "rk_hotspot_photo_wall",
        name: "파스텔 플라워 포토월",
        category: "prop",
        rankId: "hotspot",
        rankTier: 2,
        setId: "rank_hotspot",
        setName: "명소 포토스팟 세트",
        w: 2,
        h: 1,
        height: 1.95,
        suggestedCost: 340,
        decor: 26,
        desc: "꽃 아치와 은은한 후광 링이 반짝이는 인증샷 포토존",
      },
      {
        id: "rk_hotspot_plush_claw",
        name: "미니 봉제인형 쇼케이스",
        category: "prop",
        rankId: "hotspot",
        rankTier: 2,
        setId: "rank_hotspot",
        setName: "명소 포토스팟 세트",
        w: 1,
        h: 1,
        height: 1.7,
        suggestedCost: 310,
        decor: 24,
        desc: "귀여운 토끼·곰돌이 마스코트 인형이 담긴 유리 장식장",
      },
      {
        id: "rk_hotspot_balloon_arch",
        name: "명소 풍선 기둥 스탠드",
        category: "prop",
        rankId: "hotspot",
        rankTier: 2,
        setId: "rank_hotspot",
        setName: "명소 포토스팟 세트",
        w: 2,
        h: 1,
        height: 2.34,
        suggestedCost: 360,
        decor: 28,
        desc: "몽글몽글 파스텔 풍선이 무지개처럼 이어진 축제 게이트",
      },
      {
        id: "rk_hotspot_snack_island",
        name: "디저트 케이크 쇼케이스",
        category: "prop",
        rankId: "hotspot",
        rankTier: 2,
        setId: "rank_hotspot",
        setName: "명소 포토스팟 세트",
        w: 2,
        h: 1,
        height: 1.34,
        suggestedCost: 380,
        decor: 29,
        desc: "딸기 케이크와 마카롱이 진열된 파스텔 유리 디저트 쇼케이스",
      },
    ],
  },
  {
    rankId: "landmark",
    rankTier: 3,
    rankName: "지역 대표",
    setId: "rank_landmark",
    setName: "지역 대표 크리에이터 세트",
    items: [
      {
        id: "rk_landmark_trophy_case",
        name: "지역 대표 트로피 진열탑",
        category: "prop",
        rankId: "landmark",
        rankTier: 3,
        setId: "rank_landmark",
        setName: "지역 대표 크리에이터 세트",
        w: 1,
        h: 1,
        height: 1.95,
        suggestedCost: 540,
        decor: 36,
        desc: "스포트라이트를 받는 우승컵과 별빛 엠블럼이 빛나는 진열탑",
      },
      {
        id: "rk_landmark_ring_booth",
        name: "스트리머 링라이트 촬영대",
        category: "prop",
        rankId: "landmark",
        rankTier: 3,
        setId: "rank_landmark",
        setName: "지역 대표 크리에이터 세트",
        w: 1,
        h: 1,
        height: 2.12,
        suggestedCost: 520,
        decor: 34,
        desc: "동그란 화이트 링 조명과 방송용 카메라가 장착된 스튜디오 스탠드",
      },
      {
        id: "rk_landmark_lounge_pod",
        name: "캡슐 돔 휴식 포드",
        category: "prop",
        rankId: "landmark",
        rankTier: 3,
        setId: "rank_landmark",
        setName: "지역 대표 크리에이터 세트",
        w: 2,
        h: 2,
        height: 1.8,
        suggestedCost: 620,
        decor: 40,
        desc: "방음 돔 지붕과 간접 무드등이 감싸는 프라이빗 캡슐 소파",
      },
      {
        id: "rk_landmark_banner_stand",
        name: "지역 대표 엠블럼 배너",
        category: "prop",
        rankId: "landmark",
        rankTier: 3,
        setId: "rank_landmark",
        setName: "지역 대표 크리에이터 세트",
        w: 1,
        h: 1,
        height: 2.28,
        suggestedCost: 480,
        decor: 32,
        desc: "금빛 별 장식과 라벤더 페넌트가 드리워진 공식 인증 배너",
      },
    ],
  },
  {
    rankId: "national",
    rankTier: 4,
    rankName: "전국구",
    setId: "rank_national",
    setName: "전국구 플래그십 아레나 세트",
    items: [
      {
        id: "rk_national_fountain",
        name: "골드 별빛 실내 분수대",
        category: "prop",
        rankId: "national",
        rankTier: 4,
        setId: "rank_national",
        setName: "전국구 플래그십 아레나 세트",
        w: 2,
        h: 2,
        height: 1.78,
        suggestedCost: 920,
        decor: 52,
        desc: "맑은 하늘빛 물결과 황금 별 장식이 솟아오르는 2단 대리석 분수",
      },
      {
        id: "rk_national_stage_arch",
        name: "전국구 챔피언 게이트 아치",
        category: "prop",
        rankId: "national",
        rankTier: 4,
        setId: "rank_national",
        setName: "전국구 플래그십 아레나 세트",
        w: 3,
        h: 1,
        height: 2.35,
        suggestedCost: 1050,
        decor: 58,
        desc: "다섯 개의 금빛 별과 레드카펫이 깔린 전국구 명예의 게이트",
      },
      {
        id: "rk_national_holo_monolith",
        name: "아레나 홀로그램 전광판",
        category: "prop",
        rankId: "national",
        rankTier: 4,
        setId: "rank_national",
        setName: "전국구 플래그십 아레나 세트",
        w: 2,
        h: 1,
        height: 2.15,
        suggestedCost: 980,
        decor: 55,
        desc: "실시간 랭킹 막대와 홀로그램 별이 반짝이는 대형 스탠드 전광판",
      },
      {
        id: "rk_national_royal_lounge",
        name: "전국구 로열 캐노피 소파",
        category: "prop",
        rankId: "national",
        rankTier: 4,
        setId: "rank_national",
        setName: "전국구 플래그십 아레나 세트",
        w: 2,
        h: 2,
        height: 2.3,
        suggestedCost: 1100,
        decor: 60,
        desc: "4주식 샴페인 골드 캐노피와 별·하트 쿠션이 놓인 최상위 VIP 소파",
      },
    ],
  },
];

export const RANK_FURNITURE_ITEMS = RANK_FURNITURE_SETS.flatMap((s) => s.items);
export const RANK_FURNITURE_BY_ID = new Map(RANK_FURNITURE_ITEMS.map((item) => [item.id, item]));
export const RANK_FURNITURE_HEIGHT = Object.fromEntries(RANK_FURNITURE_ITEMS.map((item) => [item.id, item.height]));

/** 상위 등급(지역 대표·전국구) 신규 구역 외형 제안 2종 */
export const RANK_ZONE_PROPOSALS = [
  {
    id: "streaming_studio",
    name: "스트리머 스튜디오존",
    rankId: "landmark",
    rankTier: 3,
    rankName: "지역 대표",
    tileW: 16,
    tileH: 12,
    suggestedSeats: 4,
    suggestedCost: 3200,
    hourlyMultProposal: 2.1,
    floorPair: ["#EDE9F8", "#E4DFF2"],
    grout: "#CFC6E6",
    rug: "#E5DDF5",
    accent: "#B8A4DF",
    constTheme: { tarp: "#E6DFF4", strip: "#A88FD8", deck: "#C5B4E3" },
    desc: "크로마키 벽면, 흡음 폼, 듀얼 모니터, 링라이트를 갖춘 4석 개인 방송 스튜디오",
    placementNote: "1층 6구역은 통로 2칸 정렬로 가득 차 있어, 2층 확장 또는 3층 크리에이터 층 좌측 배치를 권장합니다.",
  },
  {
    id: "esports_arena",
    name: "전국구 e스포츠 아레나",
    rankId: "national",
    rankTier: 4,
    rankName: "전국구",
    tileW: 22,
    tileH: 14,
    suggestedSeats: 10,
    suggestedCost: 6500,
    hourlyMultProposal: 2.4,
    floorPair: ["#FAF0DF", "#F4E7CE"],
    grout: "#E3CFA8",
    rug: "#FBEAC6",
    accent: "#E8BC5D",
    constTheme: { tarp: "#F5EBD6", strip: "#DFB86B", deck: "#ECD39D" },
    desc: "5대5 마주보기 무대와 대형 중계 스크린 아치, 우승 트로피 단상이 있는 10석 경기장",
    placementNote: "신규 3층 메인 홀(스튜디오존과 2칸 통로 분리) 또는 전국구 전용 별관 배치를 권장합니다.",
  },
];

export const RANK_ZONE_PALETTE = Object.fromEntries(RANK_ZONE_PROPOSALS.map((z) => [z.id, z]));

function box(b, hex, x, z, w, h, d, y0 = 0, ry = 0, mat = "std", pick = null) {
  b.add("box", mat, hex, x, y0 + h / 2, z, w, h, d, ry, 0, 0, pick);
}

function shadow(b, x, z, w, d = w, y = 0.015) {
  b.add("plane", "shade", "#FFFFFF", x, y, z, w, 1, d);
}

function miniPlant(b, x, z, s = 0.65, pick = null) {
  b.add("cyl", "plush", "#E8B7A4", x, 0.2 * s, z, 0.42 * s, 0.4 * s, 0.42 * s, 0, 0, 0, pick);
  b.add("cyl", "plush", "#7C5D4A", x, 0.42 * s, z, 0.38 * s, 0.03 * s, 0.38 * s, 0, 0, 0, pick);
  b.add("bush", "plush", RANK_PALETTE.leafDeep, x, 0.68 * s, z, 0.66 * s, 0.56 * s, 0.66 * s, 0.5, 0, 0, pick);
  b.add("bush", "plush", RANK_PALETTE.leaf, x + 0.14 * s, 0.88 * s, z - 0.08 * s, 0.44 * s, 0.38 * s, 0.44 * s, 1.3, 0, 0, pick);
}

/**
 * 등급 전용 가구 20종 로우폴리 드로잉. 처리했으면 true, 아니면 false 반환.
 */
export function drawRankFurnitureModel(b, itemId, cx, cz, w, d, mat = "std") {
  const M = mat;
  const P = mat === "std" ? "plush" : mat;
  const G = mat === "std" ? "glow" : mat;
  const GL = mat === "std" ? "glass" : mat;
  const isStd = mat === "std";
  const C = RANK_PALETTE;

  switch (itemId) {
    // ── Tier 0: 골목 가게 — 골목길 레트로 세트 ─────────────────────────
    case "rk_alley_chalkboard": {
      if (isStd) shadow(b, cx, cz, 0.85, 0.72);
      // A형 앞/뒤 원목 다리 프레임
      for (const sx of [-0.32, 0.32]) {
        b.add("box", M, C.woodDeep, cx + sx, 0.58, cz + 0.14, 0.08, 1.18, 0.08, 0, -0.18);
        b.add("box", M, C.woodDeep, cx + sx, 0.58, cz - 0.14, 0.08, 1.18, 0.08, 0, 0.18);
      }
      // 상단 힌지 가로대 + 앞쪽 원목 테두리 + 칠판면
      b.add("box", M, C.woodWarm, cx, 1.18, cz, 0.78, 0.09, 0.14);
      b.add("box", M, C.woodWarm, cx, 0.76, cz + 0.12, 0.72, 0.74, 0.06, 0, -0.18);
      b.add("box", M, C.plum, cx, 0.76, cz + 0.155, 0.58, 0.6, 0.03, 0, -0.18);
      // 분필 받침대 & 컬러 분필 2개
      b.add("box", M, C.woodDeep, cx, 0.4, cz + 0.24, 0.66, 0.05, 0.1, 0, -0.18);
      b.add("cyl", P, C.pink, cx - 0.14, 0.435, cz + 0.25, 0.035, 0.1, 0.035, 0, 0, Math.PI / 2);
      b.add("cyl", P, C.white, cx + 0.12, 0.435, cz + 0.25, 0.035, 0.1, 0.035, 0, 0, Math.PI / 2);
      // 분필 낙서: 위쪽 별 + 메뉴 3줄
      b.add("star", P, C.butter, cx - 0.16, 0.94, cz + 0.14, 0.16, 0.16, 0.05, 0, -0.18);
      b.add("box", P, C.pink, cx + 0.08, 0.94, cz + 0.14, 0.26, 0.045, 0.02, 0, -0.18);
      b.add("box", P, C.mint, cx, 0.78, cz + 0.17, 0.42, 0.045, 0.02, 0, -0.18);
      b.add("box", P, C.butter, cx - 0.04, 0.64, cz + 0.195, 0.34, 0.045, 0.02, 0, -0.18);
      return true;
    }
    case "rk_alley_milk_crate": {
      if (isStd) shadow(b, cx, cz, 0.88, 0.88);
      // 민트 우유상자 틀 (바닥 + 모서리 4기둥 + 상하 테두리 띠)
      box(b, C.mintDeep, cx, cz, 0.68, 0.06, 0.68, 0, 0, M);
      box(b, C.mint, cx, cz, 0.62, 0.36, 0.62, 0.04, 0, M);
      for (const sx of [-0.31, 0.31]) for (const sz of [-0.31, 0.31]) {
        box(b, C.mint, cx + sx, cz + sz, 0.12, 0.44, 0.12, 0, 0, M);
      }
      box(b, C.mint, cx, cz + 0.32, 0.72, 0.1, 0.08, 0.34, 0, M);
      box(b, C.mint, cx, cz - 0.32, 0.72, 0.1, 0.08, 0.34, 0, M);
      box(b, C.mint, cx - 0.32, cz, 0.08, 0.1, 0.72, 0.34, 0, M);
      box(b, C.mint, cx + 0.32, cz, 0.08, 0.1, 0.72, 0.34, 0, M);
      // 위쪽 포근한 버터 방석 + 모서리 끈 매듭
      b.add("box", P, C.butter, cx, 0.52, cz, 0.76, 0.14, 0.76);
      b.add("disc", P, "#FCE59D", cx, 0.58, cz, 0.56, 0.06, 0.56);
      for (const sx of [-0.33, 0.33]) for (const sz of [-0.33, 0.33]) {
        b.add("ball", P, C.cream, cx + sx, 0.46, cz + sz, 0.08, 0.08, 0.08);
      }
      return true;
    }
    case "rk_alley_comic_rack": {
      if (isStd) shadow(b, cx, cz, 0.85, 0.85);
      // 둥근 원목 받침 + 중앙 기둥
      b.add("disc", M, C.woodDeep, cx, 0.04, cz, 0.68, 0.08, 0.68);
      b.add("cyl", M, C.cream, cx, 0.74, cz, 0.09, 1.38, 0.09);
      const cols = [C.pink, C.mint, C.butter, C.lavender];
      for (let tier = 0; tier < 3; tier++) {
        const ty = 0.38 + tier * 0.36;
        const rot = tier * 0.38;
        const cr = Math.cos(rot), sr = Math.sin(rot);
        b.add("box", M, C.woodWarm, cx, ty - 0.12, cz, 0.56, 0.05, 0.56, rot);
        b.add("box", M, C.plum, cx, ty + 0.02, cz, 0.36, 0.24, 0.36, rot);
        for (let k = 0; k < 4; k++) {
          const a = rot + k * (Math.PI / 2);
          const bx = cx + Math.sin(a) * 0.21, bz = cz + Math.cos(a) * 0.21;
          b.add("box", P, cols[(k + tier) % 4], bx, ty + 0.04, bz, 0.28, 0.26, 0.05, a);
        }
        void cr; void sr;
      }
      b.add("star", P, C.butter, cx, 1.48, cz, 0.26, 0.26, 0.18);
      return true;
    }
    case "rk_alley_retro_fan": {
      if (isStd) shadow(b, cx, cz, 0.78, 0.78);
      // 받침대 + 속도 버튼 3개 + 넥 폴
      b.add("disc", P, C.mint, cx, 0.05, cz, 0.58, 0.1, 0.58);
      b.add("disc", P, C.cream, cx, 0.105, cz, 0.42, 0.03, 0.42);
      for (let i = 0; i < 3; i++) {
        b.add("box", P, [C.pink, C.butter, C.white][i], cx - 0.1 + i * 0.1, 0.12, cz + 0.16, 0.06, 0.04, 0.07);
      }
      b.add("cyl", M, C.cream, cx, 0.48, cz - 0.04, 0.07, 0.74, 0.07);
      // 모터 헤드 + 원형 안전망 + 날개 3엽
      b.add("ball", P, C.mint, cx, 0.94, cz - 0.1, 0.28, 0.26, 0.34);
      b.add("ring", M, C.cream, cx, 0.94, cz + 0.06, 0.64, 0.64, 0.64);
      b.add("ring", M, C.mintDeep, cx, 0.94, cz + 0.1, 0.42, 0.42, 0.42);
      for (let i = 0; i < 3; i++) {
        const a = i * ((Math.PI * 2) / 3) + 0.3;
        b.add("box", P, C.white, cx + Math.cos(a) * 0.12, 0.94 + Math.sin(a) * 0.12, cz + 0.07, 0.22, 0.09, 0.03, 0, 0, a);
      }
      b.add("disc", P, C.butter, cx, 0.94, cz + 0.11, 0.14, 0.06, 0.14, 0, Math.PI / 2);
      return true;
    }

    // ── Tier 1: 동네 가게 — 동네 아지트 우드 세트 ──────────────────────
    case "rk_town_noticeboard": {
      if (isStd) shadow(b, cx, cz, 1.78, 0.76);
      // 양쪽 원목 다리 + 발판
      for (const sx of [-0.74, 0.74]) {
        box(b, C.woodDeep, cx + sx, cz, 0.14, 0.08, 0.58, 0, 0, M);
        box(b, C.woodDeep, cx + sx, cz, 0.1, 1.54, 0.1, 0.04, 0, M);
      }
      // 원목 보드 테두리 + 코르크 판 + 상단 헤더 명판
      box(b, C.woodWarm, cx, cz, 1.66, 0.92, 0.09, 0.62, 0, M);
      box(b, "#D9B08C", cx, cz + 0.03, 1.48, 0.76, 0.05, 0.7, 0, P);
      box(b, C.mint, cx, cz + 0.04, 0.64, 0.14, 0.08, 1.5, 0, P);
      // 전단지 5장 + 압정
      const flyers = [
        [-0.48, 1.24, C.white, 0.28, 0.28, 0.08, C.pink],
        [-0.1, 1.22, C.butter, 0.26, 0.3, -0.06, C.lavender],
        [0.34, 1.25, C.sky, 0.3, 0.24, 0.05, C.mintDeep],
        [-0.3, 0.88, C.pink, 0.32, 0.24, -0.05, C.butter],
        [0.24, 0.9, C.mint, 0.34, 0.26, 0.07, C.pinkDeep],
      ];
      for (const [fx, fy, fcol, fw, fh, rz, pin] of flyers) {
        b.add("box", P, fcol, cx + fx, fy, cz + 0.065, fw, fh, 0.02, 0, 0, rz);
        b.add("ball", P, pin, cx + fx, fy + fh * 0.34, cz + 0.085, 0.055, 0.055, 0.055);
      }
      return true;
    }
    case "rk_town_coffee_cart": {
      if (isStd) shadow(b, cx, cz, 1.72, 0.96);
      // 바퀴 4개 + 원목 프레임 4기둥
      for (const sx of [-0.66, 0.66]) for (const sz of [-0.28, 0.28]) {
        b.add("cyl", M, C.plum, cx + sx, 0.09, cz + sz, 0.18, 0.07, 0.18, 0, 0, Math.PI / 2);
        box(b, C.woodDeep, cx + sx, cz + sz, 0.08, 0.68, 0.08, 0.12, 0, M);
      }
      // 하단 선반 + 상단 우드 테이블
      box(b, C.woodWarm, cx, cz, 1.44, 0.06, 0.66, 0.28, 0, M);
      box(b, C.woodWarm, cx, cz, 1.54, 0.08, 0.74, 0.74, 0, M);
      // 왼쪽 손잡이 바
      box(b, C.cream, cx - 0.82, cz, 0.06, 0.06, 0.56, 0.88, 0, M);
      for (const sz of [-0.24, 0.24]) box(b, C.woodDeep, cx - 0.74, cz + sz, 0.18, 0.06, 0.06, 0.84, 0.3, M);
      // 아래 선반 원두 봉투 + 냅킨 통
      box(b, C.peach, cx - 0.32, cz, 0.26, 0.28, 0.18, 0.34, 0.2, P);
      box(b, C.white, cx + 0.28, cz, 0.3, 0.18, 0.24, 0.34, 0, P);
      // 위쪽 드립 주전자 + 유리 서버 + 머그 2개 + 유리 쿠키 단지
      b.add("cyl", P, C.mint, cx - 0.44, 0.96, cz - 0.06, 0.26, 0.28, 0.26);
      b.add("dome", P, C.cream, cx - 0.44, 1.1, cz - 0.06, 0.24, 0.1, 0.24);
      b.add("cyl", GL, "#DFF3FB", cx - 0.08, 0.92, cz + 0.08, 0.22, 0.22, 0.22);
      b.add("cyl", P, C.pink, cx + 0.22, 0.9, cz + 0.12, 0.15, 0.16, 0.15);
      b.add("cyl", P, C.butter, cx + 0.4, 0.9, cz - 0.1, 0.15, 0.16, 0.15);
      b.add("cyl", GL, "#FFF3DC", cx + 0.56, 0.97, cz + 0.06, 0.24, 0.3, 0.24);
      b.add("ball", P, C.woodDeep, cx + 0.56, 0.92, cz + 0.06, 0.14, 0.14, 0.14);
      return true;
    }
    case "rk_town_wood_bench": {
      if (isStd) shadow(b, cx, cz, 1.84, 0.92);
      // 다리 4개 + 좌판 + 등받이 + 팔걸이
      for (const sx of [-0.74, 0.74]) for (const sz of [-0.26, 0.26]) {
        box(b, C.woodDeep, cx + sx, cz + sz, 0.1, 0.38, 0.1, 0, 0, M);
      }
      box(b, C.woodWarm, cx, cz, 1.68, 0.08, 0.68, 0.34, 0, M);
      box(b, C.woodWarm, cx, cz - 0.31, 1.66, 0.48, 0.09, 0.44, 0, M);
      for (const sx of [-0.79, 0.79]) {
        box(b, C.woodDeep, cx + sx, cz, 0.1, 0.24, 0.64, 0.42, 0, M);
      }
      // 말차 민트 퀼팅 방석 + 핑크/버터 쿠션
      b.add("box", P, C.mint, cx, 0.48, cz + 0.02, 1.48, 0.12, 0.56);
      b.add("ball", P, C.pink, cx - 0.52, 0.66, cz - 0.14, 0.32, 0.32, 0.2, 0.15, 0, 0.2);
      b.add("ball", P, C.butter, cx + 0.5, 0.66, cz - 0.14, 0.32, 0.32, 0.2, -0.15, 0, -0.18);
      return true;
    }
    case "rk_town_pendant_arch": {
      if (isStd) shadow(b, cx, cz, 1.88, 0.78);
      // 좌우 기둥 + 플랜터 받침
      for (const sx of [-0.82, 0.82]) {
        box(b, C.woodDeep, cx + sx, cz, 0.34, 0.28, 0.34, 0, 0, M);
        box(b, C.woodWarm, cx + sx, cz, 0.12, 1.72, 0.12, 0.24, 0, M);
      }
      // 상단 가로 보
      box(b, C.woodDeep, cx, cz, 1.86, 0.12, 0.2, 1.92, 0, M);
      // 펜던트 전등 3개 (줄 + 돔 갓 + 따뜻한 전구)
      const cols = [C.pink, C.butter, C.mint];
      for (let i = 0; i < 3; i++) {
        const px = cx - 0.46 + i * 0.46;
        const drop = i === 1 ? 0.34 : 0.46;
        const ly = 1.92 - drop;
        b.add("cyl", M, C.plum, px, 1.92 - drop / 2, cz, 0.03, drop, 0.03);
        b.add("dome", P, cols[i], px, ly - 0.04, cz, 0.36, 0.28, 0.36);
        b.add("ball", G, "#FFF3CF", px, ly - 0.1, cz, 0.16, 0.16, 0.16);
      }
      return true;
    }

    // ── Tier 2: 동네 명소 — 명소 포토스팟 세트 ─────────────────────────
    case "rk_hotspot_photo_wall": {
      if (isStd) shadow(b, cx, cz, 1.86, 0.92);
      // 앞쪽 핑크 러그 + 아치형 파스텔 벽
      box(b, C.pink, cx, cz + 0.14, 1.56, 0.03, 0.62, 0, 0, P);
      box(b, C.cream, cx, cz - 0.18, 1.66, 1.24, 0.16, 0.04, 0, M);
      b.add("cyl", M, C.cream, cx, 1.28, cz - 0.18, 1.66, 0.16, 1.24, 0, Math.PI / 2);
      box(b, C.lavender, cx, cz - 0.09, 1.42, 1.06, 0.05, 0.14, 0, P);
      // 중앙 빛나는 후광 링 + 하트 포인트
      b.add("ring", G, "#FFF3CF", cx, 1.18, cz - 0.04, 0.86, 0.86, 0.86);
      b.add("heart", P, C.pink, cx, 1.18, cz - 0.02, 0.28, 0.28, 0.2);
      // 양쪽 덩굴 꽃 장식
      const blossoms = [[-0.64, 0.96, C.pink], [-0.56, 1.46, C.butter], [0, 1.76, C.lavender], [0.56, 1.46, C.pink], [0.64, 0.96, C.mint]];
      for (const [fx, fy, fcol] of blossoms) {
        b.add("bush", P, C.leaf, cx + fx, fy, cz - 0.05, 0.34, 0.28, 0.24);
        b.add("ball", P, fcol, cx + fx, fy + 0.04, cz + 0.05, 0.2, 0.2, 0.14);
      }
      return true;
    }
    case "rk_hotspot_plush_claw": {
      if (isStd) shadow(b, cx, cz, 0.96, 0.96);
      // 딸기우유 받침대 + 버터 테두리
      box(b, C.pink, cx, cz, 0.78, 0.68, 0.78, 0, 0, M);
      box(b, C.butter, cx, cz, 0.82, 0.08, 0.82, 0.66, 0, P);
      // 유리 쇼케이스 + 상단 지붕 + 집게 장식
      box(b, "#E8F7FF", cx, cz, 0.72, 0.72, 0.72, 0.74, 0, GL);
      box(b, C.lavender, cx, cz, 0.82, 0.12, 0.82, 1.46, 0, M);
      b.add("dome", P, C.pink, cx, 1.58, cz, 0.54, 0.24, 0.54);
      // 안에 놓인 방석 위 토끼·곰 봉제인형 미니어처
      b.add("disc", P, C.butter, cx, 0.76, cz, 0.58, 0.06, 0.58);
      // 토끼 인형
      b.add("ball", P, "#F7ECEE", cx - 0.15, 0.94, cz, 0.24, 0.22, 0.22);
      b.add("pill", P, "#F7ECEE", cx - 0.2, 1.12, cz, 0.07, 0.18, 0.07, 0, 0, 0.15);
      b.add("pill", P, "#F7ECEE", cx - 0.1, 1.12, cz, 0.07, 0.18, 0.07, 0, 0, -0.15);
      // 곰돌이 인형
      b.add("ball", P, "#C4A68D", cx + 0.16, 0.92, cz + 0.04, 0.24, 0.22, 0.22);
      b.add("ball", P, "#C4A68D", cx + 0.08, 1.04, cz + 0.04, 0.09, 0.09, 0.07);
      b.add("ball", P, "#C4A68D", cx + 0.24, 1.04, cz + 0.04, 0.09, 0.09, 0.07);
      return true;
    }
    case "rk_hotspot_balloon_arch": {
      if (isStd) shadow(b, cx, cz, 1.88, 0.82);
      for (const sx of [-0.76, 0.76]) {
        b.add("disc", M, C.cream, cx + sx, 0.06, cz, 0.42, 0.12, 0.42);
        b.add("cyl", M, C.gold, cx + sx, 0.52, cz, 0.07, 0.9, 0.07);
      }
      const bCols = [C.pink, C.butter, C.mint, C.lavender, C.sky, C.pink, C.butter, C.mint, C.lavender, C.sky, C.pink];
      for (let i = 0; i < 11; i++) {
        const a = Math.PI - (i / 10) * Math.PI;
        const bx = cx + Math.cos(a) * 0.76;
        const by = 0.98 + Math.sin(a) * 0.94;
        const s = 0.34 + (i % 2) * 0.05;
        b.add("ball", P, bCols[i], bx, by, cz + (i % 2 ? 0.03 : -0.03), s, s * 1.08, s);
      }
      // 양쪽 기둥 리본 장식
      for (const sx of [-0.76, 0.76]) b.add("heart", P, C.pink, cx + sx, 0.76, cz + 0.16, 0.24, 0.24, 0.16);
      return true;
    }
    case "rk_hotspot_snack_island": {
      if (isStd) shadow(b, cx, cz, 1.78, 0.88);
      // 민트 하부장 + 크림 트림
      box(b, C.mint, cx, cz, 1.62, 0.56, 0.72, 0, 0, M);
      box(b, C.cream, cx, cz + 0.37, 1.46, 0.4, 0.03, 0.08, 0, P);
      // 유리 상단 쇼케이스 + 내부 진열 선반 2단 + 상단 조명
      box(b, "#E8F7FF", cx, cz, 1.58, 0.68, 0.68, 0.56, 0, GL);
      box(b, C.white, cx, cz, 1.48, 0.04, 0.56, 0.6, 0, M);
      box(b, C.white, cx, cz - 0.04, 1.48, 0.04, 0.48, 0.92, 0, M);
      box(b, "#FFF6DC", cx, cz, 1.44, 0.05, 0.12, 1.24, 0, G);
      // 1층 케이크 2종 + 2층 푸딩/마카롱
      b.add("cyl", P, C.cream, cx - 0.42, 0.72, cz, 0.3, 0.16, 0.3);
      b.add("ball", P, C.pinkDeep, cx - 0.42, 0.82, cz, 0.09, 0.09, 0.09);
      b.add("cyl", P, C.pink, cx + 0.02, 0.72, cz, 0.32, 0.18, 0.32);
      b.add("ball", P, C.white, cx + 0.02, 0.83, cz, 0.12, 0.07, 0.12);
      b.add("dome", P, C.butter, cx + 0.46, 0.66, cz, 0.24, 0.18, 0.24);
      for (let i = 0; i < 4; i++) {
        b.add("disc", P, [C.pink, C.mint, C.lavender, C.butter][i], cx - 0.45 + i * 0.3, 1.0, cz - 0.04, 0.18, 0.1, 0.18);
      }
      return true;
    }

    // ── Tier 3: 지역 대표 — 지역 대표 크리에이터 세트 ──────────────────
    case "rk_landmark_trophy_case": {
      if (isStd) shadow(b, cx, cz, 0.96, 0.96);
      // 월넛+골드 2단 받침대
      box(b, C.plum, cx, cz, 0.8, 0.64, 0.8, 0, 0, M);
      box(b, C.gold, cx, cz, 0.84, 0.07, 0.84, 0.62, 0, P);
      // 유리 타워 + 스포트라이트 바닥 + 대형 골드 우승 트로피
      box(b, "#E8F7FF", cx, cz, 0.72, 0.96, 0.72, 0.7, 0, GL);
      b.add("disc", G, "#FFF3C4", cx, 0.72, cz, 0.46, 0.03, 0.46);
      b.add("cyl", P, C.gold, cx, 0.84, cz, 0.24, 0.14, 0.24);
      b.add("cyl", P, C.butter, cx, 1.06, cz, 0.32, 0.3, 0.32);
      b.add("ring", P, C.gold, cx - 0.2, 1.08, cz, 0.18, 0.18, 0.18);
      b.add("ring", P, C.gold, cx + 0.2, 1.08, cz, 0.18, 0.18, 0.18);
      // 상단 코니스 + 별빛 문장
      box(b, C.plum, cx, cz, 0.82, 0.1, 0.82, 1.66, 0, M);
      b.add("star", G, C.butter, cx, 1.85, cz, 0.32, 0.32, 0.16);
      return true;
    }
    case "rk_landmark_ring_booth": {
      if (isStd) shadow(b, cx, cz, 0.92, 0.92);
      b.add("disc", P, C.lavender, cx, 0.02, cz, 0.86, 0.03, 0.86);
      // 3발 삼각대 다리
      for (let i = 0; i < 3; i++) {
        const a = i * ((Math.PI * 2) / 3) + 0.5;
        b.add("cyl", M, C.plum, cx + Math.sin(a) * 0.16, 0.34, cz + Math.cos(a) * 0.16, 0.05, 0.72, 0.05, -a, 0.36);
      }
      // 중앙 스탠드 봉 + 거대 발광 링라이트 + 중앙 카메라
      b.add("cyl", M, C.plum, cx, 0.92, cz, 0.06, 0.82, 0.06);
      b.add("ring", G, C.white, cx, 1.48, cz, 0.76, 0.76, 0.76);
      b.add("ring", P, C.pink, cx, 1.48, cz - 0.03, 0.82, 0.82, 0.56);
      b.add("box", P, C.mint, cx, 1.46, cz, 0.18, 0.24, 0.1);
      b.add("cyl", M, C.plum, cx, 1.48, cz + 0.07, 0.09, 0.05, 0.09, 0, Math.PI / 2);
      return true;
    }
    case "rk_landmark_lounge_pod": {
      if (isStd) shadow(b, cx, cz, 1.82, 1.82);
      // 둥근 우드 플랫폼 + 앞트임 C자 캡슐 쉘 + 포근한 반구 돔 캐노피 (내부 소파가 정면에서 한눈에 보이게)
      b.add("disc", M, C.woodWarm, cx, 0.07, cz, 1.68, 0.14, 1.68);
      b.add("box", P, C.lavender, cx, 0.66, cz - 0.56, 1.26, 0.96, 0.24);
      for (const sx of [-0.62, 0.62]) {
        b.add("box", P, C.lavender, cx + sx, 0.62, cz - 0.16, 0.22, 0.88, 0.92);
      }
      // 앞쪽 포근한 크림 시트 + 버터·로즈 쿠션 + 내부 간접 조명 띠
      b.add("disc", P, C.cream, cx, 0.24, cz + 0.04, 1.18, 0.18, 1.06);
      b.add("ball", P, C.butter, cx - 0.26, 0.46, cz - 0.28, 0.34, 0.28, 0.24, 0.2);
      b.add("ball", P, C.pink, cx + 0.24, 0.46, cz - 0.28, 0.34, 0.28, 0.24, -0.2);
      b.add("dome", P, C.lavenderDeep, cx, 1.18, cz - 0.08, 1.56, 1.14, 1.54);
      b.add("ring", G, "#FFF3CF", cx, 1.14, cz + 0.02, 1.34, 1.34, 0.56, 0, Math.PI / 2);
      // 사이드 작은 트레이
      b.add("cyl", M, C.woodDeep, cx + 0.64, 0.26, cz + 0.44, 0.08, 0.36, 0.08);
      b.add("disc", P, C.white, cx + 0.64, 0.46, cz + 0.44, 0.36, 0.05, 0.36);
      return true;
    }
    case "rk_landmark_banner_stand": {
      if (isStd) shadow(b, cx, cz, 0.78, 0.78);
      b.add("disc", M, C.cream, cx, 0.06, cz, 0.62, 0.12, 0.62);
      b.add("disc", P, C.gold, cx, 0.14, cz, 0.44, 0.07, 0.44);
      b.add("cyl", M, C.gold, cx, 1.04, cz - 0.06, 0.07, 1.84, 0.07);
      b.add("cyl", M, C.gold, cx, 1.72, cz + 0.02, 0.06, 0.76, 0.06, 0, 0, Math.PI / 2);
      // 드리워진 배너 천 + 뾰족 끝 + 별 문장
      b.add("box", P, C.lavender, cx, 1.24, cz + 0.04, 0.62, 0.94, 0.06);
      b.add("earCat", P, C.lavender, cx, 0.68, cz + 0.04, 0.58, 0.32, 0.14, 0, 0, Math.PI);
      b.add("star", G, C.butter, cx, 1.3, cz + 0.09, 0.36, 0.36, 0.12);
      b.add("star", P, C.gold, cx, 2.0, cz - 0.06, 0.26, 0.26, 0.18);
      return true;
    }

    // ── Tier 4: 전국구 — 전국구 플래그십 아레나 세트 ────────────────────
    case "rk_national_fountain": {
      if (isStd) shadow(b, cx, cz, 1.9, 1.9);
      // 대리석 원형 1단 수조 + 반짝이는 하늘빛 물판
      b.add("disc", M, C.cream, cx, 0.16, cz, 1.74, 0.32, 1.74);
      b.add("disc", P, C.gold, cx, 0.32, cz, 1.78, 0.05, 1.78);
      b.add("disc", G, "#BDE7FA", cx, 0.34, cz, 1.48, 0.03, 1.48);
      // 중앙 기둥 + 2단 수조 + 4줄기 선명한 폭포 물줄기·물보라
      b.add("cyl", M, C.cream, cx, 0.66, cz, 0.38, 0.64, 0.38);
      b.add("disc", M, C.white, cx, 0.94, cz, 0.96, 0.16, 0.96);
      b.add("disc", G, "#D4F2FF", cx, 1.03, cz, 0.82, 0.03, 0.82);
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + 0.4;
        const ca = Math.cos(a), sa = Math.sin(a);
        b.add("pill", P, "#8CCDF0", cx + ca * 0.46, 0.78, cz + sa * 0.46, 0.14, 0.34, 0.14, -a, 0.28);
        b.add("ball", P, "#8CCDF0", cx + ca * 0.62, 0.46, cz + sa * 0.62, 0.22, 0.16, 0.22);
        b.add("ball", G, "#DFF6FF", cx + ca * 0.54, 0.56, cz + sa * 0.54, 0.11, 0.14, 0.11);
      }
      // 꼭대기 황금 별 장식
      b.add("cyl", P, C.gold, cx, 1.2, cz, 0.16, 0.44, 0.16);
      b.add("star", G, C.butter, cx, 1.54, cz, 0.48, 0.48, 0.22);
      return true;
    }
    case "rk_national_stage_arch": {
      if (isStd) shadow(b, cx, cz, 2.86, 0.92);
      // 가운데 로열 레드카펫 러너 + 골드 테두리
      box(b, "#E7A0AC", cx, cz, 2.1, 0.03, 0.86, 0, 0, P);
      box(b, C.butter, cx, cz, 1.9, 0.035, 0.68, 0, 0, P);
      box(b, "#E7A0AC", cx, cz, 1.8, 0.04, 0.6, 0, 0, P);
      // 좌우 대형 아이보리/골드 기둥 + 바닥 조명
      for (const sx of [-1.14, 1.14]) {
        box(b, C.cream, cx + sx, cz, 0.44, 0.22, 0.44, 0, 0, M);
        box(b, C.white, cx + sx, cz, 0.32, 1.38, 0.32, 0.2, 0, M);
        box(b, C.gold, cx + sx, cz, 0.38, 0.12, 0.38, 1.54, 0, P);
        b.add("ball", G, "#FFF3C4", cx + sx * 0.72, 0.1, cz + 0.28, 0.16, 0.12, 0.16);
      }
      // 웅장한 아치 + 5개의 별 문장
      b.add("arch", P, C.lavenderDeep, cx, 1.54, cz, 2.34, 1.48, 1.6);
      b.add("arch", G, C.butter, cx, 1.54, cz + 0.06, 2.26, 1.42, 0.8);
      for (let i = -2; i <= 2; i++) {
        const a = (i / 2) * 0.62;
        const sx = cx + Math.sin(a) * 1.1;
        const sy = 1.6 + Math.cos(a) * 0.68;
        const sc = i === 0 ? 0.44 : 0.24;
        b.add("star", G, C.butter, sx, sy, cz + 0.14, sc, sc, 0.16);
      }
      return true;
    }
    case "rk_national_holo_monolith": {
      if (isStd) shadow(b, cx, cz, 1.8, 0.86);
      // 계단식 플래그십 베이스 + 양옆 유리 기둥 핀
      box(b, C.plum, cx, cz, 1.62, 0.24, 0.74, 0, 0, M);
      box(b, C.cream, cx, cz, 1.42, 0.2, 0.62, 0.22, 0, M);
      for (const sx of [-0.66, 0.66]) {
        box(b, "#DFF3FB", cx + sx, cz, 0.12, 1.24, 0.32, 0.42, 0, GL);
        box(b, C.gold, cx + sx, cz, 0.08, 1.28, 0.08, 0.42, 0, P);
      }
      // 반짝이는 홀로그램 스크린 + 순위 막대 3개 + 상단 별
      b.add("box", GL, "#DFF6FF", cx, 1.18, cz, 1.18, 0.84, 0.08);
      b.add("box", G, C.butter, cx - 0.12, 1.38, cz + 0.05, 0.78, 0.14, 0.03);
      b.add("box", G, C.pink, cx - 0.18, 1.18, cz + 0.05, 0.62, 0.12, 0.03);
      b.add("box", G, C.mint, cx - 0.24, 0.98, cz + 0.05, 0.48, 0.12, 0.03);
      b.add("star", G, C.butter, cx, 1.88, cz, 0.42, 0.42, 0.18);
      return true;
    }
    case "rk_national_royal_lounge": {
      if (isStd) shadow(b, cx, cz, 1.88, 1.82);
      // 로열 데이베드 본체 + 4개 금빛 다리 · 굵직한 캐노피 기둥
      for (const sx of [-0.68, 0.68]) for (const sz of [-0.62, 0.62]) {
        b.add("cyl", P, C.gold, cx + sx, 0.08, cz + sz, 0.12, 0.16, 0.12);
        b.add("cyl", M, C.gold, cx + sx, 1.0, cz + sz, 0.09, 1.8, 0.09);
      }
      b.add("box", P, C.pink, cx, 0.3, cz, 1.58, 0.32, 1.46);
      b.add("box", P, C.cream, cx, 0.48, cz, 1.42, 0.12, 1.32);
      // 포근한 2단 등받이 + 매트리스에 밀착된 하트/별 쿠션
      b.add("box", P, C.pink, cx, 0.72, cz - 0.58, 1.44, 0.42, 0.18);
      b.add("box", P, C.cream, cx, 0.72, cz - 0.48, 1.32, 0.3, 0.06);
      b.add("heart", P, C.pinkDeep, cx - 0.32, 0.64, cz - 0.34, 0.36, 0.36, 0.22);
      b.add("star", P, C.butter, cx + 0.32, 0.64, cz - 0.34, 0.36, 0.36, 0.22);
      // 상단 캐노피 프레임 & 보들보들 지붕
      box(b, C.cream, cx, cz, 1.54, 0.1, 1.44, 1.78, 0, P);
      b.add("dome", P, C.lavender, cx, 1.88, cz, 1.52, 0.38, 1.42);
      b.add("star", G, C.butter, cx, 2.08, cz, 0.22, 0.22, 0.16);
      return true;
    }

    default:
      return false;
  }
}

/**
 * 상위 등급 신규 구역 (스트리머 스튜디오존 / 전국구 e스포츠 아레나) 미해금 공사 중 모델
 */
export function drawRankZoneConstruction(b, zoneId, bounds, pick = null) {
  const { x0, x1, z0, z1, cx, cz } = bounds;
  const w = x1 - x0;
  const h = z1 - z0;
  const C = RANK_PALETTE;
  if (zoneId === "streaming_studio") {
    // 2x2 천 덮인 방송 데스크 박스 + 왼쪽 적재된 흡음 폼 + 뒤쪽 크로마 천 롤 + 오른쪽 링라이트 목재 크레이트 + 안전 콘
    for (const dx of [-w * 0.22, w * 0.22]) {
      for (const dz of [-h * 0.16, h * 0.18]) {
        const px = cx + dx, pz = cz + dz - 0.25;
        b.add("box", "std", C.woodWarm, px, 0.36, pz, 2.0, 0.72, 0.88, 0, 0, 0, pick);
        b.add("box", "std", "#F5F0E8", px, 0.78, pz, 2.12, 0.12, 0.96, 0, 0, 0, pick);
        b.add("box", "std", C.lavender, px, 0.52, pz + 0.44, 2.12, 0.44, 0.05, 0, 0, 0, pick);
      }
    }
    for (let i = 0; i < 3; i++) {
      b.add("box", "plush", i % 2 ? C.pink : C.lavender, x0 + 1.05, 0.32 + i * 0.24, cz + 0.6, 1.1, 0.2, 1.1, 0.12 * i, 0, 0, pick);
    }
    b.add("cyl", "plush", C.mint, cx, 0.28, z0 + 1.35, 0.42, 3.8, 0.42, 0, 0, Math.PI / 2, pick);
    b.add("box", "std", C.woodWarm, x1 - 1.7, 0.55, z1 - 1.6, 1.25, 1.1, 1.25, 0.1, 0, 0, pick);
    b.add("ring", "plush", C.butter, x1 - 1.7, 1.22, z1 - 1.6, 0.72, 0.72, 0.5, 0.2, 0.25, 0, pick);
    for (const sx of [x0 + 1.4, x1 - 1.4]) {
      b.add("cone", "plush", C.peach, sx, 0.34, z1 - 1.15, 0.42, 0.68, 0.42, 0, 0, 0, pick);
    }
    return true;
  }
  if (zoneId === "esports_arena") {
    // 2단 미완성 무대 판 + 좌우 천 덮인 5석 프로 부스 블록 + 팀 깃발 롤 + 가운데 트로피 크레이트 + 앞쪽 벨벳 로프 번들
    const stW = w * 0.74, stD = h * 0.62;
    b.add("box", "std", C.cream, cx, 0.12, cz, stW, 0.24, stD, 0, 0, 0, pick);
    b.add("box", "plush", C.gold, cx, 0.25, cz, stW + 0.1, 0.04, stD + 0.1, 0, 0, 0, pick);
    for (const side of [-1, 1]) {
      const bx = cx + side * 3.1;
      const drape = side < 0 ? C.pink : C.sky;
      b.add("box", "std", C.woodWarm, bx, 0.58, cz, 1.1, 0.72, stD * 0.68, 0, 0, 0, pick);
      b.add("box", "std", "#F5F0E8", bx, 0.98, cz, 1.22, 0.12, stD * 0.72, 0, 0, 0, pick);
      b.add("box", "plush", drape, bx - side * 0.58, 0.72, cz, 0.06, 0.46, stD * 0.72, 0, 0, 0, pick);
      b.add("cyl", "plush", drape, x0 + (side < 0 ? 1.8 : w - 1.8), 0.32, z0 + 1.7, 0.38, 1.8, 0.38, Math.PI / 2, 0, 0, pick);
    }
    b.add("box", "std", C.plum, cx, 0.56, cz, 1.04, 0.66, 1.04, 0, 0, 0, pick);
    b.add("box", "glass", "#EDF7FF", cx, 1.32, cz, 0.9, 0.92, 0.9, 0, 0, 0, pick);
    b.add("star", "plush", C.butter, cx, 1.32, cz, 0.48, 0.48, 0.24, 0, 0, 0, pick);
    for (let i = -1; i <= 1; i++) {
      b.add("cyl", "std", C.gold, cx + i * 1.4, 0.45, z1 - 1.05, 0.14, 0.82, 0.14, 0, 0, 0, pick);
      b.add("ball", "plush", C.pinkDeep, cx + i * 1.4, 0.88, z1 - 1.05, 0.2, 0.2, 0.2, 0, 0, 0, pick);
    }
    return true;
  }
  return false;
}

/**
 * 상위 등급 신규 구역 (스트리머 스튜디오존 / 전국구 e스포츠 아레나) 로우폴리 3D 모델.
 * decorOnly=true 면 1층/기존 좌석 렌더링과 겹치지 않도록 무대·배경·소품만 그리고,
 * decorOnly=false 면 프리뷰 시안용 방송 포드/5v5 선수석까지 함께 그린다.
 */
export function drawRankZoneModel(b, zoneId, bounds, { night = false, decorOnly = false } = {}) {
  const { x0, x1, z0, z1, cx, cz } = bounds;
  const w = x1 - x0;
  const h = z1 - z0;
  const C = RANK_PALETTE;
  const lit = night ? "glow" : "std";

  if (zoneId === "streaming_studio") {
    // 1) 뒤쪽 크로마키 민트 월 + ON AIR 네온 사인 + 방송 카메라 삼각대
    b.add("box", "std", C.lavenderDeep, cx, 0.95, z0 + 0.34, w - 2.2, 1.9, 0.18);
    b.add("box", "plush", C.mint, cx - 1.2, 0.95, z0 + 0.46, w * 0.48, 1.5, 0.06);
    b.add("box", "std", C.plum, cx + 2.8, 1.52, z0 + 0.46, 2.2, 0.56, 0.1);
    b.add("box", "glow", C.pink, cx + 2.8, 1.52, z0 + 0.52, 1.85, 0.34, 0.04);
    // 왼쪽 벽 파스텔 흡음 폼 타일
    for (let i = 0; i < 4; i++) {
      const fz = z0 + 2.0 + i * 2.1;
      b.add("box", "plush", i % 2 ? C.pink : C.lavender, x0 + 0.34, 1.15, fz, 0.14, 1.45, 1.45);
      b.add("box", "plush", C.cream, x0 + 0.43, 1.15, fz, 0.05, 0.92, 0.92, Math.PI / 4);
    }
    // 구석 방송 소품: 대형 카메라 삼각대 + 코지 빈백 휴식 코너
    const camX = x1 - 1.55, camZ = z1 - 1.55;
    shadow(b, camX, camZ, 1.1);
    b.add("cyl", "std", C.plum, camX, 0.65, camZ, 0.08, 1.3, 0.08);
    b.add("box", "plush", C.plum, camX, 1.36, camZ, 0.44, 0.32, 0.58, -0.6);
    b.add("ball", "glow", C.mint, camX - 0.18, 1.46, camZ - 0.18, 0.12, 0.12, 0.12);
    b.add("ball", "plush", C.pink, x0 + 1.65, 0.32, z1 - 1.45, 1.1, 0.62, 1.1);
    miniPlant(b, x1 - 1.2, z0 + 1.2, 0.9);

    if (!decorOnly) {
      // 프리뷰용 4인 스트리머 포드 (듀얼 모니터 + 링라이트 + 붐마이크 + 게이밍 체어)
      const cols = [-w * 0.22, w * 0.22];
      const rows = [-h * 0.16, h * 0.18];
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < cols.length; c++) {
          const px = cx + cols[c], pz = cz + rows[r];
          b.add("disc", "plush", "#E5DDF5", px, 0.025, pz + 0.35, 2.9, 0.02, 2.3);
          shadow(b, px, pz, 2.4, 1.6, 0.03);
          // 책상 + 듀얼 모니터
          box(b, C.woodWarm, px, pz - 0.3, 2.2, 0.09, 0.95, 0.72, 0, "std");
          for (const sx of [-0.96, 0.96]) box(b, C.lavenderDeep, px + sx, pz - 0.3, 0.1, 0.72, 0.84, 0, 0, "std");
          b.add("box", "std", C.plum, px - 0.38, 1.14, pz - 0.52, 0.88, 0.54, 0.06, 0.14);
          b.add("box", "glow", C.sky, px - 0.38, 1.14, pz - 0.48, 0.78, 0.44, 0.02, 0.14);
          b.add("box", "std", C.plum, px + 0.46, 1.14, pz - 0.52, 0.76, 0.5, 0.06, -0.22);
          b.add("box", "glow", C.pink, px + 0.46, 1.14, pz - 0.48, 0.66, 0.4, 0.02, -0.22);
          // 책상 위 링라이트 + 붐마이크
          b.add("cyl", "std", C.plum, px + 0.02, 1.04, pz - 0.66, 0.05, 0.52, 0.05);
          b.add("ring", "glow", C.white, px + 0.02, 1.56, pz - 0.64, 0.52, 0.52, 0.52);
          b.add("cyl", "std", C.plum, px - 0.82, 1.02, pz - 0.35, 0.04, 0.48, 0.04, 0, 0, -0.45);
          b.add("ball", "plush", C.lavender, px - 0.64, 1.24, pz - 0.28, 0.13, 0.13, 0.13);
          // 방송용 게이밍 체어
          b.add("cyl", "std", C.plum, px, 0.2, pz + 0.62, 0.12, 0.36, 0.12);
          b.add("ball", "plush", C.pink, px, 0.46, pz + 0.62, 0.8, 0.24, 0.74);
          b.add("box", "plush", C.pink, px, 0.9, pz + 0.94, 0.7, 0.84, 0.16);
          b.add("ball", "plush", C.white, px, 1.2, pz + 0.9, 0.48, 0.2, 0.18);
        }
      }
    }
    return true;
  }

  if (zoneId === "esports_arena") {
    // 1) 2단 챔피언 무대 + 로즈/스카이 양팀 코너 바닥 포인트
    const stW = w * 0.76, stD = h * 0.66;
    b.add("box", "std", C.cream, cx, 0.1, cz, stW, 0.2, stD);
    b.add("box", "plush", C.gold, cx, 0.21, cz, stW + 0.12, 0.04, stD + 0.12);
    b.add("box", "plush", "#FCE6EE", cx - stW * 0.28, 0.235, cz, stW * 0.36, 0.02, stD * 0.84);
    b.add("box", "plush", "#E5F3FC", cx + stW * 0.28, 0.235, cz, stW * 0.36, 0.02, stD * 0.84);
    // 2) 북쪽 대형 중계 전광판 아치 + 양쪽 트러스 기둥
    const archW = Math.min(w - 2.8, 12.6), archZ = z0 + 0.95;
    for (const sx of [-archW / 2, archW / 2]) {
      b.add("box", "std", C.plum, cx + sx, 1.55, archZ, 0.36, 3.1, 0.36);
      b.add("box", "glow", sx < 0 ? C.pink : C.sky, cx + sx, 1.55, archZ + 0.2, 0.16, 2.5, 0.04);
    }
    b.add("box", "std", C.plum, cx, 2.75, archZ, archW + 0.4, 1.45, 0.32);
    b.add("box", lit, "#DFF4FF", cx, 2.75, archZ + 0.18, archW - 0.8, 1.08, 0.04);
    b.add("box", "glow", C.pink, cx - archW * 0.22, 2.75, archZ + 0.21, archW * 0.28, 0.42, 0.02);
    b.add("box", "glow", C.sky, cx + archW * 0.22, 2.75, archZ + 0.21, archW * 0.28, 0.42, 0.02);
    b.add("star", "glow", C.butter, cx, 3.68, archZ + 0.14, 0.72, 0.72, 0.28);
    // 3) 무대 중앙 우승 트로피 단상
    shadow(b, cx, cz, 1.35, 1.35, 0.24);
    b.add("cyl", "std", C.plum, cx, 0.62, cz, 0.96, 0.82, 0.96);
    b.add("box", "glass", "#E8F7FF", cx, 1.44, cz, 0.88, 0.82, 0.88);
    b.add("cyl", "plush", C.gold, cx, 1.28, cz, 0.36, 0.36, 0.36);
    b.add("star", "glow", C.butter, cx, 1.68, cz, 0.44, 0.44, 0.2);
    // 4) 앞쪽 관람석 벤치 + 벨벳 로프 기둥
    for (let i = -2; i <= 2; i++) {
      b.add("cyl", "std", C.gold, cx + i * 2.4, 0.42, z1 - 0.85, 0.12, 0.8, 0.12);
      b.add("ball", "plush", C.pinkDeep, cx + i * 2.4, 0.86, z1 - 0.85, 0.18, 0.18, 0.18);
      if (i < 2) b.add("cyl", "plush", C.pinkDeep, cx + i * 2.4 + 1.2, 0.68, z1 - 0.85, 0.06, 2.36, 0.06, 0, 0, Math.PI / 2);
    }
    miniPlant(b, x0 + 1.1, z0 + 1.1, 0.95);
    miniPlant(b, x1 - 1.1, z0 + 1.1, 0.95);

    if (!decorOnly) {
      // 프리뷰용 5v5 마주보는 양팀 프로 부스 (왼쪽 로즈팀 5석 vs 오른쪽 스카이팀 5석)
      for (const side of [-1, 1]) {
        const teamCol = side < 0 ? C.pink : C.sky;
        const deskX = cx + side * 3.1;
        const chairX = cx + side * 4.55;
        const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        box(b, C.woodWarm, deskX, cz, 1.0, 0.1, stD * 0.72, 0.88, 0, "std");
        box(b, teamCol, deskX - side * 0.48, cz, 0.08, 0.68, stD * 0.72, 0.22, 0, "plush");
        for (let i = 0; i < 5; i++) {
          const sz = cz - stD * 0.28 + i * ((stD * 0.56) / 4);
          b.add("box", "std", C.plum, deskX - side * 0.14, 1.32, sz, 0.06, 0.52, 0.86, 0);
          b.add("box", "glow", teamCol, deskX + side * 0.02, 1.32, sz, 0.03, 0.44, 0.76, 0);
          b.add("ball", "plush", teamCol, chairX, 0.62, sz, 0.72, 0.24, 0.72, yaw);
          b.add("box", "plush", teamCol, chairX + side * 0.34, 1.06, sz, 0.15, 0.78, 0.62, 0);
        }
      }
    }
    return true;
  }
  return false;
}

// ── 3층 프로층 전용 소품 5종 + 아레나 증설형 계단식 관람석 모듈 ─────────────────
export const RANK_FLOOR_PROPS = [
  {
    id: "bleachers",
    name: "2단 관람석 단",
    w: 6,
    d: 2.8,
    height: 1.9,
    desc: "로즈·스카이 양팀 포인트가 들어간 2단 계단식 단독 관람 벤치",
  },
  {
    id: "arena_stands",
    name: "아레나 증설형 관람석",
    w: 18.8,
    d: 10.0,
    height: 1.98,
    desc: "아레나 앞 4단 32석 증설 구조(ARENA_STANDS)와 1:1 호환되는 계단식 관람석 모듈",
  },
  {
    id: "merch_display",
    name: "프로 굿즈 진열대",
    w: 3.4,
    d: 1.5,
    height: 2.35,
    desc: "양팀 유니폼 저지·마스코트 봉제인형·기념품이 진열된 유리 쇼케이스",
  },
  {
    id: "trophy_wall",
    name: "명예의 트로피 벽",
    w: 4.4,
    d: 1.0,
    height: 2.85,
    desc: "뒷벽용 2단 진열 선반과 우승 컵·방패·메달·크리스탈 트로피 7종",
  },
  {
    id: "photo_zone",
    name: "프로층 포토존",
    w: 4.4,
    d: 2.2,
    height: 2.75,
    desc: "파스텔 아치 배경판·후광 링·양쪽 소프트박스 스튜디오 조명 포토스팟",
  },
  {
    id: "fan_snack_bar",
    name: "응원 간식 매대",
    w: 3.0,
    d: 1.4,
    height: 2.25,
    desc: "치킨 박스·응원 에이드 컵·스트라이프 차양이 어우러진 프로층 팬 간식 매대",
  },
  {
    id: "merch_stall",
    name: "굿즈 판매대",
    w: 2.5,
    d: 1.3,
    height: 2.15,
    desc: "응원봉 거치대·팀 머플러 행거·포토카드 스탠드가 놓인 오픈형 팬 굿즈 판매대",
  },
  {
    id: "signature_wall",
    name: "선수 사인 벽",
    w: 3.0,
    d: 0.3,
    height: 2.35,
    desc: "프로 선수 사인 액자와 팬 하트·별 스티커가 붙은 벽 밀착형 슬림 사인 보드",
  },
  {
    id: "highlight_tv",
    name: "하이라이트 대형 TV 존",
    w: 3.5,
    d: 2.6,
    height: 2.3,
    desc: "경기 하이라이트 대형 스크린 스탠드와 앞쪽 폭신한 빈백 2개·라운지 러그",
  },
  {
    id: "pennant_string",
    name: "팀 깃발 줄",
    w: 4.8,
    d: 0.24,
    height: 2.6,
    desc: "파스텔 팀 컬러 삼각 깃발이 곡선 줄에 걸린 벽면 가랜드 (length·colors 인자 지원)",
  },
  {
    id: "tourney_poster",
    name: "대회 포스터 액자",
    w: 1.24,
    d: 0.22,
    height: 2.64,
    desc: "e스포츠 대회 그래픽 3종(챔피언 컵·라이벌 VS·별빛 파이널)을 담은 벽걸이 액자 (variant 0~2)",
  },
  {
    id: "sponsor_banner",
    name: "스폰서 현수막",
    w: 4.2,
    d: 0.22,
    height: 2.6,
    desc: "프로 리그 후원 심볼과 기하학 리본 패턴이 들어간 가로형 벽면 현수막 (width·color 인자 지원)",
  },
  {
    id: "neon_strip",
    name: "벽 네온 띠",
    w: 4.4,
    d: 0.16,
    height: 2.58,
    desc: "낮에는 파스텔 몰딩, 밤(night)에 부드럽게 발광하는 벽면 네온 라이트 바 (length·color 인자 지원)",
  },
  {
    id: "popcorn",
    name: "아레나 팝콘 매대",
    w: 2.2,
    d: 1.25,
    height: 2.15,
    desc: "유리 팝콘 기계와 줄무늬 팝콘 통이 진열된 아레나 응원 매대 (live·night 인자 지원)",
  },
  {
    id: "hotdog",
    name: "응원 핫도그 매대",
    w: 2.2,
    d: 1.25,
    height: 2.15,
    desc: "롤러 그릴과 핫도그 진열대·소스 통이 놓인 아레나 응원 매대 (live·night 인자 지원)",
  },
  {
    id: "nuggets",
    name: "너겟 박스 매대",
    w: 2.2,
    d: 1.25,
    height: 2.15,
    desc: "보온 진열장과 테이크아웃 너겟 박스 더미가 놓인 아레나 응원 매대 (live·night 인자 지원)",
  },
  {
    id: "team_drink",
    name: "팀 컬러 음료 매대",
    w: 2.2,
    d: 1.25,
    height: 2.15,
    desc: "팀 컬러 디스펜서와 팀 컬러 컵 탑이 진열된 아레나 응원 매대 (teamColor·live·night 인자 지원)",
  },
  {
    id: "feast_table",
    name: "선수단 회식 테이블",
    w: 3.9,
    d: 3.3,
    height: 1.15,
    desc: "선수 5명이 둘러앉는 방석·낮은 상과 1~3단계 회식 만찬 세트 (tier·teamColor 인자 지원)",
  },
];

export const RANK_FLOOR_PROP_BY_ID = new Map(RANK_FLOOR_PROPS.map((p) => [p.id, p]));

/**
 * 로컬 좌표 (lx, y, lz) 를 중심 (cx, cz) 기준 Y축 회전 ry(Three.js "YXZ") 로 변환해 emit 하는 헬퍼.
 */
function makePropEmitter(b, cx, cz, ry = 0, pick = null, baseY = 0) {
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const wx = (lx, lz) => cx + lx * cos + lz * sin;
  const wz = (lx, lz) => cz - lx * sin + lz * cos;
  const emit = (geo, mat, hex, lx, y, lz, sx, sy, sz, lry = 0, lrx = 0, lrz = 0) => {
    b.add(geo, mat, hex, wx(lx, lz), baseY + y, wz(lx, lz), sx, sy, sz, ry + lry, lrx, lrz, pick);
  };
  const pbox = (hex, lx, lz, w, h, d, y0 = 0, lry = 0, mat = "std") => {
    emit("box", mat, hex, lx, y0 + h / 2, lz, w, h, d, lry, 0, 0);
  };
  const pshade = (lx, lz, w, d = w, y = 0.015) => {
    emit("plane", "shade", RANK_PALETTE.white, lx, y, lz, w, 1, d, 0, 0, 0);
  };
  return { emit, pbox, pshade, wx, wz };
}

/**
 * 아레나 앞 계단식 관람석의 한쪽 단 (기본 4석 폭 7.8칸, ry=0 일 때 북쪽 -Z 아레나를 바라본다).
 */
export function drawArenaStandTier(
  b,
  cx,
  cz,
  {
    width = 7.8,
    rowH = 0,
    row = 0,
    side = "left",
    team = side,
    unlocked = true,
    isTopRow = false,
    night = false,
    ry = 0,
    pick = null,
  } = {},
) {
  const C = RANK_PALETTE;
  const { emit, pbox, pshade } = makePropEmitter(b, cx, cz, ry, pick);
  const isLeft = side === "left";
  const isRose = team === "left";
  const col = isRose ? C.pink : C.sky;
  const colDeep = isRose ? C.pinkDeep : C.skyDeep;

  if (!unlocked) {
    pbox("#E4DEEF", 0, 0, width, 0.022, 1.24, 0, 0, "plush");
    pbox(isRose ? "#F6DCE7" : "#DCECF9", 0, 0.02, width - 0.56, 0.012, 0.22, 0.016, 0, "plush");
    for (const sx of [-(width / 2 - 0.16), width / 2 - 0.16]) {
      for (const sz of [-0.52, 0.52]) {
        emit("cyl", "plush", C.lavender, sx, 0.04, sz, 0.12, 0.06, 0.12);
      }
    }
    return;
  }

  const riserCol = "#E9E2F3";
  const edgeCol = "#C9BCE3";

  // 1) 계단 단상 & 앞 엣지 스텝 조명
  if (rowH > 0) {
    pbox(riserCol, 0, 0.25, width, rowH, 2.5, 0, 0, "plush");
    pbox(edgeCol, 0, -0.97, width, 0.04, 0.1, rowH - 0.01, 0, "plush");
    pbox(night ? "#FFF3CF" : C.cream, 0, -1.01, width - 0.36, 0.026, 0.04, rowH - 0.04, 0, night ? "glow" : "std");
  } else {
    pbox(riserCol, 0, 0.12, width, 0.05, 2.08, 0, 0, "plush");
    pbox(edgeCol, 0, -0.9, width, 0.036, 0.09, 0.02, 0, "plush");
    pbox(night ? "#FFF3CF" : C.cream, 0, -0.94, width - 0.36, 0.024, 0.04, 0.02, 0, night ? "glow" : "std");
  }

  // 2) 벤치 하부 프레임 & 부드러운 접지 그림자
  pshade(0, 0.08, width - 0.1, 1.18, rowH + 0.018);
  pbox(colDeep, 0, 0.04, width - 0.1, 0.34, 0.88, rowH + 0.03, 0, "plush");
  pbox(C.cream, 0, -0.39, width - 0.28, 0.12, 0.04, rowH + 0.12, 0, "plush");

  // 3) 4석 분할 퀼팅 좌석 쿠션 & 봉제 등받이 (ARENA_STANDS 2칸 간격에 맞춘다)
  const seatStep = width >= 7.4 ? 2.0 : (width - 0.4) / 4;
  const seatW = seatStep * 0.86;
  for (let i = 0; i < 4; i++) {
    const sx = (i - 1.5) * seatStep;
    // 좌석 쿠션 상단 y = rowH + 0.45 (f3Motion 관객 착석 높이와 정확히 맞춤)
    emit("box", "plush", C.cream, sx, rowH + 0.415, -0.02, seatW, 0.07, 0.82);
    emit("box", "plush", col, sx, rowH + 0.39, -0.42, seatW - 0.1, 0.04, 0.04);
    // 개별 봉제 등받이 + 상단 볼스터 + 허리 쿠션 패드
    emit("box", "plush", col, sx, rowH + 0.67, 0.55, seatW, 0.44, 0.18);
    emit("pill", "plush", col, sx, rowH + 0.9, 0.55, 0.24, seatW * 0.84, 0.24, 0, 0, Math.PI / 2);
    emit("box", "plush", C.cream, sx, rowH + 0.66, 0.46, seatW * 0.66, 0.22, 0.04);
  }

  // 4) 양쪽 팔걸이 & 통로 쪽 금빛 스탠션 스텝 조명
  for (const dir of [-1, 1]) {
    const ex = dir * (width / 2 - 0.06);
    pbox(colDeep, ex, 0.08, 0.16, 0.46, 0.92, rowH + 0.08, 0, "plush");
    emit("pill", "plush", C.cream, ex, rowH + 0.56, 0.06, 0.2, 0.72, 0.2, 0, Math.PI / 2, 0);
  }
  const aisleX = isLeft ? width / 2 + 0.18 : -(width / 2 + 0.18);
  emit("cyl", "std", C.gold, aisleX, rowH + 0.44, -0.4, 0.11, 0.84, 0.11);
  emit("ball", night ? "glow" : "plush", night ? "#FFF3CF" : C.butter, aisleX, rowH + 0.9, -0.4, 0.18, 0.18, 0.18);

  // 5) 맨 뒷줄(지금 연 가장 높은 단) 안전 난간 + 팀 응원 페넌트
  if (isTopRow) {
    for (const px of [-(width / 2 - 0.26), 0, width / 2 - 0.26]) {
      emit("cyl", "std", C.plum, px, rowH + 0.46, 0.92, 0.09, 0.92, 0.09);
    }
    pbox(C.gold, 0, 0.92, width - 0.36, 0.09, 0.1, rowH + 0.88, 0, "plush");
    const flagX = isLeft ? -(width / 2 - 0.18) : width / 2 - 0.18;
    emit("cyl", "std", C.gold, flagX, rowH + 0.96, 0.92, 0.07, 1.56, 0.07);
    emit("box", "plush", colDeep, flagX + (isLeft ? 0.24 : -0.24), rowH + 1.56, 0.92, 0.46, 0.32, 0.05);
    emit("star", night ? "glow" : "plush", C.butter, flagX + (isLeft ? 0.24 : -0.24), rowH + 1.56, 0.96, 0.2, 0.2, 0.08);
  }
}

/**
 * 아레나 앞 4단 32석 계단식 관람석 전체 모듈 (floor3Static 의 arenaStands 와 1:1 드롭인 교체 호환).
 */
export function drawArenaStands(
  b,
  {
    openRows = 1,
    maxRows = 4,
    cx = 10.0,
    cz = 0,
    rowZ = [4.0, 6.5, 9.0, 11.5],
    halfOffset = 5.5,
    width = 7.8,
    rowStepH = 0.22,
    night = false,
    ry = 0,
    sides = ["left", "right"],
    pick = null,
  } = {},
) {
  const C = RANK_PALETTE;
  const rowsCount = Math.min(maxRows, rowZ.length);
  const { emit, pbox, wx, wz } = makePropEmitter(b, cx, cz, ry, pick);
  const aisleW = Math.max(1.2, halfOffset * 2 - width - 0.72);

  for (let row = 0; row < rowsCount; row++) {
    const lz = rowZ[row];
    const rowH = row * rowStepH;
    const unlocked = row < openRows;
    const isTopRow = row === openRows - 1;

    drawArenaStandTier(b, wx(-halfOffset, lz), wz(-halfOffset, lz), {
      width,
      rowH,
      row,
      side: "left",
      team: sides[0],
      unlocked,
      isTopRow,
      night,
      ry,
      pick,
    });
    drawArenaStandTier(b, wx(halfOffset, lz), wz(halfOffset, lz), {
      width,
      rowH,
      row,
      side: "right",
      team: sides[1],
      unlocked,
      isTopRow,
      night,
      ry,
      pick,
    });

    // 중앙 계단식 통로 카펫 (열린 단까지 계단 + 러너, 미해금은 바닥 안내)
    if (unlocked) {
      if (rowH > 0) {
        pbox("#E9E2F3", 0, lz + 0.25, aisleW, rowH, 2.5, 0, 0, "plush");
        pbox("#E9E2F3", 0, lz - 1.24, aisleW, Math.max(0.08, rowStepH * 0.52), 0.56, Math.max(0, rowH - rowStepH), 0, "plush");
      } else {
        pbox("#E9E2F3", 0, lz + 0.12, aisleW, 0.05, 2.08, 0, 0, "plush");
      }
      pbox(C.lavender, 0, lz + 0.08, aisleW - 0.36, 0.036, 2.34, rowH + (row === 0 ? 0.04 : 0), 0, "plush");
      pbox(C.gold, 0, lz + 0.08, 0.24, 0.042, 2.34, rowH + (row === 0 ? 0.04 : 0), 0, "plush");
      emit("box", night ? "glow" : "std", night ? "#FFF3CF" : C.cream, 0, rowH + 0.02, lz - 0.96, aisleW - 0.42, 0.024, 0.04);
    } else {
      pbox("#EAE4F4", 0, lz, aisleW - 0.36, 0.018, 1.24, 0, 0, "plush");
    }
  }
}

/**
 * 3층 프로층 빈 바닥·뒷벽·팬 라운지·벽 장식 전용 소품 13종 통합 드로잉 (ry=0 은 정면 +Z 방향, 벽 장식 부착면은 -Z).
 */
export function drawRankFloorProp(b, id, cx, cz, ry = 0, opts = {}) {
  const C = RANK_PALETTE;
  const night = Boolean(opts.night);
  const pick = opts.pick || null;
  const baseY = Number.isFinite(opts.y) ? opts.y : 0;
  const lit = night ? "glow" : "std";
  const { emit, pbox, pshade } = makePropEmitter(b, cx, cz, ry, pick, baseY);

  switch (id) {
    // ── ① 2단 계단식 단독 관람석 소품 (폭 약 6칸) ───────────────────────
    case "bleachers": {
      pshade(0, 0.05, 6.1, 2.95);
      // 1단 바닥 플랫폼 & 2단 계단식 단상
      pbox("#E9E2F3", 0, 0.62, 5.88, 0.08, 1.36, 0, 0, "plush");
      pbox("#E9E2F3", 0, -0.62, 5.88, 0.34, 1.32, 0, 0, "plush");
      pbox("#C9BCE3", 0, 1.28, 5.88, 0.04, 0.08, 0.05, 0, "plush");
      pbox("#C9BCE3", 0, 0.02, 5.88, 0.04, 0.08, 0.31, 0, "plush");
      pbox(night ? "#FFF3CF" : C.cream, 0, 1.32, 5.5, 0.026, 0.04, 0.04, 0, lit);
      pbox(night ? "#FFF3CF" : C.cream, 0, 0.06, 5.5, 0.026, 0.04, 0.3, 0, lit);

      // 중앙 2단 계단 통로 (라벤더 카펫 + 금빛 계단 기둥)
      pbox(C.lavender, 0, 0.62, 0.88, 0.036, 1.32, 0.08, 0, "plush");
      pbox(C.lavender, 0, -0.62, 0.88, 0.036, 1.28, 0.34, 0, "plush");
      pbox(C.gold, 0, 0.06, 0.88, 0.16, 0.24, 0.1, 0, "plush");
      for (const sx of [-0.54, 0.54]) {
        emit("cyl", "std", C.gold, sx, 0.48, 1.08, 0.09, 0.78, 0.09);
        emit("ball", night ? "glow" : "plush", night ? "#FFF3CF" : C.butter, sx, 0.9, 1.08, 0.16, 0.16, 0.16);
      }

      // 좌(로즈)·우(스카이) 각 2단 벤치
      for (let tier = 0; tier < 2; tier++) {
        const y0 = tier === 0 ? 0.08 : 0.34;
        const tz = tier === 0 ? 0.62 : -0.62;
        for (const dir of [-1, 1]) {
          const isLeft = dir < 0;
          const bx = dir * 1.72;
          const col = isLeft ? C.pink : C.sky;
          const colDeep = isLeft ? C.pinkDeep : C.skyDeep;
          pbox(colDeep, bx, tz + 0.04, 2.26, 0.3, 0.76, y0, 0, "plush");
          for (const seatOff of [-0.54, 0.54]) {
            const sx = bx + seatOff;
            emit("box", "plush", C.cream, sx, y0 + 0.33, tz + 0.05, 0.98, 0.07, 0.72);
            emit("box", "plush", col, sx, y0 + 0.56, tz - 0.34, 0.98, 0.4, 0.16);
            emit("pill", "plush", col, sx, y0 + 0.77, tz - 0.34, 0.22, 0.84, 0.22, 0, 0, Math.PI / 2);
            emit("box", "plush", C.cream, sx, y0 + 0.56, tz - 0.26, 0.66, 0.18, 0.04);
          }
          // 바깥쪽 팔걸이
          const armX = dir * 2.86;
          pbox(colDeep, armX, tz + 0.04, 0.14, 0.42, 0.82, y0 + 0.04, 0, "plush");
          emit("pill", "plush", C.cream, armX, y0 + 0.48, tz + 0.04, 0.18, 0.66, 0.18, 0, Math.PI / 2, 0);
        }
      }

      // 2단 뒷면 안전 난간 + 중앙 별 문장 + 양쪽 응원 페넌트 깃발
      for (const px of [-2.76, -0.64, 0.64, 2.76]) {
        emit("cyl", "std", C.plum, px, 0.76, -1.16, 0.09, 0.86, 0.09);
      }
      pbox(C.gold, 0, -1.16, 5.64, 0.09, 0.1, 1.14, 0, "plush");
      pbox(C.plum, 0, -1.14, 0.92, 0.44, 0.08, 0.88, 0, "std");
      emit("star", night ? "glow" : "plush", C.butter, 0, 1.1, -1.08, 0.34, 0.34, 0.12);
      for (const dir of [-1, 1]) {
        const fx = dir * 2.76;
        const fcol = dir < 0 ? C.pinkDeep : C.skyDeep;
        emit("cyl", "std", C.gold, fx, 1.24, -1.16, 0.07, 1.28, 0.07);
        emit("box", "plush", fcol, fx - dir * 0.22, 1.72, -1.16, 0.42, 0.28, 0.05);
        emit("star", night ? "glow" : "plush", C.butter, fx - dir * 0.22, 1.72, -1.12, 0.16, 0.16, 0.07);
      }
      return true;
    }

    // ── ② 아레나 증설형 1~4단 계단식 관람석 모듈 (기본 ry=0 정면 +Z) ──────
    case "arena_stands": {
      const openRows = Math.max(1, Math.min(4, Number(opts.openRows ?? 4)));
      const maxRows = Math.max(openRows, Math.min(4, Number(opts.maxRows ?? 4)));
      drawArenaStands(b, {
        openRows,
        maxRows,
        cx,
        cz,
        rowZ: [-3.75, -1.25, 1.25, 3.75],
        halfOffset: 5.5,
        width: 7.8,
        rowStepH: 0.22,
        night,
        ry: ry + Math.PI,
        sides: ["right", "left"],
        pick,
      });
      return true;
    }

    // ── ③ 프로 굿즈 진열대 (유리 장 · 봉제인형 · 양팀 저지) ──────────────
    case "merch_display": {
      pshade(0, 0.05, 3.6, 1.72);
      // 하단 서랍장 & 굽도리
      pbox(C.woodDeep, 0, 0, 3.24, 0.1, 1.28, 0, 0, "std");
      pbox(C.cream, 0, 0, 3.16, 0.52, 1.22, 0.1, 0, "std");
      pbox(C.lavender, 0, 0.62, 3.18, 0.06, 0.04, 0.14, 0, "plush");
      for (const dx of [-0.78, 0.78]) {
        pbox(C.wall, dx, 0.615, 1.32, 0.36, 0.05, 0.18, 0, "plush");
        pbox(C.gold, dx, 0.65, 0.36, 0.06, 0.05, 0.34, 0, "plush");
      }
      // 원목 상판 & 양면 마감 뒷벽 보드 & 중앙 칸막이
      pbox(C.woodWarm, 0, 0, 3.34, 0.09, 1.38, 0.62, 0, "std");
      pbox(C.plum, 0, -0.57, 3.18, 1.36, 0.14, 0.71, 0, "std");
      pbox(C.cream, 0, -0.65, 2.94, 1.18, 0.04, 0.8, 0, "plush");
      pbox(C.wall, 0, -0.49, 2.94, 1.22, 0.04, 0.78, 0, "plush");
      pbox(C.woodWarm, 0, -0.02, 0.1, 1.36, 1.18, 0.71, 0, "std");

      // 왼쪽 베이: 양팀 유니폼 저지 2벌 (행거 봉 + 어깨 + 소매 + 팀 배지) + 접힌 의류
      emit("cyl", "std", C.gold, -0.8, 1.88, -0.04, 0.06, 1.36, 0.06, 0, 0, Math.PI / 2);
      for (const [jx, jcol, accent] of [[-1.12, C.pink, C.pinkDeep], [-0.46, C.sky, C.skyDeep]]) {
        emit("cyl", "std", C.gold, jx, 1.82, -0.04, 0.045, 0.14, 0.045);
        emit("box", "plush", jcol, jx, 1.52, -0.04, 0.48, 0.54, 0.14);
        emit("box", "plush", jcol, jx - 0.26, 1.65, -0.04, 0.18, 0.2, 0.12, 0, 0, 0.42);
        emit("box", "plush", jcol, jx + 0.26, 1.65, -0.04, 0.18, 0.2, 0.12, 0, 0, -0.42);
        emit("box", "plush", C.cream, jx, 1.78, -0.03, 0.24, 0.08, 0.15);
        emit("star", "plush", accent, jx, 1.54, 0.05, 0.2, 0.2, 0.07);
      }
      // 왼쪽 하단 접힌 굿즈 스택 + 머플러 타월
      pbox(C.lavender, -1.08, 0.2, 0.56, 0.12, 0.42, 0.71, 0.08, "plush");
      pbox(C.butter, -1.08, 0.2, 0.48, 0.11, 0.36, 0.83, -0.06, "plush");
      pbox(C.pink, -0.48, 0.22, 0.44, 0.1, 0.38, 0.71, 0, "plush");
      emit("ball", "plush", C.sky, -0.48, 0.88, 0.22, 0.28, 0.18, 0.28);

      // 오른쪽 베이: 중간 선반 + 마스코트 봉제인형 3종(토끼·곰·고양이) + 패키지 굿즈
      pbox(C.white, 0.8, -0.02, 1.42, 0.06, 1.08, 1.24, 0, "std");
      // 상단 선반 토끼 인형
      emit("ball", "plush", "#F7ECEE", 0.38, 1.44, 0.12, 0.28, 0.3, 0.24);
      emit("ball", "plush", "#F7ECEE", 0.38, 1.69, 0.12, 0.3, 0.26, 0.24);
      emit("pill", "plush", "#F7ECEE", 0.3, 1.89, 0.12, 0.09, 0.22, 0.09, 0, 0, 0.14);
      emit("pill", "plush", "#F7ECEE", 0.46, 1.89, 0.12, 0.09, 0.22, 0.09, 0, 0, -0.14);
      // 상단 선반 코코아 곰 인형
      emit("ball", "plush", "#C4A68D", 0.8, 1.44, 0.18, 0.3, 0.3, 0.26);
      emit("ball", "plush", "#C4A68D", 0.8, 1.69, 0.18, 0.32, 0.27, 0.26);
      emit("ball", "plush", "#C4A68D", 0.69, 1.83, 0.18, 0.11, 0.11, 0.09);
      emit("ball", "plush", "#C4A68D", 0.91, 1.83, 0.18, 0.11, 0.11, 0.09);
      // 상단 선반 말차 고양이 인형
      emit("ball", "plush", C.mint, 1.2, 1.43, 0.12, 0.27, 0.28, 0.24);
      emit("ball", "plush", C.mint, 1.2, 1.67, 0.12, 0.29, 0.25, 0.24);
      emit("earCat", "plush", C.mint, 1.11, 1.83, 0.12, 0.13, 0.16, 0.1, 0, 0, 0.2);
      emit("earCat", "plush", C.mint, 1.29, 1.83, 0.12, 0.13, 0.16, 0.1, 0, 0, -0.2);
      // 하단 선반 패키지 박스 + 아크릴 스탠드 + 기념 머그
      pbox(C.peach, 0.42, 0.18, 0.36, 0.28, 0.34, 0.71, 0.1, "plush");
      pbox(C.pinkDeep, 0.42, 0.18, 0.38, 0.06, 0.36, 0.98, 0.1, "plush");
      emit("box", "glass", "#DFF3FB", 0.86, 0.98, 0.04, 0.3, 0.44, 0.06);
      emit("star", "plush", C.butter, 0.86, 0.98, 0.07, 0.24, 0.24, 0.09);
      emit("cyl", "plush", C.lavender, 1.24, 0.84, 0.18, 0.24, 0.24, 0.24);

      // 투명 유리 쇼케이스 & 골드 프레임 기둥 & 상단 슬림 라벤더 캐노피
      emit("box", "glass", "#E8F7FF", 0, 1.38, 0.02, 3.22, 1.36, 1.24);
      for (const sx of [-1.6, 1.6]) {
        for (const sz of [-0.6, 0.62]) {
          emit("cyl", "std", C.gold, sx, 1.38, sz, 0.07, 1.38, 0.07);
        }
      }
      pbox(C.lavenderDeep, 0, 0, 3.36, 0.14, 1.4, 2.06, 0, "std");
      pbox(night ? "#FFF6DC" : C.cream, 0, 0.04, 3.04, 0.05, 0.16, 2.01, 0, "glow");
      pbox(C.plum, 0, 0.6, 1.64, 0.26, 0.08, 2.1, 0, "std");
      emit("star", "glow", C.butter, -0.56, 2.23, 0.65, 0.18, 0.18, 0.06);
      pbox(C.pink, 0.08, 0.65, 0.44, 0.07, 0.03, 2.24, 0, "glow");
      pbox(C.sky, 0.56, 0.65, 0.44, 0.07, 0.03, 2.24, 0, "glow");
      return true;
    }

    // ── ④ 명예의 트로피 벽 (뒷벽용 2단 선반 + 트로피 7종) ────────────────
    case "trophy_wall": {
      pshade(0, 0.04, 4.5, 1.12);
      // 하단 받침대 & 백월 패널 & 좌우 기둥
      pbox(C.plum, 0, 0.04, 4.24, 0.48, 0.86, 0, 0, "std");
      pbox(C.gold, 0, 0.04, 4.32, 0.07, 0.9, 0.46, 0, "plush");
      pbox(C.gold, 0, 0.48, 0.72, 0.18, 0.04, 0.16, 0, "plush");
      pbox(C.plum, 0, -0.34, 4.18, 2.06, 0.18, 0.48, 0, "std");
      pbox("#EFE8F7", 0, -0.24, 3.74, 1.9, 0.06, 0.56, 0, "plush");
      for (const sx of [-2.02, 2.02]) {
        pbox(C.woodWarm, sx, -0.14, 0.24, 2.1, 0.34, 0.48, 0, "std");
        pbox(C.gold, sx, -0.14, 0.3, 0.1, 0.4, 2.48, 0, "plush");
      }
      // 상단 처마 + 간접 조명 바 + 별 문장
      pbox(C.plum, 0, -0.1, 4.34, 0.18, 0.56, 2.56, 0, "std");
      pbox(C.gold, 0, -0.06, 4.4, 0.06, 0.58, 2.72, 0, "plush");
      pbox("#FFF6DC", 0, -0.02, 3.56, 0.05, 0.12, 2.5, 0, "glow");
      emit("star", "glow", C.butter, 0, 2.84, -0.06, 0.34, 0.34, 0.16);

      // 2단 진열 선반 (상단 선반 y0=1.48, 하단 선반 y0=0.52)
      pbox(C.woodWarm, 0, -0.02, 3.76, 0.08, 0.54, 1.48, 0, "std");
      pbox(C.gold, 0, 0.26, 3.78, 0.05, 0.04, 1.5, 0, "plush");
      pbox(C.woodWarm, 0, 0.04, 3.76, 0.08, 0.66, 0.52, 0, "std");

      // 상단 선반 트로피 3종: 중앙 대형 우승 컵 · 좌 로즈 컵 · 우 스카이 컵
      // 1) 중앙 대형 챔피언 컵 (lx = 0, top of shelf = 1.56)
      emit("cyl", "std", C.plum, 0, 1.66, 0.02, 0.42, 0.18, 0.42);
      emit("cyl", "plush", C.gold, 0, 1.84, 0.02, 0.16, 0.2, 0.16);
      emit("cyl", "plush", C.butter, 0, 2.08, 0.02, 0.44, 0.34, 0.44);
      emit("ring", "plush", C.gold, -0.26, 2.1, 0.02, 0.22, 0.22, 0.22);
      emit("ring", "plush", C.gold, 0.26, 2.1, 0.02, 0.22, 0.22, 0.22);
      emit("star", "glow", C.butter, 0, 2.34, 0.02, 0.26, 0.26, 0.12);
      // 2) 좌측 로즈 컵 & 3) 우측 스카이 컵
      for (const [tx, col] of [[-1.18, C.pinkDeep], [1.18, C.skyDeep]]) {
        emit("cyl", "std", C.plum, tx, 1.63, 0.02, 0.3, 0.14, 0.3);
        emit("cyl", "plush", col, tx, 1.86, 0.02, 0.28, 0.34, 0.28);
        emit("ring", "plush", C.gold, tx - 0.18, 1.88, 0.02, 0.14, 0.14, 0.14);
        emit("ring", "plush", C.gold, tx + 0.18, 1.88, 0.02, 0.14, 0.14, 0.14);
        emit("disc", "plush", C.gold, tx, 2.04, 0.02, 0.32, 0.04, 0.32);
      }

      // 하단 선반 수상작 4종 (top of shelf = 0.60)
      // 4) 황금 MVP 방패 명판 (lx = -1.28)
      pbox(C.plum, -1.28, 0.04, 0.34, 0.1, 0.28, 0.6, 0, "std");
      emit("box", "plush", C.gold, -1.28, 0.9, 0.06, 0.36, 0.42, 0.08, 0, -0.18, 0);
      emit("heart", "plush", C.pink, -1.28, 0.92, 0.11, 0.18, 0.18, 0.06, 0, -0.18, 0);
      // 5) 리본 메달 액자 (lx = -0.44)
      emit("box", "std", C.cream, -0.44, 0.94, 0.02, 0.42, 0.56, 0.08, 0, -0.1, 0);
      emit("box", "plush", C.lavender, -0.44, 1.06, 0.07, 0.12, 0.24, 0.03, 0, -0.1, 0);
      emit("disc", "plush", C.butter, -0.44, 0.86, 0.08, 0.22, 0.05, 0.22, 0, Math.PI / 2 - 0.1, 0);
      // 6) 유리 크리스탈 불꽃 트로피 (lx = +0.44)
      emit("cyl", "std", C.plum, 0.44, 0.68, 0.06, 0.32, 0.14, 0.32);
      emit("box", "glass", "#DFF6FF", 0.44, 0.98, 0.06, 0.26, 0.46, 0.26);
      emit("flame", "glow", C.sky, 0.44, 0.98, 0.06, 0.18, 0.36, 0.18);
      // 7) 미니 황금 별 트로피 (lx = +1.28)
      emit("cyl", "std", C.plum, 1.28, 0.67, 0.06, 0.28, 0.12, 0.28);
      emit("cyl", "plush", C.gold, 1.28, 0.86, 0.06, 0.12, 0.26, 0.12);
      emit("star", "glow", C.butter, 1.28, 1.08, 0.06, 0.32, 0.32, 0.12);
      return true;
    }

    // ── ⑤ 프로층 포토존 (배경판 + 후광 링 + 양쪽 스튜디오 조명) ────────────
    case "photo_zone": {
      pshade(0, 0.1, 4.5, 2.35);
      // 앞쪽 포토 레드-로즈 카펫 & 스탠딩 포즈 별 마커
      pbox("#EFA9BA", 0, 0.24, 3.84, 0.04, 1.66, 0, 0, "plush");
      pbox(C.butter, 0, 0.24, 3.58, 0.045, 1.46, 0, 0, "plush");
      pbox("#F8D6E0", 0, 0.24, 3.42, 0.05, 1.34, 0, 0, "plush");
      for (const sx of [-0.62, 0.62]) {
        emit("star", "plush", C.butter, sx, 0.06, 0.46, 0.28, 0.28, 0.08, 0, Math.PI / 2, 0);
      }

      // 뒤쪽 스텝앤리피트 아치형 배경판 (크림 프레임 + 아치 상부 채움 + 라벤더 무대 벽)
      pbox(C.cream, 0, -0.58, 3.44, 2.24, 0.2, 0.04, 0, "std");
      emit("cyl", "std", C.cream, 0, 2.26, -0.58, 3.42, 0.2, 0.96, 0, Math.PI / 2, 0);
      emit("cyl", "plush", C.lavender, 0, 2.24, -0.49, 3.06, 0.06, 0.8, 0, Math.PI / 2, 0);
      pbox(C.lavender, 0, -0.49, 3.12, 1.98, 0.05, 0.16, 0, "plush");
      const patCols = [C.pink, C.sky, C.mint, C.butter];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const px = -1.08 + c * 0.72;
          const py = 0.56 + r * 0.64;
          if (Math.abs(px) < 0.45 && Math.abs(py - 1.34) < 0.45) continue;
          emit("box", "plush", patCols[(r + c) % 4], px, py, -0.45, 0.22, 0.14, 0.03, 0, 0, 0.2);
        }
      }

      // 중앙 후광 링 + 하트·별 심볼 + 상단 아치 네온
      emit("ring", "glow", "#FFF6DC", 0, 1.34, -0.4, 1.18, 1.18, 0.9);
      emit("heart", "plush", C.pink, -0.24, 1.34, -0.36, 0.34, 0.34, 0.16);
      emit("star", "plush", C.butter, 0.24, 1.34, -0.36, 0.34, 0.34, 0.16);
      emit("arch", "plush", C.lavenderDeep, 0, 2.28, -0.56, 3.46, 0.96, 1.3);
      emit("arch", "glow", "#FFF3CF", 0, 2.28, -0.46, 3.24, 0.86, 0.8);
      emit("star", "glow", C.butter, 0, 2.74, -0.44, 0.36, 0.36, 0.16);

      // 양쪽 배경 기둥 & 파스텔 풍선 클러스터
      for (const dir of [-1, 1]) {
        const bx = dir * 1.72;
        pbox(C.cream, bx, -0.48, 0.36, 0.24, 0.36, 0.04, 0, "std");
        emit("cyl", "std", C.gold, bx, 1.24, -0.48, 0.1, 1.98, 0.1);
        emit("ball", "plush", dir < 0 ? C.pink : C.sky, bx, 2.34, -0.48, 0.34, 0.38, 0.34);
        emit("ball", "plush", C.butter, bx - dir * 0.18, 2.2, -0.36, 0.26, 0.28, 0.26);
        emit("ball", "plush", C.mint, bx + dir * 0.14, 2.46, -0.38, 0.24, 0.26, 0.24);
      }

      // 앞쪽 좌·우 스튜디오 소프트박스 조명 삼각대 (무대 안쪽 비스듬히 비추며 정면에서도 빛나는 면이 보이게)
      for (const dir of [-1, 1]) {
        const lx = dir * 1.82;
        const lz = 0.56;
        const aimRy = dir < 0 ? -1.04 : 1.04;
        const nx = -Math.sin(aimRy);
        const nz = -Math.cos(aimRy);
        // 삼각대 다리 3개 + 수직 폴
        for (let k = 0; k < 3; k++) {
          const a = k * ((Math.PI * 2) / 3) + 0.4;
          emit("cyl", "std", C.plum, lx + Math.sin(a) * 0.18, 0.34, lz + Math.cos(a) * 0.18, 0.045, 0.72, 0.045, -a, 0.38, 0);
        }
        emit("cyl", "std", C.plum, lx, 1.04, lz, 0.06, 1.18, 0.06);
        // 소프트박스 헤드 & 발광 디퓨저
        emit("box", "std", C.plum, lx, 1.66, lz, 0.52, 0.44, 0.26, aimRy, -0.12, 0);
        emit("box", "glow", "#FFFDF8", lx + nx * 0.13, 1.64, lz + nz * 0.13, 0.42, 0.34, 0.05, aimRy, -0.12, 0);
        // 바닥 업라이트 캔
        const ux = dir * 1.04;
        emit("cyl", "std", C.plum, ux, 0.14, -0.22, 0.24, 0.22, 0.24);
        emit("disc", "glow", "#FFF3CF", ux, 0.26, -0.22, 0.18, 0.04, 0.18);
      }
      return true;
    }

    // ── ⑥ 응원 간식 매대 (치킨 박스 · 응원 에이드 · 스트라이프 차양) ──────
    case "fan_snack_bar": {
      pshade(0, 0.04, 3.25, 1.65);
      // 하단 카운터 캐비닛 (정면 +Z 웨인스코팅 + 뒷면 마감)
      pbox(C.woodDeep, 0, 0, 2.88, 0.08, 1.2, 0, 0, "std");
      pbox(C.cream, 0, -0.02, 2.82, 0.74, 1.14, 0.08, 0, "std");
      for (let i = 0; i < 5; i++) {
        pbox(i % 2 === 0 ? C.peach : C.wall, (i - 2) * 0.52, 0.57, 0.44, 0.56, 0.03, 0.14, 0, "plush");
      }
      pbox(C.peach, 0, -0.6, 2.56, 0.54, 0.03, 0.14, 0, "plush");
      // 정면 귀여운 스낵 심볼 명판 (글자 없이 도형 아이콘)
      pbox(C.plum, 0, 0.59, 0.86, 0.34, 0.03, 0.28, 0, "std");
      pbox(C.gold, 0, 0.605, 0.9, 0.04, 0.02, 0.6, 0, "plush");
      emit("cyl", "plush", C.pinkDeep, -0.22, 0.44, 0.615, 0.14, 0.16, 0.04);
      emit("star", lit, C.butter, 0, 0.45, 0.62, 0.18, 0.18, 0.04);
      emit("cyl", "plush", C.mint, 0.22, 0.44, 0.615, 0.12, 0.16, 0.04);
      // 원목 상판 & 전면 골드 엣지
      pbox(C.woodWarm, 0, 0, 3.0, 0.1, 1.34, 0.82, 0, "std");
      pbox(C.gold, 0, 0.68, 3.02, 0.04, 0.04, 0.85, 0, "plush");

      // 좌측 구역: 치킨 박스 더미 + 오픈 치킨 박스 + 디핑 소스 + 보온 램프
      pbox(C.peach, -1.1, -0.18, 0.44, 0.22, 0.38, 0.92, 0.08, "plush");
      pbox(C.cream, -1.1, -0.18, 0.46, 0.05, 0.4, 1.12, 0.08, "plush");
      pbox(C.pinkDeep, -1.1, -0.18, 0.47, 0.03, 0.1, 1.16, 0.08, "plush");
      pbox(C.pink, -1.08, -0.18, 0.4, 0.2, 0.34, 1.17, -0.06, "plush");
      pbox(C.butter, -1.08, -0.18, 0.42, 0.05, 0.36, 1.35, -0.06, "plush");

      pbox(C.cream, -0.58, 0.14, 0.56, 0.2, 0.46, 0.92, 0, "std");
      pbox(C.pinkDeep, -0.58, 0.36, 0.58, 0.05, 0.03, 1.07, 0, "plush");
      emit("box", "plush", C.peach, -0.58, 1.18, -0.12, 0.56, 0.3, 0.04, 0, -0.45, 0);
      for (const [cxp, czp, ccol] of [
        [-0.7, 0.06, "#E6AF65"],
        [-0.5, 0.08, "#D89C50"],
        [-0.64, 0.22, "#E6AF65"],
        [-0.46, 0.22, "#EBB971"],
      ]) {
        emit("ball", "plush", ccol, cxp, 1.14, czp, 0.16, 0.13, 0.16);
        emit("pill", "plush", C.cream, cxp + 0.04, 1.2, czp + 0.02, 0.045, 0.09, 0.045, 0, 0, -0.55);
      }
      emit("cyl", "plush", C.butter, -0.94, 0.97, 0.34, 0.15, 0.1, 0.15);
      emit("disc", "plush", "#F28B6B", -0.94, 1.025, 0.34, 0.12, 0.02, 0.12);
      emit("cyl", "std", C.gold, -0.58, 1.24, -0.36, 0.06, 0.64, 0.06);
      emit("dome", "std", C.pinkDeep, -0.58, 1.56, -0.06, 0.36, 0.2, 0.36, 0, 0.22, 0);
      emit("ball", "glow", "#FFF3CF", -0.58, 1.5, -0.04, 0.16, 0.14, 0.16);

      // 중앙 구역: 팝콘 스낵 버킷 + 소스 보틀 2종
      emit("cyl", "plush", C.pink, 0.02, 1.08, 0.02, 0.34, 0.32, 0.34);
      emit("cyl", "plush", C.cream, 0.02, 1.08, 0.02, 0.35, 0.09, 0.35);
      for (const [pxp, pyp, pzp] of [[-0.06, 1.27, 0], [0.06, 1.29, 0.04], [0, 1.32, -0.04]]) {
        emit("ball", "plush", "#FFF6DC", pxp + 0.02, pyp, pzp + 0.02, 0.13, 0.12, 0.13);
      }
      emit("cyl", "plush", "#F28B6B", 0.32, 1.04, 0.22, 0.1, 0.24, 0.1);
      emit("cone", "plush", "#F28B6B", 0.32, 1.2, 0.22, 0.08, 0.09, 0.08);
      emit("cyl", "plush", C.butter, 0.34, 1.04, -0.04, 0.1, 0.24, 0.1);
      emit("cone", "plush", C.butter, 0.34, 1.2, -0.04, 0.08, 0.09, 0.08);

      // 우측 구역: 유리 에이드 디스펜서 + 응원 에이드 컵 3잔
      pbox(C.woodDeep, 0.98, -0.2, 0.48, 0.14, 0.44, 0.92, 0, "std");
      emit("cyl", "glass", "#E6FAFF", 0.98, 1.28, -0.2, 0.4, 0.44, 0.4);
      emit("cyl", "plush", C.mint, 0.98, 1.22, -0.2, 0.34, 0.32, 0.34);
      emit("disc", "plush", C.butter, 0.98, 1.38, -0.14, 0.2, 0.03, 0.2, 0, 0.5, 0);
      emit("cyl", "plush", C.gold, 0.98, 1.52, -0.2, 0.36, 0.06, 0.36);
      emit("cyl", "std", C.gold, 0.98, 1.12, 0.03, 0.05, 0.1, 0.05, 0, Math.PI / 2, 0);

      for (const [cxC, czC, cCol] of [
        [0.62, 0.3, C.pink],
        [0.92, 0.34, C.sky],
        [1.22, 0.28, C.butter],
      ]) {
        emit("cyl", "glass", "#EFFAFF", cxC, 1.07, czC, 0.18, 0.3, 0.18);
        emit("cyl", "plush", cCol, cxC, 1.04, czC, 0.15, 0.22, 0.15);
        emit("dome", "glass", "#FFFFFF", cxC, 1.22, czC, 0.19, 0.11, 0.19);
        emit("cyl", "plush", C.cream, cxC + 0.03, 1.34, czC, 0.035, 0.26, 0.035, 0, 0, -0.22);
        emit("star", night ? "glow" : "plush", C.butter, cxC, 1.06, czC + 0.095, 0.1, 0.1, 0.04);
      }

      // 상단 기둥 + 스트라이프 캐노피 차양 + 야간 꼬마전구
      for (const px of [-1.36, 1.36]) {
        emit("cyl", "std", C.gold, px, 1.46, -0.52, 0.08, 1.08, 0.08);
      }
      pbox(C.plum, 0, -0.5, 2.86, 0.24, 0.12, 1.88, 0, "std");
      emit("star", night ? "glow" : "plush", C.butter, 0, 2.2, -0.45, 0.26, 0.26, 0.09);
      for (let s = 0; s < 7; s++) {
        const sx = (s - 3) * 0.4;
        emit("box", "plush", s % 2 === 0 ? C.peach : C.cream, sx, 1.9, 0.02, 0.4, 0.08, 1.12, 0, 0.24, 0);
        emit("ball", "plush", s % 2 === 0 ? C.peach : C.cream, sx, 1.72, 0.56, 0.36, 0.18, 0.12);
      }
      for (const lx of [-1.42, 1.42]) {
        emit("box", "std", C.pinkDeep, lx, 1.9, 0.02, 0.07, 0.1, 1.14, 0, 0.24, 0);
      }
      for (let i = 0; i < 5; i++) {
        emit("ball", night ? "glow" : "plush", night ? "#FFF3CF" : C.cream, -1.0 + i * 0.5, 1.72, 0.44, 0.08, 0.08, 0.08);
      }
      return true;
    }

    // ── ⑦ 굿즈 판매대 (응원봉 · 팀 머플러 · 포토카드 오픈형 부스) ───────────
    case "merch_stall": {
      pshade(0, 0.04, 2.7, 1.5);
      // 하단 카운터 & 전면 인셋 + 원목 상판
      pbox(C.plum, 0, 0, 2.42, 0.08, 1.18, 0, 0, "std");
      pbox(C.lavender, 0, 0, 2.34, 0.7, 1.12, 0.08, 0, "plush");
      pbox(C.cream, 0, 0.56, 2.04, 0.5, 0.04, 0.16, 0, "std");
      for (const [bx, bcol] of [[-0.6, C.pink], [0, C.butter], [0.6, C.sky]]) {
        pbox(bcol, bx, 0.585, 0.46, 0.26, 0.02, 0.28, 0, "plush");
      }
      pbox(C.lavenderDeep, 0, -0.57, 2.04, 0.5, 0.03, 0.16, 0, "std");
      pbox(C.woodWarm, 0, 0, 2.5, 0.08, 1.28, 0.78, 0, "std");

      // 뒷면 페그보드 기둥 + 양면 마감 보드 + 상단 헤더 바
      for (const px of [-1.14, 1.14]) {
        pbox(C.woodDeep, px, -0.46, 0.12, 1.2, 0.14, 0.86, 0, "std");
      }
      pbox(C.lavenderDeep, 0, -0.48, 2.22, 1.08, 0.05, 0.9, 0, "std");
      pbox(C.wall, 0, -0.43, 2.14, 1.0, 0.04, 0.94, 0, "plush");
      pbox(C.plum, 0, -0.44, 2.46, 0.16, 0.18, 1.96, 0, "std");
      pbox(C.gold, 0, -0.44, 2.5, 0.04, 0.2, 2.11, 0, "plush");
      emit("box", lit, night ? "#FFF3CF" : C.cream, 0, 2.04, -0.34, 1.84, 0.06, 0.02);
      emit("star", night ? "glow" : "plush", C.butter, 0, 2.04, -0.32, 0.22, 0.22, 0.06);

      // 좌측 구역: 계단식 응원봉 거치대 + 응원봉 4종
      pbox(C.cream, -0.7, 0.2, 0.66, 0.08, 0.24, 0.86, 0, "std");
      pbox(C.lavender, -0.7, -0.06, 0.66, 0.18, 0.24, 0.86, 0, "std");
      for (const [lxS, lzS, yBase, shape, sCol] of [
        [-0.86, 0.2, 0.94, "heart", C.pink],
        [-0.54, 0.2, 0.94, "star", C.sky],
        [-0.86, -0.06, 1.04, "star", C.butter],
        [-0.54, -0.06, 1.04, "ball", C.lavender],
      ]) {
        emit("cyl", "std", C.white, lxS, yBase + 0.16, lzS, 0.06, 0.32, 0.06);
        emit("cyl", "plush", C.gold, lxS, yBase + 0.32, lzS, 0.085, 0.05, 0.085);
        emit(shape, night ? "glow" : "plush", sCol, lxS, yBase + 0.44, lzS, 0.18, 0.18, 0.1);
        emit("ring", "plush", C.cream, lxS, yBase + 0.44, lzS, 0.23, 0.23, 0.14);
      }

      // 우상단 구역: 골드 행거 봉 + 팀 머플러 3종 (줄무늬 + 술) & 우측 접힌 머플러 더미
      emit("cyl", "std", C.gold, 0.56, 1.72, -0.32, 0.05, 1.02, 0.05, 0, 0, Math.PI / 2);
      for (const [mx, mCol, sCol] of [
        [0.24, C.pink, C.cream],
        [0.56, C.sky, C.cream],
        [0.88, C.lavender, C.butter],
      ]) {
        emit("cyl", "plush", mCol, mx, 1.72, -0.32, 0.09, 0.24, 0.09, 0, 0, Math.PI / 2);
        pbox(mCol, mx, -0.3, 0.22, 0.54, 0.06, 1.18, 0, "plush");
        pbox(sCol, mx, -0.265, 0.225, 0.1, 0.02, 1.28, 0, "plush");
        for (const fx of [-0.07, 0, 0.07]) {
          emit("pill", "plush", sCol, mx + fx, 1.13, -0.3, 0.035, 0.1, 0.035);
        }
      }
      for (const [i, col] of [[0, C.sky], [1, C.pink], [2, C.butter]]) {
        pbox(col, 0.88, -0.02, 0.48, 0.08, 0.34, 0.86 + i * 0.08, i * 0.06, "plush");
      }

      // 중앙 구역: 아크릴 포토카드 스탠드 (2줄 × 3장 = 6종) + 슬리브 트레이
      pbox(C.plum, 0.08, 0.2, 0.74, 0.06, 0.38, 0.86, 0, "std");
      emit("box", "glass", "#E8F6FF", 0.08, 1.1, 0.12, 0.72, 0.42, 0.04, 0, -0.32, 0);
      const cardCols = [C.pink, C.sky, C.butter, C.mint, C.lavender, C.peach];
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const cxK = -0.14 + col * 0.22;
          const cyK = 1.0 + row * 0.22;
          const czK = 0.2 - row * 0.07;
          const cardHex = cardCols[row * 3 + col];
          emit("box", "plush", C.cream, cxK, cyK, czK, 0.16, 0.2, 0.025, 0, -0.32, 0);
          emit("box", "plush", cardHex, cxK, cyK + 0.01, czK + 0.014, 0.12, 0.14, 0.012, 0, -0.32, 0);
          emit("ball", "plush", C.white, cxK, cyK + 0.02, czK + 0.022, 0.065, 0.07, 0.016);
        }
      }
      pbox(C.cream, 0.86, 0.36, 0.34, 0.06, 0.26, 0.86, 0, "std");
      pbox(C.lavender, 0.86, 0.36, 0.2, 0.04, 0.16, 0.92, 0.12, "plush");
      return true;
    }

    // ── ⑧ 선수 사인 벽 (벽 밀착 두께 0.3 · 사인 액자 · 하트/별 스티커) ───────
    case "signature_wall": {
      pshade(0, 0.01, 3.0, 0.28);
      // 벽에 붙는 면(-Z = -0.15) ~ 앞쪽 펜 선반 끝(+Z <= +0.14), 전체 두께 0.30 이내 유지
      pbox(C.plum, 0, -0.04, 2.94, 0.16, 0.22, 0, 0, "std");
      pbox(C.woodDeep, 0, -0.07, 2.98, 2.06, 0.16, 0.16, 0, "std");
      pbox("#F6EBDD", 0, -0.02, 2.74, 1.84, 0.06, 0.27, 0, "plush");
      pbox(C.lavenderDeep, 0, -0.06, 2.98, 0.08, 0.18, 2.22, 0, "plush");
      // 상단 갤러리 조명 바 & 중앙 별 장식
      pbox(C.plum, 0, 0.01, 1.64, 0.06, 0.14, 2.27, 0, "std");
      for (const lx of [-0.58, 0, 0.58]) {
        emit("box", night ? "glow" : "std", night ? "#FFF6DC" : C.cream, lx, 2.26, 0.06, 0.24, 0.03, 0.05);
      }
      emit("star", night ? "glow" : "plush", C.butter, 0, 2.3, 0.085, 0.2, 0.2, 0.05);

      // 선수 사인 액자 5종 (기하학 사인 선 스트로크 — 글자 없음)
      const plaques = [
        [-0.9, 1.72, C.gold, 0.54, 0.44],
        [0, 1.76, C.pinkDeep, 0.64, 0.48],
        [0.9, 1.72, C.skyDeep, 0.54, 0.44],
        [-0.52, 1.02, C.lavenderDeep, 0.58, 0.44],
        [0.52, 1.02, C.mintDeep, 0.58, 0.44],
      ];
      for (const [fx, fy, fCol, fw, fh] of plaques) {
        emit("box", "std", fCol, fx, fy, 0.02, fw, fh, 0.035);
        emit("box", "plush", C.white, fx, fy, 0.04, fw - 0.1, fh - 0.1, 0.015);
        emit("box", "std", C.ink, fx - 0.06, fy + 0.04, 0.052, fw * 0.42, 0.024, 0.01, 0, 0, 0.16);
        emit("box", "std", C.ink, fx + 0.02, fy - 0.02, 0.052, fw * 0.48, 0.022, 0.01, 0, 0, -0.14);
        emit("box", "std", C.plum, fx + 0.04, fy - 0.09, 0.052, fw * 0.34, 0.018, 0.01, 0, 0, 0.08);
        emit("ball", "plush", fCol, fx + fw * 0.26, fy - fh * 0.22, 0.054, 0.06, 0.06, 0.018);
      }

      // 팬 하트 스티커 · 별 스티커 · 메모지
      for (const [hx, hy, hCol, rotZ] of [
        [-1.16, 1.32, C.pink, 0.2],
        [-1.02, 1.18, C.pinkDeep, -0.18],
        [-0.36, 1.42, C.peach, 0.14],
        [0.36, 1.4, C.lavender, -0.22],
        [1.14, 1.32, C.pink, -0.15],
        [1.04, 1.14, C.pinkDeep, 0.24],
        [0, 0.72, C.pink, 0.08],
      ]) {
        emit("heart", "plush", hCol, hx, hy, 0.032, 0.16, 0.16, 0.035, 0, 0, rotZ);
      }
      for (const [sx, sy, sCol] of [
        [-1.16, 0.72, C.butter],
        [-0.4, 2.02, C.mint],
        [0.42, 2.0, C.sky],
        [1.14, 0.72, C.butter],
      ]) {
        emit("star", night ? "glow" : "plush", sCol, sx, sy, 0.032, 0.15, 0.15, 0.035);
      }
      for (const [nx, ny, nCol, rz] of [[-1.08, 0.94, C.butter, 0.12], [1.06, 0.92, C.mint, -0.12]]) {
        emit("box", "plush", nCol, nx, ny, 0.025, 0.18, 0.18, 0.015, 0, 0, rz);
      }

      // 하단 슬림 마커 선반 & 사인펜 3종 (앞쪽 끝 z <= +0.135)
      pbox(C.woodWarm, 0, 0.06, 1.24, 0.06, 0.14, 0.4, 0, "std");
      pbox(C.gold, 0, 0.12, 1.24, 0.07, 0.02, 0.42, 0, "plush");
      for (const [mx, mCol] of [[-0.3, C.pinkDeep], [0, C.skyDeep], [0.3, C.mintDeep]]) {
        emit("pill", "plush", mCol, mx, 0.475, 0.06, 0.04, 0.18, 0.04, 0, 0, Math.PI / 2);
      }
      return true;
    }

    // ── ⑨ 하이라이트 대형 TV + 앞 빈백 2개 (폭 약 3.5) ───────────────────
    case "highlight_tv": {
      pshade(0, 0.12, 3.62, 2.52);
      // 라운지 파스텔 러그
      pbox("#E9DFF5", 0, 0.12, 3.44, 0.026, 2.32, 0, 0, "plush");
      pbox(C.cream, 0, 0.12, 3.16, 0.03, 2.04, 0, 0, "plush");
      for (const rx of [-1.62, 1.62]) {
        pbox(rx < 0 ? C.pink : C.sky, rx, 0.12, 0.12, 0.034, 1.9, 0, 0, "plush");
      }

      // 뒤쪽 미디어 수납장 + 대형 하이라이트 TV (lz = -0.82, 정면 +Z)
      pbox(C.woodDeep, 0, -0.82, 2.96, 0.08, 0.62, 0.02, 0, "std");
      pbox(C.cream, 0, -0.82, 2.9, 0.34, 0.58, 0.1, 0, "std");
      pbox(C.woodWarm, 0, -0.82, 3.04, 0.06, 0.66, 0.44, 0, "std");
      for (const dx of [-0.82, 0.82]) {
        pbox(C.wall, dx, -0.52, 0.96, 0.24, 0.03, 0.15, 0, "plush");
        pbox(C.gold, dx, -0.5, 0.3, 0.04, 0.03, 0.25, 0, "plush");
      }
      pbox(C.plum, 0, -0.54, 0.56, 0.1, 0.34, 0.16, 0, "std");
      emit("ball", "glow", C.mint, -0.18, 0.21, -0.36, 0.045, 0.045, 0.02);
      emit("ball", "glow", C.pink, -0.09, 0.21, -0.36, 0.045, 0.045, 0.02);

      for (const lx of [-0.72, 0.72]) {
        pbox(C.plum, lx, -0.82, 0.14, 0.22, 0.26, 0.5, 0, "std");
      }
      pbox(C.plum, 0, -0.82, 3.28, 1.52, 0.14, 0.68, 0, "std");
      // 뒷면 마감 패널 + 야간 백라이트 바
      pbox(C.lavenderDeep, 0, -0.9, 2.76, 1.12, 0.03, 0.88, 0, "std");
      emit("box", night ? "glow" : "std", night ? "#DFC4FF" : C.lavender, 0, 1.44, -0.92, 2.36, 0.08, 0.03);
      // 상단 리플레이 캠 바 & 별 장식 (height ~2.30)
      pbox(C.plum, 0, -0.81, 0.46, 0.07, 0.14, 2.2, 0, "std");
      emit("star", night ? "glow" : "plush", C.butter, 0, 2.24, -0.73, 0.18, 0.18, 0.06);

      // 하이라이트 TV 화면 (순수 기하학 경기 연출 그래픽)
      pbox("#463C63", 0, -0.74, 3.06, 1.32, 0.03, 0.78, 0, "std");
      emit("box", "plush", C.pink, -0.78, 1.44, -0.718, 1.18, 0.32, 0.02, 0, 0, 0.18);
      emit("box", "plush", C.sky, 0.78, 1.44, -0.718, 1.18, 0.32, 0.02, 0, 0, -0.18);
      emit("ring", night ? "glow" : "plush", "#FFF8E6", 0, 1.44, -0.715, 0.86, 0.86, 0.06);
      emit("star", "glow", C.butter, 0, 1.44, -0.708, 0.56, 0.56, 0.05);
      // 상단 스코어 HUD & 라이브 점, 하단 타임라인 바
      emit("box", "plush", C.pinkDeep, -0.58, 1.94, -0.716, 0.9, 0.09, 0.02);
      emit("box", "plush", C.skyDeep, 0.58, 1.94, -0.716, 0.9, 0.09, 0.02);
      emit("box", "glow", C.butter, 0, 1.94, -0.712, 0.14, 0.14, 0.025, 0, 0, Math.PI / 4);
      emit("ball", "glow", "#F48CA8", -1.28, 1.94, -0.712, 0.09, 0.09, 0.03);
      emit("box", "std", C.cream, 0, 0.94, -0.716, 2.54, 0.06, 0.02);
      emit("box", night ? "glow" : "plush", C.mint, -0.45, 0.94, -0.71, 1.56, 0.065, 0.025);
      emit("ball", "glow", C.butter, 0.34, 0.94, -0.704, 0.11, 0.11, 0.03);

      // 앞쪽 폭신한 빈백 2개 (TV 방향 -Z를 바라보며 비스듬히 안쪽을 향함)
      for (const [bx, bCol, sCol, pCol, aim] of [
        [-0.88, C.pink, C.pinkDeep, C.butter, -0.38],
        [0.88, C.sky, C.skyDeep, C.lavender, 0.38],
      ]) {
        const bSin = Math.sin(aim);
        const bCos = Math.cos(aim);
        pshade(bx, 0.66, 1.24, 1.24);
        emit("dome", "plush", bCol, bx, 0.24, 0.66, 1.04, 0.52, 1.04, aim);
        emit("ball", "plush", sCol, bx, 0.26, 0.66, 0.98, 0.4, 0.98, aim);
        // 등받이 볼스터 로브 (뒤쪽 +Z 방향으로 볼록하게)
        emit("ball", "plush", bCol, bx + bSin * 0.2, 0.48, 0.66 + bCos * 0.2, 0.78, 0.62, 0.58, aim, -0.22, 0);
        emit("ball", "plush", bCol, bx + bSin * 0.24, 0.78, 0.66 + bCos * 0.24, 0.24, 0.18, 0.24, aim);
        // 좌석 크림 방석 & 미니 쿠션
        emit("dome", "plush", C.cream, bx - bSin * 0.12, 0.34, 0.66 - bCos * 0.12, 0.66, 0.2, 0.6, aim);
        emit("box", "plush", pCol, bx - bSin * 0.04, 0.46, 0.66 - bCos * 0.04, 0.36, 0.22, 0.14, aim, 0.35, 0.14);
      }
      // 빈백 사이 미니 푸프 트레이 + 팝콘 컵
      emit("cyl", "plush", C.cream, 0, 0.11, 0.72, 0.42, 0.22, 0.42);
      emit("disc", "plush", C.woodWarm, 0, 0.23, 0.72, 0.36, 0.03, 0.36);
      emit("cyl", "plush", C.pink, 0, 0.32, 0.72, 0.15, 0.16, 0.15);
      emit("ball", "plush", "#FFF6DC", 0, 0.42, 0.72, 0.14, 0.1, 0.14);
      return true;
    }

    // ── ⑩ 프로층 벽 장식 1: 팀 깃발 줄 (length · colors 인자 지원, -Z 벽 부착) ──
    case "pennant_string": {
      const len = Math.max(1.6, Math.min(14, Number(opts.length) || 4.8));
      const defaultCols = [C.pink, C.sky, C.butter, C.mint, C.lavender];
      const rawCols = Array.isArray(opts.colors) && opts.colors.length ? opts.colors : defaultCols;
      const cols = rawCols.map((c, idx) => normHex(c, defaultCols[idx % defaultCols.length]));
      const span = len - 0.16;
      const sag = Math.min(0.38, 0.16 + len * 0.024);
      const cordY = (t) => 2.52 - sag * 4 * t * (1 - t);

      // 양쪽 벽 고정 황동 못 (lz = -0.11 벽 밀착)
      for (const px of [-span / 2, span / 2]) {
        emit("cyl", "std", C.gold, px, 2.52, -0.05, 0.12, 0.12, 0.12, 0, Math.PI / 2, 0);
        emit("ball", "plush", C.cream, px, 2.52, 0.04, 0.14, 0.14, 0.14);
      }

      // 포물선 줄 세그먼트
      const segN = Math.max(8, Math.round(len * 2.2));
      for (let i = 0; i < segN; i++) {
        const t0 = i / segN;
        const t1 = (i + 1) / segN;
        const x0 = (t0 - 0.5) * span;
        const x1 = (t1 - 0.5) * span;
        const y0 = cordY(t0);
        const y1 = cordY(t1);
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.02;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        emit("box", "std", C.cream, mx, my, 0.03, segLen, 0.035, 0.035, 0, 0, ang);
      }

      // 삼각 페넌트 깃발 + 꼬마전구
      const flagCount = Math.max(3, Math.round(len / 0.56));
      for (let i = 0; i < flagCount; i++) {
        const t = (i + 0.5) / flagCount;
        const fx = (t - 0.5) * span;
        const fy = cordY(t);
        const fCol = cols[i % cols.length];
        emit("box", "plush", C.cream, fx, fy - 0.015, 0.04, 0.26, 0.045, 0.04);
        emit("box", "plush", fCol, fx, fy - 0.1, 0.045, 0.24, 0.14, 0.035);
        emit("cone", "plush", fCol, fx, fy - 0.29, 0.045, 0.26, 0.26, 0.04, 0, 0, Math.PI);
        emit("star", "plush", C.cream, fx, fy - 0.14, 0.068, 0.11, 0.11, 0.02);
      }
      for (let i = 0; i <= flagCount; i++) {
        const t = i / flagCount;
        const bx = (t - 0.5) * span;
        const by = cordY(t);
        emit("ball", night ? "glow" : "plush", night ? "#FFF3CF" : C.cream, bx, by - 0.04, 0.06, 0.08, 0.09, 0.08);
      }
      return true;
    }

    // ── ⑪ 프로층 벽 장식 2: 대회 포스터 액자 (variant 0~2, -Z 벽 부착) ──────
    case "tourney_poster": {
      const variant = ((Math.floor(Number(opts.variant) || 0) % 3) + 3) % 3;
      const frameCols = [C.gold, C.plum, C.lavenderDeep];
      // 뒷면 클리트(-0.10) + 입체 프레임 + 크림 매트 + 상단 액자 조명
      pbox(C.plum, 0, -0.07, 0.88, 0.14, 0.06, 2.26, 0, "std");
      pbox(frameCols[variant], 0, -0.025, 1.24, 1.16, 0.07, 1.44, 0, "std");
      pbox(C.cream, 0, 0.015, 1.08, 1.0, 0.02, 1.52, 0, "plush");
      pbox(C.gold, 0, 0.02, 0.42, 0.05, 0.12, 2.59, 0, "std");
      emit("box", lit, night ? "#FFF6DC" : C.cream, 0, 2.61, 0.07, 0.36, 0.035, 0.05);

      if (variant === 0) {
        // 0: 챔피언 컵 포스터
        pbox("#736399", 0, 0.03, 0.92, 0.84, 0.02, 1.6, 0, "std");
        emit("ring", night ? "glow" : "plush", "#FFF3CF", 0, 2.05, 0.05, 0.68, 0.68, 0.045);
        emit("cyl", "std", C.plum, 0, 1.79, 0.054, 0.28, 0.08, 0.05);
        emit("cyl", "plush", C.gold, 0, 1.89, 0.054, 0.1, 0.14, 0.045);
        emit("box", "plush", C.butter, 0, 2.04, 0.055, 0.3, 0.22, 0.05);
        emit("box", "plush", "#FFF8E6", -0.06, 2.05, 0.066, 0.06, 0.16, 0.03);
        emit("ring", "plush", C.gold, -0.2, 2.05, 0.055, 0.14, 0.14, 0.035);
        emit("ring", "plush", C.gold, 0.2, 2.05, 0.055, 0.14, 0.14, 0.035);
        emit("star", night ? "glow" : "plush", C.butter, 0, 2.23, 0.062, 0.22, 0.22, 0.035);
        emit("box", "plush", C.gold, 0, 1.69, 0.05, 0.66, 0.06, 0.025);
      } else if (variant === 1) {
        // 1: 라이벌 VS 대결 포스터
        pbox(C.pinkDeep, -0.23, 0.03, 0.46, 0.84, 0.02, 1.6, 0, "plush");
        pbox(C.skyDeep, 0.23, 0.03, 0.46, 0.84, 0.02, 1.6, 0, "plush");
        emit("box", "plush", C.cream, 0, 2.02, 0.046, 0.12, 0.86, 0.02, 0, 0, -0.32);
        emit("heart", "plush", C.cream, -0.25, 2.08, 0.05, 0.2, 0.2, 0.025);
        emit("star", "plush", C.cream, 0.25, 2.08, 0.05, 0.2, 0.2, 0.025);
        emit("star", night ? "glow" : "plush", C.butter, 0, 2.02, 0.06, 0.34, 0.34, 0.035);
        emit("box", "plush", C.cream, -0.23, 1.72, 0.048, 0.28, 0.06, 0.02);
        emit("box", "plush", C.cream, 0.23, 1.72, 0.048, 0.28, 0.06, 0.02);
      } else {
        // 2: 별빛 파이널 오로라 포스터
        pbox("#63578C", 0, 0.03, 0.92, 0.84, 0.02, 1.6, 0, "std");
        emit("arch", "plush", C.mint, 0, 1.9, 0.048, 0.76, 0.58, 0.045);
        emit("arch", "plush", C.pink, 0, 1.98, 0.052, 0.58, 0.44, 0.045);
        emit("ring", "plush", C.gold, -0.22, 2.24, 0.055, 0.24, 0.24, 0.035);
        emit("star", night ? "glow" : "plush", C.butter, 0.14, 2.24, 0.06, 0.22, 0.22, 0.035);
        emit("star", night ? "glow" : "plush", C.butter, -0.02, 2.04, 0.06, 0.17, 0.17, 0.035);
        emit("star", night ? "glow" : "plush", C.cream, 0.24, 1.96, 0.06, 0.14, 0.14, 0.035);
        emit("box", "plush", C.lavender, 0, 1.73, 0.05, 0.8, 0.12, 0.025);
        emit("box", "plush", C.gold, 0, 1.68, 0.055, 0.64, 0.045, 0.025);
      }
      return true;
    }

    // ── ⑫ 프로층 벽 장식 3: 가로형 스폰서 현수막 (width · color 인자, -Z 벽) ──
    case "sponsor_banner": {
      const bw = Math.max(2.2, Math.min(8.0, Number(opts.width) || 4.2));
      const cObj = typeof opts.color === "object" && opts.color ? opts.color : null;
      const bodyCol = normHex(cObj ? cObj.body : opts.color, C.lavenderDeep);
      const subCol = normHex(cObj?.sub, C.pinkDeep);
      const trimCol = normHex(cObj?.trim, C.gold);

      // 벽 브래킷(-0.11) + 상하 텐션 봉 + 금색 봉 끝 장식
      for (const bx of [-bw * 0.36, bw * 0.36]) {
        for (const by of [1.72, 2.54]) {
          pbox(C.plum, bx, -0.075, 0.14, 0.1, 0.07, by - 0.05, 0, "std");
        }
      }
      for (const ryRod of [1.72, 2.54]) {
        emit("cyl", "std", C.plum, 0, ryRod, 0.01, 0.08, bw + 0.18, 0.08, 0, 0, Math.PI / 2);
        for (const ex of [-(bw / 2 + 0.09), bw / 2 + 0.09]) {
          emit("ball", "plush", trimCol, ex, ryRod, 0.01, 0.13, 0.13, 0.13);
        }
      }
      emit("box", lit, night ? "#FFF6DC" : C.cream, 0, 2.59, 0.04, bw * 0.72, 0.04, 0.04);

      // 가로 현수막 천 + 양쪽 팀 컬러 날개 + 상하 트림 라인
      pbox(C.cream, 0, 0.01, bw, 0.76, 0.04, 1.75, 0, "plush");
      const wingW = bw * 0.18;
      pbox(bodyCol, -(bw / 2 - wingW / 2), 0.02, wingW, 0.76, 0.03, 1.75, 0, "plush");
      pbox(subCol, bw / 2 - wingW / 2, 0.02, wingW, 0.76, 0.03, 1.75, 0, "plush");
      pbox(trimCol, 0, 0.025, bw - 0.08, 0.05, 0.03, 2.43, 0, "plush");
      pbox(trimCol, 0, 0.025, bw - 0.08, 0.05, 0.03, 1.78, 0, "plush");

      // 스폰서 기하학 심볼 3종 (좌: 테크 링·다이아 / 중앙: 리그 방패·별 / 우: 에너지 하트·불꽃)
      const lxLeft = -bw * 0.25;
      emit("disc", "plush", C.skyDeep, lxLeft, 2.13, 0.04, 0.42, 0.03, 0.42, 0, Math.PI / 2, 0);
      emit("ring", "plush", C.cream, lxLeft, 2.13, 0.055, 0.34, 0.34, 0.03);
      emit("box", "plush", C.mint, lxLeft, 2.13, 0.056, 0.16, 0.16, 0.03, 0, 0, Math.PI / 4);

      emit("box", "plush", trimCol, -0.44, 2.13, 0.042, 0.34, 0.08, 0.02, 0, 0, 0.18);
      emit("box", "plush", trimCol, 0.44, 2.13, 0.042, 0.34, 0.08, 0.02, 0, 0, -0.18);
      emit("box", "std", C.plum, 0, 2.13, 0.042, 0.44, 0.48, 0.03);
      emit("box", "plush", bodyCol, 0, 2.13, 0.052, 0.34, 0.38, 0.02);
      emit("star", night ? "glow" : "plush", C.butter, 0, 2.14, 0.062, 0.24, 0.24, 0.03);

      const lxRight = bw * 0.25;
      emit("disc", "plush", subCol, lxRight, 2.13, 0.04, 0.42, 0.03, 0.42, 0, Math.PI / 2, 0);
      emit("ring", "plush", C.cream, lxRight, 2.13, 0.055, 0.34, 0.34, 0.03);
      emit("heart", "plush", C.butter, lxRight, 2.12, 0.058, 0.22, 0.22, 0.03);
      return true;
    }

    // ── ⑬ 프로층 벽 장식 4: 벽 네온 띠 (낮 매트 · 밤 발광, length·color 인자) ─
    case "neon_strip": {
      const len = Math.max(1.2, Math.min(12.0, Number(opts.length) || 4.4));
      const primaryCol = normHex(opts.color, night ? "#DFC4FF" : C.lavender);
      const subCol = normHex(opts.subColor, night ? "#FFB8DA" : C.pink);
      const neonMat = night ? "glow" : "plush";

      // 벽 부착 레일 (-0.08 ~ 0.00)
      pbox(C.plum, 0, -0.04, len, 0.12, 0.08, 2.38, 0, "std");
      pbox(C.plum, 0, -0.04, len * 0.74, 0.095, 0.07, 2.17, 0, "std");

      // 상단 메인 네온 바 + 양 끝 캡
      emit("box", neonMat, primaryCol, 0, 2.44, 0.025, len - 0.14, 0.095, 0.06);
      for (const side of [-1, 1]) {
        emit("ball", neonMat, primaryCol, side * (len / 2 - 0.07), 2.44, 0.025, 0.098, 0.098, 0.062);
        pbox(C.gold, side * (len / 2 - 0.03), 0.01, 0.08, 0.15, 0.08, 2.365, 0, "std");
      }

      // 하단 보조 네온 바 + 캡
      emit("box", neonMat, subCol, 0, 2.22, 0.022, len * 0.72, 0.07, 0.055);
      for (const side of [-1, 1]) {
        emit("ball", neonMat, subCol, side * (len * 0.36), 2.22, 0.022, 0.072, 0.072, 0.056);
        pbox(C.gold, side * (len * 0.36 + 0.03), 0.01, 0.06, 0.115, 0.07, 2.16, 0, "std");
      }

      // 중앙 별 노드 & 쉐브론 포인트
      emit("box", "std", C.plum, 0, 2.44, 0.042, 0.28, 0.28, 0.03, 0, 0, Math.PI / 4);
      emit("star", neonMat, night ? "#FFF3CF" : C.butter, 0, 2.44, 0.058, 0.25, 0.25, 0.048);
      for (const side of [-1, 1]) {
        emit("box", neonMat, subCol, side * Math.min(len * 0.24, 0.96), 2.33, 0.035, 0.18, 0.048, 0.032, 0, 0, side * 0.45);
      }
      return true;
    }

    case "popcorn":
    case "hotdog":
    case "nuggets":
    case "team_drink":
      return drawArenaStallProp(b, id, cx, cz, ry, opts);

    case "feast_table":
      return drawTeamFeastTable(b, cx, cz, ry, opts);

    case "team_cup":
      return drawTeamCup(b, cx, cz, ry, { ...opts, withShadow: opts.withShadow ?? true });

    default:
      return false;
  }
}

// ── e스포츠 팀 장비 3종 (Lv.1~3) + 팀 우승 깃발·배너 3D 모델 ─────────────────
export const TEAM_GEAR_CATALOG = [
  {
    id: "keyboard",
    name: "키보드·마우스",
    maxLevel: 3,
    w: 0.96,
    d: 0.46,
    height: 0.2,
    surface: "desk",
    desc: "팀 컬러 데스크매트·커스텀 키보드·마우스 세트 (Lv.1~3)",
  },
  {
    id: "headset",
    name: "게이밍 헤드셋",
    maxLevel: 3,
    w: 0.44,
    d: 0.44,
    height: 0.72,
    surface: "desk",
    desc: "팀 컬러 게이밍 헤드셋과 전용 거치대 (Lv.1~3)",
  },
  {
    id: "chair",
    name: "게이밍 의자",
    maxLevel: 3,
    w: 1.05,
    d: 1.05,
    height: 1.52,
    surface: "floor",
    desc: "팀 컬러 프로 버킷 게이밍 체어 (Lv.1~3)",
  },
];

export const TEAM_GEAR_BY_ID = new Map(TEAM_GEAR_CATALOG.map((g) => [g.id, g]));

const DEFAULT_TEAM_COLOR = Object.freeze({ body: "#B9A6E0", sub: "#8F7BC0", trim: "#FFF3CF" });

function normHex(hex, fallback) {
  const s = String(hex || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) && parseInt(s.slice(1), 16) > 0 ? s : fallback;
}

function normTeamColor(color) {
  if (typeof color === "string") {
    const body = normHex(color, DEFAULT_TEAM_COLOR.body);
    return { body, sub: body, trim: DEFAULT_TEAM_COLOR.trim };
  }
  if (!color || typeof color !== "object") return DEFAULT_TEAM_COLOR;
  return {
    body: normHex(color.body, DEFAULT_TEAM_COLOR.body),
    sub: normHex(color.sub, DEFAULT_TEAM_COLOR.sub),
    trim: normHex(color.trim, DEFAULT_TEAM_COLOR.trim),
  };
}

function isDarkHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 130;
}

/**
 * 3층 아레나 우리 팀 5석 책상 위·바닥 장비 모델 (gearId: keyboard / headset / chair, level: 1~3).
 * ry=0 은 정면(+Z). 아레나 좌측 우리 팀(cx-3.1/+X 대면)은 책상 장비 ry=-Math.PI/2, 의자 ry=Math.PI/2 권장.
 */
export function drawTeamGear(
  b,
  gearId,
  level,
  cx,
  cz,
  ry = 0,
  { color = null, night = false, y = 0, pick = null } = {},
) {
  const rawLv = Math.floor(Number(level) || 0);
  if (rawLv < 1) return false;
  const lv = Math.min(3, rawLv);
  const C = RANK_PALETTE;
  const tc = normTeamColor(color);
  const baseY = Number.isFinite(Number(y)) ? Number(y) : 0;
  const ledCol = isDarkHex(tc.trim) ? "#FFF3CF" : tc.trim;
  const accentMat = night || lv >= 2 ? "glow" : "plush";
  const { emit, pbox, pshade } = makePropEmitter(b, cx, cz, ry, pick, baseY);

  switch (gearId) {
    // ── ① 키보드·마우스 (책상 위 y=baseY 기준) ─────────────────────────────
    case "keyboard": {
      if (lv === 1) {
        // Lv.1: 콤팩트 팀 매트 + 크림 텐키리스 키보드 + 둥근 마우스
        pbox(tc.body, 0, 0.01, 0.88, 0.014, 0.4, 0, 0, "plush");
        pbox(C.cream, -0.11, -0.02, 0.5, 0.036, 0.2, 0.014, 0, "std");
        pbox(tc.sub, -0.31, -0.07, 0.05, 0.02, 0.038, 0.05, 0, "plush");
        pbox(C.white, -0.09, -0.07, 0.35, 0.02, 0.038, 0.05, 0, "plush");
        pbox(C.white, -0.11, -0.02, 0.44, 0.02, 0.038, 0.05, 0, "plush");
        pbox(C.white, -0.27, 0.03, 0.1, 0.02, 0.038, 0.05, 0, "plush");
        pbox(tc.trim, -0.11, 0.03, 0.18, 0.02, 0.038, 0.05, 0, "plush");
        pbox(C.white, 0.05, 0.03, 0.1, 0.02, 0.038, 0.05, 0, "plush");
        emit("ball", "plush", tc.body, 0.28, 0.042, 0.01, 0.11, 0.055, 0.17);
        emit("box", "std", C.plum, 0.28, 0.068, -0.03, 0.022, 0.022, 0.035);
        return true;
      }

      // Lv.2~3: 대형 풀매트 + 커스텀 프레임 키보드 + 손목 받침대 + 무선 프로 마우스 + 충전 독
      if (lv >= 3) {
        pbox(ledCol, 0, 0.01, 0.99, 0.01, 0.48, 0, 0, "glow");
      }
      pbox(tc.sub, 0, 0.01, 0.95, 0.014, 0.45, 0.002, 0, "plush");
      pbox(tc.body, 0, 0.01, 0.89, 0.018, 0.39, 0.004, 0, "plush");
      pbox(tc.trim, -0.39, 0.01, 0.045, 0.02, 0.39, 0.004, 0, "plush");

      // 커스텀 키보드 본체 & 측면 발광 엣지 바
      const kbBody = lv >= 3 ? C.plum : tc.sub;
      pbox(kbBody, -0.11, -0.03, 0.54, 0.044, 0.22, 0.02, 0, "std");
      if (lv >= 3) {
        pbox(C.gold, -0.11, -0.03, 0.556, 0.018, 0.232, 0.026, 0, "plush");
        pbox(ledCol, -0.11, -0.145, 0.52, 0.02, 0.02, 0.03, 0, "glow");
      }
      pbox(ledCol, -0.386, -0.03, 0.022, 0.026, 0.19, 0.028, 0, "glow");
      pbox(ledCol, 0.166, -0.03, 0.022, 0.026, 0.19, 0.028, 0, "glow");

      // 키캡 & WASD/스페이스 포인트
      pbox(tc.trim, -0.32, -0.085, 0.048, 0.024, 0.04, 0.064, 0, "plush");
      pbox(C.white, -0.08, -0.085, 0.39, 0.024, 0.04, 0.064, 0, "plush");
      pbox(C.white, -0.33, -0.03, 0.035, 0.024, 0.044, 0.064, 0, "plush");
      pbox(tc.trim, -0.25, -0.03, 0.095, 0.026, 0.046, 0.064, 0, "plush");
      pbox(C.white, -0.03, -0.03, 0.3, 0.024, 0.044, 0.064, 0, "plush");
      pbox(C.white, -0.29, 0.025, 0.12, 0.024, 0.04, 0.064, 0, "plush");
      pbox(tc.trim, -0.11, 0.025, 0.19, 0.026, 0.042, 0.064, 0, "plush");
      pbox(C.white, 0.07, 0.025, 0.12, 0.024, 0.04, 0.064, 0, "plush");

      // 폭신한 손목 받침대
      emit("pill", "plush", tc.sub, -0.11, 0.04, 0.135, 0.085, 0.48, 0.085, 0, 0, Math.PI / 2);

      // 무선 프로 마우스 & 충전 독
      emit("ball", "plush", tc.body, 0.29, 0.052, 0.05, 0.125, 0.06, 0.185);
      emit("box", "glow", ledCol, 0.29, 0.078, 0.085, 0.034, 0.014, 0.045);
      emit("box", "std", C.plum, 0.29, 0.08, 0.0, 0.024, 0.022, 0.036);
      pbox(C.plum, 0.29, -0.13, 0.1, 0.042, 0.085, 0.02, 0, "std");
      pbox(ledCol, 0.29, -0.095, 0.07, 0.014, 0.02, 0.026, 0, "glow");

      if (lv >= 3) {
        // Lv.3 전용: 손목받침 황금 별 배지 + 코일 항공 케이블 + 미니 매크로 패드 + 독 후광 링
        emit("star", "glow", C.butter, -0.11, 0.07, 0.135, 0.06, 0.06, 0.025);
        for (let i = 0; i < 4; i++) {
          emit("cyl", "plush", tc.trim, -0.21 + i * 0.04, 0.04, -0.185, 0.028, 0.034, 0.028, 0, 0, Math.PI / 2);
        }
        emit("cyl", "std", C.gold, -0.02, 0.04, -0.185, 0.034, 0.08, 0.034, 0, 0, Math.PI / 2);
        pbox(C.plum, -0.425, 0.02, 0.09, 0.04, 0.145, 0.02, 0, "std");
        const macCols = [C.pink, C.butter, C.mint, C.sky];
        for (let i = 0; i < 4; i++) {
          const mx = -0.445 + (i % 2) * 0.04;
          const mz = -0.015 + Math.floor(i / 2) * 0.055;
          pbox(macCols[i], mx, mz, 0.028, 0.02, 0.032, 0.06, 0, "glow");
        }
        emit("ring", "glow", ledCol, 0.29, 0.03, -0.13, 0.14, 0.14, 0.08, 0, Math.PI / 2);
      }
      return true;
    }

    // ── ② 게이밍 헤드셋 거치대 (책상 위 y=baseY 기준) ──────────────────────
    case "headset": {
      if (lv === 1) {
        // Lv.1: 원형 받침 + 폴 + 기본 봉제 헤드셋
        emit("disc", "std", tc.sub, 0, 0.025, 0, 0.28, 0.05, 0.28);
        emit("cyl", "std", C.plum, 0, 0.28, -0.05, 0.042, 0.48, 0.042);
        pbox(C.plum, 0, 0, 0.1, 0.04, 0.13, 0.5, 0, "std");
        emit("arch", "plush", tc.body, 0, 0.41, 0.02, 0.32, 0.32, 0.34);
        emit("arch", "plush", tc.trim, 0, 0.402, 0.02, 0.27, 0.27, 0.24);
        for (const sx of [-1, 1]) {
          emit("cyl", "plush", tc.body, sx * 0.16, 0.34, 0.02, 0.14, 0.072, 0.14, 0, 0, Math.PI / 2);
          emit("cyl", "plush", C.cream, sx * 0.125, 0.34, 0.02, 0.12, 0.036, 0.12, 0, 0, Math.PI / 2);
        }
        emit("cyl", "std", C.plum, -0.16, 0.29, 0.085, 0.02, 0.14, 0.02, 0, 0.85, 0.2);
        emit("ball", "plush", C.plum, -0.12, 0.26, 0.14, 0.04, 0.04, 0.04);
        return true;
      }

      // Lv.2~3: 발광 RGB 스탠드 받침 + 이중 패드 헤드셋 + 발광 이어컵 링
      const baseD = lv >= 3 ? 0.38 : 0.34;
      emit("disc", "std", C.plum, 0, 0.026, 0, baseD, 0.052, baseD);
      emit("ring", "glow", ledCol, 0, 0.054, 0, baseD - 0.02, baseD - 0.02, 0.18, 0, Math.PI / 2);
      if (lv >= 3) {
        emit("disc", "plush", C.gold, 0, 0.066, 0, 0.26, 0.03, 0.26);
        for (const sx of [-0.11, 0.11]) {
          emit("cyl", "std", C.gold, sx, 0.068, 0.11, 0.042, 0.034, 0.042);
        }
      }

      // 스탠드 기둥 & 행거
      emit("cyl", "std", C.plum, 0, 0.31, -0.055, 0.048, 0.52, 0.048);
      emit("box", "plush", tc.sub, 0, 0.32, -0.055, 0.075, 0.36, 0.06);
      pbox(tc.body, 0, -0.005, 0.12, 0.048, 0.14, 0.545, 0, "plush");

      if (lv >= 3) {
        // Lv.3: 투명 라이트 가이드 판 + 발광 스파인 + 상단 별 크라운
        emit("box", "glass", "#DFF6FF", 0, 0.355, -0.078, 0.17, 0.59, 0.028);
        emit("box", "glow", ledCol, 0, 0.355, -0.068, 0.032, 0.54, 0.024);
        emit("cyl", "plush", C.gold, 0, 0.625, -0.068, 0.065, 0.055, 0.065);
        emit("star", "glow", C.butter, 0, 0.68, -0.065, 0.125, 0.125, 0.05);
      }

      // 헤드셋 본체 & 발광 링 이어컵
      emit("arch", "plush", tc.body, 0, 0.43, 0.02, 0.34, 0.34, 0.38);
      emit("arch", "plush", tc.sub, 0, 0.436, 0.02, 0.36, 0.36, 0.22);
      emit("arch", "plush", tc.trim, 0, 0.42, 0.02, 0.28, 0.28, 0.24);
      for (const sx of [-1, 1]) {
        const ex = sx * 0.175;
        emit("cyl", "plush", lv >= 3 ? C.gold : tc.sub, ex, 0.35, 0.02, 0.155, 0.05, 0.155, 0, 0, Math.PI / 2);
        emit("cyl", "plush", tc.body, sx * 0.165, 0.35, 0.02, 0.15, 0.078, 0.15, 0, 0, Math.PI / 2);
        emit("cyl", "plush", C.cream, sx * 0.125, 0.35, 0.02, 0.13, 0.04, 0.13, 0, 0, Math.PI / 2);
        emit("ring", "glow", ledCol, sx * 0.205, 0.35, 0.02, 0.12, 0.12, 0.08, Math.PI / 2, 0, 0);
        if (lv >= 3) {
          emit("ring", "glow", C.butter, sx * 0.212, 0.35, 0.02, 0.065, 0.065, 0.06, Math.PI / 2, 0, 0);
          emit("earCat", "plush", tc.trim, sx * 0.105, 0.61, 0.02, 0.088, 0.105, 0.065, 0, 0, -sx * 0.28);
        }
      }
      // 발광 붐 마이크
      emit("cyl", "std", C.plum, -0.175, 0.295, 0.09, 0.022, 0.15, 0.022, 0, 0.85, 0.2);
      emit("ball", "glow", ledCol, -0.13, 0.26, 0.15, 0.044, 0.044, 0.044);
      return true;
    }

    // ── ③ 게이밍 의자 (바닥 y=baseY 기준, 정면 +Z) ──────────────────────────
    case "chair": {
      pshade(0, 0, 1.02, 1.02);
      if (lv >= 3) {
        emit("disc", "plush", tc.body, 0, 0.015, 0, 1.04, 0.024, 1.04);
      }

      // 5발 별 휠베이스 & 캐스터 바퀴
      const baseCol = lv >= 3 ? C.gold : C.plum;
      for (let k = 0; k < 5; k++) {
        const a = k * ((Math.PI * 2) / 5);
        const sa = Math.sin(a), ca = Math.cos(a);
        emit("cyl", "std", baseCol, sa * 0.18, 0.09, ca * 0.18, 0.065, 0.36, 0.065, a, Math.PI / 2, 0);
        emit("ball", "std", C.plum, sa * 0.35, 0.045, ca * 0.35, 0.085, 0.085, 0.085);
        if (lv >= 2) {
          emit("ball", lv >= 3 ? "glow" : "plush", lv >= 3 ? ledCol : tc.body, sa * 0.35, 0.052, ca * 0.35, 0.05, 0.05, 0.05);
        }
      }
      emit("cyl", "std", C.plum, 0, 0.21, 0, 0.11, 0.26, 0.11);
      if (lv >= 2) {
        emit("cyl", "plush", C.gold, 0, 0.18, 0, 0.13, 0.06, 0.13);
      }

      // 좌판 시트 & 측면 버킷 날개
      const seatW = lv === 1 ? 0.72 : lv === 2 ? 0.78 : 0.84;
      const seatD = lv === 1 ? 0.68 : lv === 2 ? 0.72 : 0.76;
      if (lv >= 3) {
        pbox(C.gold, 0, 0.02, seatW + 0.04, 0.06, seatD + 0.04, 0.3, 0, "plush");
      }
      emit("box", "plush", tc.body, 0, 0.4, 0.02, seatW, 0.16, seatD);
      emit("box", "plush", tc.sub, 0, 0.38, seatD * 0.47, seatW * 0.86, 0.1, 0.07);
      if (lv >= 2) {
        emit("box", "plush", C.cream, 0, 0.47, 0.03, seatW * 0.66, 0.05, seatD * 0.78);
        for (const sx of [-1, 1]) {
          emit("box", "plush", tc.sub, sx * (seatW * 0.46), 0.46, 0.04, 0.12, 0.14, seatD * 0.84);
        }
      }

      // 좌·우 팔걸이
      for (const sx of [-1, 1]) {
        const ax = sx * (seatW * 0.56);
        emit("cyl", "std", C.plum, ax, 0.48, 0.04, 0.075, 0.26, 0.075);
        emit("box", "plush", lv === 1 ? tc.sub : tc.body, ax, 0.62, 0.05, 0.13, 0.07, 0.38);
        if (lv >= 2) {
          emit("box", "plush", C.cream, ax, 0.655, 0.05, 0.1, 0.035, 0.32);
        }
        if (lv >= 3) {
          emit("box", "glow", ledCol, ax + sx * 0.068, 0.62, 0.05, 0.022, 0.03, 0.34);
        }
      }

      // 레이싱 등받이 & 볼스터 & 쿠션
      const backH = lv === 1 ? 0.76 : lv === 2 ? 0.92 : 1.02;
      const backW = lv === 1 ? 0.6 : lv === 2 ? 0.68 : 0.72;
      const backY = 0.45 + backH / 2;
      const backZ = -0.3;
      emit("box", "plush", tc.body, 0, backY, backZ, backW, backH, 0.16);
      for (const sx of [-1, 1]) {
        emit("box", "plush", tc.sub, sx * (backW * 0.48), backY - 0.02, backZ + 0.04, 0.13, backH * 0.88, 0.16);
      }
      emit("box", "plush", tc.trim, 0, backY + backH * 0.28, backZ + 0.08, backW * 0.7, 0.11, 0.04);

      if (lv >= 2) {
        // 허리 쿠션 & 목 베개 & 뒷면 방패 쉘
        emit("pill", "plush", tc.trim, 0, 0.62, backZ + 0.12, 0.17, 0.36, 0.14, 0, 0, Math.PI / 2);
        emit("pill", "plush", tc.trim, 0, 0.45 + backH - 0.14, backZ + 0.12, 0.15, 0.32, 0.13, 0, 0, Math.PI / 2);
        emit("box", "std", tc.sub, 0, backY, backZ - 0.09, backW * 0.72, backH * 0.72, 0.04);
      }

      if (lv >= 3) {
        // Lv.3: 등받이 발광 사이드 바 + 허리 별 배지 + 상단 황금 챔피언십 별 문장
        for (const sx of [-1, 1]) {
          emit("box", "glow", ledCol, sx * (backW * 0.58), backY, backZ + 0.04, 0.032, backH * 0.84, 0.05);
        }
        emit("star", accentMat, C.butter, 0, 0.62, backZ + 0.17, 0.12, 0.12, 0.05);
        emit("box", "plush", C.gold, 0, backY + backH * 0.49, backZ, backW * 0.44, 0.08, 0.17);
        emit("star", "glow", C.butter, 0, 0.45 + backH + 0.12, backZ + 0.02, 0.24, 0.24, 0.09);
      }
      return true;
    }

    default:
      return false;
  }
}

/**
 * 3층 아레나 우리 팀 깃발·우승 배너 3D 모델 (ry=0 은 정면 +Z).
 * color 는 TEAM_COLORS 항목 { body, sub, trim } 을 인자로 받으며, banners 개수만큼 우승 별이 붙는다.
 */
export function drawTeamBanner(
  b,
  cx,
  cz,
  ry = 0,
  { color = null, banners = 0, night = false, y = 0, pick = null } = {},
) {
  const C = RANK_PALETTE;
  const tc = normTeamColor(color);
  const baseY = Number.isFinite(Number(y)) ? Number(y) : 0;
  const stars = Math.min(10, Math.max(0, Math.floor(Number(banners) || 0)));
  const { emit, pbox, pshade } = makePropEmitter(b, cx, cz, ry, pick, baseY);

  // 1) 접지 그림자 & 2단 의전 받침대
  pshade(0, 0, 1.24, 0.96);
  emit("disc", "std", C.plum, 0, 0.08, 0, 0.92, 0.16, 0.92);
  emit("disc", "plush", tc.sub, 0, 0.19, 0, 0.72, 0.08, 0.72);
  emit("disc", "plush", C.gold, 0, 0.25, 0, 0.48, 0.05, 0.48);

  // 야간/의전 앞쪽 미니 업라이트 2개
  for (const sx of [-0.28, 0.28]) {
    emit("cyl", "std", C.plum, sx, 0.21, 0.26, 0.12, 0.08, 0.12);
    emit("disc", night ? "glow" : "plush", night ? "#FFF3CF" : C.cream, sx, 0.255, 0.26, 0.085, 0.025, 0.085);
  }

  // 2) 황금 깃대 & 가로대 & 상단 피니얼
  emit("cyl", "std", C.gold, 0, 1.4, -0.08, 0.08, 2.38, 0.08);
  emit("cyl", "std", C.gold, 0, 2.34, 0.01, 0.065, 1.12, 0.065, 0, 0, Math.PI / 2);
  for (const sx of [-0.58, 0.58]) {
    emit("ball", "plush", C.gold, sx, 2.34, 0.01, 0.13, 0.13, 0.13);
    if (stars > 0) {
      emit("cyl", "plush", C.butter, sx * 0.82, 2.18, 0.01, 0.055, 0.24, 0.055);
      emit("ball", "glow", C.butter, sx * 0.82, 2.04, 0.01, 0.08, 0.08, 0.08);
    }
  }
  if (stars > 0) {
    emit("star", "glow", C.butter, 0, 2.72, -0.08, 0.3, 0.3, 0.12);
  } else {
    emit("ball", "plush", C.gold, 0, 2.66, -0.08, 0.18, 0.18, 0.18);
  }

  // 3) 드리워진 팀 깃발 천 & 양옆 테두리 & 중앙 엠블럼 방패
  emit("box", "plush", tc.body, 0, 1.74, 0.02, 0.84, 1.14, 0.055);
  emit("earCat", "plush", tc.body, 0, 1.0, 0.02, 0.8, 0.4, 0.12, 0, 0, Math.PI);
  for (const sx of [-0.41, 0.41]) {
    emit("box", "plush", tc.sub, sx, 1.74, 0.02, 0.08, 1.14, 0.065);
  }
  pbox(tc.trim, 0, 0.02, 0.88, 0.07, 0.07, 2.26, 0, "plush");

  // 중앙 팀 엠블럼 (앞·뒤 양면에서 깔끔히 보이도록)
  emit("disc", "plush", tc.sub, 0, 1.62, 0.04, 0.46, 0.065, 0.46, 0, Math.PI / 2);
  emit("ring", "plush", C.gold, 0, 1.62, 0.058, 0.48, 0.48, 0.26);
  emit("star", "plush", tc.trim, 0, 1.62, 0.072, 0.24, 0.24, 0.07);

  // 4) 프로 리그 우승 배너 수만큼 황금 별 장식 (1~5개 첫 줄 아치, 6~10개 둘째 줄)
  const row1 = Math.min(5, stars);
  for (let i = 0; i < row1; i++) {
    const off = i - (row1 - 1) / 2;
    const sx = off * 0.165;
    const archDy = row1 > 1 ? 0.03 * Math.cos((off / 2) * 1.1) : 0.02;
    emit("star", "glow", C.butter, sx, 2.13 + archDy, 0.07, 0.16, 0.16, 0.06);
  }
  const row2 = Math.max(0, stars - 5);
  for (let i = 0; i < row2; i++) {
    const off = i - (row2 - 1) / 2;
    const sx = off * 0.155;
    emit("star", "glow", C.butter, sx, 1.94, 0.07, 0.145, 0.145, 0.06);
  }

  return true;
}

// ── 3층 아레나 응원 매대 4종 (popcorn / hotdog / nuggets / team_drink) ──────
function drawArenaBoothShell(
  emit,
  pbox,
  pshade,
  C,
  { accentHex, stripeHex, subHex, glowHex = "#FFF3CF", night = false, live = false },
) {
  pshade(0, 0.02, 2.28, 1.38);
  // 하단 플린스 + 카운터 몸체 + 전면 장식 패널 + 원목 상판 (폭 2.10 이내 -> 4종 나란히 배치 가능)
  pbox(C.plum, 0, 0, 2.02, 0.08, 1.06, 0, 0, "std");
  pbox(stripeHex, 0, 0, 1.94, 0.7, 0.98, 0.08, 0, "plush");
  for (let i = 0; i < 4; i++) {
    pbox(i % 2 === 0 ? accentHex : C.wall, (i - 1.5) * 0.44, 0.5, 0.36, 0.5, 0.03, 0.16, 0, "plush");
  }
  pbox(subHex, 0, -0.5, 1.86, 0.48, 0.03, 0.16, 0, "plush");
  pbox(live || night ? "#FFF6DC" : C.cream, 0, 0.51, 1.72, 0.035, 0.025, 0.1, 0, live || night ? "glow" : "std");
  pbox(C.woodWarm, 0, 0, 2.1, 0.08, 1.14, 0.78, 0, "std");
  pbox(C.gold, 0, 0.58, 2.12, 0.035, 0.03, 0.81, 0, "plush");

  // 비영업 대기 상태: 닫힌 셔터 슬랫과 차분한 간판 / 경기 중(live): 간판·카운터·전구 발광
  if (!live) {
    pbox("#9E93AD", 0, 0.515, 1.84, 0.24, 0.035, 0.88, 0, "std");
    pbox(C.plum, 0, 0.52, 1.76, 0.045, 0.04, 0.72, 0, "std");
  }

  // 상단 기둥 + 간판 헤더 + 6줄 파스텔 캐노피 차양 (총 폭 2.16)
  for (const px of [-0.94, 0.94]) {
    emit("cyl", "std", C.gold, px, 1.38, -0.44, 0.07, 1.06, 0.07);
  }
  pbox(C.plum, 0, -0.42, 2.02, 0.22, 0.12, 1.84, 0, "std");
  pbox(live ? glowHex : "#C9C0D6", 0, -0.35, 1.48, 0.13, 0.03, 1.88, 0, live ? "glow" : "std");
  // 아이콘 마키 크레스트를 헤더 위로 높여 캐노피에 가리지 않게 배치 (y=2.18)
  emit("box", "std", C.plum, 0, 2.16, -0.36, 0.66, 0.36, 0.09);
  emit("box", live ? "glow" : "plush", live ? glowHex : subHex, 0, 2.16, -0.31, 0.54, 0.25, 0.03);

  for (let s = 0; s < 6; s++) {
    const sx = (s - 2.5) * 0.35;
    const col = s % 2 === 0 ? accentHex : C.cream;
    emit("box", "plush", col, sx, 1.84, 0.02, 0.35, 0.07, 1.0, 0, 0.24, 0);
    emit("ball", "plush", col, sx, 1.68, 0.5, 0.31, 0.16, 0.11);
  }
  for (const lx of [-1.05, 1.05]) {
    emit("box", "std", subHex, lx, 1.84, 0.02, 0.06, 0.09, 1.02, 0, 0.24, 0);
  }
  for (let i = 0; i < 4; i++) {
    emit("ball", live ? "glow" : "plush", live ? "#FFF3CF" : "#C9C0D6", -0.66 + i * 0.44, 1.66, 0.54, 0.085, 0.085, 0.085);
  }
}

function drawArenaStallProp(b, id, cx, cz, ry = 0, opts = {}) {
  const C = RANK_PALETTE;
  const night = Boolean(opts.night);
  const live = Boolean(opts.live);
  const pick = opts.pick || null;
  const baseY = Number.isFinite(opts.y) ? opts.y : 0;
  const { emit, pbox, pshade, wx, wz } = makePropEmitter(b, cx, cz, ry, pick, baseY);

  switch (id) {
    case "popcorn": {
      drawArenaBoothShell(emit, pbox, pshade, C, {
        accentHex: C.pink,
        stripeHex: C.cream,
        subHex: C.pinkDeep,
        glowHex: "#FFF3CF",
        night,
        live,
      });
      // 마키 상단 팝콘 통 아이콘
      emit("cyl", "plush", C.pinkDeep, 0, 2.15, -0.27, 0.15, 0.15, 0.06);
      emit("ball", live ? "glow" : "plush", "#FFF6DC", -0.04, 2.24, -0.27, 0.085, 0.075, 0.05);
      emit("ball", live ? "glow" : "plush", "#FFF6DC", 0.04, 2.25, -0.27, 0.085, 0.075, 0.05);

      // 좌측: 유리 팝콘 기계 + 금색 케틀 + 갓 튀긴 팝콘 산
      pbox(C.pinkDeep, -0.4, 0, 0.68, 0.14, 0.56, 0.86, 0, "std");
      emit("box", "glass", "#EAF7FF", -0.4, 1.24, 0, 0.64, 0.48, 0.52);
      for (const kx of [-0.69, -0.11]) for (const kz of [-0.23, 0.23]) {
        pbox(C.gold, kx, kz, 0.05, 0.5, 0.05, 0.99, 0, "std");
      }
      pbox(C.pinkDeep, -0.4, 0, 0.72, 0.09, 0.6, 1.48, 0, "std");
      emit("dome", "plush", C.gold, -0.4, 1.59, 0, 0.42, 0.14, 0.42);
      // 내부 케틀 + 튀긴 팝콘 무더기
      emit("cyl", "std", C.gold, -0.4, 1.32, -0.02, 0.22, 0.16, 0.22);
      emit("cyl", "std", C.plum, -0.4, 1.43, -0.02, 0.04, 0.1, 0.04);
      for (const [px, py, pz, pr] of [
        [-0.52, 1.04, 0.08, 0.13], [-0.38, 1.06, 0.1, 0.14], [-0.26, 1.04, 0.04, 0.12],
        [-0.48, 1.05, -0.1, 0.13], [-0.32, 1.07, -0.08, 0.14], [-0.4, 1.12, 0.02, 0.14],
      ]) {
        emit("ball", "plush", "#FFF6DC", px, py, pz, pr, pr * 0.9, pr);
      }
      if (live) {
        emit("ball", "glow", "#FFF3CF", -0.4, 1.41, 0.04, 0.14, 0.1, 0.14);
        for (const [sx, sy, sz] of [[-0.46, 1.22, 0.12], [-0.33, 1.27, 0.06], [-0.42, 1.66, 0.04]]) {
          emit("ball", "glass", "#FFFDF8", sx, sy, sz, 0.08, 0.08, 0.08);
        }
      }

      // 우측: 줄무늬 팝콘 통 3개 + 버터 디스펜서
      for (const [tx, tz, tr, th] of [
        [0.24, 0.2, 0.24, 0.28],
        [0.54, 0.12, 0.28, 0.34],
        [0.78, -0.1, 0.22, 0.26],
      ]) {
        emit("cyl", "plush", C.pinkDeep, tx, 0.86 + th / 2, tz, tr, th, tr);
        emit("cyl", "plush", C.cream, tx, 0.86 + th / 2, tz, tr + 0.012, th * 0.38, tr + 0.012);
        for (const [dx, dy, dz] of [[-0.04, 0.02, 0.02], [0.05, 0.04, -0.02], [0, 0.07, 0]]) {
          emit("ball", "plush", "#FFF6DC", tx + dx, 0.86 + th + dy, tz + dz, tr * 0.5, tr * 0.45, tr * 0.5);
        }
      }
      emit("cyl", "plush", C.butter, 0.22, 0.98, -0.22, 0.12, 0.24, 0.12);
      emit("cone", "plush", C.gold, 0.22, 1.13, -0.22, 0.09, 0.08, 0.09);
      return true;
    }

    case "hotdog": {
      drawArenaBoothShell(emit, pbox, pshade, C, {
        accentHex: C.peach,
        stripeHex: C.cream,
        subHex: "#DF866C",
        glowHex: "#FFEAB8",
        night,
        live,
      });
      // 마키 상단 핫도그 심볼
      emit("pill", "plush", C.woodWarm, 0, 2.17, -0.27, 0.12, 0.32, 0.07, 0, 0, Math.PI / 2);
      emit("pill", live ? "glow" : "plush", "#E6866A", 0, 2.18, -0.25, 0.07, 0.3, 0.06, 0, 0, Math.PI / 2);

      // 좌측: 미니 롤러 그릴 + 소시지 4개 + 투명 커버 + 보온 등
      pbox(C.plum, -0.4, -0.02, 0.72, 0.12, 0.56, 0.86, 0, "std");
      for (let r = 0; r < 4; r++) {
        const rz = -0.18 + r * 0.11;
        emit("cyl", "std", C.cream, -0.4, 1.0, rz, 0.045, 0.6, 0.045, 0, 0, Math.PI / 2);
        emit("pill", "plush", r % 2 === 0 ? "#E6866A" : "#D9755A", -0.4, 1.045, rz + 0.02, 0.075, 0.36, 0.075, 0, 0, Math.PI / 2);
      }
      emit("box", "glass", "#EAF7FF", -0.4, 1.16, -0.02, 0.68, 0.26, 0.52);
      pbox(C.gold, -0.4, -0.28, 0.06, 0.54, 0.06, 0.96, 0, "std");
      emit("box", "plush", "#DF866C", -0.4, 1.48, -0.06, 0.64, 0.08, 0.34, 0, 0.2, 0);
      if (live) {
        emit("box", "glow", "#FFF3CF", -0.4, 1.43, -0.04, 0.54, 0.04, 0.12);
        for (const [sx, sy, sz] of [[-0.54, 1.32, 0.04], [-0.36, 1.38, -0.02], [-0.22, 1.34, 0.06]]) {
          emit("ball", "glass", "#FFFDF8", sx, sy, sz, 0.085, 0.09, 0.085);
        }
      }

      // 우측: 진열 트레이(빵+소시지 핫도그 3개) + 케첩/머스터드 병
      pbox(C.cream, 0.44, 0.08, 0.66, 0.05, 0.48, 0.86, 0, "std");
      for (let i = 0; i < 3; i++) {
        const hx = 0.22 + i * 0.22;
        emit("pill", "plush", C.woodWarm, hx, 0.96, 0.1, 0.11, 0.3, 0.11, 0, Math.PI / 2, 0);
        emit("pill", "plush", "#E6866A", hx, 1.0, 0.1, 0.07, 0.32, 0.07, 0, Math.PI / 2, 0);
        emit("box", "plush", C.butter, hx, 1.035, 0.1, 0.026, 0.02, 0.22);
      }
      emit("cyl", "plush", "#E88B7D", 0.32, 0.98, -0.26, 0.1, 0.24, 0.1);
      emit("cone", "plush", "#E88B7D", 0.32, 1.13, -0.26, 0.075, 0.08, 0.075);
      emit("cyl", "plush", C.butter, 0.54, 0.98, -0.24, 0.1, 0.24, 0.1);
      emit("cone", "plush", C.butter, 0.54, 1.13, -0.24, 0.075, 0.08, 0.075);
      return true;
    }

    case "nuggets": {
      drawArenaBoothShell(emit, pbox, pshade, C, {
        accentHex: C.butter,
        stripeHex: C.cream,
        subHex: C.mintDeep,
        glowHex: "#FFE7A8",
        night,
        live,
      });
      // 마키 상단 너겟 박스 심볼
      emit("box", "plush", C.gold, 0, 2.14, -0.27, 0.23, 0.14, 0.06);
      emit("ball", live ? "glow" : "plush", "#E6AF65", -0.05, 2.23, -0.27, 0.095, 0.085, 0.05);
      emit("ball", live ? "glow" : "plush", "#D89C50", 0.05, 2.24, -0.27, 0.095, 0.085, 0.05);

      // 좌측: 2단 보온 유리 진열장 + 황금 너겟 모음 + 미니 튀김 바스켓
      pbox(C.plum, -0.4, -0.04, 0.72, 0.1, 0.56, 0.86, 0, "std");
      emit("box", "glass", "#FFF5DF", -0.4, 1.2, -0.04, 0.68, 0.48, 0.52);
      pbox(C.gold, -0.4, -0.04, 0.62, 0.03, 0.44, 0.98, 0, "std");
      pbox(C.gold, -0.4, -0.04, 0.62, 0.03, 0.42, 1.2, 0, "std");
      for (const rowY of [1.05, 1.27]) {
        for (const nx of [-0.56, -0.4, -0.24]) {
          emit("ball", "plush", "#E6AF65", nx, rowY, 0.02, 0.13, 0.09, 0.12);
          emit("ball", "plush", "#D89C50", nx + 0.04, rowY + 0.02, -0.1, 0.12, 0.085, 0.11);
        }
      }
      if (live) {
        pbox("#FFE8B0", -0.4, -0.04, 0.56, 0.03, 0.12, 1.4, 0, "glow");
        for (const [sx, sy, sz] of [[-0.52, 1.5, 0.06], [-0.36, 1.56, 0], [-0.22, 1.51, 0.08]]) {
          emit("ball", "glass", "#FFFDF8", sx, sy, sz, 0.08, 0.08, 0.08);
        }
      }

      // 우측: 종이 너겟 박스 더미(열린 박스 + 2층 박스 탑) + 디핑 소스 2종
      pbox(C.cream, 0.24, 0.14, 0.34, 0.16, 0.28, 0.86, 0.08, "std");
      pbox(C.peach, 0.24, 0.27, 0.34, 0.04, 0.03, 0.94, 0.08, "plush");
      for (const [nx, nz] of [[0.18, 0.12], [0.28, 0.15], [0.22, 0.2]]) {
        emit("ball", "plush", "#E6AF65", nx, 1.04, nz, 0.11, 0.085, 0.1);
      }
      pbox(C.peach, 0.62, -0.14, 0.38, 0.18, 0.34, 0.86, 0.06, "plush");
      pbox(C.cream, 0.62, -0.14, 0.4, 0.04, 0.36, 1.03, 0.06, "plush");
      pbox(C.mint, 0.6, -0.12, 0.34, 0.16, 0.3, 1.07, -0.1, "plush");
      pbox(C.butter, 0.6, -0.12, 0.36, 0.04, 0.32, 1.22, -0.1, "plush");
      emit("cyl", "plush", C.butter, 0.58, 0.91, 0.24, 0.12, 0.08, 0.12);
      emit("cyl", "plush", "#F28B6B", 0.76, 0.91, 0.2, 0.12, 0.08, 0.12);
      return true;
    }

    case "team_drink": {
      const tc = normTeamColor(opts.teamColor ?? opts.color);
      const trimGlow = isDarkHex(tc.trim) ? "#FFF3CF" : tc.trim;
      drawArenaBoothShell(emit, pbox, pshade, C, {
        accentHex: tc.body,
        stripeHex: C.cream,
        subHex: tc.sub,
        glowHex: trimGlow,
        night,
        live,
      });
      // 마키 상단 팀 컵 아이콘
      emit("cyl", "plush", tc.body, 0, 2.15, -0.27, 0.13, 0.18, 0.05);
      emit("cyl", "plush", tc.sub, 0, 2.15, -0.26, 0.14, 0.075, 0.055);
      emit("star", live ? "glow" : "plush", trimGlow, 0, 2.16, -0.22, 0.11, 0.11, 0.03);

      // 좌·중앙: 팀 컬러 2구 투명 음료 디스펜서 + 과일 슬라이스 + 꼭지
      for (const [dx, liquidCol] of [[-0.58, tc.body], [-0.08, isDarkHex(tc.sub) ? tc.body : tc.sub]]) {
        pbox(C.woodDeep, dx, -0.1, 0.4, 0.12, 0.38, 0.86, 0, "std");
        emit("cyl", "glass", "#E6FAFF", dx, 1.18, -0.1, 0.36, 0.42, 0.36);
        emit("cyl", live ? "glow" : "plush", liquidCol, dx, 1.12, -0.1, 0.3, 0.3, 0.3);
        emit("disc", "plush", trimGlow, dx, 1.27, -0.05, 0.18, 0.03, 0.18, 0, 0.45, 0);
        emit("cyl", "plush", tc.sub, dx, 1.4, -0.1, 0.34, 0.06, 0.34);
        emit("cyl", "std", C.gold, dx, 1.03, 0.11, 0.05, 0.09, 0.05, 0, Math.PI / 2, 0);
      }
      if (live) {
        for (const [fx, fy, fz] of [[-0.58, 1.48, 0.06], [-0.08, 1.48, 0.06]]) {
          emit("star", "glow", trimGlow, fx, fy, fz, 0.1, 0.1, 0.04);
        }
      }

      // 우측: 팀 컬러 컵 피라미드(3 + 2 + 1) + 앞쪽 서빙 음료 2잔 (drawTeamCup 재사용)
      const cupPositions = [
        [0.34, -0.12, 0.86], [0.56, -0.12, 0.86], [0.78, -0.12, 0.86],
        [0.45, -0.12, 1.07], [0.67, -0.12, 1.07], [0.56, -0.12, 1.28],
      ];
      for (const [lx, lz, ly] of cupPositions) {
        drawTeamCup(b, wx(lx, lz), wz(lx, lz), ry, {
          teamColor: tc, scale: 0.78, y: baseY + ly, night: live || night, pick, withShadow: false, straw: false,
        });
      }
      for (const [lx, lz] of [[0.38, 0.24], [0.7, 0.24]]) {
        drawTeamCup(b, wx(lx, lz), wz(lx, lz), ry, {
          teamColor: tc, scale: 0.95, y: baseY + 0.86, night: live || night, pick, withShadow: false,
        });
      }
      return true;
    }

    default:
      return false;
  }
}

// ── 선수단 회식 5인 자리 좌표 & 팀 컬러 컵 & 회식 테이블 세트 ───────────────
export const FEAST_SEAT_OFFSETS = Object.freeze([
  Object.freeze({ x: -0.74, z: -0.92, ry: 0 }),
  Object.freeze({ x: 0, z: -0.95, ry: 0 }),
  Object.freeze({ x: 0.74, z: -0.92, ry: 0 }),
  Object.freeze({ x: -0.56, z: 0.92, ry: Math.PI }),
  Object.freeze({ x: 0.56, z: 0.92, ry: Math.PI }),
]);

/**
 * 팀 컬러 응원 테이크아웃 컵 3D 모델 (손 소품·매대 진열·회식 테이블 공용).
 */
export function drawTeamCup(
  b,
  cx,
  cz,
  ry = 0,
  {
    teamColor = null,
    color = null,
    scale = 1,
    y = 0,
    withShadow = false,
    straw = true,
    night = false,
    pick = null,
  } = {},
) {
  const C = RANK_PALETTE;
  const tc = normTeamColor(teamColor ?? color);
  const s = Math.max(0.4, Math.min(2.5, Number(scale) || 1));
  const baseY = Number.isFinite(Number(y)) ? Number(y) : 0;
  const { emit, pshade } = makePropEmitter(b, cx, cz, ry, pick, baseY);

  if (withShadow) pshade(0, 0, 0.24 * s, 0.24 * s, 0.012);
  emit("cyl", "glass", "#E8F7FF", 0, 0.105 * s, 0, 0.15 * s, 0.21 * s, 0.15 * s);
  emit("cyl", "plush", tc.body, 0, 0.085 * s, 0, 0.125 * s, 0.16 * s, 0.125 * s);
  emit("cyl", "plush", tc.sub, 0, 0.095 * s, 0, 0.156 * s, 0.08 * s, 0.156 * s);
  emit("star", night ? "glow" : "plush", tc.trim, 0, 0.095 * s, 0.082 * s, 0.075 * s, 0.075 * s, 0.025 * s);
  emit("dome", "glass", C.white, 0, 0.21 * s, 0, 0.16 * s, 0.085 * s, 0.16 * s);
  emit("ring", "plush", tc.trim, 0, 0.205 * s, 0, 0.15 * s, 0.15 * s, 0.08 * s, 0, Math.PI / 2);
  if (straw) {
    emit("cyl", "plush", tc.trim, 0.028 * s, 0.275 * s, 0, 0.024 * s, 0.15 * s, 0.024 * s, 0, 0, -0.22);
  }
  return true;
}

/**
 * 선수 5명이 둘러앉는 회식 테이블 + 방석 5석 + 음식 3단계(150/250/400G) 3D 모델.
 */
export function drawTeamFeastTable(
  b,
  cx,
  cz,
  ry = 0,
  {
    tier = 1,
    teamColor = null,
    color = null,
    night = false,
    y = 0,
    pick = null,
  } = {},
) {
  const C = RANK_PALETTE;
  const lv = Math.max(1, Math.min(3, Math.floor(Number(tier) || 1)));
  const tc = normTeamColor(teamColor ?? color);
  const baseY = Number.isFinite(Number(y)) ? Number(y) : 0;
  const { emit, pbox, pshade, wx, wz } = makePropEmitter(b, cx, cz, ry, pick, baseY);

  // 1) 접지 그림자 + 팀 컬러 넓적 러그(5개 방석 전부 여유 있게 포함) + 선수 5인 방석
  pshade(0, 0, 4.05, 3.35);
  emit("disc", "plush", tc.body, 0, 0.014, 0, 3.86, 0.024, 3.2);
  emit("disc", "plush", C.cream, 0, 0.024, 0, 3.56, 0.026, 2.94);

  for (const seat of FEAST_SEAT_OFFSETS) {
    emit("disc", "plush", tc.body, seat.x, 0.058, seat.z, 0.62, 0.1, 0.62);
    emit("disc", "plush", C.cream, seat.x, 0.105, seat.z, 0.46, 0.036, 0.46);
    emit("ball", "plush", tc.sub, seat.x + 0.24, 0.06, seat.z, 0.075, 0.075, 0.075);
  }

  // 2) 낮은 원목 교자상(상판 y=0.50 -> 착석 캐릭터 bodyY=0.44와 높이 일치) + 팀 컬러 러너 천
  for (const lx of [-0.94, 0.94]) for (const lz of [-0.46, 0.46]) {
    emit("cyl", "std", C.woodDeep, lx, 0.22, lz, 0.12, 0.44, 0.12);
  }
  pbox(C.woodWarm, 0, 0, 2.26, 0.08, 1.18, 0.42, 0, "std");
  pbox(tc.sub, 0, 0, 0.78, 0.016, 1.24, 0.495, 0, "plush");
  pbox(tc.body, 0, 0, 0.68, 0.018, 1.2, 0.498, 0, "plush");
  pbox(tc.trim, 0, 0, 0.2, 0.02, 1.18, 0.5, 0, "plush");

  // 3) 자리마다 팀 컬러 응원 컵 5잔 배치 (y = 0.50)
  for (const [cxK, czK] of [
    [-0.86, -0.38], [-0.14, -0.44], [0.86, -0.38],
    [-0.66, 0.4], [0.66, 0.4],
  ]) {
    drawTeamCup(b, wx(cxK, czK), wz(cxK, czK), ry, {
      teamColor: tc, scale: 0.85, y: baseY + 0.5, night, pick, withShadow: false,
    });
  }

  // 4) 음식 단계별 차림 (tier 1: 치킨·피자 / tier 2: 고기 불판 / tier 3: 우승 한 상 가득)
  if (lv === 1) {
    // 150G: 콤비네이션 피자 + 프라이드 치킨 버킷 + 치킨무 볼
    emit("disc", "plush", C.woodWarm, -0.46, 0.518, 0.02, 0.64, 0.03, 0.64);
    emit("disc", "plush", "#DFB88C", -0.46, 0.538, 0.02, 0.56, 0.03, 0.56);
    emit("disc", "plush", C.butter, -0.46, 0.556, 0.02, 0.48, 0.025, 0.48);
    for (const [px, pz, pcol] of [
      [-0.56, -0.06, "#DF7B6E"], [-0.36, -0.04, "#DF7B6E"],
      [-0.46, 0.14, "#DF7B6E"], [-0.46, 0.02, C.leafDeep],
    ]) {
      emit("disc", "plush", pcol, px, 0.57, pz, 0.09, 0.015, 0.09);
    }

    emit("cyl", "plush", C.pinkDeep, 0.48, 0.61, 0, 0.32, 0.22, 0.32);
    emit("cyl", "plush", C.cream, 0.48, 0.61, 0, 0.33, 0.07, 0.33);
    for (const [dx, dy, dz] of [
      [0.42, 0.74, -0.04], [0.54, 0.75, 0.04], [0.48, 0.78, 0.02],
    ]) {
      emit("ball", "plush", "#E6AF65", dx, dy, dz, 0.13, 0.1, 0.13);
      emit("pill", "plush", C.cream, dx + 0.04, dy + 0.05, dz, 0.038, 0.08, 0.038, 0, 0, -0.5);
    }
    emit("cyl", "std", C.white, 0.04, 0.55, 0.14, 0.22, 0.08, 0.22);
    emit("box", "plush", "#FFFDF8", 0.04, 0.59, 0.14, 0.07, 0.05, 0.07);
    return true;
  }

  if (lv === 2) {
    // 250G: 중앙 고기 불판(발광 숯불 위로 석쇠 그릴 바가 보여 불빛이 비침) + 쌈 채소 바구니 + 김치·반찬·밥
    emit("cyl", "std", C.plum, 0, 0.56, 0.02, 0.68, 0.12, 0.68);
    emit("disc", "glow", "#F28B6B", 0, 0.625, 0.02, 0.52, 0.02, 0.52);
    emit("ring", "std", C.plum, 0, 0.642, 0.02, 0.62, 0.62, 0.45, 0, Math.PI / 2);
    for (const gz of [-0.15, -0.05, 0.05, 0.15]) {
      emit("box", "std", C.plum, 0, 0.648, 0.02 + gz, 0.52, 0.016, 0.022);
    }
    for (const [mx, mz, col] of [
      [-0.12, -0.06, "#D88573"], [0.1, -0.08, "#C97565"],
      [-0.08, 0.12, "#E4A088"], [0.12, 0.1, "#D88573"],
    ]) {
      emit("box", "plush", col, mx, 0.675, mz, 0.16, 0.035, 0.12, 0.2);
    }
    for (const [sx, sy, sz] of [[-0.08, 0.84, 0], [0.06, 0.9, 0.04], [0, 0.96, -0.04]]) {
      emit("ball", "glass", "#FFFDF8", sx, sy, sz, 0.09, 0.09, 0.09);
    }

    // 쌈 채소 바구니 & 김치 접시 & 밥그릇
    emit("cyl", "plush", C.woodWarm, -0.68, 0.56, 0.02, 0.34, 0.12, 0.34);
    emit("bush", "plush", C.leaf, -0.68, 0.65, 0.02, 0.3, 0.16, 0.28);
    emit("disc", "plush", C.white, -0.48, 0.52, -0.32, 0.22, 0.035, 0.22);
    emit("ball", "plush", "#E27C74", -0.48, 0.55, -0.32, 0.13, 0.07, 0.13);

    emit("disc", "plush", C.white, 0.66, 0.52, 0.02, 0.34, 0.035, 0.26);
    for (const mx of [0.6, 0.72]) emit("box", "plush", "#DF8E7E", mx, 0.55, 0.02, 0.1, 0.03, 0.16);
    emit("cyl", "std", C.white, 0.56, 0.55, -0.3, 0.18, 0.09, 0.18);
    emit("dome", "plush", "#FFFDF8", 0.56, 0.59, -0.3, 0.15, 0.08, 0.15);
    return true;
  }

  // lv === 3 (400G): 한 상 가득 만찬 — 화로 불판(숯불+석쇠) + 모둠 회/스테이크 배 + 치킨 플래터 + 2단 우승 케이크 + 미니 트로피
  emit("cyl", "std", C.plum, -0.14, 0.56, 0.08, 0.6, 0.12, 0.6);
  emit("disc", "glow", "#F28B6B", -0.14, 0.625, 0.08, 0.46, 0.02, 0.46);
  emit("ring", "std", C.plum, -0.14, 0.642, 0.08, 0.55, 0.55, 0.4, 0, Math.PI / 2);
  for (const gz of [-0.12, -0.03, 0.06, 0.15]) {
    emit("box", "std", C.plum, -0.14, 0.648, 0.08 + gz, 0.46, 0.016, 0.02);
  }
  for (const [mx, mz] of [[-0.22, 0.02], [-0.06, 0.14]]) {
    emit("box", "plush", "#D88573", mx, 0.675, mz, 0.15, 0.035, 0.11, 0.3);
  }
  for (const [sx, sy, sz] of [[-0.2, 0.84, 0.06], [-0.08, 0.91, 0.1]]) {
    emit("ball", "glass", "#FFFDF8", sx, sy, sz, 0.085, 0.085, 0.085);
  }

  // 모둠 회/스테이크 보트(좌측)
  pbox(C.woodDeep, -0.78, -0.1, 0.46, 0.08, 0.28, 0.5, 0.18, "std");
  for (const [fx, fcol] of [[-0.86, "#F4A9A0"], [-0.76, "#FFFDF8"], [-0.66, "#F28B6B"]]) {
    emit("box", "plush", fcol, fx, 0.6, -0.1, 0.08, 0.045, 0.16, 0.18);
  }

  // 우측 치킨 플래터 + 반찬 2종 + 쌈 바구니
  emit("disc", "plush", C.white, 0.62, 0.52, 0.16, 0.42, 0.035, 0.34);
  for (const [cxP, czP] of [[0.54, 0.14], [0.7, 0.18]]) {
    emit("ball", "plush", "#E6AF65", cxP, 0.58, czP, 0.14, 0.1, 0.14);
  }
  emit("cyl", "plush", C.woodWarm, -0.7, 0.55, 0.26, 0.26, 0.1, 0.26);
  emit("bush", "plush", C.leaf, -0.7, 0.62, 0.26, 0.24, 0.13, 0.22);

  // 우승 축하 2단 케이크 + 빛나는 촛불 3개 + 미니 우승 트로피
  emit("disc", "plush", C.cream, 0.38, 0.58, -0.18, 0.44, 0.14, 0.44);
  emit("disc", "plush", tc.body, 0.38, 0.69, -0.18, 0.3, 0.12, 0.3);
  for (const cxC of [0.3, 0.38, 0.46]) {
    emit("cyl", "plush", C.white, cxC, 0.79, -0.18, 0.025, 0.09, 0.025);
    emit("ball", "glow", C.butter, cxC, 0.86, -0.18, 0.045, 0.06, 0.045);
  }
  emit("cyl", "std", C.gold, 0.84, 0.58, -0.18, 0.1, 0.14, 0.1);
  emit("ball", "plush", C.gold, 0.84, 0.69, -0.18, 0.14, 0.12, 0.14);
  emit("star", "glow", C.butter, 0.84, 0.81, -0.18, 0.12, 0.12, 0.05);
  return true;
}



