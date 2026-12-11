// 길모퉁이 PC방 — 아바타 옷장 데이터 및 6자리 hex 코드 정규화/인코딩
// 3D 로우폴리 봉제인형(NDS Soft Low-Poly Plushie) 캐릭터와 기존 세이브 호환을 함께 유지한다.
// 11종족: 사람, 고양이, 곰, 토끼, 쥐, 기린, 여우, 강아지, 다람쥐, 펭귄, 돌고래
// (id 6 은 세이브 호환을 위해 내부 species 키 "tiger" 를 유지하고 이름·꼬리만 여우로 바꿨다 · 2026-12-05 사용자 피드백)

export const AVATAR_WARDROBE = {
  skins: [
    { id: 0, name: "사람", species: "human", base: "#f5d7c4", hi: "#ffefe4", shade: "#cfa791", muzzle: "#f5d7c4", iris: "#4f3a3f" },
    { id: 1, name: "고양이", species: "cat", base: "#f2ece1", hi: "#faf5ec", shade: "#c7bdb0", muzzle: "#faf5ec", iris: "#384a48" },
    { id: 2, name: "곰", species: "bear", base: "#c4a68d", hi: "#e6d3be", shade: "#967860", muzzle: "#f5efe2", iris: "#3f2e22" },
    { id: 3, name: "토끼", species: "bunny", base: "#f7ecee", hi: "#fff6f8", shade: "#d4bcc2", muzzle: "#fff6f8", iris: "#4f3a3f" },
    { id: 4, name: "쥐", species: "mouse", base: "#d6d9e2", hi: "#edf0f7", shade: "#a4a9ba", muzzle: "#f4f6fb", iris: "#3e4452" },
    { id: 5, name: "기린", species: "giraffe", base: "#ecd494", hi: "#faecc0", shade: "#c2a666", muzzle: "#faf3dc", iris: "#4a4339" },
    { id: 6, name: "여우", species: "tiger", base: "#e8aa7b", hi: "#f7cb9e", shade: "#ba7d54", muzzle: "#faf0e2", iris: "#4f3628" },
    { id: 7, name: "강아지", species: "dog", base: "#e6decb", hi: "#f5efe2", shade: "#bfb297", muzzle: "#f7f3e8", iris: "#4a4339" },
    { id: 8, name: "다람쥐", species: "squirrel", base: "#bf9374", hi: "#deb899", shade: "#91684c", muzzle: "#f5e8d6", iris: "#3f2e22" },
    { id: 9, name: "펭귄", species: "penguin", base: "#626b80", hi: "#8791a8", shade: "#434a5c", muzzle: "#f5f1eb", iris: "#373a42", beak: "#f0b775" },
    { id: 10, name: "돌고래", species: "dolphin", base: "#b7cfe0", hi: "#d9e8f2", shade: "#87a3b8", muzzle: "#eef5fa", iris: "#3e4452" },
  ],
  hairs: [
    { id: 0, name: "내추럴 숏컷" },
    { id: 1, name: "포근 단발뱅" },
    { id: 2, name: "롱 웨이브" },
    { id: 3, name: "트윈 만두머리" },
    { id: 4, name: "삐죽 숏컷" },
    { id: 5, name: "코지 비니" },
    { id: 6, name: "리본 반묶음" },
    { id: 7, name: "하이 포니테일" },
    { id: 8, name: "히메 롱 스트레이트" },
    { id: 9, name: "똥머리" },
    { id: 10, name: "양갈래 땋기" },
    { id: 11, name: "뽀글 아프로" },
    { id: 12, name: "트윈테일" },
    { id: 13, name: "울프 레이어드" },
  ],
  hairColors: [
    { id: 0, name: "코코아 브라운", base: "#8b6957", hi: "#b08c78", sh: "#634739" },
    { id: 1, name: "에스프레소 블랙", base: "#47434d", hi: "#686270", sh: "#2f2c36" },
    { id: 2, name: "밀크 카라멜", base: "#c9956b", hi: "#e6b892", sh: "#9c6d49" },
    { id: 3, name: "허니 블론드", base: "#e8ca82", hi: "#f7e3ad", sh: "#bfa15c" },
    { id: 4, name: "딸기 로즈", base: "#db8fa2", hi: "#f2b6c5", sh: "#ad6577" },
    { id: 5, name: "말차 민트", base: "#7eb09a", hi: "#a8d1be", sh: "#588571" },
    { id: 6, name: "밀크티 베이지", base: "#d4c3ab", hi: "#ede0cd", sh: "#ab9880" },
    { id: 7, name: "슈가 실버", base: "#d8dce6", hi: "#f0f3fa", sh: "#aeb4c2" },
    { id: 8, name: "타로 라벤더", base: "#b29cd4", hi: "#d2c1ed", sh: "#8771ab" },
    { id: 9, name: "소다 블루", base: "#8ebce0", hi: "#b8daf5", sh: "#6693b8" },
    { id: 10, name: "복숭아 피치", base: "#ebb096", hi: "#fcd0bd", sh: "#c2866c" },
    { id: 11, name: "흑임자 그레이", base: "#878a94", hi: "#abafb8", sh: "#61646e" },
  ],
  outfits: [
    { id: 0, name: "기본 멜빵", style: "overalls", body: "#84ba9f", hi: "#a8d4bd", sub: "#5e9178", accent: "#f7ede2", tie: "#ecc97d" },
    { id: 1, name: "일상 멜빵", style: "overalls_daily", body: "#98bad9", hi: "#b8d4ed", sub: "#6f92b3", accent: "#faf3e8", tie: "#eda982" },
    { id: 2, name: "캐주얼 후드", style: "hoodie", body: "#e89cb0", hi: "#f5bccb", sub: "#bd7487", accent: "#faf2e8", tie: "#f5dd98" },
    { id: 3, name: "포근한 잠옷", style: "pajama", body: "#a6d1cb", hi: "#c4e5e0", sub: "#7aa8a2", accent: "#faf4ec", tie: "#efb4c2" },
    { id: 4, name: "꿈나라 요정", style: "fairy", body: "#c4b0e6", hi: "#dacbf2", sub: "#9682bd", accent: "#f7e6a8", tie: "#f2b8cf" },
    { id: 5, name: "봄·외출 피크닉", style: "picnic", body: "#efb8c8", hi: "#fad2de", sub: "#c48c9d", accent: "#faf3eb", tie: "#a4cfa8" },
    { id: 6, name: "여름 바캉스", style: "vacation", body: "#8fc2de", hi: "#b3daf0", sub: "#679ab8", accent: "#faf4ec", tie: "#ea9c8c" },
    { id: 7, name: "비 오는 날 우비", style: "raincoat", body: "#f0d27d", hi: "#fae4a6", sub: "#c7a854", accent: "#a895d1", tie: "#826fb0" },
    { id: 8, name: "가을 캠핑·탐험", style: "camping", body: "#c49a79", hi: "#deb899", sub: "#966f52", accent: "#9ab082", tie: "#de8a7a" },
    { id: 9, name: "겨울 방한복", style: "winter", body: "#7f9cc0", hi: "#a4bddb", sub: "#5a7699", accent: "#f2dec4", tie: "#e08e88" },
    { id: 10, name: "학교 교복", style: "school", body: "#6d7591", hi: "#8e96b3", sub: "#4d546e", accent: "#faf3ec", tie: "#d47b8a" },
    { id: 11, name: "꼬마 요리사", style: "chef", body: "#f5ede2", hi: "#faf5ed", sub: "#cfc4b6", accent: "#e08594", tie: "#8896ad" },
    { id: 12, name: "새싹 가드너", style: "gardener", body: "#9bc293", hi: "#bddbb7", sub: "#73996b", accent: "#ebd3a6", tie: "#89a8c7" },
    { id: 13, name: "K-Pop 아이돌", style: "idol", body: "#b28cd4", hi: "#ccb0e8", sub: "#8864ab", accent: "#f7df94", tie: "#ed94bd" },
    { id: 14, name: "할로윈 축제", style: "halloween", body: "#8772a6", hi: "#a692c4", sub: "#614e7d", accent: "#eda672", tie: "#f5d687" },
    { id: 15, name: "크리스마스", style: "christmas", body: "#d97b85", hi: "#ed9ea6", sub: "#ab555f", accent: "#7db591", tie: "#faf0e2" },
  ],
  headsets: [
    { id: 0, name: "착용 안 함", color: null },
    { id: 1, name: "게이밍 헤드셋", kind: "headset", color: "#84ba9f", band: "#5a4d5c" },
    { id: 2, name: "고양이귀 헤드폰", kind: "catphone", color: "#ea96ab", band: "#6e555e", ears: true },
    { id: 3, name: "아기자기 베레모", kind: "beret", color: "#de8393", band: "#a65867" },
    { id: 4, name: "봄날 꽃 화관", kind: "flower", color: "#f4b5c8", band: "#8cc294" },
    { id: 5, name: "수면 나이트캡", kind: "sleepcap", color: "#a6d1cb", band: "#faf2e6" },
    { id: 6, name: "꼬마 셰프 모자", kind: "chefhat", color: "#f7efe5", band: "#cfc4b6" },
    { id: 7, name: "새싹 밀짚모자", kind: "strawhat", color: "#ebd59d", band: "#96bd8d" },
    { id: 8, name: "사파리 탐험모", kind: "safari", color: "#c9ab84", band: "#8c6f4f" },
    { id: 9, name: "가을 털 비니", kind: "beanie", color: "#de957e", band: "#ad6954" },
    { id: 10, name: "겨울 방한 귀마개", kind: "earmuffs", color: "#f0a3b3", band: "#876973" },
    { id: 11, name: "할로윈 마녀모자", kind: "witch", color: "#826b9e", band: "#eba36c" },
    { id: 12, name: "산타 모자", kind: "santa", color: "#db747f", band: "#faf2e6" },
    { id: 13, name: "바캉스 버킷햇", kind: "bucket", color: "#e8d2b5", band: "#89b8d9" },
    { id: 14, name: "우비 후드", kind: "rainhood", color: "#f0d27d", band: "#a895d1" },
    { id: 15, name: "아이돌 미니 왕관", kind: "crown", color: "#f2ce6b", band: "#c49c43", crown: true },
  ],
  accessories: [
    { id: 0, name: "없음" },
    { id: 1, name: "동글 안경" },
    { id: 2, name: "바캉스 선글라스·튜브" },
    { id: 3, name: "포근 겨울 목도리" },
    { id: 4, name: "나비넥타이·리본" },
    { id: 5, name: "피크닉 가방·카메라" },
    { id: 6, name: "모험가 배낭" },
    { id: 7, name: "K-Pop 마이크" },
    { id: 8, name: "뱀파이어 망토·호박" },
    { id: 9, name: "가을 따뜻한 텀블러" },
    { id: 10, name: "꿈나라 요정 날개" },
    { id: 11, name: "사탕 홍조 스파클" },
    { id: 12, name: "하트 선글라스", cosmeticId: "heart_shades", unlockAchv: "C-02" },
    { id: 13, name: "PC방 알바 앞치마", cosmeticId: "gold_apron", unlockAchv: "M-02" },
    { id: 14, name: "고양이귀 게이밍 바이저", cosmeticId: "rgb_visor", unlockAchv: "C-08" },
    { id: 15, name: "VIP 사장님 제복", cosmeticId: "vip_uniform", unlockAchv: "M-04" },
  ],
  patterns: [
    { id: 0, name: "무늬 없음", kind: "none" },
    { id: 1, name: "턱시도 배", kind: "belly" },
    { id: 2, name: "호랑이 줄무늬", kind: "stripes" },
    { id: 3, name: "젖소 점박이", kind: "spots" },
    { id: 4, name: "하트 패치", kind: "heart" },
    { id: 5, name: "별빛 패치", kind: "star" },
  ],
  expressions: [
    { id: 0, name: "반짝 기본", style: "cute" },
    { id: 1, name: "싱글벙글", style: "happy" },
    { id: 2, name: "새침 도도", style: "cool" },
    { id: 3, name: "졸린 멍때림", style: "sleepy" },
    { id: 4, name: "윙크 찡긋", style: "wink" },
    { id: 5, name: "반짝 별눈", style: "starry" },
    { id: 6, name: "놀람·당황", style: "surprised" },
    // 12-11 노션 「얼굴 추가」: 9종 (「진지 단호」는 화남과 구분이 약해 뺌). 아바타 코드 한 칸(16진수)이라 16종이 끝
    { id: 7, name: "하트 눈", style: "heart" },
    { id: 8, name: "빵 터진 웃음", style: "laugh" },
    { id: 9, name: "메롱 장난", style: "tongue" },
    { id: 10, name: "개그 멍청이", style: "goofy" },
    { id: 11, name: "삐짐 토라짐", style: "pout" },
    { id: 12, name: "울먹", style: "teary" },
    { id: 13, name: "눈물 폭포", style: "sob" },
    { id: 14, name: "쿨쿨 수면", style: "snooze" },
    { id: 15, name: "화남 불끈", style: "angry" },
  ],
};

