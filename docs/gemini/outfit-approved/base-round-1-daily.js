// 기본 옷 다시 그리기 1차 「일상」 4벌 통과 (12-10). 게임에 넣을 때 CHARACTER_MODELS 에 넣고 함수에 plainCloth = true 를 단다(옷감 무늬 끔).
// 웹 제미나이가 그리고 테스트 서버 의상 미리보기로 11종 앞·옆·뒤 확인. 4벌 모두 통과(기본 멜빵은 1회 수정). 12-10 클로드: 멜빵 2벌의 세로 고리 끈이 어깨 앞뒤로 튀어나와 다른 옷 위로 비쳐서 몸에 붙는 납작한 띠(pill)로 바꿈.

outfit_overalls(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 위 밝은 티셔츠 껍질(어깨·윗가슴 넓게 노출) + 아래 짧은 멜빵바지 껍질 (2겹)
  c.shell({ sx: 0.68, sy: 0.56, sz: 0.68, dy: 0.02 }, acc);
  c.shell({ sx: 0.72, sy: 0.28, sz: 0.72, dy: -0.14 });
  // 작고 낮춘 가슴 앞판
  if (!c.hasCenterPat) {
    b.add("ball", "plush", c.look.outfit, 0, bodyY - 0.04 * sb.sy, fz * 0.96, 0.3 * sb.sx, 0.2 * sb.sy, 0.22 * sb.sz);
  }
  // 멜빵 끈: 고리 대신 몸에 붙는 납작한 띠 — 앞 2줄(앞판 모서리 → 어깨) + 등 1줄(Y자 뒤판) (클로드: 고리가 어깨 앞뒤로 동그랗게 튀어나와서)
  for (let s = -1; s <= 1; s += 2) {
    b.add("pill", "plush", sub, s * 0.13 * sb.sx, bodyY + 0.13 * sb.sy, 0.26 * sb.sz, 0.17, 0.3 * sb.sy, 0.08, 0, -0.55, 0);
    b.add("ball", "plush", tie, s * 0.13 * sb.sx, bodyY + 0.04 * sb.sy, fz * 1.1, 0.13, 0.13, 0.1);
  }
  b.add("pill", "plush", sub, 0, bodyY + 0.06 * sb.sy, -0.31 * sb.sz, 0.2, 0.38 * sb.sy, 0.08, 0, 0.3, 0);
},

outfit_overalls_daily(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 위 밝은 이너 껍질 + 아래 퍼지는 청멜빵 원피스 껍질 (2겹)
  c.shell({ sx: 0.66, sy: 0.52, sz: 0.66, dy: 0.04 }, acc);
  c.shell({ sx: 0.76, sy: 0.54, sz: 0.76, dy: -0.08, hem: true });
  // 허리 구분 띠 + 치마 밑단 포인트 띠
  b.add("ring", "plush", sub, 0, bodyY + 0.03 * sb.sy, 0, 0.75 * sb.sx, 0.75 * sb.sz, 0.5, 0, Math.PI / 2);
  b.add("ring", "plush", tie, 0, bodyY - 0.24 * sb.sy, 0, 0.84 * sb.sx, 0.84 * sb.sz, 0.55, 0, Math.PI / 2);
  // 비대칭 한쪽 어깨끈(몸에 붙는 납작한 띠: 앞 1줄 + 등 1줄, 클로드: 고리가 어깨 앞뒤로 튀어나와서) + 큰 단추
  b.add("pill", "plush", sub, 0.16 * sb.sx, bodyY + 0.13 * sb.sy, 0.26 * sb.sz, 0.17, 0.3 * sb.sy, 0.08, 0, -0.55, -0.1);
  b.add("pill", "plush", sub, 0.12 * sb.sx, bodyY + 0.06 * sb.sy, -0.31 * sb.sz, 0.2, 0.38 * sb.sy, 0.08, 0, 0.3, 0.25);
  b.add("ball", "plush", tie, 0.16 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.1, 0.15, 0.15, 0.1);
  // 큰 둥근 주머니 (가슴 중앙 무늬가 있으면 옆으로 비킴)
  const px = c.hasCenterPat ? -0.16 * sb.sx : 0;
  const pz = c.hasCenterPat ? fz * 1.02 : fz * 1.1;
  b.add("ball", "plush", sub, px, bodyY - 0.05 * sb.sy, pz, 0.34 * sb.sx, 0.24 * sb.sy, 0.16 * sb.sz);
},

