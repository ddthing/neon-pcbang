// 축 14-3 단골 대사·작은 이벤트 풀: 가게 변화·같이 온 단골·날씨·시간대·간판 메뉴·친밀도 조건 대사, 같은 날 같은 줄, 수치 불변.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, placeFurniture, TOWN_CHARACTERS } from "../public/tycoon-engine.mjs";
import { renameShop } from "../public/tycoon-shop-rename.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { chatterCandidates, chatterLine, CHATTER_SLOTS, CHATTER_RECENT_DAYS } from "../public/tycoon-chatter.mjs";

const guest = (id) => ({ townId: id, name: TOWN_CHARACTERS.find((t) => t.id === id).name, persona: TOWN_CHARACTERS.find((t) => t.id === id).persona });
const slots = (s, c) => new Set(chatterCandidates(s, c).map((x) => x.slot));

test("chatter: every persona has a line for every slot", () => {
  const src = readFileSync(new URL("../public/tycoon-chatter.mjs", import.meta.url), "utf8");
  for (const k of ["furniture", "menu", "upgrade", "rank", "rename", "anniv", "friend", "rainy_day", "snowy_day", "hot_day", "sunny_day", "morning", "afternoon", "evening", "late", "signature", "game", "bondLow", "bondMid", "bondHigh"]) {
    assert.ok(CHATTER_SLOTS.includes(k), k);
  }
  assert.doesNotMatch(src, /\p{Extended_Pictographic}/u, "이모지 금지");
});

test("chatter: reacts to recent shop changes, then forgets them after a few days", () => {
  const s = createCleanState();
  s.gold = 5000;
  const c = guest("town:minji");
  assert.ok(!slots(s, c).has("change"));
  const r = renameShop(s, "별빛 PC방");
  assert.ok(r.ok);
  assert.ok(chatterCandidates(s, c).some((x) => x.slot === "change" && x.text.includes("별빛 PC방")));
  s.dayPhase = "prep";
  assert.ok(placeFurniture(s, "paw_trail", 2, 19).ok);
  assert.deepEqual(s.recent.furniture, { id: "paw_trail", day: s.day });
  assert.ok(chatterCandidates(s, c).some((x) => x.slot === "change" && x.text.includes("고양이 발바닥 데코")));
  // 저장해도 남는다
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.recent.rename.id, "별빛 PC방");
  s.day += CHATTER_RECENT_DAYS;
  assert.ok(!slots(s, c).has("change"), "며칠 지나면 다른 얘기를 한다");
});

test("chatter: regulars talk about each other, the signature menu and their bond", () => {
  const s = createCleanState();
  s.friendships = { "town:minji": { hearts: 5 }, "town:jihoon": { hearts: 3 } };
  s.meta.menuMastery = { cup_ramen: 300 };
  s.customers = [{ townId: "town:jihoon", name: "지훈", regular: true, state: "seated" }];
  const c = guest("town:minji");
  const cands = chatterCandidates(s, c);
  const friend = cands.filter((x) => x.slot === "friend").map((x) => x.text);
  assert.ok(friend.length > 0);
  assert.ok(friend.some((t) => t.includes("지훈이랑")), "받침에 맞춘 조사");
  assert.ok(cands.some((x) => x.slot === "menu" && x.text.includes("컵라면")));
  assert.ok(cands.some((x) => x.slot === "bond" && x.text.includes(s.shopName)));
  assert.ok(cands.some((x) => x.slot === "time"));
  // 자기 자신과는 대화하지 않는다
  s.customers = [{ townId: "town:minji", name: "민지", regular: true, state: "seated" }];
  assert.ok(!slots(s, c).has("friend"));
});

test("chatter: same day + same guest = same line; reading never changes numbers", () => {
  const s = createCleanState();
  const c = guest("town:coco");
  const before = JSON.stringify({ gold: s.gold, hearts: s.hearts, f: s.friendships, meta: s.meta });
  const a = chatterLine(s, c);
  assert.deepEqual(chatterLine(s, c), a);
  const seen = new Set();
  for (let d = 1; d <= 20; d++) { s.day = d; seen.add(chatterLine(s, c).text); }
  assert.ok(seen.size >= 5, `20일 동안 여러 줄이 나와야 한다 (${seen.size})`);
  s.day = 1;
  assert.equal(JSON.stringify({ gold: s.gold, hearts: s.hearts, f: s.friendships, meta: s.meta }), before);
});

test("chatter: dialogue uses the pool and its buttons keep fixed short labels", () => {
  const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(js, /npcReply\.get\(c\) \|\| `"\$\{chatterLine\(state, c\)\.text\}"`/);
  assert.match(js, /chatterLine\(state, activeNpc, \{ salt: 1 \}\)/);
  assert.match(js, /setIconLabel\(talkBtn, "chat", "수다 떨기"\);/);
  assert.match(js, /setIconLabel\(giftBtn, "gift", "간식 선물"\);/);
  // 골드 부족 사유는 버튼 안에 글자로 붙이지 않는다 (버튼 크기가 바뀌지 않게)
  assert.doesNotMatch(js, /btn\.append\(mk\("small", "tv2-btn-reason"/);
});
