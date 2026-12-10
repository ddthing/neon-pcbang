// 기본 옷 다시 그리기 2차 「외출」 4벌 통과 (12-10, picnic·vacation·raincoat·camping). 게임에 넣을 때 CHARACTER_MODELS 에 넣고 함수에 plainCloth = true 를 단다(옷감 무늬 끔).
// 웹 제미나이가 그리고 의상 미리보기로 11종 앞·옆·뒤 확인, 부품 6~8개.

outfit_picnic(b, c, K) {
  const { sb, bodyY, fz, acc, tie } = c;
  // 치마형 원피스 껍질 + 큰 흰 앞치마 판
  c.shell({ sx: 0.72, sy: 0.58, sz: 0.72, dy: -0.02, hem: true });
  b.add("ball", "plush", acc, 0, bodyY - 0.1 * sb.sy, fz * 0.96, 0.44 * sb.sx, 0.34 * sb.sy, 0.22 * sb.sz);
  // 허리띠 + 등 뒤 큰 리본(날개 2장 + 매듭)
  b.add("ring", "plush", tie, 0, bodyY + 0.01 * sb.sy, 0, 0.74 * sb.sx, 0.73 * sb.sz, 0.5, 0, Math.PI / 2);
  for (let s = -1; s <= 1; s += 2) {
    b.add("earCat", "plush", tie, s * 0.14 * sb.sx, bodyY + 0.01 * sb.sy, -fz * 1.18, 0.18 * sb.sx, 0.24 * sb.sy, 0.12, Math.PI, 0, s * 1.25);
  }
  b.add("ball", "plush", tie, 0, bodyY + 0.01 * sb.sy, -fz * 1.2, 0.12, 0.12, 0.11);
  // 가슴 큰 꽃 장식 1송이 (가슴 중앙 무늬가 있으면 옆으로 비킴)
  const fx = c.hasCenterPat ? 0.18 * sb.sx : 0;
  const fzFl = c.hasCenterPat ? fz * 1.06 : fz * 1.16;
  const fry = c.hasCenterPat ? 0.35 : 0;
  b.add("star", "plush", acc, fx, bodyY + 0.12 * sb.sy, fzFl, 0.22, 0.22, 0.1, fry, -0.15);
  b.add("ball", "plush", K.PALETTE.butter, fx, bodyY + 0.12 * sb.sy, fzFl + 0.04 * sb.sz, 0.11, 0.11, 0.1);
},

outfit_vacation(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 하와이안 반팔 셔츠 껍질 + 밑단 띠
  c.shell({ sx: 0.7, sy: 0.56, sz: 0.7, dy: 0 });
  b.add("ring", "plush", acc, 0, bodyY - 0.2 * sb.sy, 0, 0.72 * sb.sx, 0.72 * sb.sz, 0.48, 0, Math.PI / 2);
  // 벌어진 큰 V 깃 2장 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    for (let s = -1; s <= 1; s += 2) {
      b.add("earCat", "plush", acc, s * 0.15 * sb.sx, bodyY + 0.16 * sb.sy, fz * 1.06, 0.2 * sb.sx, 0.24 * sb.sy, 0.1, s * 0.35, -0.15, -s * 2.35);
    }
  }
  // 앞 세로 여밈선 (가슴 중앙 무늬 없을 때만)
  if (!c.hasCenterPat) {
    b.add("pill", "plush", sub, 0, bodyY - 0.03 * sb.sy, fz * 1.05, 0.1, 0.34 * sb.sy, 0.1, 0, -0.14);
  }
  // 앞뒤 큰 꽃 무늬 3개 (좌우·등에 배치해 중앙 무늬 회피)
  b.add("star", "plush", tie, 0.2 * sb.sx, bodyY - 0.08 * sb.sy, fz * 1.04, 0.24, 0.24, 0.1, 0.42, -0.14);
  b.add("star", "plush", tie, -0.22 * sb.sx, bodyY + 0.02 * sb.sy, fz * 1.0, 0.22, 0.22, 0.1, -0.48, -0.14);
  b.add("star", "plush", tie, 0.12 * sb.sx, bodyY - 0.02 * sb.sy, -fz * 1.08, 0.26, 0.26, 0.1, Math.PI - 0.25, -0.14);
},

outfit_raincoat(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 퍼지는 우비 코트 껍질 + 밑단 방수 띠
  c.shell({ sx: 0.74, sy: 0.62, sz: 0.73, dy: -0.02, hem: true });
  b.add("ring", "plush", acc, 0, bodyY - 0.23 * sb.sy, 0, 0.82 * sb.sx, 0.81 * sb.sz, 0.5, 0, Math.PI / 2);
  // 등 뒤로 넘긴 후드 덩어리 (머리를 덮지 않음)
  b.add("dome", "plush", sub, 0, bodyY + 0.15 * sb.sy, -0.34 * sb.sz, 0.52 * sb.sx, 0.28 * sb.sy, 0.34 * sb.sz, 0, -1.05);
  // 방수 목 깃 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", acc, 0, bodyY + 0.2 * sb.sy, -0.01 * sb.sz, 0.64 * sb.sx, 0.64 * sb.sz, 0.55, 0, Math.PI / 2);
  }
  // 앞 굵은 세로 여밈 띠 + 큰 단추 2개 (중앙 무늬 시 여밈 생략·단추 옆 이동)
  if (!c.hasCenterPat) {
    b.add("pill", "plush", sub, 0, bodyY - 0.03 * sb.sy, fz * 1.07, 0.16 * sb.sx, 0.44 * sb.sy, 0.12, 0, -0.15);
  }
  const bx = c.hasCenterPat ? 0.14 * sb.sx : 0;
  b.add("ball", "plush", tie, bx, bodyY + 0.07 * sb.sy, fz * 1.18, 0.14, 0.14, 0.11);
  b.add("ball", "plush", tie, bx, bodyY - 0.1 * sb.sy, fz * 1.24, 0.14, 0.14, 0.11);
},

outfit_camping(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 탐험 조끼 껍질
  c.shell({ sx: 0.72, sy: 0.58, sz: 0.71, dy: 0 });
  // 탐험 목 스카프 링 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", tie, 0, bodyY + 0.19 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.55, 0, Math.PI / 2);
  }
  // 좌우 큰 카고 주머니 2개 (중앙 비켜 배치)
  for (let s = -1; s <= 1; s += 2) {
    b.add("ball", "plush", acc, s * 0.21 * sb.sx, bodyY - 0.04 * sb.sy, fz * 1.0, 0.24 * sb.sx, 0.22 * sb.sy, 0.16 * sb.sz, s * 0.35);
  }
  // 허리 벨트 + 버클
  b.add("ring", "plush", sub, 0, bodyY - 0.15 * sb.sy, 0, 0.76 * sb.sx, 0.75 * sb.sz, 0.58, 0, Math.PI / 2);
  b.add("ball", "plush", K.PALETTE.butter, 0, bodyY - 0.15 * sb.sy, fz * 1.2, 0.14, 0.12, 0.1);
  // 등 뒤 가로 침낭 말이 + 묶음 띠(cyl)
  b.add("pill", "plush", acc, 0, bodyY - 0.02 * sb.sy, -fz * 1.24, 0.26 * sb.sy, 0.5 * sb.sx, 0.26 * sb.sz, 0, 0, Math.PI / 2);
  b.add("cyl", "plush", tie, 0, bodyY - 0.02 * sb.sy, -fz * 1.24, 0.19 * sb.sy, 0.12 * sb.sx, 0.19 * sb.sz, 0, 0, Math.PI / 2);
},