outfit_hoodie(b, c, K) {
  const { sb, bodyY, fz, sub, acc, tie } = c;
  // 넉넉한 후드티 껍질
  c.shell({ sx: 0.76, sy: 0.6, sz: 0.75, dy: 0.01 });
  // 등 뒤 크게 접힌 후드 덩어리 + 안감 롤
  b.add("ball", "plush", sub, 0, bodyY + 0.15 * sb.sy, -0.35 * sb.sz, 0.56 * sb.sx, 0.26 * sb.sy, 0.34 * sb.sz, 0, 0.25);
  b.add("ball", "plush", acc, 0, bodyY + 0.17 * sb.sy, -0.31 * sb.sz, 0.4 * sb.sx, 0.14 * sb.sy, 0.24 * sb.sz, 0, 0.25);
  // 목 깃 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", sub, 0, bodyY + 0.2 * sb.sy, -0.02 * sb.sz, 0.64 * sb.sx, 0.64 * sb.sz, 0.6, 0, Math.PI / 2);
  }
  // 앞 후드 끈 2줄
  for (let s = -1; s <= 1; s += 2) {
    b.add("pill", "plush", tie, s * 0.13 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.12, 0.12, 0.24 * sb.sy, 0.11, 0, -0.14, s * 0.08);
  }
  // 가로로 긴 앞 캥거루 주머니 + 밑단 시보리
  b.add("ball", "plush", sub, 0, bodyY - 0.11 * sb.sy, fz * 1.05, 0.46 * sb.sx, 0.2 * sb.sy, 0.16 * sb.sz);
  b.add("ring", "plush", tie, 0, bodyY - 0.21 * sb.sy, 0, 0.74 * sb.sx, 0.73 * sb.sz, 0.55, 0, Math.PI / 2);
},

outfit_pajama(b, c, K) {
  const { sb, bodyY, fz, acc, tie } = c;
  // 길고 통통한 잠옷 껍질
  c.shell({ sx: 0.74, sy: 0.66, sz: 0.73, dy: -0.04 });
  // 과장된 큰 둥근 잠옷 칼라 (목 장식 없을 때만)
  if (!c.hasNeckAcc) {
    b.add("ring", "plush", acc, 0, bodyY + 0.2 * sb.sy, -0.02 * sb.sz, 0.66 * sb.sx, 0.66 * sb.sz, 0.55, 0, Math.PI / 2);
    for (let s = -1; s <= 1; s += 2) {
      b.add("ball", "plush", acc, s * 0.18 * sb.sx, bodyY + 0.18 * sb.sy, fz * 0.72, 0.34 * sb.sx, 0.12 * sb.sy, 0.28 * sb.sz, s * 0.3, 0.28, -s * 0.22);
    }
  }
  // 앞 세로 단추 3개 (가슴 중앙 무늬가 있으면 가운데 단추 생략)
  const btns = [
    [bodyY + 0.08 * sb.sy, fz * 1.12],
    [bodyY - 0.03 * sb.sy, fz * 1.16],
    [bodyY - 0.14 * sb.sy, fz * 1.2],
  ];
  for (let i = 0; i < btns.length; i++) {
    if (c.hasCenterPat && i === 1) continue;
    b.add("ball", "plush", tie, 0, btns[i][0], btns[i][1], 0.13, 0.13, 0.11);
  }
  // 옆 가슴 주머니
  b.add("ball", "plush", acc, 0.22 * sb.sx, bodyY - 0.02 * sb.sy, fz * 0.96, 0.2 * sb.sx, 0.18 * sb.sy, 0.12 * sb.sz);
},
