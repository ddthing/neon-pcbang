/**
 * 사운드·이펙트 데이터와 고르기 규칙 (순수 모듈 — WebAudio 재생은 tycoon-v2.js).
 *
 * 음원 파일 없이 WebAudio 오실레이터로 합성한다(자체 제작 → 라이선스 걱정 없음, 용량 0).
 *  - 배경음: 시간대 4곡(아침·낮·저녁·심야) × 계절 음색 4종 + 이벤트 6곡
 *    (아레나 경기 · 결승 관람 · 라이벌 결전 · 가게 기념일 · 예고형 방문 · 제야의 종)
 *  - 효과음: 행동별 짧은 소리, 등급(약·중·강)별 이펙트 묶음, 자주 나는 소리는 음높이를 살짝 바꾸고 간격을 둔다
 *
 * 연출은 연출만: 이 모듈은 state 를 읽기만 하고 매출·시간을 바꾸지 않는다.
 */

const N = {
  A2: 110.0, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51,
};
const chord = (...k) => k.map((x) => N[x]);
const mel = (s) => s.trim().split(/\s+/).map((k) => (k === "." ? 0 : N[k]));
const bpm = (b) => 60 / b / 2; // 8분음표 길이(초)

/**
 * 곡 하나 = 화음 + 멜로디(0 또는 "." = 쉼표). 예전 형식(주파수 배열 + step)과
 * 새 형식(음이름 문자열 + bpm, 선택 칸 bass·counter·arp·drums)을 둘 다 쓴다 — 형식 설명은 tycoon-synth.mjs 머리말.
 * wave: 멜로디 음색, pad: 화음 음량, lead: 멜로디 음량
 */