export function normalizeAvatarCode(code, fallbackColor = 0) {
  if (typeof code === "string" && /^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(code)) {
    return {
      skin: parseInt(code[0], 16) % AVATAR_WARDROBE.skins.length,
      hair: parseInt(code[1], 16) % AVATAR_WARDROBE.hairs.length,
      hairColor: parseInt(code[2], 16) % AVATAR_WARDROBE.hairColors.length,
      outfit: parseInt(code[3], 16) % AVATAR_WARDROBE.outfits.length,
      headset: parseInt(code[4], 16) % AVATAR_WARDROBE.headsets.length,
      accessory: parseInt(code[5], 16) % AVATAR_WARDROBE.accessories.length,
      pattern: code.length >= 7 ? parseInt(code[6], 16) % AVATAR_WARDROBE.patterns.length : 0,
      expression: code.length >= 8 ? parseInt(code[7], 16) % AVATAR_WARDROBE.expressions.length : 0,
    };
  }
  const seed = Number.isInteger(fallbackColor) ? Math.abs(fallbackColor) : 0;
  return {
    skin: seed % AVATAR_WARDROBE.skins.length,
    hair: seed % AVATAR_WARDROBE.hairs.length,
    hairColor: seed % AVATAR_WARDROBE.hairColors.length,
    outfit: seed % AVATAR_WARDROBE.outfits.length,
    headset: seed % 5 === 1 ? 1 : 0,
    accessory: 0,
    pattern: 0,
    expression: 0,
  };
}

