// 사운드·조명·이펙트 생동감 패키지: 곡 고르기·효과음 등급·설정 (tycoon-audio.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BGM_THEMES, SEASON_TONES, SFX, EFFECT_TIERS, timeSlot, pickBgm, rivalShowdown,
  sfxDef, sfxTier, sfxPitch, sfxAllowed, effectFor, normalizeAudioPrefs, DEFAULT_PREFS,
} from "../public/tycoon-audio.mjs";
import { normalizeTheme, themeLength, noteFreq, sfxLength, SFX_MAX_LEN } from "../public/tycoon-synth.mjs";

const at = (h, extra = {}) => ({ minutes: h * 60, day: 5, dayPhase: "open", seasonIndex: 0, ...extra });

test("time of day picks morning, day, evening and late-night tracks", () => {
  assert.equal(timeSlot(7 * 60), "morning");
  assert.equal(timeSlot(13 * 60), "day");
  assert.equal(timeSlot(19 * 60), "evening");
  assert.equal(timeSlot(23 * 60), "late");
  assert.equal(timeSlot(3 * 60), "late");
  assert.equal(timeSlot(30 * 60), "morning"); // 다음 날 6시
  for (const [h, id] of [[8, "morning"], [14, "day"], [20, "evening"], [1, "late"]]) assert.equal(pickBgm(at(h)).id, id);
});

test("seasons keep the melody and only change the tone", () => {
  const seasons = [0, 1, 2, 3].map((i) => pickBgm(at(14, { seasonIndex: i })));
  assert.deepEqual(seasons.map((p) => p.season), ["spring", "summer", "autumn", "winter"]);
  assert.ok(seasons.every((p) => p.theme === BGM_THEMES.day), "같은 시간대면 같은 곡");
  assert.equal(new Set(seasons.map((p) => p.tone)).size, 4);
  assert.equal(pickBgm(at(14, { seasonIndex: 5 })).season, "summer");
});

test("event tracks win over the time of day, in a fixed order", () => {
  const s = at(20, { occasions: { anniv: { day: 5 }, visit: { day: 5 } }, rival: { promo: { kind: "pricewar", until: 6 } } });
  assert.equal(pickBgm(s, { bellNight: true, finals: true, matchLive: true }).id, "bell");
  assert.equal(pickBgm(s, { finals: true, matchLive: true }).id, "finals");
  assert.equal(pickBgm(s, { matchLive: true }).id, "arena");
  assert.equal(pickBgm(s).id, "live");
  assert.equal(pickBgm({ ...s, occasions: { anniv: { day: 5 } } }).id, "rival");
  assert.equal(pickBgm({ ...s, occasions: { anniv: { day: 5 } }, rival: null }).id, "party");
  assert.equal(pickBgm({ ...s, occasions: {}, rival: null }).id, "evening");
});

test("rival showdown music only while the rival runs a price war or tournament during business hours", () => {
  const base = at(14, { rival: { promo: { kind: "tourney", until: 5 } } });
  assert.equal(rivalShowdown(base), true);
  assert.equal(rivalShowdown({ ...base, dayPhase: "prep" }), false);
  assert.equal(rivalShowdown({ ...base, rival: { promo: { kind: "event", until: 9 } } }), false);
  assert.equal(rivalShowdown({ ...base, rival: { promo: { kind: "pricewar", until: 4 } } }), false);
  assert.equal(rivalShowdown({ ...base, rival: { disabled: true, promo: { kind: "pricewar", until: 9 } } }), false);
  assert.equal(pickBgm(null).id, "late"); // 상태가 없어도 깨지지 않는다
});

test("every track loops cleanly: melody, chords and bass end on the same step", () => {
  for (const [id, raw] of Object.entries(BGM_THEMES)) {
    const t = normalizeTheme(raw);
    const len = themeLength(t);
    assert.ok(t.chords.length >= 2 && t.chords.length <= 8, id);
    assert.ok(t.chords.every((c) => c.length >= 2 && c.length <= 5 && c.every((f) => f > 40 && f < 600)), id);
    assert.equal(t.melody.length, len, `${id}: 멜로디 = 한 바퀴`);
    assert.equal(t.chords.length * t.chordSteps, len, `${id}: 화음 = 한 바퀴`);
    if (t.bass) assert.equal(t.bass.length, len, `${id}: 베이스 = 한 바퀴`);
    if (t.counter) assert.equal(t.counter.length, len, `${id}: 대선율 = 한 바퀴`);
    assert.ok(t.melody.every((f) => f === 0 || (f > 190 && f < 2100)), id);
    assert.ok(t.step > 0.2 && t.step < 0.6, id);
    assert.ok(t.lead <= 0.1 && t.pad <= 0.08, `${id}: 음량`);
  }
  // 시간대 4곡은 12-08 제미나이 1차로 8마디 + 베이스
  for (const id of ["morning", "day", "evening", "late"]) {
    const t = normalizeTheme(BGM_THEMES[id]);
    assert.equal(themeLength(t), 64, id);
    assert.ok(t.bass, id);
  }
  assert.equal(normalizeTheme(BGM_THEMES.evening).drums, null, "저녁·심야는 드럼 없음");
  assert.equal(normalizeTheme(BGM_THEMES.late).drums, null);
  // 이벤트 곡 드럼 규칙 (12-09 제미나이 3차): 응원·결승·라이벌만 킥, 기념일은 하이햇만, 방문·제야의 종은 없음
  for (const id of ["arena", "finals", "rival"]) assert.ok(normalizeTheme(BGM_THEMES[id]).drums?.kick, id);
  assert.deepEqual(Object.keys(BGM_THEMES.party.drums), ["hat"]);
  for (const id of ["live", "bell"]) assert.ok(!BGM_THEMES[id].drums && !BGM_THEMES[id].drum, id);
  for (const id of ["arena", "finals", "rival", "party", "live", "bell"]) assert.ok(BGM_THEMES[id].event, id);
  for (const tone of Object.values(SEASON_TONES)) assert.ok(tone.cutoff >= 1000 && tone.cutoff <= 3000);
});

