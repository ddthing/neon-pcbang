// 서로 게임 홍보 영상 (12-15): 혜택 화면을 다시 켜고, 광고 대신 유튜브 홍보 영상을 끝까지 보면 혜택을 준다
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { ADS_ENABLED } from "../public/tycoon-ads.mjs";
import { PROMOS, OUR_PROMO_VIDEO, PROMO_EMBED_ORIGIN, pickPromo, promoEmbedUrl, readPlayerMessage, createWatchTracker, isPromoId } from "../public/tycoon-promo.mjs";
import { recordPromoEvent, promoSummary, promoApi } from "../lib/cafe-promo.mjs";
import { MAIN_HTML_CSP } from "../lib/security-headers.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("promo: 냥다방 머지 영상을 틀고, 우리 영상은 상대에게 넘기는 쪽이다", () => {
  assert.equal(ADS_ENABLED, true);
  assert.deepEqual(PROMOS.map((p) => [p.id, p.name, p.videoId]), [["nyang-merge", "냥다방 머지", "Q5gOzcSXFTM"]]);
  assert.equal(OUR_PROMO_VIDEO.videoId, "nfUJlfY2XPc");
  assert.ok(!PROMOS.some((p) => p.videoId === OUR_PROMO_VIDEO.videoId), "우리 영상은 우리 게임에서 틀지 않는다");
  assert.equal(pickPromo(5).id, "nyang-merge");
  const url = promoEmbedUrl(PROMOS[0], "https://motoongpc.com");
  assert.ok(url.startsWith(`${PROMO_EMBED_ORIGIN}/embed/Q5gOzcSXFTM?`));
  assert.match(url, /enablejsapi=1/);
  // 12-15 사용자 「자동재생되게 해, 유튜브 넘어가지 말고」
  for (const kv of ["autoplay=1", "mute=1", "controls=0", "disablekb=1", "fs=0"]) assert.ok(url.includes(kv), kv);
  assert.match(url, /origin=https%3A%2F%2Fmotoongpc\.com/);
  assert.equal(promoEmbedUrl({ videoId: "bad id" }), "");
  assert.match(MAIN_HTML_CSP, /frame-src https:\/\/www\.youtube-nocookie\.com(;|$)/);
});

test("promo: 플레이어 메시지는 유튜브 주소에서 온 것만 읽는다", () => {
  const msg = JSON.stringify({ event: "infoDelivery", info: { playerState: 1, currentTime: 2, duration: 20 } });
  assert.deepEqual(readPlayerMessage(PROMO_EMBED_ORIGIN, msg), { state: 1, time: 2, duration: 20 });
  assert.equal(readPlayerMessage("https://evil.example", msg), null);
  assert.deepEqual(readPlayerMessage(PROMO_EMBED_ORIGIN, '{"event":"onStateChange","info":0}'), { state: 0 });
  assert.equal(readPlayerMessage(PROMO_EMBED_ORIGIN, "not json"), null);
});

test("promo: 재생한 시간이 영상 길이의 90%가 되어야 다 본 것이다", () => {
  const t = createWatchTracker();
  t.feed({ duration: 20 }, 0);
  t.feed({ state: 1 }, 0);
  assert.equal(t.done(10_000), false);
  t.feed({ state: 2 }, 10_000); // 멈춘 동안은 세지 않는다
  assert.equal(t.done(60_000), false);
  t.feed({ state: 1 }, 60_000);
  assert.equal(t.done(67_000), false);
  assert.equal(t.done(68_000), true);
  // 끝으로 넘겨 버리면 끝 상태가 와도 보상 없음
  const skip = createWatchTracker();
  skip.feed({ duration: 20 }, 0);
  skip.feed({ state: 1 }, 0);
  skip.feed({ state: 0 }, 3_000);
  assert.equal(skip.done(3_000), false);
  // 끝 상태가 왔고 80% 이상 봤으면 인정
  const end = createWatchTracker();
  end.feed({ duration: 20 }, 0);
  end.feed({ state: 1 }, 0);
  end.feed({ state: 0 }, 16_500);
  assert.equal(end.done(16_500), true);
});

