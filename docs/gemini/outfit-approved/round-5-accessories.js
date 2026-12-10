// 의상 5차 「악세사리 4종 다시 그리기」 제미나이 답 (2026-12-10 클로드 검수 통과). 4종 모두 원안 그대로(14번 눈 가리는 바이저는 사용자 선택, 7부품). 게임 반영: public/tycoon-character-models.mjs
acc5_body(b, c, K) {
  const { sb, bodyY, fz } = c;
  // 가슴 큰 파스텔 카메라 본체 + 앞으로 튀어나온 큰 렌즈 (2개, 끈 생략)
  b.add("ball", "plush", K.PALETTE.wall, 0.04 * sb.sx, bodyY + 0.01 * sb.sy, fz + 0.05, 0.46, 0.3, 0.18, 0, -0.14, 0);
  b.add("cyl", "plush", K.PALETTE.plum, 0.04 * sb.sx, bodyY, fz + 0.15, 0.25, 0.14, 0.25, 0, Math.PI / 2 - 0.14, 0);
},
acc5_hand(b, c, K) {
  if (c.side > 0) return;
  const { hx, hy, hz } = c;
  // 왼손에 든 피크닉 바구니: 버들색 몸통 + 아치 손잡이 + 위로 살짝 보이는 체크 천 (3개)
  b.add("ball", "plush", "#DFB88C", hx, hy - 0.19, hz + 0.04, 0.28, 0.22, 0.24);
  b.add("band", "plush", K.PALETTE.woodDeep, hx, hy - 0.1, hz + 0.04, 0.26, 0.22, 0.22);
  b.add("ball", "plush", "#ED8E96", hx, hy - 0.1, hz + 0.04, 0.22, 0.11, 0.18);
},
acc10_body(b, c, K) {
  const { sb, bodyY, fz } = c;
  // 어깨 밖으로 크게 펼친 하늘·라벤더 나비 날개 4장 + 등 가운데 버터 매듭 (5개)
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", K.PALETTE.sky, s * 0.46 * sb.sx, bodyY + 0.2 * sb.sy, -fz - 0.06, 0.44 * sb.sx, 0.62 * sb.sy, 0.1, -s * 0.25, -0.15, -s * 1.05);
    b.add("earCat", "plush", K.PALETTE.lavender, s * 0.36 * sb.sx, bodyY - 0.04 * sb.sy, -fz - 0.07, 0.32 * sb.sx, 0.44 * sb.sy, 0.1, -s * 0.22, -0.1, -s * 2.15);
  }
  b.add("ball", "plush", K.PALETTE.butter, 0, bodyY + 0.08 * sb.sy, -fz - 0.06, 0.2 * sb.sx, 0.22 * sb.sy, 0.14);
},
acc13_body(b, c, K) {
  const { sb, bodyY, fz } = c;
  // PC방 알바 앞치마: 버터 앞치마 판 + 목 끈 2줄 + 배 큰 금색 주머니 + 가슴 큰 별 배지 (5개)
  b.add("ball", "plush", "#F7E3A8", 0, bodyY - 0.04 * sb.sy, fz * 0.58, 0.52 * sb.sx, 0.56 * sb.sy, 0.46 * sb.sz, 0, -0.1, 0);
  for (const s of [-1, 1]) {
    b.add("pill", "plush", "#E6C265", s * 0.15 * sb.sx, bodyY + 0.16 * sb.sy, fz * 0.98, 0.11, 0.22 * sb.sy, 0.08, s * 0.2, -0.22, s * 0.22);
  }
  b.add("ball", "plush", "#E6C265", 0, bodyY - 0.15 * sb.sy, fz * 1.18, 0.36 * sb.sx, 0.18 * sb.sy, 0.14 * sb.sz, 0, -0.1, 0);
  b.add("star", "plush", "#E5A54B", 0, bodyY + 0.06 * sb.sy, fz * 1.3, 0.22, 0.22, 0.1, 0, -0.12, 0);
},
acc14_face(b, c, K) {
  // 머리에 밀착한 라벤더 머리띠 + 바깥 라벤더·안쪽 분홍 2겹 고양이 귀 + 눈을 덮는 네모 바이저 (7개)
  b.add("band", "plush", K.PALETTE.lavender, 0, c.y(1.08), 0.04, 1.18, 0.94, 0.85);
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", K.PALETTE.lavender, s * 0.38, c.y(1.58), 0.04, 0.36, 0.36, 0.16, 0, 0, -s * 0.34);
    b.add("earCat", "plush", K.PALETTE.pink, s * 0.38, c.y(1.56), 0.1, 0.2, 0.21, 0.1, 0, 0, -s * 0.34);
  }
  b.add("box", "plush", K.PALETTE.lavender, 0, c.y(1.12), c.faceZ - 0.03, 0.92, 0.28, 0.22);
  b.add("box", "glow", K.PALETTE.mint, 0, c.y(1.12), c.faceZ + 0.01, 0.82, 0.19, 0.18);
},