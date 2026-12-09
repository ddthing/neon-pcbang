/**
 * 배경음·효과음 합성기 (WebAudio). 게임(tycoon-v2.js)과 소리 작업대(scripts/workbench/sound-workbench.mjs)가 같이 쓴다.
 * 데이터(곡·효과음)는 tycoon-audio.mjs, 여기는 「한 스텝 그리기」「효과음 한 번 내기」와 데이터 정리·점검만.
 *
 * 곡 형식 (기존 + 선택 칸 — 선택 칸이 없으면 예전과 똑같이 들린다):
 *   step(초) 또는 bpm, wave, lead, pad, drum(true = 2스텝마다 킥), event
 *   chords: 화음 2~8개 (주파수 배열 또는 "C3 G3 C4 E4"), chordSteps: 화음 하나 길이(기본 8)
 *   melody: 16~64스텝 (주파수 배열 또는 "E5 . G5 ..." — "." = 쉼표)
 *   bass / counter: 멜로디와 같은 형식의 베이스·대선율, bassVol / counterVol
 *   arp: "up" | "down" | "updown" — 화음 음을 스텝마다 하나씩 작게, arpVol
 *   drums: { kick, snare, hat } — "x...x..." 문자열(스텝마다 x = 침). 있으면 drum 대신 이것을 쓴다
 */

