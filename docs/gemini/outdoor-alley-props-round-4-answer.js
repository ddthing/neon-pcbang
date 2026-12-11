const ALLEY_MODELS = {
  // A-1 벽돌 화단 (최대 12조각, 2.34×0.88, 키 0.82, 4계절 분기)
  flower_bed(b, cx, cz, season, o) {
    const seed = (o && o.seed) || 0;
    // 벽돌 화단 틀 + 윗테두리 + 흙 (3조각)
    b.add("box", "std", "#D99E86", cx, 0.16, cz, 2.26, 0.32, 0.82);
    b.add("box", "std", "#E8C9B8", cx, 0.33, cz, 2.34, 0.06, 0.88);
    b.add("box", "plush", "#A88974", cx, 0.35, cz, 2.06, 0.06, 0.64);

    if (season === "spring") {
      // 봄: 연두 풀 + 연분홍·노랑 꽃 (9조각)
      b.add("bush", "plush", "#A8D5B9", cx - 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed);
      b.add("bush", "plush", "#85BE9E", cx, 0.54, cz, 0.82, 0.42, 0.6, seed + 1.1);
      b.add("bush", "plush", "#A8D5B9", cx + 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed + 2.2);
      b.add("ball", "plush", "#F7CAD6", cx - 0.76, 0.7, cz + 0.12, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#F7D478", cx - 0.42, 0.72, cz - 0.08, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#EFA9BE", cx - 0.08, 0.76, cz + 0.14, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#F7D478", cx + 0.22, 0.74, cz - 0.1, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#F7CAD6", cx + 0.54, 0.71, cz + 0.12, 0.18, 0.18, 0.18);
      b.add("ball", "plush", "#EFA9BE", cx + 0.8, 0.69, cz - 0.06, 0.17, 0.17, 0.17);
      return;
    }

    if (season === "summer") {
      // 여름: 풍성한 초록 풀 + 보라 꽃 (8조각)
      b.add("bush", "plush", "#85BE9E", cx - 0.66, 0.56, cz, 0.76, 0.46, 0.6, seed);
      b.add("bush", "plush", "#A8D5B9", cx, 0.58, cz, 0.86, 0.5, 0.62, seed + 1.3);
      b.add("bush", "plush", "#85BE9E", cx + 0.66, 0.56, cz, 0.76, 0.46, 0.6, seed + 2.5);
      b.add("ball", "plush", "#C8B6E2", cx - 0.7, 0.78, cz + 0.1, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#A895D1", cx - 0.22, 0.82, cz - 0.08, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#C8B6E2", cx + 0.14, 0.8, cz + 0.14, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#A895D1", cx + 0.56, 0.79, cz - 0.06, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#C8B6E2", cx + 0.82, 0.74, cz + 0.1, 0.17, 0.17, 0.17);
      return;
    }

    if (season === "autumn") {
      // 가을: 차분한 풀 + 살구·다홍·노랑 국화 (9조각)
      b.add("bush", "plush", "#9AB082", cx - 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed);
      b.add("bush", "plush", "#B8A97C", cx, 0.54, cz, 0.8, 0.42, 0.58, seed + 0.9);
      b.add("bush", "plush", "#9AB082", cx + 0.66, 0.52, cz, 0.72, 0.38, 0.56, seed + 1.9);
      b.add("ball", "plush", "#E9906F", cx - 0.74, 0.7, cz + 0.1, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#EBC36A", cx - 0.4, 0.72, cz - 0.08, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#F2B27A", cx - 0.06, 0.75, cz + 0.12, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#E9906F", cx + 0.24, 0.73, cz - 0.1, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#EBC36A", cx + 0.56, 0.71, cz + 0.12, 0.19, 0.19, 0.19);
      b.add("ball", "plush", "#F2B27A", cx + 0.8, 0.68, cz - 0.06, 0.18, 0.18, 0.18);
      return;
    }

    // 겨울: 짚 덮개 + 크림 화이트 눈 더미 (6조각)
    b.add("dome", "plush", "#DFC698", cx - 0.64, 0.36, cz, 0.74, 0.34, 0.56);
    b.add("dome", "plush", "#D2B784", cx, 0.36, cz, 0.82, 0.38, 0.58);
    b.add("dome", "plush", "#DFC698", cx + 0.64, 0.36, cz, 0.74, 0.34, 0.56);
    b.add("dome", "plush", "#F6F7F4", cx - 0.52, 0.48, cz + 0.04, 0.58, 0.26, 0.46);
    b.add("dome", "plush", "#E9EEF2", cx + 0.12, 0.5, cz - 0.04, 0.66, 0.28, 0.48);
    b.add("dome", "plush", "#F6F7F4", cx + 0.68, 0.46, cz + 0.06, 0.5, 0.24, 0.42);
  },

  // A-2 자전거 거치대 + 자전거 2대 (14조각, 2.24×0.9, 키 0.72)
  bike_rack(b, cx, cz, season, o) {
    const seed = (o && o.seed) || 0;
    const alt = Math.abs(Math.floor(seed * 5)) % 2;
    const col1 = alt === 0 ? "#9BC3E6" : "#ED8E96";
    const col2 = alt === 0 ? "#F2D98A" : "#A8D5B9";

    // 바닥 거치 레일 + 아치 거치대 3개 (4조각)
    b.add("box", "std", "#B5A8CC", cx, 0.03, cz - 0.12, 2.24, 0.06, 0.14);
    for (const dx of [-0.75, 0, 0.75]) {
      b.add("arch", "plush", "#8E84A4", cx + dx, 0.06, cz - 0.12, 0.54, 0.62, 0.45, Math.PI / 2);
    }

    // 세워 둔 자전거 2대 (각 5조각 = 10조각)
    for (const [dx, col] of [
      [-0.4, col1],
      [0.4, col2],
    ]) {
      const bx = cx + dx;
      b.add("ring", "plush", "#5B4E6B", bx, 0.22, cz + 0.24, 0.42, 0.42, 0.45, Math.PI / 2);
      b.add("ring", "plush", "#5B4E6B", bx, 0.22, cz - 0.24, 0.42, 0.42, 0.45, Math.PI / 2);
      b.add("pill", "plush", col, bx, 0.44, cz, 0.11, 0.56, 0.11, 0, Math.PI / 2 - 0.15, 0);
      b.add("pill", "plush", "#C9D3E0", bx, 0.66, cz + 0.18, 0.1, 0.42, 0.1, 0, 0, Math.PI / 2);
      b.add("ball", "plush", "#C89F7B", bx, 0.6, cz - 0.16, 0.14, 0.09, 0.22);
    }
  },

  // A-3 분리수거함 세트 + 묶은 종이 상자 더미 (12조각, 2.16×0.58, 키 0.84)
  recycle_bins(b, cx, cz, season, o) {
    const seed = (o && o.seed) || 0;
    const alt = Math.abs(Math.floor(seed * 7)) % 2;
    const cols = ["#9BC3E6", "#F2D98A", alt === 0 ? "#A8D5B9" : "#ED8E96"];
    const lidCol = season === "winter" ? "#F6F7F4" : "#FFF8F0";

    // 파스텔 뚜껑 분리수거함 3개 (각 3조각 = 9조각)
    for (let i = 0; i < 3; i++) {
      const bx = cx - 0.72 + i * 0.56;
      b.add("box", "plush", cols[i], bx, 0.36, cz, 0.48, 0.72, 0.52);
      b.add("dome", "plush", lidCol, bx, 0.72, cz, 0.5, 0.24, 0.54);
      b.add("box", "plush", "#5B4E6B", bx, 0.56, cz + 0.26, 0.28, 0.09, 0.04);
    }

    // 옆에 묶어 둔 종이 상자 더미 (3조각)
    b.add("box", "plush", "#DFB88C", cx + 0.88, 0.14, cz + 0.04, 0.4, 0.28, 0.46, 0.08);
    b.add("box", "plush", "#D2A77B", cx + 0.88, 0.36, cz + 0.02, 0.36, 0.18, 0.42, -0.1);
    b.add("box", "plush", "#F7EFE5", cx + 0.88, 0.26, cz + 0.03, 0.42, 0.44, 0.06, 0.04);
  },

  // A-4 에어컨 실외기 2대 (10조각, 1.88×0.56, 키 0.79)
  ac_units(b, cx, cz, season, o) {
    const topCol = season === "winter" ? "#F6F7F4" : "#C9D3E0";
    for (const dx of [-0.5, 0.5]) {
      const ux = cx + dx;
      b.add("box", "std", "#8E84A4", ux, 0.05, cz, 0.76, 0.1, 0.54);
      b.add("box", "plush", "#DCE4EE", ux, 0.42, cz, 0.86, 0.64, 0.52);
      b.add("disc", "plush", "#8E84A4", ux - 0.12, 0.42, cz + 0.265, 0.44, 0.04, 0.44, 0, Math.PI / 2, 0);
      b.add("ball", "plush", "#5B4E6B", ux - 0.12, 0.42, cz + 0.28, 0.14, 0.14, 0.06);
      b.add("box", "plush", topCol, ux, 0.76, cz, 0.88, 0.06, 0.54);
    }
  },
};