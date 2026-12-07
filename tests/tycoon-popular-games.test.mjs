// 축 12 연상 인기게임 (사용자 확정 12-08): 9종 + 인강·과제, 옛 저장 변환, 단골 주력 게임, 신작 2일 전 예고,
// 앉을 때만 잠깐 뜨는 게임 아이콘 + 모니터 뒷면 색, 경영 탭 「인기 게임」 카드 1장
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  GAMES, gameDef, migrateGameId, ensureMarket, recordGuestGame, mainGameOf, MAIN_GAME, GAME_MASTER, playingNow, LEAGUE_GAME,
} from "../public/tycoon-market.mjs";
import { rollDailyEvent, releaseNotice, nextReleaseDay, RELEASE_NOTICE_DAYS } from "../public/tycoon-events.mjs";
import { hydrateCustomers } from "../public/tycoon-save.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("게임 목록: 스펙 9종 + 인강·과제, 실제 상표명 없음, 사용자 확정 사양", () => {
  const names = GAMES.map((g) => g.name);
  for (const n of ["협곡의 전설", "오버가드", "치킨 대소동", "킥오프 온라인", "단풍 이야기", "던전 격투가", "스타 배틀", "질주 카트", "발로 포인트", "인강·과제"]) assert.ok(names.includes(n), n);
  assert.equal(GAMES.length, 10);
  for (const bad of ["리그 오브", "오버워치", "배틀그라운드", "피파", "메이플", "던전앤파이터", "스타크래프트", "카트라이더", "발로란트"]) assert.ok(!names.some((n) => n.includes(bad)), bad);
  const by = Object.fromEntries(GAMES.map((g) => [g.name, g]));
  assert.equal(by["협곡의 전설"].minTier, 1); assert.ok(by["협곡의 전설"].loud);
  assert.equal(by["오버가드"].minTier, 2); assert.equal(by["오버가드"].fee, 1.05);
  assert.equal(by["발로 포인트"].minTier, 2); assert.ok(by["발로 포인트"].quiet);
  assert.equal(by["치킨 대소동"].minTier, 3); assert.equal(by["치킨 대소동"].fee, 1.15); assert.equal(by["치킨 대소동"].tip, 1.3);
  assert.equal(by["던전 격투가"].minTier, 2); assert.equal(by["던전 격투가"].stay, 1.25); assert.equal(by["던전 격투가"].order, 1.2);
  assert.equal(by["단풍 이야기"].minTier, 1); assert.equal(by["단풍 이야기"].stay, 1.3);
  assert.equal(by["스타 배틀"].minTier, 1); assert.ok(by["스타 배틀"].quiet);
  assert.equal(by["킥오프 온라인"].stay, 0.8); assert.equal(by["질주 카트"].stay, 0.75);
  assert.equal(gameDef(LEAGUE_GAME).name, "협곡의 전설", "대회·리그 기본 종목");
  const src = read("public/tycoon-renderer.js");
  for (const g of GAMES) assert.match(src, new RegExp(`\\b${g.id}: \\{ screen:`), `${g.id} 모니터 색`);
});

test("옛 저장: 블록 마을 → 킥오프 온라인, 네온 시티 → 치킨 대소동 (손님·유행·전용석·놓친 손님)", () => {
  assert.equal(migrateGameId("block"), "soccer");
  assert.equal(migrateGameId("open"), "br");
  assert.equal(migrateGameId("aos"), "aos");
  const s = createCleanState();
  s.market = { ...s.market, trend: { week: 0, hot: "block", rising: "open", cold: "mmo", release: { game: "open", until: 5 } }, zoneTheme: { starter: "block", vip: "nope" }, missed: { open: 3, br: 1 }, trendShift: { game: "block", day: 1, week: 0 } };
  ensureMarket(s);
  assert.deepEqual([s.market.trend.hot, s.market.trend.rising, s.market.trend.release.game], ["soccer", "br", "br"]);
  assert.equal(s.market.zoneTheme.starter, "soccer");
  assert.equal(s.market.zoneTheme.vip, undefined, "모르는 게임 전용석은 지운다");
  assert.equal(s.market.missed.br, 4);
  assert.equal(s.market.missed.open, undefined);
  assert.equal(s.market.trendShift.game, "soccer");
  const save = { customers: [{ game: "open", townId: "town:minji" }, { game: "aos" }] };
  hydrateCustomers(save);
  assert.deepEqual(save.customers.map((c) => c.game), ["br", "aos"]);
});

