const WEATHER_OUTDOOR = {
  // 비: 한 톤 차갑고 촉촉한 연회청·라벤더 톤 (보도·차도 명도 차 유지)
  rainy_day: { walk: "#DFDCE3", road: "#A7A2B8", grass: "#C4D5CE" },
  // 눈: 눈 덮여 한 톤 밝은 크림 화이트 톤 (차도는 살짝 눌러 길 구분 유지)
  snowy_day: { walk: "#F2F3F0", road: "#C9C9D6", grass: "#EEF1F3" },
};

const WEATHER_MODELS = {
  // A-2 비 오는 날 바닥: 납작한 물웅덩이 (최대 3조각, 발자국 1.6×1.6, 높이 0.04 이하)
  rainSpot(b, cx, cz, i) {
    const v = i % 3;
    const r = (i * 1.61) % 6.28;
    const w = v === 0 ? 1.18 : v === 1 ? 0.96 : 1.08;
    const d = v === 0 ? 0.9 : v === 1 ? 0.84 : 0.78;
    b.add("disc", "std", "#B9C6D8", cx, 0.012, cz, w, 0.02, d, r);
    b.add("disc", "std", "#C9D3E0", cx + (v - 1) * 0.24, 0.015, cz + 0.16, w * 0.58, 0.02, d * 0.56, r + 1.2);
    if (v !== 2) {
      b.add("disc", "std", "#D6DEE8", cx - 0.14, 0.024, cz - 0.08, w * 0.34, 0.012, d * 0.26, r + 0.4);
    }
  },

  // A-3 눈 오는 날 바닥: 길가에 치워 쌓은 둥근 눈 둔덕 (최대 4조각, 발자국 1.6×1.6, 높이 0.35 이하)
  snowSpot(b, cx, cz, i) {
    const v = i % 3;
    const r = (i * 1.37) % 6.28;
    b.add("disc", "plush", "#E9EEF2", cx, 0.02, cz, 1.38, 0.04, 1.24, r);
    b.add("dome", "plush", "#F6F7F4", cx - 0.08, 0.03, cz + 0.04, 1.04, 0.54, 0.92, r);
    b.add("dome", "plush", "#F6F7F4", cx + 0.32, 0.03, cz - 0.16, 0.68, 0.4, 0.64, r + 1.1);
    if (v !== 1) {
      b.add("bush", "plush", "#E9EEF2", cx - 0.32, 0.14, cz + 0.18, 0.48, 0.3, 0.44, r + 2.3);
    }
  },

  // B-1 빗방울 한 알 (1조각, 가벼운 box, 회전·계산 없음)
  rainDrop(b, x, y, z) {
    b.add("box", "ghost", "#C9D3E0", x, y, z, 0.035, 0.48, 0.035);
  },

  // B-2 눈송이 한 알 (1조각, 가벼운 ballTiny)
  snowFlake(b, x, y, z) {
    b.add("ballTiny", "ghost", "#F6F7F4", x, y, z, 0.15, 0.15, 0.15);
  },
};

// B-3 내리는 비·눈 권장 수치 (성기고 차분한 쪽)
const WEATHER_FALL = {
  rain: { count: 48, speed: 6.8, drift: 0.35, top: 10 },
  snow: { count: 38, speed: 1.0, drift: 0.22, top: 10 },
};