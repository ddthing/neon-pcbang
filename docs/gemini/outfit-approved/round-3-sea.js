// 의상 3차 바다 9파츠 (12-10 통과)
// 웹 제미나이가 그리고 테스트 서버 의상 미리보기(/outfit-lab.html)로 11종 확인을 통과한 최종본. 게임에 넣을 때 이 case 들을 쓴다.

// ── 머리 파츠 (drawCosmeticPartsHead) ──

case "cp_sea_whale_hood": {
  // 하늘·파랑 고래 후드 + 크림 테두리 + 정수리 위로 부채꼴 물줄기 3갈래·물방울
  b.add("dome", "plush", "#8FC2DE", 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  b.add("pill", "plush", C.white, 0, y(1.94), -0.04, 0.13, 0.34, 0.13);
  for (const s of [-1, 1]) {
    b.add("pill", "plush", C.sky, s * 0.18, y(1.92), -0.04, 0.12, 0.3, 0.12, 0, 0, -s * 0.62);
  }
  b.add("ball", "plush", C.iceGlow, 0, y(2.11), -0.04, 0.14, 0.11, 0.12);
  break;
}

case "cp_sea_orca_hood": {
  // 먹색 범고래 후드 + 옆머리 하얀 눈 무늬 2개(클로드가 위치·색 보정) + 뒤로 젖힌 큰 등지느러미
  b.add("dome", "plush", "#2E2A33", 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.white, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", C.white, s * 0.7, y(1.5), 0.12, 0.1, 0.17, 0.28, 0, 0, -s * 0.3);
  }
  b.add("earCat", "plush", "#2E2A33", 0, y(1.86), -0.34, 0.34, 0.46, 0.14, Math.PI / 2, 0, -0.35);
  break;
}

case "cp_sea_otter_hood": {
  // 따뜻한 밤색 해달 후드 + 넓은 크림 얼굴 털 테두리 + 옆면 낮은 둥근 귀 2개
  b.add("dome", "plush", "#9C7458", 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, y(1.13), 0.18, 1.44, 1.26, 1.25);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", "#9C7458", s * 0.64, y(1.42), -0.02, 0.24, 0.22, 0.18);
    b.add("ball", "plush", C.cream, s * 0.64, y(1.42), 0.06, 0.13, 0.12, 0.1);
  }
  break;
}

case "cp_sea_penguin_hood": {
  // 자두색 펭귄 후드 + 하얀 테두리 + 이마 위로 앞으로 튀어나온 노란 부리 챙
  b.add("dome", "plush", C.plum, 0, y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.white, 0, y(1.13), 0.17, 1.42, 1.24, 0.9);
  b.add("cone", "plush", "#F0B26A", 0, y(1.66), 0.34, 0.42, 0.36, 0.2, 0, Math.PI / 2 + 0.15, 0);
  b.add("ball", "plush", C.butter, 0, y(1.69), 0.24, 0.26, 0.12, 0.18);
  break;
}

// ── 몸·목 파츠 (drawCosmeticPartsBody) ──

case "cp_sea_whale_coat": {
  // 파랑 고래 코트 + 앞면 크림 배 줄무늬 3줄 + 뒤쪽 수평 V자 고래 꼬리지느러미
  b.add("outfitShell", "plush", "#8FC2DE", 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("pill", "plush", C.cream, 0, bodyY + 0.08 * sb.sy, 0.38 * sb.sz, 0.09, 0.42 * sb.sx, 0.07, 0, -0.22, Math.PI / 2);
  b.add("pill", "plush", C.cream, 0, bodyY - 0.03 * sb.sy, 0.41 * sb.sz, 0.09, 0.46 * sb.sx, 0.07, 0, -0.22, Math.PI / 2);
  b.add("pill", "plush", C.cream, 0, bodyY - 0.14 * sb.sy, 0.44 * sb.sz, 0.09, 0.48 * sb.sx, 0.07, 0, -0.22, Math.PI / 2);
  b.add("pill", "plush", "#8FC2DE", 0, bodyY - 0.12 * sb.sy, bz - 0.08 * sb.sz, 0.15, 0.24 * sb.sz, 0.14, 0, Math.PI / 2 - 0.2, 0);
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", "#78AFCF", s * 0.18 * sb.sx, bodyY - 0.14 * sb.sy, bz - 0.24 * sb.sz, 0.24 * sb.sx, 0.32 * sb.sz, 0.09, -s * 0.75, -Math.PI / 2 + 0.15, 0);
  }
  break;
}

