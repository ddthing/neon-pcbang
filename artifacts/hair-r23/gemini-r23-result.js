const MODELS = {
  // 7: 하이 포니테일 (6개, 모자 쓰면 묶은 위치 낮춤)
  hair_7(b, c, K) {
    const ty = c.hasHat ? 1.22 : 1.54;
    const tz = c.hasHat ? -0.44 : -0.36;
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.36, 0.56, 0.22, 0.24);
    b.add("ring", "plush", c.acc, 0, c.y(ty), tz, 0.26, 0.26, 0.32, 0, Math.PI / 2 - 0.55);
    b.add("ball", "plush", c.hc, 0, c.y(ty - 0.04), tz - 0.14, 0.34, 0.34, 0.34);
    b.add("pill", "plush", c.hc, 0, c.y(c.hasHat ? 0.88 : 1.12), c.hasHat ? -0.52 : -0.5, 0.34, c.hasHat ? 0.56 : 0.68, 0.34, 0, -0.18);
    b.add("earCat", "plush", c.hc, 0, c.y(c.hasHat ? 0.58 : 0.74), c.hasHat ? -0.54 : -0.53, 0.24, 0.26, 0.2, 0, 0.15, Math.PI);
  },

  // 8: 히메 롱 스트레이트 (7개, 모자 간섭 없음)
  hair_8(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("box", "plush", c.hc, 0, c.y(1.4), 0.37, 0.64, 0.18, 0.18);
    for (const s of [-1, 1]) {
      b.add("cyl", "plush", c.hc, s * 0.46, c.y(1.1), 0.16, 0.2, 0.42, 0.2);
      b.add("cyl", "plush", c.hc, s * 0.45, c.y(0.84), -0.16, 0.2, 0.64, 0.18);
    }
    b.add("box", "plush", c.hc, 0, c.y(0.84), -0.35, 0.78, 0.66, 0.18);
  },

  // 9: 똥머리 (6개, 모자 쓰면 뒷목 낮은 번으로 이동)
  hair_9(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.35, 0.54, 0.2, 0.22);
    for (const s of [-1, 1]) {
      b.add("pill", "plush", c.hc, s * 0.46, c.y(1.14), 0.12, 0.14, 0.26, 0.14);
    }
    if (c.hasHat) {
      b.add("ball", "plush", c.hc, 0, c.y(1.18), -0.46, 0.42, 0.36, 0.38);
      b.add("ring", "plush", c.acc, 0, c.y(1.18), -0.34, 0.32, 0.32, 0.32);
    } else {
      b.add("ball", "plush", c.hc, 0, c.y(1.74), -0.06, 0.48, 0.42, 0.46);
      b.add("ring", "plush", c.acc, 0, c.y(1.58), -0.06, 0.34, 0.34, 0.34, 0, Math.PI / 2);
    }
  },

  // 10: 양갈래 땋기 (8개, 모자 간섭 없음)
  hair_10(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.35, 0.56, 0.22, 0.24);
    for (const s of [-1, 1]) {
      b.add("ball", "plush", c.hc, s * 0.48, c.y(0.96), 0.14, 0.23, 0.25, 0.23);
      b.add("ball", "plush", c.hc, s * 0.46, c.y(0.75), 0.22, 0.22, 0.24, 0.22);
      b.add("ball", "plush", c.acc, s * 0.44, c.y(0.61), 0.25, 0.15, 0.14, 0.15);
    }
  },

  // 11: 뽀글 아프로 (8개, 모자 쓰면 정수리 구름 생략)
  hair_11(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.48), 0.26, 0.72, 0.34, 0.42);
    for (const s of [-1, 1]) {
      b.add("ball", "plush", c.hc, s * 0.54, c.y(1.44), -0.02, 0.54, 0.54, 0.54);
      b.add("ball", "plush", c.hc, s * 0.56, c.y(1.06), -0.08, 0.52, 0.5, 0.52);
    }
    b.add("ball", "plush", c.hc, 0, c.y(1.24), -0.34, 0.86, 0.76, 0.5);
    if (!c.hasHat) {
      b.add("ball", "plush", c.hc, 0, c.y(1.62), -0.06, 0.76, 0.46, 0.66);
    }
  },

  // 12: 투블럭 댄디 (5개, 모자 쓰면 윗덮개·볼륨 생략하고 가르마 앞머리만 유지)
  hair_12(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("pill", "plush", c.hc, -0.14, c.y(1.36), 0.42, 0.24, 0.56, 0.22, -0.18, 0.08, Math.PI / 2 - 0.22);
    b.add("pill", "plush", c.hc, 0.32, c.y(1.37), 0.34, 0.22, 0.34, 0.2, 0.35, 0.08, Math.PI / 2 + 0.28);
    if (!c.hasHat) {
      b.add("dome", "plush", c.hc, 0, c.y(1.3), -0.03, 1.32, 0.84, 1.1, 0, 0, 0);
      b.add("pill", "plush", c.hc, 0.06, c.y(1.64), 0.14, 0.28, 0.54, 0.3, 0.12, 0.2, Math.PI / 2 - 0.18);
    }
  },

  // 13: 트윈테일 (8개, 모자 쓰면 묶은 위치 낮추고 바깥으로)
  hair_13(b, c, K) {
    const ty = c.hasHat ? 1.2 : 1.48;
    const tx = c.hasHat ? 0.58 : 0.54;
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.41), 0.36, 0.58, 0.22, 0.24);
    for (const s of [-1, 1]) {
      b.add("ring", "plush", c.acc, s * tx, c.y(ty), -0.06, 0.24, 0.24, 0.34, Math.PI / 2, 0, -s * 0.45);
      b.add("ball", "plush", c.hc, s * (tx + 0.14), c.y(ty - 0.04), -0.08, 0.3, 0.3, 0.3);
      b.add("pill", "plush", c.hc, s * (tx + 0.2), c.y(ty - 0.34), -0.08, 0.34, c.hasHat ? 0.46 : 0.58, 0.32, 0, 0, s * 0.12);
    }
  },

  // 14: 울프 레이어드 (8개, 모자 간섭 없음)
  hair_14(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("earCat", "plush", c.hc, -0.2, c.y(1.41), 0.36, 0.28, 0.24, 0.18, 0, 0, -2.45);
    b.add("earCat", "plush", c.hc, 0.2, c.y(1.41), 0.36, 0.28, 0.24, 0.18, 0, 0, 2.45);
    b.add("ball", "plush", c.hc, 0, c.y(0.94), -0.34, 0.68, 0.48, 0.3);
    for (const s of [-1, 1]) {
      b.add("earCat", "plush", c.hc, s * 0.5, c.y(0.84), -0.02, 0.26, 0.34, 0.2, 0, 0, -s * 2.3);
      b.add("earCat", "plush", c.hc, s * 0.3, c.y(0.76), -0.38, 0.28, 0.34, 0.22, s * 0.5, -0.45, -s * 2.5);
    }
  },
};const HAIR_COLORS = [
  { id: 6, name: "얼그레이 브라운", base: "#94847a", hi: "#b8a89e", sh: "#6d5f57" },
  { id: 7, name: "슈가 실버",       base: "#d8dce6", hi: "#f0f3fa", sh: "#aeb4c2" },
  { id: 8, name: "타로 라벤더",     base: "#b29cd4", hi: "#d2c1ed", sh: "#8771ab" },
  { id: 9, name: "소다 블루",       base: "#8ebce0", hi: "#b8daf5", sh: "#6693b8" },
  { id: 10, name: "복숭아 피치",    base: "#ebb096", hi: "#fcd0bd", sh: "#c2866c" },
  { id: 11, name: "흑임자 그레이",  base: "#878a94", hi: "#abafb8", sh: "#61646e" },
];