// 기본 옷 다시 그리기 4차 「축제」 4벌 통과 (12-10, fairy·idol·halloween·christmas). 게임에 넣을 때 CHARACTER_MODELS 에 넣고 함수에 plainCloth = true 를 단다(옷감 무늬 끔).
// 웹 제미나이가 그리고 의상 미리보기로 11종 앞·옆·뒤 확인, 부품 6~8개.

outfit_fairy(b, c, K) {
  const { sb, bodyY, fz, acc, tie } = c;
  // 요정 원피스 껍질
  c.shell({ sx: 0.7, sy: 0.54, sz: 0.7, dy: 0.01, hem: true });
  // 등 가운데에 붙어 크게 펼쳐진 파스텔 날개 2장
  for (let s = -1; s <= 1; s += 2) {
    b.add("earCat", "plush", acc, s * 0.24 * sb.sx, bodyY + 0.06 * sb.sy, -fz * 1.02, 0.34 * sb.sx, 0.46 * sb.sy, 0.12, -s * 0.32, -0.18, -s * 0.85);
  }
  // 허리 띠 + 좌우 허리 꽃 2개 + 밑단 띠
  b.add("ring", "plush", tie, 0, bodyY - 0.04 * sb.sy, 0, 0.72 * sb.sx, 0.71 * sb.sz, 0.46, 0, Math.PI / 2);
  for (let s = -1; s <= 1; s += 2) {
    b.add("star", "plush", acc, s * 0.2 * sb.sx, bodyY - 0.04 * sb.sy, fz * 1.06, 0.16, 0.16, 0.1, s * 0.42);
  }
  b.add("ring", "plush", acc, 0, bodyY - 0.2 * sb.sy, 0, 0.78 * sb.sx, 0.77 * sb.sz, 0.44, 0, Math.PI / 2);
  // 가슴 별 브로치 (가슴 중앙 무늬 없을 때만)
  if (!c.hasCenterPat) {
    b.add("star", "plush", tie, 0, bodyY + 0.11 * sb.sy, fz * 1.12, 0.2, 0.2, 0.1, 0, -0.14);
  }
},

outfit_idol(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 아이돌 무대 치마 껍질
  c.shell({ sx: 0.7, sy: 0.56, sz: 0.7, dy: 0, hem: true });
  // 양쪽 큰 금빛 어깨 견장 2개
  for (let s = -1; s <= 1; s += 2) {
    b.add("ball", "plush", acc, s * 0.3 * sb.sx, bodyY + 0.18 * sb.sy, 0, 0.24 * sb.sx, 0.14 * sb.sy, 0.22 * sb.sz, 0, 0, -s * 0.2);
  }
  // 가슴 큰 별 장식 (중앙 무늬 없을 때만) + 등 별 장식
  if (!c.hasCenterPat) {
    b.add("star", "plush", tie, 0, bodyY + 0.08 * sb.sy, fz * 1.14, 0.26, 0.26, 0.11, 0, -0.14);
  }
  b.add("star", "plush", acc, 0, bodyY + 0.05 * sb.sy, -fz * 1.1, 0.24, 0.24, 0.11, Math.PI, -0.14);
  // 허리 띠 + 치마 밑단 2겹 프릴 띠
  b.add("ring", "plush", sub, 0, bodyY - 0.02 * sb.sy, 0, 0.72 * sb.sx, 0.71 * sb.sz, 0.44, 0, Math.PI / 2);
  b.add("ring", "plush", tie, 0, bodyY - 0.15 * sb.sy, 0, 0.77 * sb.sx, 0.76 * sb.sz, 0.56, 0, Math.PI / 2);
  b.add("ring", "plush", acc, 0, bodyY - 0.22 * sb.sy, 0, 0.83 * sb.sx, 0.82 * sb.sz, 0.58, 0, Math.PI / 2);
},

outfit_halloween(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 보라 마녀 원피스 껍질 (등은 뱀파이어 망토 자리로 비움)
  c.shell({ sx: 0.7, sy: 0.58, sz: 0.7, dy: -0.01, hem: true });
  // 목 양옆 뒤로 높이 선 마녀 칼라 2장 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    for (let s = -1; s <= 1; s += 2) {
      b.add("earCat", "plush", acc, s * 0.22 * sb.sx, bodyY + 0.2 * sb.sy, -0.16 * sb.sz, 0.22 * sb.sx, 0.26 * sb.sy, 0.11, -s * 0.45, -0.25, -s * 0.35);
    }
  }
  // 가슴 큰 호박 브로치 (주황 공 + 초록 꼭지, 중앙 무늬 시 옆으로 비킴)
  const px = c.hasCenterPat ? 0.16 * sb.sx : 0;
  const pz = c.hasCenterPat ? fz * 1.06 : fz * 1.15;
  b.add("ball", "plush", acc, px, bodyY + 0.07 * sb.sy, pz, 0.22, 0.17, 0.13);
  b.add("pill", "plush", K.PALETTE.leafDeep, px, bodyY + 0.16 * sb.sy, pz, 0.1, 0.11, 0.1, 0, 0, -0.2);
  // 허리 띠 + 밑단 금빛 띠
  b.add("ring", "plush", sub, 0, bodyY - 0.06 * sb.sy, 0, 0.73 * sb.sx, 0.72 * sb.sz, 0.45, 0, Math.PI / 2);
  b.add("ring", "plush", tie, 0, bodyY - 0.22 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.5, 0, Math.PI / 2);
},

outfit_christmas(b, c, K) {
  const { sb, bodyY, fz, acc, tie } = c;
  // 산타 코트 껍질
  c.shell({ sx: 0.75, sy: 0.62, sz: 0.74, dy: -0.01, hem: true });
  // 두꺼운 흰 털 목 깃 (목 장식 없을 때만) + 굵은 흰 털 밑단 띠
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", tie, 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.7, 0, Math.PI / 2);
  }
  b.add("ring", "plush", tie, 0, bodyY - 0.22 * sb.sy, 0, 0.84 * sb.sx, 0.83 * sb.sz, 0.75, 0, Math.PI / 2);
  // 흰 털 앞 여밈 세로 띠 (가슴 중앙 무늬 없을 때만)
  if (!c.hasCenterPat) {
    b.add("pill", "plush", tie, 0, bodyY - 0.02 * sb.sy, fz * 1.12, 0.16 * sb.sx, 0.44 * sb.sy, 0.12, 0, -0.15);
  }
  // 초록 허리 벨트 + 큰 금빛 버클
  b.add("ring", "plush", acc, 0, bodyY - 0.06 * sb.sy, 0, 0.78 * sb.sx, 0.77 * sb.sz, 0.56, 0, Math.PI / 2);
  b.add("ball", "plush", K.PALETTE.butter, 0, bodyY - 0.06 * sb.sy, fz * 1.24, 0.2, 0.16, 0.12);
},
