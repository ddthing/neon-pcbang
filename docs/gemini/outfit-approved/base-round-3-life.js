// 기본 옷 다시 그리기 3차 「생활」 4벌 통과 (12-10, winter·school·chef·gardener). 게임에 넣을 때 CHARACTER_MODELS 에 넣고 함수에 plainCloth = true 를 단다(옷감 무늬 끔).
// 웹 제미나이가 그리고 의상 미리보기로 11종 앞·옆·뒤 확인, 부품 6~8개. 가드너 멜빵 끈은 클로드가 몸에 붙게 고침(막대처럼 비스듬히 튀어나와서).

outfit_winter(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 빵빵한 패딩 껍질
  c.shell({ sx: 0.78, sy: 0.62, sz: 0.77, dy: 0 });
  // 두꺼운 털 칼라 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", acc, 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.72, 0, Math.PI / 2);
  }
  // 가로 퀼팅 띠 2줄 + 두꺼운 털 밑단
  b.add("ring", "plush", sub, 0, bodyY + 0.04 * sb.sy, 0, 0.76 * sb.sx, 0.75 * sb.sz, 0.45, 0, Math.PI / 2);
  b.add("ring", "plush", sub, 0, bodyY - 0.1 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.45, 0, Math.PI / 2);
  b.add("ring", "plush", acc, 0, bodyY - 0.21 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.68, 0, Math.PI / 2);
  // 앞 지퍼 띠 + 지퍼 손잡이 (가슴 중앙 무늬 없을 때만)
  if (!c.hasCenterPat) {
    b.add("pill", "plush", tie, 0, bodyY - 0.02 * sb.sy, fz * 1.16, 0.11, 0.4 * sb.sy, 0.1, 0, -0.14);
    b.add("ball", "plush", acc, 0, bodyY + 0.12 * sb.sy, fz * 1.18, 0.11, 0.11, 0.1);
  }
},

outfit_school(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 세일러 치마 교복 껍질
  c.shell({ sx: 0.7, sy: 0.58, sz: 0.7, dy: -0.01, hem: true });
  // 등 뒤 넓은 세일러 사각 깃 + 앞 V 깃 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ball", "plush", acc, 0, bodyY + 0.11 * sb.sy, -fz * 0.96, 0.56 * sb.sx, 0.28 * sb.sy, 0.18 * sb.sz, 0, 0.24);
    for (let s = -1; s <= 1; s += 2) {
      b.add("earCat", "plush", acc, s * 0.14 * sb.sx, bodyY + 0.15 * sb.sy, fz * 1.05, 0.18 * sb.sx, 0.22 * sb.sy, 0.1, s * 0.3, -0.15, -s * 2.25);
    }
    // 가슴 큰 세일러 리본 (가슴 중앙 무늬 없을 때만)
    if (!c.hasCenterPat) {
      for (let s = -1; s <= 1; s += 2) {
        b.add("earCat", "plush", tie, s * 0.11 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.15, 0.14 * sb.sx, 0.2 * sb.sy, 0.1, s * 0.18, -0.14, s * 1.25);
      }
    }
  }
  // 치마 밑단 띠 + 세일러 흰 줄
  b.add("ring", "plush", sub, 0, bodyY - 0.22 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.52, 0, Math.PI / 2);
  b.add("ring", "plush", acc, 0, bodyY - 0.17 * sb.sy, 0, 0.77 * sb.sx, 0.76 * sb.sz, 0.36, 0, Math.PI / 2);
},

outfit_chef(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 하얀 조리복 껍질
  c.shell({ sx: 0.7, sy: 0.6, sz: 0.69, dy: -0.02 });
  // 목 스카프 + 앞 매듭 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", acc, 0, bodyY + 0.19 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.56, 0, Math.PI / 2);
    b.add("earCat", "plush", acc, 0, bodyY + 0.13 * sb.sy, fz * 1.12, 0.16 * sb.sx, 0.18 * sb.sy, 0.11, 0, -0.15, Math.PI);
  }
  // 이중 여밈 큰 단추 2줄 4개 (중앙 무늬 시 양옆으로 벌림)
  const bx = (c.hasCenterPat ? 0.19 : 0.13) * sb.sx;
  for (let s = -1; s <= 1; s += 2) {
    b.add("ball", "plush", sub, s * bx, bodyY + 0.06 * sb.sy, fz * 1.08, 0.12, 0.12, 0.1);
    b.add("ball", "plush", sub, s * bx, bodyY - 0.05 * sb.sy, fz * 1.12, 0.12, 0.12, 0.1);
  }
  // 허리 앞치마 띠
  b.add("ring", "plush", tie, 0, bodyY - 0.16 * sb.sy, 0, 0.74 * sb.sx, 0.68 * sb.sz, 0.52, 0, Math.PI / 2);
},

outfit_gardener(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 가드너 작업 멜빵 껍질
  c.shell({ sx: 0.7, sy: 0.56, sz: 0.69, dy: -0.02 });
  // 몸 표면에 붙는 멜빵 끈 (앞 2줄 + 등 대각 1줄, 세로 ring 미사용; 클로드: 끈이 막대처럼 비스듬히 튀어나와 몸에 붙게 각도·깊이 고침)
  for (let s = -1; s <= 1; s += 2) {
    b.add("pill", "plush", sub, s * 0.15 * sb.sx, bodyY + 0.13 * sb.sy, 0.26 * sb.sz, 0.17, 0.3 * sb.sy, 0.08, 0, -0.55, 0);
  }
  b.add("pill", "plush", sub, 0, bodyY + 0.06 * sb.sy, -0.31 * sb.sz, 0.2, 0.38 * sb.sy, 0.08, 0, 0.3, 0.4);
  // 큰 캥거루 앞주머니 + 삐죽 나온 삽 손잡이 (중앙 무늬 시 옆으로 비킴)
  const px = c.hasCenterPat ? 0.14 * sb.sx : 0;
  b.add("ball", "plush", acc, px, bodyY - 0.06 * sb.sy, fz * 1.04, 0.38 * sb.sx, 0.22 * sb.sy, 0.16 * sb.sz);
  b.add("pill", "plush", tie, px + 0.1 * sb.sx, bodyY + 0.04 * sb.sy, fz * 1.12, 0.11, 0.22 * sb.sy, 0.11, 0, -0.14, -0.45);
  // 무릎·밑단 흙 패치 + 밑단 띠
  b.add("ball", "plush", acc, -0.2 * sb.sx, bodyY - 0.17 * sb.sy, fz * 1.06, 0.2 * sb.sx, 0.15 * sb.sy, 0.12, -0.35);
  b.add("ring", "plush", tie, 0, bodyY - 0.22 * sb.sy, 0, 0.74 * sb.sx, 0.73 * sb.sz, 0.45, 0, Math.PI / 2);
},