export function encodeAvatarCode(cfg) {
  const nibbles = [
    (cfg.skin ?? 0) % AVATAR_WARDROBE.skins.length,
    (cfg.hair ?? 0) % AVATAR_WARDROBE.hairs.length,
    (cfg.hairColor ?? 0) % AVATAR_WARDROBE.hairColors.length,
    (cfg.outfit ?? 0) % AVATAR_WARDROBE.outfits.length,
    (cfg.headset ?? 0) % AVATAR_WARDROBE.headsets.length,
    (cfg.accessory ?? 0) % AVATAR_WARDROBE.accessories.length,
  ];
  const pattern = (cfg.pattern ?? 0) % AVATAR_WARDROBE.patterns.length;
  const expression = (cfg.expression ?? 0) % AVATAR_WARDROBE.expressions.length;
  if (pattern > 0 || expression > 0) nibbles.push(pattern, expression);
  return nibbles.map((n) => n.toString(16)).join("");
}

export const BUILTIN_AVATAR_CODES = new Set(Array.from({ length: 16 }, (_, seed) =>
  encodeAvatarCode(normalizeAvatarCode(null, seed))));

export function isCosmeticUnlocked(state, entry) {
  if (!entry || (!entry.cosmeticId && !entry.unlockAchv)) return true;
  if (entry.cosmeticId && state?.meta?.unlocks?.cosmetics?.includes(entry.cosmeticId)) return true;
  if (entry.unlockAchv && state?.meta?.achv?.done?.[entry.unlockAchv]) return true;
  return false;
}