export const BGM_THEMES = {
  // ── 시간대 (12-08 제미나이 1차: 음이름 문자열 형식, tycoon-synth.mjs 가 읽는다) ──
  // 아침: 밝고 가벼움 — 8마디, 베이스 + 위로 퉁기는 아르페지오, 하이햇만 듬성듬성 (12-08 제미나이 1차)
  morning: {
    label: "아침",
    bpm: 92,
    wave: "triangle",
    lead: 0.08,
    pad: 0.055,
    chords: [
      "C3 G3 C4 E4",
      "G2 D3 G3 B3",
      "A2 E3 A3 C4",
      "F2 C3 F3 A3",
      "F3 A3 C4 E4",
      "E3 G3 B3 D4",
      "D3 F3 A3 C4",
      "G2 D3 F3 B3",
    ],
    melody: "E5 . G5 . C6 . B5 G5   D5 . G5 . B5 . A5 G5   E5 . . C5 D5 . E5 .   F5 . A5 . G5 . . .   A5 . . G5 F5 . E5 .   G5 . . E5 D5 . B4 .   C5 . D5 E5 F5 . A5 .   G5 . F5 D5 . . . .",
    bass: "C2 . . . G2 . . .   G2 . . . D2 . . .   A2 . . . E2 . . .   F2 . . . C2 . G2 .   F2 . . . C3 . . .   E2 . . . B2 . . .   D2 . . . A2 . . .   G2 . . . D2 . G2 .",
    bassVol: 0.11,
    arp: "up",
    arpVol: 0.022,
    drums: {
      hat: "....x.......x...",
    },
  },
  // 낮: 활기, 가장 오래 듣는 곡 — 8마디, 걷는 베이스 + 대선율, 가벼운 킥·하이햇 (12-08 제미나이 1차)
  day: {
    label: "낮",
    bpm: 86,
    wave: "triangle",
    lead: 0.085,
    pad: 0.06,
    chords: [
      "C3 G3 C4 E4",
      "A2 E3 A3 C4",
      "F2 C3 F3 A3",
      "G2 D3 G3 B3",
      "E2 B2 E3 G3",
      "A2 E3 G3 C4",
      "D2 A2 D3 F3",
      "G2 D3 F3 B3",
    ],
    melody: "E5 . D5 C5 . D5 E5 .   C5 . A4 . G4 A4 . .   A4 . C5 D5 . C5 A4 .   B4 . D5 . G4 . . .   G5 . E5 D5 . E5 G5 .   E5 . C5 . B4 C5 . .   D5 . F5 E5 . D5 C5 .   D5 . B4 . G4 . D5 .",
    bass: "C2 . . . G2 . C2 .   A1 . . . E2 . A1 .   F2 . . . C2 . F2 .   G2 . . . D2 . G2 .   E2 . . . B2 . E2 .   A1 . . . E2 . G2 .   D2 . . . A2 . D2 .   G2 . . . D2 . B1 .",
    bassVol: 0.12,
    counter: ". . . . G4 . . .   . . . . . . E4 G4   . . . . F4 . . .   . . . . . B4 D5 .   . . . . B4 . . .   . . . . . . G4 E4   . . . . A4 . . .   . . . . . B4 . .",
    counterVol: 0.042,
    drums: {
      kick: "x.......x..x....",
      hat: "..x...x...x...x.",
    },
  },
  // 저녁: 차분 — 8마디, 느린 베이스 + 대선율, 드럼 없음 (12-08 제미나이 1차)
  evening: {
    label: "저녁",
    bpm: 72,
    wave: "sine",
    lead: 0.09,
    pad: 0.068,
    chords: [
      "A2 E3 A3 C4",
      "F2 C3 F3 A3",
      "C3 G3 C4 E4",
      "G2 D3 G3 B3",
      "D2 A2 C3 F3",
      "E2 B2 D3 G3",
      "F2 C3 E3 A3",
      "G2 D3 F3 B3",
    ],
    melody: "A4 . . C5 . E5 . .   F5 . E5 . C5 . . .   E5 . . G5 . E5 D5 .   D5 . . B4 . . . .   A4 . . D5 . F5 . .   G5 . E5 . B4 . . .   C5 . . E5 . A5 G5 .   E5 . D5 . B4 . . .",
    bass: "A1 . . . . E2 . .   F1 . . . . C2 . .   C2 . . . . G2 . .   G1 . . . . D2 . .   D2 . . . . A2 . .   E2 . . . . B2 . .   F1 . . . . C2 . .   G1 . . . . D2 . .",
    bassVol: 0.1,
    counter: ". . . . . . C4 .   . . . . . A4 G4 .   . . . . . . G4 .   . . . . . G4 A4 .   . . . . . . A4 .   . . . . . G4 E4 .   . . . . . . E5 .   . . . . . G4 . .",
    counterVol: 0.045,
  },
  // 심야: 조용하고 몽글 — 8마디, 음 적게, 오르내리는 아르페지오 아주 작게 (12-08 제미나이 1차)
  late: {
    label: "심야",
    bpm: 60,
    wave: "sine",
    lead: 0.07,
    pad: 0.065,
    chords: [
      "F3 A3 C4 E4",
      "E3 G3 B3 D4",
      "D3 F3 A3 C4",
      "C3 E3 G3 B3",
      "A2 E3 G3 C4",
      "F3 A3 C4 E4",
      "D3 F3 A3 C4",
      "G2 D3 G3 B3",
    ],
    melody: ". . E5 . . . C5 .   . . D5 . . B4 . .   . . A4 . C5 . . .   . . G4 . . . . .   . . C5 . . . E5 .   . . G5 . . E5 . .   . . F5 . C5 . . .   . . D5 . . . . .",
    bass: "F2 . . . . . . .   E2 . . . . . . .   D2 . . . . . . .   C2 . . . . . G1 .   A1 . . . . . . .   F1 . . . . . . .   D2 . . . . . . .   G1 . . . . . . .",
    bassVol: 0.085,
    arp: "updown",
    arpVol: 0.018,
  },
  // ── 이벤트 (12-09 제미나이 3차) ──
  // 가게 기념일 당일: 통통 튀는 축하 — 하이햇만, 위로 퉁기는 아르페지오 (12-09 제미나이 3차)
  party: {
    label: "가게 기념일",
    event: true,
    bpm: 98,
    wave: "triangle",
    lead: 0.085,
    pad: 0.065,
    chords: [
      "C3 G3 C4 E4",
      "F2 C3 F3 A3",
      "G2 D3 G3 B3",
      "C3 G3 C4 E4",
      "A2 E3 A3 C4",
      "D2 A2 D3 F3",
      "G2 D3 F3 B3",
      "C3 G3 C4 E4",
    ],
    melody: "C5 E5 G5 . E5 G5 C6 .   A5 . F5 A5 . G5 F5 .   D5 G5 B5 . A5 . G5 F5   E5 . G5 . C6 . . .   E5 A5 C6 . B5 A5 G5 .   F5 . A5 . D6 . C6 A5   B5 . G5 D5 . G5 B5 .   C6 . G5 E5 . G5 . .",
    bass: "C2 . G2 . C2 . G2 .   F2 . C2 . F2 . C2 .   G2 . D2 . G2 . D2 .   C2 . G2 . C2 . B1 .   A1 . E2 . A1 . E2 .   D2 . A2 . D2 . A2 .   G2 . D2 . G2 . B1 .   C2 . G2 . C2 . . .",
    bassVol: 0.12,
    arp: "up",
    arpVol: 0.025,
    drums: {
      hat: "..x...x...x...x.",
    },
  },
  // 예고형 방문 당일 영업 중: 방송 오프닝 — 드럼 없음, 오르내리는 아르페지오 (12-09 제미나이 3차)
  live: {
    label: "예고형 방문",
    event: true,
    bpm: 104,
    wave: "triangle",
    lead: 0.088,
    pad: 0.065,
    chords: [
      "A2 E3 A3 C4",
      "F2 C3 F3 A3",
      "C3 G3 C4 E4",
      "G2 D3 G3 B3",
      "F2 C3 E3 A3",
      "G2 D3 G3 B3",
      "E2 B2 D3 G3",
      "G2 D3 F3 B3",
    ],
    melody: "E5 . G5 . A5 . G5 E5   C5 . D5 E5 . . A4 C5   E5 . G5 . A5 G5 E5 .   D5 . B4 D5 . G5 . .   A5 . G5 E5 . F5 A5 .   B5 . A5 G5 . D5 G5 .   G5 . E5 D5 . B4 D5 E5   D5 . G5 . B5 . G5 .",
    bass: "A1 . . A1 E2 . A1 .   F2 . . F2 C2 . F2 .   C2 . . C2 G2 . C2 .   G2 . . G2 D2 . G2 .   F2 . . F2 C3 . F2 .   G2 . . G2 D2 . G2 .   E2 . . E2 B2 . E2 .   G2 . D2 . G2 . B1 .",
    bassVol: 0.125,
    arp: "updown",
    arpVol: 0.028,
  },
  // 아레나 경기 중: 응원 박자 — 킥 4박·스네어 2·4박, 대선율 (12-09 제미나이 3차)
  arena: {
    label: "아레나 경기",
    event: true,
    bpm: 120,
    wave: "square",
    lead: 0.04,
    pad: 0.068,
    chords: [
      "A2 E3 A3 C4",
      "G2 D3 G3 B3",
      "F2 C3 F3 A3",
      "E2 B2 E3 G3",
      "F2 C3 F3 A3",
      "G2 D3 G3 B3",
      "A2 E3 A3 C4",
      "E2 B2 D3 G3",
    ],
    melody: "A4 . C5 . E5 . G5 A5   G5 . E5 . D5 . B4 .   C5 . F5 . A5 . G5 F5   E5 . . B4 . E5 . .   F5 . A5 . C6 . A5 G5   B5 . G5 . D5 . G5 .   A5 . G5 E5 . C5 E5 .   G5 . E5 . B4 . E5 .",
    bass: "A1 . A2 . E2 . A1 .   G1 . G2 . D2 . G1 .   F1 . F2 . C2 . F1 .   E1 . E2 . B1 . E1 .   F1 . F2 . C2 . F1 .   G1 . G2 . D2 . G1 .   A1 . A2 . E2 . A1 .   E1 . B1 . E2 . G1 .",
    bassVol: 0.14,
    counter: ". . . . C5 . . .   . . . . . G4 B4 .   . . . . C5 . . .   . . . . G4 . B4 .   . . . . A4 . . .   . . . . . B4 D5 .   . . . . C5 . . .   . . . . . G4 B4 .",
    counterVol: 0.048,
    drums: {
      kick: "x...x...x...x...",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
    },
  },
  // 협곡 결승 관람: 웅장한 행진 — 대선율 + 드럼 (12-09 제미나이 3차)
  finals: {
    label: "결승 관람",
    event: true,
    bpm: 112,
    wave: "triangle",
    lead: 0.09,
    pad: 0.075,
    chords: [
      "C3 G3 C4 E4",
      "A2 E3 A3 C4",
      "F2 C3 F3 A3",
      "G2 D3 G3 B3",
      "E2 B2 E3 G3",
      "A2 E3 A3 C4",
      "F2 C3 F3 A3",
      "G2 D3 G3 B3",
    ],
    melody: "C5 . . G4 C5 . E5 .   E5 . . C5 A4 . C5 .   F5 . E5 . D5 . C5 .   D5 . . . G5 . . .   G5 . . E5 B4 . E5 .   A5 . . G5 E5 . C5 .   F5 . G5 A5 . G5 F5 .   G5 . . D5 G5 . B5 .",
    bass: "C2 . . . G2 . C2 .   A1 . . . E2 . A1 .   F1 . . . C2 . F1 .   G1 . . . D2 . G1 .   E1 . . . B1 . E1 .   A1 . . . E2 . A1 .   F1 . . . C2 . F1 .   G1 . D2 . G2 . D2 .",
    bassVol: 0.14,
    counter: ". . . . G4 . C5 .   . . . . E4 . A4 .   A4 . . . F4 . A4 .   . . B4 . D5 . B4 .   . . . . G4 . B4 .   . . . . C5 . A4 .   A4 . . . C5 . A4 .   . . B4 . D5 . G5 .",
    counterVol: 0.052,
    drums: {
      kick: "x...x...x...x...",
      snare: "....x.....x.x...",
      hat: "x.x.x.x.x.x.x.x.",
    },
  },
  // 라이벌 결전(길 건너 가격 전쟁·대회 기간): 살짝 긴장, Dm 단조 (12-09 제미나이 3차)
  rival: {
    label: "라이벌 결전",
    event: true,
    bpm: 108,
    wave: "triangle",
    lead: 0.088,
    pad: 0.065,
    chords: [
      "D3 A3 D4 F4",
      "Bb2 F3 Bb3 D4",
      "C3 G3 C4 E4",
      "A2 E3 A3 C4",
      "G2 D3 G3 Bb3",
      "A2 E3 A3 C4",
      "Bb2 F3 Bb3 D4",
      "C3 G3 C4 E4",
    ],
    melody: "D5 . F5 . A5 . F5 D5   . . D5 . F5 . G5 F5   E5 . G5 . C6 . G5 E5   . . E5 . C5 . A4 .   G5 . F5 D5 . Bb4 D5 .   E5 . D5 C5 . A4 C5 .   D5 . F5 G5 . A5 F5 .   G5 . E5 C5 . E5 . .",
    bass: "D2 . . D2 A2 . F2 .   Bb1 . . Bb1 F2 . D2 .   C2 . . C2 G2 . E2 .   A1 . . A1 E2 . C2 .   G1 . . G1 D2 . Bb1 .   A1 . . A1 E2 . C2 .   Bb1 . . Bb1 F2 . D2 .   C2 . G2 . C2 . E2 .",
    bassVol: 0.13,
    arp: "down",
    arpVol: 0.024,
    drums: {
      kick: "x.....x.x.....x.",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
    },
  },
  // 제야의 종(12/31 밤): 느리고 맑게, 비워 둠 — 종소리 층은 tycoon-v2.js 의 실제 종이 맡는다 (12-09 제미나이 3차)
  bell: {
    label: "제야의 종",
    event: true,
    bpm: 56,
    wave: "sine",
    lead: 0.075,
    pad: 0.075,
    chords: [
      "C3 G3 C4 E4",
      "F3 C4 F4 A4",
      "A2 E3 A3 C4",
      "G2 D3 G3 B3",
      "F2 C3 F3 A3",
      "E2 B2 E3 G3",
      "D2 A2 D3 F3",
      "G2 D3 G3 B3",
    ],
    melody: "G5 . . . E5 . . .   F5 . . . C5 . . .   E5 . . . C5 . . .   D5 . . . . . . .   A5 . . . F5 . . .   G5 . . . E5 . . .   F5 . . . D5 . . .   D5 . . . . . . .",
    bass: "C2 . . . . . . .   F2 . . . . . . .   A1 . . . . . . .   G1 . . . . . . .   F1 . . . . . . .   E1 . . . . . . .   D2 . . . . . . .   G1 . . . . . . .",
    bassVol: 0.085,
  },
};