test("sound effects are graded light, medium or strong; frequent ones are short and spaced", () => {
  for (const [kind, d] of Object.entries(SFX)) {
    assert.ok(["light", "medium", "strong"].includes(d.tier), kind);
    const len = sfxLength(d);
    assert.ok(len <= SFX_MAX_LEN[d.tier], `${kind}: ${d.tier} 길이 ${len}`);
    if (d.tier === "light") {
      assert.ok(len <= 0.25, `${kind}: 일상 소리는 0.25초 이하 (${len})`);
      assert.ok(d.gap >= 60, kind);
      assert.ok(!d.echo && !d.pad && !d.cheer, `${kind}: 일상 소리에 메아리·팡파레 없음`);
    }
    assert.ok(d.vol <= 0.14, kind);
  }
  for (const k of ["serve", "clean", "coin", "cook", "order", "tap"]) assert.equal(sfxTier(k), "light", k);
  for (const k of ["quest", "hire", "level"]) assert.equal(sfxTier(k), "medium", k);
  for (const k of ["rankup", "title", "win", "fanfare"]) assert.equal(sfxTier(k), "strong", k);
  assert.equal(sfxDef("없는소리"), SFX.coin);
  // 해고·퇴직은 부드럽게 내려가는 소리 (일상 등급)
  assert.equal(sfxTier("release"), "light");
  const f = (n) => (typeof n === "string" ? noteFreq(n) : n);
  assert.ok(SFX.release.notes.every((n, i, a) => i === 0 || f(n[0]) < f(a[i - 1][0])), "release 는 내려가는 음");
  assert.ok(SFX.miss.notes.every((n, i, a) => i === 0 || f(n[0]) < f(a[i - 1][0])), "miss 는 내려가는 음");
  // 자주 나는 소리는 작게 (12-08 제미나이 2차 규칙)
  for (const k of ["tap", "coin", "serve", "order"]) assert.ok(SFX[k].vol <= 0.1, k);
});

test("repeated sounds vary slightly in pitch and are rate-limited", () => {
  assert.equal(sfxPitch("notice", () => 0), 1); // vary 0 인 소리는 음높이 그대로
  const lo = sfxPitch("coin", () => 0), hi = sfxPitch("coin", () => 1);
  assert.ok(lo < 1 && hi > 1 && hi / lo < 1.06);
  const last = {};
  assert.equal(sfxAllowed("coin", 1000, last), true);
  assert.equal(sfxAllowed("coin", 1050, last), false);
  assert.equal(sfxAllowed("serve", 1050, last), true, "다른 소리는 따로 센다");
  assert.equal(sfxAllowed("coin", 1100, last), true);
  assert.equal(sfxAllowed("rankup", 0, last), true);
  assert.equal(sfxAllowed("rankup", 1000, last), false, "큰 사건 소리는 겹치지 않는다");
});

test("effect bundles grow with the tier and the reduce-effects setting removes shake and flash", () => {
  assert.equal(effectFor("serve").flash, false);
  assert.equal(effectFor("serve").shake, 0);
  assert.equal(effectFor("quest").pop, true);
  const big = effectFor("rankup");
  assert.equal(big.tier, "strong");
  assert.equal(big.flash, true);
  assert.ok(big.shake > 0 && big.shake <= 0.4);
  const calm = effectFor("rankup", { reduceFx: true });
  assert.equal(calm.flash, false);
  assert.equal(calm.shake, 0);
  assert.equal(calm.fx, EFFECT_TIERS.strong.fx, "반짝임 자체는 남긴다");
});

test("audio settings are clamped and fall back to defaults", () => {
  assert.deepEqual(normalizeAudioPrefs(null), DEFAULT_PREFS);
  assert.deepEqual(normalizeAudioPrefs({ sfxVol: 2, bgmVol: -1, reduceFx: 1 }), { sfxVol: 1, bgmVol: 0, reduceFx: true });
  assert.deepEqual(normalizeAudioPrefs({ sfxVol: "x", bgmVol: 0.3 }), { sfxVol: DEFAULT_PREFS.sfxVol, bgmVol: 0.3, reduceFx: false });
});

test("the game wires the package: settings sliders, effect bundle, renderer shake and lighting phases", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /from "\.\/tycoon-audio\.mjs"/);
  assert.match(ui, /volRow\("효과음", "sfxVol"/);
  assert.match(ui, /volRow\("배경 음악", "bgmVol"/);
  assert.match(ui, /흔들림·번쩍임 줄이기/);
  assert.match(ui, /function feedback\(kind, wx, wy/);
  assert.ok(!/BGM_THEMES = \{/.test(ui), "곡 데이터는 모듈 한 곳에만");
  const r = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(r, /function shake\(amp/);
  assert.match(r, /const arenaShow = floor === 3 && isMatchLive\(state\)/);
  assert.match(r, /심야\(0~6시\)/);
  assert.match(r, /아침\(6~10시\)/);
  // 남은 조명: 매점 오픈키친 펜던트(노을부터 켜짐) · 스튜디오 방송 중인 자리만 촬영 조명
  assert.match(r, /kitchenLights\(b, phase !== "day"\)/);
  assert.match(r, /촬영 조명: 방송 중인 자리마다/);
});
