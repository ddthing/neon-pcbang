const SEASON_OUTDOOR = {
  spring: { grass: "#DFEAD3", leafDeep: "#96C7A3", leaf: "#B9DFB8" },
  summer: { grass: "#D5E6CF", leafDeep: "#85BE9E", leaf: "#A8D5B9" },
  autumn: { grass: "#E5DEC7", leafDeep: "#CC966E", leaf: "#E4B584" },
  winter: { grass: "#E4EBF0", leafDeep: "#8FA8A8", leaf: "#DCE5EB" },
};

const SEASON_MODELS = {
  // C-2 가로수 (최대 5조각, 발자국 2.2×2.2, 키 약 3.3)
  tree(b, cx, cz, season, o) {
    const bush = o.hi ? "bushHi" : "bush";
    const seed = o.seed || 0;

    if (season === "summer") {
      b.add("cyl", "plush", "#C2997A", cx, 0.9, cz, 0.24, 1.8, 0.24);
      b.add(bush, "plush", "#85BE9E", cx, 2.2, cz, 2.0, 1.68, 2.0, seed);
      b.add(bush, "plush", "#A8D5B9", cx + 0.35, 2.75, cz - 0.2, 1.32, 1.08, 1.32, seed * 1.7);
      if (o.hi) b.add("disc", "plush", "#D4BEA6", cx, 0.01, cz, 1.25, 0.02, 1.25);
      return;
    }

    if (season === "spring") {
      // 벚꽃 나무: 연분홍 2단 수관 + 아래쪽 새싹 잎
      b.add("cyl", "plush", "#B88D74", cx, 0.9, cz, 0.24, 1.8, 0.24);
      b.add(bush, "plush", "#EFA9BE", cx, 2.2, cz, 2.05, 1.66, 2.05, seed);
      b.add(bush, "plush", "#F7CAD6", cx + 0.35, 2.75, cz - 0.2, 1.36, 1.1, 1.36, seed * 1.7);
      b.add(bush, "plush", "#A8D5B9", cx - 0.52, 1.75, cz + 0.32, 0.72, 0.56, 0.72, seed * 2.3);
      if (o.hi) b.add("disc", "plush", "#D4BEA6", cx, 0.01, cz, 1.25, 0.02, 1.25);
      return;
    }

    if (season === "autumn") {
      // 단풍·은행 나무: seed로 살구/노랑/다홍 3종 분기
      const v = Math.abs(Math.floor(seed * 7)) % 3;
      const mainCol = v === 0 ? "#E9906F" : v === 1 ? "#DFAC62" : "#D98A6C";
      const topCol = v === 0 ? "#F2B27A" : v === 1 ? "#EBC878" : "#EBC36A";
      const subCol = v === 1 ? "#E9906F" : "#EBC36A";
      b.add("cyl", "plush", "#AE8468", cx, 0.9, cz, 0.24, 1.8, 0.24);
      b.add(bush, "plush", mainCol, cx, 2.18, cz, 2.0, 1.64, 2.0, seed);
      b.add(bush, "plush", topCol, cx + 0.35, 2.74, cz - 0.2, 1.34, 1.08, 1.34, seed * 1.7);
      b.add(bush, "plush", subCol, cx - 0.48, 1.85, cz + 0.28, 0.8, 0.64, 0.8, seed * 2.1);
      if (o.hi) b.add("disc", "plush", "#D1B696", cx, 0.01, cz, 1.25, 0.02, 1.25);
      return;
    }

    // 겨울: 차분한 상록 수관 위에 크림 화이트 눈 모자
    b.add("cyl", "plush", "#A48370", cx, 0.9, cz, 0.24, 1.8, 0.24);
    b.add(bush, "plush", "#8DA8A4", cx, 2.15, cz, 1.92, 1.56, 1.92, seed);
    b.add(bush, "plush", "#F6F7F4", cx + 0.06, 2.68, cz - 0.04, 1.66, 0.98, 1.66, seed * 1.5);
    b.add(bush, "plush", "#E9EEF2", cx - 0.45, 2.25, cz + 0.35, 0.84, 0.56, 0.84, seed * 2.1);
    if (o.hi) b.add("disc", "plush", "#E9EEF2", cx, 0.01, cz, 1.25, 0.02, 1.25);
  },

  // C-3 바닥 흩뿌림 소품 (최대 4조각, 발자국 1.2×1.2, 높이 0.15 이하)
  ground(b, cx, cz, season, i) {
    if (season === "summer") return;
    const v = i % 3;
    const r = (i * 1.37) % 6.28;

    if (season === "spring") {
      // 떨어진 벚꽃잎 3~4장
      b.add("earCat", "plush", "#F7CAD6", cx - 0.22, 0.02, cz - 0.14, 0.22, 0.24, 0.03, r, Math.PI / 2, 0);
      b.add("earCat", "plush", "#EFA9BE", cx + 0.24, 0.02, cz + 0.1, 0.2, 0.22, 0.03, r + 1.8, Math.PI / 2, 0);
      b.add("disc", "plush", "#FBE2E9", cx + 0.02, 0.015, cz + 0.28, 0.22, 0.02, 0.18, r + 0.9);
      if (v !== 2) {
        b.add("earCat", "plush", "#F7CAD6", cx - 0.06, 0.02, cz - 0.34, 0.18, 0.2, 0.03, r + 3.4, Math.PI / 2, 0);
      }
      return;
    }

    if (season === "autumn") {
      // 떨어진 파스텔 낙엽 3~4장
      b.add("earCat", "plush", "#E9906F", cx - 0.2, 0.02, cz + 0.12, 0.26, 0.28, 0.03, r, Math.PI / 2, 0);
      b.add("earCat", "plush", "#EBC36A", cx + 0.24, 0.02, cz - 0.16, 0.24, 0.26, 0.03, r + 2.1, Math.PI / 2, 0);
      b.add("earCat", "plush", "#F2B27A", cx + 0.04, 0.02, cz + 0.28, 0.22, 0.24, 0.03, r + 4.0, Math.PI / 2, 0);
      if (v === 0) {
        b.add("earCat", "plush", "#DFAC62", cx - 0.26, 0.02, cz - 0.24, 0.2, 0.22, 0.03, r + 1.1, Math.PI / 2, 0);
      }
      return;
    }

    // 겨울: 납작한 눈 더미 (높이 0.14 이하)
    b.add("disc", "plush", "#E9EEF2", cx, 0.015, cz, 0.92, 0.03, 0.82, r);
    b.add("dome", "plush", "#F6F7F4", cx - 0.12, 0.02, cz + 0.06, 0.62, 0.22, 0.56, r);
    if (v !== 1) {
      b.add("dome", "plush", "#F6F7F4", cx + 0.22, 0.02, cz - 0.14, 0.42, 0.16, 0.38, r + 1.2);
    }
  },

  // C-4 공원 계절 상징 소품 (최대 12조각, 발자국 2.5×2.5, 키 2.5 이하)
  landmark(b, cx, cz, season) {
    if (season === "spring") {
      // 벚꽃 피크닉 돗자리 + 바구니 + 꽃 화분 (10조각)
      b.add("box", "std", "#F7CAD6", cx, 0.02, cz, 2.0, 0.04, 1.7, 0.15);
      b.add("box", "std", "#FFF8F0", cx, 0.042, cz, 1.56, 0.02, 1.26, 0.15);
      b.add("ball", "plush", "#DFB88C", cx - 0.42, 0.24, cz - 0.24, 0.62, 0.42, 0.48, 0.3);
      b.add("dome", "plush", "#C89F7B", cx - 0.42, 0.38, cz - 0.24, 0.58, 0.24, 0.44, 0.3);
      b.add("pill", "plush", "#B5855A", cx - 0.42, 0.54, cz - 0.24, 0.12, 0.42, 0.12, 0.3, 0, Math.PI / 2);
      b.add("cyl", "plush", "#E6A48C", cx + 0.52, 0.2, cz + 0.18, 0.42, 0.36, 0.42);
      b.add("bush", "plush", "#A8D5B9", cx + 0.52, 0.48, cz + 0.18, 0.58, 0.4, 0.58, 0.5);
      b.add("ball", "plush", "#F7CAD6", cx + 0.42, 0.7, cz + 0.26, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#F7D478", cx + 0.64, 0.72, cz + 0.2, 0.2, 0.2, 0.2);
      b.add("ball", "plush", "#EFA9BE", cx + 0.52, 0.74, cz + 0.04, 0.2, 0.2, 0.2);
      return;
    }

    if (season === "summer") {
      // 파스텔 파라솔 + 돗자리 + 수박 & 수박 조각 (9조각)
      b.add("disc", "plush", "#D4BEA6", cx, 0.04, cz, 0.72, 0.08, 0.72);
      b.add("cyl", "plush", "#C89F7B", cx, 1.05, cz, 0.12, 2.0, 0.12);
      b.add("cone", "plush", "#9BD5F2", cx, 2.0, cz, 2.2, 0.68, 2.2);
      b.add("dome", "plush", "#FFF8F0", cx, 2.02, cz, 1.15, 0.48, 1.15);
      b.add("ball", "plush", "#FFF8F0", cx, 2.36, cz, 0.18, 0.18, 0.18);
      b.add("disc", "std", "#F7EFE5", cx + 0.35, 0.02, cz + 0.38, 1.1, 0.03, 1.1);
      b.add("ball", "plush", "#7CB79C", cx + 0.38, 0.24, cz + 0.36, 0.46, 0.42, 0.46);
      b.add("pill", "plush", "#5B7D6A", cx + 0.38, 0.47, cz + 0.36, 0.08, 0.14, 0.08, 0, 0, 0.25);
      b.add("dome", "plush", "#ED8E96", cx + 0.68, 0.14, cz + 0.56, 0.32, 0.26, 0.12, 0.5, 0, 0.2);
      return;
    }

    if (season === "autumn") {
      // 풍성한 단풍 낙엽 더미 + 기댄 나무 갈퀴 (10조각)
      b.add("bush", "plush", "#E9906F", cx - 0.1, 0.42, cz, 1.8, 0.92, 1.7, 0.4);
      b.add("bush", "plush", "#EBC36A", cx + 0.38, 0.32, cz + 0.24, 1.25, 0.72, 1.15, 1.9);
      b.add("bush", "plush", "#F2B27A", cx - 0.28, 0.62, cz - 0.18, 1.05, 0.62, 1.0, 3.1);
      b.add("earCat", "plush", "#E9906F", cx - 0.85, 0.03, cz + 0.46, 0.28, 0.3, 0.04, 0.6, Math.PI / 2, 0);
      b.add("earCat", "plush", "#EBC36A", cx + 0.75, 0.03, cz + 0.62, 0.26, 0.28, 0.04, 2.2, Math.PI / 2, 0);
      b.add("cyl", "plush", "#C89F7B", cx + 0.52, 0.85, cz - 0.22, 0.09, 1.75, 0.09, 0.3, 0, -0.35);
      b.add("box", "plush", "#A67C5B", cx + 0.82, 0.14, cz - 0.22, 0.62, 0.1, 0.12, 0.3, 0, -0.35);
      for (const s of [-1, 0, 1]) {
        b.add("pill", "plush", "#A67C5B", cx + 0.82 + s * 0.2, 0.08, cz - 0.22 - s * 0.06, 0.08, 0.18, 0.08, 0.3, 0, -0.35);
      }
      return;
    }

    // 겨울: 목도리·비니 쓴 봉제 눈사람 (12조각, 눈·단추 자두색, 코 살구색)
    b.add("disc", "plush", "#E9EEF2", cx, 0.03, cz, 1.7, 0.06, 1.7);
    b.add("ball", "plush", "#F6F7F4", cx, 0.54, cz, 1.18, 1.06, 1.18);
    b.add("ball", "plush", "#F6F7F4", cx, 1.32, cz, 0.84, 0.78, 0.84);
    b.add("cyl", "plush", "#ED8E96", cx, 0.98, cz, 0.72, 0.18, 0.72);
    b.add("pill", "plush", "#ED8E96", cx + 0.28, 0.78, cz + 0.34, 0.2, 0.42, 0.14, 0.2, -0.25, -0.22);
    b.add("cone", "plush", "#F2A874", cx, 1.32, cz + 0.48, 0.16, 0.34, 0.16, 0, Math.PI / 2, 0);
    b.add("ball", "plush", "#5B4E6B", cx - 0.16, 1.42, cz + 0.38, 0.11, 0.11, 0.11);
    b.add("ball", "plush", "#5B4E6B", cx + 0.16, 1.42, cz + 0.38, 0.11, 0.11, 0.11);
    b.add("ball", "plush", "#5B4E6B", cx, 0.68, cz + 0.56, 0.12, 0.12, 0.12);
    b.add("ball", "plush", "#5B4E6B", cx, 0.46, cz + 0.58, 0.12, 0.12, 0.12);
    b.add("dome", "plush", "#9BD5F2", cx, 1.62, cz, 0.72, 0.52, 0.72);
    b.add("ball", "plush", "#F6F7F4", cx, 1.94, cz, 0.22, 0.22, 0.22);
  },
};