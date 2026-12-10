// 의상 4차 가을 7파츠 (12-10 통과)
// 웹 제미나이가 그리고 테스트 서버 의상 미리보기(/outfit-lab.html)로 11종 확인을 통과한 최종본. 게임에 넣을 때 이 case 들을 쓴다.

// ── 머리 파츠 (drawCosmeticPartsHead) ──

case "cp_aut_redcap_hat": {
  // 큰 코랄 버섯 갓 + 갓 밑 크림 주름 테두리 + 갓 위 크림 점 6개 (8개)
  b.add("dome", "plush", "#E2706F", 0, y(1.34), -0.02, 1.36, 1.08, 1.32);
  b.add("ring", "plush", C.cream, 0, y(1.35), -0.02, 1.24, 1.2, 0.75, 0, Math.PI / 2, 0);
  b.add("ball", "plush", C.cream, 0, y(1.79), 0.34, 0.24, 0.18, 0.24);
  b.add("ball", "plush", C.cream, 0, y(1.78), -0.4, 0.22, 0.18, 0.22);
  for (const s of [-1, 1]) {
    b.add("ball", "plush", C.cream, s * 0.42, y(1.66), 0.32, 0.22, 0.18, 0.22);
    b.add("ball", "plush", C.cream, s * 0.44, y(1.66), -0.34, 0.22, 0.18, 0.22);
  }
  break;
}

case "cp_aut_eringi_hat": {
  // 정수리 위 작은 납작 연갈색 새송이 갓 + 볼록 중심 + 크림 테두리·밑동 (4개)
  b.add("cyl", "plush", C.cream, 0, y(1.48), 0.06, 0.22, 0.12, 0.22);
  b.add("ring", "plush", C.cream, 0, y(1.52), 0.06, 0.36, 0.36, 0.45, 0, Math.PI / 2, 0);
  b.add("dome", "plush", "#D9B98F", 0, y(1.52), 0.06, 0.38, 0.22, 0.38);
  b.add("dome", "plush", "#C8A276", 0, y(1.6), 0.06, 0.22, 0.14, 0.22);
  break;
}

case "cp_squirrel_acorn_beret": {
  // 전 종족 호환 소형 도토리 껍질 모자 (귀·지느러미 회피, 7개)
  b.add("dome", "plush", C.acornCap, 0.01, y(1.51), 0.1, 0.38, 0.34, 0.38, 0, 0, -0.12);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    b.add("ball", "plush", C.cocoa, Math.cos(a) * 0.16 + 0.01, y(1.51), Math.sin(a) * 0.16 + 0.1, 0.11, 0.09, 0.11);
  }
  b.add("pill", "plush", C.woodDeep, 0.04, y(1.73), 0.1, 0.09, 0.2, 0.09, 0, 0, -0.22);
  b.add("earCat", "plush", C.leafGreen, -0.12, y(1.7), 0.15, 0.15, 0.24, 0.08, 0, 0, 1.15);
  break;
}

// ── 몸·목 파츠 (drawCosmeticPartsBody) ──

case "cp_aut_eringi_coat": {
  // 곧은 크림 버섯 기둥 코트 + 겹친 주름살 칼라 + 앞면 세로 결 2줄 (6개)
  b.add("outfitShell", "plush", C.cream, 0, bodyY, 0, 0.74 * sb.sx, 0.64 * sb.sy, 0.74 * sb.sz);
  b.add("ring", "plush", "#E8D8BE", 0, bodyY + 0.21 * sb.sy, 0, 0.68 * sb.sx, 0.68 * sb.sz, 0.55, 0, Math.PI / 2, 0);
  b.add("ring", "plush", "#D9B98F", 0, bodyY + 0.15 * sb.sy, 0, 0.74 * sb.sx, 0.74 * sb.sz, 0.55, 0, Math.PI / 2, 0);
  b.add("ring", "plush", "#E8D8BE", 0, bodyY - 0.23 * sb.sy, 0, 0.8 * sb.sx, 0.8 * sb.sz, 0.5, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) {
    b.add("pill", "plush", "#C8A276", s * 0.14 * sb.sx, bodyY - 0.05 * sb.sy, fz * 1.07, 0.08 * sb.sx, 0.38 * sb.sy, 0.08 * sb.sz, 0, -0.14, 0);
  }
  break;
}