/** 계절 음색: 기본 멜로디는 그대로, 악기(파형)·필터·반짝이 층만 바꾼다 */
export const SEASON_TONES = {
  spring: { label: "봄", wave: null, cutoff: 2000, sparkle: "pluck", sparkleVol: 0.03, detune: 0 },
  summer: { label: "여름", wave: "square", cutoff: 2400, sparkle: null, sparkleVol: 0, detune: 0, leadMul: 0.45 },
  autumn: { label: "가을", wave: "sine", cutoff: 1400, sparkle: null, sparkleVol: 0, detune: -6 },
  winter: { label: "겨울", wave: null, cutoff: 1700, sparkle: "bell", sparkleVol: 0.028, detune: 0 },
};

/** 게임 시각 → 시간대 (아침 6~11 · 낮 11~17 · 저녁 17~22 · 심야 22~6) */
export function timeSlot(minutes = 0) {
  const h = Math.floor((Number(minutes) || 0) / 60) % 24;
  if (h >= 6 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "day";
  if (h >= 17 && h < 22) return "evening";
  return "late";
}

const SEASON_IDS = ["spring", "summer", "autumn", "winter"];
export function seasonOf(state) {
  return SEASON_IDS[((state?.seasonIndex || 0) % 4 + 4) % 4];
}

/**
 * 지금 틀 곡. 우선순위: 제야의 종 > 결승 관람 > 아레나 경기 > 예고형 방문 > 라이벌 결전 > 가게 기념일 > 시간대.
 * ctx: { finals, matchLive, bellNight } — 다른 모듈 판정은 부르는 쪽이 넘긴다(이 모듈은 의존 없음).
 */
export function pickBgm(state, ctx = {}) {
  const season = seasonOf(state);
  const day = state?.day || 1;
  let id = null;
  if (ctx.bellNight) id = "bell";
  else if (ctx.finals) id = "finals";
  else if (ctx.matchLive) id = "arena";
  else if (state?.occasions?.visit?.day === day && state?.dayPhase === "open") id = "live";
  else if (rivalShowdown(state)) id = "rival";
  else if (state?.occasions?.anniv?.day === day) id = "party";
  if (!id) id = timeSlot(state?.minutes);
  return { id, season, theme: BGM_THEMES[id], tone: SEASON_TONES[season] };
}

/** 라이벌 결전: 길 건너 가게가 가격 전쟁·유행 게임 대회를 벌이는 중 (영업 중일 때만) */
export function rivalShowdown(state) {
  const r = state?.rival;
  if (!r || r.disabled || state?.dayPhase !== "open") return false;
  const p = r.promo;
  return Boolean(p && (p.kind === "pricewar" || p.kind === "tourney") && p.until >= (state.day || 1));
}

// ── 효과음 ───────────────────────────────────────────
/**
 * tier: light(일상) · medium(중간 사건) · strong(큰 사건). gap: 같은 소리를 다시 낼 수 있는 최소 간격(ms).
 * notes: [음이름 또는 주파수, 길이초, (음량 배율)]. vary: 음높이 흔들기(센트) — 반복 피로 줄이기
 */
// 12-08 제미나이 2차: 음은 음이름, 셋째 값 = 그 음 음량 배율, harm = 작은 둘째 음, echo = 마지막 음 메아리 (tycoon-synth.mjs playSfxDef)
export const SFX = {
  tap: { tier: "light", wave: "triangle", vol: 0.075, gap: 60, vary: 25, notes: [["G5", 0.025, 0.85], ["C6", 0.035, 1]] },
  coin: { tier: "light", wave: "triangle", vol: 0.095, gap: 90, vary: 45, harm: 2, notes: [["B5", 0.045, 0.9], ["E6", 0.11, 1.05]] },
  serve: { tier: "light", wave: "sine", vol: 0.09, gap: 120, vary: 45, harm: 1.5, notes: [["E5", 0.04, 0.85], ["G5", 0.04, 0.95], ["C6", 0.08, 1.05]] },
  order: { tier: "light", wave: "sine", vol: 0.085, gap: 200, vary: 20, harm: 2, notes: [["E6", 0.065, 1], ["C6", 0.13, 0.85]] },
  clean: { tier: "light", wave: "triangle", vol: 0.095, gap: 120, vary: 40, harm: 1.5, noise: 0.06, notes: [["D5", 0.04, 0.75], ["G5", 0.04, 0.9], ["B5", 0.07, 1]] },
  cook: { tier: "light", wave: "triangle", vol: 0.1, gap: 150, vary: 30, harm: 1.5, notes: [["C5", 0.04, 0.8], ["E5", 0.04, 0.9], ["G5", 0.045, 1], ["C6", 0.09, 1.1]] },
  heart: { tier: "light", wave: "sine", vol: 0.1, gap: 150, vary: 30, harm: 1.26, notes: [["G5", 0.045, 0.85], ["B5", 0.05, 0.95], ["D6", 0.11, 1.05]] },
  // 실수: 사인파로 낮게 내려감 (혼내는 느낌 금지)
  miss: { tier: "light", wave: "sine", vol: 0.085, gap: 200, vary: 15, notes: [["F4", 0.06, 0.9], ["E4", 0.06, 0.8], ["D4", 0.11, 0.65]] },
  notice: { tier: "medium", wave: "sine", vol: 0.11, gap: 400, vary: 0, harm: 1.5, echo: 0.12, notes: [["G5", 0.055, 0.9], ["D6", 0.12, 1.05]] },
  day: { tier: "medium", wave: "triangle", vol: 0.11, gap: 400, vary: 0, harm: 1.5, echo: 0.14, notes: [["A4", 0.065, 0.85], ["C#5", 0.065, 0.95], ["E5", 0.07, 1], ["A5", 0.14, 1.05]] },
  hire: { tier: "medium", wave: "triangle", vol: 0.115, gap: 300, vary: 0, harm: 1.26, echo: 0.12, notes: [["G4", 0.055, 0.85], ["B4", 0.055, 0.95], ["D5", 0.06, 1], ["G5", 0.13, 1.1]] },
  // 해고·내보내기: 부드럽게 내려가는 세 음 (꾸중 느낌 금지)
  release: { tier: "light", wave: "sine", vol: 0.085, gap: 300, vary: 0, notes: [["G5", 0.065, 0.9], ["E5", 0.065, 0.8], ["C5", 0.12, 0.65]] },
  quest: { tier: "medium", wave: "triangle", vol: 0.12, gap: 300, vary: 0, harm: 1.5, echo: 0.14, notes: [["C5", 0.05, 0.85], ["E5", 0.05, 0.95], ["G5", 0.055, 1], ["E6", 0.15, 1.15]] },
  level: { tier: "medium", wave: "triangle", vol: 0.115, gap: 250, vary: 0, harm: 1.5, echo: 0.11, notes: [["C5", 0.05, 0.85], ["E5", 0.05, 0.95], ["G5", 0.05, 1], ["C6", 0.13, 1.1]] },
  rankup: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, harm: 1.5, echo: 0.18, pad: true, notes: [["C5", 0.075, 0.85], ["E5", 0.075, 0.9], ["G5", 0.075, 0.95], ["C6", 0.1, 1.05], ["G5", 0.06, 0.9], ["C6", 0.08, 1.05], ["E6", 0.32, 1.2]] },
  title: { tier: "strong", wave: "sine", vol: 0.135, gap: 1500, vary: 0, harm: 2, echo: 0.2, pad: true, notes: [["G5", 0.07, 0.85], ["B5", 0.07, 0.95], ["D6", 0.07, 1], ["G6", 0.1, 1.1], ["D6", 0.06, 0.9], ["G6", 0.28, 1.2]] },
  win: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, harm: 1.5, echo: 0.18, pad: true, cheer: true, notes: [["G4", 0.07, 0.85], ["C5", 0.07, 0.9], ["E5", 0.07, 0.95], ["G5", 0.1, 1.05], ["E5", 0.055, 0.9], ["G5", 0.065, 1.05], ["C6", 0.34, 1.2]] },
  fanfare: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, harm: 1.26, echo: 0.2, pad: true, notes: [["C5", 0.07, 0.85], ["F5", 0.07, 0.9], ["A5", 0.07, 0.95], ["C6", 0.1, 1.05], ["G5", 0.06, 0.9], ["C6", 0.075, 1.05], ["F6", 0.3, 1.2]] },
};

