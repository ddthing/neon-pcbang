// 웹 제미나이 품질 업그레이드 대상 = 클로드가 만든 기본 가구 (기념 액자·이야기 선물·등급 전용 rk_* 는 제외)
export const TARGET_IDS = [
  "bear_rug",
  "heart_rug",
  "star_rug",
  "paw_trail",
  "red_carpet",
  "garland_set",
  "plant_pot",
  "floor_lamp",
  "bookshelf",
  "arcade_cab",
  "vending",
  "induction",
  "golden_ladle",
  "pro_cooler",
  "self_kiosk",
  "rest_sofa",
  "sound_panel",
  "partition",
  "partition2",
  "white_noise",
  "charger_station",
  "air_purifier",
  "self_ramen",
  "massage_chair",
  "neon_sign",
  "figure_case",
  "cat_tower",
  "season_prop",
  "pc_seat",
];
/** 보내는 차수 (웹 제미나이 한 번에 7~10개씩) */
export const ROUNDS = [
  { no: 1, title: "바닥 깔개·장식", ids: ["bear_rug", "heart_rug", "star_rug", "paw_trail", "red_carpet", "garland_set", "plant_pot", "floor_lamp", "neon_sign", "season_prop"] },
  { no: 2, title: "손님 가구", ids: ["bookshelf", "arcade_cab", "vending", "rest_sofa", "massage_chair", "figure_case", "cat_tower", "self_kiosk", "charger_station"] },
  { no: 3, title: "설비", ids: ["induction", "golden_ladle", "pro_cooler", "self_ramen", "sound_panel", "partition", "partition2", "white_noise", "air_purifier"] },
  { no: 4, title: "PC 자리", ids: ["pc_seat"] },
];

/** 카탈로그에 없는 매장 고정 설비 (의뢰서 표에 쓸 정보 · 렌더러 PREVIEW_FIXTURES 와 맞춘다) */
export const FIXTURES = {
  pc_seat: { name: "PC 자리 (책상·모니터·본체·키보드·게이밍 의자)", size: "책상 2×1.5 (세로 좌석은 2×1.25 · 길드는 1.5×0.9) + 앞쪽 의자", height: 1.5, desc: "매장에서 제일 많이 보이는 손님 자리. 구역색·PC 등급색으로 바뀜", fn: "pcSeatModel" },
};