case "cp_aut_squirrel_coat": {
  // 겨자 코트 + 앞 도토리 단추 2개 + 갈색 테두리 + 위로 말린 큰 다람쥐 꼬리 (10개)
  b.add("outfitShell", "plush", "#D9A856", 0, bodyY, 0, 0.8 * sb.sx, 0.62 * sb.sy, 0.8 * sb.sz);
  b.add("ring", "plush", C.acornCap, 0, bodyY + 0.21 * sb.sy, 0, 0.68 * sb.sx, 0.68 * sb.sz, 0.5, 0, Math.PI / 2, 0);
  b.add("ring", "plush", C.acornCap, 0, bodyY - 0.23 * sb.sy, 0, 0.86 * sb.sx, 0.86 * sb.sz, 0.55, 0, Math.PI / 2, 0);
  for (const [by, bzBtn] of [
    [bodyY + 0.06 * sb.sy, fz * 1.12],
    [bodyY - 0.1 * sb.sy, fz * 1.18],
  ]) {
    b.add("ball", "plush", C.woodDeep, 0, by, bzBtn, 0.15, 0.15, 0.1);
    b.add("dome", "plush", C.cocoa, 0, by + 0.02, bzBtn + 0.01, 0.17, 0.15, 0.12);
  }
  b.add("pill", "plush", C.woodDeep, 0, bodyY - 0.08 * sb.sy, bz - 0.14 * sb.sz, 0.34, 0.38, 0.34, 0, 0.72, 0);
  b.add("pill", "plush", C.woodDeep, 0, bodyY + 0.14 * sb.sy, bz - 0.26 * sb.sz, 0.42, 0.44, 0.42, 0, 0.18, 0);
  b.add("pill", "plush", C.cream, 0, bodyY + 0.36 * sb.sy, bz - 0.2 * sb.sz, 0.38, 0.36, 0.38, 0, -0.58, 0);
  break;
}

case "cp_aut_maple_cape": {
  // 팥빛 다홍 원피스 + 가슴 양옆 단풍잎 2장 + 등 위쪽 큰 단풍잎 1장(꼬리와 안 겹치게, 클로드 위치 보정) + 목 앞 금빛 브로치 (7개)
  b.add("outfitShell", "plush", "#D9776A", 0, bodyY - 0.02 * sb.sy, 0, 0.84 * sb.sx, 0.65 * sb.sy, 0.84 * sb.sz);
  b.add("ring", "plush", C.cream, 0, bodyY + 0.21 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.45, 0, Math.PI / 2, 0);
  b.add("ring", "plush", "#C25F54", 0, bodyY - 0.25 * sb.sy, 0, 0.9 * sb.sx, 0.9 * sb.sz, 0.5, 0, Math.PI / 2, 0);
  b.add("star", "plush", C.butter, 0.21 * sb.sx, bodyY + 0.02 * sb.sy, fz * 1.04, 0.26, 0.26, 0.08, 0.45, -0.15, 0.3);
  b.add("star", "plush", C.carrot, -0.21 * sb.sx, bodyY + 0.02 * sb.sy, fz * 1.04, 0.26, 0.26, 0.08, -0.45, -0.15, -0.3);
  b.add("star", "plush", C.carrot, 0, bodyY + 0.1 * sb.sy, bz * 1.06, 0.4 * sb.sx, 0.4 * sb.sy, 0.1, Math.PI, 0.12, 0);
  b.add("star", "plush", C.gold, 0, bodyY + 0.15 * sb.sy, fz * 1.12, 0.18, 0.18, 0.09, 0, -0.15, 0);
  break;
}

case "cp_aut_fox_cloak": {
  // 주황 플레어 드레스 + 가슴 하얀 꽃 2송이 + 목 다홍 리본·폼폼 + 옆·아래로 긴 여우 꼬리 (12개)
  b.add("outfitShell", "plush", "#EFA45E", 0, bodyY - 0.03 * sb.sy, 0, 0.88 * sb.sx, 0.66 * sb.sy, 0.88 * sb.sz);
  b.add("ring", "plush", C.white, 0, bodyY - 0.26 * sb.sy, 0, 0.94 * sb.sx, 0.94 * sb.sz, 0.5, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) {
    b.add("star", "plush", C.white, s * 0.17 * sb.sx, bodyY - 0.05 * sb.sy, fz * 1.12, 0.21, 0.21, 0.08, s * 0.32, -0.15, 0);
    b.add("ball", "plush", C.butter, s * 0.18 * sb.sx, bodyY - 0.05 * sb.sy, fz * 1.17, 0.09, 0.09, 0.07);
    b.add("earCat", "plush", "#E2706F", s * 0.1 * sb.sx, bodyY + 0.16 * sb.sy, fz * 1.08, 0.13, 0.18, 0.08, 0, -0.1, s * 1.25);
    b.add("ball", "plush", C.white, s * 0.12 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.12, 0.1, 0.1, 0.1);
  }
  b.add("pill", "plush", "#EFA45E", -0.16 * sb.sx, bodyY - 0.14 * sb.sy, bz - 0.2 * sb.sz, 0.42, 0.58, 0.42, 0.55, -1.75, 0);
  b.add("ball", "plush", C.white, -0.34 * sb.sx, bodyY - 0.2 * sb.sy, bz - 0.48 * sb.sz, 0.34, 0.3, 0.34);
  break;
}