test("promo: 서버는 영상, 날짜, 종류별 횟수만 세고 같은 주소의 반복은 시간당 6번까지", async () => {
  const raw = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const st = { args: [], bind(...a) { st.args = a; return st; }, run: async () => raw.prepare(sql).run(...st.args), all: async () => ({ results: raw.prepare(sql).all(...st.args) }) };
      return st;
    },
    async batch(list) { for (const s of list) await s.run(); },
  };
  const now = Date.UTC(2026, 11, 15, 3);
  assert.equal(isPromoId("nyang-merge"), true);
  assert.deepEqual(await recordPromoEvent(db, { promoId: "nope", kind: "play" }, now), { ok: false, error: "invalid" });
  for (let i = 0; i < 8; i++) await recordPromoEvent(db, { promoId: "nyang-merge", kind: "play", ipKey: "a" }, now);
  await recordPromoEvent(db, { promoId: "nyang-merge", kind: "complete", ipKey: "a" }, now);
  await recordPromoEvent(db, { promoId: "nyang-merge", kind: "play", ipKey: "b" }, now);
  const [row] = await promoSummary(db, now);
  assert.equal(row.name, "냥다방 머지");
  assert.deepEqual(row.today, { play: 7, complete: 1, click: 0 });
  assert.deepEqual(row.total, row.today);
  const cols = raw.prepare("PRAGMA table_info(cafe_promo_stats)").all().map((c) => c.name);
  assert.deepEqual(cols, ["promo_id", "day", "kind", "count"], "누가 봤는지는 남기지 않는다");
  const res = await promoApi(new Request("https://x/api/promo", { method: "POST", body: JSON.stringify({ promoId: "nyang-merge", kind: "click" }) }), db, now);
  assert.equal(res.status, 200);
  assert.equal((await promoApi(new Request("https://x/api/promo", { method: "GET" }), db, now)).status, 405);
  assert.ok(read("../drizzle/0027_promo_stats.sql").includes("CREATE TABLE IF NOT EXISTS cafe_promo_stats"));
});

test("promo: 게임 화면은 광고 모의 창 대신 홍보 영상 창을 쓰고, 관리자 서버 탭에 횟수를 보여 준다", () => {
  const ui = read("../public/tycoon-v2.js");
  assert.match(ui, /onShowMock: showPromoVideoModal/);
  assert.ok(!ui.includes("showMockAdModal"));
  assert.ok(!/심사 중 모의/.test(ui));
  assert.match(ui, /if \(e\.source !== frame\.contentWindow\) return;/);
  assert.match(ui, /shield\.className = "tv2-promo-shield"/);
  assert.ok(!ui.includes("영상을 눌러 재생해 주세요"));
  assert.match(read("../public/tycoon-v2.css"), /\.tv2-promo-shield \{ position: absolute; inset: 0; \}/);
  const gate = read("../lib/invite-gate.ts");
  assert.match(gate, /renderPromoSection\(db\)/);
});

test("promo: 하루 3번, 운영은 방침 시행일(한국 12-22 0시)부터 열고 방침과 공지가 함께 있다", async () => {
  const { AD_LIMITS } = await import("../public/tycoon-ads.mjs");
  const { promoOpen, PROMO_START_AT } = await import("../public/tycoon-promo.mjs");
  const { PRIVACY_MD } = await import("../lib/legal-docs.mjs");
  assert.equal(AD_LIMITS.maxPerDay, 3);
  assert.equal(new Date(PROMO_START_AT + 9 * 3600_000).toISOString().slice(0, 16), "2026-12-22T00:00");
  assert.equal(promoOpen(PROMO_START_AT - 1, "motoongpc.com"), false);
  assert.equal(promoOpen(PROMO_START_AT, "motoongpc.com"), true);
  assert.equal(promoOpen(0, "neon-pcbang-staging.ddinngdoong.workers.dev"), true, "테스트 서버는 바로 연다");
  assert.match(PRIVACY_MD, /⑤ 서비스는 다른 게임의 홍보 영상을 보여 주기 위하여 Google LLC가 제공하는 YouTube/);
  assert.match(PRIVACY_MD, /2026년 12월 22일부터 시행한다/);
  assert.match(read("../scripts/write-version.mjs"), /version: "privacy-1222"/);
});

test("promo: 방침 개정 공지는 업데이트 소식 맨 위라서 접속하면 창이 뜬다", () => {
  const src = read("../scripts/write-version.mjs");
  const first = /version: "([^"]+)"/.exec(src.slice(src.indexOf("[")))[1];
  // 12-18: 새 업데이트가 맨 위로 오면 그 항목 마지막 줄에 방침 개정 안내를 한 줄 넣는다 (창에는 맨 위 항목만 보인다)
  if (first !== "privacy-1222") {
    const top = src.slice(src.indexOf("["), src.indexOf("},", src.indexOf("[")));
    assert.match(top, /12월 22일부터 개인정보처리방침이 바뀌어요/);
  }
});