test("단골 도감: 3번 이상 와서 같은 게임을 2번 이상 하면 주력 게임 별명 (예: 협곡 장인)", () => {
  const s = createCleanState();
  const who = "town:minji";
  recordGuestGame(s, { townId: who, game: "aos" });
  recordGuestGame(s, { townId: who, game: "kart" });
  assert.equal(mainGameOf(s, who), null, `${MAIN_GAME.minVisits}번 전엔 없음`);
  recordGuestGame(s, { townId: who, game: "aos" });
  assert.deepEqual(mainGameOf(s, who), { game: "aos", title: "협곡 장인" });
  recordGuestGame(s, { townId: who, game: null });
  recordGuestGame(s, { game: "aos" });
  assert.equal(s.friendships[who].games.aos, 2, "게임·주민 없는 손님은 안 센다");
  for (const g of GAMES) assert.ok(GAME_MASTER[g.id], g.id);
  assert.match(read("public/tycoon-engine.mjs"), /recordGuestGame\(state, c\)/, "퇴장할 때 센다");
  assert.match(read("public/tycoon-v2.js"), /mainGameOf\(state, c\.townId\)/, "손님 대화창 이름 아래에 별명");
});

test("신작 출시: 출시일(계절 둘째 날) 2일 전부터 예고, 예고한 게임이 그대로 나온다", () => {
  assert.equal(RELEASE_NOTICE_DAYS, 2);
  assert.equal(nextReleaseDay(7), 9);
  assert.equal(nextReleaseDay(9), 9);
  assert.equal(nextReleaseDay(10), 16);
  const s = createCleanState();
  ensureMarket(s);
  s.day = 6; rollDailyEvent(s, () => 0.5);
  assert.equal(releaseNotice(s), null, "3일 전엔 아직");
  s.day = 7; rollDailyEvent(s, () => 0.5);
  const n = releaseNotice(s);
  assert.ok(n && n.day === 9 && n.dday === 2 && gameDef(n.game).minTier >= 2);
  s.day = 8; rollDailyEvent(s, () => 0.1);
  assert.equal(releaseNotice(s).game, n.game, "다시 뽑지 않는다");
  assert.equal(releaseNotice(s).dday, 1);
  s.day = 9; rollDailyEvent(s, () => 0.9);
  assert.equal(s.market.trend.release.game, n.game, "예고한 게임 출시");
  assert.equal(releaseNotice(s), null);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /kind: "release", key: rn\.game, title: `신작 출시 · \$\{g\.name\}/, "준비 화면 배너 한 줄");
});

test("표시: 앉을 때만 2~3초 아이콘(토글 없음) · 모니터 뒷면 게임 색 · 경영 탭 인기 게임 카드 1장(평소 한 줄)", () => {
  const r = read("public/tycoon-renderer.js");
  assert.match(r, /export const SIT_ICON_MS = 2500;/);
  assert.match(r, /now - sit\.at < SIT_ICON_MS/);
  assert.match(r, /badge\(`sitg:\$\{s\.id\}`, "tv3-label is-game-pop"/);
  assert.match(r, /GAME_BACK\[guest\.game\], L\.monitor\.x - L\.dirX \* 0\.045/);
  const ui = read("public/tycoon-v2.js");
  assert.doesNotMatch(ui, /showGameIcons|gameIconToggle|게임 아이콘 (켜기|끄기)/, "아이콘 토글을 만들지 않는다");
  assert.match(ui, /renderBriefing\(body\);\s*renderPlayingCard\(body\);/);
  assert.match(ui, /if \(playingUi\.open\) \{/, "상세는 눌러야 열린다");
  const list = playingNow([{ state: "sitting", game: "aos" }, { state: "sitting", game: "aos" }, { state: "sitting", game: "br" }, { state: "entering", game: "aos" }, { state: "sitting", game: "zzz" }]);
  assert.deepEqual(list.map((x) => [x.name, x.count]), [["협곡의 전설", 2], ["치킨 대소동", 1]]);
});
