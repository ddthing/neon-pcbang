// 의상 1차 겨울 8파츠 (12-10 통과)
// 웹 제미나이가 그리고 테스트 서버 의상 미리보기(/outfit-lab.html)로 11종 확인을 통과한 최종본. 게임에 넣을 때 이 case 들을 쓴다.

// ── 머리 파츠 (drawCosmeticPartsHead) ──

case "cp_win_sheep_hood": {
  // 진한 크림(#EADCC6) 후드 + 밝은 흰색 테두리·이마 털 뭉치로 대비 + 바깥(x ±0.74)으로 꺼낸 처진 양 귀·연분홍 안쪽
  b.add("dome", "plush", "#EADCC6", 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.white, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  b.add("ball", "plush", C.white, 0, y(1.74), 0.15, 0.44, 0.26, 0.28);
  for (const s of [-1, 1]) {
    b.add("ring", "plush", "#D9B98F", s * 0.72, y(1.26), 0.02, 0.34, 0.34, 0.55, s * 1.15, 0, 0);
    b.add("earCat", "plush", "#EADCC6", s * 0.74, y(0.96), 0.05, 0.28, 0.36, 0.14, s * 0.25, 0, -s * 2.4);
    b.add("earCat", "plush", C.pink, s * 0.75, y(0.96), 0.11, 0.16, 0.22, 0.08, s * 0.25, 0, -s * 2.4);
  }
  break;
}

case "cp_win_bear_hood": {
  // 따뜻한 갈색 곰 후드 + 얼굴 크림 테두리 + 후드 겉면 둥근 곰 귀 2개
  b.add("dome", "plush", C.woodDeep, 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", C.woodDeep, s * 0.46, y(1.64), -0.04, 0.36, 0.34, 0.24, 0, 0, -s * 0.25);
    b.add("ball", "plush", C.cream, s * 0.46, y(1.63), 0.05, 0.21, 0.2, 0.12, 0, 0, -s * 0.25);
  }
  break;
}

// ── 몸·목 파츠 (drawCosmeticPartsBody) ──

case "cp_win_nordic_knit": {
  // 크림 띠 앞면(z ≈ 0.43 * sb.sz) 바깥으로 코랄 눈꽃 3개·진분홍 하트 2개를 확실히 돌출
  b.add("outfitShell", "plush", "#5E8F78", 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("ring", "plush", C.cream, 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.72, 0, Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, bodyY + 0.04 * sb.sy, 0, 0.77 * sb.sx, 0.77 * sb.sz, 1.15, 0, Math.PI / 2, 0);
  b.add("star", "plush", "#E2706F", 0, bodyY + 0.04 * sb.sy, 0.465 * sb.sz, 0.16, 0.16, 0.06);
  for (const s of [-1, 1]) {
    b.add("heart", "plush", C.pinkDeep, s * 0.16 * sb.sx, bodyY + 0.04 * sb.sy, 0.44 * sb.sz, 0.15, 0.15, 0.06, s * 0.36, 0, 0);
    b.add("star", "plush", "#E2706F", s * 0.3 * sb.sx, bodyY + 0.04 * sb.sy, 0.37 * sb.sz, 0.15, 0.15, 0.06, s * 0.72, 0, 0);
  }
  b.add("ring", "plush", C.cream, 0, bodyY - 0.19 * sb.sy, 0, 0.86 * sb.sx, 0.86 * sb.sz, 0.45, 0, Math.PI / 2, 0);
  break;
}

case "cp_win_ribbon_cape": {
  // 크림 원피스 위에 라벤더 짧은 케이프로 확실히 구분 + 리본 끝에 밀착한 하얀 폼폼 2개
  b.add("outfitShell", "plush", C.cream, 0, bodyY - 0.02 * sb.sy, 0, 0.82 * sb.sx, 0.65 * sb.sy, 0.82 * sb.sz);
  b.add("outfitShell", "plush", C.lavender, 0, bodyY + 0.11 * sb.sy, 0, 0.9 * sb.sx, 0.3 * sb.sy, 0.88 * sb.sz);
  b.add("ring", "plush", C.white, 0, bodyY + 0.01 * sb.sy, 0, 0.96 * sb.sx, 0.96 * sb.sz, 0.32, 0, Math.PI / 2, 0);
  b.add("ball", "plush", "#E2706F", 0, bodyY + 0.17 * sb.sy, fz * 1.08, 0.15, 0.14, 0.12);
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", "#ED8E96", s * 0.16 * sb.sx, bodyY + 0.17 * sb.sy, fz * 1.06, 0.24, 0.24, 0.1, s * 0.3, -0.2, -s * 1.35);
    b.add("pill", "plush", "#E2706F", s * 0.1 * sb.sx, bodyY + 0.02 * sb.sy, fz * 1.1, 0.1, 0.26 * sb.sy, 0.08, s * 0.28, -0.2, s * 0.28);
    b.add("ball", "plush", C.white, s * 0.14 * sb.sx, bodyY - 0.1 * sb.sy, fz * 1.14, 0.12, 0.12, 0.12);
  }
  break;
}

case "cp_win_sheep_coat": {
  // 한 톤 진한 크림(#EADCC6) 코트 바탕 위에 밝은 흰색 양털 뭉치 5개로 대비 + 코랄 꽃 자수·리본
  b.add("outfitShell", "plush", "#EADCC6", 0, bodyY, 0, 0.8 * sb.sx, 0.62 * sb.sy, 0.8 * sb.sz);
  b.add("ball", "plush", C.white, 0, bodyY - 0.18 * sb.sy, fz * 1.12, 0.28 * sb.sx, 0.18 * sb.sy, 0.2 * sb.sz);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", C.white, s * 0.28 * sb.sx, bodyY + 0.15 * sb.sy, 0.04 * sb.sz, 0.24 * sb.sx, 0.18 * sb.sy, 0.24 * sb.sz);
    b.add("ball", "plush", C.white, s * 0.26 * sb.sx, bodyY - 0.17 * sb.sy, fz * 0.86, 0.26 * sb.sx, 0.18 * sb.sy, 0.22 * sb.sz);
    b.add("star", "plush", "#ED8E96", s * 0.16 * sb.sx, bodyY - 0.01 * sb.sy, fz * 1.07, 0.16, 0.16, 0.06, s * 0.42, -0.22, 0);
    b.add("ball", "plush", C.butter, s * 0.16 * sb.sx, bodyY - 0.01 * sb.sy, fz * 1.12, 0.08, 0.08, 0.06);
    b.add("earCat", "plush", "#E2706F", s * 0.11 * sb.sx, bodyY + 0.19 * sb.sy, fz * 1.01, 0.18, 0.18, 0.09, s * 0.2, -0.2, -s * 1.35);
  }
  break;
}

