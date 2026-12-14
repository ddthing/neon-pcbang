// 웹 제미나이 의상 7차 답 (12-14). 머리 파츠만 먼저 받음. 클로드 안과 비교용
case "cp_sorry_apple_hat": {
  // 빨간 사과 본체 + 꼭대기 오목한 그늘
  b.add("ball", "plush", "#E2706F", 0, y(1.56), -0.02, 1.48, 0.92, 1.38);
  b.add("disc", "plush", "#C9585A", 0, y(2.01), -0.02, 0.36, 0.06, 0.34);
  // 갈색 꼭지 + 왼쪽 위 초록 잎
  b.add("pill", "plush", C.cocoa, 0.02, y(2.14), -0.02, 0.16, 0.34, 0.16, 0, 0, -0.18);
  b.add("earCat", "plush", C.carrotLeaf, -0.20, y(2.11), 0.02, 0.36, 0.44, 0.10, -0.25, 0.15, 0.98);
  // 앞 오른쪽(45도) 한입 베어 문 크림 과육 + 이빨 자국 굴곡
  b.add("ball", "plush", "#F6E6BE", 0.44, y(1.62), 0.46, 0.38, 0.38, 0.18, 0.68, -0.18, 0);
  b.add("ball", "plush", "#F6E6BE", 0.34, y(1.74), 0.51, 0.22, 0.20, 0.14, 0.68, -0.18, 0);
  b.add("ball", "plush", "#F6E6BE", 0.55, y(1.53), 0.41, 0.22, 0.20, 0.14, 0.68, -0.18, 0);
  // 베어 문 자리 안에서 고개 내민 분홍 꼬마 지렁이 (몸 2마디 + 동그란 얼굴 + 눈 2개)
  b.add("ball", "plush", "#E892A0", 0.46, y(1.62), 0.51, 0.17, 0.16, 0.17);
  b.add("ball", "plush", "#F2A3AE", 0.54, y(1.68), 0.58, 0.18, 0.17, 0.18);
  b.add("ball", "plush", "#F7B4BE", 0.60, y(1.77), 0.64, 0.23, 0.21, 0.22);
  b.add("ball", "plush", C.plum, 0.56, y(1.79), 0.74, 0.065, 0.065, 0.05);
  b.add("ball", "plush", C.plum, 0.67, y(1.79), 0.73, 0.065, 0.065, 0.05);
  break;
}

// 몸 파츠 (두 번째 답)
case "cp_sorry_tanghulu_suit": {
  // 빨간 사과탕후루 몸통
  b.add("outfitShell", "plush", "#E2706F", 0, bodyY, 0, 0.80 * sb.sx, 0.62 * sb.sy, 0.80 * sb.sz);
  // 설탕 코팅 하이라이트 (보는 쪽 왼쪽 위 긴 줄 2개 + 작은 점 1개)
  b.add("pill", "plush", C.white, 0.14 * sb.sx, bodyY + 0.02 * sb.sy, fz + 0.01 * sb.sz, 0.09 * sb.sx, 0.24 * sb.sy, 0.05 * sb.sz, 0.38, -0.18, 0.12);
  b.add("pill", "plush", C.cream, 0.04 * sb.sx, bodyY + 0.08 * sb.sy, fz + 0.01 * sb.sz, 0.06 * sb.sx, 0.14 * sb.sy, 0.045 * sb.sz, 0.12, -0.18, 0.06);
  b.add("ball", "plush", C.white, 0.18 * sb.sx, bodyY - 0.11 * sb.sy, fz + 0.04 * sb.sz, 0.08 * sb.sx, 0.08 * sb.sy, 0.06 * sb.sz);
  // 밑단에 고인 설탕 테두리 + 방울 3개
  b.add("ring", "plush", C.cream, 0, bodyY - 0.20 * sb.sy, 0, 0.85 * sb.sx, 0.85 * sb.sz, 0.55 * sb.sy, 0, Math.PI / 2, 0);
  b.add("pill", "plush", C.white, 0, bodyY - 0.22 * sb.sy, 0.42 * sb.sz, 0.10 * sb.sx, 0.11 * sb.sy, 0.08 * sb.sz);
  b.add("ball", "plush", C.cream, 0.26 * sb.sx, bodyY - 0.22 * sb.sy, 0.33 * sb.sz, 0.10 * sb.sx, 0.10 * sb.sy, 0.09 * sb.sz);
  b.add("ball", "plush", C.cream, -0.24 * sb.sx, bodyY - 0.21 * sb.sy, 0.35 * sb.sz, 0.09 * sb.sx, 0.10 * sb.sy, 0.08 * sb.sz);
  // 목둘레 사과 꼭지 + 초록 잎 (턱 아래에 밀착)
  b.add("pill", "plush", C.cocoa, 0, bodyY + 0.19 * sb.sy, fz - 0.03 * sb.sz, 0.10 * sb.sx, 0.14 * sb.sy, 0.09 * sb.sz, 0, 0.25, 0.22);
  b.add("earCat", "plush", C.carrotLeaf, -0.14 * sb.sx, bodyY + 0.17 * sb.sy, fz - 0.02 * sb.sz, 0.26 * sb.sx, 0.30 * sb.sy, 0.08 * sb.sz, -0.35, -0.15, 1.15);
  // 등 아래로 비스듬히 뻗어 나온 탕후루 나무 꼬치 (꼬리 자리, 뾰족한 끝)
  b.add("cyl", "plush", C.woodWarm, 0, bodyY - 0.13 * sb.sy, bz - 0.18 * sb.sz, 0.08, 0.50, 0.08, 0, -1.87, 0);
  b.add("cone", "plush", C.woodDeep, 0, bodyY - 0.228 * sb.sy, bz - 0.496 * sb.sz, 0.085, 0.16, 0.085, 0, -1.87, 0);
  break;
}
