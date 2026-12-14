const MODELS = {
  award_gold(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, pink, butter, leaf } = K.PALETTE;
    const body = "#F4D27A";
    const trim = "#DDB255";
    const hi = "#FBE7A8";

    if (M === "std") K.softShadow(b, cx, cz, 0.82, 0.82);

    // 3단 원목 받침대 + 앞면 이름판 띠
    b.add("box", M, woodDeep, cx, 0.08, cz, 0.74, 0.16, 0.74);
    b.add("box", M, woodWarm, cx, 0.24, cz, 0.6, 0.16, 0.6);
    b.add("box", M, woodDeep, cx, 0.36, cz, 0.46, 0.08, 0.46);
    b.add("disc", M, woodWarm, cx, 0.415, cz, 0.4, 0.03, 0.4);
    b.add("box", M, trim, cx, 0.24, cz + 0.31, 0.34, 0.09, 0.025);
    b.add("box", M, cream, cx, 0.24, cz + 0.325, 0.28, 0.055, 0.015);

    // 컵 받침과 기둥
    b.add("dome", M, trim, cx, 0.43, cz, 0.3, 0.08, 0.3);
    b.add("cyl", M, body, cx, 0.56, cz, 0.12, 0.16, 0.12);
    b.add("disc", M, hi, cx, 0.63, cz, 0.2, 0.04, 0.2);

    // 둥근 컵 몸통 + 윗테두리 + 안쪽 음영
    b.add("ball", M, body, cx, 0.8, cz, 0.44, 0.34, 0.44);
    b.add("cyl", M, body, cx, 0.92, cz, 0.44, 0.24, 0.44);
    b.add("ring", M, hi, cx, 1.04, cz, 0.46, 0.46, 0.46, 0, Math.PI / 2, 0);
    b.add("disc", M, trim, cx, 1.02, cz, 0.38, 0.03, 0.38);

    // 양쪽 둥근 손잡이
    b.add("ring", M, trim, cx - 0.25, 0.88, cz, 0.22, 0.26, 0.18);
    b.add("ring", M, trim, cx + 0.25, 0.88, cz, 0.22, 0.26, 0.18);

    // 컵 몸통 분홍 리본 띠 + 앞 매듭
    b.add("cyl", P, pink, cx, 0.86, cz, 0.46, 0.075, 0.46);
    b.add("ball", P, pink, cx, 0.86, cz + 0.24, 0.09, 0.08, 0.07);
    b.add("box", P, pink, cx - 0.04, 0.78, cz + 0.24, 0.045, 0.11, 0.02, 0, 0, -0.25);
    b.add("box", P, pink, cx + 0.04, 0.78, cz + 0.24, 0.045, 0.11, 0.02, 0, 0, 0.25);

    // 컵 위 통통한 별 장식
    b.add("cyl", M, trim, cx, 1.07, cz, 0.1, 0.08, 0.1);
    b.add("star", M, hi, cx, 1.24, cz, 0.34, 0.34, 0.14);
    b.add("ball", P, pink, cx, 1.23, cz + 0.06, 0.08, 0.08, 0.06);

    // 받침대 모서리 작은 꽃 소품
    b.add("disc", P, leaf, cx + 0.26, 0.175, cz + 0.24, 0.16, 0.025, 0.11, 0.5, 0, 0);
    b.add("bush", P, pink, cx + 0.25, 0.22, cz + 0.25, 0.13, 0.09, 0.13);
    b.add("ball", P, butter, cx + 0.25, 0.255, cz + 0.25, 0.06, 0.045, 0.06);
  },

  award_silver(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, mint, white } = K.PALETTE;
    const body = "#DCDCE8";
    const trim = "#B9BACB";
    const hi = "#F1F0F6";

    if (M === "std") K.softShadow(b, cx, cz, 0.74, 0.74);

    // 2단 원목 받침대 + 앞면 이름판 띠
    b.add("box", M, woodDeep, cx, 0.075, cz, 0.66, 0.15, 0.66);
    b.add("box", M, woodWarm, cx, 0.225, cz, 0.52, 0.15, 0.52);
    b.add("disc", M, woodDeep, cx, 0.31, cz, 0.36, 0.025, 0.36);
    b.add("box", M, trim, cx, 0.225, cz + 0.268, 0.28, 0.08, 0.02);
    b.add("box", M, cream, cx, 0.225, cz + 0.28, 0.23, 0.05, 0.015);

    // 손잡이 없는 날씬한 컵
    b.add("dome", M, trim, cx, 0.32, cz, 0.28, 0.08, 0.28);
    b.add("cyl", M, body, cx, 0.49, cz, 0.09, 0.22, 0.09);
    b.add("disc", M, hi, cx, 0.52, cz, 0.15, 0.035, 0.15);
    b.add("cone", M, body, cx, 0.67, cz, 0.32, 0.22, 0.32, 0, Math.PI, 0);
    b.add("cyl", M, body, cx, 0.84, cz, 0.32, 0.24, 0.32);
    b.add("ring", M, hi, cx, 0.96, cz, 0.34, 0.34, 0.34, 0, Math.PI / 2, 0);
    b.add("disc", M, trim, cx, 0.945, cz, 0.28, 0.025, 0.28);

    // 민트 리본 띠 + 작은 나비 매듭
    b.add("cyl", P, mint, cx, 0.78, cz, 0.34, 0.06, 0.34);
    b.add("pill", P, mint, cx - 0.055, 0.78, cz + 0.175, 0.08, 0.09, 0.06, 0, 0, 1.2);
    b.add("pill", P, mint, cx + 0.055, 0.78, cz + 0.175, 0.08, 0.09, 0.06, 0, 0, -1.2);
    b.add("ball", P, white, cx, 0.78, cz + 0.185, 0.055, 0.055, 0.055);

    // 컵 위 하트 장식
    b.add("cyl", M, trim, cx, 0.99, cz, 0.08, 0.07, 0.08);
    b.add("heart", M, hi, cx, 1.13, cz, 0.26, 0.25, 0.12);
    b.add("heart", P, mint, cx, 1.13, cz + 0.045, 0.14, 0.135, 0.06);

    // 받침대 모서리 작은 민트 배지 소품
    b.add("disc", P, mint, cx - 0.21, 0.165, cz + 0.21, 0.12, 0.03, 0.12);
    b.add("ball", M, hi, cx - 0.21, 0.19, cz + 0.21, 0.06, 0.04, 0.06);
  },

  award_bronze(b, cx, cz, w, d, M, P, K, season) {
    const { woodWarm, woodDeep, cream, lavender, white } = K.PALETTE;
    const body = "#E8B48C";
    const trim = "#C98A5E";
    const hi = "#F5D3B8";

    if (M === "std") K.softShadow(b, cx, cz, 0.74, 0.64);

    // 낮은 2단 원목 받침대 + 앞면 이름판 띠
    b.add("box", M, woodDeep, cx, 0.055, cz, 0.68, 0.11, 0.56);
    b.add("box", M, woodWarm, cx, 0.16, cz, 0.56, 0.1, 0.44);
    b.add("box", M, trim, cx, 0.16, cz + 0.228, 0.26, 0.065, 0.02);
    b.add("box", M, cream, cx, 0.16, cz + 0.24, 0.21, 0.04, 0.015);

    // 상패 거치대 + 뒷받침
    b.add("box", M, woodDeep, cx, 0.245, cz, 0.32, 0.07, 0.18);
    b.add("box", M, woodDeep, cx, 0.42, cz - 0.12, 0.14, 0.38, 0.06, 0, 0.35, 0);

    // 세워 둔 둥근 방패 모양 상패 + 테두리 + 윗장식
    b.add("disc", M, woodWarm, cx, 0.65, cz - 0.025, 0.7, 0.07, 0.72, 0, Math.PI / 2, 0);
    b.add("disc", M, body, cx, 0.65, cz + 0.015, 0.62, 0.05, 0.64, 0, Math.PI / 2, 0);
    b.add("ring", M, trim, cx, 0.65, cz + 0.03, 0.66, 0.68, 0.55);
    b.add("dome", M, hi, cx, 0.99, cz + 0.01, 0.2, 0.1, 0.12);

    // 가운데 동그란 메달 무늬 + 상하 구슬 장식
    b.add("ring", M, hi, cx, 0.66, cz + 0.055, 0.34, 0.34, 0.32);
    b.add("disc", M, trim, cx, 0.66, cz + 0.048, 0.28, 0.03, 0.28, 0, Math.PI / 2, 0);
    b.add("dome", M, hi, cx, 0.66, cz + 0.058, 0.14, 0.05, 0.14, 0, Math.PI / 2, 0);
    b.add("ball", M, hi, cx, 0.89, cz + 0.045, 0.06, 0.06, 0.05);
    b.add("ball", M, hi, cx, 0.43, cz + 0.045, 0.06, 0.06, 0.05);

    // 상패 아래 라벤더 리본 매듭
    b.add("pill", P, lavender, cx - 0.07, 0.34, cz + 0.065, 0.08, 0.12, 0.06, 0, 0, 1.15);
    b.add("pill", P, lavender, cx + 0.07, 0.34, cz + 0.065, 0.08, 0.12, 0.06, 0, 0, -1.15);
    b.add("ball", P, white, cx, 0.34, cz + 0.08, 0.065, 0.065, 0.06);
    b.add("box", P, lavender, cx - 0.05, 0.25, cz + 0.075, 0.045, 0.12, 0.02, 0, 0, -0.25);
    b.add("box", P, lavender, cx + 0.05, 0.25, cz + 0.075, 0.045, 0.12, 0.02, 0, 0, 0.25);
  },
};