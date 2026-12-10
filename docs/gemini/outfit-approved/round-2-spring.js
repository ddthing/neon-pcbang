// 의상 2차 봄 6파츠 (12-10 통과)
// 웹 제미나이가 그리고 테스트 서버 의상 미리보기(/outfit-lab.html)로 11종 확인을 통과한 최종본. 게임에 넣을 때 이 case 들을 쓴다.

// ── 머리 파츠 (drawCosmeticPartsHead) ──

case "cp_spr_berry_hood": {
  // 코랄빛 산딸기 후드 + 크림 얼굴 테두리 + 정수리 별 모양 초록 꼭지 잎·줄기 + 씨앗 점 5개
  b.add("dome", "plush", "#E2706F", 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  b.add("star", "plush", "#7AC08B", 0, y(1.78), -0.08, 0.72, 0.72, 0.16, 0, Math.PI / 2, 0);
  b.add("pill", "plush", "#6FAE88", 0, y(1.9), -0.08, 0.11, 0.22, 0.11, 0, 0.12, -0.15);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", C.cream, s * 0.42, y(1.62), -0.02, 0.09, 0.11, 0.08);
    b.add("ball", "plush", C.cream, s * 0.68, y(1.32), -0.05, 0.09, 0.11, 0.08);
  }
  b.add("ball", "plush", C.cream, 0, y(1.66), -0.46, 0.09, 0.11, 0.08);
  break;
}

case "cp_spr_frog_hood": {
  // 연두 개구리 후드 + 노란 얼굴 테두리 + 정수리 앞쪽 큰 개구리 눈 2개(눈두덩·흰자·눈동자)
  b.add("dome", "plush", "#9BCF8A", 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.butter, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", "#9BCF8A", s * 0.32, y(1.74), 0.04, 0.38, 0.36, 0.36);
    b.add("ball", "plush", C.white, s * 0.32, y(1.75), 0.12, 0.3, 0.3, 0.26);
    b.add("ball", "plush", C.plum, s * 0.32, y(1.75), 0.22, 0.15, 0.15, 0.1);
  }
  break;
}

// ── 몸·목 파츠 (drawCosmeticPartsBody) ──

case "cp_spr_daisy_coat": {
  // 하늘색 코트 + 작은 하얀 둥근 칼라 2장 + 가슴 큰 데이지(별 2장 겹쳐 10꽃잎, 지름 0.42) + 밑단 작은 데이지 2송이
  b.add("outfitShell", "plush", C.sky, 0, bodyY, 0, 0.78 * sb.sx, 0.61 * sb.sy, 0.78 * sb.sz);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", C.white, s * 0.13 * sb.sx, bodyY + 0.18 * sb.sy, fz * 0.98, 0.22 * sb.sx, 0.13 * sb.sy, 0.1, s * 0.35, -0.24, -s * 0.25);
  }
  // 가슴 정중앙 큰 데이지 (지름 0.42, 하얀 꽃잎 10장 효과 + 노란 꽃심)
  b.add("star", "plush", C.white, 0, bodyY + 0.01 * sb.sy, fz * 1.12, 0.42, 0.42, 0.06, 0, -0.22, 0);
  b.add("star", "plush", C.white, 0, bodyY + 0.01 * sb.sy, fz * 1.12, 0.42, 0.42, 0.06, 0, -0.22, Math.PI / 5);
  b.add("ball", "plush", C.butter, 0, bodyY + 0.01 * sb.sy, fz * 1.17, 0.14, 0.14, 0.08);
  // 밑단 양옆 작은 데이지 2송이 (5꽃잎 별 + 노란 꽃심)
  for (const s of [-1, 1]) {
    b.add("star", "plush", C.white, s * 0.24 * sb.sx, bodyY - 0.14 * sb.sy, fz * 1.12, 0.2, 0.2, 0.06, s * 0.52, -0.22, 0);
    b.add("ball", "plush", C.butter, s * 0.24 * sb.sx, bodyY - 0.14 * sb.sy, fz * 1.16, 0.08, 0.08, 0.06);
  }
  break;
}