/** 예전 이름 → 새 효과음 (엔진 이벤트 sound 값은 그대로 두고 여기서 읽는다) */
export function sfxDef(kind) {
  return SFX[kind] || SFX.coin;
}

export function sfxTier(kind) {
  return sfxDef(kind).tier;
}

/** 음높이 흔들기 배율 (rand 0~1 → ±vary 센트). 같은 소리가 연달아 나도 덜 거슬리게 */
export function sfxPitch(kind, rand = Math.random) {
  const v = sfxDef(kind).vary || 0;
  if (!v) return 1;
  return Math.pow(2, ((rand() * 2 - 1) * v) / 1200);
}

/** 같은 소리 간격 제한: last = { kind: ms } 를 갱신하고, 지금 내도 되면 true */
export function sfxAllowed(kind, now, last) {
  const gap = sfxDef(kind).gap || 0;
  const prev = last[kind];
  if (prev != null && now - prev < gap) return false;
  last[kind] = now;
  return true;
}

// ── 이펙트 등급 ───────────────────────────────────────
/**
 * 행동이 끝나는 순간 소리 + 반짝임 + 숫자 팝업을 함께. fx 는 렌더러 FX_PRESETS 이름.
 * flash: 화면 가장자리 은은한 빛(강한 사건만), shake: 카메라 살짝 흔들림(강한 사건만) — 설정에서 끌 수 있다
 */
export const EFFECT_TIERS = {
  light: { fx: "sparkle", flash: false, shake: 0 },
  medium: { fx: "sparkle", flash: false, shake: 0, pop: true },
  strong: { fx: "unlock", flash: true, shake: 0.18, pop: true },
};

export function effectFor(kind, { reduceFx = false } = {}) {
  const tier = sfxTier(kind);
  const e = EFFECT_TIERS[tier];
  return { tier, fx: e.fx, pop: Boolean(e.pop), flash: !reduceFx && e.flash, shake: reduceFx ? 0 : e.shake };
}

// ── 설정 ─────────────────────────────────────────────
export const AUDIO_PREFS_KEY = "gilmotungi-tycoon-v2-audio";
export const DEFAULT_PREFS = { sfxVol: 0.8, bgmVol: 0.6, reduceFx: false };

const clamp01 = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d;
};

export function normalizeAudioPrefs(raw) {
  const o = raw && typeof raw === "object" ? raw : {};
  return {
    sfxVol: clamp01(o.sfxVol, DEFAULT_PREFS.sfxVol),
    bgmVol: clamp01(o.bgmVol, DEFAULT_PREFS.bgmVol),
    reduceFx: Boolean(o.reduceFx),
  };
}
