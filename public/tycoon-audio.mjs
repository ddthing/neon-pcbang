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
 * 곡 하나 = 화음 4개(한 화음 8스텝) + 멜로디 32스텝(0 = 쉼표).
 * wave: 멜로디 음색, pad: 화음 음량, lead: 멜로디 음량, swing: 짝수 스텝 뒤로 미는 비율
 */
export const BGM_THEMES = {
  // ── 시간대 ──
  morning: { // 밝고 가벼움: C – G – Am – F, 높은 음역 통통
    label: "아침", step: bpm(92), wave: "triangle", lead: 0.085, pad: 0.06,
    chords: [chord("C3", "G3", "C4", "E4"), chord("G3", "D4", "G4", "B4"), chord("A2", "E3", "C4", "E4"), chord("F3", "C4", "F4", "A4")],
    melody: mel(`E5 . G5 . C6 . G5 E5   D5 . G5 . B5 . A5 G5   E5 . . C5 E5 . A5 .   F5 . A5 . C6 . A5 .`),
  },
  day: { // 활기: 기존 로파이 루프를 조금 빠르게 (C – Am – F – G)
    label: "낮", step: bpm(86), wave: "triangle", lead: 0.09, pad: 0.07,
    chords: [chord("C3", "G3", "C4", "E4"), chord("A2", "E3", "C4", "E4"), chord("F3", "F3", "A3", "C4"), chord("G3", "D3", "B3", "D4")],
    melody: mel(`E5 . D5 C5 . D5 E5 .   C5 . A4 . G4 A4 . .   A4 . C5 D5 . C5 A4 .   G4 . A4 . B4 . D5 .`),
  },
  evening: { // 차분: Am – F – C – G, 느리고 길게
    label: "저녁", step: bpm(72), wave: "sine", lead: 0.1, pad: 0.075,
    chords: [chord("A2", "E3", "C4", "E4"), chord("F3", "C4", "F4", "A4"), chord("C3", "G3", "C4", "E4"), chord("G3", "D4", "G4", "B4")],
    melody: mel(`A4 . . C5 . E5 . .   F5 . E5 . C5 . . .   E5 . . G5 . E5 D5 .   D5 . . B4 . . . .`),
  },
  late: { // 심야: 조용하고 몽글 — Fmaj7 – Em7 – Dm7 – Cmaj7, 음 적게
    label: "심야", step: bpm(62), wave: "sine", lead: 0.075, pad: 0.07,
    chords: [chord("F3", "A3", "C4", "E4"), chord("E3", "G3", "B3", "D4"), chord("D3", "F3", "A3", "C4"), chord("C3", "E3", "G3", "B3")],
    melody: mel(`. . E5 . . . C5 .   . . D5 . . B4 . .   . . A4 . C5 . . .   . . G4 . . . . .`),
  },
  // ── 이벤트 ──
  party: { // 가게 기념일 당일: 통통 튀는 축하 변주 (C – F – G – C)
    label: "가게 기념일", event: true, step: bpm(96), wave: "triangle", lead: 0.09, pad: 0.07,
    chords: [chord("C3", "G3", "C4", "E4"), chord("F3", "F3", "A3", "C4"), chord("G3", "D3", "B3", "D4"), chord("C3", "G3", "C4", "E4")],
    melody: mel(`C5 E5 G5 . E5 G5 C6 .   A5 . F5 A5 . F5 D5 .   D5 G5 B5 . G5 . D5 E5   G5 . E5 C5 . E5 G5 C6`),
  },
  live: { // 예고형 방문 당일 영업 중: 방송 오프닝 느낌 (Am – F – C – G)
    label: "예고형 방문", event: true, step: bpm(104), wave: "square", lead: 0.035, pad: 0.07,
    chords: [chord("A2", "E3", "C4", "E4"), chord("F3", "F3", "A3", "C4"), chord("C3", "G3", "C4", "E4"), chord("G3", "D3", "B3", "D4")],
    melody: mel(`E5 E5 . G5 . E5 D5 .   C5 . D5 E5 . . A4 C5   E5 . G5 . A5 G5 E5 .   D5 . B4 D5 . G5 . .`),
  },
  arena: { // 아레나 경기 중: 박자 강한 응원 (Am – G – F – E)
    label: "아레나 경기", event: true, step: bpm(120), wave: "square", lead: 0.032, pad: 0.075, drum: true,
    chords: [chord("A2", "E3", "A3", "C4"), chord("G3", "D3", "G3", "B3"), chord("F3", "C3", "F3", "A3"), chord("E3", "B2", "E3", "G3")],
    melody: mel(`A4 . A4 C5 . E5 . A5   G5 . E5 . D5 . B4 .   C5 . C5 F5 . A5 . F5   E5 . . B4 . E5 . .`),
  },
  finals: { // 협곡 결승 관람: 웅장한 행진 (C – Am – F – G)
    label: "결승 관람", event: true, step: bpm(112), wave: "sawtooth", lead: 0.025, pad: 0.08, drum: true,
    chords: [chord("C3", "G3", "C4", "E4"), chord("A2", "E3", "A3", "C4"), chord("F3", "C4", "F4", "A4"), chord("G3", "D4", "G4", "B4")],
    melody: mel(`C5 . . G4 C5 . E5 .   E5 . . C5 A4 . C5 .   F5 . E5 . D5 . C5 .   D5 . . . G5 . . .`),
  },
  rival: { // 라이벌 결전(길 건너 가격 전쟁·대회 기간): 긴장감 (Dm – Bb – C – A)
    label: "라이벌 결전", event: true, step: bpm(108), wave: "square", lead: 0.03, pad: 0.07, drum: true,
    chords: [chord("D3", "A3", "D4", "F4"), chord("B2", "F3", "B3", "D4"), chord("C3", "G3", "C4", "E4"), chord("A2", "E3", "A3", "C4")],
    melody: mel(`D5 . F5 . A5 . F5 D5   . . D5 . F5 . . .   E5 . G5 . C6 . G5 E5   . . E5 . C5 . . .`),
  },
  bell: { // 제야의 종(12/31 밤): 느리고 맑게, 종소리 층은 tycoon-v2.js 의 실제 종이 맡는다
    label: "제야의 종", event: true, step: bpm(56), wave: "sine", lead: 0.08, pad: 0.08,
    chords: [chord("C3", "G3", "C4", "E4"), chord("F3", "C4", "F4", "A4"), chord("A2", "E3", "C4", "E4"), chord("G3", "D4", "G4", "B4")],
    melody: mel(`G5 . . . E5 . . .   F5 . . . C5 . . .   E5 . . . C5 . A4 .   D5 . . . . . . .`),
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
 * notes: [주파수, 길이초]. vary: 음높이 흔들기(센트) — 반복 피로 줄이기
 */
export const SFX = {
  tap: { tier: "light", wave: "triangle", vol: 0.1, gap: 60, vary: 0, notes: [[N.G5, 0.04], [N.C6, 0.05]] },
  coin: { tier: "light", wave: "triangle", vol: 0.11, gap: 90, vary: 40, notes: [[N.B5, 0.05], [N.E6, 0.09]] },
  serve: { tier: "light", wave: "sine", vol: 0.11, gap: 120, vary: 50, notes: [[N.E5, 0.04], [N.A5, 0.07]] },
  order: { tier: "light", wave: "sine", vol: 0.09, gap: 200, vary: 30, notes: [[N.A5, 0.05], [N.A5, 0.05]] },
  clean: { tier: "light", wave: "triangle", vol: 0.1, gap: 120, vary: 40, notes: [[N.D5, 0.05], [N.A5, 0.08]], noise: 0.06 },
  cook: { tier: "light", wave: "triangle", vol: 0.11, gap: 150, vary: 30, notes: [[N.C5, 0.05], [N.E5, 0.05], [N.G5, 0.09]] },
  heart: { tier: "light", wave: "triangle", vol: 0.11, gap: 150, vary: 30, notes: [[N.E5, 0.05], [N.A5, 0.05], [N.C6, 0.1]] },
  miss: { tier: "light", wave: "triangle", vol: 0.1, gap: 200, vary: 0, notes: [[311.13, 0.07], [233.08, 0.11]] },
  notice: { tier: "medium", wave: "triangle", vol: 0.12, gap: 400, vary: 0, notes: [[N.A5, 0.06], [N.D6, 0.1]] },
  day: { tier: "medium", wave: "triangle", vol: 0.12, gap: 400, vary: 0, notes: [[N.A4, 0.07], [554.37, 0.07], [N.E5, 0.12]] },
  hire: { tier: "medium", wave: "triangle", vol: 0.12, gap: 300, vary: 0, notes: [[N.G4, 0.06], [N.C5, 0.06], [N.E5, 0.06], [N.G5, 0.12]] },
  // 해고·내보내기: 부드럽게 내려가는 두 음 (꾸중 느낌 금지)
  release: { tier: "light", wave: "sine", vol: 0.09, gap: 300, vary: 0, notes: [[N.E5, 0.07], [N.C5, 0.12]] },
  quest: { tier: "medium", wave: "triangle", vol: 0.12, gap: 300, vary: 0, notes: [[N.C5, 0.05], [N.G5, 0.05], [N.E6, 0.14]] },
  level: { tier: "medium", wave: "triangle", vol: 0.13, gap: 250, vary: 0, notes: [[N.C5, 0.06], [N.E5, 0.06], [N.G5, 0.06], [N.C6, 0.14]] },
  rankup: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, notes: [[N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.08], [N.C6, 0.1], [N.G5, 0.06], [N.C6, 0.08], [N.E6, 0.3]], pad: true },
  title: { tier: "strong", wave: "sine", vol: 0.14, gap: 1500, vary: 0, notes: [[N.G5, 0.07], [N.B5, 0.07], [N.D6, 0.07], [N.G5, 0.05], [N.D6, 0.26]], pad: true },
  win: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, notes: [[N.G4, 0.07], [N.C5, 0.07], [N.E5, 0.07], [N.G5, 0.1], [N.E5, 0.05], [N.G5, 0.05], [N.C6, 0.32]], pad: true, cheer: true },
  fanfare: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, notes: [[N.C5, 0.07], [N.E5, 0.07], [N.G5, 0.07], [N.C6, 0.08], [N.G5, 0.05], [N.C6, 0.18]], pad: true },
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