case "cp_spr_lily_dress": {
  // 연한 민트 종 모양 원피스 + 하얀 물결 밑단 5개 + 어깨 초록 잎 2장 + 휘어진 줄기로 이은 방울꽃 3송이
  b.add("outfitShell", "plush", "#DCEFE3", 0, bodyY - 0.02 * sb.sy, 0, 0.88 * sb.sx, 0.66 * sb.sy, 0.88 * sb.sz);
  for (const a of [-1.3, -0.65, 0, 0.65, 1.3]) {
    b.add("ball", "plush", C.white, Math.sin(a) * 0.45 * sb.sx, bodyY - 0.2 * sb.sy, Math.cos(a) * 0.45 * sb.sz, 0.22 * sb.sx, 0.16 * sb.sy, 0.2 * sb.sz);
  }
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", C.leafGreen, s * 0.24 * sb.sx, bodyY + 0.06 * sb.sy, fz * 0.98, 0.22 * sb.sx, 0.34 * sb.sy, 0.09, s * 0.54, -0.22, -s * 2.75);
  }
  b.add("pill", "plush", "#6FAE88", 0, bodyY + 0.05 * sb.sy, fz * 1.17, 0.08, 0.32 * sb.sy, 0.07, 0, -0.24, 0.24);
  const bells = [
    [-0.08, 0.12, 1.15],
    [0.07, 0.03, 1.2],
    [-0.04, -0.06, 1.24],
  ];
  for (const [bx, by, bzMul] of bells) {
    b.add("ball", "plush", C.white, bx * sb.sx, bodyY + by * sb.sy, fz * bzMul, 0.15, 0.15, 0.12);
    b.add("dome", "plush", "#6FAE88", bx * sb.sx, bodyY + (by + 0.05) * sb.sy, fz * bzMul, 0.16, 0.08, 0.13);
  }
  break;
}

case "cp_spr_gingham_dress": {
  // 퍼진 A라인 연분홍 깅엄 원피스 + 하얀 가로·세로 체크 띠 + 둥근 칼라 + 작은 코랄 리본
  b.add("outfitShell", "plush", C.pink, 0, bodyY - 0.02 * sb.sy, 0, 0.84 * sb.sx, 0.65 * sb.sy, 0.84 * sb.sz);
  b.add("ring", "plush", C.white, 0, bodyY - 0.04 * sb.sy, 0, 0.85 * sb.sx, 0.85 * sb.sz, 0.42, 0, Math.PI / 2, 0);
  b.add("ring", "plush", C.white, 0, bodyY - 0.16 * sb.sy, 0, 0.91 * sb.sx, 0.91 * sb.sz, 0.42, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) {
    b.add("pill", "plush", C.white, s * 0.14 * sb.sx, bodyY - 0.09 * sb.sy, fz * 1.15, 0.08, 0.28 * sb.sy, 0.05, s * 0.32, -0.26, 0);
    b.add("ball", "plush", C.white, s * 0.14 * sb.sx, bodyY + 0.17 * sb.sy, fz * 0.98, 0.24 * sb.sx, 0.14 * sb.sy, 0.1, s * 0.35, -0.24, -s * 0.25);
    b.add("earCat", "plush", "#ED8E96", s * 0.1 * sb.sx, bodyY + 0.15 * sb.sy, fz * 1.05, 0.14, 0.14, 0.08, s * 0.25, -0.22, -s * 1.35);
  }
  b.add("ball", "plush", "#E2706F", 0, bodyY + 0.15 * sb.sy, fz * 1.07, 0.1, 0.1, 0.08);
  break;
}

case "cp_spr_frog_poncho": {
  // 넓게 퍼진 연두 판초 + 밑단 물결 5개 + 목 노란 끈·매듭 + 하늘색 물방울 무늬 3개
  b.add("outfitShell", "plush", "#9BCF8A", 0, bodyY - 0.01 * sb.sy, 0, 0.9 * sb.sx, 0.62 * sb.sy, 0.9 * sb.sz);
  for (const a of [-1.3, -0.65, 0, 0.65, 1.3]) {
    b.add("ball", "plush", "#85BE78", Math.sin(a) * 0.46 * sb.sx, bodyY - 0.19 * sb.sy, Math.cos(a) * 0.46 * sb.sz, 0.22 * sb.sx, 0.14 * sb.sy, 0.2 * sb.sz);
  }
  b.add("ball", "plush", C.butter, 0, bodyY + 0.17 * sb.sy, fz * 1.06, 0.12, 0.11, 0.1);
  for (const s of [-1, 1]) {
    b.add("pill", "plush", C.butter, s * 0.07 * sb.sx, bodyY + 0.06 * sb.sy, fz * 1.12, 0.08, 0.22 * sb.sy, 0.07, s * 0.18, -0.26, s * 0.22);
  }
  b.add("ball", "plush", C.sky, -0.18 * sb.sx, bodyY, fz * 1.12, 0.11, 0.14, 0.06, -0.42, -0.25, 0);
  b.add("ball", "plush", C.sky, 0.17 * sb.sx, bodyY - 0.04 * sb.sy, fz * 1.15, 0.11, 0.14, 0.06, 0.42, -0.25, 0);
  b.add("ball", "plush", C.sky, 0, bodyY - 0.11 * sb.sy, fz * 1.24, 0.11, 0.14, 0.06, 0, -0.25, 0);
  break;
}