case "cp_sea_orca_coat": {
  // 먹색 범고래 코트 + 앞면 큰 하얀 배 타원 + 뒤쪽 뾰족한 수평 V자 꼬리지느러미
  b.add("outfitShell", "plush", "#2E2A33", 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("ball", "plush", C.white, 0, bodyY - 0.03 * sb.sy, fz * 0.96, 0.48 * sb.sx, 0.44 * sb.sy, 0.22, 0, -0.22, 0);
  b.add("pill", "plush", "#2E2A33", 0, bodyY - 0.12 * sb.sy, bz - 0.08 * sb.sz, 0.14, 0.26 * sb.sz, 0.13, 0, Math.PI / 2 - 0.2, 0);
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", "#2E2A33", s * 0.19 * sb.sx, bodyY - 0.14 * sb.sy, bz - 0.26 * sb.sz, 0.2 * sb.sx, 0.36 * sb.sz, 0.09, -s * 0.8, -Math.PI / 2 + 0.15, 0);
  }
  break;
}

case "cp_sea_turtle_coat": {
  // 연두 바다거북 코트 + 앞면 크림 배판 + 등 뒤 갈색 등껍질·크림 테두리·밝은 등판 5개
  b.add("outfitShell", "plush", C.leafGreen, 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("ball", "plush", C.cream, 0, bodyY - 0.02 * sb.sy, fz * 0.98, 0.42 * sb.sx, 0.46 * sb.sy, 0.18, 0, -0.22, 0);
  b.add("pill", "plush", "#E6D5B8", 0, bodyY - 0.02 * sb.sy, fz * 1.15, 0.08, 0.34 * sb.sx, 0.06, 0, -0.22, Math.PI / 2);
  b.add("dome", "plush", C.woodDeep, 0, bodyY, bz + 0.06 * sb.sz, 0.68 * sb.sx, 0.44 * sb.sz, 0.56 * sb.sy, 0, -Math.PI / 2, 0);
  b.add("ring", "plush", C.cream, 0, bodyY, bz + 0.02 * sb.sz, 0.72 * sb.sx, 0.6 * sb.sy, 0.42);
  b.add("disc", "plush", C.woodWarm, 0, bodyY, bz - 0.16 * sb.sz, 0.22 * sb.sx, 0.06, 0.2 * sb.sy, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) {
    for (const dy of [0.14, -0.14]) {
      b.add("disc", "plush", C.woodWarm, s * 0.18 * sb.sx, bodyY + dy * sb.sy, bz - 0.12 * sb.sz, 0.17 * sb.sx, 0.06, 0.16 * sb.sy, -s * 0.42, Math.PI / 2 + dy * 2.2, 0);
    }
  }
  break;
}

case "cp_sea_otter_coat": {
  // 밤색 해달 코트 + 크림 가슴털 + 가슴에 안은 분홍 조개(반구 2개) + 뒤쪽 짧은 통통 꼬리
  b.add("outfitShell", "plush", "#9C7458", 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("ball", "plush", C.cream, 0, bodyY + 0.01 * sb.sy, fz * 0.94, 0.5 * sb.sx, 0.44 * sb.sy, 0.22, 0, -0.22, 0);
  b.add("dome", "plush", C.pink, 0, bodyY - 0.02 * sb.sy, fz * 1.24, 0.26, 0.14, 0.24, 0, Math.PI / 2 - 0.2, 0);
  b.add("dome", "plush", C.pinkDeep, 0, bodyY - 0.02 * sb.sy, fz * 1.24, 0.26, 0.12, 0.24, 0, -Math.PI / 2 - 0.2, 0);
  b.add("ball", "plush", C.pinkDeep, 0, bodyY - 0.12 * sb.sy, fz * 1.28, 0.12, 0.08, 0.08);
  b.add("pill", "plush", "#9C7458", 0, bodyY - 0.12 * sb.sy, bz - 0.1 * sb.sz, 0.2 * sb.sx, 0.34 * sb.sz, 0.18, 0, Math.PI / 2 + 0.25, 0);
  break;
}

case "cp_sea_penguin_coat": {
  // 자두색 펭귄 코트 + 세로로 긴 하얀 배 + 가슴 위 노란 나비넥타이 + 뒤쪽 짧은 삼각 꼬리
  b.add("outfitShell", "plush", C.plum, 0, bodyY, 0, 0.78 * sb.sx, 0.6 * sb.sy, 0.78 * sb.sz);
  b.add("ball", "plush", C.white, 0, bodyY - 0.02 * sb.sy, fz * 0.96, 0.44 * sb.sx, 0.5 * sb.sy, 0.22, 0, -0.22, 0);
  b.add("ball", "plush", "#F0B26A", 0, bodyY + 0.14 * sb.sy, fz * 1.22, 0.11, 0.1, 0.08);
  for (const s of [-1, 1]) {
    b.add("earCat", "plush", C.butter, s * 0.12 * sb.sx, bodyY + 0.14 * sb.sy, fz * 1.2, 0.16, 0.16, 0.08, s * 0.25, -0.2, -s * 1.35);
  }
  b.add("earCat", "plush", C.plum, 0, bodyY - 0.14 * sb.sy, bz - 0.08 * sb.sz, 0.2 * sb.sx, 0.22 * sb.sy, 0.12, 0, -0.85, Math.PI);
  break;
}
