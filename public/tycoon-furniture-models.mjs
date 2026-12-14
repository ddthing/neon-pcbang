// 기본 가구 3D 모델 (품질 업그레이드판). 웹 제미나이가 docs/gemini/furniture-brief.md 규칙으로 만들고
// 작업대(scripts/workbench)에서 사용자가 확인한 모델이다. 렌더러 furnitureModel()이 여기 있는 id를 먼저 그린다.
// 시그니처: (b, cx, cz, w, d, M, P, K, season) — b.add로만 그리고, K = 렌더러 FURNITURE_KIT(PALETTE·boxAt·softShadow·plant).
// 1차(2026-12-08): 바닥 깔개·장식 10종 · 2차: 손님 가구 9종 · 3차: 설비 9종 · 4차: PC 자리 · 5차: 매점 주방 · 6차: 매점 먹자리 · 7차: 공사 소품·3층 라운지 · 8차: 등급 가구(골목·동네) · 9차: 등급 가구(명소·지역 대표) · 10차: 등급 가구(전국구) · 11차: 기념 액자·이야기 선물 · 12차: 잠긴 구역 소품·길가 · 19차(12-14): 시상식 트로피 · 21차(12-14): PC방다운 가구 6종 · 18차(12-11): 소파·안마의자·자판기·파티션·먹자리 테이블·라운지 소파 부품 디테일(손잡이·다리·테두리·단추).

/**
 * 가로수 계절 색 (렌더러가 o.season 으로 넘긴다, 계절은 1주마다 바뀜). c = [아래 큰 수관, 위 수관, 왼쪽 작은 수관, 꼭대기 수관].
 * 제미나이 outdoor-season-round-1 색표 (원본 docs/gemini/outdoor-season-round-1-answer.js). 여름 = 예전 색 그대로.
 * 가을은 seed 로 살구·은행·다홍 3갈래, 겨울은 상록 위에 크림 화이트 눈 모자.
 */
function streetTreeColors(season, seed, K) {
  if (season === "spring") return { trunk: "#B88D74", soil: "#D4BEA6", c: ["#EFA9BE", "#F7CAD6", "#A8D5B9", "#FBE2E9"] };
  if (season === "autumn") {
    const v = Math.abs(Math.floor(seed * 7)) % 3;
    const main = v === 0 ? "#E9906F" : v === 1 ? "#DFAC62" : "#D98A6C";
    const top = v === 0 ? "#F2B27A" : v === 1 ? "#EBC878" : "#EBC36A";
    const sub = v === 1 ? "#E9906F" : "#EBC36A";
    return { trunk: "#AE8468", soil: "#D1B696", c: [main, top, sub, top] };
  }
  if (season === "winter") return { trunk: "#A48370", soil: "#E9EEF2", c: ["#8DA8A4", "#F6F7F4", "#E9EEF2", "#F6F7F4"] };
  return { trunk: "#C2997A", soil: "#D4BEA6", c: [K.PALETTE.leafDeep, K.PALETTE.leaf, "#9AD0B2", "#BDE3C8"] };
}

export const FURNITURE_MODELS = {
  bear_rug(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.92, d * 0.9);
    // 밑단 진한 테두리 + 메인 푹신한 얼굴 판
    b.add("disc", P, "#B58463", cx, 0.015, cz, w * 0.82, 0.025, d * 0.76);
    b.add("disc", P, "#D6AA88", cx, 0.03, cz, w * 0.76, 0.03, d * 0.7);
    // 둥근 귀 + 분홍 귓속
    for (let s = -1; s <= 1; s += 2) {
      b.add("disc", P, "#C49370", cx + s * w * 0.29, 0.024, cz - d * 0.3, 0.5, 0.03, 0.5);
      b.add("disc", P, "#F4C8D4", cx + s * w * 0.29, 0.04, cz - d * 0.3, 0.3, 0.022, 0.3);
    }
    // 볼록한 주둥이 + 코
    b.add("dome", P, "#FAF0E2", cx, 0.034, cz + d * 0.1, 0.6, 0.075, 0.44);
    b.add("dome", P, "#5E464C", cx, 0.075, cz + d * 0.03, 0.18, 0.045, 0.13);
    // 단추 눈 + 분홍 볼터치
    for (let s = -1; s <= 1; s += 2) {
      b.add("dome", M, "#4A3A48", cx + s * 0.24, 0.042, cz - 0.1, 0.1, 0.038, 0.1);
      b.add("disc", P, "#F4B5C8", cx + s * 0.39, 0.046, cz + 0.04, 0.2, 0.014, 0.14);
    }
    // 아래 양옆 곰 발바닥 장식 + 크림 패드
    for (let s = -1; s <= 1; s += 2) {
      b.add("disc", P, "#C49370", cx + s * 0.52, 0.022, cz + 0.36, 0.34, 0.028, 0.28);
      b.add("disc", P, "#FAF0E2", cx + s * 0.52, 0.038, cz + 0.36, 0.18, 0.018, 0.14);
    }
    // 왼쪽 귀 리본 포인트
    const rx = cx - w * 0.29 + 0.12;
    const rz = cz - d * 0.3 + 0.15;
    b.add("pill", P, "#F4A8BC", rx - 0.09, 0.06, rz, 0.12, 0.16, 0.08, 0.35, 0, Math.PI / 2);
    b.add("pill", P, "#F4A8BC", rx + 0.09, 0.06, rz, 0.12, 0.16, 0.08, -0.35, 0, Math.PI / 2);
    b.add("ball", P, "#FFE082", rx, 0.065, rz, 0.09, 0.07, 0.09);
  },

  heart_rug(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.88);
    // 3단 겹침 하트 러그
    b.add("heart", P, "#E292AE", cx, 0.015, cz, w * 0.86, d * 0.82, 0.025, 0, -Math.PI / 2, 0);
    b.add("heart", P, "#F7C2D5", cx, 0.03, cz, w * 0.78, d * 0.74, 0.03, 0, -Math.PI / 2, 0);
    b.add("heart", P, "#FDE8F0", cx, 0.046, cz - 0.02, w * 0.52, d * 0.5, 0.022, 0, -Math.PI / 2, 0);
    b.add("heart", P, K.PALETTE.butter, cx, 0.058, cz - 0.02, 0.38, 0.36, 0.018, 0, -Math.PI / 2, 0);
    // 가장자리 크림 레이스 프릴
    const frills = [
      [-0.56, -0.44], [-0.26, -0.58], [0.26, -0.58], [0.56, -0.44],
      [-0.64, -0.08], [0.64, -0.08], [-0.42, 0.34], [0.0, 0.66],
    ];
    for (let i = 0; i < frills.length; i++) {
      b.add("dome", P, K.PALETTE.white, cx + frills[i][0], 0.02, cz + frills[i][1], 0.16, 0.045, 0.16);
    }
    // 우측 하단 푹신한 라벤더 방석 소품
    const px = cx + 0.44;
    const pz = cz + 0.28;
    b.add("dome", P, K.PALETTE.lavender, px, 0.036, pz, 0.44, 0.16, 0.44);
    b.add("ring", P, K.PALETTE.white, px, 0.056, pz, 0.44, 0.44, 0.3, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.butter, px, 0.19, pz, 0.08, 0.05, 0.08);
    // 왼쪽 폼폼 장식 2개
    b.add("ball", P, "#F4A8BC", cx - 0.56, 0.065, cz + 0.22, 0.11, 0.09, 0.11);
    b.add("ball", P, K.PALETTE.white, cx - 0.46, 0.06, cz + 0.32, 0.09, 0.08, 0.09);
  },

  star_rug(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    // 3단 별 러그 + 중앙 메달리온
    b.add("star", P, "#E6B85C", cx, 0.015, cz, w * 0.88, d * 0.88, 0.025, 0, -Math.PI / 2, 0);
    b.add("star", P, K.PALETTE.butter, cx, 0.03, cz, w * 0.8, d * 0.8, 0.03, 0, -Math.PI / 2, 0);
    b.add("star", P, "#FFF4C8", cx, 0.045, cz, w * 0.52, d * 0.52, 0.022, 0, -Math.PI / 2, 0);
    b.add("disc", P, K.PALETTE.lavender, cx, 0.056, cz, 0.38, 0.02, 0.38);
    b.add("star", P, K.PALETTE.white, cx, 0.068, cz, 0.24, 0.24, 0.018, 0, -Math.PI / 2, 0);
    // 5개 별 꼭짓점 파스텔 폼폼 + 안쪽 스티치 점
    const pomCols = [K.PALETTE.pink, K.PALETTE.sky, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.white];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      b.add("ball", P, pomCols[i], cx + Math.cos(a) * 0.74, 0.055, cz + Math.sin(a) * 0.74, 0.12, 0.09, 0.12);
      const a2 = a + Math.PI / 5;
      b.add("disc", P, pomCols[(i + 2) % 5], cx + Math.cos(a2) * 0.42, 0.058, cz + Math.sin(a2) * 0.42, 0.09, 0.014, 0.09);
    }
    // 우측 상단 초승달 쿠션 + 작은 별 참
    b.add("arch", P, K.PALETTE.sky, cx + 0.42, 0.085, cz - 0.32, 0.38, 0.38, 0.52, 0.55, Math.PI / 2, 0);
    b.add("star", P, "#F7D478", cx + 0.54, 0.08, cz - 0.2, 0.15, 0.15, 0.04, 0.2, -Math.PI / 2, 0);
  },

  paw_trail(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.88, d * 0.88);
    // 둥근 우븐 코스터 바닥 타일
    b.add("disc", P, "#DFC3A8", cx, 0.012, cz, 0.86, 0.022, 0.86);
    b.add("disc", P, "#FAF1E6", cx, 0.025, cz, 0.78, 0.022, 0.78);
    // 볼록한 3엽 손바닥 젤리 + 하이라이트
    b.add("dome", P, "#F2B5BA", cx, 0.032, cz + 0.08, 0.36, 0.06, 0.28);
    b.add("dome", P, "#F2B5BA", cx - 0.11, 0.032, cz + 0.14, 0.2, 0.054, 0.18);
    b.add("dome", P, "#F2B5BA", cx + 0.11, 0.032, cz + 0.14, 0.2, 0.054, 0.18);
    b.add("disc", P, "#FAD4D8", cx, 0.064, cz + 0.09, 0.18, 0.012, 0.12);
    // 아치형 발가락 젤리 4개 + 하이라이트
    const toes = [
      [-0.24, -0.07], [-0.09, -0.19], [0.09, -0.19], [0.24, -0.07],
    ];
    for (let i = 0; i < toes.length; i++) {
      b.add("dome", P, "#F2B5BA", cx + toes[i][0], 0.032, cz + toes[i][1], 0.14, 0.05, 0.16);
      b.add("disc", P, "#FAD4D8", cx + toes[i][0], 0.058, cz + toes[i][1] - 0.01, 0.07, 0.01, 0.08);
    }
    // 타일 테두리 4방향 스티치 포인트
    const dots = [[0, -0.34], [0, 0.34], [-0.34, 0], [0.34, 0]];
    for (let i = 0; i < 4; i++) {
      b.add("disc", P, i % 2 === 0 ? K.PALETTE.butter : K.PALETTE.mint, cx + dots[i][0], 0.038, cz + dots[i][1], 0.07, 0.012, 0.07);
    }
  },

  red_carpet(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.94, d * 0.94);
    // 3단 벨벳 카펫 + 골드 브레이드 테두리
    b.add("box", P, "#B85A6E", cx, 0.015, cz, w * 0.9, 0.03, d * 0.86);
    b.add("box", M, "#F2C96B", cx, 0.028, cz, w * 0.8, 0.024, d * 0.76);
    b.add("box", P, "#DC7B8E", cx, 0.038, cz, w * 0.72, 0.024, d * 0.68);
    // 중앙 VIP 골드 메달리온 + 별 문장
    b.add("disc", M, K.PALETTE.butter, cx, 0.052, cz, 0.56, 0.016, 0.56);
    b.add("disc", P, "#C76378", cx, 0.058, cz, 0.42, 0.016, 0.42);
    b.add("star", M, "#FFF0B8", cx, 0.068, cz, 0.3, 0.3, 0.018, 0, -Math.PI / 2, 0);
    // 앞뒤 골드 술(프린지) 띠
    b.add("box", P, "#F2C96B", cx, 0.016, cz - d * 0.45, w * 0.86, 0.022, 0.05);
    b.add("box", P, "#F2C96B", cx, 0.016, cz + d * 0.45, w * 0.86, 0.022, 0.05);
    // 양쪽 세로 골드 라인
    b.add("box", M, K.PALETTE.butter, cx - w * 0.31, 0.05, cz, 0.03, 0.016, d * 0.54);
    b.add("box", M, K.PALETTE.butter, cx + w * 0.31, 0.05, cz, 0.03, 0.016, d * 0.54);
    // 4모서리 골드 장식 스터드 + 진주 중앙
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("disc", M, K.PALETTE.butter, cx + sx * w * 0.35, 0.044, cz + sz * d * 0.31, 0.16, 0.022, 0.16);
        b.add("dome", M, K.PALETTE.white, cx + sx * w * 0.35, 0.055, cz + sz * d * 0.31, 0.07, 0.026, 0.07);
      }
    }
  },

  garland_set(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.92, d * 0.72);
    const halfX = w / 2 - 0.2;
    // 좌우 원목 스탠드 기둥 (2단 받침 + 골드 링 + 상단 둥근 장식 + 고리)
    for (let s = -1; s <= 1; s += 2) {
      const px = cx + s * halfX;
      b.add("disc", M, "#B88A65", px, 0.035, cz, 0.28, 0.07, 0.28);
      b.add("disc", M, K.PALETTE.woodWarm, px, 0.09, cz, 0.2, 0.05, 0.2);
      b.add("cyl", M, K.PALETTE.woodDeep, px, 0.94, cz, 0.075, 1.72, 0.075);
      b.add("ring", M, K.PALETTE.butter, px, 1.68, cz, 0.13, 0.13, 0.16, 0, Math.PI / 2, 0);
      b.add("ball", M, K.PALETTE.woodWarm, px, 1.84, cz, 0.14, 0.14, 0.14);
      b.add("pill", M, K.PALETTE.butter, px - s * 0.06, 1.72, cz, 0.04, 0.12, 0.04, 0, 0, Math.PI / 2);
    }
    // 늘어진 전선 줄 (6분절)
    const span = halfX * 2 - 0.08;
    const x0 = cx - span / 2;
    for (let i = 0; i < 6; i++) {
      const t1 = i / 6;
      const t2 = (i + 1) / 6;
      const x1 = x0 + span * t1;
      const x2 = x0 + span * t2;
      const y1 = 1.72 - Math.sin(t1 * Math.PI) * 0.28;
      const y2 = 1.72 - Math.sin(t2 * Math.PI) * 0.28;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      b.add("pill", M, K.PALETTE.plum, (x1 + x2) / 2, (y1 + y2) / 2, cz, 0.028, span / 6 + 0.03, 0.028, 0, 0, ang - Math.PI / 2);
    }
    // 파스텔 삼각 가랜드 깃발 7장
    const flagCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.sky, K.PALETTE.peach, K.PALETTE.pink];
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const fx = x0 + span * t;
      const fy = 1.62 - Math.sin(t * Math.PI) * 0.28;
      b.add("cone", P, flagCols[i], fx, fy, cz - 0.02, 0.19, 0.22, 0.04, 0, Math.PI, 0);
    }
    // 앞쪽 아치 꼬마전구 7개 + 소켓 캡
    const bulbCols = ["#FFF3C4", "#FFD1E2", "#C9F2E4", "#FFE699"];
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const bx = x0 + span * t;
      const by = 1.5 - Math.sin(t * Math.PI) * 0.3;
      b.add("cyl", M, K.PALETTE.plum, bx, by + 0.065, cz + 0.05, 0.045, 0.04, 0.045);
      b.add("ball", G, bulbCols[i % 4], bx, by, cz + 0.05, 0.11, 0.11, 0.11);
    }
    // 기둥 밑단 미니 소품 (좌: 원목 바구니, 우: 미니 화분)
    b.add("cyl", M, K.PALETTE.woodWarm, cx - halfX + 0.18, 0.11, cz + 0.12, 0.22, 0.22, 0.22);
    b.add("disc", P, K.PALETTE.cream, cx - halfX + 0.18, 0.22, cz + 0.12, 0.2, 0.04, 0.2);
    b.add("cyl", M, K.PALETTE.pink, cx + halfX - 0.18, 0.09, cz + 0.12, 0.18, 0.18, 0.18);
    b.add("bush", P, K.PALETTE.leaf, cx + halfX - 0.18, 0.23, cz + 0.12, 0.22, 0.18, 0.22);
  },

  plant_pot(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.86, d * 0.92);
    // 1x2 원목 플랜트 트레이 받침대 (발 4개 + 프레임 + 안쪽 판)
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#B88A65", cx + sx * 0.28, 0.035, cz + sz * 0.68, 0.09, 0.07, 0.09);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.095, cz, 0.74, 0.055, 1.62);
    b.add("box", M, "#D4AD8A", cx, 0.128, cz, 0.64, 0.02, 1.52);

    // 메인 몬스테라 도자기 화분 (뒤쪽 중심)
    const mz = cz - 0.24;
    b.add("cyl", M, "#E4B293", cx, 0.28, mz, 0.44, 0.3, 0.44);
    b.add("cyl", M, "#F2C9AE", cx, 0.46, mz, 0.52, 0.22, 0.52);
    b.add("ring", M, K.PALETTE.white, cx, 0.56, mz, 0.54, 0.54, 0.45, 0, Math.PI / 2, 0);
    b.add("disc", M, "#5E4A46", cx, 0.55, mz, 0.46, 0.03, 0.46);
    // 흙 위 조약돌 3개
    b.add("ball", M, "#D9D2CA", cx - 0.1, 0.57, mz + 0.08, 0.08, 0.04, 0.07);
    b.add("ball", M, "#C7BEB6", cx + 0.11, 0.57, mz + 0.06, 0.07, 0.04, 0.06);
    b.add("ball", M, "#E6DFD7", cx + 0.02, 0.57, mz - 0.1, 0.09, 0.04, 0.07);

    // 몬스테라 줄기 6개 + 넓은 하트형 잎 6장
    const leaves = [
      [0.0, 0.24, 0.94, 0.36, 0.34, 0.0, 0.95, "#85BE9E"],
      [-0.22, 0.12, 0.88, 0.34, 0.32, -1.1, 0.9, "#6EA888"],
      [0.22, 0.12, 0.9, 0.34, 0.32, 1.1, 0.9, "#A8D5B9"],
      [-0.2, -0.2, 0.98, 0.35, 0.33, -2.3, 0.85, "#85BE9E"],
      [0.2, -0.2, 1.0, 0.35, 0.33, 2.3, 0.85, "#6EA888"],
      [0.0, -0.1, 1.1, 0.38, 0.36, 0.15, 1.25, "#A8D5B9"],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      const lx = cx + lf[0];
      const lz = mz + lf[1];
      const ly = lf[2];
      b.add("pill", M, "#6AA684", (cx + lx) * 0.5, (0.56 + ly) * 0.5, (mz + lz) * 0.5, 0.04, ly - 0.5, 0.04, lf[5], 0.35, 0);
      b.add("heart", P, lf[7], lx, ly, lz, lf[3], lf[4], 0.04, lf[5], -lf[6], 0);
    }
    // 안쪽 새순 잎 3장
    b.add("heart", P, "#BCE3C9", cx - 0.09, 0.8, mz + 0.05, 0.2, 0.2, 0.03, -0.6, -1.1, 0);
    b.add("heart", P, "#BCE3C9", cx + 0.1, 0.84, mz - 0.04, 0.2, 0.2, 0.03, 0.9, -1.1, 0);
    b.add("heart", P, "#C8EBCE", cx, 0.92, mz + 0.04, 0.18, 0.18, 0.03, 0.0, -1.2, 0);

    // 화분 관리 팻말
    b.add("cyl", M, K.PALETTE.woodWarm, cx + 0.15, 0.65, mz + 0.14, 0.02, 0.2, 0.02);
    b.add("box", M, K.PALETTE.white, cx + 0.15, 0.74, mz + 0.14, 0.1, 0.07, 0.02, -0.3);

    // 앞쪽 좌측: 미니 민트 다육이 화분
    const sx = cx - 0.13;
    const sz = cz + 0.48;
    b.add("cyl", M, K.PALETTE.mint, sx, 0.24, sz, 0.24, 0.2, 0.24);
    b.add("disc", M, K.PALETTE.white, sx, 0.34, sz, 0.26, 0.03, 0.26);
    b.add("disc", M, "#5E4A46", sx, 0.355, sz, 0.2, 0.02, 0.2);
    b.add("bush", P, K.PALETTE.leafDeep, sx, 0.42, sz, 0.22, 0.14, 0.22);
    b.add("dome", P, "#C2E8D0", sx, 0.44, sz, 0.14, 0.09, 0.14);
    b.add("ball", P, K.PALETTE.pink, sx + 0.03, 0.51, sz + 0.02, 0.06, 0.05, 0.06);

    // 앞쪽 우측: 버터색 미니 물뿌리개
    const wx = cx + 0.16;
    const wz = cz + 0.56;
    b.add("cyl", M, K.PALETTE.butter, wx, 0.23, wz, 0.18, 0.18, 0.18);
    b.add("disc", M, "#FFE8A3", wx, 0.32, wz, 0.16, 0.02, 0.16);
    b.add("pill", M, K.PALETTE.butter, wx - 0.11, 0.26, wz - 0.05, 0.04, 0.18, 0.04, 0.4, 0, 0.95);
    b.add("cone", M, "#E6B85C", wx - 0.18, 0.31, wz - 0.08, 0.07, 0.06, 0.07, 0.4, 0, 0.95);
    b.add("band", M, "#E6B85C", wx + 0.08, 0.24, wz + 0.04, 0.14, 0.14, 0.14, 0.3, 0, -Math.PI / 2);
  },

  floor_lamp(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.85, d * 0.88);
    const lz = cz - 0.28;
    // 2단 원목 받침대 + 브라스 칼라
    b.add("disc", M, "#A97E5D", cx, 0.035, lz, 0.56, 0.07, 0.56);
    b.add("disc", M, K.PALETTE.woodDeep, cx, 0.085, lz, 0.42, 0.05, 0.42);
    b.add("cyl", M, "#F2C96B", cx, 0.14, lz, 0.14, 0.08, 0.14);
    // 바닥 풋스위치 + 전선
    b.add("pill", M, K.PALETTE.plum, cx + 0.22, 0.02, lz + 0.26, 0.03, 0.24, 0.03, -0.5, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.cream, cx + 0.28, 0.028, lz + 0.34, 0.13, 0.04, 0.13);
    b.add("dome", M, K.PALETTE.pink, cx + 0.28, 0.048, lz + 0.34, 0.07, 0.03, 0.07);
    // 기둥 (하단 원목 + 브라스 링 + 상단 브라스대)
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.62, lz, 0.065, 0.92, 0.065);
    b.add("disc", M, "#F2C96B", cx, 1.09, lz, 0.11, 0.04, 0.11);
    b.add("cyl", M, "#E6BE68", cx, 1.38, lz, 0.045, 0.58, 0.045);
    // 기둥 부착 미니 사이드 트레이 + 머그컵 + 책
    const ty = 0.72;
    const tz = lz + 0.16;
    b.add("disc", M, K.PALETTE.woodWarm, cx, ty, tz, 0.44, 0.04, 0.44);
    b.add("ring", M, K.PALETTE.woodDeep, cx, ty + 0.022, tz, 0.44, 0.44, 0.22, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.09, ty + 0.075, tz + 0.04, 0.1, 0.11, 0.1);
    b.add("band", M, K.PALETTE.pink, cx + 0.14, ty + 0.075, tz + 0.04, 0.07, 0.07, 0.07, 0, 0, -Math.PI / 2);
    b.add("disc", M, "#8C6258", cx + 0.09, ty + 0.125, tz + 0.04, 0.08, 0.015, 0.08);
    b.add("box", M, K.PALETTE.sky, cx - 0.08, ty + 0.036, tz + 0.02, 0.15, 0.03, 0.19, 0.25);
    b.add("box", M, K.PALETTE.white, cx - 0.08, ty + 0.053, tz + 0.02, 0.11, 0.008, 0.13, 0.25);
    // 상단 곡선 아치 목 + 패브릭 전등갓 + 달빛 전구
    b.add("arch", M, "#E6BE68", cx, 1.68, lz + 0.12, 0.26, 0.34, 0.22, Math.PI / 2, 0, 0);
    const sz = lz + 0.24;
    b.add("cone", P, "#F7DF9C", cx, 1.76, sz, 0.6, 0.38, 0.6);
    b.add("dome", M, "#E6BE68", cx, 1.94, sz, 0.12, 0.08, 0.12);
    b.add("ring", P, "#FFF5D6", cx, 1.58, sz, 0.6, 0.6, 0.22, 0, Math.PI / 2, 0);
    b.add("ball", G, "#FFF4C8", cx, 1.58, sz, 0.19, 0.19, 0.19);
    b.add("dome", GL, K.PALETTE.white, cx, 1.5, sz, 0.28, 0.14, 0.28, 0, Math.PI, 0);
    // 당김 스위치 별 참 + 상단 초승달 포인트
    b.add("cyl", M, "#E6BE68", cx + 0.12, 1.44, sz + 0.08, 0.014, 0.24, 0.014);
    b.add("star", G, "#FFE58F", cx + 0.12, 1.3, sz + 0.08, 0.11, 0.11, 0.035);
    b.add("arch", M, K.PALETTE.butter, cx - 0.16, 1.9, sz, 0.2, 0.2, 0.18, 0.2, 0, 0.7);
    b.add("ball", G, "#FFF8DC", cx - 0.14, 1.88, sz, 0.07, 0.07, 0.07);
    // 앞쪽 공간: 니트 원형 푸프 방석 + 미니 별 쿠션
    const pz = cz + 0.44;
    b.add("disc", P, "#B5A0D0", cx, 0.04, pz, 0.62, 0.08, 0.62);
    b.add("cyl", P, K.PALETTE.lavender, cx, 0.16, pz, 0.64, 0.2, 0.64);
    b.add("dome", P, "#D8C9EE", cx, 0.25, pz, 0.62, 0.12, 0.62);
    b.add("ring", P, K.PALETTE.cream, cx, 0.16, pz, 0.65, 0.65, 0.26, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.butter, cx, 0.365, pz, 0.08, 0.05, 0.08);
    b.add("star", P, K.PALETTE.butter, cx - 0.14, 0.4, pz - 0.12, 0.24, 0.24, 0.08, 0.35, -0.5, 0.2);
  },

  neon_sign(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.92, d * 0.72);
    // 2단 플럼 받침대 + 고무 발 4개 + 지지 기둥 2개
    b.add("box", M, K.PALETTE.ink, cx, 0.05, cz, w * 0.86, 0.1, 0.56);
    b.add("box", M, "#6E6182", cx, 0.13, cz, w * 0.78, 0.06, 0.46);
    for (let sx = -1; sx <= 1; sx += 2) {
      b.add("cyl6", M, K.PALETTE.plum, cx + sx * (w * 0.34), 0.32, cz, 0.1, 0.34, 0.1);
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("disc", M, K.PALETTE.ink, cx + sx * (w * 0.38), 0.015, cz + sz * 0.22, 0.12, 0.03, 0.12);
      }
    }
    // 우측 하단 전원 어댑터 + 초록 LED + 전선
    b.add("box", M, K.PALETTE.plum, cx + 0.54, 0.21, cz + 0.12, 0.2, 0.1, 0.14);
    b.add("ball", G, K.PALETTE.mint, cx + 0.6, 0.23, cz + 0.19, 0.038, 0.038, 0.038);
    b.add("pill", M, K.PALETTE.ink, cx + 0.4, 0.175, cz + 0.14, 0.028, 0.16, 0.028, 0.2, 0, Math.PI / 2);
    // 간판 본체 프레임 + 어두운 백보드 + 상단 챙(바이저) + 전면 유리
    b.add("box", M, K.PALETTE.plum, cx, 1.02, cz, w * 0.86, 1.12, 0.24);
    b.add("box", M, K.PALETTE.ink, cx, 1.02, cz + 0.11, w * 0.78, 0.98, 0.05);
    b.add("box", M, "#7A6B8F", cx, 1.6, cz + 0.04, w * 0.9, 0.07, 0.34);
    b.add("box", GL, K.PALETTE.sky, cx, 1.02, cz + 0.2, w * 0.78, 0.98, 0.02);
    // 상단 지붕 RGB 포인트 전구 4개
    const topCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky];
    for (let i = 0; i < 4; i++) {
      b.add("dome", G, topCols[i], cx - 0.54 + i * 0.36, 1.635, cz + 0.08, 0.12, 0.065, 0.12);
    }
    // 외곽 RGB 네온 튜브 테두리 4변
    const nz = cz + 0.16;
    b.add("pill", G, K.PALETTE.pink, cx, 1.46, nz, 0.05, w * 0.72, 0.05, 0, 0, Math.PI / 2);
    b.add("pill", G, K.PALETTE.mint, cx, 0.58, nz, 0.05, w * 0.72, 0.05, 0, 0, Math.PI / 2);
    b.add("pill", G, K.PALETTE.lavender, cx - w * 0.36, 1.02, nz, 0.05, 0.84, 0.05);
    b.add("pill", G, K.PALETTE.sky, cx + w * 0.36, 1.02, nz, 0.05, 0.84, 0.05);
    // 중앙 네온 아이콘 3종 (별 · 하트 · 링)
    b.add("star", G, "#F7D478", cx - 0.45, 1.18, nz, 0.3, 0.3, 0.045);
    b.add("heart", G, "#F4A8C4", cx, 1.18, nz, 0.32, 0.3, 0.045);
    b.add("ring", G, "#9CE2CF", cx + 0.45, 1.18, nz, 0.28, 0.28, 0.24);
    b.add("ball", G, K.PALETTE.sky, cx + 0.45, 1.18, nz, 0.08, 0.08, 0.08);
    // 하단 이퀄라이저 네온 바 5개
    const eqH = [0.18, 0.28, 0.22, 0.3, 0.16];
    const eqC = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky, K.PALETTE.lavender];
    for (let i = 0; i < 5; i++) {
      b.add("pill", G, eqC[i], cx - 0.44 + i * 0.22, 0.72 + eqH[i] * 0.5, nz, 0.06, eqH[i], 0.05);
    }
    // 4모서리 메탈 고정 클립
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sy = -1; sy <= 1; sy += 2) {
        b.add("box", M, "#8A7D9E", cx + sx * 0.64, 1.02 + sy * 0.38, cz + 0.145, 0.06, 0.06, 0.04);
      }
    }
  },

  season_prop(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const s = ((season || 0) % 4 + 4) % 4;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);

    if (s === 0) {
      // 봄: 벚꽃 분재 트리 + 봄등불 + 파스텔 작은 새
      b.add("disc", M, "#D9C3B0", cx, 0.04, cz, 0.58, 0.08, 0.58);
      b.add("cyl6", M, K.PALETTE.cream, cx, 0.26, cz, 0.54, 0.38, 0.54);
      b.add("ring", M, K.PALETTE.pink, cx, 0.43, cz, 0.56, 0.56, 0.36, 0, Math.PI / 2, 0);
      b.add("dome", P, K.PALETTE.leaf, cx, 0.44, cz, 0.48, 0.08, 0.48);
      // 굽은 분재 줄기와 가지
      b.add("pill", M, "#9E7358", cx - 0.02, 0.68, cz, 0.15, 0.48, 0.15, 0, 0, -0.18);
      b.add("pill", M, "#9E7358", cx + 0.11, 0.94, cz + 0.04, 0.1, 0.34, 0.1, 0.2, 0, -0.55);
      b.add("pill", M, "#9E7358", cx - 0.12, 0.96, cz - 0.04, 0.1, 0.32, 0.1, -0.2, 0, 0.5);
      // 3톤 벚꽃 구름 잎 7덩이
      const puffs = [
        [0, 1.36, 0, 0.42, 0.34, "#F7C6D6"],
        [-0.22, 1.18, 0.08, 0.34, 0.28, "#F4A8C0"],
        [0.22, 1.16, 0.1, 0.34, 0.28, "#FCE4EC"],
        [-0.16, 1.22, -0.18, 0.32, 0.26, "#F7C6D6"],
        [0.18, 1.24, -0.16, 0.32, 0.26, "#F4A8C0"],
        [0.02, 1.08, 0.2, 0.28, 0.22, "#FCE4EC"],
        [0.0, 1.48, -0.02, 0.26, 0.2, "#FCE4EC"],
      ];
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        b.add("bush", P, pf[5], cx + pf[0], pf[1], cz + pf[2], pf[3], pf[4], pf[3]);
      }
      // 매달린 미니 봄등불 2개
      for (let side = -1; side <= 1; side += 2) {
        const lx = cx + side * 0.24;
        const lz = cz + 0.16;
        b.add("cyl", M, K.PALETTE.woodDeep, lx, 1.0, lz, 0.05, 0.03, 0.05);
        b.add("pill", G, "#FFF2C2", lx, 0.92, lz, 0.1, 0.12, 0.1);
      }
      // 떨어진 꽃잎 4장
      const petals = [[-0.14, 0.14], [0.16, 0.1], [-0.08, -0.15], [0.06, 0.2]];
      for (let i = 0; i < 4; i++) {
        b.add("disc", P, "#F4B5C8", cx + petals[i][0], 0.5, cz + petals[i][1], 0.07, 0.012, 0.05, i * 0.8);
      }
      // 가지 위 파스텔 새
      b.add("ball", P, K.PALETTE.sky, cx - 0.18, 1.08, cz + 0.2, 0.12, 0.11, 0.12);
      b.add("dome", P, "#9BC8E6", cx - 0.23, 1.07, cz + 0.2, 0.08, 0.06, 0.09, 0, 0, 0.5);
      b.add("cone", M, K.PALETTE.butter, cx - 0.11, 1.08, cz + 0.23, 0.04, 0.06, 0.04, 0, 0, -Math.PI / 2);
    } else if (s === 1) {
      // 여름: 파스텔 해변 파라솔 + 미니 야자 화분 + 비치볼
      b.add("cyl", M, K.PALETTE.woodWarm, cx, 0.24, cz, 0.56, 0.48, 0.56);
      b.add("ring", M, K.PALETTE.woodDeep, cx, 0.46, cz, 0.58, 0.58, 0.36, 0, Math.PI / 2, 0);
      b.add("dome", P, "#F5E1BE", cx, 0.46, cz, 0.52, 0.09, 0.52);
      // 비스듬한 파스텔 파라솔 기둥 + 줄무늬 갓
      b.add("cyl", M, K.PALETTE.white, cx - 0.04, 0.94, cz - 0.02, 0.05, 0.96, 0.05, 0, 0, 0.12);
      b.add("cone", P, "#8FC9E6", cx - 0.1, 1.38, cz - 0.02, 0.78, 0.26, 0.78, 0, 0, 0.12);
      b.add("ball", M, K.PALETTE.butter, cx - 0.12, 1.53, cz - 0.02, 0.09, 0.09, 0.09);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        b.add("dome", P, i % 2 === 0 ? K.PALETTE.white : K.PALETTE.pink, cx - 0.1 + Math.cos(a) * 0.24, 1.25, cz - 0.02 + Math.sin(a) * 0.24, 0.26, 0.09, 0.26);
      }
      b.add("ball", G, "#FFF3C4", cx - 0.06, 1.2, cz + 0.04, 0.11, 0.11, 0.11);
      // 미니 야자잎 3장 + 코코넛 2개
      const palms = [[0.2, 0.06, 1.1], [0.12, -0.18, 2.4], [0.16, 0.2, 0.4]];
      for (let i = 0; i < 3; i++) {
        b.add("heart", P, K.PALETTE.leafDeep, cx + palms[i][0], 0.78, cz + palms[i][1], 0.32, 0.28, 0.035, palms[i][2], -1.0, 0);
      }
      b.add("ball", M, "#9E7358", cx + 0.1, 0.62, cz + 0.02, 0.11, 0.11, 0.11);
      b.add("ball", M, "#B58463", cx + 0.18, 0.6, cz - 0.04, 0.1, 0.1, 0.1);
      // 모래 위 비치볼 + 불가사리
      b.add("ball", P, K.PALETTE.pink, cx - 0.14, 0.59, cz + 0.14, 0.17, 0.17, 0.17);
      b.add("ring", P, K.PALETTE.butter, cx - 0.14, 0.59, cz + 0.14, 0.17, 0.17, 0.2, 0.4, 0.6, 0);
      b.add("star", P, "#F6A888", cx + 0.12, 0.54, cz + 0.18, 0.14, 0.14, 0.03, 0.3, -Math.PI / 2, 0);
    } else if (s === 2) {
      // 가을: 오크통 단풍나무 + 호박 + 가을 랜턴
      b.add("cyl", M, "#B58463", cx, 0.25, cz, 0.56, 0.5, 0.56);
      b.add("ring", M, "#E5B855", cx, 0.14, cz, 0.57, 0.57, 0.28, 0, Math.PI / 2, 0);
      b.add("ring", M, "#E5B855", cx, 0.4, cz, 0.57, 0.57, 0.28, 0, Math.PI / 2, 0);
      b.add("disc", M, "#5E4A46", cx, 0.49, cz, 0.48, 0.03, 0.48);
      // 단풍 줄기와 가지
      b.add("pill", M, "#8C624A", cx, 0.72, cz - 0.02, 0.15, 0.48, 0.15);
      b.add("pill", M, "#8C624A", cx - 0.11, 0.96, cz, 0.1, 0.3, 0.1, 0, 0, 0.48);
      b.add("pill", M, "#8C624A", cx + 0.12, 0.94, cz + 0.04, 0.1, 0.32, 0.1, 0, 0, -0.5);
      // 3톤 단풍 잎 7덩이
      const fallPuffs = [
        [0, 1.38, 0, 0.42, 0.34, "#E58D5C"],
        [-0.22, 1.2, 0.08, 0.34, 0.28, "#F2A679"],
        [0.22, 1.18, 0.08, 0.34, 0.28, K.PALETTE.butter],
        [-0.16, 1.24, -0.18, 0.32, 0.26, "#D97A4E"],
        [0.16, 1.24, -0.16, 0.32, 0.26, "#F2A679"],
        [0.0, 1.1, 0.2, 0.28, 0.22, K.PALETTE.butter],
        [0.0, 1.5, -0.02, 0.24, 0.18, "#F7D478"],
      ];
      for (let i = 0; i < fallPuffs.length; i++) {
        const fp = fallPuffs[i];
        b.add("bush", P, fp[5], cx + fp[0], fp[1], cz + fp[2], fp[3], fp[4], fp[3]);
      }
      // 오크통 위 통통한 호박
      const px = cx - 0.13;
      const pz = cz + 0.13;
      b.add("ball", P, "#EC965C", px, 0.58, pz, 0.2, 0.16, 0.18);
      b.add("ball", P, "#E08650", px - 0.04, 0.58, pz, 0.15, 0.16, 0.19);
      b.add("ball", P, "#F2A66E", px + 0.04, 0.58, pz, 0.15, 0.16, 0.19);
      b.add("pill", M, "#7A9E7E", px, 0.67, pz, 0.035, 0.08, 0.035, 0, 0, 0.2);
      // 매달린 가을 랜턴
      b.add("cyl6", G, "#FFE699", cx + 0.22, 0.9, cz + 0.14, 0.11, 0.14, 0.11);
      b.add("cone", M, K.PALETTE.plum, cx + 0.22, 1.0, cz + 0.14, 0.16, 0.08, 0.16);
      // 낙엽 4장
      const fallen = [[0.14, 0.14], [0.18, -0.08], [-0.16, -0.12], [0.04, 0.2]];
      for (let i = 0; i < 4; i++) {
        b.add("disc", P, i % 2 === 0 ? "#E58D5C" : K.PALETTE.butter, cx + fallen[i][0], 0.51, cz + fallen[i][1], 0.08, 0.012, 0.05, i * 0.9);
      }
    } else {
      // 겨울: 3단 파스텔 크리스마스 트리 + 별 꼭대기 + 선물상자
      b.add("cyl", M, "#E28A9B", cx, 0.22, cz, 0.54, 0.44, 0.54);
      b.add("ring", M, K.PALETTE.butter, cx, 0.36, cz, 0.56, 0.56, 0.3, 0, Math.PI / 2, 0);
      b.add("dome", P, K.PALETTE.white, cx, 0.43, cz, 0.52, 0.09, 0.52);
      // 3단 상록수 트리 + 눈 화환 링
      b.add("cone", P, "#7BB892", cx, 0.72, cz, 0.74, 0.54, 0.74);
      b.add("cone", P, "#8CC7A1", cx, 1.02, cz, 0.58, 0.46, 0.58);
      b.add("cone", P, "#9ED6B2", cx, 1.28, cz, 0.4, 0.38, 0.4);
      b.add("ring", P, K.PALETTE.white, cx, 0.78, cz, 0.52, 0.52, 0.22, 0, Math.PI / 2, 0);
      b.add("ring", P, K.PALETTE.white, cx, 1.06, cz, 0.38, 0.38, 0.2, 0, Math.PI / 2, 0);
      // 빛나는 별 꼭대기
      b.add("star", G, "#FFE582", cx, 1.54, cz, 0.22, 0.22, 0.06);
      // 빛나는 파스텔 오너먼트 6개
      const orn = [
        [0.24, 0.68, 0.16, K.PALETTE.pink],
        [-0.24, 0.7, 0.14, K.PALETTE.sky],
        [0.0, 0.66, -0.26, "#FFE582"],
        [0.18, 0.98, 0.12, "#FFE582"],
        [-0.16, 1.0, 0.14, K.PALETTE.pink],
        [0.02, 1.22, 0.14, K.PALETTE.sky],
      ];
      for (let i = 0; i < orn.length; i++) {
        b.add("ball", G, orn[i][3], cx + orn[i][0], orn[i][1], cz + orn[i][2], 0.09, 0.09, 0.09);
      }
      // 눈 위 미니 선물상자 2개
      b.add("box", M, K.PALETTE.pink, cx - 0.18, 0.53, cz + 0.2, 0.14, 0.12, 0.14, 0.25);
      b.add("box", M, K.PALETTE.white, cx - 0.18, 0.535, cz + 0.2, 0.146, 0.126, 0.035, 0.25);
      b.add("box", M, K.PALETTE.sky, cx + 0.18, 0.52, cz + 0.2, 0.12, 0.1, 0.12, -0.3);
      b.add("box", M, K.PALETTE.butter, cx + 0.18, 0.525, cz + 0.2, 0.126, 0.106, 0.032, -0.3);
    }
  },

  // ── 2차(2026-12-08): 손님 가구 9종 ──
  bookshelf(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.8, 1.75);
    // 뒤쪽 원목 만화 책장 본체
    const bz = cz - 0.38;
    b.add("box", M, "#B88A65", cx, 0.05, bz, 1.74, 0.1, 0.56);
    b.add("box", M, "#D4AD8A", cx, 0.82, bz - 0.24, 1.68, 1.44, 0.05);
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.82, 0.82, bz, 0.08, 1.46, 0.52);
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.82, 0.82, bz, 0.08, 1.46, 0.52);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.8, bz, 0.06, 1.38, 0.46);
    for (let r = 0; r < 4; r++) {
      b.add("box", M, K.PALETTE.woodWarm, cx, 0.12 + r * 0.46, bz, 1.72, 0.05, 0.52);
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 1.56, bz, 1.8, 0.05, 0.58);
    // 3단 선반 만화책 묶음 + 끝부분 기울어진 책
    const cols = ["#F4A7B9", K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.lavender, K.PALETTE.sky, K.PALETTE.peach];
    for (let row = 0; row < 3; row++) {
      const sy = 0.31 + row * 0.46;
      for (let i = 0; i < 4; i++) {
        const bx = cx - 0.6 + i * 0.4 + (i >= 2 ? 0.04 : -0.04);
        const bh = 0.32 - ((i + row) % 2) * 0.05;
        b.add("box", P, cols[(i + row * 2) % 6], bx, sy - (0.32 - bh) * 0.5, bz + 0.04, 0.24, bh, 0.34);
      }
    }
    b.add("box", P, "#F4A7B9", cx - 0.22, 0.77, bz + 0.06, 0.1, 0.3, 0.32, 0, 0, 0.28);
    b.add("box", P, K.PALETTE.sky, cx + 0.22, 1.23, bz + 0.06, 0.1, 0.28, 0.32, 0, 0, -0.26);
    // 책장 윗면 소품 (미니 화분 · 곰돌이 북엔드 · 공략집 2권 · 클립 조명)
    b.add("cyl", M, K.PALETTE.mint, cx - 0.62, 1.66, bz + 0.04, 0.18, 0.16, 0.18);
    b.add("bush", P, K.PALETTE.leafDeep, cx - 0.62, 1.78, bz + 0.04, 0.22, 0.16, 0.22);
    b.add("ball", P, "#D6AA88", cx - 0.12, 1.68, bz + 0.02, 0.2, 0.2, 0.18);
    b.add("ball", P, "#C49370", cx - 0.19, 1.77, bz + 0.02, 0.08, 0.08, 0.08);
    b.add("ball", P, "#C49370", cx - 0.05, 1.77, bz + 0.02, 0.08, 0.08, 0.08);
    b.add("box", P, K.PALETTE.pink, cx + 0.26, 1.61, bz + 0.04, 0.28, 0.05, 0.22, 0.12);
    b.add("box", P, K.PALETTE.sky, cx + 0.28, 1.66, bz + 0.04, 0.24, 0.045, 0.2, -0.15);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.68, 1.68, bz - 0.06, 0.04, 0.2, 0.04, 0, 0.3, 0);
    b.add("ball", G, "#FFF3C4", cx + 0.68, 1.77, bz + 0.02, 0.11, 0.11, 0.11);
    // 앞쪽 독서 코너 (러그 · 만화 상자 · 민트 방석 · 펼쳐진 책)
    const fz = cz + 0.44;
    b.add("disc", P, K.PALETTE.cream, cx, 0.015, fz, 1.36, 0.025, 0.78);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.44, 0.14, fz + 0.04, 0.4, 0.24, 0.34);
    b.add("box", P, "#F4A7B9", cx - 0.5, 0.24, fz + 0.04, 0.09, 0.22, 0.24);
    b.add("box", P, K.PALETTE.butter, cx - 0.38, 0.24, fz + 0.04, 0.09, 0.2, 0.24, 0, 0, -0.18);
    b.add("dome", P, K.PALETTE.mint, cx + 0.36, 0.025, fz + 0.02, 0.5, 0.16, 0.5);
    b.add("ring", P, K.PALETTE.white, cx + 0.36, 0.05, fz + 0.02, 0.5, 0.5, 0.28, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.butter, cx + 0.36, 0.185, fz + 0.02, 0.07, 0.045, 0.07);
    b.add("box", P, K.PALETTE.white, cx - 0.04, 0.04, fz + 0.14, 0.16, 0.025, 0.2, 0.2, 0, 0.14);
    b.add("box", P, K.PALETTE.white, cx + 0.1, 0.04, fz + 0.11, 0.16, 0.025, 0.2, 0.2, 0, -0.14);
  },

  arcade_cab(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.75);
    const az = cz - 0.26;
    // 하단 코인 도어 + 캐비닛 본체 + 측면 라벤더 몰딩
    b.add("box", M, K.PALETTE.plum, cx, 0.06, az, 0.78, 0.12, 0.64);
    b.add("box", M, "#F4B8CC", cx, 0.54, az, 0.8, 0.86, 0.66);
    b.add("box", M, "#7A6B8F", cx, 0.44, az + 0.34, 0.42, 0.42, 0.04);
    b.add("box", G, "#FFE58F", cx - 0.08, 0.5, az + 0.365, 0.07, 0.09, 0.02);
    b.add("box", G, "#FFE58F", cx + 0.08, 0.5, az + 0.365, 0.07, 0.09, 0.02);
    b.add("box", M, K.PALETTE.lavender, cx - 0.41, 0.92, az, 0.04, 1.54, 0.7);
    b.add("box", M, K.PALETTE.lavender, cx + 0.41, 0.92, az, 0.04, 1.54, 0.7);
    // 조작부 데크 + 조이스틱 + 버튼 4개
    b.add("box", M, K.PALETTE.lavender, cx, 0.93, az + 0.24, 0.82, 0.11, 0.36, 0, 0.14, 0);
    b.add("cyl", M, K.PALETTE.white, cx - 0.2, 1.04, az + 0.28, 0.028, 0.12, 0.028);
    b.add("ball", P, "#E87A96", cx - 0.2, 1.11, az + 0.28, 0.09, 0.09, 0.09);
    const btnPos = [[0.04, 0.26, K.PALETTE.butter], [0.15, 0.24, K.PALETTE.mint], [0.09, 0.34, K.PALETTE.sky], [0.22, 0.32, "#F49BB8"]];
    for (let i = 0; i < 4; i++) {
      b.add("dome", M, btnPos[i][2], cx + btnPos[i][0], 0.99, az + btnPos[i][1], 0.075, 0.038, 0.075);
    }
    // 비스듬한 CRT 화면 + 레트로 도형 그래픽
    b.add("box", M, K.PALETTE.plum, cx, 1.24, az + 0.1, 0.76, 0.5, 0.2, 0, -0.22, 0);
    b.add("box", G, "#C8EAF7", cx, 1.24, az + 0.19, 0.62, 0.38, 0.04, 0, -0.22, 0);
    b.add("star", G, "#FFF099", cx - 0.12, 1.28, az + 0.22, 0.14, 0.14, 0.025, 0, -0.22, 0);
    b.add("heart", G, "#F49BB8", cx + 0.14, 1.32, az + 0.22, 0.09, 0.09, 0.025, 0, -0.22, 0);
    b.add("heart", G, "#F49BB8", cx + 0.23, 1.32, az + 0.22, 0.09, 0.09, 0.025, 0, -0.22, 0);
    b.add("box", G, K.PALETTE.leafDeep, cx, 1.11, az + 0.24, 0.52, 0.06, 0.02, 0, -0.22, 0);
    // 상단 마키 간판 + 발광 패널 + 지붕 스피커/음료 캔
    b.add("box", M, "#A993D1", cx, 1.58, az + 0.02, 0.84, 0.24, 0.72);
    b.add("box", G, "#FFEAB8", cx, 1.58, az + 0.38, 0.68, 0.14, 0.03);
    b.add("star", G, "#F4A8C4", cx, 1.58, az + 0.4, 0.11, 0.11, 0.02);
    b.add("ball", G, K.PALETTE.mint, cx - 0.22, 1.58, az + 0.4, 0.055, 0.055, 0.055);
    b.add("ball", G, K.PALETTE.sky, cx + 0.22, 1.58, az + 0.4, 0.055, 0.055, 0.055);
    b.add("box", M, K.PALETTE.plum, cx, 1.71, az + 0.02, 0.54, 0.03, 0.12);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.28, 1.76, az - 0.14, 0.08, 0.12, 0.08);
    b.add("disc", M, K.PALETTE.white, cx + 0.28, 1.825, az - 0.14, 0.07, 0.012, 0.07);
    // 앞쪽 전용 아케이드 원형 스툴 + 매트
    const sz = cz + 0.56;
    b.add("disc", P, K.PALETTE.cream, cx, 0.012, sz, 0.68, 0.02, 0.68);
    b.add("ring", M, "#D8D2DC", cx, 0.04, sz, 0.38, 0.38, 0.2, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#D8D2DC", cx, 0.27, sz, 0.06, 0.46, 0.06);
    b.add("ring", M, "#B5A8C4", cx, 0.2, sz, 0.3, 0.3, 0.16, 0, Math.PI / 2, 0);
    b.add("cyl", P, K.PALETTE.mint, cx, 0.52, sz, 0.42, 0.1, 0.42);
    b.add("ring", P, K.PALETTE.white, cx, 0.52, sz, 0.43, 0.43, 0.2, 0, Math.PI / 2, 0);
    b.add("dome", P, "#C9EBDF", cx, 0.56, sz, 0.4, 0.07, 0.4);
  },

  vending(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.78);
    const vz = cz - 0.18;
    // 받침 발 4개 + 바닥 고무발 4개 + 파스텔 핑크 본체 + 상단 크림 캡
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.32, 0.035, vz + sz * 0.26, 0.09, 0.07, 0.09);
        b.add("disc", M, K.PALETTE.ink, cx + sx * 0.32, 0.008, vz + sz * 0.26, 0.12, 0.016, 0.12);
      }
    }
    b.add("box", M, "#F4B8CC", cx, 0.87, vz, 0.86, 1.62, 0.72);
    b.add("box", M, K.PALETTE.white, cx, 1.71, vz, 0.88, 0.08, 0.74);
    b.add("box", G, "#FFE8A3", cx, 1.61, vz + 0.365, 0.66, 0.09, 0.03);
    // 내부 조명 진열창 + 유리창 + 3단 음료 캔 진열
    b.add("box", G, "#EEF8FF", cx - 0.1, 1.08, vz + 0.335, 0.54, 0.88, 0.06);
    b.add("box", GL, K.PALETTE.sky, cx - 0.1, 1.08, vz + 0.38, 0.56, 0.9, 0.02);
    const rowCols = [
      ["#F4A7B9", K.PALETTE.mint, K.PALETTE.butter],
      [K.PALETTE.sky, K.PALETTE.peach, K.PALETTE.lavender],
      [K.PALETTE.lavender, K.PALETTE.butter, K.PALETTE.mint],
    ];
    for (let r = 0; r < 3; r++) {
      const cy = 1.35 - r * 0.27;
      b.add("box", M, K.PALETTE.white, cx - 0.1, cy - 0.1, vz + 0.355, 0.52, 0.025, 0.04);
      for (let i = 0; i < 3; i++) {
        b.add("cyl", P, rowCols[r][i], cx - 0.25 + i * 0.15, cy, vz + 0.355, 0.09, 0.16, 0.09);
      }
    }
    // 우측 결제 패널 + 상하 테두리 띠 + 동전 투입구 홈
    b.add("box", M, K.PALETTE.cream, cx + 0.29, 1.02, vz + 0.365, 0.18, 0.56, 0.04);
    b.add("box", M, "#B8B4C8", cx + 0.29, 1.31, vz + 0.37, 0.2, 0.025, 0.05);
    b.add("box", M, "#B8B4C8", cx + 0.29, 0.73, vz + 0.37, 0.2, 0.025, 0.05);
    b.add("box", G, K.PALETTE.mint, cx + 0.29, 1.2, vz + 0.388, 0.12, 0.09, 0.02);
    b.add("box", M, K.PALETTE.lavender, cx + 0.29, 1.02, vz + 0.388, 0.12, 0.14, 0.02);
    b.add("disc", M, K.PALETTE.plum, cx + 0.29, 0.85, vz + 0.388, 0.07, 0.02, 0.07, 0, Math.PI / 2, 0);
    b.add("box", M, K.PALETTE.ink, cx + 0.29, 0.85, vz + 0.402, 0.015, 0.045, 0.012);
    // 하단 음료 꺼내는 칸 + 덮개 손잡이
    b.add("box", M, K.PALETTE.cream, cx - 0.08, 0.32, vz + 0.365, 0.56, 0.24, 0.05);
    b.add("box", M, K.PALETTE.plum, cx - 0.08, 0.31, vz + 0.39, 0.46, 0.14, 0.03);
    b.add("pill", M, "#B8B4C8", cx - 0.08, 0.35, vz + 0.41, 0.03, 0.28, 0.03, 0, 0, Math.PI / 2);
    // 지붕 위 마스코트 미니 음료캔 장식
    b.add("cyl", M, K.PALETTE.mint, cx - 0.22, 1.82, vz, 0.14, 0.16, 0.14);
    b.add("disc", M, K.PALETTE.white, cx - 0.22, 1.905, vz, 0.12, 0.016, 0.12);
    // 앞쪽 1x2 공간: 발판 매트 + 우측 캔 분리수거통 + 좌측 음료 박스
    b.add("box", P, K.PALETTE.sky, cx, 0.012, cz + 0.52, 0.78, 0.022, 0.46);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.22, 0.26, cz + 0.68, 0.32, 0.5, 0.32);
    b.add("disc", M, K.PALETTE.white, cx + 0.22, 0.52, cz + 0.68, 0.35, 0.04, 0.35);
    b.add("disc", M, K.PALETTE.plum, cx + 0.22, 0.542, cz + 0.68, 0.15, 0.015, 0.15);
    b.add("cyl", P, "#F4A7B9", cx + 0.22, 0.55, cz + 0.68, 0.07, 0.11, 0.07, 0, 0.3, 0.2);
    b.add("box", M, K.PALETTE.butter, cx - 0.22, 0.12, cz + 0.68, 0.28, 0.22, 0.26);
    b.add("cyl", P, K.PALETTE.sky, cx - 0.27, 0.24, cz + 0.66, 0.07, 0.14, 0.07);
    b.add("cyl", P, K.PALETTE.pink, cx - 0.17, 0.24, cz + 0.7, 0.07, 0.14, 0.07);
  },

  rest_sofa(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 1.84, 0.88);
    // 원목 다리 4개 + 둥근 다리 캡 4개 + 하부 원목 프레임
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#B58A68", cx + sx * 0.74, 0.055, cz + sz * 0.29, 0.09, 0.11, 0.09);
        b.add("dome", M, "#8C624A", cx + sx * 0.74, 0.005, cz + sz * 0.29, 0.11, 0.05, 0.11);
      }
    }
    b.add("box", M, "#D6B28E", cx, 0.14, cz, 1.7, 0.07, 0.76);
    // 민트 패브릭 몸통 + 둥근 등받이 + 앞단·등받이 파이핑
    b.add("box", P, "#A9D8C7", cx, 0.28, cz, 1.72, 0.22, 0.78);
    b.add("box", P, K.PALETTE.mint, cx, 0.58, cz - 0.28, 1.68, 0.48, 0.22);
    b.add("pill", P, "#C7E8DC", cx, 0.84, cz - 0.28, 0.24, 1.68, 0.24, 0, 0, Math.PI / 2);
    b.add("pill", P, "#85BE9E", cx, 0.39, cz + 0.39, 0.04, 1.36, 0.04, 0, 0, Math.PI / 2);
    b.add("pill", P, "#85BE9E", cx, 0.78, cz - 0.17, 0.035, 1.56, 0.035, 0, 0, Math.PI / 2);
    // 좌우 둥근 팔걸이
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", P, "#A9D8C7", cx + s * 0.77, 0.44, cz + 0.02, 0.18, 0.26, 0.74);
      b.add("pill", P, K.PALETTE.mint, cx + s * 0.77, 0.58, cz + 0.02, 0.26, 0.74, 0.26, 0, Math.PI / 2, 0);
    }
    // 2인 크림 좌석 방석(단추 추가) + 볼록한 등쿠션과 단추
    for (let s = -1; s <= 1; s += 2) {
      const qx = cx + s * 0.34;
      b.add("box", P, K.PALETTE.cream, qx, 0.43, cz + 0.06, 0.66, 0.12, 0.62);
      b.add("dome", P, K.PALETTE.white, qx, 0.48, cz + 0.06, 0.62, 0.06, 0.58);
      b.add("dome", P, "#DFD3C3", qx, 0.51, cz + 0.06, 0.07, 0.03, 0.07);
      b.add("dome", P, K.PALETTE.white, qx, 0.58, cz - 0.1, 0.6, 0.28, 0.24, 0, 0.35, 0);
      b.add("ball", P, K.PALETTE.butter, qx, 0.66, cz - 0.06, 0.06, 0.06, 0.04);
    }
    // 우측 팔걸이에 걸친 복숭아색 담요
    b.add("box", P, K.PALETTE.peach, cx + 0.77, 0.68, cz + 0.1, 0.22, 0.04, 0.34);
    b.add("box", P, "#F0B892", cx + 0.87, 0.48, cz + 0.1, 0.04, 0.38, 0.34);
    b.add("box", P, K.PALETTE.white, cx + 0.875, 0.36, cz + 0.1, 0.045, 0.05, 0.34);
    // 포인트 쿠션 2개 (좌: 버터 쿠션, 우: 분홍 하트 쿠션) + 놓인 책
    b.add("ball", P, K.PALETTE.butter, cx - 0.54, 0.6, cz - 0.02, 0.24, 0.26, 0.26, 0.3, 0, 0.2);
    b.add("heart", P, "#F4B8CC", cx + 0.52, 0.6, cz - 0.02, 0.28, 0.26, 0.1, -0.35, -0.25, 0);
    b.add("box", P, K.PALETTE.lavender, cx - 0.24, 0.54, cz + 0.16, 0.18, 0.035, 0.22, 0.35);
    b.add("box", P, K.PALETTE.white, cx - 0.24, 0.56, cz + 0.16, 0.12, 0.01, 0.14, 0.35);
  },

  massage_chair(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.72, 1.72);
    // 바닥 전용 원형 러그 + 플럼 베이스
    b.add("disc", P, K.PALETTE.cream, cx, 0.012, cz, 1.66, 0.024, 1.66);
    b.add("disc", M, K.PALETTE.plum, cx, 0.08, cz, 1.12, 0.12, 1.24);
    // 좌우 곡선 코쿤 사이드 쉘 + 은은한 LED 라인
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, "#E6DCEF", cx + s * 0.52, 0.56, cz - 0.02, 0.14, 0.72, 1.12);
      b.add("pill", M, K.PALETTE.lavender, cx + s * 0.52, 0.92, cz - 0.02, 0.18, 1.08, 0.18, 0, Math.PI / 2, 0);
      b.add("pill", G, K.PALETTE.sky, cx + s * 0.6, 0.58, cz + 0.04, 0.04, 0.76, 0.04, 0, Math.PI / 2, 0);
    }
    // 좌석 퀼팅 쿠션 + 리클라이닝 등받이 3단 롤러 + 박음선 단추 3개
    b.add("box", P, "#D8C9EE", cx, 0.38, cz + 0.08, 0.88, 0.26, 0.86);
    b.add("pill", P, "#E8DFF5", cx, 0.5, cz + 0.22, 0.14, 0.82, 0.14, 0, 0, Math.PI / 2);
    b.add("pill", P, "#E8DFF5", cx, 0.5, cz - 0.02, 0.14, 0.82, 0.14, 0, 0, Math.PI / 2);
    b.add("box", P, K.PALETTE.lavender, cx, 0.76, cz - 0.38, 0.88, 0.86, 0.26, 0, -0.28, 0);
    for (let i = 0; i < 3; i++) {
      b.add("pill", P, "#E8DFF5", cx, 0.62 + i * 0.2, cz - 0.22 - i * 0.06, 0.14, 0.78, 0.14, 0, 0, Math.PI / 2);
      b.add("dome", P, "#B5A0D0", cx, 0.65 + i * 0.2, cz - 0.16 - i * 0.06, 0.07, 0.035, 0.07, 0, Math.PI / 2 - 0.28, 0);
    }
    // 헤드 쿠션 + 양쪽 어깨 에어백 포드
    b.add("dome", P, K.PALETTE.white, cx, 1.14, cz - 0.46, 0.46, 0.14, 0.26, 0, 0.2, 0);
    b.add("ball", P, K.PALETTE.cream, cx - 0.24, 1.16, cz - 0.42, 0.16, 0.14, 0.16);
    b.add("ball", P, K.PALETTE.cream, cx + 0.24, 1.16, cz - 0.42, 0.16, 0.14, 0.16);
    b.add("pill", P, "#B5A0D0", cx - 0.44, 0.94, cz - 0.24, 0.18, 0.36, 0.22, 0, -0.25, 0);
    b.add("pill", P, "#B5A0D0", cx + 0.44, 0.94, cz - 0.24, 0.18, 0.36, 0.22, 0, -0.25, 0);
    // 팔걸이 안마 채널 + 우측 리모컨 거치대(하단 버튼 2개 추가)
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", P, "#D8C9EE", cx + s * 0.42, 0.62, cz + 0.16, 0.16, 0.18, 0.62);
      b.add("pill", P, K.PALETTE.cream, cx + s * 0.42, 0.72, cz + 0.16, 0.12, 0.56, 0.12, 0, Math.PI / 2, 0);
    }
    b.add("box", M, K.PALETTE.plum, cx + 0.54, 0.76, cz + 0.36, 0.14, 0.06, 0.22, 0, 0.25, 0);
    b.add("box", G, K.PALETTE.mint, cx + 0.54, 0.795, cz + 0.33, 0.1, 0.015, 0.1, 0, 0.25, 0);
    b.add("ball", M, K.PALETTE.pink, cx + 0.51, 0.79, cz + 0.41, 0.03, 0.02, 0.03);
    b.add("ball", M, K.PALETTE.butter, cx + 0.57, 0.79, cz + 0.41, 0.03, 0.02, 0.03);
    b.add("dome", M, K.PALETTE.sky, cx + 0.51, 0.78, cz + 0.445, 0.028, 0.02, 0.028);
    b.add("dome", M, K.PALETTE.white, cx + 0.57, 0.78, cz + 0.445, 0.028, 0.02, 0.028);
    // 종아리 · 발 안마기 유닛 + 상하 금속 테두리 띠 2줄
    b.add("box", M, "#DFD2EC", cx, 0.3, cz + 0.56, 0.84, 0.42, 0.34, 0, 0.32, 0);
    b.add("pill", M, "#B8B4C8", cx, 0.47, cz + 0.67, 0.04, 0.84, 0.04, 0, 0, Math.PI / 2);
    b.add("pill", M, "#B8B4C8", cx, 0.14, cz + 0.69, 0.04, 0.84, 0.04, 0, 0, Math.PI / 2);
    for (let s = -1; s <= 1; s += 2) {
      b.add("cyl", M, K.PALETTE.plum, cx + s * 0.2, 0.34, cz + 0.6, 0.22, 0.34, 0.22, 0, 0.32, 0);
      b.add("ring", P, K.PALETTE.cream, cx + s * 0.2, 0.48, cz + 0.64, 0.24, 0.24, 0.22, 0, Math.PI / 2 + 0.32, 0);
    }
    // 옆에 가지런히 놓인 실내 슬리퍼 한 켤레
    for (let i = 0; i < 2; i++) {
      const sx = cx - 0.72 + i * 0.14;
      b.add("pill", P, K.PALETTE.pink, sx, 0.04, cz + 0.44, 0.11, 0.24, 0.05, 0.15, Math.PI / 2, 0);
      b.add("dome", P, K.PALETTE.white, sx, 0.055, cz + 0.42, 0.1, 0.05, 0.11);
    }
  },

  figure_case(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.72);
    // 하단 원목 수납장 + 문 장식 + 골드 손잡이
    b.add("box", M, "#B88A65", cx, 0.03, cz, 0.74, 0.06, 1.44);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.24, cz, 0.8, 0.38, 1.5);
    b.add("box", M, K.PALETTE.cream, cx, 0.24, cz + 0.755, 0.66, 0.28, 0.02);
    b.add("ball", M, K.PALETTE.butter, cx + 0.22, 0.24, cz + 0.775, 0.05, 0.05, 0.05);
    b.add("box", M, K.PALETTE.cream, cx + 0.405, 0.24, cz, 0.02, 0.28, 1.32);
    b.add("ball", M, K.PALETTE.butter, cx + 0.425, 0.24, cz + 0.48, 0.05, 0.05, 0.05);
    // 유리 진열장 프레임 기둥 4개 + 지붕 + 천장 LED 스포트라이트 2개
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.woodDeep, cx + sx * 0.36, 1.03, cz + sz * 0.7, 0.045, 1.22, 0.045);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.67, cz, 0.84, 0.09, 1.56);
    b.add("disc", G, "#FFF4C8", cx, 1.615, cz - 0.36, 0.2, 0.025, 0.2);
    b.add("disc", G, "#FFF4C8", cx, 1.615, cz + 0.36, 0.2, 0.025, 0.2);
    b.add("box", GL, "#DFF3FB", cx, 1.03, cz, 0.72, 1.18, 1.4);
    b.add("box", M, K.PALETTE.white, cx, 0.82, cz, 0.68, 0.03, 1.36);
    b.add("box", M, K.PALETTE.white, cx, 1.22, cz, 0.68, 0.03, 1.36);
    // 1단 피규어: 민트 메카(뒤) + 분홍 고양이(앞)
    b.add("disc", M, K.PALETTE.plum, cx, 0.45, cz - 0.34, 0.26, 0.03, 0.26);
    b.add("box", M, K.PALETTE.mint, cx, 0.56, cz - 0.34, 0.16, 0.16, 0.14);
    b.add("box", M, K.PALETTE.sky, cx, 0.69, cz - 0.34, 0.14, 0.12, 0.14);
    b.add("box", G, "#FFE58F", cx, 0.7, cz - 0.26, 0.1, 0.04, 0.02);
    b.add("disc", M, K.PALETTE.plum, cx, 0.45, cz + 0.34, 0.26, 0.03, 0.26);
    b.add("cone", P, K.PALETTE.pink, cx, 0.55, cz + 0.34, 0.18, 0.18, 0.18);
    b.add("ball", P, K.PALETTE.pink, cx, 0.68, cz + 0.34, 0.16, 0.15, 0.16);
    b.add("cone", P, "#F4A8BC", cx - 0.05, 0.77, cz + 0.34, 0.05, 0.07, 0.05);
    b.add("cone", P, "#F4A8BC", cx + 0.05, 0.77, cz + 0.34, 0.05, 0.07, 0.05);
    // 2단 피규어: 골드 스타 트로피(뒤) + 라벤더 마법사(앞)
    b.add("disc", M, K.PALETTE.plum, cx, 0.85, cz - 0.34, 0.26, 0.03, 0.26);
    b.add("cyl", M, K.PALETTE.lavender, cx, 0.94, cz - 0.34, 0.12, 0.14, 0.12);
    b.add("star", G, K.PALETTE.butter, cx, 1.09, cz - 0.34, 0.2, 0.2, 0.06);
    b.add("disc", M, K.PALETTE.plum, cx, 0.85, cz + 0.34, 0.26, 0.03, 0.26);
    b.add("ball", P, K.PALETTE.lavender, cx, 0.97, cz + 0.34, 0.18, 0.2, 0.18);
    b.add("cone", P, K.PALETTE.plum, cx, 1.12, cz + 0.34, 0.22, 0.16, 0.22);
    // 3단 피규어: 하늘색 공룡(뒤) + 천사 아이돌(앞)
    b.add("disc", M, K.PALETTE.plum, cx, 1.25, cz - 0.34, 0.26, 0.03, 0.26);
    b.add("pill", P, "#9BC8E6", cx, 1.37, cz - 0.34, 0.18, 0.2, 0.18);
    b.add("ball", P, K.PALETTE.sky, cx, 1.49, cz - 0.3, 0.15, 0.14, 0.15);
    b.add("disc", M, K.PALETTE.plum, cx, 1.25, cz + 0.34, 0.26, 0.03, 0.26);
    b.add("cone", P, K.PALETTE.cream, cx, 1.36, cz + 0.34, 0.18, 0.2, 0.18);
    b.add("ball", P, K.PALETTE.peach, cx, 1.49, cz + 0.34, 0.14, 0.14, 0.14);
    b.add("ring", G, "#FFE58F", cx, 1.58, cz + 0.34, 0.14, 0.14, 0.14, 0, Math.PI / 2, 0);
    // 지붕 위 한정판 피규어 박스
    b.add("box", M, K.PALETTE.pink, cx, 1.8, cz - 0.3, 0.32, 0.18, 0.24, 0.15);
    b.add("box", GL, "#DFF3FB", cx, 1.8, cz - 0.17, 0.22, 0.12, 0.02, 0.15);
  },

  cat_tower(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 1.72, 1.72);
    // 2단 폭신한 하부 발판
    b.add("box", P, K.PALETTE.woodWarm, cx, 0.06, cz, 1.48, 0.12, 1.44);
    b.add("box", P, K.PALETTE.cream, cx, 0.135, cz, 1.36, 0.04, 1.32);
    // 우측 뒤 고양이 숨숨집 + 아치 입구 + 고양이 귀 지붕
    b.add("box", P, K.PALETTE.pink, cx + 0.3, 0.4, cz - 0.24, 0.62, 0.5, 0.58);
    b.add("dome", M, K.PALETTE.plum, cx + 0.3, 0.22, cz + 0.055, 0.28, 0.28, 0.05);
    b.add("cone", P, "#F4A8BC", cx + 0.12, 0.72, cz - 0.06, 0.14, 0.15, 0.14);
    b.add("cone", P, "#F4A8BC", cx + 0.48, 0.72, cz - 0.06, 0.14, 0.15, 0.14);
    // 사이잘 스크래처 기둥 2개 + 경사 스크래처
    b.add("cyl", P, "#EFE0C8", cx - 0.3, 0.68, cz - 0.18, 0.24, 1.08, 0.24);
    b.add("ring", P, "#DFC8A6", cx - 0.3, 0.5, cz - 0.18, 0.26, 0.26, 0.2, 0, Math.PI / 2, 0);
    b.add("ring", P, "#DFC8A6", cx - 0.3, 0.86, cz - 0.18, 0.26, 0.26, 0.2, 0, Math.PI / 2, 0);
    b.add("cyl", P, "#EFE0C8", cx + 0.34, 0.42, cz + 0.32, 0.2, 0.56, 0.2);
    b.add("box", P, "#DFC8A6", cx - 0.3, 0.32, cz + 0.36, 0.26, 0.54, 0.08, 0, -0.62, 0);
    // 중간 민트 발판 + 매달린 폼폼 장난감
    b.add("disc", P, K.PALETTE.mint, cx + 0.34, 0.72, cz + 0.32, 0.58, 0.08, 0.58);
    b.add("cyl", P, K.PALETTE.cream, cx + 0.54, 0.56, cz + 0.44, 0.018, 0.24, 0.018);
    b.add("ball", P, K.PALETTE.butter, cx + 0.54, 0.42, cz + 0.44, 0.11, 0.11, 0.11);
    // 중앙 하늘색 해먹 바구니
    b.add("dome", P, K.PALETTE.sky, cx + 0.02, 0.9, cz - 0.2, 0.46, 0.18, 0.44, 0, Math.PI, 0);
    b.add("ring", M, K.PALETTE.woodWarm, cx + 0.02, 0.9, cz - 0.2, 0.48, 0.48, 0.22, 0, Math.PI / 2, 0);
    // 최상단 푹신한 전망대 침대
    b.add("disc", P, K.PALETTE.pink, cx - 0.3, 1.24, cz - 0.18, 0.76, 0.08, 0.76);
    b.add("ring", P, "#F7D2DF", cx - 0.3, 1.31, cz - 0.18, 0.72, 0.72, 0.56, 0, Math.PI / 2, 0);
    b.add("disc", P, K.PALETTE.cream, cx - 0.3, 1.29, cz - 0.18, 0.58, 0.06, 0.58);
    // 전망대 위 상주 치즈 고양이 (식빵 자세 · 무늬 · 귀 · 눈코 · 꼬리)
    b.add("ball", P, "#F5D8B8", cx - 0.32, 1.42, cz - 0.2, 0.36, 0.24, 0.34);
    b.add("dome", P, "#D69F72", cx - 0.34, 1.46, cz - 0.22, 0.22, 0.11, 0.22);
    b.add("ball", P, "#F5D8B8", cx - 0.24, 1.54, cz - 0.06, 0.24, 0.22, 0.23);
    b.add("cone", P, "#D69F72", cx - 0.32, 1.66, cz - 0.06, 0.07, 0.1, 0.07, 0, 0, 0.2);
    b.add("cone", P, "#D69F72", cx - 0.16, 1.66, cz - 0.06, 0.07, 0.1, 0.07, 0, 0, -0.2);
    b.add("ball", M, K.PALETTE.ink, cx - 0.29, 1.55, cz + 0.05, 0.032, 0.032, 0.032);
    b.add("ball", M, K.PALETTE.ink, cx - 0.19, 1.55, cz + 0.05, 0.032, 0.032, 0.032);
    b.add("ball", P, "#F4A8BC", cx - 0.24, 1.52, cz + 0.06, 0.036, 0.028, 0.028);
    b.add("arch", P, "#D69F72", cx - 0.44, 1.42, cz - 0.12, 0.22, 0.2, 0.2, 0.6, Math.PI / 2, 0);
    // 바닥 밥그릇 · 물그릇 · 실타래 공
    b.add("disc", M, K.PALETTE.butter, cx - 0.58, 0.04, cz + 0.66, 0.22, 0.07, 0.22);
    b.add("dome", P, "#B58463", cx - 0.58, 0.07, cz + 0.66, 0.16, 0.05, 0.16);
    b.add("disc", M, K.PALETTE.sky, cx - 0.3, 0.04, cz + 0.68, 0.22, 0.07, 0.22);
    b.add("disc", M, "#9AD5E8", cx - 0.3, 0.076, cz + 0.68, 0.16, 0.012, 0.16);
    b.add("ball", P, K.PALETTE.lavender, cx + 0.56, 0.09, cz + 0.64, 0.18, 0.18, 0.18);
  },

  self_kiosk(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 1.75);
    const kz = cz - 0.24;
    // 2단 받침대 + 크림 기둥 + 측면 라벤더 몰딩
    b.add("box", M, "#6E6182", cx, 0.04, kz, 0.74, 0.08, 0.64);
    b.add("box", M, K.PALETTE.lavender, cx, 0.11, kz, 0.66, 0.06, 0.56);
    b.add("box", M, K.PALETTE.cream, cx, 0.56, kz, 0.38, 0.86, 0.28);
    b.add("pill", M, K.PALETTE.lavender, cx - 0.2, 0.56, kz, 0.08, 0.82, 0.22);
    b.add("pill", M, K.PALETTE.lavender, cx + 0.2, 0.56, kz, 0.08, 0.82, 0.22);
    // 결제 선반 + 카드 리더기 + 영수증 출력구 + QR 스캐너
    b.add("box", M, K.PALETTE.white, cx, 0.92, kz + 0.18, 0.66, 0.06, 0.26);
    b.add("box", M, K.PALETTE.plum, cx - 0.18, 0.98, kz + 0.2, 0.16, 0.08, 0.18);
    b.add("ring", G, K.PALETTE.mint, cx - 0.18, 1.025, kz + 0.2, 0.08, 0.08, 0.12, 0, Math.PI / 2, 0);
    b.add("box", M, K.PALETTE.lavender, cx - 0.18, 0.98, kz + 0.295, 0.1, 0.025, 0.02);
    b.add("box", M, K.PALETTE.plum, cx + 0.16, 0.97, kz + 0.22, 0.16, 0.05, 0.1);
    b.add("box", P, K.PALETTE.white, cx + 0.16, 1.01, kz + 0.26, 0.1, 0.07, 0.015, 0, 0.4, 0);
    b.add("box", G, K.PALETTE.sky, cx, 0.955, kz + 0.22, 0.1, 0.02, 0.1);
    // 상단 기울어진 대형 터치스크린 + 컬러 메뉴 타일 UI
    b.add("box", M, K.PALETTE.lavender, cx, 1.38, kz + 0.04, 0.74, 0.82, 0.16, 0, -0.16, 0);
    b.add("box", M, K.PALETTE.plum, cx, 1.38, kz + 0.11, 0.66, 0.74, 0.04, 0, -0.16, 0);
    b.add("box", G, "#E3F7F0", cx, 1.38, kz + 0.132, 0.6, 0.68, 0.02, 0, -0.16, 0);
    const uiCards = [
      [-0.14, 1.53, K.PALETTE.pink], [0.14, 1.53, K.PALETTE.butter],
      [-0.14, 1.33, K.PALETTE.sky], [0.14, 1.33, K.PALETTE.peach],
    ];
    for (let i = 0; i < 4; i++) {
      b.add("box", G, uiCards[i][2], cx + uiCards[i][0], uiCards[i][1], kz + 0.145 + (1.4 - uiCards[i][1]) * 0.16, 0.22, 0.15, 0.015, 0, -0.16, 0);
    }
    b.add("box", G, K.PALETTE.leafDeep, cx, 1.14, kz + 0.185, 0.48, 0.1, 0.015, 0, -0.16, 0);
    // 상단 상태 표시등 헤더 + 옆면 안내 리플릿 포켓
    b.add("box", M, "#B5A0D0", cx, 1.82, kz + 0.02, 0.72, 0.1, 0.2);
    b.add("pill", G, K.PALETTE.mint, cx, 1.88, kz + 0.08, 0.06, 0.44, 0.06, 0, 0, Math.PI / 2);
    b.add("box", M, K.PALETTE.butter, cx + 0.36, 0.74, kz, 0.08, 0.22, 0.18);
    b.add("box", P, K.PALETTE.white, cx + 0.36, 0.84, kz, 0.04, 0.14, 0.14);
    // 앞쪽 1x2 대기 발판 매트 + 발자국 안내
    const mz = cz + 0.52;
    b.add("box", P, "#DFD2EC", cx, 0.01, mz, 0.74, 0.02, 0.64);
    b.add("box", P, K.PALETTE.cream, cx, 0.015, mz, 0.64, 0.02, 0.54);
    b.add("pill", P, K.PALETTE.mint, cx - 0.12, 0.028, mz + 0.04, 0.11, 0.22, 0.025, 0, Math.PI / 2, 0);
    b.add("pill", P, K.PALETTE.mint, cx + 0.12, 0.028, mz + 0.04, 0.11, 0.22, 0.025, 0, Math.PI / 2, 0);
    b.add("star", P, K.PALETTE.butter, cx, 0.03, mz - 0.16, 0.14, 0.14, 0.02, 0, -Math.PI / 2, 0);
  },

  charger_station(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.88);
    // 받침 + 크림 타워 본체 + 민트 사이드 패널 + 버터 지붕 캡
    b.add("box", M, K.PALETTE.plum, cx, 0.04, cz, 0.72, 0.08, 0.64);
    b.add("box", M, K.PALETTE.cream, cx, 0.7, cz, 0.7, 1.24, 0.6);
    b.add("box", M, K.PALETTE.mint, cx - 0.355, 0.7, cz, 0.04, 1.16, 0.52);
    b.add("box", M, K.PALETTE.mint, cx + 0.355, 0.7, cz, 0.04, 1.16, 0.52);
    b.add("box", M, K.PALETTE.butter, cx, 1.35, cz, 0.74, 0.08, 0.64);
    b.add("dome", G, K.PALETTE.mint, cx, 1.39, cz, 0.24, 0.1, 0.24);
    // 상단 안내 액정 + 충전 게이지 바 3칸
    b.add("box", M, K.PALETTE.plum, cx, 1.08, cz + 0.3, 0.56, 0.34, 0.04);
    b.add("box", G, "#C9F2E4", cx, 1.08, cz + 0.322, 0.5, 0.28, 0.02);
    for (let i = 0; i < 3; i++) {
      b.add("box", G, "#FFF099", cx - 0.12 + i * 0.12, 1.08, cz + 0.335, 0.08, 0.16, 0.015);
    }
    // NFC 태그 패드 + 발광 링
    b.add("box", M, K.PALETTE.lavender, cx, 0.83, cz + 0.305, 0.38, 0.1, 0.03);
    b.add("ring", G, K.PALETTE.white, cx, 0.83, cz + 0.325, 0.07, 0.07, 0.08);
    // 2단 보조배터리 대여 슬롯 (윗줄 3개 꽂힘 + 아랫줄 4개 중 1개 돌출)
    b.add("box", M, K.PALETTE.plum, cx, 0.61, cz + 0.29, 0.56, 0.16, 0.06);
    b.add("box", M, K.PALETTE.plum, cx, 0.39, cz + 0.29, 0.56, 0.16, 0.06);
    const topCols = [K.PALETTE.butter, K.PALETTE.pink, K.PALETTE.sky];
    for (let i = 0; i < 3; i++) {
      const bx = cx - 0.21 + i * 0.14;
      b.add("pill", P, topCols[i], bx, 0.61, cz + 0.32, 0.08, 0.12, 0.12, 0, Math.PI / 2, 0);
      b.add("ball", G, K.PALETTE.mint, bx, 0.675, cz + 0.33, 0.025, 0.025, 0.025);
    }
    const botCols = [K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.peach, K.PALETTE.butter];
    for (let i = 0; i < 4; i++) {
      const bx = cx - 0.21 + i * 0.14;
      const pop = i === 2 ? 0.04 : 0;
      b.add("pill", P, botCols[i], bx, 0.39, cz + 0.32 + pop, 0.08, 0.14, 0.12, 0, Math.PI / 2, 0);
      b.add("ball", G, "#FFE58F", bx, 0.455, cz + 0.33, 0.025, 0.025, 0.025);
    }
    // 하단 통풍구 + 우측 감긴 충전 케이블 걸이
    b.add("box", M, "#D9CFC7", cx, 0.18, cz + 0.305, 0.48, 0.08, 0.025);
    b.add("disc", M, K.PALETTE.plum, cx + 0.38, 0.9, cz + 0.06, 0.08, 0.03, 0.08, 0, 0, Math.PI / 2);
    b.add("ring", M, K.PALETTE.plum, cx + 0.39, 0.78, cz + 0.06, 0.18, 0.22, 0.14, Math.PI / 2, 0, 0);
  },

  // ── 3차(2026-12-08): 설비 9종 ──
  induction(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.86);
    // 4개 받침 발 + 크림 스틸 캐비닛 + 전면 도어/손잡이
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.32, 0.04, cz + sz * 0.28, 0.08, 0.08, 0.08);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.12, cz, 0.78, 0.06, 0.72);
    b.add("box", M, K.PALETTE.cream, cx, 0.42, cz, 0.8, 0.54, 0.72);
    b.add("box", M, K.PALETTE.white, cx, 0.36, cz + 0.365, 0.64, 0.34, 0.02);
    b.add("pill", M, K.PALETTE.woodDeep, cx, 0.47, cz + 0.385, 0.035, 0.24, 0.035, 0, 0, Math.PI / 2);
    // 원목 상판 테두리 + 세라믹 인덕션 화구 + 2중 발광 코일
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.71, cz, 0.84, 0.06, 0.76);
    b.add("box", M, K.PALETTE.ink, cx, 0.755, cz - 0.02, 0.72, 0.03, 0.6);
    b.add("ring", G, "#F7A889", cx - 0.04, 0.775, cz - 0.02, 0.42, 0.42, 0.2, 0, Math.PI / 2, 0);
    b.add("ring", G, "#FFD199", cx - 0.04, 0.776, cz - 0.02, 0.24, 0.24, 0.18, 0, Math.PI / 2, 0);
    // 전면 조작 패널 + 다이얼 노브 2개 + 화력/전원 LED
    b.add("box", M, K.PALETTE.plum, cx, 0.65, cz + 0.365, 0.68, 0.1, 0.05);
    for (let s = -1; s <= 1; s += 2) {
      b.add("cyl", M, K.PALETTE.white, cx + s * 0.24, 0.65, cz + 0.395, 0.075, 0.04, 0.075, 0, Math.PI / 2, 0);
      b.add("disc", M, "#F7A889", cx + s * 0.24, 0.65, cz + 0.418, 0.045, 0.01, 0.045, 0, Math.PI / 2, 0);
    }
    b.add("box", G, "#F7A889", cx - 0.04, 0.65, cz + 0.395, 0.18, 0.035, 0.015);
    b.add("ball", G, K.PALETTE.mint, cx + 0.11, 0.65, cz + 0.395, 0.032, 0.032, 0.032);
    // 화구 위 끓는 파스텔 편수 냄비 + 유리 뚜껑 + 김 + 미니 오일병
    b.add("cyl", M, K.PALETTE.pink, cx - 0.04, 0.84, cz - 0.02, 0.34, 0.14, 0.34);
    b.add("ring", M, K.PALETTE.white, cx - 0.04, 0.91, cz - 0.02, 0.35, 0.35, 0.16, 0, Math.PI / 2, 0);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.18, 0.88, cz + 0.08, 0.045, 0.22, 0.045, -0.45, 0, Math.PI / 2);
    b.add("dome", GL, "#DFF3FB", cx - 0.04, 0.91, cz - 0.02, 0.31, 0.06, 0.31);
    b.add("ball", M, K.PALETTE.butter, cx - 0.04, 0.965, cz - 0.02, 0.055, 0.045, 0.055);
    b.add("bush", P, K.PALETTE.white, cx - 0.12, 0.97, cz - 0.08, 0.14, 0.09, 0.14);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.28, 0.82, cz - 0.22, 0.1, 0.16, 0.1);
    b.add("disc", M, K.PALETTE.woodDeep, cx + 0.28, 0.905, cz - 0.22, 0.07, 0.03, 0.07);
  },

  golden_ladle(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 2단 원목 받침대 + 도자기 조리도구 통 + 측면 손잡이 + 별 엠블럼
    b.add("disc", M, "#B88A65", cx, 0.03, cz, 0.78, 0.06, 0.78);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.08, cz, 0.68, 0.05, 0.68);
    b.add("cyl", M, "#E8B298", cx, 0.32, cz, 0.5, 0.44, 0.5);
    b.add("ring", M, K.PALETTE.cream, cx, 0.34, cz, 0.52, 0.52, 0.28, 0, Math.PI / 2, 0);
    b.add("ring", M, "#F4C9B2", cx, 0.53, cz, 0.53, 0.53, 0.32, 0, Math.PI / 2, 0);
    b.add("disc", M, "#5E4A46", cx, 0.53, cz, 0.44, 0.03, 0.44);
    b.add("band", M, "#E8B298", cx - 0.25, 0.36, cz, 0.16, 0.16, 0.16, 0, 0, Math.PI / 2);
    b.add("band", M, "#E8B298", cx + 0.25, 0.36, cz, 0.16, 0.16, 0.16, 0, 0, -Math.PI / 2);
    b.add("disc", M, K.PALETTE.white, cx, 0.34, cz + 0.255, 0.18, 0.02, 0.18, 0, Math.PI / 2, 0);
    b.add("star", M, K.PALETTE.butter, cx, 0.34, cz + 0.27, 0.12, 0.12, 0.025);
    // 메인 황금 국자 (볼 · 광택 · 긴 손잡이 · 고리 · 반짝임)
    b.add("dome", M, K.PALETTE.butter, cx - 0.06, 0.6, cz + 0.02, 0.3, 0.16, 0.3, 0, Math.PI, 0);
    b.add("disc", G, "#FFF2B2", cx - 0.06, 0.6, cz + 0.02, 0.24, 0.02, 0.24);
    b.add("pill", M, "#F2C96B", cx + 0.1, 0.78, cz, 0.065, 0.68, 0.065, 0, 0, -0.34);
    b.add("ring", M, "#FFF0A8", cx + 0.15, 0.91, cz, 0.09, 0.09, 0.14, 0, Math.PI / 2, -0.34);
    b.add("band", M, K.PALETTE.butter, cx + 0.22, 1.04, cz, 0.11, 0.11, 0.1, 0, 0, -0.34);
    b.add("star", G, "#FFF4B8", cx + 0.26, 0.96, cz + 0.12, 0.14, 0.14, 0.035);
    b.add("ball", G, "#FFF8D6", cx - 0.16, 0.76, cz + 0.12, 0.06, 0.06, 0.06);
    // 함께 꽂힌 나무 주걱 + 거품기 + 앞쪽 양념통 2개
    b.add("pill", M, K.PALETTE.woodDeep, cx - 0.1, 0.66, cz - 0.08, 0.045, 0.34, 0.045, 0, 0, 0.24);
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.15, 0.84, cz - 0.08, 0.11, 0.16, 0.03, 0, 0, 0.24);
    b.add("pill", M, K.PALETTE.mint, cx + 0.04, 0.64, cz - 0.1, 0.05, 0.28, 0.05, 0, -0.2, -0.15);
    b.add("ring", M, "#D8D2DC", cx + 0.07, 0.82, cz - 0.13, 0.13, 0.18, 0.12, 0.4, 0, -0.15);
    b.add("cyl", M, K.PALETTE.white, cx - 0.24, 0.17, cz + 0.24, 0.1, 0.14, 0.1);
    b.add("dome", M, K.PALETTE.mint, cx - 0.24, 0.24, cz + 0.24, 0.09, 0.04, 0.09);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.24, 0.17, cz + 0.24, 0.1, 0.14, 0.1);
    b.add("dome", M, K.PALETTE.plum, cx + 0.24, 0.24, cz + 0.24, 0.09, 0.04, 0.09);
  },

  pro_cooler(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.84);
    // 캐스터 바퀴 4개 + 하부 베이스 + 본체 하우징 + 측면 흡기/히트파이프
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.3, 0.045, cz + sz * 0.24, 0.09, 0.09, 0.09);
      }
    }
    b.add("box", M, "#6E6182", cx, 0.11, cz, 0.78, 0.09, 0.66);
    b.add("box", M, "#E2EEF7", cx, 0.48, cz, 0.78, 0.64, 0.64);
    b.add("box", M, "#B8D6EC", cx - 0.395, 0.48, cz, 0.03, 0.5, 0.48);
    b.add("box", M, "#B8D6EC", cx + 0.395, 0.48, cz, 0.03, 0.5, 0.48);
    b.add("arch", M, "#E6A885", cx + 0.39, 0.56, cz - 0.08, 0.16, 0.18, 0.14, Math.PI / 2, 0, -Math.PI / 2);
    b.add("arch", M, "#E6A885", cx + 0.39, 0.38, cz + 0.08, 0.16, 0.18, 0.14, Math.PI / 2, 0, -Math.PI / 2);
    // 상단 배기 루버 + 디지털 온도 표시창 + 상태 LED
    b.add("box", M, "#C8DEF0", cx, 0.83, cz, 0.8, 0.09, 0.66);
    for (let i = 0; i < 3; i++) {
      b.add("box", M, K.PALETTE.plum, cx, 0.88, cz - 0.18 + i * 0.1, 0.58, 0.022, 0.045);
    }
    b.add("box", G, "#A8EEFF", cx - 0.08, 0.882, cz + 0.18, 0.28, 0.02, 0.12);
    b.add("ball", G, K.PALETTE.mint, cx + 0.16, 0.885, cz + 0.18, 0.045, 0.03, 0.045);
    b.add("ball", G, K.PALETTE.sky, cx + 0.25, 0.885, cz + 0.18, 0.045, 0.03, 0.045);
    // 전면 대형 RGB 터보 팬 + 4날개 + 보호 그릴 + 서리 유리 커버
    b.add("disc", M, K.PALETTE.plum, cx, 0.48, cz + 0.32, 0.54, 0.05, 0.54, 0, Math.PI / 2, 0);
    b.add("ring", G, "#AEEBFF", cx, 0.48, cz + 0.34, 0.5, 0.5, 0.22);
    for (let i = 0; i < 4; i++) {
      b.add("box", M, "#9CC6E6", cx, 0.48, cz + 0.345, 0.42, 0.075, 0.02, 0, 0, (i * Math.PI) / 4);
    }
    b.add("disc", G, "#E3F9FF", cx, 0.48, cz + 0.355, 0.14, 0.03, 0.14, 0, Math.PI / 2, 0);
    b.add("pill", M, K.PALETTE.white, cx, 0.48, cz + 0.365, 0.025, 0.5, 0.025);
    b.add("pill", M, K.PALETTE.white, cx, 0.48, cz + 0.365, 0.025, 0.5, 0.025, 0, 0, Math.PI / 2);
    b.add("disc", GL, "#DFF6FF", cx, 0.48, cz + 0.375, 0.52, 0.02, 0.52, 0, Math.PI / 2, 0);
    // 상단 좌측 수랭 냉각수 리저버 탱크
    b.add("cyl", GL, "#DFF6FF", cx - 0.28, 0.93, cz - 0.16, 0.16, 0.14, 0.16);
    b.add("cyl", G, "#9EE6FA", cx - 0.28, 0.91, cz - 0.16, 0.11, 0.1, 0.11);
    b.add("disc", M, K.PALETTE.plum, cx - 0.28, 1.0, cz - 0.16, 0.17, 0.025, 0.17);
  },

  self_ramen(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.72);
    // 1x2 하부 원목·크림 조리대 캐비닛 + 전면 도어 2개
    b.add("box", M, "#B88A65", cx, 0.04, cz, 0.78, 0.08, 1.56);
    b.add("box", M, K.PALETTE.cream, cx, 0.43, cz, 0.8, 0.7, 1.58);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.woodWarm, cx + 0.405, 0.42, cz + s * 0.36, 0.02, 0.54, 0.62);
      b.add("pill", M, K.PALETTE.woodDeep, cx + 0.425, 0.54, cz + s * 0.16, 0.03, 0.14, 0.03);
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.81, cz, 0.86, 0.06, 1.66);
    // 뒤쪽 라면 조리기 본체 + 타이머 화면 + 모드 버튼 3개 + 온수 노즐
    const rz = cz - 0.3;
    b.add("box", M, "#F4A7B9", cx, 1.07, rz, 0.68, 0.46, 0.48);
    b.add("box", M, K.PALETTE.white, cx, 1.32, rz, 0.7, 0.06, 0.5);
    b.add("box", G, "#FFE8A3", cx, 1.18, rz + 0.245, 0.44, 0.16, 0.03);
    const bCols = [K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.sky];
    for (let i = 0; i < 3; i++) {
      b.add("dome", M, bCols[i], cx - 0.15 + i * 0.15, 1.03, rz + 0.245, 0.08, 0.035, 0.08, 0, Math.PI / 2, 0);
    }
    b.add("box", M, K.PALETTE.plum, cx, 1.14, rz + 0.34, 0.16, 0.08, 0.22);
    b.add("cyl", M, "#D8D2DC", cx, 1.06, rz + 0.41, 0.05, 0.09, 0.05);
    // 중앙 인덕션 화구 + 끓는 호일 용기 라면 + 계란/파 토핑 + 김
    const bz = cz + 0.18;
    b.add("disc", M, K.PALETTE.ink, cx, 0.855, bz, 0.46, 0.03, 0.46);
    b.add("ring", G, "#F7A889", cx, 0.87, bz, 0.34, 0.34, 0.18, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#EDE8E1", cx, 0.93, bz, 0.32, 0.12, 0.32);
    b.add("disc", G, "#FFB866", cx, 0.985, bz, 0.28, 0.02, 0.28);
    b.add("bush", P, "#FFE499", cx - 0.02, 1.0, bz, 0.22, 0.07, 0.22);
    b.add("disc", P, K.PALETTE.white, cx + 0.05, 1.02, bz + 0.04, 0.11, 0.015, 0.11);
    b.add("ball", P, "#F7B84B", cx + 0.05, 1.032, bz + 0.04, 0.055, 0.03, 0.055);
    b.add("bush", P, K.PALETTE.white, cx - 0.04, 1.13, bz - 0.02, 0.18, 0.11, 0.18);
    // 앞쪽 셀프 코너: 쌓인 컵라면 3개 + 젓가락 통 + 파 토핑 그릇 + 쓰레기 투입구
    const fz = cz + 0.6;
    b.add("cyl", P, K.PALETTE.pink, cx - 0.22, 0.91, fz, 0.18, 0.14, 0.18);
    b.add("cyl", P, K.PALETTE.butter, cx - 0.22, 1.03, fz, 0.17, 0.12, 0.17);
    b.add("cyl", P, K.PALETTE.sky, cx - 0.22, 1.14, fz, 0.16, 0.11, 0.16);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.24, 0.93, fz - 0.02, 0.14, 0.18, 0.14);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.22, 1.05, fz - 0.03, 0.022, 0.16, 0.022, 0, 0, 0.18);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.26, 1.05, fz - 0.01, 0.022, 0.16, 0.022, 0, 0, -0.15);
    b.add("cyl", M, K.PALETTE.white, cx + 0.02, 0.89, fz + 0.06, 0.18, 0.09, 0.18);
    b.add("dome", P, K.PALETTE.leafDeep, cx + 0.02, 0.93, fz + 0.06, 0.14, 0.05, 0.14);
    b.add("box", M, K.PALETTE.plum, cx, 0.56, cz + 0.795, 0.42, 0.14, 0.03);
  },

  sound_panel(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.42, 1.78);
    // 벽 부착형 얇은 스튜디오 흡음 패널: 브래킷 4개 + 오크 프레임 + 어두운 펠트 바탕
    for (let sy = 0; sy < 2; sy++) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("box", M, K.PALETTE.plum, cx - 0.06, 0.28 + sy * 1.16, cz + sz * 0.74, 0.14, 0.07, 0.1);
      }
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.87, cz, 0.12, 1.66, 1.76);
    b.add("box", M, K.PALETTE.plum, cx + 0.01, 0.87, cz, 0.13, 1.54, 1.64);
    // 전면(+X) 3x4 체커보드 민트·세이지 3D 흡음 폼 타일 12개
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const even = (r + c) % 2 === 0;
        const py = 0.38 + r * 0.49;
        const pz = cz - 0.58 + c * 0.385;
        b.add("box", P, even ? K.PALETTE.mint : "#9CD1BE", cx + 0.09 + (even ? 0.02 : 0), py, pz, even ? 0.07 : 0.045, 0.42, 0.33);
      }
    }
    // 후면(-X) 세로 원목 음향 디퓨저 슬랫 5줄
    for (let i = 0; i < 5; i++) {
      b.add("box", M, K.PALETTE.woodWarm, cx - 0.075, 0.87, cz - 0.64 + i * 0.32, 0.035, 1.5, 0.12);
    }
    // 상단 데시벨 센서 바 + LED 3개 + 4모서리 브라스 고정 나사
    b.add("box", M, K.PALETTE.plum, cx + 0.02, 1.72, cz, 0.16, 0.08, 0.34);
    b.add("ball", G, K.PALETTE.mint, cx + 0.1, 1.72, cz - 0.09, 0.038, 0.038, 0.038);
    b.add("ball", G, K.PALETTE.mint, cx + 0.1, 1.72, cz, 0.038, 0.038, 0.038);
    b.add("ball", G, K.PALETTE.butter, cx + 0.1, 1.72, cz + 0.09, 0.038, 0.038, 0.038);
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("disc", M, K.PALETTE.butter, cx + 0.07, 0.87 + sy * 0.77, cz + sz * 0.82, 0.055, 0.015, 0.055, 0, 0, Math.PI / 2);
      }
    }
  },

  partition(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.72, 1.82);
    // 이동식 자립 칸막이: T자형 다리 2개 + 바닥 받침 발 2개 + 바퀴 4개
    for (let sz = -1; sz <= 1; sz += 2) {
      b.add("box", M, K.PALETTE.cream, cx, 0.075, cz + sz * 0.66, 0.66, 0.06, 0.14);
      b.add("box", M, "#8E84A4", cx, 0.035, cz + sz * 0.66, 0.42, 0.03, 0.16);
      for (let sx = -1; sx <= 1; sx += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.26, 0.03, cz + sz * 0.66, 0.07, 0.06, 0.07);
      }
    }
    // 크림 알루미늄 외곽 프레임 + 상단 캡·기둥 끝 캡 3개 + 중간 이음 띠 2줄
    b.add("pill", M, K.PALETTE.cream, cx, 0.88, cz - 0.82, 0.12, 1.62, 0.12);
    b.add("pill", M, K.PALETTE.cream, cx, 0.88, cz + 0.82, 0.12, 1.62, 0.12);
    b.add("dome", M, "#B8B4C8", cx, 1.71, cz - 0.82, 0.14, 0.08, 0.14);
    b.add("dome", M, "#B8B4C8", cx, 1.71, cz + 0.82, 0.14, 0.08, 0.14);
    b.add("box", M, K.PALETTE.cream, cx, 0.14, cz, 0.14, 0.08, 1.68);
    b.add("box", M, K.PALETTE.cream, cx, 1.18, cz, 0.15, 0.07, 1.66);
    b.add("box", M, "#B8B4C8", cx + 0.075, 1.18, cz, 0.02, 0.04, 1.62);
    b.add("box", M, "#B8B4C8", cx - 0.075, 1.18, cz, 0.02, 0.04, 1.62);
    b.add("box", M, K.PALETTE.cream, cx, 1.68, cz, 0.14, 0.08, 1.68);
    b.add("box", M, "#B8B4C8", cx, 1.725, cz, 0.16, 0.025, 1.68);
    // 하단 파스텔 핑크 패브릭 흡음 보드 + 세로 퀼팅 리브 4줄
    b.add("box", P, "#F4B8CC", cx, 0.66, cz, 0.12, 0.96, 1.56);
    for (let i = 0; i < 4; i++) {
      b.add("pill", P, "#F7CAD9", cx, 0.66, cz - 0.54 + i * 0.36, 0.15, 0.86, 0.16);
    }
    // 측면 크림 수납 포켓 + 노란 안내지
    b.add("box", P, K.PALETTE.cream, cx + 0.09, 0.78, cz - 0.32, 0.05, 0.24, 0.3);
    b.add("box", P, K.PALETTE.butter, cx + 0.095, 0.9, cz - 0.32, 0.025, 0.14, 0.22);
    // 상단 반투명 유리창 + 세로 창살 2개
    b.add("box", GL, "#DFF3FB", cx, 1.43, cz, 0.05, 0.42, 1.54);
    b.add("box", M, K.PALETTE.cream, cx, 1.43, cz - 0.48, 0.08, 0.42, 0.05);
    b.add("box", M, K.PALETTE.cream, cx, 1.43, cz + 0.48, 0.08, 0.42, 0.05);
    // 상단 레일에 걸린 미니 화분 포인트
    b.add("cyl", M, K.PALETTE.white, cx, 1.75, cz + 0.5, 0.16, 0.12, 0.16);
    b.add("bush", P, K.PALETTE.leaf, cx, 1.84, cz + 0.5, 0.2, 0.14, 0.2);
  },

  partition2(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.84, 1.86);
    // 두껍고 고급스러운 프리미엄 방음 파티션: 월넛 중량 받침대 + 골드 칼라
    b.add("box", M, "#8C624A", cx, 0.06, cz, 0.62, 0.12, 1.8);
    b.add("box", M, "#F2C96B", cx, 0.145, cz, 0.48, 0.05, 1.74);
    // 두꺼운 라벤더 벨벳 흡음 코어 + 플루티드 세로 리브 5줄
    b.add("box", P, "#B5A0D0", cx, 0.6, cz, 0.34, 0.86, 1.66);
    for (let i = 0; i < 5; i++) {
      b.add("pill", P, K.PALETTE.lavender, cx, 0.6, cz - 0.56 + i * 0.28, 0.39, 0.78, 0.2);
    }
    // 좌우 두꺼운 월넛 기둥 + 골드 기둥머리 + 중간 월넛/골드 허리선
    for (let sz = -1; sz <= 1; sz += 2) {
      b.add("box", M, "#A97E5D", cx, 0.92, cz + sz * 0.8, 0.4, 1.52, 0.16);
      b.add("box", M, "#F2C96B", cx, 1.6, cz + sz * 0.8, 0.42, 0.045, 0.18);
    }
    b.add("box", M, "#A97E5D", cx, 1.06, cz, 0.42, 0.09, 1.76);
    b.add("box", M, "#F2C96B", cx, 1.06, cz, 0.435, 0.025, 1.72);
    b.add("star", M, K.PALETTE.butter, cx + 0.225, 1.06, cz, 0.11, 0.11, 0.02, Math.PI / 2, 0, 0);
    // 상단 이중 방음 유리창 + 내부 원목 음향 루버 3개 + 골드 창틀
    b.add("box", GL, K.PALETTE.sky, cx - 0.11, 1.35, cz, 0.035, 0.48, 1.44);
    b.add("box", GL, K.PALETTE.sky, cx + 0.11, 1.35, cz, 0.035, 0.48, 1.44);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, K.PALETTE.woodWarm, cx, 1.35, cz + i * 0.38, 0.12, 0.46, 0.06);
    }
    b.add("box", M, "#F2C96B", cx, 1.12, cz, 0.34, 0.035, 1.48);
    b.add("box", M, "#F2C96B", cx, 1.58, cz, 0.34, 0.035, 1.48);
    // 상단 월넛 크라운 몰딩 + 골드 캡 + 양면 무드 간접등 라인
    b.add("box", M, "#8C624A", cx, 1.66, cz, 0.44, 0.1, 1.82);
    b.add("box", M, "#F2C96B", cx, 1.73, cz, 0.38, 0.04, 1.74);
    b.add("pill", G, "#FFF2C2", cx - 0.19, 1.6, cz, 0.035, 1.48, 0.035, 0, Math.PI / 2, 0);
    b.add("pill", G, "#FFF2C2", cx + 0.19, 1.6, cz, 0.035, 1.48, 0.035, 0, Math.PI / 2, 0);
  },

  white_noise(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.78, 0.78);
    // 낮은 3발 원목 스툴 받침 + 바닥 감긴 전원선
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4;
      b.add("cyl", M, K.PALETTE.woodDeep, cx + Math.cos(a) * 0.22, 0.11, cz + Math.sin(a) * 0.22, 0.055, 0.22, 0.055, -a, 0.14, 0);
    }
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.22, cz, 0.66, 0.05, 0.66);
    b.add("ring", M, K.PALETTE.plum, cx - 0.14, 0.03, cz - 0.12, 0.18, 0.18, 0.14, 0, Math.PI / 2, 0);
    // 크림·라벤더 원통형 화이트노이즈 본체 + 무드등 링 + 패브릭 스피커 망
    const mx = cx - 0.05;
    b.add("cyl", M, K.PALETTE.cream, mx, 0.33, cz, 0.46, 0.16, 0.46);
    b.add("ring", G, "#D4F4E7", mx, 0.41, cz, 0.47, 0.47, 0.2, 0, Math.PI / 2, 0);
    b.add("cyl", P, K.PALETTE.lavender, mx, 0.46, cz, 0.44, 0.09, 0.44);
    b.add("dome", P, "#D8C9EE", mx, 0.5, cz, 0.42, 0.06, 0.42);
    // 상단 볼륨 노브 + 사운드 프리셋 버튼 4개 + 전면 파형 표시등
    b.add("cyl", M, K.PALETTE.white, mx, 0.555, cz, 0.12, 0.04, 0.12);
    b.add("ball", M, K.PALETTE.butter, mx + 0.03, 0.578, cz + 0.02, 0.025, 0.018, 0.025);
    const pCols = [K.PALETTE.sky, K.PALETTE.mint, K.PALETTE.pink, K.PALETTE.butter];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      b.add("dome", M, pCols[i], mx + Math.cos(a) * 0.14, 0.53, cz + Math.sin(a) * 0.14, 0.055, 0.025, 0.055);
    }
    b.add("pill", G, K.PALETTE.sky, mx, 0.34, cz + 0.23, 0.025, 0.14, 0.025, 0, 0, Math.PI / 2);
    // 스툴 옆 미니 아로마 디퓨저 병 + 리드 스틱 2개
    b.add("cyl", M, K.PALETTE.pink, cx + 0.22, 0.3, cz + 0.1, 0.1, 0.11, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.21, 0.4, cz + 0.09, 0.014, 0.14, 0.014, 0, 0, 0.2);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.4, cz + 0.11, 0.014, 0.14, 0.014, 0, 0, -0.2);
  },

  air_purifier(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.85, 0.85);
    // 하부 플럼 받침 + 360도 크림 흡기 드럼 + 흡기 슬롯 6개
    b.add("disc", M, K.PALETTE.plum, cx, 0.03, cz, 0.62, 0.06, 0.62);
    b.add("cyl", M, K.PALETTE.cream, cx, 0.32, cz, 0.66, 0.52, 0.66);
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36;
      b.add("pill", M, "#D8CFC7", cx + Math.sin(a) * 0.33, 0.32, cz + Math.cos(a) * 0.33, 0.03, 0.36, 0.025, a, 0, 0);
    }
    // 전면 HEPA 필터 확인용 유리창 + 내부 민트 필터
    b.add("box", P, K.PALETTE.mint, cx, 0.32, cz + 0.315, 0.22, 0.28, 0.04);
    b.add("box", GL, "#DFF3FB", cx, 0.32, cz + 0.34, 0.26, 0.32, 0.025);
    // 중앙 공기질 발광 링 칼라 + 상단 크림 타워 + 원형 터치 디스플레이
    b.add("cyl", M, K.PALETTE.plum, cx, 0.61, cz, 0.58, 0.08, 0.58);
    b.add("ring", G, "#A8F0D8", cx, 0.61, cz, 0.64, 0.64, 0.22, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.white, cx, 0.82, cz, 0.62, 0.34, 0.62);
    b.add("disc", M, K.PALETTE.plum, cx, 0.82, cz + 0.31, 0.24, 0.03, 0.24, 0, Math.PI / 2, 0);
    b.add("ring", G, "#9EE6FA", cx, 0.82, cz + 0.328, 0.16, 0.16, 0.16);
    b.add("ball", G, K.PALETTE.mint, cx, 0.82, cz + 0.328, 0.055, 0.055, 0.04);
    // 상단 토출 그릴 + 기울어진 클린 부스터 팬 + 발광 링 + 측면 가죽 손잡이
    b.add("ring", M, K.PALETTE.mint, cx, 0.99, cz, 0.62, 0.62, 0.22, 0, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.plum, cx, 0.995, cz, 0.52, 0.035, 0.52);
    b.add("cyl", M, K.PALETTE.cream, cx, 1.045, cz, 0.08, 0.1, 0.08);
    b.add("disc", M, K.PALETTE.white, cx, 1.1, cz, 0.48, 0.055, 0.48, 0, 0.18, 0);
    b.add("ring", G, "#BFE6F5", cx, 1.132, cz + 0.005, 0.42, 0.42, 0.18, 0, Math.PI / 2 + 0.18, 0);
    for (let i = -1; i <= 1; i++) {
      b.add("pill", M, K.PALETTE.sky, cx, 1.13, cz + i * 0.1, 0.025, 0.32, 0.025, 0, 0.18, Math.PI / 2);
    }
    b.add("band", P, "#D6AA88", cx + 0.32, 0.84, cz, 0.16, 0.16, 0.14, 0, 0, -Math.PI / 2);
  },

  // ── 4차(2026-12-08): PC 자리 — 인자 o(등급·구역색·1인 부스·길드 원형·밤), 게임이 좌석 방향으로 돌려 부른다 (렌더러 drawPcSeat) ──
  pc_seat(b, cx, cz, w, d, M, P, K, season, o = {}) {
    // 모니터 틀·의자 뼈대: 진한 자두색(#5E5370)이 파스텔 매장에서 튀어 한 톤 밝은 회보라로 (12-08)
    const FRAME = "#8A80A0", FRAME_DEEP = "#766C8C";
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const tier = o.tier || 1;
    const tint = o.tint || K.PALETTE.lavender;
    const accent = o.accent || K.PALETTE.lavender;
    const chz = cz + d / 2 + 0.5;

    // 1. 책상 · 뒤쪽 파티션 · 음료 소품 (원형 테이블이 아닐 때)
    if (!o.round) {
      if (M === "std") K.softShadow(b, cx, cz, w + 0.5, d + 0.45);
      b.add("box", M, K.PALETTE.woodWarm, cx, 0.74, cz, w * 0.96, 0.075, d * 0.9);
      for (let side = -1; side <= 1; side += 2) {
        b.add("box", M, accent, cx + w * 0.44 * side, 0.36, cz, 0.08, 0.7, d * 0.8);
      }
      b.add("box", M, K.PALETTE.plum, cx, 0.24, cz - d * 0.34, w * 0.86, 0.14, 0.06);
      // 뒤쪽 흡음 파티션 + 상단 크림 레일 + 중앙 패브릭 보드
      const pz = cz - (d / 2 + 0.05);
      b.add("box", P, accent, cx, 0.96, pz, w * 0.96, 0.98, 0.07);
      b.add("box", M, K.PALETTE.cream, cx, 1.47, pz, w, 0.06, 0.11);
      b.add("box", P, K.PALETTE.cream, cx, 1.18, pz + 0.042, w * 0.82, 0.34, 0.02);
      // 일반 좌석 왼쪽 코너 아이스 음료컵 + 빨대
      if (!o.solo) {
        const dx = cx - w * 0.36;
        const dz = cz - d * 0.16;
        b.add("cyl", M, K.PALETTE.pink, dx, 0.845, dz, 0.1, 0.14, 0.1);
        b.add("cyl", M, K.PALETTE.white, dx + 0.01, 0.94, dz, 0.018, 0.1, 0.018, 0, 0, -0.18);
      }
    }

    // 2. 모니터 (게임 화면 위치: cx, 1.16, cz - 0.2*d / 두께 0.07 이하 유지)
    const mz = cz - d * 0.2;
    b.add("disc", M, FRAME, cx, 0.79, mz, 0.42, 0.03, 0.26);
    b.add("cyl6", M, FRAME, cx, 0.9, mz - 0.02, 0.09, 0.24, 0.09);
    b.add("box", M, FRAME, cx, 1.16, mz, 1.0, 0.62, 0.065);
    b.add("box", M, tier >= 2 ? tint : K.PALETTE.cream, cx, 0.865, mz + 0.004, 0.98, 0.035, 0.068);
    if (tier >= 3) {
      b.add("pill", G, tint, cx, 1.485, mz + 0.015, 0.045, 0.56, 0.045, 0, 0, Math.PI / 2);
    }

    // 3. 장패드 · 기계식 키보드 · 게이밍 마우스
    const kz = cz + d * 0.24;
    const padW = Math.min(1.26, w * 0.78);
    const padD = Math.min(0.4, d * 0.36);
    const kbW = Math.min(0.66, w * 0.42);
    b.add("box", P, "#4A4560", cx + 0.06, 0.785, kz, padW, 0.015, padD);
    b.add("box", M, tier >= 2 ? K.PALETTE.plum : K.PALETTE.cream, cx - 0.1, 0.805, kz, kbW, 0.032, 0.21);
    b.add("box", tier >= 3 ? G : P, tier >= 3 ? tint : K.PALETTE.white, cx - 0.1, 0.824, kz, kbW * 0.9, 0.018, 0.16);
    const mx = cx + padW * 0.5 - 0.14;
    b.add("pill", M, K.PALETTE.white, mx, 0.81, kz, 0.11, 0.14, 0.06, 0, Math.PI / 2, 0);
    b.add("ball", tier >= 2 ? G : M, tint, mx, 0.835, kz - 0.03, 0.035, 0.025, 0.035);

    // 4. PC 본체 (게임 LED 위치: cx + 0.32*w, 0.48, cz + 0.24 기준 정렬)
    const tx = cx + w * 0.32;
    const tz = cz - 0.05;
    b.add("box", M, tint, tx, 0.31, tz, 0.3, 0.6, 0.54);
    b.add("box", M, K.PALETTE.plum, tx, 0.615, tz, 0.24, 0.02, 0.44);
    b.add("box", M, K.PALETTE.ink, tx, 0.31, tz + 0.27, 0.24, 0.52, 0.02);
    b.add("box", GL, "#DFF3FB", tx - 0.155, 0.33, tz, 0.02, 0.46, 0.42);
    if (tier >= 2) {
      b.add("ring", G, tint, tx, 0.22, tz + 0.282, 0.15, 0.15, 0.12);
    }
    if (tier >= 3) {
      b.add("ring", G, K.PALETTE.butter, tx, 0.39, tz + 0.282, 0.15, 0.15, 0.12);
    }

    // 5. 헤드셋 (Lv.2 이상, 책상 옆판 거치)
    if (tier >= 2 && !o.round) {
      const hx = cx + w * 0.44 + 0.06;
      b.add("band", M, K.PALETTE.plum, hx, 0.5, cz, 0.28, 0.28, 0.18, Math.PI / 2, 0, 0);
      b.add("ball", P, tint, hx + 0.02, 0.41, cz, 0.11, 0.15, 0.15);
    }

    // 6. 1인 집중 부스 (양옆 칸막이 벽 + 밤에 켜지는 스탠드 조명)
    if (o.solo) {
      const len = d + 0.5 + 0.75;
      const mid = len / 2 - d / 2;
      for (let side = -1; side <= 1; side += 2) {
        const wx = cx + (w / 2 + 0.06) * side;
        b.add("box", P, accent, wx, 0.68, cz + mid, 0.09, 1.36, len);
        b.add("box", M, K.PALETTE.cream, wx, 1.38, cz + mid, 0.15, 0.06, len + 0.04);
      }
      const lx = cx - w * 0.34;
      const lz = cz - d * 0.16;
      b.add("cyl", M, K.PALETTE.cream, lx, 0.8, lz, 0.18, 0.04, 0.18);
      b.add("pill", M, K.PALETTE.cream, lx, 1.03, lz, 0.045, 0.46, 0.045);
      b.add("cone", o.night ? G : P, o.night ? "#FFE7B0" : K.PALETTE.butter, lx, 1.29, lz, 0.3, 0.18, 0.3);
    }

    // 7. 의자 밑 둥근 러그 + 게이밍 의자 (방석 윗면 y ≈ 0.55)
    b.add("disc", P, o.rug || K.PALETTE.cream, cx, 0.022, chz, Math.min(1.56, w * 0.85), 0.018, 1.5);
    if (M === "std") K.softShadow(b, cx, chz, 1.05, 1.05, 0.045);
    b.add("cyl5", M, FRAME, cx, 0.055, chz, 0.68, 0.06, 0.68);
    b.add("cyl", M, FRAME_DEEP, cx, 0.24, chz, 0.09, 0.34, 0.09);
    b.add("box", M, FRAME, cx, 0.41, chz, 0.64, 0.06, 0.6);
    b.add("dome", P, tint, cx, 0.43, chz, 0.7, 0.12, 0.66);
    for (let side = -1; side <= 1; side += 2) {
      b.add("pill", M, FRAME, cx + side * 0.36, 0.58, chz + 0.04, 0.1, 0.42, 0.1, 0, Math.PI / 2, 0);
    }
    b.add("box", P, tint, cx, 0.86, chz + 0.28, 0.58, 0.78, 0.14, 0, 0.1, 0);
    b.add("box", P, K.PALETTE.cream, cx, 0.84, chz + 0.255, 0.3, 0.62, 0.12, 0, 0.1, 0);
    b.add("pill", P, K.PALETTE.white, cx, 1.15, chz + 0.27, 0.16, 0.42, 0.16, 0, 0.1, Math.PI / 2);
    if (tier >= 2) {
      for (let side = -1; side <= 1; side += 2) {
        b.add("pill", P, FRAME, cx + side * 0.29, 0.9, chz + 0.25, 0.12, 0.66, 0.14, 0, 0.1, 0);
      }
    }
  },
  // ── 5차(2026-12-08): 매점 주방 고정 설비 — 렌더러 drawFixture가 돌리지 않고 제자리에 부른다 (+Z = 카메라 쪽, -Z = 홀) ──
  snack_pickup(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.4, 1.35);
    // 긴 라벤더·크림 픽업 카운터 본체 + 상판 + 걸레받이
    b.add("box", M, K.PALETTE.plum, cx, 0.06, cz, w - 0.12, 0.12, 0.78);
    b.add("box", M, K.PALETTE.lavender, cx, 0.55, cz, w - 0.04, 0.86, 0.84);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.97, cz, w, 0.03, 0.88);
    b.add("box", M, K.PALETTE.cream, cx, 1.02, cz, w, 0.08, 0.9);
    // 홀(-Z) 쪽 파스텔 포인트 패널 + 주방(+Z) 쪽 수납장 문 2개
    b.add("box", M, "#B5A0D0", cx, 0.54, cz - 0.425, w - 0.24, 0.62, 0.025);
    const tileCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky];
    for (let i = 0; i < 4; i++) {
      b.add("box", M, tileCols[i], cx - w / 2 + 1.3 + (i * (w - 2.6)) / 3, 0.54, cz - 0.442 + (i % 2) * 0.006, 0.72, 0.46, 0.02); // 겹치는 타일은 앞뒤로 엇갈려 깜빡임 방지
    }
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.cream, cx + s * 2.4, 0.52, cz + 0.425, 3.6, 0.66, 0.02);
      b.add("pill", M, K.PALETTE.woodDeep, cx + s * 2.4, 0.66, cz + 0.445, 0.035, 0.36, 0.035, 0, 0, Math.PI / 2);
    }
    // 좌측 서빙 쟁반 + 라면 그릇 + 아이스 음료 + 냅킨 통
    b.add("box", M, K.PALETTE.woodWarm, cx - 2.5, 1.08, cz, 1.54, 0.035, 0.62);
    b.add("box", P, K.PALETTE.cream, cx - 2.5, 1.1, cz, 1.38, 0.014, 0.5);
    b.add("cyl", M, "#F7A889", cx - 2.86, 1.19, cz - 0.02, 0.42, 0.18, 0.42);
    b.add("disc", M, "#FFE099", cx - 2.86, 1.285, cz - 0.02, 0.36, 0.02, 0.36);
    b.add("ball", P, K.PALETTE.white, cx - 2.8, 1.3, cz + 0.03, 0.11, 0.04, 0.11);
    b.add("ball", P, K.PALETTE.leafDeep, cx - 2.94, 1.3, cz - 0.06, 0.08, 0.04, 0.08);
    b.add("pill", M, K.PALETTE.woodDeep, cx - 2.86, 1.31, cz + 0.12, 0.022, 0.38, 0.022, 0.2, 0, Math.PI / 2);
    b.add("cyl", GL, K.PALETTE.sky, cx - 2.02, 1.21, cz + 0.08, 0.18, 0.24, 0.18);
    b.add("cyl", P, "#A8CCE6", cx - 2.02, 1.19, cz + 0.08, 0.14, 0.18, 0.14);
    b.add("cyl", M, K.PALETTE.pink, cx - 1.99, 1.36, cz + 0.08, 0.02, 0.14, 0.02, 0, 0, -0.2);
    b.add("box", M, K.PALETTE.mint, cx - 3.85, 1.16, cz, 0.28, 0.2, 0.22);
    b.add("box", P, K.PALETTE.white, cx - 3.85, 1.24, cz, 0.22, 0.12, 0.14);
    // 중앙 호출벨 + 진동벨 충전기 + 기울어진 메뉴 스탠드
    b.add("disc", M, K.PALETTE.plum, cx - 0.65, 1.08, cz + 0.1, 0.26, 0.04, 0.26);
    b.add("dome", M, K.PALETTE.butter, cx - 0.65, 1.1, cz + 0.1, 0.21, 0.11, 0.21);
    b.add("ball", M, K.PALETTE.white, cx - 0.65, 1.215, cz + 0.1, 0.05, 0.03, 0.05);
    b.add("box", M, K.PALETTE.plum, cx - 0.05, 1.09, cz + 0.06, 0.34, 0.06, 0.26);
    b.add("disc", M, K.PALETTE.pink, cx - 0.05, 1.14, cz + 0.06, 0.22, 0.035, 0.22);
    b.add("disc", M, K.PALETTE.pink, cx - 0.05, 1.18, cz + 0.06, 0.22, 0.035, 0.22);
    b.add("ball", G, K.PALETTE.mint, cx + 0.08, 1.13, cz + 0.16, 0.035, 0.035, 0.035);
    b.add("box", M, K.PALETTE.woodWarm, cx + 1.0, 1.28, cz, 0.84, 0.44, 0.08, 0, -0.24, 0);
    b.add("box", G, "#FFF4D2", cx + 1.0, 1.29, cz - 0.046, 0.72, 0.34, 0.02, 0, -0.24, 0);
    b.add("box", M, K.PALETTE.pink, cx + 0.84, 1.34, cz - 0.06, 0.28, 0.07, 0.015, 0, -0.24, 0);
    b.add("box", M, K.PALETTE.mint, cx + 1.16, 1.24, cz - 0.06, 0.28, 0.07, 0.015, 0, -0.24, 0);
    // 우측 유리 베이커리 돔 쇼케이스 + 빵 2종 + 미니 화분
    b.add("disc", M, K.PALETTE.woodWarm, cx + 2.85, 1.08, cz, 0.62, 0.04, 0.62);
    b.add("ball", P, K.PALETTE.peach, cx + 2.74, 1.16, cz - 0.04, 0.24, 0.14, 0.2);
    b.add("dome", P, "#F4B8CC", cx + 2.96, 1.1, cz + 0.06, 0.2, 0.14, 0.2);
    b.add("dome", GL, "#DFF3FB", cx + 2.85, 1.1, cz, 0.56, 0.32, 0.56);
    b.add("ball", M, K.PALETTE.butter, cx + 2.85, 1.43, cz, 0.07, 0.06, 0.07);
    b.add("cyl", M, K.PALETTE.cream, cx + 4.25, 1.16, cz, 0.22, 0.2, 0.22);
    b.add("bush", P, K.PALETTE.leaf, cx + 4.25, 1.32, cz, 0.3, 0.22, 0.3);
  },

  snack_pos(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.28, 1.28);
    // 계산대 본체 (서쪽 -0.56 이내 유지)
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, 0.98, 0.1, 0.98);
    b.add("box", M, K.PALETTE.lavender, cx, 0.54, cz, 1.04, 0.88, 1.04);
    b.add("box", M, K.PALETTE.cream, cx, 0.54, cz + 0.525, 0.84, 0.66, 0.02);
    b.add("box", M, K.PALETTE.cream, cx - 0.525, 0.54, cz, 0.02, 0.66, 0.84);
    b.add("box", M, K.PALETTE.cream, cx, 1.02, cz, 1.12, 0.08, 1.12);
    // 금전함 + 양면 POS 모니터 (손님 화면: 서쪽 -X)
    b.add("box", M, K.PALETTE.plum, cx + 0.12, 1.11, cz, 0.48, 0.1, 0.54);
    b.add("pill", M, K.PALETTE.cream, cx + 0.37, 1.11, cz, 0.03, 0.22, 0.03, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.plum, cx + 0.1, 1.24, cz, 0.1, 0.18, 0.1);
    b.add("box", M, K.PALETTE.plum, cx + 0.08, 1.38, cz, 0.16, 0.36, 0.48);
    b.add("box", G, "#C9F2E4", cx - 0.005, 1.38, cz, 0.025, 0.28, 0.4);
    b.add("box", G, "#FFE58F", cx - 0.02, 1.44, cz, 0.015, 0.06, 0.3);
    b.add("box", G, K.PALETTE.sky, cx + 0.165, 1.38, cz, 0.025, 0.26, 0.36);
    // 서쪽(-X) 카드 단말기 + 영수증 프린터 + 사탕 유리병 + 바코드 스캐너
    b.add("box", M, "#F4A7B9", cx - 0.32, 1.11, cz + 0.26, 0.22, 0.08, 0.2, 0, 0, 0.24);
    b.add("box", G, "#FFF3CF", cx - 0.33, 1.155, cz + 0.26, 0.12, 0.02, 0.12, 0, 0, 0.24);
    b.add("box", M, K.PALETTE.white, cx - 0.28, 1.12, cz - 0.14, 0.18, 0.12, 0.18);
    b.add("box", P, K.PALETTE.white, cx - 0.34, 1.2, cz - 0.14, 0.02, 0.09, 0.11, 0, 0, 0.35);
    b.add("cyl", GL, "#DFF3FB", cx - 0.32, 1.16, cz - 0.36, 0.16, 0.18, 0.16);
    b.add("ball", P, K.PALETTE.butter, cx - 0.32, 1.14, cz - 0.36, 0.11, 0.1, 0.11);
    b.add("pill", M, K.PALETTE.plum, cx + 0.24, 1.1, cz + 0.34, 0.06, 0.2, 0.06, 0.4, 0, Math.PI / 2);
    // 사장님 머리 위로 높게 세운 세로 요금판 (y = 2.0 ~ 2.86)
    const bx = cx + 0.34;
    const bz = cz - 0.42;
    b.add("cyl", M, K.PALETTE.cream, bx - 0.26, 1.6, bz, 0.065, 1.12, 0.065);
    b.add("cyl", M, K.PALETTE.cream, bx + 0.26, 1.6, bz, 0.065, 1.12, 0.065);
    b.add("box", M, K.PALETTE.woodDeep, bx, 2.42, bz, 1.04, 0.82, 0.09);
    b.add("box", M, K.PALETTE.plum, bx, 2.42, bz + 0.02, 0.94, 0.72, 0.07);
    b.add("box", G, "#FFF3DA", bx, 2.42, bz + 0.056, 0.86, 0.64, 0.02);
    b.add("box", M, K.PALETTE.pink, bx, 2.84, bz + 0.04, 1.06, 0.07, 0.18);
    b.add("ball", G, "#FFF2B2", bx - 0.28, 2.79, bz + 0.09, 0.07, 0.06, 0.07);
    b.add("ball", G, "#FFF2B2", bx + 0.28, 2.79, bz + 0.09, 0.07, 0.06, 0.07);
    const rowCols = [K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.pink];
    for (let i = 0; i < 3; i++) {
      const ry = 2.6 - i * 0.19;
      b.add("box", M, rowCols[i], bx - 0.22, ry, bz + 0.07, 0.3, 0.09, 0.015);
      b.add("box", M, "#CFC6D8", bx + 0.19, ry, bz + 0.07, 0.34, 0.05, 0.015);
    }
  },

  snack_cookline(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.35, 1.45);
    // 긴 스틸·크림 조리대 본체 + 전면 수납장 3칸 + 화구 다이얼 3개
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, w - 0.16, 0.1, 0.96);
    b.add("box", M, K.PALETTE.cream, cx, 0.51, cz, w - 0.06, 0.82, 1.04);
    b.add("box", M, "#DDE3EA", cx, 0.95, cz, w, 0.06, 1.1);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, "#EFE3D3", cx + i * 2.2, 0.48, cz + 0.525, 1.9, 0.64, 0.02);
      b.add("pill", M, "#B8C4D0", cx + i * 2.2, 0.64, cz + 0.545, 0.035, 0.34, 0.035, 0, 0, Math.PI / 2);
    }
    for (let i = 0; i < 3; i++) {
      const sx = cx - 2.25 + (i - 1) * 0.62;
      b.add("cyl", M, "#F7A889", sx, 0.85, cz + 0.535, 0.08, 0.04, 0.08, 0, Math.PI / 2, 0);
    }
    // 스토브 3구 (위치 고정: cx - 2.87 / -2.25 / -1.63, 윗면 높이 1.1~1.3, 위쪽 비움)
    b.add("box", M, K.PALETTE.ink, cx - 2.25, 0.995, cz, 2.06, 0.03, 0.84);
    const potCols = ["#F4A7B9", K.PALETTE.butter, "#F7A889"];
    const soupCols = ["#FFE499", "#FFB866", "#FFF3CF"];
    for (let i = 0; i < 3; i++) {
      const sx = cx - 2.25 + (i - 1) * 0.62;
      b.add("ring", G, "#F7A889", sx, 1.02, cz, 0.42, 0.42, 0.18, 0, Math.PI / 2, 0);
      b.add("cyl", M, potCols[i], sx, 1.12, cz, 0.38, 0.18, 0.38);
      b.add("disc", M, soupCols[i], sx, 1.215, cz, 0.33, 0.02, 0.33);
      b.add("pill", M, K.PALETTE.plum, sx, 1.16, cz + 0.25, 0.038, 0.2, 0.038, 0, Math.PI / 2, 0);
    }
    // 중앙 원목 도마 + 채소 + 식칼 + 뒤쪽 양념통 랙
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.7, 1.005, cz + 0.06, 1.1, 0.05, 0.64);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.42, 1.09, cz + 0.04, 0.26, 0.16, 0.24);
    b.add("disc", P, "#F7A889", cx + 0.68, 1.045, cz + 0.16, 0.13, 0.025, 0.13);
    b.add("disc", P, "#F28B9B", cx + 0.84, 1.045, cz + 0.12, 0.13, 0.025, 0.13);
    b.add("box", M, "#DDE3EA", cx + 1.02, 1.04, cz + 0.04, 0.1, 0.015, 0.26, 0.2);
    b.add("pill", M, K.PALETTE.plum, cx + 0.99, 1.045, cz + 0.22, 0.04, 0.14, 0.04, 0.2, Math.PI / 2, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.7, 1.04, cz - 0.36, 0.76, 0.12, 0.2);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.52, 1.14, cz - 0.36, 0.13, 0.18, 0.13);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.86, 1.14, cz - 0.36, 0.13, 0.18, 0.13);
    // 우측 피라미드 컵라면 6개 + 전기포트
    const cupCols = ["#F28B9B", K.PALETTE.butter, K.PALETTE.peach];
    for (let i = 0; i < 3; i++) {
      b.add("cyl", P, cupCols[i], cx + 2.02 + i * 0.34, 1.1, cz + 0.14, 0.27, 0.24, 0.27);
    }
    b.add("cyl", P, K.PALETTE.butter, cx + 2.19, 1.34, cz + 0.1, 0.26, 0.24, 0.26);
    b.add("cyl", P, K.PALETTE.peach, cx + 2.53, 1.34, cz + 0.1, 0.26, 0.24, 0.26);
    b.add("cyl", P, "#F28B9B", cx + 2.36, 1.1, cz - 0.22, 0.27, 0.24, 0.27);
    b.add("cyl", M, K.PALETTE.white, cx + 3.28, 1.14, cz, 0.28, 0.32, 0.28);
    b.add("dome", M, K.PALETTE.mint, cx + 3.28, 1.3, cz, 0.24, 0.08, 0.24);
    b.add("band", M, K.PALETTE.plum, cx + 3.44, 1.16, cz, 0.18, 0.18, 0.14, 0, 0, -Math.PI / 2);
  },

  snack_backbench(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.3, 1.05);
    // 긴 뒤 작업대 본체 + 스틸 상판 + 뒤 벽 백스플래시 + 상부 벽 선반
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, w - 0.14, 0.1, 0.74);
    b.add("box", M, K.PALETTE.cream, cx, 0.5, cz, w - 0.04, 0.8, 0.8);
    b.add("box", M, "#DDE3EA", cx, 0.93, cz, w, 0.06, 0.85);
    b.add("box", M, "#CFD8E2", cx, 1.08, cz + 0.405, w, 0.24, 0.04);
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.7, 1.64, cz + 0.24, 4.2, 0.05, 0.32);
    b.add("box", M, K.PALETTE.plum, cx - 1.0, 1.56, cz + 0.34, 0.08, 0.16, 0.14);
    b.add("box", M, K.PALETTE.plum, cx + 2.4, 1.56, cz + 0.34, 0.08, 0.16, 0.14);
    b.add("pill", G, "#FFF2C2", cx + 0.7, 1.6, cz + 0.22, 0.04, 2.8, 0.04, 0, 0, Math.PI / 2);
    // 좌측 싱크대 + 곡선 수전 + 세제/스펀지 + 식기 건조대
    b.add("box", M, "#B8C8D8", cx - 2.65, 0.965, cz - 0.02, 1.26, 0.04, 0.56);
    b.add("disc", M, K.PALETTE.plum, cx - 2.65, 0.988, cz - 0.02, 0.14, 0.015, 0.14);
    b.add("cyl", M, "#C8D4E0", cx - 2.65, 1.14, cz + 0.28, 0.06, 0.36, 0.06);
    b.add("arch", M, "#C8D4E0", cx - 2.65, 1.32, cz + 0.18, 0.22, 0.22, 0.18, Math.PI / 2, 0, 0);
    b.add("cyl", M, K.PALETTE.mint, cx - 3.45, 1.07, cz + 0.12, 0.12, 0.2, 0.12);
    b.add("box", P, K.PALETTE.butter, cx - 3.45, 0.99, cz - 0.14, 0.16, 0.06, 0.11);
    b.add("box", M, K.PALETTE.white, cx - 1.56, 1.02, cz, 0.56, 0.12, 0.44);
    b.add("disc", M, K.PALETTE.white, cx - 1.66, 1.14, cz, 0.34, 0.03, 0.34, 0, 0, Math.PI / 2);
    b.add("disc", M, K.PALETTE.white, cx - 1.46, 1.14, cz, 0.34, 0.03, 0.34, 0, 0, Math.PI / 2);
    // 중앙 파스텔 밀폐 재료통 3개 + 뚜껑
    const tubCols = [K.PALETTE.mint, K.PALETTE.pink, K.PALETTE.butter];
    for (let i = 0; i < 3; i++) {
      const tx = cx - 0.55 + i * 0.62;
      b.add("cyl", P, tubCols[i], tx, 1.1, cz, 0.4, 0.28, 0.4);
      b.add("disc", M, K.PALETTE.white, tx, 1.25, cz, 0.43, 0.035, 0.43);
    }
    // 우측 식자재 박스 3단 + 쌓인 도자기 접시 4장
    const boxCols = [K.PALETTE.peach, "#F28B9B", K.PALETTE.butter];
    for (let i = 0; i < 3; i++) {
      b.add("box", M, boxCols[i], cx + 1.85, 1.09 + i * 0.26, cz, 0.88 - i * 0.06, 0.24, 0.56, i * 0.08, 0, 0);
    }
    for (let i = 0; i < 4; i++) {
      b.add("disc", M, K.PALETTE.white, cx + 3.22, 0.99 + i * 0.055, cz, 0.48, 0.045, 0.48);
    }
    // 상부 선반 소스병 3개 + 수납 바구니 2개
    b.add("cyl", M, "#F4A7B9", cx - 0.8, 1.78, cz + 0.22, 0.14, 0.24, 0.14);
    b.add("cyl", M, K.PALETTE.butter, cx - 0.52, 1.77, cz + 0.22, 0.14, 0.22, 0.14);
    b.add("cyl", M, K.PALETTE.mint, cx - 0.24, 1.78, cz + 0.22, 0.14, 0.24, 0.14);
    b.add("box", P, K.PALETTE.woodWarm, cx + 1.05, 1.77, cz + 0.22, 0.72, 0.2, 0.26);
    b.add("box", P, K.PALETTE.lavender, cx + 2.0, 1.77, cz + 0.22, 0.72, 0.2, 0.26);
  },

  snack_fridge(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.25, 0.96);
    // 속이 빈 민트 냉장고 캐비닛 (앞쪽을 비워 유리문 너머로 음료가 또렷이 보이게 구성)
    b.add("box", M, K.PALETTE.plum, cx, 0.07, cz, 1.06, 0.14, 0.76);
    b.add("box", M, "#8A7D9E", cx, 0.07, cz + 0.385, 0.86, 0.06, 0.025);
    b.add("box", M, K.PALETTE.mint, cx, 1.02, cz - 0.33, 1.1, 1.76, 0.14);
    b.add("box", G, "#F2FAFF", cx, 0.96, cz - 0.25, 0.88, 1.48, 0.02);
    b.add("box", M, K.PALETTE.mint, cx - 0.5, 1.02, cz, 0.1, 1.76, 0.76);
    b.add("box", M, K.PALETTE.mint, cx + 0.5, 1.02, cz, 0.1, 1.76, 0.76);
    b.add("box", M, K.PALETTE.mint, cx, 1.8, cz, 1.1, 0.2, 0.8);
    b.add("box", G, "#FFF4CC", cx, 1.81, cz + 0.405, 0.88, 0.1, 0.025);
    b.add("box", M, K.PALETTE.white, cx, 0.17, cz + 0.04, 0.9, 0.06, 0.62);
    // 내부 선반 3단 + 음료병 12개 + 최상단 병뚜껑 4개
    const bottles = ["#F4A7B9", K.PALETTE.butter, "#A8CCE6", K.PALETTE.lavender];
    for (let row = 0; row < 3; row++) {
      const sy = 0.22 + row * 0.47;
      b.add("box", M, K.PALETTE.white, cx, sy, cz + 0.06, 0.88, 0.025, 0.54);
      for (let i = 0; i < 4; i++) {
        const bx = cx - 0.31 + i * 0.205;
        b.add("cyl", P, bottles[(i + row) % 4], bx, sy + 0.16, cz + 0.12, 0.12, 0.29, 0.12);
      }
    }
    for (let i = 0; i < 4; i++) {
      b.add("disc", M, K.PALETTE.white, cx - 0.31 + i * 0.205, 1.47, cz + 0.12, 0.075, 0.03, 0.075);
    }
    // 전면 유리문 프레임 4변 + 투명 유리판 + 세로 손잡이
    b.add("box", M, K.PALETTE.white, cx - 0.44, 0.94, cz + 0.383, 0.06, 1.5, 0.04);
    b.add("box", M, K.PALETTE.white, cx + 0.44, 0.94, cz + 0.383, 0.06, 1.5, 0.04);
    b.add("box", M, K.PALETTE.white, cx, 1.68, cz + 0.383, 0.94, 0.06, 0.04);
    b.add("box", M, K.PALETTE.white, cx, 0.2, cz + 0.383, 0.94, 0.06, 0.04);
    b.add("box", GL, "#E8F7FF", cx, 0.94, cz + 0.38, 0.84, 1.42, 0.025);
    b.add("pill", M, "#D8D2DC", cx - 0.43, 0.96, cz + 0.415, 0.045, 0.44, 0.045);
    // 냉장고 지붕 위 미니 음료 박스 + 병 2개
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.16, 1.97, cz - 0.04, 0.44, 0.14, 0.36);
    b.add("cyl", P, "#F4A7B9", cx + 0.06, 2.08, cz - 0.04, 0.1, 0.16, 0.1);
    b.add("cyl", P, K.PALETTE.mint, cx + 0.24, 2.08, cz - 0.04, 0.1, 0.16, 0.1);
  },

  // ── 6차(2026-12-08): 매점 먹자리 고정 설비 — 진열대 2번(o.alt), 원형 테이블 4번 부름. 표 크기 = 엔진 FIXED_OBSTACLES ──
  snack_shelf(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const alt = !!(o && o.alt);
    if (M === "std") K.softShadow(b, cx, cz, w, d + 0.14);
    // 3단 오픈 원목 진열대 프레임 (앞 = +Z)
    b.add("box", M, "#B88A65", cx, 0.04, cz, w - 0.04, 0.08, d - 0.04);
    b.add("box", M, "#D4AD8A", cx, 0.77, cz - d / 2 + 0.035, w - 0.06, 1.38, 0.05);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.woodWarm, cx + s * (w / 2 - 0.04), 0.77, cz, 0.07, 1.42, d - 0.02);
    }
    const shelfYs = [0.14, 0.56, 0.98, 1.44];
    for (let i = 0; i < 4; i++) {
      b.add("box", M, K.PALETTE.cream, cx, shelfYs[i], cz + 0.01, w - 0.12, 0.045, d - 0.08);
    }
    // 상단 파스텔 헤더 + 선반 앞 가격표 띠 3줄
    b.add("box", M, alt ? K.PALETTE.mint : K.PALETTE.pink, cx, 1.5, cz + d / 2 - 0.06, w - 0.08, 0.09, 0.06);
    for (let r = 0; r < 3; r++) {
      b.add("box", M, alt ? K.PALETTE.sky : K.PALETTE.butter, cx, shelfYs[r] - 0.005, cz + d / 2 - 0.035, w - 0.18, 0.03, 0.02);
    }
    // 3단 진열 상품 (1단 과자 상자 · 2단 뚜껑 컵라면 · 3단 스낵 통 + 지붕 여분 팩)
    const cols = alt
      ? [K.PALETTE.mint, K.PALETTE.sky, K.PALETTE.peach, K.PALETTE.lavender, K.PALETTE.butter]
      : ["#F4A7B9", K.PALETTE.butter, K.PALETTE.peach, "#E8929E", K.PALETTE.mint];
    for (let i = 0; i < 5; i++) {
      const ix = cx - w / 2 + 0.24 + (i * (w - 0.48)) / 4;
      b.add("box", P, cols[i % 5], ix, 0.29 + (i % 2) * 0.01, cz + 0.05 + (i % 2) * 0.01, 0.22, 0.25 + (i % 2) * 0.02, 0.24); // 겹치는 상자는 높이·앞뒤를 엇갈려 깜빡임 방지
      b.add("cyl", P, cols[(i + 1) % 5], ix, 0.69, cz + 0.06, 0.21, 0.21, 0.21);
      b.add("disc", M, K.PALETTE.white, ix, 0.805, cz + 0.06, 0.22, 0.022, 0.22);
      b.add("cyl", P, cols[(i + 2) % 5], ix, 1.13, cz + 0.05, 0.19, 0.26, 0.19);
    }
    for (let i = 0; i < 3; i++) {
      b.add("box", P, cols[(i + 3) % 5], cx - 0.46 + i * 0.46, 1.54, cz - 0.04, 0.28, 0.15, 0.22, (i - 1) * 0.12);
    }
  },

  snack_microwave(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.66, 0.9);
    // 하부장 캐비닛 (문 2개 + 손잡이 + 크림 상판)
    b.add("box", M, K.PALETTE.plum, cx, 0.04, cz, 1.54, 0.08, 0.74);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.49, cz, 1.6, 0.82, 0.8);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.cream, cx + s * 0.38, 0.49, cz + 0.405, 0.68, 0.66, 0.02);
      b.add("pill", M, K.PALETTE.woodDeep, cx + s * 0.12, 0.56, cz + 0.425, 0.03, 0.18, 0.03);
    }
    b.add("box", M, K.PALETTE.cream, cx, 0.93, cz, 1.66, 0.06, 0.86);
    // 전자레인지 본체 (4발 · 크림 바디 · 상단 통풍구 3줄)
    const mx = cx - 0.16;
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, mx + sx * 0.44, 0.975, cz + sz * 0.24, 0.07, 0.03, 0.07);
      }
    }
    b.add("box", M, K.PALETTE.white, mx, 1.25, cz, 1.06, 0.54, 0.64);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, "#D8D2DC", mx - 0.12, 1.525, cz + i * 0.1, 0.54, 0.015, 0.04);
    }
    // 오목한 조리실 창 (따뜻한 조명 · 회전 접시/그릇 · 투명 유리 · 세로 손잡이)
    b.add("box", M, K.PALETTE.ink, mx - 0.14, 1.25, cz + 0.32, 0.66, 0.44, 0.03);
    b.add("box", G, "#FFE1A0", mx - 0.14, 1.25, cz + 0.335, 0.54, 0.34, 0.02);
    b.add("disc", M, K.PALETTE.white, mx - 0.14, 1.13, cz + 0.345, 0.34, 0.02, 0.12);
    b.add("cyl", P, "#F4A7B9", mx - 0.14, 1.19, cz + 0.345, 0.2, 0.1, 0.1);
    b.add("box", GL, "#DFF3FB", mx - 0.14, 1.25, cz + 0.355, 0.56, 0.36, 0.02);
    b.add("pill", M, "#C8D0DC", mx + 0.15, 1.25, cz + 0.375, 0.045, 0.34, 0.045);
    // 우측 조작부 (녹색 타이머 액정 · 회전 다이얼 · 버튼 2개)
    b.add("box", M, "#DDE3EA", mx + 0.36, 1.25, cz + 0.325, 0.24, 0.44, 0.03);
    b.add("box", G, "#9EE6B8", mx + 0.36, 1.39, cz + 0.342, 0.18, 0.08, 0.018);
    b.add("cyl", M, K.PALETTE.plum, mx + 0.36, 1.23, cz + 0.35, 0.11, 0.05, 0.11, 0, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.white, mx + 0.36, 1.23, cz + 0.378, 0.075, 0.012, 0.075, 0, Math.PI / 2, 0);
    b.add("box", M, "#F4A7B9", mx + 0.31, 1.1, cz + 0.342, 0.08, 0.06, 0.02);
    b.add("box", M, K.PALETTE.mint, mx + 0.41, 1.1, cz + 0.342, 0.08, 0.06, 0.02);
    // 옆쪽 소품 (민트 티슈통 · 소스병 · 전자레인지 위 주방장갑)
    b.add("box", M, K.PALETTE.mint, cx + 0.58, 1.03, cz + 0.08, 0.28, 0.14, 0.32);
    b.add("dome", P, K.PALETTE.white, cx + 0.58, 1.1, cz + 0.08, 0.14, 0.08, 0.1);
    b.add("cyl", M, "#F28B9B", cx + 0.58, 1.06, cz - 0.24, 0.11, 0.2, 0.11);
    b.add("cone", M, "#F28B9B", cx + 0.58, 1.19, cz - 0.24, 0.07, 0.08, 0.07);
    b.add("box", P, K.PALETTE.pink, mx - 0.22, 1.54, cz - 0.04, 0.26, 0.04, 0.32, 0.15);
  },

  snack_water(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.7, 0.66);
    // 냉온 정수기 본체 (폭 0.50 + 우측 컵디스펜서 포함 0.66 이내 유지)
    const wx = cx - 0.05;
    b.add("box", M, K.PALETTE.plum, wx, 0.04, cz, 0.48, 0.08, 0.5);
    b.add("box", M, K.PALETTE.white, wx, 0.4, cz, 0.5, 0.64, 0.52);
    b.add("box", M, K.PALETTE.cream, wx, 0.38, cz + 0.265, 0.38, 0.48, 0.02);
    b.add("pill", M, "#C8D0DC", wx, 0.54, cz + 0.285, 0.025, 0.18, 0.025, 0, 0, Math.PI / 2);
    // 오목한 취수구 공간 + 물받이 그릴 + 온수(분홍)/냉수(하늘) 레버 + 종이컵
    b.add("box", M, "#D6E4F0", wx, 0.9, cz - 0.08, 0.48, 0.36, 0.32);
    b.add("box", M, K.PALETTE.white, wx - 0.21, 0.9, cz + 0.16, 0.08, 0.36, 0.2);
    b.add("box", M, K.PALETTE.white, wx + 0.21, 0.9, cz + 0.16, 0.08, 0.36, 0.2);
    b.add("box", M, "#B8C4D0", wx, 0.72, cz + 0.17, 0.42, 0.04, 0.2);
    b.add("box", M, K.PALETTE.plum, wx, 0.745, cz + 0.17, 0.34, 0.015, 0.14);
    b.add("cyl", M, "#F28B9B", wx - 0.1, 1.02, cz + 0.14, 0.06, 0.09, 0.06);
    b.add("box", M, "#F28B9B", wx - 0.1, 0.99, cz + 0.19, 0.05, 0.08, 0.02);
    b.add("cyl", M, "#6FA8DC", wx + 0.1, 1.02, cz + 0.14, 0.06, 0.09, 0.06);
    b.add("box", M, "#6FA8DC", wx + 0.1, 0.99, cz + 0.19, 0.05, 0.08, 0.02);
    b.add("cyl", P, K.PALETTE.white, wx + 0.1, 0.81, cz + 0.18, 0.1, 0.12, 0.1);
    b.add("disc", M, "#A8DFF8", wx + 0.1, 0.865, cz + 0.18, 0.08, 0.012, 0.08);
    // 상단 캡 + 냉온 LED + 생수통 받침 칼라
    b.add("box", M, K.PALETTE.white, wx, 1.16, cz, 0.5, 0.16, 0.54);
    b.add("ball", G, "#F28B9B", wx - 0.1, 1.16, cz + 0.275, 0.04, 0.04, 0.03);
    b.add("ball", G, "#8FD8FF", wx + 0.1, 1.16, cz + 0.275, 0.04, 0.04, 0.03);
    b.add("cyl", M, K.PALETTE.sky, wx, 1.27, cz, 0.28, 0.08, 0.28);
    // 투명 파란 생수통 (어깨 경사 · 리브 2줄 · 내부 수위 · 공기방울 · 둥근 바닥)
    b.add("cone", GL, "#7EC8F0", wx, 1.37, cz, 0.46, 0.16, 0.46, 0, Math.PI, 0);
    b.add("cyl", GL, "#7EC8F0", wx, 1.69, cz, 0.46, 0.5, 0.46);
    b.add("ring", GL, "#AEE2FA", wx, 1.56, cz, 0.47, 0.47, 0.16, 0, Math.PI / 2, 0);
    b.add("ring", GL, "#AEE2FA", wx, 1.79, cz, 0.47, 0.47, 0.16, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#94D5F6", wx, 1.62, cz, 0.38, 0.36, 0.38);
    b.add("ball", G, "#E8F8FF", wx + 0.06, 1.72, cz + 0.08, 0.07, 0.07, 0.07);
    b.add("dome", GL, "#7EC8F0", wx, 1.93, cz, 0.46, 0.09, 0.46);
    // 우측 벽걸이 종이컵 디스펜서 튜브
    b.add("cyl", GL, "#DFF3FB", cx + 0.26, 0.96, cz, 0.11, 0.38, 0.11);
    b.add("cyl", P, K.PALETTE.white, cx + 0.26, 0.94, cz, 0.08, 0.28, 0.08);
    b.add("disc", M, K.PALETTE.mint, cx + 0.26, 1.155, cz, 0.12, 0.03, 0.12);
  },

  snack_sign(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 서쪽(-X)을 향한 원목 A형 입간판 이젤
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.14, 0.54, cz, 0.07, 1.06, 0.74, 0, 0, -0.18);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.16, 0.53, cz, 0.06, 1.04, 0.7, 0, 0, 0.18);
    b.add("pill", M, K.PALETTE.plum, cx, 0.24, cz - 0.32, 0.03, 0.36, 0.03, 0, 0, Math.PI / 2);
    b.add("pill", M, K.PALETTE.plum, cx, 0.24, cz + 0.32, 0.03, 0.36, 0.03, 0, 0, Math.PI / 2);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.01, 1.05, cz, 0.1, 0.78, 0.1, 0, Math.PI / 2, 0);
    // 서쪽(-X) 칠판 면 + 별 아이콘 + 3줄 파스텔 메뉴 + 분필 받침대
    b.add("box", M, K.PALETTE.plum, cx - 0.18, 0.58, cz, 0.03, 0.84, 0.62, 0, 0, -0.18);
    b.add("star", G, "#FFE58F", cx - 0.25, 0.85, cz, 0.15, 0.15, 0.025, -Math.PI / 2, 0, 0);
    const cols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint];
    for (let i = 0; i < 3; i++) {
      const ly = 0.68 - i * 0.16;
      const lx = cx - 0.225 + i * 0.028;
      b.add("box", M, cols[i], lx, ly, cz + 0.05, 0.015, 0.075, 0.36, 0, 0, -0.18);
      b.add("ball", M, K.PALETTE.cream, lx, ly, cz - 0.2, 0.035, 0.055, 0.055);
    }
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.14, 0.17, cz, 0.09, 0.04, 0.56, 0, 0, -0.18);
    b.add("pill", P, K.PALETTE.white, cx - 0.16, 0.2, cz - 0.1, 0.025, 0.1, 0.025, 0, Math.PI / 2, 0);
    b.add("pill", P, K.PALETTE.pink, cx - 0.16, 0.2, cz + 0.08, 0.025, 0.09, 0.025, 0.2, Math.PI / 2, 0);
    // 상단 리프 장식 + 옆쪽 미니 화분
    b.add("bush", P, K.PALETTE.leaf, cx + 0.01, 1.09, cz - 0.28, 0.18, 0.13, 0.18);
    b.add("ball", P, K.PALETTE.pink, cx - 0.05, 1.11, cz - 0.22, 0.08, 0.08, 0.08);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.28, 0.1, cz + 0.3, 0.2, 0.2, 0.2);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.28, 0.25, cz + 0.3, 0.26, 0.2, 0.26);
  },

  snack_return(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.96, 2.12);
    // +Z 쪽 3단 원목 쟁반 반납 랙
    const rz = cz + 0.44;
    b.add("box", M, "#B88A65", cx, 0.04, rz, 0.86, 0.08, 1.16);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.woodWarm, cx + sx * 0.38, 0.8, rz + sz * 0.52, 0.07, 1.52, 0.07);
      }
    }
    b.add("box", M, "#D4AD8A", cx + 0.39, 0.8, rz, 0.05, 1.44, 1.1);
    const trayCols = [K.PALETTE.mint, K.PALETTE.pink, K.PALETTE.butter];
    for (let i = 0; i < 3; i++) {
      const sy = 0.22 + i * 0.46;
      b.add("box", M, K.PALETTE.cream, cx, sy, rz, 0.82, 0.045, 1.1);
      b.add("box", P, trayCols[i], cx - 0.02, sy + 0.05, rz, 0.64, 0.035, 0.88);
      b.add("box", P, trayCols[(i + 1) % 3], cx - 0.02, sy + 0.095, rz, 0.62, 0.035, 0.86);
    }
    b.add("cyl", M, K.PALETTE.cream, cx - 0.06, 0.8, rz - 0.18, 0.24, 0.14, 0.24);
    b.add("cyl", M, K.PALETTE.cream, cx - 0.04, 1.26, rz + 0.18, 0.22, 0.14, 0.22);
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.56, rz, 0.88, 0.06, 1.18);
    // 상단 서쪽(-X) 반납 안내 간판
    b.add("box", M, K.PALETTE.plum, cx, 1.75, rz, 0.08, 0.32, 0.96);
    b.add("box", G, "#FFE6A8", cx - 0.045, 1.75, rz, 0.02, 0.22, 0.84);
    b.add("box", M, K.PALETTE.plum, cx - 0.06, 1.79, rz, 0.015, 0.05, 0.5);
    b.add("box", M, K.PALETTE.plum, cx - 0.06, 1.7, rz - 0.08, 0.015, 0.04, 0.34);
    // -Z 쪽 분리수거·잔반 처리대 (랙에 가리지 않게 키를 키우고 상단 투입구·후드 강조)
    const bz = cz - 0.62;
    b.add("box", M, K.PALETTE.plum, cx, 0.04, bz, 0.78, 0.08, 0.74);
    b.add("box", M, "#9ED4B1", cx, 0.45, bz, 0.82, 0.76, 0.78);
    b.add("box", M, K.PALETTE.plum, cx - 0.415, 0.6, bz, 0.04, 0.28, 0.5);
    b.add("box", M, K.PALETTE.pink, cx - 0.415, 0.36, bz, 0.03, 0.08, 0.56);
    b.add("box", M, K.PALETTE.cream, cx, 0.86, bz, 0.86, 0.06, 0.82);
    b.add("disc", M, K.PALETTE.plum, cx - 0.04, 0.895, bz - 0.14, 0.38, 0.03, 0.38);
    b.add("ring", M, "#6FBF97", cx - 0.04, 0.91, bz - 0.14, 0.4, 0.4, 0.18, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.butter, cx - 0.04, 0.98, bz + 0.2, 0.2, 0.18, 0.2);
    b.add("box", M, "#6FBF97", cx + 0.36, 1.06, bz, 0.12, 0.34, 0.78);
    b.add("disc", M, K.PALETTE.butter, cx + 0.295, 1.1, bz - 0.16, 0.14, 0.02, 0.14, 0, 0, Math.PI / 2);
    b.add("disc", M, K.PALETTE.pink, cx + 0.295, 1.1, bz + 0.16, 0.14, 0.02, 0.14, 0, 0, Math.PI / 2);
  },

  snack_bar(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz - 0.1, w + 0.2, 1.2);
    // 북쪽 벽 긴 바 테이블 (앞 +Z, 소품 높이 1.9 이하 유지)
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz - 0.18, w - 0.14, 0.1, 0.52);
    b.add("box", M, K.PALETTE.peach, cx, 0.53, cz - 0.18, w - 0.04, 0.86, 0.56);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, K.PALETTE.cream, cx + i * 2.3, 0.54, cz + 0.105, 1.9, 0.62, 0.02);
    }
    b.add("pill", M, "#E6BE68", cx, 0.2, cz + 0.16, 0.045, w - 0.24, 0.045, 0, 0, Math.PI / 2);
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.02, cz - 0.06, w, 0.09, 0.82);
    b.add("box", M, K.PALETTE.woodDeep, cx, 1.09, cz - 0.44, w, 0.08, 0.06);
    b.add("pill", G, "#FFF2C2", cx, 0.96, cz + 0.16, 0.035, w - 0.4, 0.035, 0, 0, Math.PI / 2);
    // 앞쪽(+Z 0.85) 바 스툴 5개
    const stoolCols = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.lavender, K.PALETTE.pink];
    const sz = cz + 0.85;
    for (let i = 0; i < 5; i++) {
      const sx = cx - w / 2 + 0.875 + (i * (w - 1.75)) / 4;
      if (M === "std") K.softShadow(b, sx, sz, 0.48, 0.48, 0.02);
      b.add("disc", M, "#B58A68", sx, 0.02, sz, 0.36, 0.04, 0.36);
      b.add("cyl", M, "#B58A68", sx, 0.32, sz, 0.065, 0.6, 0.065);
      b.add("ring", M, "#E6BE68", sx, 0.22, sz, 0.32, 0.32, 0.16, 0, Math.PI / 2, 0);
      b.add("dome", P, stoolCols[i], sx, 0.61, sz, 0.42, 0.13, 0.42);
    }
    // 바 상판 먹거리 소품 (라면 · 아이스 음료 · 중앙 냅킨/화병 · 토스트 접시)
    const s0 = cx - w / 2 + 0.875;
    const step = (w - 1.75) / 4;
    b.add("cyl", P, K.PALETTE.cream, s0, 1.15, cz + 0.04, 0.32, 0.16, 0.32);
    b.add("disc", M, "#FFB866", s0, 1.235, cz + 0.04, 0.26, 0.02, 0.26);
    b.add("pill", M, K.PALETTE.woodDeep, s0, 1.255, cz + 0.14, 0.02, 0.32, 0.02, 0.2, 0, Math.PI / 2);
    b.add("cyl", GL, "#BFE6F5", s0 + step, 1.18, cz + 0.04, 0.16, 0.24, 0.16);
    b.add("cyl", M, K.PALETTE.pink, s0 + step + 0.02, 1.33, cz + 0.04, 0.018, 0.12, 0.018, 0, 0, -0.2);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.14, 1.14, cz - 0.14, 0.28, 0.16, 0.22);
    b.add("box", P, K.PALETTE.white, cx - 0.14, 1.22, cz - 0.14, 0.2, 0.12, 0.12);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.2, 1.15, cz - 0.16, 0.14, 0.18, 0.14);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.2, 1.28, cz - 0.16, 0.22, 0.16, 0.22);
    b.add("disc", M, K.PALETTE.white, s0 + step * 3, 1.08, cz + 0.04, 0.38, 0.03, 0.38);
    b.add("box", P, K.PALETTE.butter, s0 + step * 3, 1.125, cz + 0.04, 0.22, 0.06, 0.22, 0.3);
    b.add("cyl", P, K.PALETTE.pink, s0 + step * 4 - 0.12, 1.15, cz + 0.04, 0.3, 0.16, 0.3);
    b.add("disc", M, "#FFE099", s0 + step * 4 - 0.12, 1.235, cz + 0.04, 0.24, 0.02, 0.24);
    b.add("cyl", GL, "#BFE6F5", s0 + step * 4 + 0.18, 1.18, cz + 0.06, 0.15, 0.22, 0.15);
  },

  snack_table(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.15, 1.15, 0.02);
    // 높은 원형 비스트로 테이블 + 상판 가장자리 진한 원목 띠 + 기둥 상단 링
    b.add("disc", M, "#A97E5D", cx, 0.025, cz, 0.62, 0.05, 0.62);
    b.add("disc", M, "#E6BE68", cx, 0.065, cz, 0.26, 0.04, 0.26);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.49, cz, 0.13, 0.84, 0.13);
    b.add("ring", M, "#E6BE68", cx, 0.22, cz, 0.48, 0.48, 0.18, 0, Math.PI / 2, 0);
    b.add("ring", M, "#A97E5D", cx, 0.87, cz, 0.24, 0.24, 0.22, 0, Math.PI / 2, 0);
    b.add("disc", M, "#B58A68", cx, 0.894, cz, 0.56, 0.04, 0.56);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.93, cz, 1.08, 0.06, 1.08);
    b.add("ring", M, "#A97E5D", cx, 0.945, cz, 1.09, 1.09, 0.22, 0, Math.PI / 2, 0);
    b.add("disc", P, K.PALETTE.cream, cx, 0.955, cz, 0.98, 0.04, 0.98);
    // 상판 소품 (중앙 냅킨/미니 화병 · 좌측 음료컵 · 우측 디저트 접시)
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.08, 1.03, cz - 0.12, 0.22, 0.12, 0.16);
    b.add("box", P, K.PALETTE.white, cx - 0.08, 1.09, cz - 0.12, 0.16, 0.08, 0.09);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.14, 1.04, cz - 0.14, 0.11, 0.14, 0.11);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.14, 1.14, cz - 0.14, 0.16, 0.12, 0.16);
    b.add("cyl", GL, "#BFE6F5", cx - 0.22, 1.07, cz + 0.14, 0.15, 0.2, 0.15);
    b.add("cyl", P, K.PALETTE.mint, cx - 0.22, 1.05, cz + 0.14, 0.11, 0.14, 0.11);
    b.add("cyl", M, K.PALETTE.pink, cx - 0.2, 1.19, cz + 0.14, 0.016, 0.1, 0.016, 0, 0, -0.2);
    b.add("disc", M, K.PALETTE.white, cx + 0.2, 0.985, cz + 0.14, 0.3, 0.025, 0.3);
    b.add("dome", P, K.PALETTE.peach, cx + 0.2, 0.998, cz + 0.14, 0.2, 0.11, 0.2);
    // 좌우 원형 스툴 2개 + 방석 하단 원목 지지 링 2개 (x = cx ± 0.75 유지)
    const seats = [[-0.75, K.PALETTE.butter], [0.75, K.PALETTE.lavender]];
    for (let i = 0; i < 2; i++) {
      const sx = cx + seats[i][0];
      const col = seats[i][1];
      if (M === "std") K.softShadow(b, sx, cz, 0.5, 0.5, 0.02);
      b.add("disc", M, "#B58A68", sx, 0.02, cz, 0.38, 0.04, 0.38);
      b.add("cyl", M, K.PALETTE.woodDeep, sx, 0.32, cz, 0.07, 0.6, 0.07);
      b.add("ring", M, "#E6BE68", sx, 0.2, cz, 0.34, 0.34, 0.16, 0, Math.PI / 2, 0);
      b.add("ring", M, "#A97E5D", sx, 0.585, cz, 0.36, 0.36, 0.18, 0, Math.PI / 2, 0);
      b.add("cyl", P, col, sx, 0.64, cz, 0.42, 0.1, 0.42);
      b.add("ring", P, K.PALETTE.white, sx, 0.64, cz, 0.43, 0.43, 0.18, 0, Math.PI / 2, 0);
      b.add("dome", P, col, sx, 0.68, cz, 0.4, 0.07, 0.4);
    }
  },

  // ── 7차(2026-12-08): 공사 중 소품·3층 라운지 — drawFixture가 방향(ry)·크기(w)를 정해 부른다 (울타리는 칸마다 o.i·o.end) ──
  build_crate(b, cx, cz, w, d, M, P, K, season) {
    const s = w / 0.66;
    const ry = 0.2;
    if (M === "std") K.softShadow(b, cx, cz, 0.78 * s, 0.78 * s);
    // 단차가 있는 원목 화물 상자 (몸통 · 상하 프레임 · 허리 띠 · 대각선 보강대)
    b.add("box", M, "#D6B08C", cx, 0.3 * s, cz, 0.54 * s, 0.54 * s, 0.54 * s, ry);
    b.add("box", M, "#B58A68", cx, 0.06 * s, cz, 0.62 * s, 0.1 * s, 0.62 * s, ry);
    b.add("box", M, "#B58A68", cx, 0.54 * s, cz, 0.62 * s, 0.1 * s, 0.62 * s, ry);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.3 * s, cz, 0.6 * s, 0.07 * s, 0.6 * s, ry);
    b.add("box", M, "#C89F7B", cx, 0.3 * s, cz, 0.58 * s, 0.07 * s, 0.57 * s, ry, 0, 0.75);
    // 윗판 뚜껑 · 가로 덧댐목 · 송장 스티커 · 노란 테이프 롤
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.6 * s, cz, 0.56 * s, 0.04 * s, 0.56 * s, ry);
    b.add("box", M, "#B58A68", cx, 0.625 * s, cz, 0.58 * s, 0.03 * s, 0.1 * s, ry);
    b.add("box", P, K.PALETTE.cream, cx, 0.622 * s, cz, 0.22 * s, 0.015 * s, 0.26 * s, ry + 0.15);
    b.add("ring", M, K.PALETTE.butter, cx + 0.12 * s, 0.648 * s, cz + 0.1 * s, 0.18 * s, 0.18 * s, 0.24 * s, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#B58A68", cx + 0.12 * s, 0.648 * s, cz + 0.1 * s, 0.09 * s, 0.045 * s, 0.09 * s);
  },

  build_cone(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.54, 0.54);
    // 2단 중량 받침 + 코랄 콘 + 2줄 반사 띠 + 상단 미니 경광등
    b.add("box", M, K.PALETTE.plum, cx, 0.03, cz, 0.42, 0.06, 0.42);
    b.add("box", M, "#E89268", cx, 0.075, cz, 0.36, 0.035, 0.36);
    b.add("ring", M, "#E0865C", cx, 0.1, cz, 0.31, 0.31, 0.18, 0, Math.PI / 2, 0);
    b.add("cone", P, "#F2A97E", cx, 0.38, cz, 0.3, 0.58, 0.3);
    b.add("cyl", M, K.PALETTE.white, cx, 0.28, cz, 0.24, 0.08, 0.24);
    b.add("cyl", M, K.PALETTE.white, cx, 0.44, cz, 0.17, 0.07, 0.17);
    b.add("ring", M, "#E89268", cx, 0.63, cz, 0.09, 0.09, 0.16, 0, Math.PI / 2, 0);
    b.add("dome", G, "#FFE58F", cx, 0.64, cz, 0.09, 0.06, 0.09);
  },

  build_fence(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const even = (o.i || 0) % 2 === 0;
    const posts = o.end ? [-1, 1] : [-1];
    // 기둥 (왼쪽 끝 -X, 마지막 칸 o.end면 오른쪽 끝 +X 추가 — 최대 10개)
    for (let i = 0; i < posts.length; i++) {
      const px = cx + (posts[i] * w) / 2;
      b.add("box", M, K.PALETTE.plum, px, 0.04, cz, 0.18, 0.08, 0.28);
      b.add("cyl6", M, K.PALETTE.white, px, 0.46, cz, 0.14, 0.82, 0.14);
      b.add("dome", M, even ? K.PALETTE.butter : K.PALETTE.peach, px, 0.87, cz, 0.15, 0.06, 0.15);
    }
    // 이웃 칸과 빈틈없이 이어지는 가로대 (상단 줄무늬 판 · 하단 판 · 상단 안전 봉)
    b.add("box", M, even ? K.PALETTE.butter : K.PALETTE.cream, cx, 0.66, cz, w, 0.2, 0.07);
    b.add("box", M, even ? K.PALETTE.cream : K.PALETTE.butter, cx, 0.66, cz, w * 0.46, 0.205, 0.082);
    b.add("box", M, even ? K.PALETTE.cream : K.PALETTE.butter, cx, 0.34, cz, w, 0.16, 0.07);
    b.add("pill", M, K.PALETTE.plum, cx, 0.84, cz, 0.045, w, 0.045, 0, 0, Math.PI / 2);
  },

  lounge_sofa(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const hex = o.hex || K.PALETTE.lavender;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.35, 1.25);
    // 월넛 다리 4개 + 골드 캡 + 하부 원목 프레임
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        const lx = cx + sx * (w / 2 - 0.18);
        const lz = cz + sz * 0.32;
        b.add("cyl", M, "#8C624A", lx, 0.06, lz, 0.09, 0.11, 0.09);
        b.add("cyl", M, "#E6BE68", lx, 0.02, lz, 0.095, 0.04, 0.095);
      }
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.13, cz, w - 0.06, 0.07, 0.82);
    // 본체 + 앞단 파이핑 + 둥근 등받이(양끝 마감 캡 2개) + 양쪽 말린 팔걸이(끝 단차 2개)
    b.add("box", P, hex, cx, 0.27, cz, w - 0.04, 0.22, 0.84);
    b.add("pill", P, K.PALETTE.cream, cx, 0.38, cz + 0.42, 0.038, w - 0.42, 0.038, 0, 0, Math.PI / 2);
    b.add("box", P, hex, cx, 0.58, cz - 0.32, w - 0.08, 0.5, 0.22);
    b.add("pill", P, hex, cx, 0.84, cz - 0.32, 0.24, w - 0.08, 0.24, 0, 0, Math.PI / 2);
    for (let s = -1; s <= 1; s += 2) {
      const ax = cx + s * (w / 2 - 0.11);
      b.add("dome", P, K.PALETTE.cream, cx + s * (w / 2 - 0.04), 0.84, cz - 0.32, 0.18, 0.05, 0.18, 0, 0, -s * Math.PI / 2);
      b.add("box", P, hex, ax, 0.44, cz + 0.02, 0.2, 0.26, 0.78);
      b.add("pill", P, hex, ax, 0.58, cz + 0.02, 0.28, 0.78, 0.28, 0, Math.PI / 2, 0);
      b.add("disc", P, K.PALETTE.white, ax, 0.58, cz + 0.415, 0.22, 0.03, 0.22, 0, Math.PI / 2, 0);
      b.add("pill", P, K.PALETTE.cream, ax, 0.58, cz + 0.4, 0.08, 0.16, 0.08, 0, 0, Math.PI / 2);
    }
    // 3인 크림 방석(중앙 단추 3개 추가) + 단추 달린 등쿠션
    const cw = (w - 0.42) / 3;
    for (let i = -1; i <= 1; i++) {
      const qx = cx + i * cw;
      b.add("box", P, K.PALETTE.cream, qx, 0.43, cz + 0.07, cw - 0.04, 0.12, 0.64);
      b.add("dome", P, K.PALETTE.white, qx, 0.48, cz + 0.07, cw - 0.08, 0.06, 0.6);
      b.add("dome", P, "#DFD3C3", qx, 0.51, cz + 0.07, 0.07, 0.03, 0.07);
      b.add("dome", P, K.PALETTE.white, qx, 0.58, cz - 0.12, cw - 0.08, 0.28, 0.24, 0, 0.32, 0);
      b.add("ball", P, K.PALETTE.butter, qx, 0.66, cz - 0.08, 0.06, 0.06, 0.04);
    }
    // 왼쪽 팔걸이 니트 담요 + 포인트 쿠션 3종 (민트 · 하늘 볼스터 · 분홍 하트)
    b.add("box", P, K.PALETTE.butter, cx - w / 2 + 0.11, 0.68, cz + 0.08, 0.24, 0.04, 0.38);
    b.add("box", P, "#EBC465", cx - w / 2 - 0.01, 0.48, cz + 0.08, 0.04, 0.38, 0.38);
    b.add("box", P, K.PALETTE.white, cx - w / 2 - 0.015, 0.36, cz + 0.08, 0.045, 0.05, 0.38);
    b.add("ball", P, K.PALETTE.mint, cx - w / 2 + 0.36, 0.6, cz - 0.02, 0.26, 0.28, 0.26, 0.3, 0, 0.2);
    b.add("pill", P, K.PALETTE.sky, cx, 0.56, cz - 0.02, 0.15, 0.34, 0.15, 0, 0, Math.PI / 2);
    b.add("heart", P, K.PALETTE.pink, cx + w / 2 - 0.36, 0.6, cz - 0.02, 0.3, 0.28, 0.1, -0.35, -0.22, 0);
  },

  lounge_table(b, cx, cz, w, d, M, P, K, season) {
    // 4단 타원형 파스텔 러그 + 모서리 폼폼 4개
    b.add("disc", P, K.PALETTE.lavender, cx, 0.015, cz, 2.4, 0.025, 1.7);
    b.add("disc", P, K.PALETTE.cream, cx, 0.026, cz, 2.1, 0.024, 1.44);
    b.add("disc", P, K.PALETTE.pink, cx, 0.034, cz, 1.56, 0.018, 1.06);
    b.add("disc", P, K.PALETTE.white, cx, 0.04, cz, 1.44, 0.016, 0.96);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("ball", P, K.PALETTE.butter, cx + sx * 0.96, 0.045, cz + sz * 0.46, 0.1, 0.07, 0.1);
      }
    }
    if (M === "std") K.softShadow(b, cx, cz, 1.25, 1.25, 0.045);
    // 2단 원형 원목 커피 테이블 (3발 원목 다리 · 골드 발끝 · 하단 잡지 선반)
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      const lx = cx + Math.cos(a) * 0.34;
      const lz = cz + Math.sin(a) * 0.34;
      b.add("cyl", M, "#B58A68", lx, 0.22, lz, 0.075, 0.4, 0.075, -a, 0.12, 0);
      b.add("cyl", M, "#E6BE68", lx + Math.cos(a) * 0.02, 0.055, lz + Math.sin(a) * 0.02, 0.08, 0.06, 0.08);
    }
    b.add("disc", M, "#D6B08C", cx, 0.19, cz, 0.78, 0.04, 0.78);
    b.add("box", P, K.PALETTE.sky, cx - 0.12, 0.225, cz + 0.06, 0.28, 0.03, 0.22, 0.25);
    b.add("box", P, K.PALETTE.pink, cx + 0.14, 0.225, cz - 0.08, 0.24, 0.03, 0.2, -0.3);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.43, cz, 1.1, 0.06, 1.1);
    b.add("disc", M, K.PALETTE.white, cx, 0.455, cz, 1.0, 0.04, 1.0);
    // 상판 소품: 티 트레이(민트 티포트 · 찻잔 2개) · 라벤더 꽃병 · 잡지 · 마카롱 접시
    b.add("disc", M, K.PALETTE.woodDeep, cx - 0.18, 0.485, cz + 0.08, 0.46, 0.025, 0.38);
    b.add("ball", M, K.PALETTE.mint, cx - 0.24, 0.555, cz + 0.04, 0.17, 0.14, 0.17);
    b.add("dome", M, K.PALETTE.white, cx - 0.24, 0.62, cz + 0.04, 0.09, 0.04, 0.09);
    b.add("pill", M, K.PALETTE.mint, cx - 0.14, 0.57, cz + 0.04, 0.035, 0.1, 0.035, 0, 0, -0.7);
    b.add("cyl", M, K.PALETTE.pink, cx - 0.08, 0.525, cz + 0.15, 0.09, 0.08, 0.09);
    b.add("cyl", M, K.PALETTE.butter, cx - 0.22, 0.525, cz + 0.19, 0.09, 0.08, 0.09);
    b.add("cyl", M, K.PALETTE.lavender, cx + 0.14, 0.55, cz - 0.18, 0.14, 0.16, 0.14);
    b.add("ring", M, K.PALETTE.white, cx + 0.14, 0.63, cz - 0.18, 0.13, 0.13, 0.14, 0, Math.PI / 2, 0);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.14, 0.67, cz - 0.18, 0.22, 0.15, 0.22);
    b.add("ball", P, K.PALETTE.pink, cx + 0.09, 0.71, cz - 0.14, 0.07, 0.07, 0.07);
    b.add("ball", P, K.PALETTE.butter, cx + 0.2, 0.7, cz - 0.21, 0.065, 0.065, 0.065);
    b.add("box", P, K.PALETTE.sky, cx + 0.22, 0.49, cz + 0.16, 0.24, 0.025, 0.3, -0.25);
    b.add("box", P, K.PALETTE.butter, cx + 0.22, 0.506, cz + 0.16, 0.16, 0.008, 0.18, -0.25);
    b.add("disc", M, K.PALETTE.white, cx - 0.02, 0.485, cz - 0.28, 0.22, 0.02, 0.22);
    b.add("cyl", P, "#F4B8CC", cx - 0.02, 0.515, cz - 0.28, 0.11, 0.055, 0.11);
  },

  // ── 8차(2026-12-08): 등급 가구 — 골목·동네 8종 (drawRankFurnitureModel보다 먼저 쓰인다) ──
  rk_alley_chalkboard(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.76);
    // A형 원목 다리 4개 + 측면 접이식 체인 바
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.woodDeep, cx + s * 0.32, 0.59, cz + 0.14, 0.075, 1.18, 0.075, 0, -0.18, 0);
      b.add("box", M, K.PALETTE.woodDeep, cx + s * 0.32, 0.59, cz - 0.14, 0.075, 1.18, 0.075, 0, 0.18, 0);
      b.add("pill", M, K.PALETTE.plum, cx + s * 0.32, 0.34, cz, 0.025, 0.34, 0.025, 0, Math.PI / 2, 0);
    }
    // 상단 힌지 봉 + 레트로 민트 미니 차양 + 꼬마전구 2개
    b.add("pill", M, K.PALETTE.woodWarm, cx, 1.19, cz, 0.1, 0.78, 0.1, 0, 0, Math.PI / 2);
    b.add("box", P, K.PALETTE.mint, cx, 1.26, cz + 0.06, 0.8, 0.08, 0.24, 0, 0.22, 0);
    b.add("ball", G, "#FFF2B2", cx - 0.24, 1.2, cz + 0.14, 0.07, 0.07, 0.07);
    b.add("ball", G, "#FFF2B2", cx + 0.24, 1.2, cz + 0.14, 0.07, 0.07, 0.07);
    // 앞쪽 원목 액자 테두리 + 칠판면
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.77, cz + 0.12, 0.72, 0.76, 0.06, 0, -0.18, 0);
    b.add("box", M, K.PALETTE.plum, cx, 0.77, cz + 0.155, 0.58, 0.62, 0.03, 0, -0.18, 0);
    // 분필 낙서: 빛나는 별 + 미니 라면 그릇 아이콘 + 메뉴 3줄
    b.add("star", G, K.PALETTE.butter, cx - 0.17, 0.96, cz + 0.14, 0.15, 0.15, 0.035, 0, -0.18, 0);
    b.add("dome", P, K.PALETTE.peach, cx + 0.14, 0.96, cz + 0.14, 0.18, 0.09, 0.04, 0, Math.PI - 0.18, 0);
    b.add("disc", P, K.PALETTE.white, cx + 0.14, 0.96, cz + 0.14, 0.16, 0.02, 0.04, 0, -0.18, 0);
    b.add("box", P, K.PALETTE.pink, cx, 0.82, cz + 0.168, 0.42, 0.045, 0.02, 0, -0.18, 0);
    b.add("box", P, K.PALETTE.mint, cx - 0.03, 0.7, cz + 0.188, 0.36, 0.045, 0.02, 0, -0.18, 0);
    b.add("box", P, K.PALETTE.butter, cx + 0.02, 0.58, cz + 0.208, 0.38, 0.045, 0.02, 0, -0.18, 0);
    // 분필 받침대 + 칠판 지우개 + 분필 2개 + 옆쪽 미니 화분
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.41, cz + 0.24, 0.66, 0.05, 0.1, 0, -0.18, 0);
    b.add("box", P, "#84BA9F", cx - 0.16, 0.455, cz + 0.255, 0.14, 0.05, 0.06, 0, -0.18, 0);
    b.add("box", P, K.PALETTE.plum, cx - 0.16, 0.435, cz + 0.255, 0.14, 0.02, 0.06, 0, -0.18, 0);
    b.add("pill", P, K.PALETTE.pink, cx + 0.06, 0.445, cz + 0.255, 0.03, 0.1, 0.03, 0, 0, Math.PI / 2);
    b.add("pill", P, K.PALETTE.white, cx + 0.19, 0.445, cz + 0.255, 0.03, 0.09, 0.03, 0.15, 0, Math.PI / 2);
    b.add("cyl", M, "#E6A885", cx + 0.28, 0.09, cz - 0.28, 0.2, 0.18, 0.2);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.28, 0.23, cz - 0.28, 0.26, 0.18, 0.26);
  },

  rk_alley_milk_crate(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 바닥 + 안쪽 음영 코어 + 모서리 4기둥
    b.add("box", M, "#84BA9F", cx, 0.03, cz, 0.7, 0.06, 0.7);
    b.add("box", M, K.PALETTE.plum, cx, 0.23, cz, 0.56, 0.34, 0.56);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("box", M, K.PALETTE.mint, cx + sx * 0.31, 0.23, cz + sz * 0.31, 0.11, 0.44, 0.11);
      }
    }
    // 4면 하단/중간/상단 격자 띠 (손잡이 구멍이 드러나는 레트로 우유상자)
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.mint, cx, 0.09, cz + s * 0.33, 0.68, 0.08, 0.06);
      b.add("box", M, "#84BA9F", cx, 0.23, cz + s * 0.33, 0.62, 0.06, 0.05);
      b.add("box", M, K.PALETTE.mint, cx, 0.4, cz + s * 0.33, 0.72, 0.09, 0.07);
      b.add("box", M, K.PALETTE.mint, cx + s * 0.33, 0.09, cz, 0.06, 0.08, 0.68);
      b.add("box", M, "#84BA9F", cx + s * 0.33, 0.23, cz, 0.05, 0.06, 0.62);
      b.add("box", M, K.PALETTE.mint, cx + s * 0.33, 0.4, cz, 0.07, 0.09, 0.72);
    }
    // 앞면 레트로 로고 명판 + 옆에 꽂힌 돌돌 만 잡지
    b.add("box", M, K.PALETTE.white, cx, 0.23, cz + 0.36, 0.28, 0.12, 0.02);
    b.add("box", M, "#84BA9F", cx, 0.23, cz + 0.372, 0.2, 0.04, 0.015);
    b.add("pill", P, K.PALETTE.pink, cx + 0.3, 0.31, cz + 0.06, 0.09, 0.24, 0.09, 0, 0, -0.35);
    // 위쪽 푹신한 버터 방석 + 크림 파이핑 + 중앙 단추 + 모서리 끈 매듭 4개
    b.add("box", P, K.PALETTE.butter, cx, 0.52, cz, 0.76, 0.14, 0.76);
    b.add("dome", P, "#FCE59D", cx, 0.58, cz, 0.64, 0.09, 0.64);
    b.add("ring", P, K.PALETTE.white, cx, 0.54, cz, 0.76, 0.76, 0.22, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.pink, cx, 0.665, cz, 0.09, 0.05, 0.09);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("ball", P, K.PALETTE.cream, cx + sx * 0.34, 0.45, cz + sz * 0.34, 0.08, 0.08, 0.08);
      }
    }
  },

  rk_alley_comic_rack(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.85, 0.85);
    // 2단 원목 회전 받침 + 브라스 칼라 + 중앙 기둥
    b.add("disc", M, "#B58A68", cx, 0.035, cz, 0.7, 0.07, 0.7);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.085, cz, 0.56, 0.04, 0.56);
    b.add("cyl", M, "#E8BC5D", cx, 0.14, cz, 0.16, 0.08, 0.16);
    b.add("cyl", M, K.PALETTE.cream, cx, 0.82, cz, 0.085, 1.38, 0.085);
    // 3단 4면 회전 만화책 선반 + 브라스 책 고정대
    const cols = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.lavender];
    for (let tier = 0; tier < 3; tier++) {
      const ty = 0.39 + tier * 0.38;
      const rot = tier * 0.42;
      b.add("box", M, K.PALETTE.woodWarm, cx, ty - 0.13, cz, 0.58, 0.05, 0.58, rot);
      b.add("box", M, K.PALETTE.plum, cx, ty + 0.02, cz, 0.34, 0.26, 0.34, rot);
      for (let k = 0; k < 4; k++) {
        const a = rot + k * (Math.PI / 2);
        const sa = Math.sin(a);
        const ca = Math.cos(a);
        b.add("box", P, cols[(k + tier) % 4], cx + sa * 0.21, ty + 0.04, cz + ca * 0.21, 0.28, 0.27, 0.055, a);
        b.add("pill", M, "#E8BC5D", cx + sa * 0.26, ty - 0.02, cz + ca * 0.26, 0.025, 0.34, 0.025, a, 0, Math.PI / 2);
      }
    }
    // 상단 크라운 캡 + 브라스 링 + 빛나는 레트로 별 간판
    b.add("disc", M, K.PALETTE.woodDeep, cx, 1.5, cz, 0.34, 0.05, 0.34);
    b.add("ring", M, "#E8BC5D", cx, 1.62, cz, 0.38, 0.38, 0.16);
    b.add("star", G, K.PALETTE.butter, cx, 1.62, cz, 0.26, 0.26, 0.08);
    b.add("ball", P, K.PALETTE.pink, cx - 0.19, 1.62, cz, 0.06, 0.06, 0.06);
    b.add("ball", P, K.PALETTE.mint, cx + 0.19, 1.62, cz, 0.06, 0.06, 0.06);
  },

  rk_alley_retro_fan(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 0.78, 0.78);
    // 2단 빈티지 민트 받침 + 피아노식 풍속 버튼 4개 + 뒷쪽 감긴 전선
    b.add("disc", M, "#84BA9F", cx, 0.04, cz, 0.6, 0.08, 0.6);
    b.add("dome", M, K.PALETTE.mint, cx, 0.075, cz, 0.52, 0.08, 0.52);
    b.add("box", M, K.PALETTE.cream, cx, 0.145, cz + 0.14, 0.34, 0.04, 0.13);
    const bCols = ["#E295B4", K.PALETTE.butter, K.PALETTE.sky, K.PALETTE.white];
    for (let i = 0; i < 4; i++) {
      b.add("box", M, bCols[i], cx - 0.115 + i * 0.076, 0.17, cz + 0.15, 0.052, 0.035, 0.065);
    }
    b.add("ring", M, K.PALETTE.plum, cx, 0.04, cz - 0.32, 0.18, 0.18, 0.14, 0, Math.PI / 2, 0);
    // 하단 민트 기둥 + 브라스 높이 조절 칼라 + 상단 크림 스템
    b.add("cyl", M, K.PALETTE.mint, cx, 0.36, cz - 0.04, 0.09, 0.44, 0.09);
    b.add("cyl", M, "#E8BC5D", cx, 0.6, cz - 0.04, 0.11, 0.07, 0.11);
    b.add("cyl", M, K.PALETTE.white, cx, 0.78, cz - 0.04, 0.065, 0.34, 0.065);
    // 틸트 관절 + 둥근 민트 모터 헤드 + 회전 노브
    b.add("cyl", M, K.PALETTE.plum, cx, 0.96, cz - 0.04, 0.11, 0.1, 0.11, 0, 0, Math.PI / 2);
    b.add("ball", M, K.PALETTE.mint, cx, 1.02, cz - 0.1, 0.28, 0.26, 0.34);
    b.add("dome", M, "#84BA9F", cx, 1.02, cz - 0.24, 0.22, 0.1, 0.22, 0, -Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.cream, cx, 1.17, cz - 0.12, 0.03, 0.08, 0.03);
    b.add("ball", M, "#E8BC5D", cx, 1.21, cz - 0.12, 0.06, 0.05, 0.06);
    // 3중 동심원 안전망 + 십자 와이어 + 4엽 파스텔 날개 + 골드 중앙 캡
    b.add("ring", M, K.PALETTE.white, cx, 1.02, cz + 0.06, 0.66, 0.66, 0.34);
    b.add("ring", M, "#84BA9F", cx, 1.02, cz + 0.11, 0.42, 0.42, 0.22);
    b.add("ring", M, K.PALETTE.white, cx, 1.02, cz - 0.01, 0.62, 0.62, 0.22);
    b.add("pill", M, K.PALETTE.white, cx, 1.02, cz + 0.11, 0.022, 0.64, 0.022);
    b.add("pill", M, K.PALETTE.white, cx, 1.02, cz + 0.11, 0.022, 0.64, 0.022, 0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.35;
      b.add("pill", P, K.PALETTE.sky, cx + Math.cos(a) * 0.14, 1.02 + Math.sin(a) * 0.14, cz + 0.06, 0.12, 0.22, 0.025, 0, 0, a - Math.PI / 2);
    }
    b.add("disc", M, "#E8BC5D", cx, 1.02, cz + 0.125, 0.16, 0.04, 0.16, 0, Math.PI / 2, 0);
    b.add("dome", M, K.PALETTE.butter, cx, 1.02, cz + 0.14, 0.12, 0.05, 0.12, 0, Math.PI / 2, 0);
  },

  rk_town_noticeboard(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.8, 0.78);
    // 양쪽 T자형 원목 다리 + 기둥 + 상단 골드 피니얼
    for (let s = -1; s <= 1; s += 2) {
      const sx = cx + s * 0.76;
      b.add("box", M, "#B58A68", sx, 0.04, cz, 0.16, 0.08, 0.6);
      b.add("box", M, K.PALETTE.woodDeep, sx, 0.81, cz, 0.1, 1.54, 0.1);
      b.add("ball", M, "#E8BC5D", sx, 1.6, cz, 0.12, 0.11, 0.12);
    }
    // 하단 전단지/메모 선반 + 전단지 묶음 + 연필꽂이
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.38, cz + 0.04, 1.48, 0.05, 0.3);
    b.add("box", P, K.PALETTE.white, cx - 0.42, 0.43, cz + 0.05, 0.28, 0.06, 0.2);
    b.add("box", P, K.PALETTE.pink, cx - 0.1, 0.43, cz + 0.05, 0.26, 0.06, 0.2, 0.1);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.48, 0.48, cz + 0.05, 0.14, 0.16, 0.14);
    b.add("pill", M, "#E295B4", cx + 0.46, 0.58, cz + 0.04, 0.022, 0.14, 0.022, 0, 0, 0.2);
    b.add("pill", M, K.PALETTE.plum, cx + 0.51, 0.58, cz + 0.06, 0.022, 0.14, 0.022, 0, 0, -0.2);
    // 원목 코르크 보드 프레임 + 코르크 판 + 상단 민트 카페 명판 + 클립 조명 2개
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.08, cz, 1.68, 0.94, 0.09);
    b.add("box", P, "#D9B08C", cx, 1.08, cz + 0.03, 1.5, 0.78, 0.05);
    b.add("box", M, "#84BA9F", cx, 1.6, cz + 0.04, 0.86, 0.16, 0.08);
    b.add("box", M, K.PALETTE.white, cx, 1.6, cz + 0.082, 0.72, 0.08, 0.015);
    b.add("ball", G, "#FFF2B2", cx - 0.56, 1.58, cz + 0.12, 0.08, 0.08, 0.08);
    b.add("ball", G, "#FFF2B2", cx + 0.56, 1.58, cz + 0.12, 0.08, 0.08, 0.08);
    // 전단지 & 폴라로이드 사진 5장 + 컬러 압정
    const flyers = [
      [-0.5, 1.24, K.PALETTE.white, 0.28, 0.3, 0.08, K.PALETTE.pink],
      [-0.12, 1.22, K.PALETTE.butter, 0.26, 0.3, -0.06, K.PALETTE.lavender],
      [0.36, 1.25, K.PALETTE.sky, 0.32, 0.24, 0.05, "#84BA9F"],
      [-0.32, 0.88, K.PALETTE.pink, 0.32, 0.24, -0.05, K.PALETTE.butter],
      [0.24, 0.9, K.PALETTE.mint, 0.34, 0.26, 0.07, "#E295B4"],
    ];
    for (let i = 0; i < flyers.length; i++) {
      const f = flyers[i];
      b.add("box", P, f[2], cx + f[0], f[1], cz + 0.065, f[3], f[4], 0.02, 0, 0, f[5]);
      b.add("ball", M, f[6], cx + f[0], f[1] + f[4] * 0.34, cz + 0.085, 0.055, 0.055, 0.055);
    }
    b.add("box", P, "#95C3E2", cx - 0.5, 1.27, cz + 0.078, 0.2, 0.18, 0.01, 0, 0, 0.08);
    // 상단 가랜드 볼 장식 3개
    b.add("ball", P, K.PALETTE.pink, cx - 0.24, 1.44, cz + 0.08, 0.07, 0.07, 0.07);
    b.add("ball", P, K.PALETTE.butter, cx, 1.41, cz + 0.08, 0.07, 0.07, 0.07);
    b.add("ball", P, K.PALETTE.mint, cx + 0.24, 1.44, cz + 0.08, 0.07, 0.07, 0.07);
  },

  rk_town_coffee_cart(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.74, 0.94);
    // 바퀴 4개 + 원목 4기둥 + 2단 선반 + 브라스 가드레일
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        const px = cx + sx * 0.66;
        const pz = cz + sz * 0.28;
        b.add("cyl", M, K.PALETTE.plum, px, 0.09, pz, 0.18, 0.07, 0.18, 0, 0, Math.PI / 2);
        b.add("cyl", M, K.PALETTE.woodDeep, px, 0.46, pz, 0.075, 0.66, 0.075);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.3, cz, 1.44, 0.06, 0.66);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.78, cz, 1.54, 0.07, 0.74);
    b.add("pill", M, "#E8BC5D", cx, 0.87, cz + 0.34, 0.032, 1.44, 0.032, 0, 0, Math.PI / 2);
    b.add("pill", M, "#E8BC5D", cx, 0.87, cz - 0.34, 0.032, 1.44, 0.032, 0, 0, Math.PI / 2);
    // 좌측 브라스 밀대 손잡이
    b.add("pill", M, "#E8BC5D", cx - 0.84, 0.91, cz, 0.045, 0.56, 0.045, 0, Math.PI / 2, 0);
    b.add("pill", M, K.PALETTE.woodDeep, cx - 0.75, 0.85, cz - 0.24, 0.04, 0.2, 0.04, 0, 0, 0.9);
    b.add("pill", M, K.PALETTE.woodDeep, cx - 0.75, 0.85, cz + 0.24, 0.04, 0.2, 0.04, 0, 0, 0.9);
    // 하단 선반: 원두 봉투 2개 + 여분 컵 + 접힌 행주
    b.add("box", P, K.PALETTE.peach, cx - 0.42, 0.47, cz, 0.24, 0.28, 0.18, 0.18);
    b.add("box", P, K.PALETTE.woodDeep, cx - 0.14, 0.45, cz - 0.04, 0.22, 0.24, 0.16, -0.12);
    b.add("cyl", M, K.PALETTE.white, cx + 0.24, 0.41, cz + 0.06, 0.14, 0.14, 0.14);
    b.add("cyl", M, K.PALETTE.white, cx + 0.24, 0.53, cz + 0.06, 0.14, 0.12, 0.14);
    b.add("box", P, K.PALETTE.mint, cx + 0.48, 0.36, cz - 0.04, 0.26, 0.06, 0.32, 0.08);
    // 상단 드립 커피 스테이션: 민트 구스넥 주전자 + 유리 서버/드리퍼 + 머그 2개 + 쿠키 단지 + 미니 메뉴판
    b.add("cyl", M, K.PALETTE.mint, cx - 0.48, 0.95, cz - 0.06, 0.24, 0.26, 0.24);
    b.add("dome", M, K.PALETTE.white, cx - 0.48, 1.08, cz - 0.06, 0.21, 0.08, 0.21);
    b.add("pill", M, "#84BA9F", cx - 0.32, 0.98, cz - 0.04, 0.035, 0.2, 0.035, 0, 0, -0.7);
    b.add("band", M, K.PALETTE.plum, cx - 0.62, 0.96, cz - 0.06, 0.16, 0.16, 0.12, 0, 0, Math.PI / 2);
    b.add("cyl", GL, "#DFF3FB", cx - 0.1, 0.92, cz + 0.06, 0.22, 0.22, 0.22);
    b.add("cyl", M, "#5E464C", cx - 0.1, 0.88, cz + 0.06, 0.17, 0.12, 0.17);
    b.add("cone", M, K.PALETTE.white, cx - 0.1, 1.09, cz + 0.06, 0.24, 0.15, 0.24, 0, Math.PI, 0);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.2, 0.89, cz + 0.12, 0.14, 0.15, 0.14);
    b.add("band", M, K.PALETTE.pink, cx + 0.27, 0.89, cz + 0.12, 0.09, 0.09, 0.08, 0, 0, -Math.PI / 2);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.34, 0.89, cz - 0.12, 0.14, 0.15, 0.14);
    b.add("band", M, K.PALETTE.butter, cx + 0.41, 0.89, cz - 0.12, 0.09, 0.09, 0.08, 0, 0, -Math.PI / 2);
    b.add("cyl", GL, "#FFF3DC", cx + 0.56, 0.97, cz + 0.06, 0.24, 0.3, 0.24);
    b.add("disc", M, K.PALETTE.woodDeep, cx + 0.56, 1.13, cz + 0.06, 0.25, 0.04, 0.25);
    b.add("disc", P, "#B58A68", cx + 0.56, 0.88, cz + 0.06, 0.15, 0.05, 0.15);
    b.add("disc", P, "#C89F7B", cx + 0.56, 0.94, cz + 0.06, 0.14, 0.05, 0.14);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.12, 0.93, cz - 0.2, 0.22, 0.22, 0.04, 0, -0.22, 0);
    b.add("box", M, K.PALETTE.white, cx - 0.12, 0.93, cz - 0.175, 0.17, 0.16, 0.015, 0, -0.22, 0);
  },

  rk_town_wood_bench(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 1.84, 0.92);
    // 4개 원목 다리 + 하단 보강 봉 + 좌판
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#B58A68", cx + sx * 0.74, 0.19, cz + sz * 0.26, 0.085, 0.38, 0.085);
      }
    }
    b.add("pill", M, K.PALETTE.woodDeep, cx, 0.14, cz, 0.045, 1.46, 0.045, 0, 0, Math.PI / 2);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.38, cz, 1.7, 0.075, 0.68);
    // 살대 원목 등받이 (상단 둥근 봉 + 중간 보 + 세로 살대 5개)
    b.add("pill", M, K.PALETTE.woodDeep, cx, 0.92, cz - 0.31, 0.09, 1.66, 0.09, 0, 0, Math.PI / 2);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.64, cz - 0.31, 1.62, 0.06, 0.06);
    for (let i = -2; i <= 2; i++) {
      b.add("cyl", M, K.PALETTE.woodWarm, cx + i * 0.36, 0.66, cz - 0.31, 0.05, 0.5, 0.05);
    }
    // 양쪽 둥근 원목 팔걸이 + 지지대
    for (let s = -1; s <= 1; s += 2) {
      b.add("pill", M, K.PALETTE.woodDeep, cx + s * 0.8, 0.62, cz - 0.02, 0.09, 0.62, 0.09, 0, Math.PI / 2, 0);
      b.add("cyl", M, "#B58A68", cx + s * 0.8, 0.5, cz + 0.24, 0.065, 0.24, 0.065);
    }
    // 말차 민트 퀼팅 방석 + 단추 3개
    b.add("box", P, K.PALETTE.mint, cx, 0.47, cz + 0.02, 1.48, 0.11, 0.56);
    b.add("dome", P, "#C7E8DC", cx, 0.52, cz + 0.02, 1.42, 0.055, 0.52);
    for (let i = -1; i <= 1; i++) {
      b.add("ball", P, K.PALETTE.white, cx + i * 0.46, 0.56, cz + 0.02, 0.06, 0.03, 0.06);
    }
    // 핑크 · 버터 쿠션 2개 + 우측 복숭아 담요 + 놓인 잡지
    b.add("ball", P, K.PALETTE.pink, cx - 0.52, 0.67, cz - 0.14, 0.32, 0.32, 0.2, 0.15, 0, 0.2);
    b.add("ball", P, K.PALETTE.white, cx - 0.52, 0.67, cz - 0.035, 0.06, 0.06, 0.03);
    b.add("ball", P, K.PALETTE.butter, cx + 0.5, 0.67, cz - 0.14, 0.32, 0.32, 0.2, -0.15, 0, -0.18);
    b.add("ball", P, K.PALETTE.white, cx + 0.5, 0.67, cz - 0.035, 0.06, 0.06, 0.03);
    b.add("box", P, K.PALETTE.peach, cx + 0.8, 0.67, cz + 0.06, 0.18, 0.035, 0.32);
    b.add("box", P, "#EBB894", cx + 0.89, 0.51, cz + 0.06, 0.035, 0.32, 0.32);
    b.add("box", P, K.PALETTE.sky, cx - 0.04, 0.575, cz + 0.08, 0.22, 0.025, 0.28, 0.25);
    b.add("box", P, K.PALETTE.white, cx - 0.04, 0.59, cz + 0.08, 0.14, 0.008, 0.16, 0.25);
  },

  rk_town_pendant_arch(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.88, 0.78);
    // 좌우 플랜터 화분 받침 + 잎과 꽃 + 원목 기둥 + 모서리 대각 보강목
    for (let s = -1; s <= 1; s += 2) {
      const sx = cx + s * 0.8;
      b.add("box", M, K.PALETTE.woodDeep, sx, 0.15, cz, 0.36, 0.3, 0.36);
      b.add("box", M, K.PALETTE.woodWarm, sx, 0.31, cz, 0.4, 0.04, 0.4);
      b.add("bush", P, K.PALETTE.leaf, sx - s * 0.08, 0.4, cz + 0.08, 0.28, 0.2, 0.28);
      b.add("ball", P, s < 0 ? K.PALETTE.pink : K.PALETTE.butter, sx - s * 0.1, 0.48, cz + 0.12, 0.09, 0.09, 0.09);
      b.add("box", M, K.PALETTE.woodWarm, sx, 1.12, cz, 0.12, 1.66, 0.12);
      b.add("box", M, K.PALETTE.woodDeep, sx - s * 0.14, 1.8, cz, 0.08, 0.32, 0.08, 0, 0, s * 0.75);
    }
    // 상단 2단 가로 보 + 브라스 연결 브래킷 + 덩굴 잎 4개
    b.add("box", M, K.PALETTE.woodDeep, cx, 1.96, cz, 1.86, 0.11, 0.18);
    b.add("box", M, K.PALETTE.woodWarm, cx, 2.04, cz, 1.92, 0.05, 0.22);
    b.add("box", M, "#E8BC5D", cx - 0.8, 1.96, cz, 0.15, 0.13, 0.2);
    b.add("box", M, "#E8BC5D", cx + 0.8, 1.96, cz, 0.15, 0.13, 0.2);
    for (let i = 0; i < 4; i++) {
      b.add("bush", P, i % 2 === 0 ? K.PALETTE.leaf : K.PALETTE.leafDeep, cx - 0.6 + i * 0.4, 2.09, cz + (i % 2 === 0 ? 0.05 : -0.05), 0.24, 0.14, 0.2);
    }
    // 파스텔 펜던트 갓등 3개 (줄 · 브라스 소켓 · 돔 갓 · 크림 림 · 발광 전구)
    const cols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint];
    for (let i = 0; i < 3; i++) {
      const px = cx - 0.46 + i * 0.46;
      const drop = i === 1 ? 0.32 : 0.46;
      const ly = 1.92 - drop;
      b.add("cyl", M, K.PALETTE.plum, px, 1.92 - drop / 2, cz, 0.028, drop, 0.028);
      b.add("cyl", M, "#E8BC5D", px, ly + 0.18, cz, 0.09, 0.08, 0.09);
      b.add("dome", P, cols[i], px, ly - 0.04, cz, 0.36, 0.24, 0.36);
      b.add("ring", P, K.PALETTE.white, px, ly - 0.035, cz, 0.36, 0.36, 0.16, 0, Math.PI / 2, 0);
      b.add("ball", G, "#FFF3CF", px, ly - 0.08, cz, 0.16, 0.16, 0.16);
    }
  },

  // ── 9차(2026-12-08): 등급 가구 — 명소·지역 대표 8종 (캡슐 포드 지붕 원판·독서등은 돔 높이 1.46에 맞춰 내림) ──
  rk_hotspot_photo_wall(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.88, 0.92);
    // 2단 포토존 러그 + 바닥 업라이트 스포트 2개
    b.add("box", P, K.PALETTE.pink, cx, 0.015, cz + 0.14, 1.62, 0.03, 0.64);
    b.add("box", P, K.PALETTE.white, cx, 0.025, cz + 0.14, 1.44, 0.024, 0.48);
    for (let s = -1; s <= 1; s += 2) {
      b.add("cyl", M, "#E8BC5D", cx + s * 0.48, 0.06, cz + 0.34, 0.11, 0.09, 0.11, 0, -0.45, 0);
      b.add("ball", G, "#FFF3CF", cx + s * 0.48, 0.09, cz + 0.3, 0.075, 0.075, 0.075);
    }
    // 2중 아치형 파스텔 벽 + 골드 아치 몰딩
    b.add("box", M, K.PALETTE.cream, cx, 0.66, cz - 0.2, 1.68, 1.24, 0.16);
    b.add("cyl", M, K.PALETTE.cream, cx, 1.28, cz - 0.2, 1.68, 0.16, 1.24, 0, Math.PI / 2, 0);
    b.add("box", P, K.PALETTE.lavender, cx, 0.66, cz - 0.11, 1.44, 1.06, 0.05);
    b.add("cyl", P, K.PALETTE.lavender, cx, 1.2, cz - 0.11, 1.44, 0.05, 1.08, 0, Math.PI / 2, 0);
    b.add("arch", M, "#E8BC5D", cx, 1.18, cz - 0.08, 1.54, 1.54, 0.16);
    // 중앙 빛나는 후광 링 + 네온 하트
    b.add("ring", G, "#FFF3CF", cx, 1.18, cz - 0.045, 0.86, 0.86, 0.24);
    b.add("heart", G, "#F4B8CC", cx, 1.18, cz - 0.03, 0.34, 0.34, 0.08);
    b.add("heart", P, K.PALETTE.white, cx, 1.18, cz - 0.01, 0.18, 0.18, 0.07);
    // 7개 덩굴 꽃 장식
    const blossoms = [
      [-0.72, 0.72, K.PALETTE.pink], [-0.66, 1.24, K.PALETTE.butter], [-0.4, 1.68, K.PALETTE.sky],
      [0, 1.84, K.PALETTE.lavender], [0.4, 1.68, K.PALETTE.pink], [0.66, 1.24, K.PALETTE.mint], [0.72, 0.72, K.PALETTE.butter],
    ];
    for (let i = 0; i < blossoms.length; i++) {
      const bl = blossoms[i];
      b.add("bush", P, i % 2 === 0 ? K.PALETTE.leaf : K.PALETTE.leafDeep, cx + bl[0], bl[1], cz - 0.05, 0.32, 0.26, 0.22);
      b.add("ball", P, bl[2], cx + bl[0], bl[1] + 0.04, cz + 0.04, 0.19, 0.19, 0.13);
    }
    // 좌측 포토 스툴 + 우측 별빛 스탠드 소품
    b.add("cyl", P, K.PALETTE.butter, cx - 0.66, 0.18, cz + 0.18, 0.34, 0.3, 0.34);
    b.add("dome", P, K.PALETTE.white, cx - 0.66, 0.32, cz + 0.18, 0.32, 0.08, 0.32);
    b.add("cyl", M, "#E8BC5D", cx + 0.68, 0.26, cz + 0.18, 0.05, 0.46, 0.05);
    b.add("star", G, K.PALETTE.butter, cx + 0.68, 0.56, cz + 0.18, 0.22, 0.22, 0.06);
  },

  rk_hotspot_plush_claw(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.94, 0.94);
    // 딸기우유 받침대 + 미니 조이스틱/버튼/배출구
    b.add("box", M, "#E295B4", cx, 0.04, cz, 0.82, 0.08, 0.82);
    b.add("box", M, K.PALETTE.pink, cx, 0.38, cz, 0.78, 0.62, 0.78);
    b.add("box", P, K.PALETTE.butter, cx, 0.7, cz, 0.84, 0.08, 0.84);
    b.add("box", M, K.PALETTE.white, cx, 0.62, cz + 0.41, 0.56, 0.06, 0.1);
    b.add("cyl", M, K.PALETTE.plum, cx - 0.12, 0.68, cz + 0.42, 0.025, 0.08, 0.025);
    b.add("ball", P, "#E295B4", cx - 0.12, 0.73, cz + 0.42, 0.075, 0.075, 0.075);
    b.add("dome", M, K.PALETTE.mint, cx + 0.12, 0.65, cz + 0.42, 0.08, 0.04, 0.08);
    b.add("box", M, K.PALETTE.plum, cx, 0.3, cz + 0.395, 0.42, 0.26, 0.03);
    // 유리 쇼케이스 + 4기둥 + 라벤더 지붕 + 발광 별 + 내부 기계 집게
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.lavender, cx + sx * 0.35, 1.1, cz + sz * 0.35, 0.055, 0.74, 0.055);
      }
    }
    b.add("box", GL, "#E8F7FF", cx, 1.1, cz, 0.7, 0.72, 0.7);
    b.add("box", M, K.PALETTE.lavender, cx, 1.5, cz, 0.84, 0.11, 0.84);
    b.add("dome", P, K.PALETTE.pink, cx, 1.55, cz, 0.54, 0.18, 0.54);
    b.add("star", G, "#FFE58F", cx, 1.74, cz, 0.2, 0.2, 0.06);
    b.add("disc", G, "#FFF3CF", cx, 1.44, cz, 0.46, 0.025, 0.46);
    b.add("cyl", M, K.PALETTE.plum, cx, 1.36, cz, 0.024, 0.16, 0.024);
    b.add("ball", M, "#E8BC5D", cx, 1.28, cz, 0.09, 0.08, 0.09);
    b.add("arch", M, "#D8D2DC", cx, 1.24, cz, 0.2, 0.2, 0.16, 0, Math.PI, 0);
    b.add("arch", M, "#D8D2DC", cx, 1.24, cz, 0.2, 0.2, 0.16, Math.PI / 2, Math.PI, 0);
    // 내부 버터 방석 위 토끼·곰돌이 봉제인형
    b.add("disc", P, K.PALETTE.butter, cx, 0.77, cz, 0.58, 0.06, 0.58);
    b.add("ring", P, K.PALETTE.white, cx, 0.77, cz, 0.59, 0.59, 0.18, 0, Math.PI / 2, 0);
    b.add("ball", P, "#F7ECEE", cx - 0.15, 0.88, cz, 0.2, 0.18, 0.18);
    b.add("ball", P, "#F7ECEE", cx - 0.15, 1.0, cz, 0.2, 0.18, 0.18);
    b.add("pill", P, "#F7ECEE", cx - 0.2, 1.14, cz, 0.065, 0.16, 0.065, 0, 0, 0.15);
    b.add("pill", P, "#F7ECEE", cx - 0.1, 1.14, cz, 0.065, 0.16, 0.065, 0, 0, -0.15);
    b.add("ball", P, "#F4A8BC", cx - 0.15, 0.94, cz + 0.09, 0.06, 0.05, 0.04);
    b.add("ball", P, "#C4A68D", cx + 0.16, 0.87, cz + 0.04, 0.2, 0.18, 0.18);
    b.add("ball", P, "#C4A68D", cx + 0.16, 0.99, cz + 0.04, 0.2, 0.18, 0.18);
    b.add("ball", P, "#B58A68", cx + 0.09, 1.09, cz + 0.04, 0.08, 0.08, 0.06);
    b.add("ball", P, "#B58A68", cx + 0.23, 1.09, cz + 0.04, 0.08, 0.08, 0.06);
    b.add("dome", P, K.PALETTE.cream, cx + 0.16, 0.96, cz + 0.13, 0.1, 0.06, 0.08, 0, Math.PI / 2, 0);
  },

  rk_hotspot_balloon_arch(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.88, 0.84);
    // 좌우 크림·골드 받침 기둥 + 리본 하트 + 하단 풍선 다발
    const baseCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint];
    for (let s = -1; s <= 1; s += 2) {
      const sx = cx + s * 0.76;
      b.add("disc", M, K.PALETTE.cream, sx, 0.05, cz, 0.44, 0.1, 0.44);
      b.add("disc", M, "#E8BC5D", sx, 0.12, cz, 0.32, 0.05, 0.32);
      b.add("cyl", M, "#E8BC5D", sx, 0.56, cz, 0.07, 0.88, 0.07);
      b.add("heart", P, K.PALETTE.pink, sx, 0.76, cz + 0.16, 0.24, 0.24, 0.12);
      for (let k = 0; k < 3; k++) {
        const ka = (k * Math.PI * 2) / 3 + 0.4;
        b.add("ball", P, baseCols[k], sx + Math.cos(ka) * 0.15, 0.26, cz + Math.sin(ka) * 0.15, 0.22, 0.22, 0.22);
      }
    }
    // 메인 무지개 파스텔 풍선 아치 11개
    const bCols = [
      K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.sky,
      K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.sky, K.PALETTE.pink,
    ];
    for (let i = 0; i < 11; i++) {
      const a = Math.PI - (i / 10) * Math.PI;
      const bx = cx + Math.cos(a) * 0.76;
      const by = 1.02 + Math.sin(a) * 0.98;
      const sz = 0.34 + (i % 2) * 0.05;
      b.add("ball", P, bCols[i], bx, by, cz + (i % 2 ? 0.03 : -0.03), sz, sz * 1.08, sz);
    }
    // 아치 사이사이 진주·골드·파스텔 미니 풍선 8개
    const miniCols = [K.PALETTE.white, "#F7D478", K.PALETTE.pink, K.PALETTE.mint];
    for (let i = 0; i < 8; i++) {
      const a = Math.PI - ((i + 0.5) / 8) * Math.PI;
      const bx = cx + Math.cos(a) * 0.62;
      const by = 1.0 + Math.sin(a) * 0.84;
      b.add("ball", P, miniCols[i % 4], bx, by, cz + (i % 2 ? -0.14 : 0.14), 0.19, 0.2, 0.19);
    }
    // 아치 최상단 빛나는 골드 별 + 양옆 미니 하트
    b.add("star", G, "#FFE58F", cx, 2.28, cz + 0.04, 0.3, 0.3, 0.09);
    b.add("heart", P, K.PALETTE.pink, cx - 0.28, 2.18, cz + 0.08, 0.16, 0.16, 0.08, 0, 0, 0.22);
    b.add("heart", P, K.PALETTE.sky, cx + 0.28, 2.18, cz + 0.08, 0.16, 0.16, 0.08, 0, 0, -0.22);
  },

  rk_hotspot_snack_island(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.78, 0.88);
    // 골드 걸레받이 + 민트 하부장 + 크림 패널 + 세로 몰딩 + 대리석 상판
    b.add("box", M, "#E8BC5D", cx, 0.035, cz, 1.56, 0.07, 0.66);
    b.add("box", M, K.PALETTE.mint, cx, 0.32, cz, 1.62, 0.5, 0.72);
    b.add("box", P, K.PALETTE.cream, cx, 0.32, cz + 0.365, 1.46, 0.38, 0.025);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, "#84BA9F", cx + i * 0.44, 0.32, cz + 0.38, 0.04, 0.36, 0.02);
    }
    b.add("box", M, K.PALETTE.white, cx, 0.585, cz, 1.66, 0.05, 0.76);
    // 골드 4기둥 + 유리 쇼케이스 + 상단 코니스 + 따뜻한 LED 조명 바
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#E8BC5D", cx + sx * 0.76, 0.94, cz + sz * 0.32, 0.045, 0.68, 0.045);
      }
    }
    b.add("box", GL, "#E8F7FF", cx, 0.94, cz, 1.56, 0.66, 0.66);
    b.add("box", M, K.PALETTE.mint, cx, 1.29, cz, 1.62, 0.06, 0.7);
    b.add("box", G, "#FFF4CC", cx, 1.24, cz, 1.4, 0.04, 0.12);
    // 내부 2단 흰색 선반
    b.add("box", M, K.PALETTE.white, cx, 0.62, cz, 1.46, 0.03, 0.56);
    b.add("box", M, K.PALETTE.white, cx, 0.94, cz - 0.04, 1.46, 0.03, 0.46);
    // 1단: 딸기 쇼트케이크 + 베리 무스 케이크 + 캐러멜 푸딩
    b.add("disc", M, "#E8BC5D", cx - 0.46, 0.65, cz, 0.36, 0.02, 0.36);
    b.add("cyl", P, K.PALETTE.white, cx - 0.46, 0.74, cz, 0.3, 0.16, 0.3);
    b.add("cyl", P, K.PALETTE.pink, cx - 0.46, 0.74, cz, 0.306, 0.045, 0.306);
    b.add("ball", P, "#E295B4", cx - 0.46, 0.84, cz, 0.08, 0.08, 0.08);
    b.add("ball", P, "#E295B4", cx - 0.54, 0.835, cz + 0.06, 0.065, 0.065, 0.065);
    b.add("ball", P, "#E295B4", cx - 0.38, 0.835, cz - 0.05, 0.065, 0.065, 0.065);
    b.add("disc", M, "#E8BC5D", cx + 0.02, 0.65, cz, 0.36, 0.02, 0.36);
    b.add("cyl", P, K.PALETTE.pink, cx + 0.02, 0.74, cz, 0.31, 0.16, 0.31);
    b.add("dome", P, K.PALETTE.white, cx + 0.02, 0.82, cz, 0.18, 0.07, 0.18);
    b.add("ball", P, "#E295B4", cx + 0.02, 0.9, cz, 0.07, 0.07, 0.07);
    b.add("disc", M, K.PALETTE.white, cx + 0.48, 0.65, cz, 0.32, 0.02, 0.32);
    b.add("dome", P, K.PALETTE.butter, cx + 0.48, 0.66, cz, 0.24, 0.16, 0.24);
    b.add("dome", P, K.PALETTE.woodDeep, cx + 0.48, 0.77, cz, 0.15, 0.06, 0.15);
    // 2단: 마카롱 5종 트레이
    b.add("box", M, K.PALETTE.white, cx, 0.97, cz - 0.04, 1.24, 0.02, 0.3);
    const macCols = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.butter, K.PALETTE.sky];
    for (let i = 0; i < 5; i++) {
      b.add("disc", P, macCols[i], cx - 0.48 + i * 0.24, 1.02, cz - 0.04, 0.17, 0.085, 0.17);
    }
    // 지붕 위 미니 메뉴판 + 리본 케이크 상자
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.48, 1.4, cz, 0.26, 0.18, 0.04, 0, -0.25, 0);
    b.add("box", M, K.PALETTE.white, cx - 0.48, 1.4, cz + 0.025, 0.2, 0.12, 0.015, 0, -0.25, 0);
    b.add("box", M, K.PALETTE.pink, cx + 0.46, 1.39, cz, 0.3, 0.14, 0.28, 0.12);
    b.add("box", M, K.PALETTE.white, cx + 0.46, 1.395, cz, 0.31, 0.15, 0.05, 0.12);
  },

  rk_landmark_trophy_case(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.94, 0.94);
    // 2단 플럼·골드 받침대 + 명판
    b.add("box", M, K.PALETTE.ink, cx, 0.04, cz, 0.84, 0.08, 0.84);
    b.add("box", M, K.PALETTE.plum, cx, 0.36, cz, 0.78, 0.56, 0.78);
    b.add("box", M, "#A58FCC", cx, 0.36, cz + 0.395, 0.56, 0.38, 0.02);
    b.add("box", M, "#E8BC5D", cx, 0.44, cz + 0.41, 0.32, 0.11, 0.018);
    b.add("box", M, "#E8BC5D", cx, 0.66, cz, 0.84, 0.06, 0.84);
    // 골드 4기둥 유리 타워 + 상하 스포트라이트
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#E8BC5D", cx + sx * 0.35, 1.18, cz + sz * 0.35, 0.048, 0.98, 0.048);
      }
    }
    b.add("box", GL, "#E8F7FF", cx, 1.18, cz, 0.7, 0.96, 0.7);
    b.add("disc", G, "#FFF3C4", cx, 0.71, cz, 0.5, 0.03, 0.5);
    b.add("disc", G, "#FFF3C4", cx, 1.64, cz, 0.44, 0.03, 0.44);
    // 벨벳 단상 위 대형 골드 우승 트로피 + 미니 메달 2개
    b.add("disc", P, "#A58FCC", cx, 0.76, cz, 0.42, 0.08, 0.42);
    b.add("cyl", M, "#E8BC5D", cx, 0.86, cz, 0.22, 0.12, 0.22);
    b.add("cyl", M, K.PALETTE.butter, cx, 0.98, cz, 0.09, 0.14, 0.09);
    b.add("cone", M, K.PALETTE.butter, cx, 1.16, cz, 0.34, 0.28, 0.34, 0, Math.PI, 0);
    b.add("ring", M, "#FFF0A8", cx, 1.29, cz, 0.34, 0.34, 0.16, 0, Math.PI / 2, 0);
    b.add("ring", M, "#E8BC5D", cx - 0.18, 1.17, cz, 0.16, 0.18, 0.14);
    b.add("ring", M, "#E8BC5D", cx + 0.18, 1.17, cz, 0.16, 0.18, 0.14);
    b.add("star", G, "#FFF6C8", cx, 1.4, cz, 0.18, 0.18, 0.05);
    b.add("disc", M, K.PALETTE.sky, cx - 0.24, 0.78, cz + 0.22, 0.12, 0.03, 0.12, 0, 0.7, 0);
    b.add("disc", M, K.PALETTE.pink, cx + 0.24, 0.78, cz + 0.22, 0.12, 0.03, 0.12, 0, 0.7, 0);
    // 상단 플럼·골드 코니스 + 4모서리 장식 + 빛나는 별 문장
    b.add("box", M, K.PALETTE.plum, cx, 1.71, cz, 0.82, 0.1, 0.82);
    b.add("box", M, "#E8BC5D", cx, 1.78, cz, 0.76, 0.04, 0.76);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("ball", M, K.PALETTE.butter, cx + sx * 0.34, 1.82, cz + sz * 0.34, 0.075, 0.075, 0.075);
      }
    }
    b.add("star", G, K.PALETTE.butter, cx, 1.92, cz, 0.3, 0.3, 0.09);
  },

  rk_landmark_ring_booth(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.92, 0.92);
    // 2단 스튜디오 원형 매트
    b.add("disc", P, K.PALETTE.lavender, cx, 0.015, cz, 0.86, 0.025, 0.86);
    b.add("disc", P, K.PALETTE.cream, cx, 0.025, cz, 0.66, 0.02, 0.66);
    // 3발 삼각대 + 골드 발끝 + 중앙 허브
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      b.add("cyl", M, K.PALETTE.plum, cx + Math.sin(a) * 0.16, 0.35, cz + Math.cos(a) * 0.16, 0.05, 0.72, 0.05, a, -0.36, 0); // 위가 가운데로 모이는 삼각대
      b.add("cyl", M, "#E8BC5D", cx + Math.sin(a) * 0.28, 0.06, cz + Math.cos(a) * 0.28, 0.06, 0.08, 0.06);
    }
    b.add("cyl", M, K.PALETTE.plum, cx, 0.66, cz, 0.13, 0.1, 0.13);
    // 신축 스탠드 기둥 + 골드 칼라 + 방송용 마이크/ON-AIR 램프
    b.add("cyl", M, K.PALETTE.plum, cx, 0.92, cz, 0.065, 0.48, 0.065);
    b.add("cyl", M, "#E8BC5D", cx, 1.16, cz, 0.085, 0.06, 0.085);
    b.add("cyl", M, "#A58FCC", cx, 1.28, cz, 0.05, 0.22, 0.05);
    b.add("pill", M, K.PALETTE.plum, cx - 0.14, 1.06, cz + 0.04, 0.03, 0.28, 0.03, 0, 0, 1.15);
    b.add("pill", P, K.PALETTE.ink, cx - 0.27, 1.14, cz + 0.06, 0.09, 0.14, 0.09);
    b.add("box", M, K.PALETTE.plum, cx + 0.18, 1.06, cz + 0.04, 0.24, 0.12, 0.08);
    b.add("box", G, "#F4A8BC", cx + 0.18, 1.06, cz + 0.085, 0.18, 0.07, 0.015);
    // 대형 화이트 발광 링라이트 (y = 1.68, 상단 2.12)
    b.add("ring", M, K.PALETTE.pink, cx, 1.68, cz - 0.03, 0.86, 0.86, 0.26);
    b.add("ring", G, K.PALETTE.white, cx, 1.68, cz + 0.01, 0.8, 0.8, 0.28);
    b.add("box", M, "#E8BC5D", cx, 2.1, cz, 0.12, 0.06, 0.08);
    // 중앙 방송용 카메라 (바디 · 뷰파인더 · 렌즈 · 골드 링 · 유리 · 녹화등) + 스마트폰 거치대
    b.add("box", M, K.PALETTE.mint, cx, 1.64, cz - 0.02, 0.24, 0.18, 0.14);
    b.add("box", M, K.PALETTE.plum, cx, 1.75, cz - 0.02, 0.1, 0.06, 0.1);
    b.add("cyl", M, K.PALETTE.ink, cx, 1.64, cz + 0.08, 0.12, 0.1, 0.12, 0, Math.PI / 2, 0);
    b.add("ring", M, "#E8BC5D", cx, 1.64, cz + 0.11, 0.12, 0.12, 0.12);
    b.add("disc", GL, K.PALETTE.sky, cx, 1.64, cz + 0.132, 0.09, 0.015, 0.09, 0, Math.PI / 2, 0);
    b.add("ball", G, "#F28B9B", cx + 0.09, 1.71, cz + 0.05, 0.035, 0.035, 0.035);
    b.add("pill", M, K.PALETTE.plum, cx + 0.18, 1.46, cz, 0.025, 0.22, 0.025, 0, 0, -0.9);
    b.add("box", G, K.PALETTE.sky, cx + 0.27, 1.54, cz + 0.02, 0.1, 0.16, 0.025, -0.2);
  },

  rk_landmark_lounge_pod(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.84, 1.84);
    // 둥근 원목·골드 플랫폼 + 앞쪽 진입 발판
    b.add("disc", M, K.PALETTE.plum, cx, 0.035, cz, 1.62, 0.07, 1.62);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.09, cz, 1.72, 0.08, 1.72);
    b.add("ring", M, "#E8BC5D", cx, 0.12, cz, 1.73, 1.73, 0.18, 0, Math.PI / 2, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.05, cz + 0.78, 0.84, 0.08, 0.26);
    // C자형 라벤더 방음 캡슐 벽체 + 내부 흡음 패드
    b.add("box", P, K.PALETTE.lavender, cx, 0.64, cz - 0.56, 1.28, 0.98, 0.22);
    b.add("box", P, K.PALETTE.cream, cx, 0.64, cz - 0.43, 1.12, 0.78, 0.08);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", P, K.PALETTE.lavender, cx + s * 0.62, 0.62, cz - 0.16, 0.22, 0.92, 0.92);
      b.add("box", P, "#A58FCC", cx + s * 0.5, 0.62, cz - 0.16, 0.06, 0.76, 0.76);
    }
    // 내부 포근한 크림 라운지 시트 + 쿠션 3종
    b.add("disc", P, K.PALETTE.cream, cx, 0.22, cz - 0.02, 1.18, 0.16, 1.02);
    b.add("dome", P, K.PALETTE.white, cx, 0.29, cz - 0.02, 1.1, 0.08, 0.94);
    b.add("ball", P, K.PALETTE.butter, cx - 0.3, 0.48, cz - 0.26, 0.32, 0.28, 0.22, 0.25);
    b.add("heart", P, K.PALETTE.pink, cx + 0.28, 0.48, cz - 0.26, 0.32, 0.3, 0.12, -0.25, -0.2, 0);
    b.add("pill", P, K.PALETTE.mint, cx, 0.44, cz - 0.28, 0.16, 0.34, 0.16, 0, 0, Math.PI / 2);
    // 돔 캐노피 지붕 + 골드 띠 + 내부 간접 무드등 + 독서등
    b.add("dome", P, "#A58FCC", cx, 1.12, cz - 0.08, 1.58, 0.68, 1.56);
    b.add("ring", M, "#E8BC5D", cx, 1.13, cz - 0.08, 1.6, 1.6, 0.2, 0, Math.PI / 2, 0);
    b.add("ring", G, "#FFF3CF", cx, 1.1, cz - 0.04, 1.36, 1.36, 0.24, 0, Math.PI / 2, 0);
    b.add("disc", M, "#E8BC5D", cx, 1.47, cz - 0.08, 0.36, 0.04, 0.36);
    b.add("ball", G, "#FFF6DC", cx, 1.36, cz - 0.12, 0.16, 0.12, 0.16);
    // 우측 스윙 사이드 테이블 (머그 · 태블릿) + 좌측 미니 벽등 + 앞쪽 발받침 푸프
    b.add("cyl", M, "#E8BC5D", cx + 0.62, 0.32, cz + 0.42, 0.06, 0.38, 0.06);
    b.add("disc", M, K.PALETTE.white, cx + 0.62, 0.52, cz + 0.42, 0.38, 0.04, 0.38);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.68, 0.59, cz + 0.38, 0.1, 0.11, 0.1);
    b.add("box", G, K.PALETTE.sky, cx + 0.56, 0.555, cz + 0.46, 0.16, 0.02, 0.2, 0.3);
    b.add("cyl", M, "#E8BC5D", cx - 0.44, 0.88, cz + 0.06, 0.05, 0.12, 0.05);
    b.add("ball", G, "#FFE8A3", cx - 0.44, 0.96, cz + 0.06, 0.11, 0.11, 0.11);
    b.add("disc", M, "#E8BC5D", cx - 0.18, 0.14, cz + 0.62, 0.42, 0.04, 0.42);
    b.add("disc", P, K.PALETTE.mint, cx - 0.18, 0.22, cz + 0.62, 0.46, 0.12, 0.46);
    b.add("dome", P, "#C7E8DC", cx - 0.18, 0.27, cz + 0.62, 0.44, 0.08, 0.44);
  },

  rk_landmark_banner_stand(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.8, 0.8);
    // 3단 의전용 크림·골드 받침대
    b.add("disc", M, K.PALETTE.plum, cx, 0.035, cz, 0.66, 0.07, 0.66);
    b.add("disc", M, K.PALETTE.cream, cx, 0.095, cz, 0.56, 0.06, 0.56);
    b.add("disc", M, "#E8BC5D", cx, 0.15, cz, 0.4, 0.06, 0.4);
    b.add("cyl", M, "#E8BC5D", cx, 0.22, cz, 0.16, 0.09, 0.16);
    // 골드 깃대 + 가로봉 + 양끝 피니얼 오브 + 걸이 링
    b.add("cyl", M, "#E8BC5D", cx, 1.12, cz - 0.06, 0.065, 1.96, 0.065);
    b.add("ring", M, K.PALETTE.butter, cx, 1.48, cz - 0.06, 0.12, 0.12, 0.16, 0, Math.PI / 2, 0);
    b.add("pill", M, "#E8BC5D", cx, 1.76, cz + 0.02, 0.055, 0.8, 0.055, 0, 0, Math.PI / 2);
    b.add("ball", M, K.PALETTE.butter, cx - 0.4, 1.76, cz + 0.02, 0.1, 0.1, 0.1);
    b.add("ball", M, K.PALETTE.butter, cx + 0.4, 1.76, cz + 0.02, 0.1, 0.1, 0.1);
    b.add("ring", M, "#E8BC5D", cx - 0.22, 1.73, cz + 0.03, 0.09, 0.09, 0.12, Math.PI / 2, 0, 0);
    b.add("ring", M, "#E8BC5D", cx + 0.22, 1.73, cz + 0.03, 0.09, 0.09, 0.12, Math.PI / 2, 0, 0);
    // 골드 테두리 라벤더 페넌트 천 + 뾰족 끝 + 골드 술 3개
    b.add("box", M, "#E8BC5D", cx, 1.26, cz + 0.03, 0.68, 0.94, 0.04);
    b.add("box", P, K.PALETTE.lavender, cx, 1.26, cz + 0.045, 0.6, 0.88, 0.045);
    b.add("box", P, "#A58FCC", cx, 1.26, cz + 0.065, 0.26, 0.86, 0.02);
    b.add("cone", M, "#E8BC5D", cx, 0.64, cz + 0.03, 0.68, 0.34, 0.04, 0, Math.PI, 0);
    b.add("cone", P, K.PALETTE.lavender, cx, 0.66, cz + 0.048, 0.6, 0.3, 0.045, 0, Math.PI, 0);
    b.add("pill", M, K.PALETTE.butter, cx - 0.3, 0.74, cz + 0.05, 0.04, 0.12, 0.04);
    b.add("pill", M, K.PALETTE.butter, cx + 0.3, 0.74, cz + 0.05, 0.04, 0.12, 0.04);
    b.add("pill", M, K.PALETTE.butter, cx, 0.44, cz + 0.05, 0.045, 0.14, 0.045);
    // 중앙 공식 인증 별빛 엠블럼 + 꼭대기 크라운 별
    b.add("ring", M, "#E8BC5D", cx, 1.3, cz + 0.085, 0.46, 0.46, 0.14);
    b.add("star", G, "#FFE58F", cx, 1.3, cz + 0.095, 0.34, 0.34, 0.07);
    b.add("ball", G, "#FFF4C8", cx - 0.2, 1.0, cz + 0.085, 0.05, 0.05, 0.04);
    b.add("ball", G, "#FFF4C8", cx + 0.2, 1.0, cz + 0.085, 0.05, 0.05, 0.04);
    b.add("disc", M, "#E8BC5D", cx, 2.08, cz - 0.06, 0.16, 0.04, 0.16);
    b.add("star", G, K.PALETTE.butter, cx, 2.22, cz - 0.06, 0.28, 0.28, 0.09);
  },

  // ── 10차(2026-12-08): 등급 가구 — 전국구 4종 (로열 소파 지붕 링·별은 돔 꼭대기 2.03에 맞춰 내림) ──
  rk_national_fountain(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.9, 1.9);
    // 1단 대리석 원형 수조 + 골드 림 + 빛나는 하늘빛 물판
    b.add("disc", M, "#E6DDD5", cx, 0.05, cz, 1.8, 0.1, 1.8);
    b.add("disc", M, K.PALETTE.cream, cx, 0.2, cz, 1.7, 0.24, 1.7);
    b.add("ring", M, "#E8BC5D", cx, 0.33, cz, 1.72, 1.72, 0.24, 0, Math.PI / 2, 0);
    b.add("disc", G, "#BDE7FA", cx, 0.335, cz, 1.5, 0.03, 1.5);
    // 수조 테두리 4방향 골드 구 장식 + 물 위 연잎과 연꽃 2송이
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      b.add("ball", M, "#E8BC5D", cx + Math.cos(a) * 0.84, 0.4, cz + Math.sin(a) * 0.84, 0.13, 0.13, 0.13);
    }
    for (let s = -1; s <= 1; s += 2) {
      b.add("disc", P, K.PALETTE.leaf, cx + s * 0.48, 0.36, cz + s * 0.36, 0.26, 0.02, 0.26);
      b.add("dome", P, K.PALETTE.pink, cx + s * 0.48, 0.37, cz + s * 0.36, 0.14, 0.09, 0.14);
    }
    // 중앙 대리석 기둥 + 2단 수조 + 골드 테두리 + 윗물판
    b.add("cyl", M, K.PALETTE.cream, cx, 0.64, cz, 0.36, 0.62, 0.36);
    b.add("ring", M, "#E8BC5D", cx, 0.64, cz, 0.42, 0.42, 0.18, 0, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.white, cx, 0.94, cz, 0.96, 0.15, 0.96);
    b.add("ring", M, "#E8BC5D", cx, 1.01, cz, 0.98, 0.98, 0.18, 0, Math.PI / 2, 0);
    b.add("disc", G, "#D4F2FF", cx, 1.02, cz, 0.82, 0.03, 0.82);
    // 4줄기 곡선 폭포 물줄기 + 물보라 + 물결 파문
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.35;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      b.add("arch", GL, "#9CE0FA", cx + ca * 0.48, 0.72, cz + sa * 0.48, 0.36, 0.52, 0.2, -a, 0, 0);
      b.add("ball", G, "#E3F8FF", cx + ca * 0.58, 0.4, cz + sa * 0.58, 0.16, 0.12, 0.16);
      b.add("ring", G, "#DFF6FF", cx + ca * 0.58, 0.355, cz + sa * 0.58, 0.28, 0.28, 0.12, 0, Math.PI / 2, 0);
    }
    // 꼭대기 골드 첨탑 + 연꽃 받침 + 후광 링 + 대형 황금 별
    b.add("cyl", M, "#E8BC5D", cx, 1.2, cz, 0.14, 0.36, 0.14);
    b.add("cone", M, K.PALETTE.butter, cx, 1.38, cz, 0.3, 0.16, 0.3, 0, Math.PI, 0);
    b.add("ring", G, "#FFF3C4", cx, 1.62, cz, 0.56, 0.56, 0.14);
    b.add("star", G, K.PALETTE.butter, cx, 1.62, cz, 0.46, 0.46, 0.14);
    b.add("ball", G, "#FFF8DC", cx - 0.3, 1.72, cz + 0.08, 0.07, 0.07, 0.07);
    b.add("ball", G, "#FFF8DC", cx + 0.3, 1.54, cz - 0.08, 0.065, 0.065, 0.065);
  },

  rk_national_stage_arch(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 2.86, 0.92);
    // 로열 레드카펫 러너 + 골드 테두리 + 앞뒤 골드 프린지
    b.add("box", P, "#C96D80", cx, 0.015, cz, 2.14, 0.03, 0.82);
    b.add("box", P, K.PALETTE.butter, cx, 0.026, cz, 1.96, 0.025, 0.72);
    b.add("box", P, "#E7A0AC", cx, 0.036, cz, 1.84, 0.022, 0.64);
    b.add("box", M, "#E8BC5D", cx, 0.016, cz - 0.42, 2.08, 0.022, 0.04);
    b.add("box", M, "#E8BC5D", cx, 0.016, cz + 0.42, 2.08, 0.022, 0.04);
    // 좌우 아이보리·골드 대형 기둥 + 바닥 업라이트 + VIP 스탠션
    for (let s = -1; s <= 1; s += 2) {
      const sx = cx + s * 1.14;
      b.add("box", M, K.PALETTE.plum, sx, 0.05, cz, 0.46, 0.1, 0.46);
      b.add("box", M, K.PALETTE.cream, sx, 0.16, cz, 0.4, 0.14, 0.4);
      b.add("cyl6", M, K.PALETTE.white, sx, 0.9, cz, 0.34, 1.36, 0.34);
      b.add("box", M, "#E8BC5D", sx, 0.9, cz + 0.165, 0.08, 1.24, 0.03);
      b.add("box", M, "#E8BC5D", sx, 1.6, cz, 0.42, 0.1, 0.42);
      b.add("box", M, K.PALETTE.butter, sx, 1.67, cz, 0.36, 0.05, 0.36);
      b.add("cyl", M, K.PALETTE.plum, cx + s * 0.8, 0.06, cz + 0.28, 0.12, 0.09, 0.12, 0, -0.4, 0);
      b.add("ball", G, "#FFF3C4", cx + s * 0.8, 0.1, cz + 0.26, 0.09, 0.08, 0.09);
      b.add("cyl", M, "#E8BC5D", cx + s * 0.84, 0.34, cz - 0.28, 0.055, 0.64, 0.055);
      b.add("ball", M, K.PALETTE.butter, cx + s * 0.84, 0.68, cz - 0.28, 0.11, 0.11, 0.11);
    }
    // 3중 웅장한 아치 (로열 라벤더 · 골드 몰딩 · 빛나는 내부 라인) + 드리워진 페넌트
    b.add("arch", P, "#A58FCC", cx, 1.62, cz, 2.36, 1.44, 1.35);
    b.add("arch", M, "#E8BC5D", cx, 1.62, cz + 0.05, 2.26, 1.38, 0.72);
    b.add("arch", G, "#FFF3CF", cx, 1.62, cz + 0.08, 2.12, 1.28, 0.36);
    b.add("cone", P, K.PALETTE.lavender, cx - 0.92, 1.44, cz + 0.12, 0.22, 0.34, 0.04, 0, Math.PI, 0);
    b.add("cone", P, K.PALETTE.lavender, cx + 0.92, 1.44, cz + 0.12, 0.22, 0.34, 0.04, 0, Math.PI, 0);
    // 5개의 빛나는 챔피언 별 문장 + 중앙 골드 후광 링
    b.add("ring", M, "#E8BC5D", cx, 2.3, cz + 0.12, 0.52, 0.52, 0.14);
    for (let i = -2; i <= 2; i++) {
      const a = (i / 2) * 0.64;
      const bx = cx + Math.sin(a) * 1.1;
      const by = 1.64 + Math.cos(a) * 0.66;
      const sc = i === 0 ? 0.42 : 0.24;
      b.add("star", G, K.PALETTE.butter, bx, by, cz + 0.14, sc, sc, 0.11);
    }
  },

  rk_national_holo_monolith(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.82, 0.86);
    // 다단 플래그십 베이스 + 홀로그램 투사 렌즈 + 전면 발광 바
    b.add("box", M, K.PALETTE.ink, cx, 0.05, cz, 1.68, 0.1, 0.76);
    b.add("box", M, K.PALETTE.plum, cx, 0.18, cz, 1.58, 0.16, 0.68);
    b.add("box", M, "#E8BC5D", cx, 0.28, cz, 1.48, 0.05, 0.62);
    b.add("box", M, K.PALETTE.cream, cx, 0.38, cz, 1.4, 0.16, 0.56);
    b.add("disc", G, "#AEEBFF", cx, 0.47, cz, 0.72, 0.025, 0.34);
    b.add("pill", G, K.PALETTE.sky, cx - 0.34, 0.28, cz + 0.33, 0.03, 0.54, 0.03, 0, 0, Math.PI / 2);
    b.add("pill", G, K.PALETTE.butter, cx + 0.34, 0.28, cz + 0.33, 0.03, 0.54, 0.03, 0, 0, Math.PI / 2);
    // 양옆 크리스탈 유리 + 골드 지지 핀 기둥
    for (let s = -1; s <= 1; s += 2) {
      const sx = cx + s * 0.68;
      b.add("box", GL, "#DFF3FB", sx, 1.08, cz, 0.12, 1.24, 0.3);
      b.add("cyl6", M, "#E8BC5D", sx, 1.1, cz, 0.09, 1.28, 0.09);
      b.add("ball", G, "#FFF3C4", sx, 1.78, cz, 0.12, 0.12, 0.12);
    }
    // 공중에 뜬 홀로그램 스크린 + 상하 스캔라인 테두리
    b.add("box", GL, "#DFF6FF", cx, 1.16, cz, 1.22, 0.88, 0.06);
    b.add("pill", G, "#9CE6FF", cx, 1.6, cz, 0.035, 1.22, 0.035, 0, 0, Math.PI / 2);
    b.add("pill", G, "#9CE6FF", cx, 0.72, cz, 0.035, 1.22, 0.035, 0, 0, Math.PI / 2);
    // 실시간 랭킹 막대 3단 + 순위 아이콘 3종 + 우측 하단 이퀄라이저 4개
    b.add("star", G, "#FFE58F", cx - 0.46, 1.4, cz + 0.04, 0.14, 0.14, 0.03);
    b.add("box", G, K.PALETTE.butter, cx + 0.04, 1.4, cz + 0.04, 0.78, 0.13, 0.025);
    b.add("heart", G, K.PALETTE.pink, cx - 0.46, 1.18, cz + 0.04, 0.13, 0.13, 0.03);
    b.add("box", G, K.PALETTE.pink, cx - 0.04, 1.18, cz + 0.04, 0.62, 0.11, 0.025);
    b.add("disc", G, K.PALETTE.mint, cx - 0.46, 0.96, cz + 0.04, 0.12, 0.03, 0.12, 0, Math.PI / 2, 0);
    b.add("box", G, K.PALETTE.mint, cx - 0.12, 0.96, cz + 0.04, 0.46, 0.11, 0.025);
    const eqH = [0.12, 0.2, 0.15, 0.24];
    for (let i = 0; i < 4; i++) {
      b.add("pill", G, K.PALETTE.sky, cx + 0.22 + i * 0.09, 0.82 + eqH[i] * 0.5, cz + 0.04, 0.035, eqH[i], 0.03);
    }
    // 상단 부유 홀로그램 궤도 링 2개 + 대형 별 + 부유 데이터 오브 2개
    b.add("ring", G, "#FFE58F", cx, 1.94, cz, 0.62, 0.62, 0.14, 0.3, 1.1, 0);
    b.add("ring", G, "#AEEBFF", cx, 1.94, cz, 0.54, 0.54, 0.12, -0.4, 1.2, 0);
    b.add("star", G, K.PALETTE.butter, cx, 1.94, cz, 0.4, 0.4, 0.12);
    b.add("ball", G, "#C8F0FF", cx - 0.36, 1.88, cz + 0.08, 0.075, 0.075, 0.075);
    b.add("ball", G, "#C8F0FF", cx + 0.36, 2.0, cz - 0.06, 0.075, 0.075, 0.075);
  },

  rk_national_royal_lounge(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.88, 1.84);
    // 로열 원형 러그 + 골드 테두리
    b.add("disc", P, K.PALETTE.cream, cx, 0.015, cz, 1.84, 0.025, 1.8);
    b.add("ring", M, "#E8BC5D", cx, 0.025, cz, 1.82, 1.78, 0.12, 0, Math.PI / 2, 0);
    // 4주식 샴페인 골드 캐노피 기둥 + 묶인 쉬폰 커튼 4장 + 골드 커튼 끈
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        const px = cx + sx * 0.7;
        const pz = cz + sz * 0.64;
        b.add("cyl", M, "#E8BC5D", px, 0.08, pz, 0.13, 0.14, 0.13);
        b.add("cyl", M, "#E8BC5D", px, 0.98, pz, 0.08, 1.76, 0.08);
        b.add("ball", M, K.PALETTE.butter, px, 1.9, pz, 0.13, 0.13, 0.13);
        b.add("pill", P, K.PALETTE.white, px - sx * 0.05, 1.24, pz - sz * 0.04, 0.14, 1.06, 0.14);
        b.add("ring", M, "#E8BC5D", px - sx * 0.05, 0.96, pz - sz * 0.04, 0.16, 0.16, 0.16, 0, Math.PI / 2, 0);
      }
    }
    // 2단 로즈 벨벳 데이베드 + 크림 매트리스 + 2단 등받이
    b.add("box", P, "#E295B4", cx, 0.2, cz, 1.54, 0.14, 1.42);
    b.add("box", P, K.PALETTE.pink, cx, 0.34, cz, 1.52, 0.2, 1.4);
    b.add("box", P, K.PALETTE.cream, cx, 0.48, cz, 1.38, 0.12, 1.26);
    b.add("dome", P, K.PALETTE.white, cx, 0.53, cz + 0.02, 1.28, 0.07, 1.16);
    b.add("box", P, K.PALETTE.pink, cx, 0.74, cz - 0.56, 1.42, 0.42, 0.16);
    b.add("box", P, K.PALETTE.white, cx, 0.74, cz - 0.46, 1.28, 0.3, 0.07);
    b.add("pill", P, K.PALETTE.pink, cx, 0.96, cz - 0.56, 0.16, 1.42, 0.16, 0, 0, Math.PI / 2);
    // VIP 포인트 쿠션 (하트 · 별 · 양옆 라벤더 볼스터) + 앞쪽 민트 담요 + 샴페인 트레이
    b.add("heart", P, "#E295B4", cx - 0.32, 0.7, cz - 0.3, 0.36, 0.36, 0.14, 0.15, -0.2, 0);
    b.add("star", P, K.PALETTE.butter, cx + 0.32, 0.7, cz - 0.3, 0.36, 0.36, 0.14, -0.15, -0.2, 0);
    b.add("pill", P, K.PALETTE.lavender, cx - 0.56, 0.62, cz - 0.04, 0.16, 0.44, 0.16, 0, Math.PI / 2, 0);
    b.add("pill", P, K.PALETTE.lavender, cx + 0.56, 0.62, cz - 0.04, 0.16, 0.44, 0.16, 0, Math.PI / 2, 0);
    b.add("box", P, K.PALETTE.mint, cx + 0.38, 0.56, cz + 0.38, 0.52, 0.04, 0.48);
    b.add("box", P, "#84BA9F", cx + 0.38, 0.4, cz + 0.64, 0.52, 0.3, 0.04);
    b.add("disc", M, "#E8BC5D", cx - 0.36, 0.565, cz + 0.36, 0.3, 0.025, 0.3);
    b.add("cyl", GL, "#DFF3FB", cx - 0.36, 0.66, cz + 0.36, 0.09, 0.16, 0.09);
    // 상단 골드 캐노피 프레임 + 라벤더 돔 천막 + 내부 무드 샹들리에 + 꼭대기 왕관 별
    b.add("box", M, "#E8BC5D", cx, 1.82, cz, 1.54, 0.09, 1.42);
    b.add("dome", P, K.PALETTE.lavender, cx, 1.86, cz, 1.52, 0.34, 1.4);
    b.add("ring", M, "#E8BC5D", cx, 2.04, cz, 0.52, 0.52, 0.16, 0, Math.PI / 2, 0);
    b.add("star", G, "#FFE58F", cx, 2.17, cz, 0.28, 0.28, 0.09);
    b.add("ball", G, "#FFF4C8", cx, 1.72, cz, 0.18, 0.16, 0.18);
  },

  // ── 11차(2026-12-08): 기념 액자 6종(같은 종류 액자 13개가 공유 — 렌더러 ANNIV_FRAME_MODEL)·이야기 선물 3종. 이젤 앞다리는 위가 모이게 기울임 ──
  anniv_open100(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.82);
    // 원목 이젤 + 액자 뼈대
    b.add("cyl", M, K.PALETTE.woodDeep, cx - 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, -0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.5, cz - 0.2, 0.065, 1.02, 0.065, 0, 0.3, 0);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.5, cz + 0.12, 0.68, 0.06, 0.12);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.94, cz + 0.1, 0.72, 0.82, 0.08, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.cream, cx, 0.94, cz + 0.145, 0.6, 0.7, 0.03, 0, -0.12, 0);
    b.add("box", P, "#F4B5C8", cx, 1.0, cz + 0.165, 0.48, 0.44, 0.02, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.7, cz + 0.2, 0.36, 0.045, 0.02, 0, -0.12, 0);
    // 상단 코랄 핑크 리본 매듭
    b.add("pill", P, "#F296A6", cx - 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, 1.15);
    b.add("pill", P, "#F296A6", cx + 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, -1.15);
    b.add("ball", P, "#F4B5C8", cx, 1.38, cz + 0.09, 0.09, 0.09, 0.08);
    b.add("pill", P, "#F296A6", cx - 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, 0.35);
    b.add("pill", P, "#F296A6", cx + 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, -0.35);
    // 속 그림: 작은 가게 정면(줄무늬 차양 · 문 · 따뜻한 창) + 리본 커팅 테이프
    b.add("box", M, K.PALETTE.white, cx, 0.96, cz + 0.18, 0.34, 0.24, 0.02, 0, -0.12, 0);
    b.add("box", P, "#F296A6", cx - 0.11, 1.1, cz + 0.17, 0.12, 0.07, 0.03, 0, -0.12, 0);
    b.add("box", P, K.PALETTE.white, cx, 1.1, cz + 0.17, 0.12, 0.07, 0.03, 0, -0.12, 0);
    b.add("box", P, "#F296A6", cx + 0.11, 1.1, cz + 0.17, 0.12, 0.07, 0.03, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.07, 0.92, cz + 0.195, 0.09, 0.14, 0.015, 0, -0.12, 0);
    b.add("box", G, "#FFF2B2", cx + 0.07, 0.95, cz + 0.19, 0.11, 0.1, 0.015, 0, -0.12, 0);
    b.add("pill", P, "#E27890", cx, 0.87, cz + 0.21, 0.028, 0.42, 0.025, 0, -0.12, Math.PI / 2);
    b.add("ball", M, K.PALETTE.butter, cx, 0.87, cz + 0.22, 0.06, 0.055, 0.04);
    // 발치 축하 선물상자 + 선반 미니 꽃다발
    b.add("box", M, K.PALETTE.pink, cx + 0.26, 0.11, cz + 0.22, 0.22, 0.18, 0.2, 0.2);
    b.add("box", M, K.PALETTE.white, cx + 0.26, 0.115, cz + 0.22, 0.23, 0.19, 0.04, 0.2);
    b.add("ball", P, K.PALETTE.butter, cx + 0.26, 0.22, cz + 0.22, 0.07, 0.05, 0.07);
    b.add("bush", P, K.PALETTE.leaf, cx - 0.24, 0.56, cz + 0.15, 0.14, 0.1, 0.12);
    b.add("ball", P, K.PALETTE.butter, cx - 0.24, 0.61, cz + 0.17, 0.06, 0.06, 0.06);
  },

  anniv_guests1000(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.82);
    // 원목 이젤 + 액자 뼈대
    b.add("cyl", M, K.PALETTE.woodDeep, cx - 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, -0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.5, cz - 0.2, 0.065, 1.02, 0.065, 0, 0.3, 0);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.5, cz + 0.12, 0.68, 0.06, 0.12);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.94, cz + 0.1, 0.72, 0.82, 0.08, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.cream, cx, 0.94, cz + 0.145, 0.6, 0.7, 0.03, 0, -0.12, 0);
    b.add("box", P, "#BFE6D2", cx, 1.0, cz + 0.165, 0.48, 0.44, 0.02, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.7, cz + 0.2, 0.36, 0.045, 0.02, 0, -0.12, 0);
    // 상단 세이지 그린 리본 매듭
    b.add("pill", P, "#8CC29E", cx - 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, 1.15);
    b.add("pill", P, "#8CC29E", cx + 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, -1.15);
    b.add("ball", P, "#BFE6D2", cx, 1.38, cz + 0.09, 0.09, 0.09, 0.08);
    b.add("pill", P, "#8CC29E", cx - 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, 0.35);
    b.add("pill", P, "#8CC29E", cx + 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, -0.35);
    // 속 그림: 옹기종기 모인 손님 단체 사진 (5명 머리 + 머리색 + 색종이)
    const heads = [
      [-0.09, 1.06, 0.17, K.PALETTE.plum], [0.09, 1.06, 0.17, K.PALETTE.woodDeep],
      [-0.14, 0.92, 0.195, "#F4A7B9"], [0, 0.92, 0.195, K.PALETTE.butter], [0.14, 0.92, 0.195, "#95C3E2"],
    ];
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      b.add("ball", P, "#F8DFC8", cx + h[0], h[1], cz + h[2], 0.11, 0.11, 0.06);
      b.add("dome", P, h[3], cx + h[0], h[1] + 0.02, cz + h[2], 0.115, 0.065, 0.065);
    }
    b.add("ball", P, K.PALETTE.pink, cx - 0.17, 1.15, cz + 0.17, 0.045, 0.045, 0.03);
    b.add("ball", P, K.PALETTE.butter, cx, 1.17, cz + 0.17, 0.045, 0.045, 0.03);
    b.add("ball", P, K.PALETTE.sky, cx + 0.17, 1.15, cz + 0.17, 0.045, 0.045, 0.03);
    // 선반 폴라로이드 사진 2장 + 발치 미니 화분
    b.add("box", M, K.PALETTE.white, cx - 0.2, 0.59, cz + 0.17, 0.14, 0.16, 0.02, 0, -0.12, 0.14);
    b.add("box", P, K.PALETTE.sky, cx - 0.2, 0.61, cz + 0.182, 0.1, 0.09, 0.01, 0, -0.12, 0.14);
    b.add("box", M, K.PALETTE.white, cx + 0.21, 0.59, cz + 0.17, 0.14, 0.16, 0.02, 0, -0.12, -0.12);
    b.add("box", P, K.PALETTE.pink, cx + 0.21, 0.61, cz + 0.182, 0.1, 0.09, 0.01, 0, -0.12, -0.12);
    b.add("cyl", M, K.PALETTE.mint, cx - 0.26, 0.09, cz + 0.22, 0.18, 0.16, 0.18);
    b.add("bush", P, "#8CC29E", cx - 0.26, 0.22, cz + 0.22, 0.22, 0.16, 0.22);
  },

  anniv_regular365(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.82);
    // 원목 이젤 + 액자 뼈대
    b.add("cyl", M, K.PALETTE.woodDeep, cx - 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, -0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.5, cz - 0.2, 0.065, 1.02, 0.065, 0, 0.3, 0);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.5, cz + 0.12, 0.68, 0.06, 0.12);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.94, cz + 0.1, 0.72, 0.82, 0.08, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.cream, cx, 0.94, cz + 0.145, 0.6, 0.7, 0.03, 0, -0.12, 0);
    b.add("box", P, "#FBE7A8", cx, 1.0, cz + 0.165, 0.48, 0.44, 0.02, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.7, cz + 0.2, 0.36, 0.045, 0.02, 0, -0.12, 0);
    // 상단 버터 골드 리본 매듭
    b.add("pill", P, "#E8C46A", cx - 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, 1.15);
    b.add("pill", P, "#E8C46A", cx + 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, -1.15);
    b.add("ball", P, "#FBE7A8", cx, 1.38, cz + 0.09, 0.09, 0.09, 0.08);
    b.add("pill", P, "#E8C46A", cx - 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, 0.35);
    b.add("pill", P, "#E8C46A", cx + 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, -0.35);
    // 속 그림: 나란히 선 두 사람 + 두 개의 하트
    b.add("dome", P, K.PALETTE.mint, cx - 0.1, 0.84, cz + 0.195, 0.16, 0.11, 0.06);
    b.add("ball", P, "#F8DFC8", cx - 0.1, 0.99, cz + 0.18, 0.12, 0.12, 0.06);
    b.add("dome", P, K.PALETTE.plum, cx - 0.1, 1.01, cz + 0.18, 0.125, 0.07, 0.065);
    b.add("dome", P, K.PALETTE.pink, cx + 0.1, 0.84, cz + 0.195, 0.16, 0.11, 0.06);
    b.add("ball", P, "#F8DFC8", cx + 0.1, 0.99, cz + 0.18, 0.12, 0.12, 0.06);
    b.add("dome", P, K.PALETTE.woodDeep, cx + 0.1, 1.01, cz + 0.18, 0.125, 0.07, 0.065);
    b.add("heart", P, "#F296A6", cx - 0.05, 1.13, cz + 0.17, 0.12, 0.12, 0.04, 0, -0.12, 0.15);
    b.add("heart", G, "#FFE58F", cx + 0.08, 1.14, cz + 0.17, 0.1, 0.1, 0.04, 0, -0.12, -0.18);
    // 선반 꽃 한 송이 + 발치 커플 머그잔 · 편지 봉투
    b.add("pill", M, K.PALETTE.leafDeep, cx - 0.04, 0.545, cz + 0.15, 0.022, 0.22, 0.022, 0, 0, Math.PI / 2);
    b.add("ball", P, K.PALETTE.butter, cx + 0.08, 0.555, cz + 0.15, 0.075, 0.065, 0.075);
    b.add("cyl", M, K.PALETTE.pink, cx - 0.24, 0.06, cz + 0.22, 0.11, 0.11, 0.11);
    b.add("cyl", M, K.PALETTE.sky, cx - 0.1, 0.06, cz + 0.25, 0.11, 0.11, 0.11);
    b.add("box", M, K.PALETTE.white, cx + 0.22, 0.02, cz + 0.22, 0.2, 0.025, 0.15, -0.25);
    b.add("ball", P, "#F296A6", cx + 0.22, 0.036, cz + 0.22, 0.045, 0.02, 0.045);
  },

  anniv_national365(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 0.84);
    // 고급 월넛·골드 이젤 + 골드 테두리 액자
    b.add("cyl", M, "#8C624A", cx - 0.24, 0.5, cz + 0.06, 0.07, 1.0, 0.07, 0, 0, -0.1);
    b.add("cyl", M, "#8C624A", cx + 0.24, 0.5, cz + 0.06, 0.07, 1.0, 0.07, 0, 0, 0.1);
    b.add("cyl", M, "#8C624A", cx, 0.5, cz - 0.2, 0.07, 1.02, 0.07, 0, 0.3, 0);
    b.add("cyl", M, "#E8BC5D", cx - 0.28, 0.05, cz + 0.06, 0.08, 0.09, 0.08);
    b.add("cyl", M, "#E8BC5D", cx + 0.28, 0.05, cz + 0.06, 0.08, 0.09, 0.08);
    b.add("cyl", M, "#E8BC5D", cx, 0.05, cz - 0.34, 0.08, 0.09, 0.08);
    b.add("box", M, "#E8BC5D", cx, 0.5, cz + 0.12, 0.72, 0.065, 0.13);
    b.add("box", M, "#E8BC5D", cx, 0.94, cz + 0.1, 0.76, 0.86, 0.085, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.white, cx, 0.94, cz + 0.148, 0.62, 0.72, 0.03, 0, -0.12, 0);
    b.add("box", P, "#D9CBEF", cx, 1.0, cz + 0.168, 0.48, 0.44, 0.02, 0, -0.12, 0);
    b.add("box", M, "#E8BC5D", cx, 0.69, cz + 0.205, 0.38, 0.055, 0.02, 0, -0.12, 0);
    // 라벤더 리본 매듭 + 꼭대기 왕관 별 장식
    b.add("pill", P, "#A993D1", cx - 0.11, 1.38, cz + 0.07, 0.1, 0.19, 0.07, 0, 0, 1.15);
    b.add("pill", P, "#A993D1", cx + 0.11, 1.38, cz + 0.07, 0.1, 0.19, 0.07, 0, 0, -1.15);
    b.add("ball", P, "#D9CBEF", cx, 1.38, cz + 0.09, 0.09, 0.09, 0.08);
    b.add("pill", P, "#A993D1", cx - 0.08, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, 0.35);
    b.add("pill", P, "#A993D1", cx + 0.08, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, -0.35);
    b.add("ring", M, "#E8BC5D", cx, 1.52, cz + 0.05, 0.34, 0.34, 0.12);
    b.add("star", G, "#FFE58F", cx, 1.52, cz + 0.06, 0.26, 0.26, 0.07);
    // 속 그림: 황금 트로피 + 빛나는 별 3개
    b.add("cyl", M, "#E8BC5D", cx, 0.87, cz + 0.2, 0.13, 0.07, 0.05);
    b.add("cone", M, K.PALETTE.butter, cx, 0.98, cz + 0.19, 0.18, 0.16, 0.06, 0, Math.PI - 0.12, 0);
    b.add("ring", M, "#E8BC5D", cx - 0.09, 0.99, cz + 0.19, 0.09, 0.1, 0.08);
    b.add("ring", M, "#E8BC5D", cx + 0.09, 0.99, cz + 0.19, 0.09, 0.1, 0.08);
    b.add("star", G, "#FFE58F", cx, 1.13, cz + 0.175, 0.15, 0.15, 0.035, 0, -0.12, 0);
    b.add("star", G, "#FFF4C8", cx - 0.16, 1.09, cz + 0.18, 0.09, 0.09, 0.03, 0, -0.12, 0);
    b.add("star", G, "#FFF4C8", cx + 0.16, 1.09, cz + 0.18, 0.09, 0.09, 0.03, 0, -0.12, 0);
    // 발치 벨벳 쿠션 위 금메달
    b.add("disc", P, "#A993D1", cx, 0.04, cz + 0.24, 0.3, 0.07, 0.24);
    b.add("ring", M, "#E8BC5D", cx, 0.05, cz + 0.24, 0.3, 0.24, 0.12, 0, Math.PI / 2, 0);
    b.add("disc", G, K.PALETTE.butter, cx, 0.085, cz + 0.24, 0.12, 0.025, 0.12);
  },

  dex_menu(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.82);
    // 원목 이젤 + 액자 뼈대
    b.add("cyl", M, K.PALETTE.woodDeep, cx - 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, -0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.5, cz - 0.2, 0.065, 1.02, 0.065, 0, 0.3, 0);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.5, cz + 0.12, 0.68, 0.06, 0.12);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.94, cz + 0.1, 0.72, 0.82, 0.08, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.cream, cx, 0.94, cz + 0.145, 0.6, 0.7, 0.03, 0, -0.12, 0);
    b.add("box", P, "#F7D2B0", cx, 1.0, cz + 0.165, 0.48, 0.44, 0.02, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.7, cz + 0.2, 0.36, 0.045, 0.02, 0, -0.12, 0);
    // 상단 캐러멜 리본 매듭
    b.add("pill", P, "#E2A574", cx - 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, 1.15);
    b.add("pill", P, "#E2A574", cx + 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, -1.15);
    b.add("ball", P, "#F7D2B0", cx, 1.38, cz + 0.09, 0.09, 0.09, 0.08);
    b.add("pill", P, "#E2A574", cx - 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, 0.35);
    b.add("pill", P, "#E2A574", cx + 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, -0.35);
    // 속 그림: 겹쳐 붙인 첫 주문서 3장 + 압정 + 라면 그릇 아이콘
    b.add("box", P, K.PALETTE.white, cx - 0.13, 1.1, cz + 0.17, 0.14, 0.16, 0.015, 0, -0.12, 0.15);
    b.add("ball", M, "#F296A6", cx - 0.13, 1.16, cz + 0.175, 0.038, 0.038, 0.03);
    b.add("box", P, "#FFF3CF", cx, 1.12, cz + 0.175, 0.14, 0.16, 0.015, 0, -0.12, -0.08);
    b.add("ball", M, "#8CC29E", cx, 1.18, cz + 0.18, 0.038, 0.038, 0.03);
    b.add("box", P, "#E3F7F0", cx + 0.13, 1.09, cz + 0.17, 0.14, 0.16, 0.015, 0, -0.12, -0.16);
    b.add("ball", M, "#95C3E2", cx + 0.13, 1.15, cz + 0.175, 0.038, 0.038, 0.03);
    b.add("dome", M, "#F28B9B", cx, 0.92, cz + 0.195, 0.24, 0.12, 0.06, 0, Math.PI - 0.12, 0);
    b.add("disc", M, "#FFE099", cx, 0.92, cz + 0.195, 0.21, 0.025, 0.06, 0, -0.12, 0);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.05, 0.95, cz + 0.205, 0.02, 0.22, 0.02, 0, -0.12, 1.25);
    b.add("bush", P, K.PALETTE.white, cx - 0.03, 0.98, cz + 0.195, 0.1, 0.07, 0.04);
    // 선반 찻잔 + 발치 레시피 클립보드
    b.add("disc", M, K.PALETTE.white, cx + 0.2, 0.54, cz + 0.14, 0.14, 0.02, 0.14);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.2, 0.59, cz + 0.14, 0.09, 0.09, 0.09);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.22, 0.04, cz + 0.22, 0.2, 0.03, 0.24, 0.25);
    b.add("box", P, K.PALETTE.white, cx - 0.22, 0.06, cz + 0.22, 0.15, 0.015, 0.19, 0.25);
  },

  dex_title(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.82);
    // 원목 이젤 + 액자 뼈대
    b.add("cyl", M, K.PALETTE.woodDeep, cx - 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, -0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.5, cz + 0.06, 0.065, 1.0, 0.065, 0, 0, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.5, cz - 0.2, 0.065, 1.02, 0.065, 0, 0.3, 0);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.5, cz + 0.12, 0.68, 0.06, 0.12);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.94, cz + 0.1, 0.72, 0.82, 0.08, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.cream, cx, 0.94, cz + 0.145, 0.6, 0.7, 0.03, 0, -0.12, 0);
    b.add("box", P, "#E9E4DA", cx, 1.0, cz + 0.165, 0.48, 0.44, 0.02, 0, -0.12, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.7, cz + 0.2, 0.36, 0.045, 0.02, 0, -0.12, 0);
    // 상단 차콜 잉크 리본 매듭
    b.add("pill", P, K.PALETTE.ink, cx - 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, 1.15);
    b.add("pill", P, K.PALETTE.ink, cx + 0.1, 1.38, cz + 0.07, 0.1, 0.18, 0.07, 0, 0, -1.15);
    b.add("ball", P, "#E9E4DA", cx, 1.38, cz + 0.09, 0.09, 0.09, 0.08);
    b.add("pill", P, K.PALETTE.ink, cx - 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, 0.35);
    b.add("pill", P, K.PALETTE.ink, cx + 0.07, 1.3, cz + 0.07, 0.055, 0.16, 0.04, 0, 0, -0.35);
    // 속 그림: 3x3 칭호 배지 컬렉션 (중앙은 빛나는 금빛 별 배지 + 리본 꼬리)
    const badgeCols = [
      K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.sky,
      K.PALETTE.lavender, K.PALETTE.butter, K.PALETTE.peach,
      K.PALETTE.butter, K.PALETTE.pink, K.PALETTE.mint,
    ];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const bx = cx + (c - 1) * 0.14;
        const by = 1.12 - r * 0.12;
        const bz = cz + 0.17 + r * 0.014;
        if (r === 1 && c === 1) {
          b.add("star", G, "#FFE58F", bx, by, bz + 0.01, 0.12, 0.12, 0.03, 0, -0.12, 0);
        } else {
          b.add("disc", M, badgeCols[r * 3 + c], bx, by, bz, 0.095, 0.025, 0.095, 0, Math.PI / 2 - 0.12, 0);
        }
      }
    }
    b.add("box", P, "#E295B4", cx - 0.025, 0.94, cz + 0.188, 0.03, 0.08, 0.015, 0, -0.12, 0.2);
    b.add("box", P, "#E295B4", cx + 0.025, 0.94, cz + 0.188, 0.03, 0.08, 0.015, 0, -0.12, -0.2);
    // 발치 열린 배지 보관 케이스
    b.add("box", M, K.PALETTE.ink, cx + 0.2, 0.04, cz + 0.22, 0.22, 0.06, 0.18, -0.2);
    b.add("box", P, K.PALETTE.cream, cx + 0.2, 0.072, cz + 0.22, 0.18, 0.015, 0.14, -0.2);
    b.add("disc", M, K.PALETTE.butter, cx + 0.2, 0.085, cz + 0.22, 0.09, 0.02, 0.09);
  },

  story_coco_plant(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 크림 받침 접시 + 리본 묶인 테라코타 토분 + 흙
    b.add("disc", M, K.PALETTE.cream, cx, 0.02, cz, 0.66, 0.04, 0.66);
    b.add("cyl", M, "#E8A58C", cx, 0.26, cz, 0.52, 0.44, 0.52);
    b.add("ring", M, "#D98F76", cx, 0.48, cz, 0.56, 0.56, 0.34, 0, Math.PI / 2, 0);
    b.add("ring", P, "#F4B5C8", cx, 0.3, cz, 0.54, 0.54, 0.16, 0, Math.PI / 2, 0);
    b.add("ball", P, "#F296A6", cx, 0.3, cz + 0.28, 0.1, 0.08, 0.07);
    b.add("disc", M, "#5E4A46", cx, 0.485, cz, 0.46, 0.03, 0.46);
    // 줄기 + 몽글몽글 둥근 잎 6덩이 + 파스텔 꽃봉오리 4개
    b.add("pill", M, "#7A9E7E", cx - 0.06, 0.68, cz, 0.06, 0.34, 0.06, 0, 0, 0.22);
    b.add("pill", M, "#7A9E7E", cx + 0.08, 0.72, cz - 0.04, 0.055, 0.38, 0.055, 0, 0, -0.2);
    b.add("pill", M, "#7A9E7E", cx - 0.02, 0.74, cz + 0.06, 0.05, 0.32, 0.05, 0, 0.2, 0);
    const leaves = [
      [-0.14, 0.88, 0.04, 0.38, 0.32, "#8CC29E"],
      [0.12, 0.96, -0.06, 0.36, 0.3, "#A9D8B8"],
      [-0.04, 1.14, -0.02, 0.34, 0.28, "#8CC29E"],
      [0.08, 0.84, 0.14, 0.3, 0.24, "#7BB892"],
      [-0.16, 0.98, -0.14, 0.3, 0.26, "#A9D8B8"],
      [0.02, 1.26, -0.02, 0.24, 0.2, "#BCE3C9"],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      b.add("bush", P, lf[5], cx + lf[0], lf[1], cz + lf[2], lf[3], lf[4], lf[3]);
    }
    b.add("ball", P, K.PALETTE.pink, cx - 0.22, 0.98, cz + 0.14, 0.09, 0.09, 0.09);
    b.add("ball", P, K.PALETTE.butter, cx + 0.06, 1.22, cz + 0.1, 0.085, 0.085, 0.085);
    b.add("ball", P, K.PALETTE.white, cx - 0.14, 1.16, cz + 0.12, 0.08, 0.08, 0.08);
    b.add("ball", P, K.PALETTE.sky, cx + 0.2, 1.04, cz - 0.12, 0.08, 0.08, 0.08);
    // 코코의 응원 팻말 (글자 없이 하트 · 별 아이콘)
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.22, 0.84, cz + 0.18, 0.038, 0.68, 0.038);
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.22, 1.2, cz + 0.2, 0.38, 0.26, 0.04, -0.2);
    b.add("box", M, K.PALETTE.white, cx + 0.22, 1.2, cz + 0.22, 0.32, 0.2, 0.02, -0.2);
    b.add("heart", G, "#F296A6", cx + 0.16, 1.21, cz + 0.235, 0.13, 0.13, 0.03, -0.2);
    b.add("star", G, K.PALETTE.butter, cx + 0.28, 1.21, cz + 0.235, 0.11, 0.11, 0.03, -0.2);
    b.add("ball", P, K.PALETTE.mint, cx + 0.22, 1.13, cz + 0.235, 0.038, 0.038, 0.02);
    b.add("ball", P, K.PALETTE.sky, cx + 0.28, 1.13, cz + 0.235, 0.038, 0.038, 0.02);
    // 바닥 조약돌 + 감사 쪽지
    b.add("ball", M, "#D9D2CA", cx - 0.24, 0.06, cz + 0.24, 0.1, 0.06, 0.09);
    b.add("box", M, K.PALETTE.white, cx + 0.24, 0.05, cz + 0.26, 0.18, 0.02, 0.14, 0.35);
    b.add("ball", P, "#F296A6", cx + 0.24, 0.065, cz + 0.26, 0.04, 0.02, 0.04);
  },

  story_jihoon_cab(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 원목 받침대 테이블 (4다리 · 하단 선반 · 서랍 · 상판)
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#B58A68", cx + sx * 0.32, 0.29, cz + sz * 0.28, 0.075, 0.58, 0.075);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.18, cz, 0.68, 0.05, 0.6);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.6, cz, 0.78, 0.06, 0.72);
    b.add("box", M, K.PALETTE.cream, cx, 0.5, cz + 0.02, 0.62, 0.14, 0.62);
    b.add("ball", M, K.PALETTE.woodDeep, cx, 0.5, cz + 0.34, 0.06, 0.06, 0.05);
    // 하단 선반 여분 카트리지 2개 + 감긴 케이블
    b.add("box", M, K.PALETTE.butter, cx - 0.16, 0.23, cz + 0.06, 0.2, 0.05, 0.24, 0.15);
    b.add("box", M, K.PALETTE.pink, cx - 0.14, 0.28, cz + 0.04, 0.2, 0.05, 0.24, -0.1);
    b.add("ring", M, K.PALETTE.plum, cx + 0.16, 0.22, cz + 0.04, 0.18, 0.18, 0.14, 0, Math.PI / 2, 0);
    // 작은 하늘색 탁상 데모 오락기
    const ax = cx - 0.07;
    b.add("box", M, "#8FC9E6", ax, 0.94, cz, 0.56, 0.62, 0.46);
    b.add("box", M, K.PALETTE.cream, ax - 0.29, 0.96, cz, 0.03, 0.66, 0.48);
    b.add("box", M, K.PALETTE.cream, ax + 0.29, 0.96, cz, 0.03, 0.66, 0.48);
    b.add("box", M, K.PALETTE.butter, ax, 1.31, cz, 0.58, 0.14, 0.48);
    b.add("box", G, "#FFF4C8", ax, 1.31, cz + 0.245, 0.44, 0.08, 0.02);
    // 데모 게임 화면 + 캐릭터/하트 스프라이트 + 조이스틱과 버튼
    b.add("box", M, K.PALETTE.plum, ax, 1.02, cz + 0.22, 0.46, 0.34, 0.04, 0, -0.14, 0);
    b.add("box", G, "#C8EAF7", ax, 1.02, cz + 0.242, 0.38, 0.26, 0.02, 0, -0.14, 0);
    b.add("star", G, "#FFE58F", ax - 0.08, 1.04, cz + 0.258, 0.11, 0.11, 0.02, 0, -0.14, 0);
    b.add("box", G, K.PALETTE.leafDeep, ax, 0.93, cz + 0.268, 0.32, 0.045, 0.015, 0, -0.14, 0);
    b.add("heart", G, "#F296A6", ax + 0.11, 1.09, cz + 0.255, 0.08, 0.08, 0.02, 0, -0.14, 0);
    b.add("box", M, "#6FAFD0", ax, 0.68, cz + 0.24, 0.57, 0.08, 0.22);
    b.add("cyl", M, K.PALETTE.white, ax - 0.13, 0.76, cz + 0.27, 0.024, 0.09, 0.024);
    b.add("ball", P, "#F296A6", ax - 0.13, 0.81, cz + 0.27, 0.08, 0.08, 0.08);
    b.add("dome", M, K.PALETTE.butter, ax + 0.06, 0.72, cz + 0.28, 0.07, 0.035, 0.07);
    b.add("dome", M, K.PALETTE.mint, ax + 0.16, 0.72, cz + 0.26, 0.07, 0.035, 0.07);
    // 지훈의 게임 카트리지 + 메모 포스트잇 + 미니 머그컵
    b.add("box", M, K.PALETTE.lavender, cx + 0.3, 0.73, cz - 0.06, 0.05, 0.2, 0.18, 0.25);
    b.add("box", M, K.PALETTE.white, cx + 0.275, 0.73, cz - 0.06, 0.015, 0.12, 0.12, 0.25);
    b.add("box", P, "#FFE899", ax + 0.31, 1.06, cz + 0.08, 0.015, 0.12, 0.12, 0, 0, 0.1);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.3, 0.69, cz + 0.2, 0.11, 0.12, 0.11);
  },

  story_seoa_sign(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.84, 0.84);
    // 2단 스튜디오 스탠드 받침 + 기둥 + 발치 작은 꽃다발
    b.add("disc", M, K.PALETTE.plum, cx, 0.035, cz, 0.56, 0.07, 0.56);
    b.add("disc", M, "#E8BC5D", cx, 0.085, cz, 0.4, 0.04, 0.4);
    b.add("cyl", M, K.PALETTE.plum, cx, 0.5, cz, 0.065, 0.84, 0.065);
    b.add("cyl", M, "#E8BC5D", cx, 0.86, cz, 0.1, 0.07, 0.1);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.15, 0.15, cz + 0.14, 0.18, 0.12, 0.16);
    b.add("bush", P, K.PALETTE.pink, cx + 0.15, 0.21, cz + 0.15, 0.14, 0.11, 0.14);
    // 라벤더 액자 + 골드 테두리 + 크림 사인 보드
    b.add("box", M, "#A993D1", cx, 1.22, cz, 0.84, 0.66, 0.09);
    b.add("box", M, "#E8BC5D", cx, 1.22, cz + 0.025, 0.76, 0.58, 0.05);
    b.add("box", M, K.PALETTE.white, cx, 1.22, cz + 0.048, 0.7, 0.52, 0.025);
    // 상단 귀여운 고양이 귀 한 쌍 (바깥 라벤더 + 안쪽 분홍)
    b.add("cone", P, "#A993D1", cx - 0.26, 1.64, cz, 0.22, 0.24, 0.11, 0, 0, 0.18);
    b.add("cone", P, K.PALETTE.pink, cx - 0.26, 1.63, cz + 0.04, 0.12, 0.14, 0.05, 0, 0, 0.18);
    b.add("cone", P, "#A993D1", cx + 0.26, 1.64, cz, 0.22, 0.24, 0.11, 0, 0, -0.18);
    b.add("cone", P, K.PALETTE.pink, cx + 0.26, 1.63, cz + 0.04, 0.12, 0.14, 0.05, 0, 0, -0.18);
    // 서아의 사인 낙서 선 + 빛나는 하트/별 포인트
    b.add("pill", P, "#F296A6", cx - 0.06, 1.3, cz + 0.066, 0.04, 0.44, 0.025, 0, 0, 1.35);
    b.add("pill", P, "#A993D1", cx + 0.04, 1.18, cz + 0.066, 0.036, 0.38, 0.025, 0, 0, 1.72);
    b.add("pill", P, "#F296A6", cx + 0.02, 1.07, cz + 0.066, 0.032, 0.34, 0.025, 0, 0, 1.48);
    b.add("heart", G, "#F4A8BC", cx + 0.22, 1.34, cz + 0.07, 0.14, 0.14, 0.035, 0, 0, -0.15);
    b.add("star", G, "#FFE58F", cx - 0.22, 1.1, cz + 0.07, 0.13, 0.13, 0.035, 0, 0, 0.2);
    b.add("ball", P, K.PALETTE.mint, cx - 0.24, 1.36, cz + 0.068, 0.05, 0.05, 0.03);
    b.add("ball", P, K.PALETTE.sky, cx + 0.24, 1.06, cz + 0.068, 0.05, 0.05, 0.03);
    // 하단 사인펜 선반 + 핑크 마커 + 상단 코너 꼬마전구 2개
    b.add("box", M, "#A993D1", cx, 0.88, cz + 0.08, 0.62, 0.045, 0.12);
    b.add("pill", M, "#F296A6", cx - 0.08, 0.915, cz + 0.1, 0.035, 0.2, 0.035, 0, 0, Math.PI / 2);
    b.add("cyl", M, K.PALETTE.plum, cx + 0.03, 0.915, cz + 0.1, 0.038, 0.06, 0.038, 0, 0, Math.PI / 2);
    b.add("ball", G, "#FFF2B2", cx - 0.38, 1.52, cz + 0.06, 0.08, 0.08, 0.08);
    b.add("ball", G, "#FFF2B2", cx + 0.38, 1.52, cz + 0.06, 0.08, 0.08, 0.08);
  },
  // ── 14차: 입구·왼쪽 벽·계단·배전반 (제미나이 결과, 2026-12-08) ──
  shop_entrance(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const gap = 1.8;
    const wz = cz - 0.65;
    // 문 앞 3단 핑크·크림 웰컴 매트 (높이 0.045 이하, x ±1.3 통로 완전 개방)
    b.add("box", P, "#E295B4", cx, 0.012, cz + 0.2, 3.24, 0.024, 1.38);
    b.add("box", P, K.PALETTE.pink, cx, 0.022, cz + 0.2, 3.04, 0.022, 1.2);
    b.add("box", P, K.PALETTE.cream, cx, 0.032, cz + 0.2, 2.72, 0.018, 0.94);
    b.add("heart", P, K.PALETTE.pink, cx, 0.04, cz + 0.2, 0.36, 0.34, 0.016, 0, -Math.PI / 2, 0);
    // 좌우 입구 8각 라벤더 기둥 + 받침 + 벽등 + 어깨 덩굴
    for (let sx = -1; sx <= 1; sx += 2) {
      const px = cx + sx * gap;
      if (M === "std") K.softShadow(b, px, wz, 0.95, 0.95);
      b.add("box", M, K.PALETTE.woodWarm, px, 0.12, wz, 0.5, 0.24, 0.5);
      b.add("box", M, "#A58FCC", px, 0.3, wz, 0.44, 0.12, 0.44);
      b.add("cyl6", M, K.PALETTE.lavender, px, 1.24, wz, 0.4, 1.78, 0.4);
      b.add("ring", M, K.PALETTE.cream, px, 1.15, wz, 0.44, 0.44, 0.22, 0, Math.PI / 2, 0);
      b.add("box", M, K.PALETTE.cream, px, 2.18, wz, 0.48, 0.14, 0.48);
      b.add("box", M, "#E8BC5D", px, 2.27, wz, 0.44, 0.06, 0.44);
      b.add("cyl", M, "#E8BC5D", px, 1.56, wz + 0.24, 0.12, 0.06, 0.12);
      b.add("ball", G, "#FFF2C2", px, 1.66, wz + 0.24, 0.16, 0.18, 0.16);
      b.add("cone", M, K.PALETTE.plum, px, 1.78, wz + 0.24, 0.18, 0.08, 0.18);
      b.add("bush", P, K.PALETTE.leaf, px + sx * 0.16, 2.38, wz + 0.08, 0.34, 0.22, 0.26);
    }
    // 3중 입구 아치 + 꼭대기 빛나는 별 + 꽃 포인트 (최대 높이 3.56)
    b.add("arch", P, K.PALETTE.lavender, cx, 2.2, wz, gap * 2, gap * 1.44, 2.0);
    b.add("arch", M, K.PALETTE.cream, cx, 2.2, wz, gap * 1.9, gap * 1.36, 1.2);
    b.add("arch", G, "#FFF3CF", cx, 2.18, wz + 0.08, gap * 1.86, gap * 1.32, 0.55);
    b.add("ring", M, "#E8BC5D", cx, 3.36, wz + 0.14, 0.42, 0.42, 0.12);
    b.add("star", G, K.PALETTE.butter, cx, 3.36, wz + 0.16, 0.32, 0.32, 0.08);
    b.add("ball", P, K.PALETTE.pink, cx - gap - 0.14, 2.42, wz + 0.16, 0.14, 0.14, 0.14);
    b.add("ball", P, K.PALETTE.pink, cx + gap + 0.14, 2.42, wz + 0.16, 0.14, 0.14, 0.14);
    b.add("ball", P, K.PALETTE.butter, cx - gap * 0.72, 2.94, wz + 0.14, 0.14, 0.14, 0.12);
    b.add("ball", P, K.PALETTE.butter, cx + gap * 0.72, 2.94, wz + 0.14, 0.14, 0.14, 0.12);
    // 양옆 키 큰 화분 받침 원판 + 공용 화분 2개
    b.add("disc", M, K.PALETTE.woodWarm, cx - 2.8, 0.02, cz + 0.3, 0.78, 0.04, 0.78);
    b.add("disc", M, K.PALETTE.woodWarm, cx + 2.8, 0.02, cz + 0.3, 0.78, 0.04, 0.78);
    if (M === "std") {
      K.plant(b, cx - 2.8, cz + 0.3, 1.1, true);
      K.plant(b, cx + 2.8, cz + 0.3, 1.1, true);
    }
  },

  shop_pc_sign(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const day = o.phase === "day";
    const lit = day ? P : G;
    if (M === "std") K.softShadow(b, cx, cz, 0.7, 0.7);
    // 보도 위 2단 받침 + 가는 기둥 + 세로 돌출 간판 본체 + 상하 크림 몰딩 + 지붕 전구
    b.add("cyl6", M, K.PALETTE.plum, cx, 0.08, cz, 0.26, 0.16, 0.26);
    b.add("cyl6", M, "#E8BC5D", cx, 0.19, cz, 0.2, 0.07, 0.2);
    b.add("cyl", M, K.PALETTE.plum, cx, 1.52, cz, 0.12, 2.66, 0.12);
    b.add("ball", M, "#E8BC5D", cx, 3.38, cz, 0.1, 0.09, 0.1);
    b.add("box", M, K.PALETTE.lavender, cx, 2.52, cz, 0.16, 1.54, 1.04);
    b.add("box", M, K.PALETTE.cream, cx, 3.31, cz, 0.22, 0.08, 1.12);
    b.add("box", M, K.PALETTE.cream, cx, 1.73, cz, 0.2, 0.07, 1.08);
    b.add("ball", lit, "#FFE7B0", cx, 3.37, cz - 0.42, 0.09, 0.08, 0.09);
    b.add("ball", lit, "#FFE7B0", cx, 3.37, cz + 0.42, 0.09, 0.08, 0.09);
    // 양면(±X) 모니터 아이콘 + 화면 별 + 키보드/마우스 + 상단 네온 바
    for (let side = -1; side <= 1; side += 2) {
      const fx = cx + side * 0.09;
      b.add("pill", lit, K.PALETTE.pink, fx + side * 0.008, 3.12, cz, 0.03, 0.68, 0.03, 0, Math.PI / 2, 0);
      b.add("box", M, K.PALETTE.plum, fx, 2.68, cz, 0.02, 0.58, 0.78);
      b.add("box", lit, day ? "#BFE6F5" : "#A8F0D8", fx + side * 0.008, 2.7, cz, 0.02, 0.44, 0.64);
      b.add("star", lit, K.PALETTE.butter, fx + side * 0.02, 2.7, cz, 0.2, 0.2, 0.02, side * (Math.PI / 2), 0, 0);
      b.add("box", M, K.PALETTE.plum, fx, 2.31, cz, 0.02, 0.16, 0.09);
      b.add("box", M, K.PALETTE.plum, fx, 2.21, cz, 0.02, 0.05, 0.36);
      b.add("box", lit, K.PALETTE.butter, fx + side * 0.006, 1.98, cz - 0.08, 0.02, 0.12, 0.62);
      b.add("ball", lit, K.PALETTE.pink, fx + side * 0.008, 1.98, cz + 0.34, 0.035, 0.09, 0.12);
    }
  },

  wall_shelf(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const wz = cz - d / 2;
    // 원목 선반 + 크림 앞테두리 + 하단 브래킷 2개 + 하부 간접등
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.9, wz + 0.22, 2.36, 0.065, 0.42);
    b.add("box", M, K.PALETTE.cream, cx, 1.9, wz + 0.435, 2.36, 0.035, 0.02);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.82, 1.76, wz + 0.16, 0.08, 0.22, 0.26);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.82, 1.76, wz + 0.16, 0.08, 0.22, 0.26);
    b.add("pill", G, "#FFF3CF", cx, 1.855, wz + 0.12, 0.025, 2.0, 0.025, 0, 0, Math.PI / 2);
    // 선반 위 콜렉터블 소품 5종 (게임 박스 · 고양이 피규어 · 미니 별 트로피 · 패키지 3권 · 미니 화분)
    b.add("box", P, K.PALETTE.pink, cx - 0.92, 2.11, wz + 0.24, 0.24, 0.36, 0.24);
    b.add("box", P, K.PALETTE.white, cx - 0.92, 2.11, wz + 0.365, 0.14, 0.22, 0.015);
    b.add("disc", M, K.PALETTE.plum, cx - 0.46, 1.945, wz + 0.24, 0.26, 0.03, 0.26);
    b.add("ball", P, K.PALETTE.pink, cx - 0.46, 2.08, wz + 0.24, 0.22, 0.24, 0.2);
    b.add("cone", P, "#E295B4", cx - 0.53, 2.22, wz + 0.24, 0.07, 0.1, 0.06, 0, 0, 0.2);
    b.add("cone", P, "#E295B4", cx - 0.39, 2.22, wz + 0.24, 0.07, 0.1, 0.06, 0, 0, -0.2);
    b.add("cyl", M, "#E8BC5D", cx, 2.02, wz + 0.24, 0.16, 0.18, 0.16);
    b.add("star", G, K.PALETTE.butter, cx, 2.21, wz + 0.24, 0.24, 0.24, 0.07);
    b.add("box", P, K.PALETTE.mint, cx + 0.36, 2.1, wz + 0.24, 0.1, 0.32, 0.24);
    b.add("box", P, K.PALETTE.lavender, cx + 0.48, 2.08, wz + 0.24, 0.1, 0.28, 0.24);
    b.add("box", P, K.PALETTE.sky, cx + 0.61, 2.08, wz + 0.24, 0.09, 0.28, 0.24, 0, 0, -0.2);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.94, 2.02, wz + 0.24, 0.2, 0.18, 0.2);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.94, 2.16, wz + 0.24, 0.26, 0.18, 0.26);
  },

  wall_case(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const wz = cz - d / 2;
    const midZ = wz + 0.35;
    if (M === "std") K.softShadow(b, cx, midZ, 2.86, 0.7);
    // 하단 원목 수납장 (걸레받이 · 문 3칸 + 골드 손잡이 · 상판)
    b.add("box", M, K.PALETTE.plum, cx, 0.04, midZ, 2.74, 0.08, 0.58);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.39, midZ, 2.8, 0.62, 0.62);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, K.PALETTE.cream, cx + i * 0.88, 0.39, midZ + 0.315, 0.76, 0.46, 0.02);
      b.add("ball", M, "#E8BC5D", cx + i * 0.88, 0.48, midZ + 0.34, 0.055, 0.055, 0.05);
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.725, midZ, 2.84, 0.05, 0.66);
    // 상단 유리 진열장 (골드 4기둥 · 유리판 · 중간 선반 · 천장 LED 3개 · 크림 지붕)
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#E8BC5D", cx + sx * 1.34, 1.41, midZ + sz * 0.27, 0.048, 1.32, 0.048);
      }
    }
    b.add("box", GL, "#E6F4FA", cx, 1.41, midZ, 2.72, 1.3, 0.56);
    b.add("box", M, K.PALETTE.white, cx, 1.41, midZ, 2.64, 0.04, 0.5);
    b.add("box", M, K.PALETTE.cream, cx, 2.1, midZ, 2.86, 0.09, 0.66);
    for (let i = -1; i <= 1; i++) {
      b.add("disc", G, "#FFF3CF", cx + i * 0.84, 2.04, midZ, 0.26, 0.025, 0.26);
    }
    // 내부 피규어 4쌍 (하단 박스 피규어 4개 + 상단 스탠드 피규어 4개)
    const botCols = [K.PALETTE.butter, K.PALETTE.lavender, K.PALETTE.pink, K.PALETTE.mint];
    const topCols = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.lavender];
    for (let i = 0; i < 4; i++) {
      const fx = cx - 0.96 + i * 0.64;
      b.add("box", P, botCols[i], fx, 0.94, midZ, 0.36, 0.36, 0.3);
      b.add("box", GL, "#DFF3FB", fx, 0.95, midZ + 0.155, 0.26, 0.24, 0.015);
      b.add("disc", M, K.PALETTE.plum, fx, 1.45, midZ, 0.28, 0.03, 0.28);
      b.add("ball", P, topCols[i], fx, 1.62, midZ, 0.26, 0.3, 0.24);
      if (i % 2 === 0) {
        b.add("star", G, K.PALETTE.butter, fx, 1.84, midZ, 0.16, 0.16, 0.05);
      } else {
        b.add("dome", P, K.PALETTE.white, fx, 1.77, midZ, 0.18, 0.1, 0.18);
      }
    }
  },

  shop_stairs(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const rail = o.toFloor === 2 ? K.PALETTE.mint : K.PALETTE.lavender;
    if (M === "std") K.softShadow(b, cx, cz, 2.2, 1.9);
    // 4단 계단 (단 윗면 높이 0.3 / 0.6 / 0.9 / 1.2 유지 + 발광 논슬립 띠)
    for (let st = 0; st < 4; st++) {
      const top = (st + 1) * 0.3;
      const z = cz + 0.6 - st * 0.42;
      b.add("box", M, K.PALETTE.woodDeep, cx, top / 2, z, 1.94, top, 0.42);
      b.add("box", M, st % 2 === 0 ? K.PALETTE.woodWarm : K.PALETTE.cream, cx, top + 0.02, z, 2.0, 0.05, 0.45);
      b.add("box", G, "#FFF3CF", cx, top + 0.015, z + 0.22, 1.68, 0.018, 0.022);
    }
    // 양쪽 난간 기둥 3개 + 경사 손잡이 봉 + 하부 안전 봉 + 측판
    for (let s = -1; s <= 1; s += 2) {
      const rx = cx + s * 1.04;
      b.add("cyl", M, K.PALETTE.cream, rx, 0.35, cz + 0.84, 0.08, 0.7, 0.08);
      b.add("ball", M, rail, rx, 0.72, cz + 0.84, 0.12, 0.1, 0.12);
      b.add("cyl", M, K.PALETTE.cream, rx, 0.48, cz + 0.02, 0.07, 0.96, 0.07);
      b.add("cyl", M, K.PALETTE.cream, rx, 0.68, cz - 0.8, 0.08, 1.36, 0.08);
      b.add("ball", M, rail, rx, 1.38, cz - 0.8, 0.12, 0.1, 0.12);
      // 손잡이는 기둥 꼭대기(앞 0.72 → 뒤 1.38)를 잇는 경사: 세로 막대를 X축으로 -1.19 눕힘 (클로드 수정)
      b.add("pill", M, rail, rx, 1.05, cz + 0.02, 0.085, 1.8, 0.085, 0, -1.19, 0);
      b.add("pill", M, K.PALETTE.woodWarm, rx, 0.76, cz + 0.02, 0.04, 1.72, 0.04, 0, -1.19, 0);
      b.add("box", M, K.PALETTE.woodDeep, cx + s * 1.01, 0.56, cz + 0.02, 0.06, 0.14, 1.82, 0, 0.36, 0);
    }
  },

  shop_fusebox(b, cx, cz, w, d, M, P, K, season) {
    const wz = cz - d / 2;
    // 배전반 본체 + 전면 문 (게임 상태 램프 cx+0.24, 1.82, cz+0.13 비움: z <= cz+0.095)
    b.add("box", M, "#DCD3E6", cx, 1.5, wz + 0.1, 0.78, 1.0, 0.18);
    b.add("box", M, K.PALETTE.lavender, cx, 1.5, cz + 0.06, 0.66, 0.86, 0.04);
    // 왼쪽 경첩 2개 + 오른쪽 잠금 손잡이
    b.add("cyl", M, K.PALETTE.plum, cx - 0.34, 1.74, cz + 0.075, 0.04, 0.1, 0.04);
    b.add("cyl", M, K.PALETTE.plum, cx - 0.34, 1.26, cz + 0.075, 0.04, 0.1, 0.04);
    b.add("cyl", M, K.PALETTE.plum, cx + 0.25, 1.5, cz + 0.082, 0.08, 0.03, 0.08, 0, Math.PI / 2, 0);
    b.add("pill", M, "#E8BC5D", cx + 0.25, 1.5, cz + 0.092, 0.025, 0.1, 0.02);
    // 경고 삼각형 스티커 + 번개 도형 + 하단 통풍 슬롯 3줄 + 상태 램프 테두리 링
    b.add("cone", M, K.PALETTE.butter, cx - 0.04, 1.58, cz + 0.085, 0.26, 0.24, 0.015);
    b.add("pill", M, K.PALETTE.ink, cx - 0.04, 1.56, cz + 0.094, 0.035, 0.13, 0.012, 0, 0, -0.25);
    for (let i = 0; i < 3; i++) {
      b.add("box", M, K.PALETTE.plum, cx - 0.04, 1.26 - i * 0.065, cz + 0.083, 0.4, 0.025, 0.012);
    }
    b.add("ring", M, K.PALETTE.plum, cx + 0.24, 1.82, cz + 0.084, 0.16, 0.16, 0.1);
    // 상하 전선관 + 벽 고정 클램프
    b.add("cyl", M, "#8E84A4", cx - 0.16, 2.09, wz + 0.08, 0.06, 0.2, 0.06);
    b.add("cyl", M, "#8E84A4", cx + 0.16, 2.09, wz + 0.08, 0.06, 0.2, 0.06);
    b.add("box", M, K.PALETTE.plum, cx - 0.16, 2.1, wz + 0.08, 0.09, 0.04, 0.09);
    b.add("box", M, K.PALETTE.plum, cx + 0.16, 2.1, wz + 0.08, 0.09, 0.04, 0.09);
    b.add("cyl", M, "#8E84A4", cx, 0.88, wz + 0.08, 0.07, 0.26, 0.07);
  },
  // ── 13차: 뒷벽 장식 (제미나이 결과, 2026-12-08) ──
  wall_frame(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const fh = o.h || 1.6;
    const cy = o.big ? 2.02 : 1.95;
    const bg = o.bg || K.PALETTE.pink;
    const ac = o.accent || K.PALETTE.mint;
    const wz = cz - d / 2;
    const lit = !!(o.big || o.glow);
    // 원목 액자 틀 + 크림 여백 + 포스터 바탕
    b.add("box", M, K.PALETTE.woodDeep, cx, cy, wz + 0.04, w, fh, 0.07);
    b.add("box", M, K.PALETTE.cream, cx, cy, wz + 0.075, w - 0.14, fh - 0.14, 0.03);
    b.add("box", lit ? G : M, bg, cx, cy, wz + 0.095, w - 0.24, fh - 0.24, 0.02);
    // 글자 없는 게임 포스터 아트워크 (실루엣 산 · 행성 · 빛나는 별 · 검/혜성 띠 · 하단 타이틀 리본)
    const pw = w - 0.3;
    const ph = fh - 0.3;
    b.add("cone", P, K.PALETTE.plum, cx - pw * 0.18, cy - ph * 0.18, wz + 0.112, pw * 0.44, ph * 0.34, 0.03);
    b.add("cone", P, ac, cx + pw * 0.16, cy - ph * 0.2, wz + 0.116, pw * 0.38, ph * 0.28, 0.03);
    b.add("ball", P, ac, cx - pw * 0.14, cy + ph * 0.14, wz + 0.115, Math.min(0.56, pw * 0.36), Math.min(0.52, ph * 0.32), 0.045);
    b.add("star", G, K.PALETTE.butter, cx + pw * 0.16, cy + ph * 0.18, wz + 0.12, Math.min(0.32, pw * 0.22), Math.min(0.32, ph * 0.2), 0.035);
    b.add("pill", P, K.PALETTE.white, cx, cy + ph * 0.02, wz + 0.115, 0.04, Math.min(0.76, pw * 0.52), 0.025, 0, 0, -1.1);
    b.add("box", M, K.PALETTE.white, cx, cy - ph * 0.32, wz + 0.115, pw * 0.64, 0.11, 0.022);
    b.add("box", M, ac, cx, cy - ph * 0.32, wz + 0.13, pw * 0.42, 0.045, 0.014);
    // 상단 갤러리 액자 조명 바
    const lampY = Math.min(3.08, cy + fh * 0.5 + 0.04);
    b.add("box", M, K.PALETTE.plum, cx, lampY - 0.01, wz + 0.09, 0.06, 0.05, 0.14);
    b.add("pill", M, "#E8BC5D", cx, lampY + 0.01, wz + 0.16, 0.045, Math.min(0.7, w * 0.44), 0.045, 0, 0, Math.PI / 2);
    b.add("pill", G, "#FFF3CF", cx, lampY - 0.01, wz + 0.16, 0.024, Math.min(0.58, w * 0.36), 0.024, 0, 0, Math.PI / 2);
  },

  wall_trophy(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const wz = cz - d / 2;
    // 원목 선반 + 골드 앞테두리 + 하단 받침 브래킷 2개
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.54, wz + 0.22, 1.96, 0.07, 0.42);
    b.add("box", M, "#E8BC5D", cx, 1.54, wz + 0.435, 1.96, 0.035, 0.02);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.68, 1.4, wz + 0.16, 0.08, 0.22, 0.28);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.68, 1.4, wz + 0.16, 0.08, 0.22, 0.28);
    // 크기가 다른 우승컵 3개 (좌 은 · 중 대형 금 · 우 동)
    for (let i = 0; i < 3; i++) {
      const tx = cx - 0.6 + i * 0.6;
      const isGold = i === 1;
      const cupCol = isGold ? "#F7D478" : i === 0 ? "#E3E8F0" : "#E6B48F";
      const trimCol = isGold ? "#E8BC5D" : i === 0 ? "#B8C4D0" : "#C88A65";
      const hs = isGold ? 1.25 : i === 0 ? 1.0 : 0.9;
      const cs = isGold ? 1.1 : 0.95;
      b.add("box", M, K.PALETTE.plum, tx, 1.62, wz + 0.22, 0.26, 0.09, 0.24);
      b.add("cyl", M, trimCol, tx, 1.69 + 0.05 * hs, wz + 0.22, 0.08, 0.1 * hs, 0.08);
      b.add("cone", M, cupCol, tx, 1.82 + 0.08 * hs, wz + 0.22, 0.26 * cs, 0.24 * hs, 0.26 * cs, 0, Math.PI, 0);
      b.add("ring", M, trimCol, tx, 1.94 + 0.08 * hs, wz + 0.22, 0.25 * cs, 0.25 * cs, 0.14, 0, Math.PI / 2, 0);
      b.add("ring", M, trimCol, tx - 0.13 * cs, 1.85 + 0.07 * hs, wz + 0.22, 0.11, 0.13, 0.1);
      b.add("ring", M, trimCol, tx + 0.13 * cs, 1.85 + 0.07 * hs, wz + 0.22, 0.11, 0.13, 0.1);
    }
    // 위쪽 골드 봉 + 빛나는 우승 현수막 + 별 3개
    b.add("pill", M, "#E8BC5D", cx, 2.72, wz + 0.08, 0.045, 1.68, 0.045, 0, 0, Math.PI / 2);
    b.add("ball", M, K.PALETTE.butter, cx - 0.84, 2.72, wz + 0.08, 0.08, 0.08, 0.08);
    b.add("ball", M, K.PALETTE.butter, cx + 0.84, 2.72, wz + 0.08, 0.08, 0.08, 0.08);
    b.add("box", P, "#A58FCC", cx, 2.46, wz + 0.06, 1.48, 0.48, 0.04);
    b.add("box", G, K.PALETTE.butter, cx, 2.46, wz + 0.085, 1.22, 0.3, 0.02);
    b.add("star", G, "#FFF6C8", cx, 2.46, wz + 0.105, 0.24, 0.24, 0.04);
    b.add("star", G, "#FFF3CF", cx - 0.42, 2.46, wz + 0.105, 0.13, 0.13, 0.03);
    b.add("star", G, "#FFF3CF", cx + 0.42, 2.46, wz + 0.105, 0.13, 0.13, 0.03);
  },

  wall_clock(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    const wz = cz - d / 2;
    // 원목 몸통 + 시계판 + 라벤더·골드 이중 테두리 + 4방향 눈금 + 시·분·초침 + 유리 + 고리
    b.add("disc", M, K.PALETTE.woodWarm, cx, 2.1, wz + 0.04, 0.82, 0.07, 0.82, 0, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.white, cx, 2.1, wz + 0.078, 0.74, 0.025, 0.74, 0, Math.PI / 2, 0);
    b.add("ring", M, K.PALETTE.lavender, cx, 2.1, wz + 0.085, 0.8, 0.8, 0.34);
    b.add("ring", M, "#E8BC5D", cx, 2.1, wz + 0.095, 0.7, 0.7, 0.14);
    b.add("box", M, "#E8BC5D", cx, 2.38, wz + 0.098, 0.045, 0.09, 0.015);
    b.add("box", M, "#E8BC5D", cx, 1.82, wz + 0.098, 0.045, 0.09, 0.015);
    b.add("box", M, K.PALETTE.plum, cx - 0.28, 2.1, wz + 0.098, 0.09, 0.045, 0.015);
    b.add("box", M, K.PALETTE.plum, cx + 0.28, 2.1, wz + 0.098, 0.09, 0.045, 0.015);
    b.add("pill", M, K.PALETTE.plum, cx - 0.07, 2.16, wz + 0.105, 0.04, 0.2, 0.02, 0, 0, 0.85);
    b.add("pill", M, K.PALETTE.ink, cx + 0.1, 2.17, wz + 0.11, 0.032, 0.28, 0.02, 0, 0, -0.95);
    b.add("pill", M, K.PALETTE.pink, cx + 0.02, 2.02, wz + 0.114, 0.018, 0.22, 0.015, 0, 0, 0.25);
    b.add("ball", M, "#E8BC5D", cx, 2.1, wz + 0.118, 0.08, 0.08, 0.04);
    b.add("disc", GL, "#DFF3FB", cx, 2.1, wz + 0.125, 0.72, 0.015, 0.72, 0, Math.PI / 2, 0);
    b.add("ring", M, "#E8BC5D", cx, 2.53, wz + 0.06, 0.12, 0.12, 0.14);
  },

  wall_window(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const wz = cz - d / 2;
    const phase = o.phase || "day";
    const sky = phase === "night" ? "#7C76B0" : phase === "dusk" ? "#F6C7A8" : K.PALETTE.sky;
    // 창틀 + 시간대별 하늘판(구름/노을/달·별) + 유리 + 창살
    b.add("box", M, K.PALETTE.lavender, cx, 1.85, wz + 0.04, 3.36, 1.9, 0.08);
    b.add("box", G, sky, cx, 1.85, wz + 0.09, 3.02, 1.58, 0.03);
    if (phase === "night") {
      b.add("ball", G, "#FFF2B2", cx + 0.85, 2.26, wz + 0.11, 0.34, 0.34, 0.04);
      b.add("star", G, "#FFF6DC", cx - 0.7, 2.28, wz + 0.11, 0.18, 0.18, 0.03);
      b.add("star", G, "#FFF6DC", cx - 0.2, 2.02, wz + 0.11, 0.13, 0.13, 0.03);
    } else {
      const cloudCol = phase === "dusk" ? K.PALETTE.pink : K.PALETTE.white;
      b.add("ball", G, phase === "dusk" ? "#FFE099" : "#FFF3C4", cx + 0.88, 2.24, wz + 0.11, 0.38, 0.38, 0.04);
      b.add("bush", P, cloudCol, cx - 0.72, 2.22, wz + 0.11, 0.72, 0.32, 0.05);
      b.add("bush", P, cloudCol, cx + 0.26, 1.96, wz + 0.11, 0.58, 0.26, 0.05);
    }
    b.add("box", GL, "#FFFFFF", cx, 1.85, wz + 0.13, 3.02, 1.58, 0.025);
    b.add("box", M, K.PALETTE.white, cx, 1.85, wz + 0.145, 0.08, 1.58, 0.04);
    b.add("box", M, K.PALETTE.white, cx - 0.75, 1.85, wz + 0.145, 0.05, 1.58, 0.035);
    b.add("box", M, K.PALETTE.white, cx + 0.75, 1.85, wz + 0.145, 0.05, 1.58, 0.035);
    b.add("box", M, K.PALETTE.white, cx, 1.85, wz + 0.145, 3.02, 0.07, 0.04);
    // 상단 원목 커튼 봉 + 묶인 크림 커튼 한 쌍
    b.add("pill", M, K.PALETTE.woodDeep, cx, 2.84, wz + 0.18, 0.055, 3.42, 0.055, 0, 0, Math.PI / 2);
    b.add("ball", M, "#E8BC5D", cx - 1.7, 2.84, wz + 0.18, 0.1, 0.1, 0.1);
    b.add("ball", M, "#E8BC5D", cx + 1.7, 2.84, wz + 0.18, 0.1, 0.1, 0.1);
    for (let s = -1; s <= 1; s += 2) {
      b.add("pill", P, K.PALETTE.cream, cx + s * 1.48, 2.22, wz + 0.18, 0.26, 1.14, 0.14, 0, 0, s * 0.1);
      b.add("pill", P, K.PALETTE.cream, cx + s * 1.54, 1.38, wz + 0.18, 0.24, 0.82, 0.14, 0, 0, -s * 0.12);
      b.add("ring", M, K.PALETTE.pink, cx + s * 1.54, 1.66, wz + 0.18, 0.24, 0.24, 0.16, 0, Math.PI / 2, 0);
    }
    // 원목 창턱 + 받침대 + 작은 창턱 소품 + 아래 바닥 화분
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.86, wz + 0.24, 3.48, 0.08, 0.36);
    b.add("box", M, K.PALETTE.woodDeep, cx - 1.28, 0.76, wz + 0.16, 0.12, 0.14, 0.24);
    b.add("box", M, K.PALETTE.woodDeep, cx + 1.28, 0.76, wz + 0.16, 0.12, 0.14, 0.24);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.96, 0.96, wz + 0.28, 0.12, 0.12, 0.12);
    b.add("box", P, K.PALETTE.mint, cx + 0.62, 0.93, wz + 0.28, 0.26, 0.06, 0.2, 0.18);
    if (M === "std") K.plant(b, cx - 1.1, cz + 0.05, 0.45);
  },

  wall_garland(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const wz = cz - d / 2;
    const bulbMat = o.phase === "day" ? P : G;
    const bulbs = ["#F2A2B8", "#FFE082", "#9ED4B1", "#CBB6EB"];
    const flags = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky, K.PALETTE.lavender];
    // 8구간 전선 줄 + 15개 물결 꼬마전구 + 사이사이 14개 파스텔 삼각 깃발 (총 37개)
    for (let i = 0; i < 8; i++) {
      const t1 = i / 8;
      const t2 = (i + 1) / 8;
      const x1 = cx - w / 2 + w * t1;
      const x2 = cx - w / 2 + w * t2;
      const y1 = 3.0 - Math.abs(Math.sin(t1 * Math.PI * 4)) * 0.14;
      const y2 = 3.0 - Math.abs(Math.sin(t2 * Math.PI * 4)) * 0.14;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      b.add("pill", M, K.PALETTE.plum, (x1 + x2) / 2, (y1 + y2) / 2, wz + 0.07, 0.026, w / 8 + 0.06, 0.026, 0, 0, ang - Math.PI / 2);
    }
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const bx = cx - w / 2 + w * t;
      const by = 2.94 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.14;
      b.add("ball", bulbMat, bulbs[i % 4], bx, by, wz + 0.12, 0.16, 0.2, 0.16);
    }
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.5) / 14;
      const fx = cx - w / 2 + w * t;
      const fy = 2.9 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.14;
      b.add("cone", P, flags[i % 5], fx, fy, wz + 0.09, 0.22, 0.2, 0.03, 0, Math.PI, 0);
    }
  },

  wall_signboard(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const wz = cz - d / 2;
    // 원목·크림 2단 간판 틀 + 가운데 HTML 글자용 라벤더 바탕판 (x ±3.6, y 2.2~2.9 비움)
    b.add("box", M, K.PALETTE.woodDeep, cx, 2.55, wz + 0.05, 9.0, 1.08, 0.1);
    b.add("box", M, K.PALETTE.cream, cx, 2.55, wz + 0.1, 8.76, 0.94, 0.06);
    b.add("box", M, "#E2D6F5", cx, 2.55, wz + 0.135, 8.54, 0.82, 0.03);
    // 상하 골드 몰딩 바 + 4모서리 골드 장식
    b.add("box", M, "#E8BC5D", cx, 3.09, wz + 0.12, 9.0, 0.06, 0.14);
    b.add("box", M, "#E8BC5D", cx, 2.01, wz + 0.12, 9.0, 0.06, 0.14);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sy = -1; sy <= 1; sy += 2) {
        b.add("disc", M, "#E8BC5D", cx + sx * 4.32, 2.55 + sy * 0.44, wz + 0.15, 0.18, 0.04, 0.18, 0, Math.PI / 2, 0);
      }
    }
    // 양끝 가장자리(x ±3.98) 빛나는 별 · 하트 엠블럼
    b.add("ring", M, "#E8BC5D", cx - 3.98, 2.55, wz + 0.16, 0.46, 0.46, 0.14);
    b.add("star", G, K.PALETTE.butter, cx - 3.98, 2.55, wz + 0.17, 0.34, 0.34, 0.06);
    b.add("ring", M, "#E8BC5D", cx + 3.98, 2.55, wz + 0.16, 0.46, 0.46, 0.14);
    b.add("heart", G, K.PALETTE.pink, cx + 3.98, 2.55, wz + 0.17, 0.32, 0.32, 0.06);
    // 상단 가장자리 미니 간판 스포트 조명 4개 (y ≤ 3.12)
    const lampXs = [-3.9, -1.3, 1.3, 3.9];
    for (let i = 0; i < 4; i++) {
      const lx = cx + lampXs[i];
      b.add("box", M, K.PALETTE.plum, lx, 3.08, wz + 0.18, 0.06, 0.05, 0.16);
      b.add("cone", M, "#E8BC5D", lx, 3.06, wz + 0.24, 0.18, 0.08, 0.18);
      b.add("ball", G, "#FFF3CF", lx, 3.01, wz + 0.24, 0.1, 0.08, 0.1);
    }
  },
  // ── 12차: 2층 놀이 시설 (제미나이 결과, 2026-12-08) ──
  f2_gacha(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const hex = o.hex || "#F4C2D7";
    const idx = o.i || 0;
    const lv = o.lv || 1;
    if (M === "std") K.softShadow(b, cx, cz, 2.05, 1.48);
    // 2구 대형 가챠 머신 본체 + 상판 + 앞쪽 매트
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, 1.88, 0.1, 1.1);
    b.add("box", M, hex, cx, 0.52, cz, 1.94, 0.84, 1.14);
    b.add("box", M, K.PALETTE.white, cx, 0.96, cz, 2.02, 0.08, 1.24);
    b.add("box", P, K.PALETTE.cream, cx, 0.012, cz + 0.72, 1.6, 0.024, 0.34);
    // 좌우 쌍둥이 가챠 돔 + 캡슐 8개 + 돌림 손잡이 + 배출구
    const caps = ["#F4C2D7", "#FFE082", "#BFE3C8", "#9EC3E0", "#E2D6F5", "#F7A889"];
    for (let s = -1; s <= 1; s += 2) {
      const gx = cx + s * 0.48;
      b.add("disc", M, K.PALETTE.white, gx, 0.62, cz + 0.58, 0.28, 0.04, 0.28, 0, Math.PI / 2, 0);
      b.add("pill", M, K.PALETTE.butter, gx, 0.62, cz + 0.61, 0.055, 0.24, 0.055, 0, 0, 0.4 * (idx + s));
      b.add("box", M, K.PALETTE.plum, gx, 0.28, cz + 0.58, 0.34, 0.24, 0.04);
      b.add("ball", GL, "#EEF8FF", gx, 1.42, cz, 0.86, 0.86, 0.86);
      b.add("dome", M, hex, gx, 1.8, cz, 0.6, 0.16, 0.6);
      for (let k = 0; k < 4; k++) {
        const ka = (k * Math.PI) / 2 + idx * 0.5;
        b.add("ball", P, caps[(k + idx + (s > 0 ? 2 : 0)) % 6], gx + Math.cos(ka) * 0.18, 1.2 + (k % 2) * 0.2, cz + Math.sin(ka) * 0.18, 0.22, 0.22, 0.22);
      }
    }
    // 상단 마키 간판 + 우측 빈 캡슐 수거함 + 단계별 장식
    b.add("box", M, "#A58FCC", cx, 1.98, cz - 0.38, 1.6, 0.24, 0.18);
    b.add("box", G, "#FFF2C2", cx, 1.98, cz - 0.28, 1.38, 0.12, 0.02);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.88, 0.22, cz + 0.68, 0.26, 0.44, 0.26);
    b.add("ring", M, K.PALETTE.white, cx + 0.88, 0.44, cz + 0.68, 0.27, 0.27, 0.16, 0, Math.PI / 2, 0);
    if (lv >= 2) {
      b.add("pill", G, "#FFE58F", cx - 0.94, 0.54, cz + 0.58, 0.04, 0.68, 0.04);
      b.add("pill", G, "#FFE58F", cx + 0.94, 0.54, cz + 0.58, 0.04, 0.68, 0.04);
    }
    if (lv >= 3) {
      b.add("ring", M, "#E8BC5D", cx, 2.24, cz - 0.36, 0.34, 0.34, 0.12);
      b.add("star", G, "#FFE58F", cx, 2.24, cz - 0.34, 0.26, 0.26, 0.08);
    }
  },

  f2_claw(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const hex = o.hex || "#BFE3C8";
    const idx = o.i || 0;
    const lv = o.lv || 1;
    if (M === "std") K.softShadow(b, cx, cz, 2.08, 1.58);
    // 대형 민트 인형뽑기 하부 본체 + 상품 배출구 + 조이스틱/버튼 조작부
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, 1.88, 0.1, 1.3);
    b.add("box", M, hex, cx, 0.46, cz, 1.94, 0.72, 1.34);
    b.add("box", M, K.PALETTE.cream, cx - 0.56, 0.36, cz + 0.68, 0.54, 0.46, 0.04);
    b.add("box", M, K.PALETTE.plum, cx - 0.56, 0.34, cz + 0.705, 0.42, 0.32, 0.02);
    b.add("box", M, K.PALETTE.white, cx + 0.28, 0.82, cz + 0.72, 1.14, 0.1, 0.28);
    b.add("cyl", M, K.PALETTE.white, cx + 0.04, 0.92, cz + 0.74, 0.03, 0.12, 0.03);
    b.add("ball", P, "#F296A6", cx + 0.04, 1.0, cz + 0.74, 0.11, 0.11, 0.11);
    b.add("dome", G, "#FFE58F", cx + 0.44, 0.87, cz + 0.74, 0.15, 0.06, 0.15);
    // 4기둥 대형 유리 상자 + 레일과 집게 + 인형 더미 6개
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.lavender, cx + sx * 0.9, 1.37, cz + sz * 0.6, 0.09, 1.12, 0.09);
      }
    }
    b.add("box", GL, "#E8F7FF", cx, 1.37, cz, 1.84, 1.08, 1.24);
    const clawX = cx + ((idx % 3) - 1) * 0.42;
    b.add("pill", M, "#D8D2DC", cx, 1.84, cz, 0.045, 1.72, 0.045, 0, 0, Math.PI / 2);
    b.add("cyl", M, K.PALETTE.plum, clawX, 1.62, cz, 0.03, 0.42, 0.03);
    b.add("ball", M, "#E8BC5D", clawX, 1.4, cz, 0.12, 0.1, 0.12);
    b.add("arch", M, "#D8D2DC", clawX, 1.34, cz, 0.34, 0.32, 0.2, 0, Math.PI, 0);
    const plushCols = ["#D9A57A", K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.lavender, K.PALETTE.sky, K.PALETTE.white];
    for (let i = 0; i < 6; i++) {
      const px = cx - 0.52 + (i % 3) * 0.52;
      const py = 0.98 + Math.floor(i / 3) * 0.22;
      const pz = cz + (i % 2 === 0 ? 0.2 : -0.2);
      b.add("ball", P, plushCols[(i + idx) % 6], px, py, pz, 0.36, 0.3, 0.32);
    }
    // 상단 발광 지붕 간판 + 단계별 장식
    b.add("box", M, K.PALETTE.lavender, cx, 2.02, cz, 2.0, 0.22, 1.4);
    b.add("box", G, "#FFF2C2", cx, 2.02, cz + 0.705, 1.62, 0.12, 0.025);
    b.add("disc", G, "#FFF6DC", cx, 1.9, cz, 0.9, 0.025, 0.6);
    if (lv >= 2) {
      b.add("pill", G, K.PALETTE.pink, cx - 0.92, 1.37, cz + 0.63, 0.04, 0.96, 0.04);
      b.add("pill", G, K.PALETTE.pink, cx + 0.92, 1.37, cz + 0.63, 0.04, 0.96, 0.04);
    }
    if (lv >= 3) {
      b.add("star", G, "#FFE58F", cx, 2.26, cz + 0.3, 0.3, 0.3, 0.09);
      b.add("ball", P, K.PALETTE.pink, cx - 0.38, 2.2, cz + 0.3, 0.14, 0.14, 0.14);
      b.add("ball", P, K.PALETTE.sky, cx + 0.38, 2.2, cz + 0.3, 0.14, 0.14, 0.14);
    }
  },

  f2_arcade(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const hex = o.hex || "#FFE082";
    const idx = o.i || 0;
    const lv = o.lv || 1;
    if (M === "std") K.softShadow(b, cx, cz, 2.08, 1.72);
    // 2인 대전·리듬 와이드 오락기 본체 (1층 싱글 오락기와 다른 대형 2인 기종)
    const az = cz - 0.32;
    b.add("box", M, K.PALETTE.plum, cx, 0.06, az, 1.88, 0.12, 0.84);
    b.add("box", M, hex, cx, 0.54, az, 1.9, 0.84, 0.8);
    b.add("box", M, K.PALETTE.lavender, cx - 0.94, 0.92, az, 0.12, 1.72, 0.92);
    b.add("box", M, K.PALETTE.lavender, cx + 0.94, 0.92, az, 0.12, 1.72, 0.92);
    // 2인 조작 데크 + 양쪽 조이스틱 + 발광 리듬/대전 버튼 4개
    b.add("box", M, K.PALETTE.white, cx, 0.96, az + 0.44, 1.82, 0.12, 0.42);
    b.add("ball", P, "#F296A6", cx - 0.66, 1.09, az + 0.48, 0.12, 0.12, 0.12);
    b.add("ball", P, "#6FAFD0", cx + 0.22, 1.09, az + 0.48, 0.12, 0.12, 0.12);
    const padCols = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.sky, K.PALETTE.butter];
    for (let i = 0; i < 4; i++) {
      b.add("dome", G, padCols[(i + idx) % 4], cx - 0.42 + (i >= 2 ? 0.88 : 0) + (i % 2) * 0.2, 1.02, az + 0.48, 0.12, 0.045, 0.12);
    }
    // 대형 와이드 HD 화면 + VS 아이콘 그래픽 + 상단 트윈 스피커
    const scrCols = ["#C8EAF7", "#FDE2EC", "#D8F5E5"];
    b.add("box", M, K.PALETTE.plum, cx, 1.38, az + 0.16, 1.74, 0.68, 0.18, 0, -0.16, 0);
    b.add("box", G, scrCols[idx % 3], cx, 1.38, az + 0.255, 1.56, 0.54, 0.03, 0, -0.16, 0);
    b.add("star", G, "#FFE58F", cx - 0.44, 1.4, az + 0.28, 0.22, 0.22, 0.03, 0, -0.16, 0);
    b.add("heart", G, "#F296A6", cx + 0.44, 1.4, az + 0.28, 0.22, 0.22, 0.03, 0, -0.16, 0);
    b.add("box", G, K.PALETTE.plum, cx, 1.38, az + 0.28, 0.08, 0.42, 0.02, 0, -0.16, 0);
    b.add("box", M, "#A58FCC", cx, 1.84, az, 1.94, 0.24, 0.84);
    b.add("ring", G, "#FFE58F", cx - 0.66, 1.84, az + 0.43, 0.18, 0.18, 0.14);
    b.add("ring", G, "#FFE58F", cx + 0.66, 1.84, az + 0.43, 0.18, 0.18, 0.14);
    b.add("box", G, "#FFF2C2", cx, 1.84, az + 0.43, 0.88, 0.12, 0.02);
    // 앞쪽 2인용 전용 아케이드 벤치
    const bz = cz + 0.62;
    b.add("box", M, K.PALETTE.plum, cx - 0.58, 0.22, bz, 0.12, 0.44, 0.36);
    b.add("box", M, K.PALETTE.plum, cx + 0.58, 0.22, bz, 0.12, 0.44, 0.36);
    b.add("box", P, K.PALETTE.lavender, cx, 0.46, bz, 1.48, 0.14, 0.42);
    b.add("box", P, K.PALETTE.white, cx, 0.54, bz, 1.4, 0.04, 0.36);
    // 단계별 RGB 윙 조명 · 크라운 네온 아치
    if (lv >= 2) {
      b.add("pill", G, "#9CE6FF", cx - 0.94, 1.0, az + 0.46, 0.04, 1.4, 0.04);
      b.add("pill", G, "#9CE6FF", cx + 0.94, 1.0, az + 0.46, 0.04, 1.4, 0.04);
    }
    if (lv >= 3) {
      b.add("arch", G, K.PALETTE.pink, cx, 1.94, az + 0.16, 1.36, 0.6, 0.22);
      b.add("star", G, "#FFE58F", cx, 2.24, az + 0.18, 0.26, 0.26, 0.08);
    }
  },

  f2_karaoke(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const hex = o.hex || "#E2D6F5";
    const idx = o.i || 0;
    const lv = o.lv || 1;
    if (M === "std") K.softShadow(b, cx, cz, 2.08, 1.68);
    // 속이 비어 내부가 보이는 코인노래방 방음 부스
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, 1.94, 0.1, 1.52);
    b.add("box", M, hex, cx, 1.05, cz - 0.69, 1.94, 1.9, 0.14);
    b.add("box", M, hex, cx - 0.9, 1.05, cz, 0.14, 1.9, 1.48);
    b.add("box", M, hex, cx + 0.9, 1.05, cz, 0.14, 1.9, 1.48);
    b.add("box", M, K.PALETTE.white, cx - 0.84, 1.05, cz + 0.7, 0.18, 1.9, 0.12);
    b.add("box", M, K.PALETTE.white, cx + 0.84, 1.05, cz + 0.7, 0.18, 1.9, 0.12);
    b.add("box", GL, "#E8F7FF", cx, 1.05, cz + 0.71, 1.52, 1.82, 0.04);
    b.add("pill", M, "#E8BC5D", cx - 0.62, 1.05, cz + 0.75, 0.045, 0.44, 0.045);
    const doorAcc = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.butter][idx % 3];
    b.add("box", P, doorAcc, cx, 0.44, cz + 0.735, 1.46, 0.1, 0.02);
    b.add("box", M, "#A58FCC", cx, 2.04, cz, 2.0, 0.14, 1.58);
    // 유리문 너머로 보이는 내부: 소파 · 노래방 화면 · 스탠드 마이크 · 리모컨 탁자 · 미러볼
    b.add("box", P, K.PALETTE.pink, cx - 0.2, 0.27, cz - 0.34, 1.14, 0.34, 0.48);
    b.add("box", P, K.PALETTE.pink, cx - 0.2, 0.56, cz - 0.54, 1.14, 0.34, 0.14);
    b.add("ball", P, K.PALETTE.butter, cx - 0.52, 0.52, cz - 0.36, 0.26, 0.22, 0.22);
    b.add("box", M, K.PALETTE.plum, cx + 0.2, 1.32, cz - 0.58, 0.94, 0.56, 0.08);
    const tvCols = ["#C8EAF7", "#FFE8A3", "#F4C2D7"];
    b.add("box", G, tvCols[idx % 3], cx + 0.2, 1.32, cz - 0.53, 0.82, 0.44, 0.02);
    b.add("cyl", M, K.PALETTE.plum, cx + 0.36, 0.62, cz + 0.16, 0.045, 1.04, 0.045);
    b.add("ball", M, "#E8BC5D", cx + 0.36, 1.18, cz + 0.16, 0.12, 0.14, 0.12);
    b.add("cyl", M, K.PALETTE.cream, cx - 0.32, 0.32, cz + 0.2, 0.36, 0.44, 0.36);
    b.add("box", G, K.PALETTE.mint, cx - 0.32, 0.56, cz + 0.2, 0.22, 0.03, 0.18, 0.2);
    b.add("ball", G, "#FFF2C2", cx, 1.84, cz, 0.22, 0.22, 0.22);
    // 지붕 위 「사용 중」 램프 + 단계별 네온 장식
    b.add("cyl", M, K.PALETTE.plum, cx, 2.14, cz + 0.2, 0.22, 0.08, 0.22);
    b.add("ball", G, "#FFE6A8", cx, 2.24, cz + 0.2, 0.26, 0.24, 0.26);
    if (lv >= 2) {
      b.add("pill", G, K.PALETTE.pink, cx, 2.04, cz + 0.8, 0.05, 1.5, 0.05, 0, 0, Math.PI / 2);
      b.add("pill", G, "#AEEBFF", cx - 0.92, 1.05, cz + 0.72, 0.04, 1.6, 0.04);
      b.add("pill", G, "#AEEBFF", cx + 0.92, 1.05, cz + 0.72, 0.04, 1.6, 0.04);
    }
    if (lv >= 3) {
      b.add("star", G, "#FFE58F", cx - 0.52, 2.24, cz + 0.2, 0.22, 0.22, 0.08);
      b.add("heart", G, K.PALETTE.pink, cx + 0.52, 2.24, cz + 0.2, 0.22, 0.22, 0.08);
    }
  },

  f2_backdrop(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const hex = o.hex || K.PALETTE.lavender;
    // 시설 뒷벽을 따라 길게 깔리는 테마 장식 띠 (높이 1.14 이하, 깊이 ±0.26 이내)
    b.add("box", M, K.PALETTE.plum, cx, 0.06, cz, w, 0.12, 0.44);
    b.add("box", M, hex, cx, 0.34, cz, w, 0.44, 0.42);
    b.add("box", M, K.PALETTE.cream, cx, 0.6, cz, w, 0.08, 0.5);
    b.add("pill", G, "#FFF2C2", cx, 0.54, cz + 0.23, 0.045, Math.max(1, w - 0.4), 0.045, 0, 0, Math.PI / 2);
    // w 비율로 5개 교차 장식(화분 박스 · 발광 별빛 오브제 기둥) 배치 (총 24개)
    for (let i = 0; i < 5; i++) {
      const px = cx - w * 0.4 + i * (w * 0.2);
      if (i % 2 === 0) {
        b.add("box", M, K.PALETTE.woodWarm, px, 0.74, cz, 0.9, 0.2, 0.42);
        b.add("bush", P, K.PALETTE.leaf, px - 0.16, 0.94, cz, 0.46, 0.32, 0.38);
        b.add("ball", P, hex, px + 0.22, 0.92, cz + 0.06, 0.24, 0.22, 0.24);
        b.add("ball", G, "#FFF3CF", px + 0.22, 1.08, cz + 0.06, 0.1, 0.1, 0.1);
      } else {
        b.add("box", M, K.PALETTE.cream, px, 0.78, cz, 0.52, 0.28, 0.4);
        b.add("box", M, hex, px, 0.88, cz, 0.56, 0.08, 0.44);
        b.add("box", M, "#E8BC5D", px, 0.94, cz, 0.38, 0.04, 0.34);
        b.add("star", G, K.PALETTE.butter, px, 1.09, cz, 0.24, 0.24, 0.08);
      }
    }
  },

  f2_sign(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const aff = !!o.afford;
    if (M === "std") K.softShadow(b, cx, cz, 2.4, 0.7);
    // 2개 중량 받침 + 원목 기둥 + 상단 피니얼 + 하단 가로대 (높이 1.53 이하)
    for (let s = -1; s <= 1; s += 2) {
      const sx = cx + s * 0.92;
      b.add("box", M, K.PALETTE.plum, sx, 0.04, cz, 0.26, 0.08, 0.34);
      b.add("cyl6", M, K.PALETTE.woodDeep, sx, 0.74, cz, 0.12, 1.38, 0.12);
      b.add("ball", M, aff ? "#E8BC5D" : K.PALETTE.woodWarm, sx, 1.46, cz, 0.14, 0.12, 0.14);
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.34, cz, 1.84, 0.08, 0.08);
    // 원목 액자 틀 + 상태색 바탕판(골드 충분: 발광 노랑 / 부족: 크림)
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.04, cz + 0.03, 2.36, 0.88, 0.12);
    b.add("box", aff ? G : M, aff ? K.PALETTE.butter : K.PALETTE.cream, cx, 1.04, cz + 0.09, 2.16, 0.7, 0.04);
    // 상단 3분할 공사 차양 띠 + 양쪽 별 아이콘 + 중앙 장식 줄
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, i === 0 ? K.PALETTE.white : aff ? K.PALETTE.butter : K.PALETTE.peach, cx + i * 0.74, 1.49, cz + 0.04, 0.72, 0.08, 0.14);
    }
    b.add("star", aff ? G : P, aff ? "#FFF6C8" : K.PALETTE.butter, cx - 0.82, 1.04, cz + 0.12, 0.24, 0.24, 0.05);
    b.add("star", aff ? G : P, aff ? "#FFF6C8" : K.PALETTE.butter, cx + 0.82, 1.04, cz + 0.12, 0.24, 0.24, 0.05);
    b.add("box", M, aff ? K.PALETTE.white : K.PALETTE.woodWarm, cx, 1.12, cz + 0.12, 1.1, 0.1, 0.02);
    b.add("box", M, aff ? K.PALETTE.white : K.PALETTE.woodWarm, cx, 0.94, cz + 0.12, 0.8, 0.07, 0.02);
    // 우측 발치 미니 라바콘 소품
    b.add("cone", P, "#F2A97E", cx + 1.08, 0.18, cz + 0.12, 0.2, 0.34, 0.2);
    b.add("cyl", M, K.PALETTE.white, cx + 1.08, 0.2, cz + 0.12, 0.14, 0.06, 0.14);
  },

  // ── 15차: 매장 둘레 이웃 건물 (제미나이 결과, 2026-12-08) ──
  town_flower(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.8;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 몸체 · 처마 · 박공지붕
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    b.add("box", M, "#E2B2BD", cx, h + 0.82, cz + d * 0.24, w + 0.5, 0.3, d * 0.58, 0, 0.35, 0);
    b.add("box", M, "#D49EAB", cx, h + 0.82, cz - d * 0.24, w + 0.5, 0.3, d * 0.58, 0, -0.35, 0);
    b.add("box", M, K.PALETTE.cream, cx, h + 1.44, cz, w + 0.6, 0.32, 0.42);
    // 1층 꽃가게 진열창 · 문 · 3칸 분홍 차양
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.1, 1.25, fz - 0.05, w * 0.6, 1.5, 0.26);
    b.add("box", M, K.PALETTE.woodDeep, cx + w * 0.32, 1.05, fz - 0.05, 1.25, 2.1, 0.26);
    for (let i = -1; i <= 1; i++) {
      b.add("box", P, i === 0 ? K.PALETTE.white : "#F0BDCB", cx + i * (w * 0.28), 2.3, fz + 0.5, w * 0.28, 0.3, 1.05, 0, 0.2, 0);
    }
    // 가게 앞 꽃 화분 3개
    const fCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.lavender];
    for (let i = 0; i < 3; i++) {
      const fx = cx - w * 0.34 + i * (w * 0.22);
      b.add("cyl", M, "#D9A57A", fx, 0.28, fz + 0.55, 0.56, 0.56, 0.56);
      b.add("ball", P, fCols[i], fx, 0.72, fz + 0.55, 0.72, 0.58, 0.72);
    }
    // 2층 창 띠 + 옆면 창
    b.add("box", M, K.PALETTE.cream, cx, h - 0.85, fz - 0.06, w * 0.76, 1.05, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.85, fz - 0.02, w * 0.7, 0.8, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.85, cz, 0.26, 0.85, d * 0.5);
  },

  town_mart(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 3.7;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 단층 편의점 몸체 · 평지붕
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    // 넓은 전면 유리창 + 틀 + 출입문 기둥
    b.add("box", M, K.PALETTE.cream, cx, 1.25, fz - 0.06, w * 0.88, 2.05, 0.26);
    b.add("box", o.night ? G : M, o.night ? "#FFE9C2" : "#C9D8E8", cx, 1.25, fz - 0.02, w * 0.84, 1.85, 0.26);
    b.add("box", M, K.PALETTE.mint, cx + w * 0.22, 1.25, fz + 0.02, 0.32, 1.9, 0.26);
    // 3색 편의점 띠 간판 (민트 · 버터 · 복숭아)
    b.add("box", M, K.PALETTE.mint, cx, h - 0.45, fz + 0.08, w * 0.96, 0.7, 0.3);
    b.add("box", M, K.PALETTE.butter, cx, h - 0.16, fz + 0.1, w * 0.96, 0.26, 0.3);
    b.add("box", M, K.PALETTE.peach, cx, h - 0.76, fz + 0.1, w * 0.96, 0.26, 0.3);
    // 앞쪽 진입 계단 + 음료 쿨러 + 지붕 실외기 + 옆면 창
    b.add("box", M, "#E6DDD5", cx + w * 0.22, 0.14, fz + 0.5, 2.4, 0.28, 0.9);
    b.add("box", M, "#DFF2EA", cx - w * 0.36, 0.8, fz + 0.42, 1.1, 1.45, 0.72);
    b.add("box", M, "#E0DDD8", cx - w * 0.25, h + 0.65, cz - d * 0.15, 1.4, 0.85, 0.9);
    b.add("disc", M, "#8E84A4", cx - w * 0.25, h + 0.65, cz - d * 0.15 + 0.36, 0.58, 0.26, 0.58, 0, Math.PI / 2, 0);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), 1.45, cz, 0.26, 1.2, d * 0.55);
  },

  town_snack(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.6;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 몸체 · 평지붕 · 배기 굴뚝
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    b.add("cyl", M, "#D9D2CA", cx - w * 0.28, h + 0.9, cz - d * 0.18, 0.65, 1.4, 0.65);
    // 1층 분식집 창 · 문 · 주황 3칸 차양
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.12, 1.2, fz - 0.05, w * 0.56, 1.45, 0.26);
    b.add("box", M, K.PALETTE.woodDeep, cx + w * 0.3, 1.05, fz - 0.05, 1.25, 2.1, 0.26);
    for (let i = -1; i <= 1; i++) {
      b.add("box", P, i === 0 ? K.PALETTE.white : "#F2B488", cx + i * (w * 0.28), 2.25, fz + 0.5, w * 0.28, 0.3, 1.05, 0, 0.2, 0);
    }
    // 상징: 큰 떡볶이 솥(냄비) 아이콘 간판
    b.add("box", M, K.PALETTE.cream, cx, 2.95, fz + 0.06, w * 0.72, 0.85, 0.28);
    b.add("cyl", M, "#E89268", cx - w * 0.18, 2.88, fz + 0.2, 0.92, 0.52, 0.42);
    b.add("bush", P, K.PALETTE.white, cx - w * 0.18, 3.24, fz + 0.22, 0.72, 0.42, 0.38);
    b.add("pill", M, K.PALETTE.woodDeep, cx + w * 0.12, 2.95, fz + 0.18, 0.26, w * 0.36, 0.26, 0, 0, Math.PI / 2);
    // 2층 주거 창 띠 + 옆면 창
    b.add("box", M, K.PALETTE.cream, cx, h - 0.65, fz - 0.06, w * 0.76, 0.95, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.65, fz - 0.02, w * 0.7, 0.72, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.65, cz, 0.26, 0.8, d * 0.5);
  },

  town_laundry(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 5.6;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 3층 건물 몸체 · 지붕 몰딩
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    // 1층 세탁소 하늘색 띠 · 창 · 문 + 상징 대형 둥근 세탁기 창 아이콘
    b.add("box", M, "#B5D6EC", cx, 2.55, fz + 0.06, w * 0.96, 0.68, 0.3);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.16, 1.15, fz - 0.05, w * 0.5, 1.4, 0.26);
    b.add("box", M, "#95C3E2", cx + w * 0.3, 1.05, fz - 0.05, 1.25, 2.1, 0.26);
    b.add("ring", M, K.PALETTE.white, cx - w * 0.22, 2.55, fz + 0.2, 1.18, 1.18, 0.34);
    b.add("disc", M, "#A8D0EB", cx - w * 0.22, 2.55, fz + 0.18, 0.84, 0.28, 0.84, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.white, cx - w * 0.18, 2.42, fz + 0.24, 0.44, 0.36, 0.3);
    // 위 2개 층 창 띠
    for (let f = 0; f < 2; f++) {
      const wy = 3.55 + f * ((h - 3.6) * 0.52);
      b.add("box", M, K.PALETTE.cream, cx, wy, fz - 0.06, w * 0.78, 0.9, 0.26);
      b.add("box", lit(2 + f) ? G : M, lit(2 + f) ? "#FFE3A8" : "#C9D8E8", cx, wy, fz - 0.02, w * 0.72, 0.68, 0.26);
    }
    // 옥상 빨래줄 (기둥 2 + 빨랫대 + 파스텔 빨래 3장)
    b.add("cyl", M, "#B8B0C2", cx - w * 0.28, h + 0.85, cz, 0.26, 1.4, 0.26);
    b.add("cyl", M, "#B8B0C2", cx + w * 0.28, h + 0.85, cz, 0.26, 1.4, 0.26);
    b.add("pill", M, "#D8D2DC", cx, h + 1.42, cz, 0.26, w * 0.58, 0.26, 0, 0, Math.PI / 2);
    const lCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.sky];
    for (let i = 0; i < 3; i++) {
      b.add("box", P, lCols[i], cx - w * 0.16 + i * (w * 0.16), h + 1.05, cz, 0.75, 0.72, 0.26);
    }
    // 옆면 창 띠
    b.add("box", lit(5) ? G : M, lit(5) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 1.1, cz, 0.26, 0.85, d * 0.5);
  },

  town_cafe(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.6;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 몸체 · 1층 나무색 정면 마감
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, "#D9B89C", cx, 1.45, fz - 0.06, w * 0.96, 2.6, 0.28);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.12, 1.25, fz, w * 0.58, 1.55, 0.26);
    b.add("box", M, "#B58A68", cx + w * 0.32, 1.05, fz, 1.3, 2.1, 0.26);
    b.add("box", M, K.PALETTE.woodWarm, cx, 2.55, fz + 0.06, w * 0.88, 0.62, 0.3);
    // 야외 테이블 2개 (앞 +Z 0.85)
    for (let i = 0; i < 2; i++) {
      const tx = cx - w * 0.26 + i * (w * 0.26);
      b.add("cyl", M, "#C2997A", tx, 0.38, fz + 0.82, 0.26, 0.76, 0.26);
      b.add("disc", M, K.PALETTE.white, tx, 0.78, fz + 0.82, 1.05, 0.26, 1.05);
    }
    // 2층 창 띠
    b.add("box", M, K.PALETTE.cream, cx, h - 0.75, fz - 0.06, w * 0.8, 0.95, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.75, fz - 0.02, w * 0.74, 0.74, 0.26);
    // 옥상 테라스 데크 · 난간 · 대형 파라솔 · 화분 2개
    b.add("box", M, "#D9B89C", cx, h + 0.16, cz, w * 0.94, 0.3, d * 0.9);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.62, fz - 0.35, w * 0.9, 0.68, 0.28);
    b.add("cyl", M, K.PALETTE.woodDeep, cx - w * 0.1, h + 1.05, cz, 0.28, 1.75, 0.28);
    b.add("cone", P, "#F4B8A0", cx - w * 0.1, h + 1.85, cz, 3.2, 0.85, 3.2);
    b.add("disc", M, K.PALETTE.white, cx - w * 0.1, h + 0.68, cz, 1.35, 0.26, 1.35);
    b.add("bush", P, K.PALETTE.leaf, cx + w * 0.26, h + 0.66, cz, 1.2, 0.85, 1.2);
    b.add("bush", P, K.PALETTE.leafDeep, cx + w * 0.38, h + 0.6, cz + 0.4, 1.0, 0.75, 1.0);
    // 옆면 창
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.8, cz, 0.26, 0.85, d * 0.5);
  },

  town_academy(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 6.0;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 3층 상가 몸체 · 평지붕
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    // 1층 로비 유리창 + 진입 차양
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.05, 1.15, fz - 0.04, w * 0.74, 1.6, 0.26);
    b.add("box", M, K.PALETTE.cream, cx + w * 0.28, 2.05, fz + 0.45, w * 0.28, 0.3, 0.95);
    // 층마다 다른 파스텔 색판 띠 간판 (글자 없음) + 2·3층 창 띠
    b.add("box", M, K.PALETTE.mint, cx + w * 0.05, 2.45, fz + 0.06, w * 0.8, 0.62, 0.3);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.05, 3.4, fz - 0.04, w * 0.76, 0.82, 0.26);
    b.add("box", M, K.PALETTE.butter, cx + w * 0.05, 4.15, fz + 0.06, w * 0.8, 0.58, 0.3);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.05, 5.05, fz - 0.04, w * 0.76, 0.82, 0.26);
    b.add("box", M, K.PALETTE.lavender, cx + w * 0.05, h - 0.3, fz + 0.06, w * 0.8, 0.58, 0.3);
    // 좌측 세로 간판 기둥 + 옥상 계단실/실외기 + 옆면 창 2줄
    b.add("box", M, K.PALETTE.pink, cx - w * 0.42, h * 0.52, fz + 0.1, 1.25, h * 0.78, 0.35);
    b.add("box", M, K.PALETTE.cream, cx + w * 0.24, h + 0.7, cz - d * 0.12, w * 0.26, 1.1, d * 0.42);
    b.add("box", M, "#D9D2CA", cx - w * 0.2, h + 0.55, cz, 1.4, 0.75, 0.9);
    b.add("box", lit(4) ? G : M, lit(4) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), 3.4, cz, 0.26, 0.82, d * 0.55);
    b.add("box", lit(5) ? G : M, lit(5) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), 5.05, cz, 0.26, 0.82, d * 0.55);
  },

  town_house(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.4;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 2층 단독주택 몸체 · 기단
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, "#E6DDD5", cx, 0.2, cz, w + 0.25, 0.4, d + 0.25);
    // 박공지붕 + 용마루 + 굴뚝
    b.add("box", M, "#D9A796", cx, h + 0.72, cz + d * 0.24, w + 0.55, 0.3, d * 0.6, 0, 0.38, 0);
    b.add("box", M, "#C99684", cx, h + 0.72, cz - d * 0.24, w + 0.55, 0.3, d * 0.6, 0, -0.38, 0);
    b.add("box", M, K.PALETTE.cream, cx, h + 1.32, cz, w + 0.65, 0.3, 0.42);
    b.add("box", M, K.PALETTE.woodDeep, cx - w * 0.26, h + 1.25, cz - d * 0.16, 0.85, 1.15, 0.85);
    // 현관문 + 포치 지붕 + 1·2층 창 띠
    b.add("box", M, K.PALETTE.woodDeep, cx + w * 0.26, 1.05, fz - 0.04, 1.25, 2.0, 0.26);
    b.add("box", M, K.PALETTE.cream, cx + w * 0.26, 2.15, fz + 0.45, 1.8, 0.28, 0.95);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.16, 1.3, fz - 0.04, w * 0.46, 1.05, 0.26);
    b.add("box", M, K.PALETTE.cream, cx, h - 0.85, fz - 0.06, w * 0.74, 0.95, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.85, fz - 0.02, w * 0.68, 0.75, 0.26);
    // 앞쪽 작은 마당 담장 + 대문 기둥 2개 + 옆면 창
    b.add("box", M, "#E6DDD5", cx - w * 0.26, 0.5, fz + 0.88, w * 0.46, 0.95, 0.32);
    b.add("box", M, "#E6DDD5", cx + w * 0.42, 0.5, fz + 0.88, w * 0.14, 0.95, 0.32);
    b.add("box", M, "#D4BEA6", cx - w * 0.02, 0.6, fz + 0.88, 0.42, 1.15, 0.42);
    b.add("box", M, "#D4BEA6", cx + w * 0.34, 0.6, fz + 0.88, 0.42, 1.15, 0.42);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.85, cz, 0.26, 0.85, d * 0.48);
  },

  town_bathhouse(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 6.0;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 목욕탕 본체 · 평지붕 테두리
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.16, cz, w + 0.34, 0.32, d + 0.34);
    // 상징 1: 높은 벽돌색 굴뚝 + 흰 띠 2줄 + 굴뚝 김
    const chx = cx - w * 0.32;
    const chz = cz - d * 0.18;
    b.add("cyl", M, "#D99B84", chx, h + 0.85, chz, 1.35, 2.7, 1.35);
    b.add("cyl", M, K.PALETTE.white, chx, h + 1.65, chz, 1.46, 0.3, 1.46);
    b.add("cyl", M, K.PALETTE.white, chx, h + 1.15, chz, 1.46, 0.3, 1.46);
    b.add("bush", P, K.PALETTE.white, chx + 0.3, h + 2.1, chz, 1.15, 0.72, 1.15);
    // 상징 2: 정면 대형 원판 위 온천 김 무늬 아이콘
    b.add("disc", M, K.PALETTE.white, cx, h - 1.45, fz + 0.04, 2.9, 0.3, 2.9, 0, Math.PI / 2, 0);
    b.add("arch", M, "#E89C8E", cx, h - 1.78, fz + 0.16, 1.8, 0.9, 0.34, 0, Math.PI, 0);
    for (let i = -1; i <= 1; i++) {
      b.add("pill", M, "#E89C8E", cx + i * 0.56, h - 1.12, fz + 0.16, 0.28, 0.96, 0.28, 0, 0, i * 0.16);
    }
    // 1층 입구 차양 · 문 · 양옆 목욕탕 창 띠 + 옆면 창
    b.add("box", M, K.PALETTE.mint, cx, 2.4, fz + 0.55, w * 0.36, 0.38, 1.1);
    b.add("box", M, K.PALETTE.woodDeep, cx, 1.15, fz - 0.04, 2.2, 2.2, 0.26);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.34, 1.5, fz - 0.04, w * 0.24, 1.0, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.34, 1.5, fz - 0.04, w * 0.24, 1.0, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 1.6, cz, 0.26, 0.95, d * 0.55);
  },

  town_villa(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 7.0;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    const pilotiH = 2.6;
    // 1층 필로티 주차장 바닥 · 뒤쪽 코어 · 앞쪽 기둥 4개 · 주차선 · 주차된 차
    b.add("box", M, "#D9D4CE", cx, 0.14, cz, w, 0.28, d);
    b.add("box", M, "#E6DDD5", cx + w * 0.34, pilotiH / 2, cz - d * 0.14, w * 0.26, pilotiH, d * 0.64);
    for (let i = 0; i < 4; i++) {
      const px = cx - w * 0.42 + i * (w * 0.28);
      b.add("cyl6", M, "#EFE8DF", px, pilotiH / 2, fz - 0.55, 0.72, pilotiH, 0.72);
    }
    b.add("box", M, K.PALETTE.white, cx - w * 0.26, 0.16, cz + 0.4, 0.28, 0.26, d * 0.58);
    b.add("box", M, K.PALETTE.white, cx + w * 0.02, 0.16, cz + 0.4, 0.28, 0.26, d * 0.58);
    b.add("box", M, K.PALETTE.sky, cx - w * 0.12, 0.66, cz + 0.6, 2.2, 0.78, 3.6);
    b.add("box", M, "#E8F4FB", cx - w * 0.12, 1.24, cz + 0.35, 1.8, 0.56, 1.9);
    // 2층 이상 주거 몸체 · 평지붕 · 층별 창 띠 + 발코니 띠 + 옆면 창
    const upH = h - pilotiH;
    b.add("box", M, wall, cx, pilotiH + upH / 2, cz, w, upH, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.16, cz, w + 0.34, 0.32, d + 0.34);
    for (let f = 0; f < 2; f++) {
      const wy = pilotiH + (f + 0.5) * (upH / 2);
      b.add("box", lit(1 + f) ? G : M, lit(1 + f) ? "#FFE3A8" : "#C9D8E8", cx, wy, fz - 0.02, w * 0.84, 0.92, 0.26);
      b.add("box", M, K.PALETTE.cream, cx, wy - 0.58, fz + 0.18, w * 0.88, 0.3, 0.56);
    }
    b.add("box", lit(4) ? G : M, lit(4) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), pilotiH + upH * 0.5, cz, 0.26, 0.95, d * 0.55);
  },

  town_rooftop(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 6.0;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 다세대 몸체 · 방수 녹색 옥상 바닥 · 난간 몰딩
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, "#B8D6C2", cx, h + 0.1, cz, w - 0.3, 0.26, d - 0.3);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.2, fz - 0.2, w + 0.2, 0.42, 0.36);
    // 1층 현관 · 아래층 창 띠 2줄 + 옆면 창
    b.add("box", M, K.PALETTE.woodDeep, cx - w * 0.32, 1.05, fz - 0.04, 1.3, 2.0, 0.26);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.1, 1.35, fz - 0.04, w * 0.56, 0.95, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 1.3, fz - 0.04, w * 0.8, 0.95, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 1.3, cz, 0.26, 0.9, d * 0.5);
    // 옥상 1: 작은 옥탑방 (몸체 · 지붕 · 문 · 창)
    const rx = cx + w * 0.18;
    const rz = cz - d * 0.08;
    b.add("box", M, K.PALETTE.cream, rx, h + 1.02, rz, w * 0.42, 1.75, d * 0.46);
    b.add("box", M, "#A8C4B8", rx, h + 1.98, rz, w * 0.46, 0.28, d * 0.52);
    b.add("box", M, K.PALETTE.woodDeep, rx - w * 0.1, h + 0.92, rz + d * 0.22, 0.95, 1.45, 0.26);
    b.add("box", lit(4) ? G : M, lit(4) ? "#FFE3A8" : "#C9D8E8", rx + w * 0.08, h + 1.1, rz + d * 0.22, 1.15, 0.8, 0.26);
    // 옥상 2: 원통 물탱크
    const tx = cx - w * 0.28;
    const tz = cz - d * 0.16;
    b.add("box", M, "#B8B0C2", tx, h + 0.35, tz, 1.3, 0.45, 1.3);
    b.add("cyl", M, "#E6E2DC", tx, h + 1.18, tz, 1.45, 1.3, 1.45);
    b.add("dome", M, "#D4D0CA", tx, h + 1.82, tz, 1.45, 0.36, 1.45);
    // 옥상 3: 빨래줄
    b.add("cyl", M, "#B8B0C2", cx - w * 0.36, h + 0.85, fz - 1.2, 0.26, 1.35, 0.26);
    b.add("cyl", M, "#B8B0C2", cx - w * 0.06, h + 0.85, fz - 1.2, 0.26, 1.35, 0.26);
    b.add("pill", M, "#D8D2DC", cx - w * 0.21, h + 1.4, fz - 1.2, 0.26, w * 0.32, 0.26, 0, 0, Math.PI / 2);
    b.add("box", P, K.PALETTE.pink, cx - w * 0.27, h + 1.04, fz - 1.2, 0.72, 0.68, 0.26);
    b.add("box", P, K.PALETTE.sky, cx - w * 0.15, h + 1.04, fz - 1.2, 0.72, 0.68, 0.26);
  },

  town_brick(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 5.4;
    const fz = cz + d / 2;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 연한 벽돌색 다가구 (o.wall 무시) + 흰 줄눈 띠 2줄 + 지붕 파라펫
    b.add("box", M, "#E3B7A3", cx, h / 2, cz, w, h, d);
    b.add("box", M, "#E8DFD5", cx, 0.25, cz, w + 0.26, 0.5, d + 0.26);
    b.add("box", M, K.PALETTE.cream, cx, h * 0.48, cz, w + 0.25, 0.3, d + 0.25);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.34, 0.3, d + 0.34);
    b.add("box", M, "#CFA08B", cx, h + 0.44, cz, w * 0.94, 0.36, d * 0.92);
    // 상층 아치 창 3개
    for (let i = -1; i <= 1; i++) {
      const ax = cx + i * (w * 0.28);
      const ay = h * 0.74;
      b.add("arch", M, K.PALETTE.cream, ax, ay + 0.22, fz + 0.04, 1.45, 1.0, 0.32);
      b.add("box", lit(i + 2) ? G : M, lit(i + 2) ? "#FFE3A8" : "#C9D8E8", ax, ay, fz - 0.02, 1.18, 1.05, 0.26);
    }
    // 1층 아치 현관문 + 1층 창 띠 + 옆면 창
    b.add("arch", M, "#CFA08B", cx + w * 0.28, 1.65, fz + 0.06, 1.7, 1.1, 0.36);
    b.add("box", M, "#B58A68", cx + w * 0.28, 1.0, fz - 0.02, 1.3, 1.85, 0.26);
    b.add("box", lit(5) ? G : M, lit(5) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.16, 1.35, fz - 0.04, w * 0.48, 1.05, 0.26);
    b.add("box", lit(6) ? G : M, lit(6) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h * 0.72, cz, 0.26, 0.95, d * 0.5);
  },

  town_post(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.4;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 2층 공공건물 몸체 · 기단 · 처마
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, "#E6DDD5", cx, 0.2, cz, w + 0.26, 0.4, d + 0.26);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.15, cz, w + 0.34, 0.3, d + 0.34);
    // 상징 1: 정면 코랄 띠 간판 + 흰 가로 띠
    b.add("box", M, "#F2A99A", cx, 2.55, fz + 0.08, w + 0.16, 0.72, 0.32);
    b.add("box", M, K.PALETTE.white, cx, 2.55, fz + 0.14, w * 0.66, 0.26, 0.26);
    // 1층 입구 차양 · 계단 · 창 + 2층 창 띠 + 옆면 창
    b.add("box", M, "#F2A99A", cx + w * 0.08, 2.05, fz + 0.52, w * 0.36, 0.32, 1.08);
    b.add("box", M, "#E6DDD5", cx + w * 0.08, 0.16, fz + 0.48, w * 0.34, 0.32, 0.95);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.08, 1.15, fz - 0.04, w * 0.68, 1.5, 0.26);
    b.add("box", M, K.PALETTE.cream, cx, h - 0.72, fz - 0.06, w * 0.82, 0.92, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.72, fz - 0.02, w * 0.76, 0.72, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.72, cz, 0.26, 0.8, d * 0.5);
    // 상징 2: 앞 코랄 우체통 (기둥 · 원통 몸통 · 반구 뚜껑 · 투입구)
    const mx = cx - w * 0.32;
    const mz = fz + 0.75;
    b.add("cyl", M, "#8E84A4", mx, 0.35, mz, 0.32, 0.7, 0.32);
    b.add("cyl", M, "#F2A99A", mx, 1.05, mz, 0.78, 0.88, 0.78);
    b.add("dome", M, "#F2A99A", mx, 1.48, mz, 0.78, 0.38, 0.78);
    b.add("box", M, K.PALETTE.white, mx, 1.24, mz + 0.3, 0.42, 0.26, 0.26);
  },

  town_hanok(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 3.2;
    const fz = cz + d / 2;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 기단 · 따뜻한 흰 벽 (o.wall 무시) · 나무 기둥 4개 · 창호지 문
    b.add("box", M, "#D9D2CA", cx, 0.24, cz, w * 0.96, 0.48, d * 0.88);
    b.add("box", M, "#F7F1E8", cx, 0.48 + (h - 0.48) / 2, cz, w * 0.88, h - 0.48, d * 0.78);
    for (let i = 0; i < 4; i++) {
      const px = cx - w * 0.41 + i * (w * 0.273);
      b.add("cyl", M, K.PALETTE.woodDeep, px, 0.48 + (h - 0.48) / 2, cz + d * 0.38, 0.34, h - 0.42, 0.34);
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.65, cz + d * 0.38, w * 0.56, 1.65, 0.26);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#F2E9DC", cx, 1.65, cz + d * 0.41, w * 0.48, 1.4, 0.26);
    // 곡선 회청색 기와지붕 (#8E97A8, 양끝 들림 느낌)
    b.add("box", M, "#8E97A8", cx, h + 0.62, cz + d * 0.24, w + 0.85, 0.34, d * 0.62, 0, 0.36, 0);
    b.add("box", M, "#828B9C", cx, h + 0.62, cz - d * 0.24, w + 0.85, 0.34, d * 0.62, 0, -0.36, 0);
    b.add("box", M, "#788194", cx, h + 1.24, cz, w + 0.6, 0.38, 0.46);
    b.add("cone", M, "#8E97A8", cx - w * 0.52, h + 0.62, cz, 1.15, 0.62, d * 0.74, 0, 0, 0.28);
    b.add("cone", M, "#8E97A8", cx + w * 0.52, h + 0.62, cz, 1.15, 0.62, d * 0.74, 0, 0, -0.28);
    // 낮은 마당 돌담 + 기와 담장 지붕
    b.add("box", M, "#DDD4C8", cx - w * 0.3, 0.48, fz + 0.82, w * 0.34, 0.96, 0.36);
    b.add("box", M, "#8E97A8", cx - w * 0.3, 1.04, fz + 0.82, w * 0.38, 0.28, 0.44);
    b.add("box", M, "#DDD4C8", cx + w * 0.3, 0.48, fz + 0.82, w * 0.34, 0.96, 0.36);
    b.add("box", M, "#8E97A8", cx + w * 0.3, 1.04, fz + 0.82, w * 0.38, 0.28, 0.44);
  },

  // ── 16차: 새 이웃 건물 — 빵집·교회·약국·서점 (제미나이 결과, 2026-12-08) ──
  town_bakery(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.6;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 2층 빵집 몸체 · 처마 · 지붕 화덕 굴뚝과 김
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    b.add("cyl", M, "#D49B7E", cx - w * 0.26, h + 0.95, cz - d * 0.16, 0.85, 1.6, 0.85);
    b.add("cyl", M, K.PALETTE.cream, cx - w * 0.26, h + 1.8, cz - d * 0.16, 1.0, 0.26, 1.0);
    b.add("bush", P, K.PALETTE.white, cx - w * 0.22, h + 2.1, cz - d * 0.16, 0.85, 0.55, 0.85);
    // 1층 진열창 + 둥근 빵 3개 + 나무 문 + 갈색·크림 3칸 차양
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.12, 1.25, fz - 0.05, w * 0.56, 1.5, 0.26);
    const bunCols = ["#E6B57E", "#F2C98A", "#D9A16C"];
    for (let i = 0; i < 3; i++) {
      b.add("ball", P, bunCols[i], cx - w * 0.28 + i * (w * 0.16), 0.88, fz + 0.12, 0.54, 0.38, 0.42);
    }
    b.add("box", M, "#B58A68", cx + w * 0.31, 1.05, fz - 0.05, 1.25, 2.1, 0.26);
    for (let i = -1; i <= 1; i++) {
      b.add("box", P, i === 0 ? K.PALETTE.white : K.PALETTE.woodDeep, cx + i * (w * 0.28), 2.28, fz + 0.5, w * 0.28, 0.3, 1.05, 0, 0.2, 0);
    }
    // 상징: 정면 큰 바게트 빵 간판 (누운 pill + 칼집 2개) + 앞쪽 작은 입간판
    b.add("box", M, K.PALETTE.cream, cx - w * 0.06, 2.95, fz + 0.06, w * 0.64, 0.82, 0.26);
    b.add("pill", P, "#E2AE74", cx - w * 0.06, 2.95, fz + 0.2, 0.56, 2.2, 0.4, 0, 0, Math.PI / 2);
    b.add("box", M, "#FFF3CF", cx - w * 0.06 - 0.36, 2.95, fz + 0.3, 0.26, 0.44, 0.26, 0, 0, 0.45);
    b.add("box", M, "#FFF3CF", cx - w * 0.06 + 0.36, 2.95, fz + 0.3, 0.26, 0.44, 0.26, 0, 0, 0.45);
    b.add("box", M, K.PALETTE.woodDeep, cx + w * 0.34, 0.5, fz + 0.72, 0.64, 0.96, 0.36);
    // 2층 주거 창 띠 + 옆면 창
    b.add("box", M, K.PALETTE.cream, cx, h - 0.72, fz - 0.06, w * 0.76, 0.96, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.72, fz - 0.02, w * 0.7, 0.74, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.72, cz, 0.26, 0.82, d * 0.5);
  },

  town_church(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 5.0;
    const fz = cz + d / 2;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 단층 예배당 기단 · 따뜻한 흰 벽 · 연보라 회색 박공지붕
    b.add("box", M, "#E2DCD4", cx, 0.25, cz, w * 0.94, 0.5, d * 0.88);
    b.add("box", M, "#F7F2EA", cx, 0.5 + (h - 0.5) / 2, cz, w * 0.88, h - 0.5, d * 0.8);
    b.add("box", M, "#9E98B0", cx - w * 0.24, h + 0.72, cz, w * 0.58, 0.34, d * 0.88, 0, 0, 0.42);
    b.add("box", M, "#908AA3", cx + w * 0.24, h + 0.72, cz, w * 0.58, 0.34, d * 0.88, 0, 0, -0.42);
    b.add("box", M, "#827B96", cx, h + 1.54, cz, 0.46, 0.36, d * 0.9);
    // 상징: 정면 가운데 종탑 · 뾰족 지붕 · 금색 십자 (최대 높이 h + 6.3)
    const tz = fz - 1.5;
    b.add("box", M, "#F7F2EA", cx, (h + 2.8) / 2, tz, 3.2, h + 2.8, 3.0);
    b.add("box", M, "#E6DDD5", cx, h + 2.82, tz, 3.55, 0.34, 3.35);
    b.add("cone", M, "#9E98B0", cx, h + 4.25, tz, 3.2, 2.6, 3.2);
    b.add("box", M, "#E8BC5D", cx, h + 5.82, tz, 0.26, 0.96, 0.26);
    b.add("box", M, "#E8BC5D", cx, h + 5.95, tz, 0.72, 0.26, 0.26);
    // 종탑 정면 둥근 장미창 + 아치 입구 문 + 계단
    b.add("ring", M, "#E6DDD5", cx, h + 0.95, tz + 1.44, 1.58, 1.58, 0.32);
    b.add("disc", o.night ? G : M, o.night ? "#FFE3A8" : "#C9D8E8", cx, h + 0.95, tz + 1.44, 1.38, 0.28, 1.38, 0, Math.PI / 2, 0);
    b.add("arch", M, "#E6DDD5", cx, 2.25, tz + 1.48, 2.2, 1.15, 0.36);
    b.add("box", M, "#B58A68", cx, 1.35, tz + 1.44, 1.5, 2.2, 0.28);
    b.add("box", M, "#E2DCD4", cx, 0.22, fz + 0.45, 2.6, 0.44, 1.0);
    // 옆면 긴 아치 창 2개 + 앞마당 화단 2개
    const sx = cx + (o.side || 1) * (w * 0.44 - 0.04);
    for (let i = -1; i <= 1; i += 2) {
      const wz = cz + i * (d * 0.16);
      b.add("box", lit(i + 2) ? G : M, lit(i + 2) ? "#FFE3A8" : "#C9D8E8", sx, 2.35, wz, 0.26, 2.1, 1.15);
      b.add("arch", M, "#E6DDD5", sx, 3.35, wz, 1.3, 0.72, 0.3, Math.PI / 2, 0, 0);
    }
    b.add("bush", P, K.PALETTE.leaf, cx - w * 0.3, 0.55, fz + 0.55, 2.4, 0.85, 0.9);
    b.add("bush", P, K.PALETTE.leaf, cx + w * 0.3, 0.55, fz + 0.55, 2.4, 0.85, 0.9);
  },

  town_pharmacy(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 6.0;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const side = o.side || 1;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 3층 상가 몸체 · 평지붕 · 실외기
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    b.add("box", M, "#D9D2CA", cx - w * 0.24, h + 0.58, cz - d * 0.14, 1.5, 0.78, 0.95);
    // 1층 약국 민트 띠 · 넓은 유리창 · 자동문
    b.add("box", M, K.PALETTE.mint, cx, 2.55, fz + 0.06, w + 0.14, 0.72, 0.32);
    b.add("box", o.night ? G : M, o.night ? "#FFE9C2" : "#C9D8E8", cx - w * 0.06, 1.15, fz - 0.04, w * 0.76, 1.85, 0.26);
    b.add("box", M, "#84BA9F", cx + w * 0.32, 1.08, fz, 1.8, 2.05, 0.28);
    b.add("box", o.night ? G : M, o.night ? "#FFF3DA" : "#DFF3FB", cx + w * 0.32, 1.08, fz + 0.04, 1.25, 1.78, 0.26);
    // 상징: 모서리 돌출 약국 십자 간판 (밤에는 초록 십자만 발광)
    const px = cx + side * (w / 2 + 0.56);
    b.add("box", M, "#B8B0C2", cx + side * (w / 2 + 0.16), 3.35, fz + 0.12, 0.45, 0.28, 0.28);
    b.add("box", M, K.PALETTE.white, px, 3.35, fz + 0.12, 1.12, 1.12, 0.34);
    b.add("box", o.night ? G : M, o.night ? "#9EE6B8" : "#84BA9F", px, 3.35, fz + 0.12, 0.28, 0.78, 0.4);
    b.add("box", o.night ? G : M, o.night ? "#9EE6B8" : "#84BA9F", px, 3.35, fz + 0.12, 0.78, 0.28, 0.4);
    // 2·3층 사무실 창 띠 + 창턱 화분 띠
    for (let f = 0; f < 2; f++) {
      const wy = 3.55 + f * ((h - 3.6) * 0.52);
      b.add("box", lit(2 + f) ? G : M, lit(2 + f) ? "#FFE3A8" : "#C9D8E8", cx, wy, fz - 0.02, w * 0.8, 0.8, 0.26);
      b.add("box", M, K.PALETTE.cream, cx, wy - 0.5, fz + 0.08, w * 0.84, 0.26, 0.42);
      b.add("box", P, K.PALETTE.leaf, cx, wy - 0.32, fz + 0.16, w * 0.74, 0.28, 0.28);
    }
    // 옆면 창 2줄
    b.add("box", lit(4) ? G : M, lit(4) ? "#FFE3A8" : "#C9D8E8", cx + side * (w / 2 - 0.05), 3.55, cz, 0.26, 0.8, d * 0.5);
    b.add("box", lit(5) ? G : M, lit(5) ? "#FFE3A8" : "#C9D8E8", cx + side * (w / 2 - 0.05), h - 1.15, cz, 0.26, 0.8, d * 0.5);
  },

  town_bookstore(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.4;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 2층 서점 몸체 · 처마 · 청록 박공지붕
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    b.add("box", M, "#86B4B8", cx, h + 0.78, cz + d * 0.24, w + 0.5, 0.3, d * 0.58, 0, 0.35, 0);
    b.add("box", M, "#76A2A6", cx, h + 0.78, cz - d * 0.24, w + 0.5, 0.3, d * 0.58, 0, -0.35, 0);
    b.add("box", M, K.PALETTE.cream, cx, h + 1.38, cz, w + 0.6, 0.3, 0.42);
    // 1층 나무색 정면 · 진열창 · 나무 문 · 3칸 청록 차양
    b.add("box", M, "#D4AD8A", cx, 1.25, fz - 0.06, w * 0.96, 2.45, 0.28);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.12, 1.25, fz, w * 0.54, 1.45, 0.26);
    b.add("box", M, "#B58A68", cx + w * 0.31, 1.05, fz, 1.25, 2.1, 0.26);
    for (let i = -1; i <= 1; i++) {
      b.add("box", P, i === 0 ? K.PALETTE.white : "#86B4B8", cx + i * (w * 0.28), 2.3, fz + 0.5, w * 0.28, 0.3, 1.05, 0, 0.2, 0);
    }
    // 상징 1: 2층 정면 펼친 책 모양 간판 (책등 + V자로 벌린 책 페이지 2장)
    const bx = cx - w * 0.22;
    const by = h - 0.82;
    b.add("cyl", M, "#86B4B8", bx, by, fz + 0.14, 0.3, 1.05, 0.3);
    b.add("box", M, K.PALETTE.white, bx - 0.48, by, fz + 0.22, 0.96, 0.98, 0.26, 0.32, 0, 0);
    b.add("box", M, K.PALETTE.white, bx + 0.48, by, fz + 0.22, 0.96, 0.98, 0.26, -0.32, 0, 0);
    // 2층 창 띠 + 옆면 창
    b.add("box", M, K.PALETTE.cream, cx + w * 0.2, by, fz - 0.06, w * 0.42, 0.96, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.2, by, fz - 0.02, w * 0.36, 0.74, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), by, cz, 0.26, 0.82, d * 0.5);
    // 상징 2: 가게 앞 야외 책 수레 (나무 상자 + 3색 책 더미)
    b.add("box", M, K.PALETTE.woodDeep, cx - w * 0.22, 0.42, fz + 0.72, 2.0, 0.68, 0.72);
    const bkCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint];
    for (let i = 0; i < 3; i++) {
      b.add("box", P, bkCols[i], cx - w * 0.22 - 0.56 + i * 0.56, 0.9, fz + 0.72, 0.48, 0.4, 0.48, (i - 1) * 0.14);
    }
  },

  // ── 17차: 잠긴 구역 소품·길가 (12-08 같은 날 2층 놀이 시설 12차와 따로 진행해 번호를 17로 옮김) (게임 고정 소품 — drawFixture 로 그림) ──
  build_cover_desk(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const tarp = o.tarp || "#E6DDD3";
    if (M === "std") K.softShadow(b, cx, cz, w * 1.02, d * 0.96);
    // 덮개 아래로 살짝 보이는 원목 책상 다리와 상판
    b.add("box", M, K.PALETTE.woodDeep, cx - w * 0.41, 0.33, cz, 0.09, 0.66, d * 0.78);
    b.add("box", M, K.PALETTE.woodDeep, cx + w * 0.41, 0.33, cz, 0.09, 0.66, d * 0.78);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.7, cz, w * 0.9, 0.08, d * 0.84);
    // 구역 타프 색 덮개 천 (윗면 + 사방 드리워진 자락 + 묶음 끈)
    b.add("box", P, K.PALETTE.cream, cx, 0.77, cz, w * 0.96, 0.08, d * 0.9); // 윗면은 크림 천 — 타프 색이면 같은 색 구역 바닥에 묻힌다
    b.add("box", P, tarp, cx, 0.54, cz + d * 0.45, w * 0.96, 0.46, 0.045);
    b.add("box", P, tarp, cx, 0.55, cz - d * 0.45, w * 0.96, 0.44, 0.045);
    b.add("box", P, tarp, cx - w * 0.48, 0.55, cz, 0.045, 0.44, d * 0.9);
    b.add("box", P, tarp, cx + w * 0.48, 0.55, cz, 0.045, 0.44, d * 0.9);
    b.add("pill", P, K.PALETTE.white, cx, 0.81, cz - d * 0.16, 0.09, w * 0.82, 0.09, 0, 0, Math.PI / 2);
    b.add("box", P, K.PALETTE.cream, cx, 0.62, cz, w * 0.98, 0.035, d * 0.92);
    // 윗면 공사 소품: 말린 청사진 두루마리 + 노란 마스킹 테이프
    b.add("pill", M, K.PALETTE.sky, cx - w * 0.22, 0.84, cz + d * 0.14, 0.1, 0.44, 0.1, 0.3, 0, Math.PI / 2);
    b.add("ring", M, K.PALETTE.butter, cx + w * 0.24, 0.83, cz + d * 0.18, 0.17, 0.17, 0.22, 0, Math.PI / 2, 0);
  },

  build_ladder(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 0.82, 0.68);
    const tilt = -0.18;
    // 위로 살짝 모이며 뒤(-Z)로 기댄 사다리 기둥 + 바닥 고무 발 + 상단 벽 보호 캡
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.butter, cx + s * 0.27, 1.09, cz, 0.075, 2.18, 0.09, 0, tilt, s * 0.025);
      b.add("box", M, K.PALETTE.plum, cx + s * 0.3, 0.045, cz + 0.19, 0.1, 0.09, 0.12);
      b.add("dome", P, K.PALETTE.cream, cx + s * 0.24, 2.16, cz - 0.19, 0.1, 0.07, 0.1);
    }
    // 5단 발판 가로대 (기울기에 정확히 정렬)
    for (let r = 0; r < 5; r++) {
      const ry = 0.34 + r * 0.38;
      const rz = cz - (ry - 1.09) * 0.18;
      b.add("box", M, r % 2 === 0 ? K.PALETTE.woodWarm : K.PALETTE.cream, cx, ry, rz, 0.56 - r * 0.015, 0.055, 0.1, 0, tilt, 0);
    }
    // 3단 발판에 걸린 파스텔 페인트 통
    b.add("cyl", M, K.PALETTE.mint, cx + 0.22, 1.06, cz + 0.1, 0.2, 0.22, 0.2);
    b.add("disc", P, K.PALETTE.pink, cx + 0.22, 1.175, cz + 0.1, 0.17, 0.02, 0.17);
    b.add("band", M, K.PALETTE.plum, cx + 0.22, 1.18, cz + 0.1, 0.2, 0.18, 0.14);
  },

  build_sawhorse(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 1.84, 0.72);
    // 상단 작업 보 + 위로 모이는 A형 다리 4개 + 측면·중앙 보강대
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.72, cz, 1.74, 0.1, 0.24);
    for (let sx = -1; sx <= 1; sx += 2) {
      const dx = sx * 0.66;
      for (let sz = -1; sz <= 1; sz += 2) {
        const dz = sz * 0.16;
        b.add("box", M, K.PALETTE.woodDeep, cx + dx, 0.36, cz + dz, 0.08, 0.74, 0.08, 0, -dz * 1.35, 0);
      }
      b.add("box", M, "#B58A68", cx + dx, 0.28, cz, 0.06, 0.06, 0.42);
    }
    b.add("pill", M, "#B58A68", cx, 0.26, cz, 0.055, 1.32, 0.055, 0, 0, Math.PI / 2);
    // 작업 중인 목재 판자 + 손톱 + 줄자 + 톱밥 뭉치
    b.add("box", M, K.PALETTE.cream, cx - 0.1, 0.8, cz + 0.02, 1.28, 0.045, 0.26, 0.06);
    b.add("box", M, "#C8D4E0", cx + 0.46, 0.805, cz, 0.42, 0.015, 0.12, -0.22);
    b.add("box", M, "#E89268", cx + 0.68, 0.815, cz + 0.05, 0.12, 0.035, 0.14, -0.22);
    b.add("disc", M, K.PALETTE.butter, cx - 0.56, 0.84, cz - 0.04, 0.12, 0.045, 0.12);
    b.add("bush", P, K.PALETTE.woodWarm, cx - 0.22, 0.835, cz + 0.08, 0.12, 0.06, 0.12);
    b.add("bush", P, K.PALETTE.woodWarm, cx + 0.15, 0.04, cz + 0.16, 0.16, 0.07, 0.16);
  },

  build_pcbox(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const deck = o.deck || K.PALETTE.butter;
    if (M === "std") K.softShadow(b, cx, cz, 1.72, 0.84);
    // 나무 팔레트 받침
    b.add("box", M, "#B58A68", cx, 0.045, cz, 1.64, 0.09, 0.72);
    // 1단 좌측 크라프트 PC 박스 + 구역 포장 띠 + 송장
    b.add("box", M, "#E8D3B6", cx - 0.4, 0.39, cz - 0.03, 0.74, 0.6, 0.58, 0.06);
    b.add("box", M, deck, cx - 0.4, 0.39, cz - 0.03, 0.76, 0.1, 0.6, 0.06);
    b.add("box", P, K.PALETTE.white, cx - 0.32, 0.46, cz + 0.265, 0.22, 0.16, 0.02, 0.06);
    // 1단 우측 크라프트 PC 박스 + 세로 포장 띠 + 송장
    b.add("box", M, "#DFC4A2", cx + 0.4, 0.39, cz + 0.02, 0.74, 0.6, 0.58, -0.08);
    b.add("box", M, deck, cx + 0.4, 0.39, cz + 0.02, 0.12, 0.62, 0.6, -0.08);
    b.add("box", P, K.PALETTE.white, cx + 0.52, 0.46, cz + 0.315, 0.2, 0.16, 0.02, -0.08);
    // 2단 상단 크림 PC 본체 박스 + 띠 + 테이프 + 별 마크
    b.add("box", M, K.PALETTE.cream, cx + 0.16, 0.96, cz, 0.76, 0.54, 0.56, 0.14);
    b.add("box", M, deck, cx + 0.16, 0.96, cz, 0.78, 0.12, 0.58, 0.14);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.16, 1.235, cz, 0.76, 0.015, 0.1, 0.14);
    b.add("star", P, deck, cx + 0.2, 0.96, cz + 0.29, 0.2, 0.2, 0.03, 0.14);
    // 2단 좌측 주변기기 박스 + 포장 완충재 롤
    b.add("box", M, K.PALETTE.sky, cx - 0.44, 0.79, cz, 0.54, 0.2, 0.38, -0.15);
    b.add("box", M, K.PALETTE.white, cx - 0.44, 0.79, cz, 0.56, 0.05, 0.4, -0.15);
    b.add("pill", P, K.PALETTE.white, cx - 0.44, 0.95, cz, 0.13, 0.38, 0.13, 0.2, 0, Math.PI / 2);
  },

  street_tree(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const bush = o.hi ? "bushHi" : "bush";
    const seed = o.seed || 0;
    // 계절 색 (o.season, 없으면 여름). 모양·조각 수는 그대로, 색만 — 제미나이 outdoor-season-round-1 색
    const T = streetTreeColors(o.season, seed, K);
    if (M === "std") K.softShadow(b, cx, cz, 2.3, 2.3, 0.015);
    // 보호석/흙 둔덕 + 뿌리 + 줄기 + 옆가지 + 4덩이 다층 수관 (총 8개)
    // 먼 나무(약 55그루)는 흙 둔덕·옆가지·작은 수관 두 덩이를 빼서 가볍게
    if (o.hi) b.add("disc", M, T.soil, cx, 0.025, cz, 1.34, 0.05, 1.34);
    b.add("cone", M, "#B08668", cx, 0.24, cz, 0.52, 0.46, 0.52);
    b.add("cyl", M, T.trunk, cx, 1.0, cz, 0.28, 1.85, 0.28);
    if (o.hi) b.add("pill", M, "#B58A68", cx + 0.26, 1.62, cz - 0.08, 0.14, 0.72, 0.14, seed * 0.5, 0, -0.55);
    b.add(bush, P, T.c[0], cx, 2.15, cz, 2.05, 1.55, 2.05, seed);
    b.add(bush, P, T.c[1], cx + 0.42, 2.55, cz + 0.24, 1.38, 1.12, 1.38, seed * 1.7);
    // 먼 나무는 큰 두 덩이만, 가까운 나무의 작은 두 덩이는 매끈판(bushHi) 대신 보통 bush
    // (12-09 성능 점검: 4덩이 × 매끈판으로 삼각형이 가로수에서만 약 4만 늘었다)
    if (!o.hi) return;
    b.add("bush", P, T.c[2], cx - 0.42, 2.48, cz - 0.22, 1.3, 1.05, 1.3, seed * 2.3);
    b.add("bush", P, T.c[3], cx + 0.06, 2.98, cz - 0.05, 1.12, 0.86, 1.12, seed * 3.1);
  },

  street_lamp(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 0.9, 0.015);
    // 2단 받침 + 기둥 + 브라스 링 + 등갓 받침 + 전구 + 파스텔 갓 + 피니얼 (총 8개)
    b.add("cyl6", M, "#6E6484", cx, 0.16, cz, 0.48, 0.32, 0.48);
    b.add("cone", M, "#8E84A4", cx, 0.46, cz, 0.38, 0.34, 0.38);
    b.add("cyl", M, "#7E7494", cx, 1.62, cz, 0.13, 2.52, 0.13);
    b.add("ring", M, "#E8BC5D", cx, 2.56, cz, 0.24, 0.24, 0.22, 0, Math.PI / 2, 0);
    b.add("cone", M, "#6E6484", cx, 2.86, cz, 0.38, 0.18, 0.38, 0, Math.PI, 0);
    b.add("ball", o.night ? G : P, o.night ? "#FFE7B0" : "#FFF8E8", cx, 3.12, cz, 0.48, 0.46, 0.48);
    b.add("cone", M, K.PALETTE.lavender, cx, 3.42, cz, 0.62, 0.24, 0.62);
    b.add("ball", M, "#E8BC5D", cx, 3.56, cz, 0.12, 0.12, 0.12);
  },

  // ── 크리스마스 한정 데코 5종 (제미나이 12-09, 클로드 통합 · tycoon-xmas.mjs 가 영업 마감마다 하나씩 준다) ──
  // 1. 크리스마스 트리 (2x2, 높이 ~2.4)
  xmas_tree(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    const pal = K.PALETTE;
    // 나무 화분 받침 + 테두리 + 기둥
    b.add("cyl", M, pal.woodDeep, cx, 0.18, cz, 0.68, 0.36, 0.68);
    b.add("ring", M, pal.woodWarm, cx, 0.35, cz, 0.74, 0.74, 0.5, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#8C6348", cx, 0.48, cz, 0.26, 0.32, 0.26);
    // 4단 상록수 원뿔 (아래일수록 차분한 진초록 → 위는 파스텔 초록)
    b.add("cone", P, "#5F9978", cx, 0.78, cz, 1.56, 0.76, 1.56);
    b.add("cone", P, "#6FAE88", cx, 1.18, cz, 1.28, 0.7, 1.28);
    b.add("cone", P, "#7FC098", cx, 1.56, cz, 0.98, 0.62, 0.98);
    b.add("cone", P, "#94CEAA", cx, 1.88, cz, 0.64, 0.5, 0.64);
    // 꼭대기 큰 금별
    b.add("star", G, pal.butter, cx, 2.24, cz, 0.34, 0.34, 0.14);
    // 단별 파스텔 오너먼트 공 12개
    const ornCols = ["#ED8E96", pal.butter, pal.sky, pal.lavender];
    const tiers = [
      { y: 0.62, r: 0.62, n: 5, a0: 0.3 },
      { y: 1.04, r: 0.5, n: 4, a0: 0.7 },
      { y: 1.44, r: 0.36, n: 3, a0: 0.2 },
    ];
    let oi = 0;
    for (const t of tiers) {
      for (let i = 0; i < t.n; i++) {
        const a = t.a0 + (i / t.n) * Math.PI * 2;
        b.add("ball", P, ornCols[oi % ornCols.length], cx + Math.cos(a) * t.r, t.y, cz + Math.sin(a) * t.r, 0.15, 0.15, 0.15);
        oi++;
      }
    }
    // 나선으로 감은 따뜻한 전구 8알
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      const a = 0.6 + f * Math.PI * 3.1;
      const r = 0.68 - f * 0.44;
      const ly = 0.55 + f * 1.32;
      b.add("ball", G, i % 2 === 0 ? pal.butter : pal.pink, cx + Math.cos(a) * r, ly, cz + Math.sin(a) * r, 0.09, 0.09, 0.09);
    }
    // 발치 선물상자 2개
    K.boxAt(b, "#ED8E96", cx - 0.54, cz + 0.52, 0.36, 0.28, 0.32, 0, 0.2, null, M);
    K.boxAt(b, pal.cream, cx - 0.54, cz + 0.52, 0.38, 0.29, 0.07, 0, 0.2, null, P);
    K.boxAt(b, pal.cream, cx - 0.54, cz + 0.52, 0.07, 0.29, 0.34, 0, 0.2, null, P);
    K.boxAt(b, pal.mint, cx + 0.52, cz + 0.48, 0.3, 0.24, 0.3, 0, -0.3, null, M);
    K.boxAt(b, pal.butter, cx + 0.52, cz + 0.48, 0.32, 0.25, 0.06, 0, -0.3, null, P);
    K.boxAt(b, pal.butter, cx + 0.52, cz + 0.48, 0.06, 0.25, 0.32, 0, -0.3, null, P);
  },

  // 2. 전구 아치 (2x1, 높이 ~2.05)
  xmas_garland_arch(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    const pal = K.PALETTE;
    // 양쪽 나무 화분 받침 + 상록 잎 기둥
    for (const s of [-1, 1]) {
      const px = cx + s * 0.72;
      K.boxAt(b, pal.woodDeep, px, cz, 0.38, 0.28, 0.38, 0, 0, null, M);
      K.boxAt(b, pal.woodWarm, px, cz, 0.42, 0.06, 0.42, 0.28, 0, null, M);
      b.add("pill", P, "#6FAE88", px, 0.86, cz, 0.34, 1.15, 0.34);
      b.add("bush", P, "#5F9978", px, 0.52, cz + 0.04, 0.34, 0.3, 0.32);
      b.add("bush", P, "#8FC99E", px, 0.88, cz + 0.04, 0.32, 0.3, 0.3);
      b.add("bush", P, "#6FAE88", px, 1.24, cz + 0.04, 0.34, 0.3, 0.32);
    }
    // 상단 상록 아치 + 양쪽 잎 보강
    b.add("arch", P, "#6FAE88", cx, 1.28, cz, 1.44, 1.32, 0.95);
    for (const s of [-1, 1]) {
      b.add("bush", P, "#8FC99E", cx + s * 0.56, 1.66, cz + 0.04, 0.34, 0.28, 0.32);
    }
    // 아치를 따라 반짝이는 파스텔 전구 9알
    const bulbCols = [pal.butter, "#ED8E96", pal.mint];
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.12 + (i / 8) * 0.76);
      b.add("ball", G, bulbCols[i % 3], cx + Math.cos(a) * 0.72, 1.28 + Math.sin(a) * 0.66, cz + 0.14, 0.1, 0.1, 0.1);
    }
    // 꼭대기 가운데 큰 코랄 리본
    b.add("ball", P, "#E2706F", cx, 1.96, cz + 0.14, 0.16, 0.16, 0.14);
    for (const s of [-1, 1]) {
      b.add("earCat", P, "#ED8E96", cx + s * 0.16, 1.98, cz + 0.13, 0.24, 0.24, 0.12, 0, 0, -s * 1.35);
      b.add("pill", P, "#E2706F", cx + s * 0.1, 1.78, cz + 0.13, 0.1, 0.24, 0.08, 0, 0, s * 0.35);
    }
  },

  // 3. 리스 이젤 (1x1, 높이 ~1.5)
  xmas_wreath_stand(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    const pal = K.PALETTE;
    // 삼각 나무 이젤 (앞다리 2 + 뒷다리 1 + 받침 선반 + 꼭대기 캡)
    for (const s of [-1, 1]) {
      b.add("pill", M, pal.woodDeep, cx + s * 0.22, 0.72, cz + 0.08, 0.1, 1.42, 0.1, 0, -0.1, s * 0.16);
    }
    b.add("pill", M, pal.woodDeep, cx, 0.66, cz - 0.18, 0.1, 1.32, 0.1, 0, 0.34, 0);
    K.boxAt(b, pal.woodWarm, cx, cz + 0.12, 0.62, 0.07, 0.12, 0.58, 0, null, M);
    b.add("ball", M, pal.woodWarm, cx, 1.45, cz + 0.01, 0.12, 0.12, 0.12);
    // 앞(+Z)을 향한 풍성한 상록 리스 + 잎 10덩어리 + 열매 6알 + 솔방울 2개
    b.add("ring", P, "#5F9978", cx, 1.0, cz + 0.12, 0.68, 0.68, 0.75);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      b.add("bush", P, i % 2 === 0 ? "#6FAE88" : "#8FC99E", cx + Math.cos(a) * 0.33, 1.0 + Math.sin(a) * 0.33, cz + 0.14, 0.21, 0.21, 0.18);
    }
    for (let i = 0; i < 6; i++) {
      const a = 0.35 + (i / 6) * Math.PI * 2;
      b.add("ball", P, "#E2706F", cx + Math.cos(a) * 0.33, 1.0 + Math.sin(a) * 0.33, cz + 0.22, 0.085, 0.085, 0.085);
    }
    for (const s of [-1, 1]) {
      b.add("cone", M, "#8C6348", cx + s * 0.26, 0.84, cz + 0.2, 0.12, 0.16, 0.12, 0, 0.3, -s * 0.4);
    }
    // 리스 아래쪽 큰 코랄 리본 (매듭 + 고리 2 + 늘어진 끝 2)
    b.add("ball", P, "#E2706F", cx, 0.66, cz + 0.22, 0.13, 0.12, 0.11);
    for (const s of [-1, 1]) {
      b.add("earCat", P, "#ED8E96", cx + s * 0.13, 0.67, cz + 0.21, 0.2, 0.2, 0.1, 0, 0, -s * 1.35);
      b.add("pill", P, "#E2706F", cx + s * 0.08, 0.5, cz + 0.21, 0.09, 0.22, 0.08, 0, 0, s * 0.32);
    }
  },

  // 4. 선물 더미 (1x1, 높이 ~0.84)
  xmas_gift_pile(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    const pal = K.PALETTE;
    const addGift = (x, z, y0, bw, bh, bd, ry, boxCol, ribCol, hasBow) => {
      K.boxAt(b, boxCol, x, z, bw, bh, bd, y0, ry, null, M);
      K.boxAt(b, ribCol, x, z, bw + 0.02, bh + 0.015, 0.065, y0, ry, null, P);
      K.boxAt(b, ribCol, x, z, 0.065, bh + 0.015, bd + 0.02, y0, ry, null, P);
      if (hasBow) {
        const ty = y0 + bh + 0.04;
        b.add("ball", P, ribCol, x, ty, z, 0.09, 0.08, 0.09);
        b.add("earCat", P, ribCol, x - 0.07, ty + 0.02, z, 0.13, 0.13, 0.08, ry, 0, 1.25);
        b.add("earCat", P, ribCol, x + 0.07, ty + 0.02, z, 0.13, 0.13, 0.08, ry, 0, -1.25);
      }
    };
    // 바닥 3상자 (코랄 대형 + 민트 중형 + 하늘 소형)
    addGift(cx - 0.12, cz - 0.1, 0, 0.48, 0.34, 0.44, 0.15, "#ED8E96", pal.cream, false);
    addGift(cx + 0.19, cz + 0.14, 0, 0.36, 0.28, 0.34, -0.28, pal.mint, pal.butter, true);
    addGift(cx - 0.22, cz + 0.22, 0, 0.28, 0.22, 0.28, 0.35, pal.sky, "#ED8E96", true);
    // 2단 버터 상자 (살짝 열린 뚜껑 + 크림 속지 뭉치)
    addGift(cx - 0.1, cz - 0.08, 0.34, 0.34, 0.24, 0.32, -0.22, pal.butter, "#ED8E96", false);
    b.add("box", M, "#E8BC5D", cx - 0.14, 0.62, cz - 0.14, 0.36, 0.06, 0.34, -0.22, -0.32, 0.12);
    b.add("bush", P, pal.cream, cx - 0.08, 0.6, cz - 0.06, 0.22, 0.16, 0.22);
    // 꼭대기 라벤더 상자
    addGift(cx + 0.1, cz - 0.04, 0.58, 0.22, 0.18, 0.22, 0.4, pal.lavender, pal.cream, true);
  },

  // 5. 눈사람 장식 (1x1, 높이 ~1.32)
  xmas_snowman(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    const pal = K.PALETTE;
    // 발치 눈 더미 (하얀 + 하늘빛 그림자 눈)
    b.add("bush", P, pal.white, cx, 0.09, cz, 0.82, 0.2, 0.78);
    b.add("bush", P, "#DCEEF8", cx - 0.22, 0.08, cz + 0.18, 0.36, 0.16, 0.34);
    b.add("bush", P, "#DCEEF8", cx + 0.24, 0.08, cz - 0.12, 0.34, 0.15, 0.32);
    // 2단 눈덩이 몸통·머리 + 자두색 단추 2개
    b.add("ball", P, pal.white, cx, 0.38, cz, 0.62, 0.54, 0.62);
    b.add("ball", P, pal.white, cx, 0.82, cz, 0.44, 0.4, 0.44);
    b.add("ball", M, pal.plum, cx, 0.46, cz + 0.29, 0.08, 0.08, 0.07);
    b.add("ball", M, pal.plum, cx, 0.32, cz + 0.3, 0.08, 0.08, 0.07);
    // 코랄·민트 줄무늬 목도리 + 늘어진 끝
    b.add("ring", P, "#E2706F", cx, 0.63, cz, 0.46, 0.46, 0.6, 0, Math.PI / 2, 0);
    b.add("ring", P, pal.mint, cx, 0.635, cz, 0.48, 0.48, 0.2, 0, Math.PI / 2, 0);
    b.add("pill", P, "#E2706F", cx + 0.14, 0.49, cz + 0.28, 0.12, 0.26, 0.09, 0.3, -0.2, 0.15);
    // 당근 코 + 자두색 눈 2개 + 웃는 입 점 4개
    b.add("cone", P, "#F09458", cx, 0.81, cz + 0.28, 0.09, 0.22, 0.09, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]) {
      b.add("ball", M, pal.plum, cx + s * 0.09, 0.88, cz + 0.2, 0.06, 0.06, 0.05);
    }
    b.add("ball", M, pal.plum, cx - 0.09, 0.76, cz + 0.2, 0.045, 0.045, 0.04);
    b.add("ball", M, pal.plum, cx - 0.035, 0.735, cz + 0.21, 0.045, 0.045, 0.04);
    b.add("ball", M, pal.plum, cx + 0.035, 0.735, cz + 0.21, 0.045, 0.045, 0.04);
    b.add("ball", M, pal.plum, cx + 0.09, 0.76, cz + 0.2, 0.045, 0.045, 0.04);
    // 자두색 실크햇 + 코랄 띠 + 호랑가시 잎
    b.add("disc", P, pal.plum, cx, 1.01, cz, 0.44, 0.05, 0.44, 0, 0, -0.08);
    b.add("cyl", P, pal.plum, cx + 0.015, 1.17, cz, 0.28, 0.3, 0.28, 0, 0, -0.08);
    b.add("cyl", P, "#E2706F", cx + 0.006, 1.06, cz, 0.295, 0.07, 0.295, 0, 0, -0.08);
    b.add("earCat", P, "#6FAE88", cx + 0.14, 1.08, cz + 0.12, 0.1, 0.12, 0.06, 0.3, 0, -0.8);
    // 위로 뻗은 양옆 나뭇가지 팔
    for (const s of [-1, 1]) {
      b.add("pill", M, "#8C6348", cx + s * 0.33, 0.56, cz, 0.07, 0.38, 0.07, 0, 0, -s * 0.95);
      b.add("pill", M, "#8C6348", cx + s * 0.39, 0.68, cz, 0.05, 0.14, 0.05, 0, 0, -s * 0.35);
    }
  },

  // 19차(12-14) 시상식 트로피 3종 (의뢰서 docs/gemini/furniture-round-19-awards.md, 원본 furniture-round-19-awards-answer.js). 카탈로그는 tycoon-awards.mjs AWARD_FURNITURE
  award_gold(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, pink, butter, leaf } = K.PALETTE;
    const body = "#F4D27A";
    const trim = "#DDB255";
    const hi = "#FBE7A8";

    if (M === "std") K.softShadow(b, cx, cz, 0.82, 0.82);

    // 3단 원목 받침대 + 앞면 이름판 띠
    b.add("box", M, woodDeep, cx, 0.08, cz, 0.74, 0.16, 0.74);
    b.add("box", M, woodWarm, cx, 0.24, cz, 0.6, 0.16, 0.6);
    b.add("box", M, woodDeep, cx, 0.36, cz, 0.46, 0.08, 0.46);
    b.add("disc", M, woodWarm, cx, 0.415, cz, 0.4, 0.03, 0.4);
    b.add("box", M, trim, cx, 0.24, cz + 0.31, 0.34, 0.09, 0.025);
    b.add("box", M, cream, cx, 0.24, cz + 0.325, 0.28, 0.055, 0.015);

    // 컵 받침과 기둥
    b.add("dome", M, trim, cx, 0.43, cz, 0.3, 0.08, 0.3);
    b.add("cyl", M, body, cx, 0.56, cz, 0.12, 0.16, 0.12);
    b.add("disc", M, hi, cx, 0.63, cz, 0.2, 0.04, 0.2);

    // 둥근 컵 몸통 + 윗테두리 + 안쪽 음영
    b.add("ball", M, body, cx, 0.8, cz, 0.44, 0.34, 0.44);
    b.add("cyl", M, body, cx, 0.92, cz, 0.44, 0.24, 0.44);
    b.add("ring", M, hi, cx, 1.04, cz, 0.46, 0.46, 0.46, 0, Math.PI / 2, 0);
    b.add("disc", M, trim, cx, 1.02, cz, 0.38, 0.03, 0.38);

    // 양쪽 둥근 손잡이
    b.add("ring", M, trim, cx - 0.25, 0.88, cz, 0.22, 0.26, 0.18);
    b.add("ring", M, trim, cx + 0.25, 0.88, cz, 0.22, 0.26, 0.18);

    // 컵 몸통 분홍 리본 띠 + 앞 매듭
    b.add("cyl", P, pink, cx, 0.86, cz, 0.46, 0.075, 0.46);
    b.add("ball", P, pink, cx, 0.86, cz + 0.24, 0.09, 0.08, 0.07);
    b.add("box", P, pink, cx - 0.04, 0.78, cz + 0.24, 0.045, 0.11, 0.02, 0, 0, -0.25);
    b.add("box", P, pink, cx + 0.04, 0.78, cz + 0.24, 0.045, 0.11, 0.02, 0, 0, 0.25);

    // 컵 위 통통한 별 장식
    b.add("cyl", M, trim, cx, 1.07, cz, 0.1, 0.08, 0.1);
    b.add("star", M, hi, cx, 1.24, cz, 0.34, 0.34, 0.14);
    b.add("ball", P, pink, cx, 1.23, cz + 0.06, 0.08, 0.08, 0.06);

    // 받침대 모서리 작은 꽃 소품
    b.add("disc", P, leaf, cx + 0.26, 0.175, cz + 0.24, 0.16, 0.025, 0.11, 0.5, 0, 0);
    b.add("bush", P, pink, cx + 0.25, 0.22, cz + 0.25, 0.13, 0.09, 0.13);
    b.add("ball", P, butter, cx + 0.25, 0.255, cz + 0.25, 0.06, 0.045, 0.06);
  },

  award_silver(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, mint, white } = K.PALETTE;
    const body = "#DCDCE8";
    const trim = "#B9BACB";
    const hi = "#F1F0F6";

    if (M === "std") K.softShadow(b, cx, cz, 0.74, 0.74);

    // 2단 원목 받침대 + 앞면 이름판 띠
    b.add("box", M, woodDeep, cx, 0.075, cz, 0.66, 0.15, 0.66);
    b.add("box", M, woodWarm, cx, 0.225, cz, 0.52, 0.15, 0.52);
    b.add("disc", M, woodDeep, cx, 0.31, cz, 0.36, 0.025, 0.36);
    b.add("box", M, trim, cx, 0.225, cz + 0.268, 0.28, 0.08, 0.02);
    b.add("box", M, cream, cx, 0.225, cz + 0.28, 0.23, 0.05, 0.015);

    // 손잡이 없는 날씬한 컵
    b.add("dome", M, trim, cx, 0.32, cz, 0.28, 0.08, 0.28);
    b.add("cyl", M, body, cx, 0.49, cz, 0.09, 0.22, 0.09);
    b.add("disc", M, hi, cx, 0.52, cz, 0.15, 0.035, 0.15);
    b.add("cone", M, body, cx, 0.67, cz, 0.32, 0.22, 0.32, 0, Math.PI, 0);
    b.add("cyl", M, body, cx, 0.84, cz, 0.32, 0.24, 0.32);
    b.add("ring", M, hi, cx, 0.96, cz, 0.34, 0.34, 0.34, 0, Math.PI / 2, 0);
    b.add("disc", M, trim, cx, 0.945, cz, 0.28, 0.025, 0.28);

    // 민트 리본 띠 + 작은 나비 매듭
    b.add("cyl", P, mint, cx, 0.78, cz, 0.34, 0.06, 0.34);
    b.add("pill", P, mint, cx - 0.055, 0.78, cz + 0.175, 0.08, 0.09, 0.06, 0, 0, 1.2);
    b.add("pill", P, mint, cx + 0.055, 0.78, cz + 0.175, 0.08, 0.09, 0.06, 0, 0, -1.2);
    b.add("ball", P, white, cx, 0.78, cz + 0.185, 0.055, 0.055, 0.055);

    // 컵 위 하트 장식
    b.add("cyl", M, trim, cx, 0.99, cz, 0.08, 0.07, 0.08);
    b.add("heart", M, hi, cx, 1.13, cz, 0.26, 0.25, 0.12);
    b.add("heart", P, mint, cx, 1.13, cz + 0.045, 0.14, 0.135, 0.06);

    // 받침대 모서리 작은 민트 배지 소품
    b.add("disc", P, mint, cx - 0.21, 0.165, cz + 0.21, 0.12, 0.03, 0.12);
    b.add("ball", M, hi, cx - 0.21, 0.19, cz + 0.21, 0.06, 0.04, 0.06);
  },

  award_bronze(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, lavender, white } = K.PALETTE;
    const body = "#E8B48C";
    const trim = "#C98A5E";
    const hi = "#F5D3B8";

    if (M === "std") K.softShadow(b, cx, cz, 0.74, 0.64);

    // 낮은 2단 원목 받침대 + 앞면 이름판 띠
    b.add("box", M, woodDeep, cx, 0.055, cz, 0.68, 0.11, 0.56);
    b.add("box", M, woodWarm, cx, 0.16, cz, 0.56, 0.1, 0.44);
    b.add("box", M, trim, cx, 0.16, cz + 0.228, 0.26, 0.065, 0.02);
    b.add("box", M, cream, cx, 0.16, cz + 0.24, 0.21, 0.04, 0.015);

    // 상패 거치대 + 뒷받침
    b.add("box", M, woodDeep, cx, 0.245, cz, 0.32, 0.07, 0.18);
    b.add("box", M, woodDeep, cx, 0.42, cz - 0.12, 0.14, 0.38, 0.06, 0, 0.35, 0);

    // 세워 둔 둥근 방패 모양 상패 + 테두리 + 윗장식
    b.add("disc", M, woodWarm, cx, 0.65, cz - 0.025, 0.7, 0.07, 0.72, 0, Math.PI / 2, 0);
    b.add("disc", M, body, cx, 0.65, cz + 0.015, 0.62, 0.05, 0.64, 0, Math.PI / 2, 0);
    b.add("ring", M, trim, cx, 0.65, cz + 0.03, 0.66, 0.68, 0.55);
    b.add("dome", M, hi, cx, 0.99, cz + 0.01, 0.2, 0.1, 0.12);

    // 가운데 동그란 메달 무늬 + 상하 구슬 장식
    b.add("ring", M, hi, cx, 0.66, cz + 0.055, 0.34, 0.34, 0.32);
    b.add("disc", M, trim, cx, 0.66, cz + 0.048, 0.28, 0.03, 0.28, 0, Math.PI / 2, 0);
    b.add("dome", M, hi, cx, 0.66, cz + 0.058, 0.14, 0.05, 0.14, 0, Math.PI / 2, 0);
    b.add("ball", M, hi, cx, 0.89, cz + 0.045, 0.06, 0.06, 0.05);
    b.add("ball", M, hi, cx, 0.43, cz + 0.045, 0.06, 0.06, 0.05);

    // 상패 아래 라벤더 리본 매듭
    b.add("pill", P, lavender, cx - 0.07, 0.34, cz + 0.065, 0.08, 0.12, 0.06, 0, 0, 1.15);
    b.add("pill", P, lavender, cx + 0.07, 0.34, cz + 0.065, 0.08, 0.12, 0.06, 0, 0, -1.15);
    b.add("ball", P, white, cx, 0.34, cz + 0.08, 0.065, 0.065, 0.06);
    b.add("box", P, lavender, cx - 0.05, 0.25, cz + 0.075, 0.045, 0.12, 0.02, 0, 0, -0.25);
    b.add("box", P, lavender, cx + 0.05, 0.25, cz + 0.075, 0.045, 0.12, 0.02, 0, 0, 0.25);
  },

  // 20차 (제미나이 12-14, 의뢰서 docs/gemini/furniture-round-20-story-event.md): 서아 이야기 남는 결말 선물 + 패치 러시 날 빌려 온 쿨링팬

  story_seoa_booth(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream } = K.PALETTE;
    const lav = "#A993D1";
    const plum = "#5B4E6B";
    const pink = "#F296A6";

    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.72);

    // 2단 방송 책상 (자두색 밑단 + 연보라 몸통 + 크림 상판 + 분홍 장패드)
    b.add("box", M, plum, cx, 0.04, cz - 0.04, 0.82, 0.08, 0.62);
    b.add("box", M, lav, cx, 0.27, cz - 0.04, 0.78, 0.38, 0.56);
    b.add("box", M, cream, cx, 0.49, cz - 0.04, 0.86, 0.06, 0.66);
    b.add("box", P, pink, cx - 0.02, 0.528, cz + 0.04, 0.5, 0.016, 0.34);

    // 책상 앞면 방송 램프 (글자 없이 둥근 분홍 불빛 + 크림 띠)
    b.add("box", M, plum, cx, 0.28, cz + 0.25, 0.32, 0.14, 0.04);
    b.add("disc", G, pink, cx - 0.075, 0.28, cz + 0.275, 0.085, 0.02, 0.085, 0, Math.PI / 2, 0);
    b.add("box", M, cream, cx + 0.055, 0.28, cz + 0.274, 0.12, 0.045, 0.015);

    // 모니터 + 하늘색 화면 + 윗면 고양이 귀 장식
    b.add("disc", M, plum, cx + 0.02, 0.535, cz - 0.22, 0.22, 0.03, 0.18);
    b.add("cyl", M, plum, cx + 0.02, 0.64, cz - 0.24, 0.05, 0.2, 0.05);
    b.add("box", M, plum, cx + 0.02, 0.86, cz - 0.22, 0.48, 0.32, 0.06);
    b.add("box", G, "#C8EAF7", cx + 0.02, 0.86, cz - 0.185, 0.42, 0.26, 0.02);
    b.add("cone", M, pink, cx - 0.14, 1.06, cz - 0.22, 0.11, 0.11, 0.06, 0, 0, 0.18);
    b.add("cone", M, pink, cx + 0.18, 1.06, cz - 0.22, 0.11, 0.11, 0.06, 0, 0, -0.18);

    // 뒤쪽 링 조명 (스탠드 + 어두운 테두리 + 빛나는 링)
    b.add("disc", M, plum, cx - 0.3, 0.535, cz - 0.24, 0.16, 0.03, 0.16);
    b.add("cyl", M, plum, cx - 0.3, 0.88, cz - 0.24, 0.04, 0.68, 0.04);
    b.add("ring", M, plum, cx - 0.3, 1.32, cz - 0.24, 0.34, 0.34, 0.55, 0.35, 0, 0);
    b.add("ring", G, "#FFE7B0", cx - 0.3, 1.32, cz - 0.225, 0.3, 0.3, 0.45, 0.35, 0, 0);

    // 앞쪽 스탠드 마이크 + 동그란 팝 필터
    b.add("disc", M, plum, cx + 0.26, 0.535, cz + 0.08, 0.16, 0.03, 0.16);
    b.add("cyl", M, plum, cx + 0.26, 0.67, cz + 0.08, 0.035, 0.24, 0.035);
    b.add("pill", P, pink, cx + 0.26, 0.83, cz + 0.08, 0.12, 0.18, 0.12);
    b.add("cyl", M, plum, cx + 0.23, 0.77, cz + 0.13, 0.02, 0.12, 0.02, 0, 0.6, 0.3);
    b.add("disc", P, plum, cx + 0.2, 0.83, cz + 0.17, 0.13, 0.02, 0.13, -0.4, Math.PI / 2, 0);

    // 책상 위 소품 (키보드, 오디오 믹서 + 노브, 머그컵)
    b.add("box", M, cream, cx - 0.02, 0.545, cz + 0.05, 0.32, 0.03, 0.12);
    b.add("box", M, lav, cx - 0.28, 0.55, cz + 0.06, 0.15, 0.05, 0.18);
    b.add("ball", M, pink, cx - 0.31, 0.585, cz + 0.09, 0.035, 0.03, 0.035);
    b.add("ball", M, pink, cx - 0.25, 0.585, cz + 0.09, 0.035, 0.03, 0.035);
    b.add("cyl", M, cream, cx + 0.33, 0.57, cz - 0.12, 0.09, 0.1, 0.09);
  },

  event_cool_fan(b, cx, cz, w, d, M, P, K, season) {
    const { cream, mint, butter, plum } = K.PALETTE;
    const mintDeep = "#8FC9B5";

    if (M === "std") K.softShadow(b, cx, cz, 0.68, 0.68);

    // 2단 둥근 받침대 + 기둥
    b.add("disc", M, cream, cx, 0.05, cz, 0.56, 0.1, 0.56);
    b.add("disc", M, mint, cx, 0.115, cz, 0.42, 0.03, 0.42);
    b.add("cyl", M, cream, cx, 0.43, cz - 0.04, 0.09, 0.62, 0.09);

    // 대형 원형 팬 머리 (뒤 모터통 + 바깥 링 + 가운데 축 + 정지 날개 3장 + 윗손잡이)
    b.add("cyl", M, mintDeep, cx, 0.96, cz - 0.08, 0.28, 0.2, 0.28, 0, Math.PI / 2, 0);
    b.add("ring", M, mint, cx, 0.96, cz + 0.02, 0.66, 0.66, 1.3);
    b.add("dome", M, cream, cx, 0.96, cz + 0.04, 0.18, 0.12, 0.18, 0, Math.PI / 2, 0);
    for (let i = 0; i < 3; i++) {
      const a = i * ((Math.PI * 2) / 3) + 0.35;
      b.add("pill", M, mintDeep, cx + Math.sin(a) * 0.15, 0.96 + Math.cos(a) * 0.15, cz + 0.02, 0.16, 0.26, 0.05, 0, 0, -a);
    }
    b.add("band", M, mintDeep, cx, 1.31, cz + 0.02, 0.22, 0.16, 0.16);

    // 받침대에 끈으로 매단 노란 대여 꼬리표
    b.add("cyl", P, plum, cx + 0.2, 0.14, cz + 0.18, 0.015, 0.1, 0.015, 0, 0.4, -0.5);
    b.add("box", M, butter, cx + 0.26, 0.1, cz + 0.24, 0.14, 0.03, 0.1, 0.4, 0.35, 0);
  },
  // ── 21차(12-14): PC방다운 가구 6종 (원본 docs/gemini/furniture-round-21-pcbang-items-answer.js) ──
  call_bell(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream, woodWarm, woodDeep, pink, butter, plum } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.6, 0.6);

    // 2단 원목·크림 받침과 가는 기둥
    b.add("disc", M, woodDeep, cx, 0.04, cz - 0.04, 0.54, 0.08, 0.54);
    b.add("disc", M, woodWarm, cx, 0.095, cz - 0.04, 0.4, 0.03, 0.4);
    b.add("cyl", M, cream, cx, 0.39, cz - 0.04, 0.09, 0.58, 0.09);

    // 손바닥만 한 호출 버튼 상자 (밑단 + 몸통)
    b.add("box", M, woodWarm, cx, 0.69, cz - 0.04, 0.44, 0.06, 0.38);
    b.add("box", M, cream, cx, 0.77, cz - 0.04, 0.4, 0.12, 0.34);

    // 윗면 큰 분홍 호출 버튼 + 테두리 + 호출 중 불빛
    b.add("ring", M, woodDeep, cx - 0.03, 0.835, cz - 0.04, 0.24, 0.24, 0.4, 0, Math.PI / 2, 0);
    b.add("dome", M, pink, cx - 0.03, 0.835, cz - 0.04, 0.2, 0.11, 0.2);
    b.add("ball", G, butter, cx + 0.12, 0.85, cz - 0.04, 0.075, 0.06, 0.075);

    // 앞면 동그라미 3개 무늬 (좌석 번호 대신)
    for (let i = -1; i <= 1; i++) {
      b.add("disc", M, plum, cx + i * 0.095, 0.77, cz + 0.135, 0.05, 0.018, 0.05, 0, Math.PI / 2, 0);
    }
  },

  print_station(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream, woodWarm, woodDeep, lavender, sky, plum, pink, white } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.84, 0.76);

    // 낮은 나무 수납장 (밑단 + 몸통 + 상판 + 앞 서랍 단차)
    b.add("box", M, woodDeep, cx, 0.04, cz - 0.06, 0.82, 0.08, 0.64);
    b.add("box", M, woodWarm, cx, 0.29, cz - 0.06, 0.78, 0.42, 0.6);
    b.add("box", M, cream, cx, 0.525, cz - 0.06, 0.84, 0.05, 0.66);
    b.add("box", M, woodDeep, cx, 0.3, cz + 0.245, 0.62, 0.28, 0.02);
    b.add("pill", M, cream, cx, 0.34, cz + 0.265, 0.045, 0.18, 0.045, 0, 0, Math.PI / 2);

    // 둥근 사무용 프린터 본체 + 연보라 윗덮개 + 조작판 불빛
    b.add("box", M, cream, cx - 0.05, 0.71, cz - 0.08, 0.56, 0.32, 0.46);
    b.add("pill", M, cream, cx - 0.05, 0.86, cz + 0.13, 0.08, 0.56, 0.08, 0, 0, Math.PI / 2);
    b.add("box", M, lavender, cx - 0.05, 0.895, cz - 0.1, 0.52, 0.07, 0.4);
    b.add("box", M, plum, cx + 0.12, 0.885, cz + 0.12, 0.16, 0.04, 0.09, 0, 0.35, 0);
    b.add("disc", G, sky, cx + 0.16, 0.905, cz + 0.135, 0.045, 0.015, 0.045, 0, 0.35, 0);

    // 앞쪽 배출구 트레이 + 막 뽑힌 종이 3장
    b.add("box", M, plum, cx - 0.08, 0.69, cz + 0.155, 0.36, 0.1, 0.03);
    b.add("box", M, woodDeep, cx - 0.08, 0.64, cz + 0.24, 0.38, 0.03, 0.2, 0, 0.15, 0);
    b.add("box", M, white, cx - 0.08, 0.665, cz + 0.23, 0.28, 0.014, 0.22, 0.04, 0.15, 0);
    b.add("box", M, white, cx - 0.06, 0.68, cz + 0.25, 0.28, 0.014, 0.22, -0.09, 0.15, 0);
    b.add("box", M, white, cx - 0.1, 0.695, cz + 0.22, 0.26, 0.014, 0.2, 0.12, 0.18, 0);

    // 옆쪽 소품 (A4 종이 묶음 + 작은 스테이플러)
    b.add("box", M, white, cx + 0.31, 0.59, cz - 0.12, 0.16, 0.08, 0.22);
    b.add("box", M, lavender, cx + 0.31, 0.59, cz - 0.12, 0.165, 0.025, 0.06);
    b.add("box", M, plum, cx + 0.3, 0.57, cz + 0.11, 0.06, 0.035, 0.14, 0.2, 0, 0);
    b.add("pill", M, pink, cx + 0.3, 0.595, cz + 0.11, 0.05, 0.12, 0.05, 0.2, Math.PI / 2, 0);
  },

  gaming_chair(b, cx, cz, w, d, M, P, K, season) {
    const { plum, ink, mint, cream } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.74, 0.74);

    // 5갈래 바퀴 받침 + 중심 기둥
    b.add("cyl", M, ink, cx, 0.2, cz - 0.02, 0.09, 0.28, 0.09);
    for (let i = 0; i < 5; i++) {
      const a = i * ((Math.PI * 2) / 5);
      const sx = Math.sin(a), sz = Math.cos(a);
      b.add("box", M, plum, cx + sx * 0.16, 0.09, cz - 0.02 + sz * 0.16, 0.065, 0.05, 0.3, a, 0, 0);
      b.add("ball", M, ink, cx + sx * 0.29, 0.045, cz - 0.02 + sz * 0.29, 0.085, 0.085, 0.085);
    }

    // 좌판 + 양옆 볼스터 + 민트 포인트
    b.add("box", M, plum, cx, 0.39, cz, 0.54, 0.1, 0.5);
    b.add("pill", P, plum, cx - 0.25, 0.43, cz, 0.12, 0.48, 0.12, 0, Math.PI / 2, 0);
    b.add("pill", P, plum, cx + 0.25, 0.43, cz, 0.12, 0.48, 0.12, 0, Math.PI / 2, 0);
    b.add("box", P, mint, cx, 0.445, cz + 0.03, 0.24, 0.025, 0.38);

    // 양쪽 팔걸이
    for (const s of [-1, 1]) {
      b.add("cyl", M, ink, cx + s * 0.31, 0.51, cz - 0.02, 0.055, 0.22, 0.055);
      b.add("pill", P, plum, cx + s * 0.31, 0.63, cz + 0.01, 0.09, 0.3, 0.08, 0, Math.PI / 2, 0);
    }

    // 높은 레이싱 등받이 + 양옆 날개 단차 + 민트 줄무늬
    b.add("box", P, plum, cx, 0.78, cz - 0.22, 0.46, 0.68, 0.11, 0, -0.1, 0);
    b.add("box", P, plum, cx, 1.15, cz - 0.25, 0.34, 0.18, 0.1, 0, -0.06, 0);
    b.add("box", P, plum, cx - 0.25, 0.8, cz - 0.17, 0.1, 0.58, 0.15, 0.35, -0.1, 0);
    b.add("box", P, plum, cx + 0.25, 0.8, cz - 0.17, 0.1, 0.58, 0.15, -0.35, -0.1, 0);
    b.add("box", P, mint, cx - 0.13, 0.82, cz - 0.16, 0.055, 0.58, 0.025, 0, -0.1, 0);
    b.add("box", P, mint, cx + 0.13, 0.82, cz - 0.16, 0.055, 0.58, 0.025, 0, -0.1, 0);

    // 허리 쿠션 + 머리 쿠션
    b.add("pill", P, cream, cx, 0.56, cz - 0.13, 0.14, 0.34, 0.12, 0, 0, Math.PI / 2);
    b.add("pill", P, mint, cx, 1.07, cz - 0.18, 0.12, 0.26, 0.1, 0, 0, Math.PI / 2);
  },

  headset_stand(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream, lavender, plum, mint, pink, woodWarm } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.72, 0.72);

    // 작은 원형 탁자 (받침 + 기둥 + 상판 + 라벤더 테두리)
    b.add("disc", M, lavender, cx, 0.04, cz - 0.04, 0.52, 0.08, 0.52);
    b.add("cyl", M, woodWarm, cx, 0.29, cz - 0.04, 0.1, 0.46, 0.1);
    b.add("disc", M, cream, cx, 0.54, cz - 0.04, 0.76, 0.06, 0.76);
    b.add("ring", M, lavender, cx, 0.54, cz - 0.04, 0.77, 0.77, 0.4, 0, Math.PI / 2, 0);

    // 거치대 1 (왼쪽, 헤드셋 걸려 있음)
    b.add("disc", M, lavender, cx - 0.17, 0.585, cz - 0.08, 0.22, 0.03, 0.22);
    b.add("cyl", M, plum, cx - 0.17, 0.79, cz - 0.08, 0.035, 0.38, 0.035);
    b.add("pill", M, lavender, cx - 0.17, 0.98, cz - 0.08, 0.06, 0.12, 0.06, 0, Math.PI / 2, 0);
    // 걸린 헤드셋 #1 (민트 LED)
    b.add("band", P, lavender, cx - 0.17, 0.89, cz - 0.08, 0.24, 0.24, 0.35, 0.25, 0, 0);
    b.add("cyl", P, plum, cx - 0.28, 0.81, cz - 0.05, 0.13, 0.07, 0.13, 0.25, 0, Math.PI / 2);
    b.add("cyl", P, plum, cx - 0.06, 0.81, cz - 0.11, 0.13, 0.07, 0.13, 0.25, 0, Math.PI / 2);
    b.add("disc", G, mint, cx - 0.32, 0.81, cz - 0.04, 0.07, 0.015, 0.07, 0.25, 0, Math.PI / 2);
    b.add("disc", G, mint, cx - 0.02, 0.81, cz - 0.12, 0.07, 0.015, 0.07, 0.25, 0, Math.PI / 2);

    // 거치대 2 (오른쪽 뒤, 비어 있음)
    b.add("disc", M, lavender, cx + 0.18, 0.585, cz - 0.16, 0.2, 0.03, 0.2);
    b.add("cyl", M, plum, cx + 0.18, 0.77, cz - 0.16, 0.035, 0.34, 0.035);
    b.add("pill", M, lavender, cx + 0.18, 0.94, cz - 0.16, 0.06, 0.12, 0.06, 0, Math.PI / 2, 0);

    // 탁자 위에 놓인 헤드셋 #2 (분홍 LED)
    b.add("band", P, cream, cx + 0.14, 0.61, cz + 0.1, 0.24, 0.24, 0.32, -0.4, Math.PI / 2, 0);
    b.add("cyl", P, plum, cx + 0.04, 0.62, cz + 0.14, 0.13, 0.07, 0.13);
    b.add("cyl", P, plum, cx + 0.24, 0.62, cz + 0.08, 0.13, 0.07, 0.13);
    b.add("disc", G, pink, cx + 0.04, 0.66, cz + 0.14, 0.065, 0.015, 0.065);
    b.add("disc", G, pink, cx + 0.24, 0.66, cz + 0.08, 0.065, 0.015, 0.065);

    // 탁자 앞쪽 감긴 케이블
    b.add("ring", P, plum, cx - 0.12, 0.585, cz + 0.16, 0.16, 0.16, 0.25, 0, Math.PI / 2, 0);
    b.add("ring", P, plum, cx - 0.1, 0.595, cz + 0.17, 0.11, 0.11, 0.22, 0, Math.PI / 2, 0);
  },

  night_pass_board(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { woodWarm, woodDeep, plum, butter, mint, pink, sky, cream } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.8, 0.66);

    // A자 원목 입간판 다리 + 가로 버팀대
    for (const s of [-1, 1]) {
      b.add("box", M, woodDeep, cx + s * 0.33, 0.62, cz + 0.05, 0.07, 1.24, 0.07, 0, -0.14, 0);
      b.add("box", M, woodDeep, cx + s * 0.33, 0.62, cz - 0.19, 0.07, 1.24, 0.07, 0, 0.14, 0);
    }
    b.add("box", M, woodWarm, cx, 0.2, cz - 0.07, 0.66, 0.05, 0.28);

    // 입간판 테두리 + 밤하늘 자두색 칠판 본체
    b.add("box", M, woodWarm, cx, 0.74, cz + 0.04, 0.72, 0.96, 0.07, 0, -0.14, 0);
    b.add("box", M, plum, cx, 0.74, cz + 0.07, 0.6, 0.84, 0.03, 0, -0.14, 0);
    b.add("box", M, woodDeep, cx, 1.25, cz - 0.06, 0.76, 0.07, 0.18);

    // 상단 빛나는 달과 별 장식 (글자 없이 밤샘 요금제 상징)
    b.add("disc", G, butter, cx - 0.1, 0.99, cz + 0.055, 0.2, 0.025, 0.2, 0, Math.PI / 2 - 0.14, 0);
    b.add("disc", M, plum, cx - 0.055, 1.01, cz + 0.062, 0.16, 0.026, 0.16, 0, Math.PI / 2 - 0.14, 0);
    b.add("star", G, butter, cx + 0.12, 1.01, cz + 0.06, 0.16, 0.16, 0.04, 0, -0.14, 0);
    b.add("star", G, butter, cx + 0.22, 0.9, cz + 0.072, 0.09, 0.09, 0.03, 0, -0.14, 0.3);

    // 요금 줄을 대신하는 길이 다른 색 띠 3줄 + 앞 점
    const rows = [
      [0.75, 0.34, mint],
      [0.61, 0.42, pink],
      [0.47, 0.28, sky],
    ];
    for (const [ryPos, len, col] of rows) {
      const zOff = (0.74 - ryPos) * 0.14;
      b.add("disc", M, cream, cx - 0.22, ryPos, cz + 0.09 + zOff, 0.055, 0.02, 0.055, 0, Math.PI / 2 - 0.14, 0);
      b.add("box", M, col, cx - 0.15 + len * 0.5, ryPos, cz + 0.09 + zOff, len, 0.06, 0.025, 0, -0.14, 0);
    }

    // 아래쪽 작은 장식 선반 + 작은 별
    b.add("box", M, woodDeep, cx, 0.34, cz + 0.14, 0.64, 0.04, 0.07, 0, -0.14, 0);
    b.add("star", G, butter, cx, 1.31, cz - 0.05, 0.13, 0.13, 0.05);
  },

  blanket_box(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, peach, mint, lavender } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.84, 0.72);

    // 3칸 원목 선반장 (왼쪽 배치, 오른쪽에 바구니 자리 확보)
    const sx = cx - 0.12;
    b.add("box", M, woodDeep, sx, 0.04, cz - 0.06, 0.58, 0.08, 0.54);
    b.add("box", M, woodWarm, sx - 0.26, 0.5, cz - 0.06, 0.06, 0.86, 0.5);
    // 오른쪽(카메라 쪽 옆면)은 막힌 판 대신 기둥 둘: 옆에서도 담요가 보이게 (클로드 12-14, 사용자 요청)
    b.add("box", M, woodWarm, sx + 0.26, 0.5, cz + 0.16, 0.06, 0.86, 0.06);
    b.add("box", M, woodWarm, sx + 0.26, 0.5, cz - 0.28, 0.06, 0.86, 0.06);
    b.add("box", M, woodDeep, sx, 0.5, cz - 0.29, 0.52, 0.86, 0.04);
    b.add("box", M, woodWarm, sx, 0.35, cz - 0.06, 0.52, 0.045, 0.48);
    b.add("box", M, woodWarm, sx, 0.64, cz - 0.06, 0.52, 0.045, 0.48);
    b.add("box", M, woodDeep, sx, 0.94, cz - 0.06, 0.6, 0.06, 0.54);

    // 아래 칸: 개켜 둔 라벤더 담요 (둥근 앞단)
    b.add("box", P, lavender, sx, 0.17, cz - 0.05, 0.42, 0.16, 0.36);
    b.add("pill", P, lavender, sx, 0.17, cz + 0.17, 0.16, 0.4, 0.14, 0, 0, Math.PI / 2);

    // 가운데 칸: 개켜 둔 민트 담요
    b.add("box", P, mint, sx, 0.46, cz - 0.05, 0.42, 0.16, 0.36);
    b.add("pill", P, mint, sx, 0.46, cz + 0.17, 0.16, 0.4, 0.14, 0, 0, Math.PI / 2);

    // 맨 위 칸: 반쯤 접혀 앞으로 늘어진 피치 담요
    b.add("box", P, peach, sx, 0.74, cz - 0.04, 0.42, 0.14, 0.38);
    b.add("pill", P, peach, sx, 0.74, cz + 0.17, 0.14, 0.4, 0.14, 0, 0, Math.PI / 2);
    b.add("box", P, peach, sx + 0.08, 0.63, cz + 0.22, 0.2, 0.12, 0.05, 0, -0.12, 0); // 늘어진 끝은 짧게: 가운데 민트 담요를 가리지 않게

    // 오른쪽 바닥 작은 원형 바구니 + 돌돌 만 크림 담요
    b.add("cyl", M, woodDeep, cx + 0.31, 0.14, cz + 0.08, 0.26, 0.26, 0.26);
    b.add("ring", M, woodWarm, cx + 0.31, 0.27, cz + 0.08, 0.27, 0.27, 0.4, 0, Math.PI / 2, 0);
    b.add("pill", P, cream, cx + 0.29, 0.3, cz + 0.07, 0.14, 0.24, 0.14, 0, 0.15, 0.2);
  },
};
