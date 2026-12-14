const MODELS = {
  call_bell(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream, woodWarm, woodDeep, pink, butter, plum } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.6, 0.6);

    // 2단 원목·크림 받침과 가는 기둥
    b.add("disc", M, woodDeep, cx, 0.04, cz - 0.04, 0.54, 0.08, 0.54);
    b.add("disc", M, woodWarm, cx, 0.095, cz - 0.04, 0.4, 0.03, 0.4);
    b.add("cyl", M, cream, cx, 0.39, cz - 0.04, 0.09, 0.58, 0.09);

    // 손바닥만 한 호출 버튼 상자 (밑단 + 몸통)
    b.add("box", M, woodWarm, cx, 0.69, cz - 0.04, 0.44, 0.06, 0.38);
    b.add("box", M, cream, cx, 0.77, cz - 0.04, 0.4, 0.12, 0.34);

    // 윗면 큰 분홍 호출 버튼 + 테두리 + 호출 중 불빛
    b.add("ring", M, woodDeep, cx - 0.03, 0.835, cz - 0.04, 0.24, 0.24, 0.4, 0, Math.PI / 2, 0);
    b.add("dome", M, pink, cx - 0.03, 0.835, cz - 0.04, 0.2, 0.11, 0.2);
    b.add("ball", G, butter, cx + 0.12, 0.85, cz - 0.04, 0.075, 0.06, 0.075);

    // 앞면 동그라미 3개 무늬 (좌석 번호 대신)
    for (let i = -1; i <= 1; i++) {
      b.add("disc", M, plum, cx + i * 0.095, 0.77, cz + 0.135, 0.05, 0.018, 0.05, 0, Math.PI / 2, 0);
    }
  },

  print_station(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream, woodWarm, woodDeep, lavender, sky, plum, pink, white } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.84, 0.76);

    // 낮은 나무 수납장 (밑단 + 몸통 + 상판 + 앞 서랍 단차)
    b.add("box", M, woodDeep, cx, 0.04, cz - 0.06, 0.82, 0.08, 0.64);
    b.add("box", M, woodWarm, cx, 0.29, cz - 0.06, 0.78, 0.42, 0.6);
    b.add("box", M, cream, cx, 0.525, cz - 0.06, 0.84, 0.05, 0.66);
    b.add("box", M, woodDeep, cx, 0.3, cz + 0.245, 0.62, 0.28, 0.02);
    b.add("pill", M, cream, cx, 0.34, cz + 0.265, 0.045, 0.18, 0.045, 0, 0, Math.PI / 2);

    // 둥근 사무용 프린터 본체 + 연보라 윗덮개 + 조작판 불빛
    b.add("box", M, cream, cx - 0.05, 0.71, cz - 0.08, 0.56, 0.32, 0.46);
    b.add("pill", M, cream, cx - 0.05, 0.86, cz + 0.13, 0.08, 0.56, 0.08, 0, 0, Math.PI / 2);
    b.add("box", M, lavender, cx - 0.05, 0.895, cz - 0.1, 0.52, 0.07, 0.4);
    b.add("box", M, plum, cx + 0.12, 0.885, cz + 0.12, 0.16, 0.04, 0.09, 0, 0.35, 0);
    b.add("disc", G, sky, cx + 0.16, 0.905, cz + 0.135, 0.045, 0.015, 0.045, 0, 0.35, 0);

    // 앞쪽 배출구 트레이 + 막 뽑힌 종이 3장
    b.add("box", M, plum, cx - 0.08, 0.69, cz + 0.155, 0.36, 0.1, 0.03);
    b.add("box", M, woodDeep, cx - 0.08, 0.64, cz + 0.24, 0.38, 0.03, 0.2, 0, 0.15, 0);
    b.add("box", M, white, cx - 0.08, 0.665, cz + 0.23, 0.28, 0.014, 0.22, 0.04, 0.15, 0);
    b.add("box", M, white, cx - 0.06, 0.68, cz + 0.25, 0.28, 0.014, 0.22, -0.09, 0.15, 0);
    b.add("box", M, white, cx - 0.1, 0.695, cz + 0.22, 0.26, 0.014, 0.2, 0.12, 0.18, 0);

    // 옆쪽 소품 (A4 종이 묶음 + 작은 스테이플러)
    b.add("box", M, white, cx + 0.31, 0.59, cz - 0.12, 0.16, 0.08, 0.22);
    b.add("box", M, lavender, cx + 0.31, 0.59, cz - 0.12, 0.165, 0.025, 0.06);
    b.add("box", M, plum, cx + 0.3, 0.57, cz + 0.11, 0.06, 0.035, 0.14, 0.2, 0, 0);
    b.add("pill", M, pink, cx + 0.3, 0.595, cz + 0.11, 0.05, 0.12, 0.05, 0.2, Math.PI / 2, 0);
  },

  gaming_chair(b, cx, cz, w, d, M, P, K, season) {
    const { plum, ink, mint, cream } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.74, 0.74);

    // 5갈래 바퀴 받침 + 중심 기둥
    b.add("cyl", M, ink, cx, 0.2, cz - 0.02, 0.09, 0.28, 0.09);
    for (let i = 0; i < 5; i++) {
      const a = i * ((Math.PI * 2) / 5);
      const sx = Math.sin(a), sz = Math.cos(a);
      b.add("box", M, plum, cx + sx * 0.16, 0.09, cz - 0.02 + sz * 0.16, 0.065, 0.05, 0.3, a, 0, 0);
      b.add("ball", M, ink, cx + sx * 0.29, 0.045, cz - 0.02 + sz * 0.29, 0.085, 0.085, 0.085);
    }

    // 좌판 + 양옆 볼스터 + 민트 포인트
    b.add("box", M, plum, cx, 0.39, cz, 0.54, 0.1, 0.5);
    b.add("pill", P, plum, cx - 0.25, 0.43, cz, 0.12, 0.48, 0.12, 0, Math.PI / 2, 0);
    b.add("pill", P, plum, cx + 0.25, 0.43, cz, 0.12, 0.48, 0.12, 0, Math.PI / 2, 0);
    b.add("box", P, mint, cx, 0.445, cz + 0.03, 0.24, 0.025, 0.38);

    // 양쪽 팔걸이
    for (const s of [-1, 1]) {
      b.add("cyl", M, ink, cx + s * 0.31, 0.51, cz - 0.02, 0.055, 0.22, 0.055);
      b.add("pill", P, plum, cx + s * 0.31, 0.63, cz + 0.01, 0.09, 0.3, 0.08, 0, Math.PI / 2, 0);
    }

    // 높은 레이싱 등받이 + 양옆 날개 단차 + 민트 줄무늬
    b.add("box", P, plum, cx, 0.78, cz - 0.22, 0.46, 0.68, 0.11, 0, -0.1, 0);
    b.add("box", P, plum, cx, 1.15, cz - 0.25, 0.34, 0.18, 0.1, 0, -0.06, 0);
    b.add("box", P, plum, cx - 0.25, 0.8, cz - 0.17, 0.1, 0.58, 0.15, 0.35, -0.1, 0);
    b.add("box", P, plum, cx + 0.25, 0.8, cz - 0.17, 0.1, 0.58, 0.15, -0.35, -0.1, 0);
    b.add("box", P, mint, cx - 0.13, 0.82, cz - 0.16, 0.055, 0.58, 0.025, 0, -0.1, 0);
    b.add("box", P, mint, cx + 0.13, 0.82, cz - 0.16, 0.055, 0.58, 0.025, 0, -0.1, 0);

    // 허리 쿠션 + 머리 쿠션
    b.add("pill", P, cream, cx, 0.56, cz - 0.13, 0.14, 0.34, 0.12, 0, 0, Math.PI / 2);
    b.add("pill", P, mint, cx, 1.07, cz - 0.18, 0.12, 0.26, 0.1, 0, 0, Math.PI / 2);
  },

  headset_stand(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { cream, lavender, plum, mint, pink, woodWarm } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.72, 0.72);

    // 작은 원형 탁자 (받침 + 기둥 + 상판 + 라벤더 테두리)
    b.add("disc", M, lavender, cx, 0.04, cz - 0.04, 0.52, 0.08, 0.52);
    b.add("cyl", M, woodWarm, cx, 0.29, cz - 0.04, 0.1, 0.46, 0.1);
    b.add("disc", M, cream, cx, 0.54, cz - 0.04, 0.76, 0.06, 0.76);
    b.add("ring", M, lavender, cx, 0.54, cz - 0.04, 0.77, 0.77, 0.4, 0, Math.PI / 2, 0);

    // 거치대 1 (왼쪽, 헤드셋 걸려 있음)
    b.add("disc", M, lavender, cx - 0.17, 0.585, cz - 0.08, 0.22, 0.03, 0.22);
    b.add("cyl", M, plum, cx - 0.17, 0.79, cz - 0.08, 0.035, 0.38, 0.035);
    b.add("pill", M, lavender, cx - 0.17, 0.98, cz - 0.08, 0.06, 0.12, 0.06, 0, Math.PI / 2, 0);
    // 걸린 헤드셋 #1 (민트 LED)
    b.add("band", P, lavender, cx - 0.17, 0.89, cz - 0.08, 0.24, 0.24, 0.35, 0.25, 0, 0);
    b.add("cyl", P, plum, cx - 0.28, 0.81, cz - 0.05, 0.13, 0.07, 0.13, 0.25, 0, Math.PI / 2);
    b.add("cyl", P, plum, cx - 0.06, 0.81, cz - 0.11, 0.13, 0.07, 0.13, 0.25, 0, Math.PI / 2);
    b.add("disc", G, mint, cx - 0.32, 0.81, cz - 0.04, 0.07, 0.015, 0.07, 0.25, 0, Math.PI / 2);
    b.add("disc", G, mint, cx - 0.02, 0.81, cz - 0.12, 0.07, 0.015, 0.07, 0.25, 0, Math.PI / 2);

    // 거치대 2 (오른쪽 뒤, 비어 있음)
    b.add("disc", M, lavender, cx + 0.18, 0.585, cz - 0.16, 0.2, 0.03, 0.2);
    b.add("cyl", M, plum, cx + 0.18, 0.77, cz - 0.16, 0.035, 0.34, 0.035);
    b.add("pill", M, lavender, cx + 0.18, 0.94, cz - 0.16, 0.06, 0.12, 0.06, 0, Math.PI / 2, 0);

    // 탁자 위에 놓인 헤드셋 #2 (분홍 LED)
    b.add("band", P, cream, cx + 0.14, 0.61, cz + 0.1, 0.24, 0.24, 0.32, -0.4, Math.PI / 2, 0);
    b.add("cyl", P, plum, cx + 0.04, 0.62, cz + 0.14, 0.13, 0.07, 0.13);
    b.add("cyl", P, plum, cx + 0.24, 0.62, cz + 0.08, 0.13, 0.07, 0.13);
    b.add("disc", G, pink, cx + 0.04, 0.66, cz + 0.14, 0.065, 0.015, 0.065);
    b.add("disc", G, pink, cx + 0.24, 0.66, cz + 0.08, 0.065, 0.015, 0.065);

    // 탁자 앞쪽 감긴 케이블
    b.add("ring", P, plum, cx - 0.12, 0.585, cz + 0.16, 0.16, 0.16, 0.25, 0, Math.PI / 2, 0);
    b.add("ring", P, plum, cx - 0.1, 0.595, cz + 0.17, 0.11, 0.11, 0.22, 0, Math.PI / 2, 0);
  },

  night_pass_board(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const { woodWarm, woodDeep, plum, butter, mint, pink, sky, cream } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.8, 0.66);

    // A자 원목 입간판 다리 + 가로 버팀대
    for (const s of [-1, 1]) {
      b.add("box", M, woodDeep, cx + s * 0.33, 0.62, cz + 0.05, 0.07, 1.24, 0.07, 0, -0.14, 0);
      b.add("box", M, woodDeep, cx + s * 0.33, 0.62, cz - 0.19, 0.07, 1.24, 0.07, 0, 0.14, 0);
    }
    b.add("box", M, woodWarm, cx, 0.2, cz - 0.07, 0.66, 0.05, 0.28);

    // 입간판 테두리 + 밤하늘 자두색 칠판 본체
    b.add("box", M, woodWarm, cx, 0.74, cz + 0.04, 0.72, 0.96, 0.07, 0, -0.14, 0);
    b.add("box", M, plum, cx, 0.74, cz + 0.07, 0.6, 0.84, 0.03, 0, -0.14, 0);
    b.add("box", M, woodDeep, cx, 1.25, cz - 0.06, 0.76, 0.07, 0.18);

    // 상단 빛나는 달과 별 장식 (글자 없이 밤샘 요금제 상징)
    b.add("disc", G, butter, cx - 0.1, 0.99, cz + 0.055, 0.2, 0.025, 0.2, 0, Math.PI / 2 - 0.14, 0);
    b.add("disc", M, plum, cx - 0.055, 1.01, cz + 0.062, 0.16, 0.026, 0.16, 0, Math.PI / 2 - 0.14, 0);
    b.add("star", G, butter, cx + 0.12, 1.01, cz + 0.06, 0.16, 0.16, 0.04, 0, -0.14, 0);
    b.add("star", G, butter, cx + 0.22, 0.9, cz + 0.072, 0.09, 0.09, 0.03, 0, -0.14, 0.3);

    // 요금 줄을 대신하는 길이 다른 색 띠 3줄 + 앞 점
    const rows = [
      [0.75, 0.34, mint],
      [0.61, 0.42, pink],
      [0.47, 0.28, sky],
    ];
    for (const [ryPos, len, col] of rows) {
      const zOff = (0.74 - ryPos) * 0.14;
      b.add("disc", M, cream, cx - 0.22, ryPos, cz + 0.09 + zOff, 0.055, 0.02, 0.055, 0, Math.PI / 2 - 0.14, 0);
      b.add("box", M, col, cx - 0.15 + len * 0.5, ryPos, cz + 0.09 + zOff, len, 0.06, 0.025, 0, -0.14, 0);
    }

    // 아래쪽 작은 장식 선반 + 작은 별
    b.add("box", M, woodDeep, cx, 0.34, cz + 0.14, 0.64, 0.04, 0.07, 0, -0.14, 0);
    b.add("star", G, butter, cx, 1.31, cz - 0.05, 0.13, 0.13, 0.05);
  },

  blanket_box(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, peach, mint, lavender } = K.PALETTE;

    if (M === "std") K.softShadow(b, cx, cz, 0.84, 0.72);

    // 3칸 원목 선반장 (왼쪽 배치, 오른쪽에 바구니 자리 확보)
    const sx = cx - 0.12;
    b.add("box", M, woodDeep, sx, 0.04, cz - 0.06, 0.58, 0.08, 0.54);
    b.add("box", M, woodWarm, sx - 0.26, 0.5, cz - 0.06, 0.06, 0.86, 0.5);
    b.add("box", M, woodWarm, sx + 0.26, 0.5, cz - 0.06, 0.06, 0.86, 0.5);
    b.add("box", M, woodDeep, sx, 0.5, cz - 0.29, 0.52, 0.86, 0.04);
    b.add("box", M, woodWarm, sx, 0.35, cz - 0.06, 0.52, 0.045, 0.48);
    b.add("box", M, woodWarm, sx, 0.64, cz - 0.06, 0.52, 0.045, 0.48);
    b.add("box", M, woodDeep, sx, 0.94, cz - 0.06, 0.6, 0.06, 0.54);

    // 아래 칸: 개켜 둔 라벤더 담요 (둥근 앞단)
    b.add("box", P, lavender, sx, 0.17, cz - 0.05, 0.42, 0.16, 0.36);
    b.add("pill", P, lavender, sx, 0.17, cz + 0.13, 0.16, 0.4, 0.14, 0, 0, Math.PI / 2);

    // 가운데 칸: 개켜 둔 민트 담요
    b.add("box", P, mint, sx, 0.46, cz - 0.05, 0.42, 0.16, 0.36);
    b.add("pill", P, mint, sx, 0.46, cz + 0.13, 0.16, 0.4, 0.14, 0, 0, Math.PI / 2);

    // 맨 위 칸: 반쯤 접혀 앞으로 늘어진 피치 담요
    b.add("box", P, peach, sx, 0.74, cz - 0.04, 0.42, 0.14, 0.38);
    b.add("pill", P, peach, sx, 0.74, cz + 0.15, 0.14, 0.4, 0.14, 0, 0, Math.PI / 2);
    b.add("box", P, peach, sx + 0.04, 0.62, cz + 0.19, 0.3, 0.22, 0.06, 0, -0.12, 0);

    // 오른쪽 바닥 작은 원형 바구니 + 돌돌 만 크림 담요
    b.add("cyl", M, woodDeep, cx + 0.31, 0.14, cz + 0.08, 0.26, 0.26, 0.26);
    b.add("ring", M, woodWarm, cx + 0.31, 0.27, cz + 0.08, 0.27, 0.27, 0.4, 0, Math.PI / 2, 0);
    b.add("pill", P, cream, cx + 0.29, 0.3, cz + 0.07, 0.14, 0.24, 0.14, 0, 0.15, 0.2);
  },
};