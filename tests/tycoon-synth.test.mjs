// 소리 합성기(tycoon-synth.mjs): 게임과 소리 작업대가 같이 쓰는 재생 코드 + 제미나이 결과 점검
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BGM_THEMES, SEASON_TONES, SFX } from "../public/tycoon-audio.mjs";
import {
  noteFreq, normalizeTheme, themeLength, scheduleBgmStep, playSfxDef, sfxLength, checkSoundPack, SFX_MAX_LEN, SYNTH_CAPS,
} from "../public/tycoon-synth.mjs";

/** 소리 대신 예약 기록만 남기는 가짜 AudioContext */
function fakeCtx() {
  const log = { tones: [], noise: [] };
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createOscillator() {
      const o = { type: "", f: 0, frequency: { ...param(), setValueAtTime(v) { o.f = v; } }, connect() {}, stop() {},
        start(t) { log.tones.push({ type: o.type, f: o.f, t }); } };
      return o;
    },
    createGain: () => ({ gain: param(), connect() {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createBufferSource: () => ({ connect() {}, start(t) { log.noise.push(t); } }),
    createBiquadFilter: () => ({ type: "", frequency: { value: 0 }, connect() {} }),
  };
  return { ctx, log };
}

test("note names match the existing frequency table", () => {
  assert.equal(noteFreq("A4"), 440);
  assert.equal(noteFreq("C4"), 261.63);
  assert.equal(noteFreq("E6"), 1318.51);
  assert.equal(noteFreq("C#5"), 554.37);
  assert.equal(noteFreq("Eb4"), 311.13);
  assert.ok(Number.isNaN(noteFreq("H4")));
});

test("old-format tracks keep their shape after normalizing (no optional layers)", () => {
  for (const [id, t] of Object.entries(BGM_THEMES).filter(([, x]) => Array.isArray(x.melody))) {
    const T = normalizeTheme(t);
    assert.equal(T.step, t.step, id);
    assert.deepEqual(T.melody, t.melody, id);
    assert.deepEqual(T.chords, t.chords, id);
    assert.equal(themeLength(T), 32, id);
    assert.equal(T.bass, null, id);
    assert.equal(T.drums, null, id);
  }
});

test("optional layers: string notes, bass, counter melody, arpeggio and drum patterns are scheduled", () => {
  const theme = {
    bpm: 90, wave: "triangle", lead: 0.08, pad: 0.06,
    chords: ["C3 G3 C4 E4", "A2 E3 C4 E4"], melody: "E5 . G5 . C6 . . .  D5 . . . . . . .",
    bass: "C2 . . . G2 . . .  A2 . . . E2 . . .", counter: "C5 . . . . . . .  B4 . . . . . . .",
    arp: "up", drums: { kick: "x.......x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
  };
  const T = normalizeTheme(theme);
  assert.equal(T.step, 60 / 90 / 2);
  assert.equal(T.bass[0], 65.41);
  assert.equal(themeLength(T), 16);
  const { ctx, log } = fakeCtx();
  let t = 0;
  for (let i = 0; i < 16; i++) t += scheduleBgmStep(ctx, null, { theme, tone: SEASON_TONES.spring }, i, t);
  const freqs = log.tones.map((x) => x.f);
  assert.ok(freqs.includes(65.41), "베이스");
  assert.ok(freqs.includes(523.25), "대선율");
  assert.ok(log.noise.length >= 8 + 2, "하이햇 8 + 스네어 2");
  assert.equal(log.tones.filter((x) => x.f === 120).length, 2, "킥 2번");
});

test("sound effects accept note names, harmony and a single echo", () => {
  const { ctx, log } = fakeCtx();
  playSfxDef(ctx, null, { wave: "triangle", vol: 0.1, notes: [["E5", 0.05], ["A5", 0.08, 0.8]], harm: 1.5, echo: 0.12 });
  assert.equal(log.tones.length, 2 + 2 + 1);
  assert.ok(Math.abs(log.tones[0].f - 659.25) < 0.02);
});

test("current game data passes the Gemini checker, and the checker catches loud/long/odd results", () => {
  const base = { BGM_THEMES, SFX };
  assert.deepEqual(checkSoundPack({ BGM: BGM_THEMES, SFX }, base), []);
  for (const [id, d] of Object.entries(SFX)) assert.ok(sfxLength(d) <= SFX_MAX_LEN[d.tier], id);

  const errs = checkSoundPack({
    BGM: {
      morning: { bpm: 150, wave: "triangle", lead: 0.2, chords: ["C3 G3"], melody: "E5 . Q5" },
      boss: { bpm: 90, wave: "sine", chords: [], melody: "" },
      day: { bpm: 90, wave: "sine", lead: 0.08, chords: ["C3 G3 C4", "F3 C4 F4"], melody: "E5 . . . . . . . E5 . . . . . . .",
        drums: { kick: "xxxxxxxxxxxxxxxx" } },
    },
    SFX: {
      tap: { tier: "light", wave: "triangle", vol: 0.3, gap: 60, notes: [["C5", 0.3], ["E5", 0.3]] },
      coin: { tier: "strong", wave: "triangle", vol: 0.1, gap: 90, notes: [["C5", 0.05]], pad: true },
    },
  }, base);
  const has = (s) => assert.ok(errs.some((e) => e.includes(s)), `${s} 없음: ${errs.join(" / ")}`);
  has("morning: bpm");
  has("morning: chords 2~8");
  has("morning: melody 16~64");
  has("morning: lead 0~0.1");
  has("boss: 게임에 없는 곡");
  has("day: 시간대 곡은 킥");
  has("tap: light 는 0.35초 이하");
  has("tap: vol");
  has("coin: tier 는 light");
});

test("the game plays sounds only through the shared synth module", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /scheduleBgmStep\(audioCtx, bgm\.out, bgm\.pick, bgm\.step, bgm\.next\)/);
  assert.match(src, /playSfxDef\(audioCtx, sfxOut\(\), sfxDef\(kind\), sfxPitch\(kind\)\)/);
  assert.doesNotMatch(src, /function bgmNote\(/);
  assert.ok(SYNTH_CAPS.lead <= 0.1 && SYNTH_CAPS.sfx <= 0.14);
});

test("Gemini round briefs show the current data in a form the workbench reads back identically", () => {
  const base = { BGM_THEMES, SFX };
  for (const n of [1, 2, 3]) {
    const doc = readFileSync(new URL(`../docs/gemini/sound-round-${n}.md`, import.meta.url), "utf8");
    const code = doc.match(/## 지금 코드\n\n```js\n([\s\S]*?)```/)[1];
    const pack = new Function(`${code}; return { BGM: typeof BGM !== "undefined" ? BGM : {}, SFX: typeof SFX !== "undefined" ? SFX : {} };`)();
    assert.deepEqual(checkSoundPack(pack, base), [], `${n}차`);
    for (const [id, t] of Object.entries(pack.BGM)) {
      const T = normalizeTheme(t);
      const G = normalizeTheme(BGM_THEMES[id]);
      assert.ok(Math.abs(T.step - G.step) < 1e-9, id);
      T.melody.forEach((f, i) => assert.ok(Math.abs(f - G.melody[i]) < 0.02, `${id} ${i}`));
      assert.deepEqual(T.bass, G.bass, `${id} 베이스`);
    }
    for (const [id, d] of Object.entries(pack.SFX)) assert.equal(d.notes.length, SFX[id].notes.length, id);
  }
});

test("one note never goes over the effect volume cap even with a volume multiplier", () => {
  const vols = [];
  const param = (rec) => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime(v) { if (rec) vols.push(v); } });
  const ctx = { currentTime: 0, sampleRate: 8000,
    createOscillator: () => ({ type: "", frequency: param(false), connect() {}, start() {}, stop() {} }),
    createGain: () => ({ gain: param(true), connect() {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createBufferSource: () => ({ connect() {}, start() {} }),
    createBiquadFilter: () => ({ type: "", frequency: { value: 0 }, connect() {} }) };
  playSfxDef(ctx, null, { wave: "sine", vol: 0.13, notes: [["C5", 0.1, 1.2]] });
  assert.ok(Math.max(...vols) <= SYNTH_CAPS.sfx + 1e-12);
  for (const [id, d] of Object.entries(SFX)) {
    vols.length = 0;
    playSfxDef(ctx, null, d);
    assert.ok(Math.max(...vols) <= SYNTH_CAPS.sfx + 1e-12, id);
  }
});