const NOTE_RE = /^([A-G])([#b]?)(\d)$/;
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C#4" → 277.18. 잘못된 이름은 NaN */
export function noteFreq(name) {
  const m = NOTE_RE.exec(String(name));
  if (!m) return NaN;
  const midi = (Number(m[3]) + 1) * 12 + SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  return Math.round(440 * Math.pow(2, (midi - 69) / 12) * 100) / 100;
}

const toSteps = (v) => {
  if (Array.isArray(v)) return v.map((x) => (typeof x === "string" ? (x === "." ? 0 : noteFreq(x)) : Number(x) || 0));
  if (typeof v === "string") return v.trim().split(/\s+/).filter(Boolean).map((k) => (k === "." ? 0 : noteFreq(k)));
  return null;
};
const toChord = (v) => (typeof v === "string" ? v.trim().split(/\s+/).map(noteFreq) : (v || []).map(Number));
const toHits = (v) => (typeof v === "string" ? [...v.replace(/\s+/g, "")].map((c) => c === "x" || c === "X") : null);

/** 음량 상한 (차분한 소리 원칙: 배경음은 뒤에 깔린다) */
export const SYNTH_CAPS = Object.freeze({ lead: 0.1, pad: 0.08, bass: 0.16, counter: 0.07, arp: 0.04, sfx: 0.14 });
const cap = (v, max, d) => Math.min(max, Math.max(0, Number.isFinite(Number(v)) ? Number(v) : d));

const normCache = new WeakMap();
/** 곡 데이터를 재생용으로 정리 (문자열 음이름 → 주파수, bpm → step, 음량 상한). 같은 객체는 한 번만 */
export function normalizeTheme(t) {
  if (!t || typeof t !== "object") return null;
  const hit = normCache.get(t);
  if (hit) return hit;
  const step = Number(t.step) > 0 ? Number(t.step) : 60 / (Number(t.bpm) || 90) / 2;
  const drums = t.drums && typeof t.drums === "object"
    ? { kick: toHits(t.drums.kick), snare: toHits(t.drums.snare), hat: toHits(t.drums.hat) }
    : null;
  const lead = cap(t.lead, SYNTH_CAPS.lead, 0.08);
  const out = {
    ...t,
    step,
    lead,
    pad: cap(t.pad, SYNTH_CAPS.pad, 0.06),
    chords: (t.chords || []).map(toChord),
    chordSteps: Number.isInteger(t.chordSteps) && t.chordSteps > 0 ? t.chordSteps : 8,
    melody: toSteps(t.melody) || [],
    bass: toSteps(t.bass),
    bassVol: cap(t.bassVol, SYNTH_CAPS.bass, 0.12),
    counter: toSteps(t.counter),
    counterVol: cap(t.counterVol, SYNTH_CAPS.counter, Math.min(SYNTH_CAPS.counter, lead * 0.6)),
    arp: ["up", "down", "updown"].includes(t.arp) ? t.arp : null,
    arpVol: cap(t.arpVol, SYNTH_CAPS.arp, 0.025),
    drums,
  };
  normCache.set(t, out);
  return out;
}

// ── 공용 소리 조각 ─────────────────────────────────
function tone(ctx, out, freq, t, dur, vol, type = "sine", attack = 0.08, floor = 0.0001) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(floor, t + dur);
  osc.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const noiseBufs = new WeakMap();
/** 짧은 잡음 (band = 대역 통과 중심, hp = true 면 고역 통과) */
export function playNoise(ctx, out, t, dur, vol, freq, hp = false) {
  let buf = noiseBufs.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBufs.set(ctx, buf);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = hp ? "highpass" : "bandpass";
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.15, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  src.connect(f); f.connect(g); g.connect(out);
  src.start(t, 0, Math.min(1, dur + 0.05));
}

function kick(ctx, out, t) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(120, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.18);
}

/** 곡 한 바퀴 길이(스텝) = 멜로디·화음·베이스·대선율 중 가장 긴 것 */
export function themeLength(T) {
  return Math.max(T.melody.length, T.chords.length * T.chordSteps, T.bass?.length || 0, T.counter?.length || 0) || 8;
}

/**
 * 배경음 한 스텝을 시각 t 에 예약한다. pick = { theme, tone }(tycoon-audio pickBgm 결과), step = 0부터 세는 스텝 번호.
 * 기존 곡(선택 칸 없음)은 예전 tycoon-v2.js bgmTick 과 같은 소리를 낸다.
 */
export function scheduleBgmStep(ctx, out, pick, step, t) {
  const T = normalizeTheme(pick.theme);
  const season = pick.tone || {};
  const wave = T.event ? T.wave : season.wave || T.wave;
  // 각진 파형(여름 음색·응원곡)은 귀에 세게 들려서 음량을 낮춘다
  const harsh = wave === "square" || wave === "sawtooth";
  const leadVol = harsh ? Math.min(T.event ? T.lead : T.lead * (season.leadMul || 0.45), 0.04) : T.lead;
  const i = step % themeLength(T);
  const cs = T.chordSteps;
  const chordNotes = T.chords[Math.floor(i / cs) % T.chords.length] || [];
  if (i % cs === 0 && chordNotes.length) {
    // 베이스 줄이 따로 있으면 화음 바닥음은 작게 (둘이 겹쳐 웅웅거리지 않게)
    tone(ctx, out, chordNotes[0], t, T.step * cs, T.bass ? 0.1 : 0.22, "triangle");
    for (const f of chordNotes.slice(1)) tone(ctx, out, f, t, T.step * (cs - 0.5), T.pad);
  }
  if (T.drums) {
    const d = T.drums;
    if (d.kick?.[i % d.kick.length]) kick(ctx, out, t);
    if (d.snare?.[i % d.snare.length]) playNoise(ctx, out, t, 0.14, 0.045, 1800);
    if (d.hat?.[i % d.hat.length]) playNoise(ctx, out, t, 0.05, 0.018, 7000, true);
  } else if (T.drum && i % 2 === 0) kick(ctx, out, t);
  if (T.bass) {
    const b = T.bass[i % T.bass.length];
    if (b) tone(ctx, out, b, t, T.step * 1.8, T.bassVol, "triangle", 0.02);
  }
  if (T.arp && chordNotes.length > 1) {
    const up = chordNotes.slice(1).map((f) => f * 2);
    const seq = T.arp === "down" ? [...up].reverse() : T.arp === "updown" ? [...up, ...up.slice(1, -1).reverse()] : up;
    tone(ctx, out, seq[i % seq.length], t, T.step * 0.9, T.arpVol, "sine", 0.01);
  }
  const det = Math.pow(2, (season.detune || 0) / 1200);
  const f = T.melody[i % (T.melody.length || 1)];
  if (f) {
    tone(ctx, out, f * det, t, T.step * 1.6, leadVol, wave);
    // 계절 반짝이 층: 봄 = 한 옥타브 위 짧은 퉁김, 겨울 = 두 옥타브 위 방울 (4스텝마다)
    if (season.sparkle && !T.event && i % 4 === 0) tone(ctx, out, f * (season.sparkle === "bell" ? 4 : 2), t, season.sparkle === "bell" ? T.step * 3 : T.step * 0.8, season.sparkleVol, "sine");
  }
  if (T.counter) {
    const c = T.counter[i % T.counter.length];
    if (c) tone(ctx, out, c * det, t, T.step * 2, T.counterVol, "sine");
  }
  return T.step;
}

/**
 * 효과음 한 번. def = tycoon-audio SFX 항목. notes 의 음은 주파수 또는 "A5".
 * 선택 칸: notes 의 셋째 값 = 그 음의 음량 배율(0~1.5), harm = 같이 낼 둘째 음 배율(예: 1.5 = 5도 위, 작게),
 * echo = 마지막 음을 한 번 작게 되풀이(초, 0.08~0.3)
 */
export function playSfxDef(ctx, out, def, pitch = 1, t0 = ctx.currentTime) {
  const vol = cap(def.vol, SYNTH_CAPS.sfx, 0.1);
  let t = t0;
  let lastF = 0;
  for (const n of def.notes) {
    const f = (typeof n[0] === "string" ? noteFreq(n[0]) : n[0]) * pitch;
    const d = n[1];
    // 음량 배율을 곱해도 한 음이 상한(0.14)을 넘지 않게 — 큰 사건도 0.14 이하 (QA3 규칙)
    const v = Math.min(SYNTH_CAPS.sfx, vol * cap(n[2], 1.5, 1));
    tone(ctx, out, f, t, d, v, def.wave, 0.008, 0.001);
    if (def.harm) tone(ctx, out, f * def.harm, t, d, v * 0.35, "sine", 0.008, 0.001);
    lastF = f;
    t += d * 0.85;
  }
  if (def.echo && lastF) {
    const e = Math.min(0.3, Math.max(0.08, def.echo));
    tone(ctx, out, lastF, t + e, 0.12, vol * 0.3, def.wave, 0.008, 0.001);
  }
  // 큰 사건: 마지막 음 밑에 부드러운 화음을 깔아 팡파레처럼
  if (def.pad && lastF) {
    for (const m of [0.5, 0.75, 1]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(lastF * m, t - 0.1);
      g.gain.setValueAtTime(0.0001, t - 0.1);
      g.gain.linearRampToValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      osc.connect(g);
      g.connect(out);
      osc.start(t - 0.1);
      osc.stop(t + 0.95);
    }
  }
  // 짧은 잡음: 청소 "쓱", 우승 환호
  const noiseLen = def.noise || (def.cheer ? 0.9 : 0);
  if (noiseLen) playNoise(ctx, out, t0 + (def.cheer ? 0.25 : 0), noiseLen, def.cheer ? 0.05 : 0.035, def.cheer ? 1400 : 3200);
}

/** 효과음 전체 길이(초) — 마지막 음 끝까지 */
export function sfxLength(def) {
  let t = 0;
  def.notes.forEach((n, k) => { t += k === def.notes.length - 1 ? n[1] : n[1] * 0.85; });
  return t + (def.echo ? Math.min(0.3, def.echo) + 0.12 : 0);
}

// ── 제미나이 결과 점검 ─────────────────────────────
/** 효과음 등급별 최대 길이(초). 차분한 UI 원칙: 짧게 한 번, 큰 연출은 큰 사건만 */
export const SFX_MAX_LEN = Object.freeze({ light: 0.35, medium: 0.6, strong: 1.6 });

/**
 * 소리 묶음 점검. pack = { BGM: {id: 곡}, SFX: {id: 효과음} }, base = { BGM_THEMES, SFX }(지금 데이터).
 * 문제 목록(문자열 배열)을 돌려준다. 비어 있으면 통과.
 */
export function checkSoundPack(pack, base) {
  const errs = [];
  const bgm = pack?.BGM || {};
  const sfx = pack?.SFX || {};
  for (const [id, raw] of Object.entries(bgm)) {
    const old = base.BGM_THEMES[id];
    if (!old) { errs.push(`곡 ${id}: 게임에 없는 곡 이름`); continue; }
    if (Boolean(raw.event) !== Boolean(old.event)) errs.push(`곡 ${id}: event 값은 바꾸지 않는다`);
    const bpm = raw.bpm ?? (raw.step ? 30 / raw.step : NaN);
    if (!(bpm >= 56 && bpm <= 132)) errs.push(`곡 ${id}: bpm 56~132`);
    const T = normalizeTheme(raw);
    const notesOk = (arr) => arr.every((f) => f === 0 || (Number.isFinite(f) && f > 0));
    if (!(T.chords.length >= 2 && T.chords.length <= 8)) errs.push(`곡 ${id}: chords 2~8개`);
    if (!T.chords.every((c) => c.length >= 2 && c.length <= 5 && notesOk(c))) errs.push(`곡 ${id}: 화음 하나에 음 2~5개, 음이름 확인`);
    for (const [k, arr, lo, hi] of [["melody", T.melody, 190, 2100], ["bass", T.bass, 40, 335], ["counter", T.counter, 140, 1400]]) {
      if (!arr) continue;
      if (!(arr.length >= 16 && arr.length <= 64 && arr.length % 8 === 0)) errs.push(`곡 ${id}: ${k} 16~64스텝, 8의 배수`);
      if (!notesOk(arr)) errs.push(`곡 ${id}: ${k} 음이름 확인 (예: C4, F#3, Bb4, 쉼표 .)`);
      else if (arr.some((f) => f && (f < lo || f > hi))) errs.push(`곡 ${id}: ${k} 음역 벗어남`);
    }
    if (!T.melody.length) errs.push(`곡 ${id}: melody 필요`);
    if (T.drums) {
      for (const k of Object.keys(raw.drums)) if (!["kick", "snare", "hat"].includes(k)) errs.push(`곡 ${id}: drums 는 kick·snare·hat 만`);
      for (const k of ["kick", "snare", "hat"]) {
        const h = raw.drums[k];
        if (h != null && !/^[x.\s]+$/i.test(h)) errs.push(`곡 ${id}: drums.${k} 는 x 와 . 만`);
      }
      // 시간대 곡(이벤트 아님)은 드럼을 아주 가볍게: 킥은 한 마디(8스텝)에 2번까지
      const k = T.drums.kick;
      if (!old.event && k && k.filter(Boolean).length > k.length / 4) errs.push(`곡 ${id}: 시간대 곡은 킥을 8스텝에 2번까지`);
    }
    for (const [k, max] of [["lead", SYNTH_CAPS.lead], ["pad", SYNTH_CAPS.pad], ["bassVol", SYNTH_CAPS.bass], ["counterVol", SYNTH_CAPS.counter], ["arpVol", SYNTH_CAPS.arp]]) {
      if (raw[k] != null && !(raw[k] >= 0 && raw[k] <= max)) errs.push(`곡 ${id}: ${k} 0~${max}`);
    }
    if (!["sine", "triangle", "square", "sawtooth"].includes(raw.wave)) errs.push(`곡 ${id}: wave 는 sine·triangle·square·sawtooth`);
  }
  for (const [id, def] of Object.entries(sfx)) {
    const old = base.SFX[id];
    if (!old) { errs.push(`효과음 ${id}: 게임에 없는 효과음 이름`); continue; }
    if (def.tier !== old.tier) errs.push(`효과음 ${id}: tier 는 ${old.tier} 그대로`);
    if (!Array.isArray(def.notes) || def.notes.length < 1 || def.notes.length > 8) { errs.push(`효과음 ${id}: notes 1~8개`); continue; }
    if (!def.notes.every((n) => Array.isArray(n) && Number.isFinite(typeof n[0] === "string" ? noteFreq(n[0]) : n[0]) && n[1] >= 0.02 && n[1] <= 0.4)) {
      errs.push(`효과음 ${id}: 음은 ["A5", 길이초 0.02~0.4] 모양`);
    }
    const len = sfxLength(def);
    if (len > SFX_MAX_LEN[old.tier] + 1e-9) errs.push(`효과음 ${id}: ${old.tier} 는 ${SFX_MAX_LEN[old.tier]}초 이하 (지금 ${len.toFixed(2)}초)`);
    if (!(def.vol > 0 && def.vol <= SYNTH_CAPS.sfx)) errs.push(`효과음 ${id}: vol 0~${SYNTH_CAPS.sfx}`);
    if (!["sine", "triangle", "square", "sawtooth"].includes(def.wave)) errs.push(`효과음 ${id}: wave 확인`);
    if ((def.pad || def.cheer) && old.tier !== "strong") errs.push(`효과음 ${id}: pad·cheer 는 큰 사건(strong)만`);
    if (def.gap !== old.gap) errs.push(`효과음 ${id}: gap 은 ${old.gap} 그대로`);
  }
  return errs;
}
