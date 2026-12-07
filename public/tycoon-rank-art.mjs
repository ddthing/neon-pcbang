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
    desc: "크로마키 벽면·흡음 폼·듀얼 모니터·링라이트가 갖춰진 4석 개인 방송 스튜디오",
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
    desc: "5대5 마주보기 무대·대형 중계 스크린 아치·우승 트로피 단상이 있는 10석 경기장",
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