case "cp_win_ginger_knit": {
  // 귀리색 니트 + 코랄 칼라 + 가슴 폭 절반을 채우는 큰 진저브레드맨과 아이싱 단추 2개
  b.add("outfitShell", "plush", "#EAD9C0", 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("ring", "plush", "#E2706F", 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.68, 0, Math.PI / 2, 0);
  b.add("ball", "plush", "#C98B5A", 0, bodyY + 0.08 * sb.sy, fz * 1.05, 0.18 * sb.sx, 0.17 * sb.sy, 0.09);
  b.add("pill", "plush", "#C98B5A", 0, bodyY - 0.04 * sb.sy, fz * 1.11, 0.19 * sb.sx, 0.18 * sb.sy, 0.09, 0, -0.22, 0);
  for (const s of [-1, 1]) {
    b.add("pill", "plush", "#C98B5A", s * 0.14 * sb.sx, bodyY - 0.01 * sb.sy, fz * 1.05, 0.09, 0.18 * sb.sx, 0.07, s * 0.35, -0.2, -s * 1.15);
    b.add("pill", "plush", "#C98B5A", s * 0.08 * sb.sx, bodyY - 0.14 * sb.sy, fz * 1.14, 0.09, 0.16 * sb.sy, 0.07, s * 0.2, -0.22, -s * 0.35);
  }
  b.add("ball", "plush", C.white, 0, bodyY - 0.01 * sb.sy, fz * 1.18, 0.08, 0.08, 0.06);
  b.add("ball", "plush", C.white, 0, bodyY - 0.08 * sb.sy, fz * 1.21, 0.08, 0.08, 0.06);
  break;
}

case "cp_win_check_muffler": {
  // 코트·니트 위에 넉넉히 감기는 2중 코랄·크림 머플러 + 길이 다른 끝자락 2개·술
  b.add("ring", "plush", "#E2706F", 0, bodyY + 0.18 * sb.sy, 0, 0.76 * sb.sx, 0.76 * sb.sz, 0.76, 0, Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, bodyY + 0.22 * sb.sy, 0, 0.74 * sb.sx, 0.74 * sb.sz, 0.62, 0, Math.PI / 2, 0);
  b.add("pill", "plush", "#E2706F", 0.15 * sb.sx, bodyY - 0.01 * sb.sy, fz * 1.16, 0.18, 0.38 * sb.sy, 0.1, 0.35, -0.22, 0.16);
  b.add("pill", "plush", C.cream, -0.08 * sb.sx, bodyY + 0.03 * sb.sy, fz * 1.15, 0.17, 0.28 * sb.sy, 0.1, -0.18, -0.24, -0.22);
  b.add("box", "plush", C.cream, 0.16 * sb.sx, bodyY - 0.03 * sb.sy, fz * 1.18, 0.13, 0.09, 0.09, 0.35, -0.22, 0.16);
  b.add("box", "plush", C.cream, 0.19 * sb.sx, bodyY - 0.17 * sb.sy, fz * 1.22, 0.13, 0.08, 0.08, 0.35, -0.22, 0.16);
  b.add("box", "plush", "#E2706F", -0.12 * sb.sx, bodyY - 0.09 * sb.sy, fz * 1.2, 0.12, 0.08, 0.08, -0.18, -0.24, -0.22);
  break;
}

case "cp_win_bear_duffle": {
  // 갈색 더플코트 + 가로 크림 토글 단추·고리 3쌍 + 밑단 2줄 체크 띠 + 뒤 크림 곰 꼬리
  b.add("outfitShell", "plush", C.woodDeep, 0, bodyY - 0.01 * sb.sy, 0, 0.8 * sb.sx, 0.63 * sb.sy, 0.8 * sb.sz);
  const rows = [
    [0.11, 1.03, 1.08],
    [0, 1.1, 1.15],
    [-0.11, 1.17, 1.22],
  ];
  for (const [dy, z1, z2] of rows) {
    b.add("pill", "plush", C.cocoa, 0, bodyY + dy * sb.sy, fz * z1, 0.08, 0.22 * sb.sx, 0.06, 0, -0.22, Math.PI / 2);
    b.add("pill", "plush", C.cream, 0, bodyY + dy * sb.sy, fz * z2, 0.09, 0.15 * sb.sx, 0.08, 0, -0.22, Math.PI / 2);
  }
  b.add("ring", "plush", C.cocoa, 0, bodyY - 0.16 * sb.sy, 0, 0.87 * sb.sx, 0.87 * sb.sz, 0.52, 0, Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, bodyY - 0.2 * sb.sy, 0, 0.89 * sb.sx, 0.89 * sb.sz, 0.42, 0, Math.PI / 2, 0);
  b.add("ball", "plush", C.cream, 0, bodyY - 0.1 * sb.sy, bz - 0.06 * sb.sz, 0.22, 0.22, 0.22);
  break;
}
