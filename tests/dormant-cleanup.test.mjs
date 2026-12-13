// 휴면 가게 정리 (2026-12-13 사용자 결정: 1년 미이용이면 정리, 30일 전 안내 · 개인정보처리방침 제3조·제6조)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import {
  DORMANT, sweepDormantSaves, dormantSummary, resetDormantMemoryForTest, resetTycoonSave,
  LAUNCH_BACKUP_TABLE, OPEN_BACKUP_TABLE,
} from "../lib/cafe-tycoon.mjs";
import { DORMANT_NOTE, dormantNoticeDue } from "../public/tycoon-cloud.mjs";
import { PRIVACY_MD, LEGAL_VERSION } from "../lib/legal-docs.mjs";

const DAY = 86_400_000;
const NOW = DORMANT.startAt + 400 * DAY;

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}`, import.meta.url), "utf8"));
  }
  sqlite.exec("DELETE FROM cafe_tycoon_meta");
  const db = {
    prepare(sql) {
      const st = sqlite.prepare(sql);
      const isSelect = /^\s*(?:SELECT|WITH)\b/i.test(sql);
      const bound = (...v) => ({
        _isSelect: isSelect,
        _exec(kind) { return kind === "first" ? st.get(...v) ?? null : kind === "all" ? { results: st.all(...v) } : { success: true, meta: { changes: Number(st.run(...v).changes) } }; },
        async first() { return this._exec("first"); },
        async all() { return this._exec("all"); },
        async run() { return this._exec("run"); },
      });
      return { ...bound(), bind: (...v) => bound(...v) };
    },
    async batch(list) { return list.map((s) => s._exec(s._isSelect ? "all" : "run")); },
  };
  return { sqlite, db };
}

function insertShop(sqlite, id, at, shop = "가게") {
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, level, day, total_earned, state_json, updated_at, save_version, season_key, first_saved_at)
    VALUES (?, ?, '사장', 3, 5, 100, '{}', ?, 3, '2027-12', ?)`).run(id, shop, at, at);
}
const ids = (sqlite) => sqlite.prepare("SELECT member_id FROM cafe_tycoon_saves ORDER BY member_id").all().map((r) => r.member_id);

test("1년 넘게 저장이 없던 가게만 지우고, 딸린 기록도 같이 지운다 · 명단·동의 기록은 남긴다", async () => {
  resetDormantMemoryForTest();
  const { sqlite, db } = makeDb();
  await resetTycoonSave(db, "warmup"); // 표 만들기
  insertShop(sqlite, "old", NOW - DORMANT.idleMs - DAY, "오래된 가게");
  insertShop(sqlite, "edge", NOW - DORMANT.idleMs + DAY, "아슬아슬 가게");
  insertShop(sqlite, "fresh", NOW - 3 * DAY, "새 가게");
  sqlite.prepare(`INSERT INTO cafe_tycoon_save_history (member_id, taken_at, reason, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, saved_at, save_version, equipped_title, first_saved_at)
    VALUES ('old', 1, 'auto', '오래된 가게', '사장', '', 1, 1, 1, 1, 1, 1, 1, '{}', 1, 3, '', 1)`).run();
  sqlite.prepare(`INSERT INTO cafe_early_testers (key, created_at) VALUES ('m:old', 1)`).run();
  sqlite.prepare(`INSERT INTO legal_consents (id, invite_id, session_id, terms_version, privacy_version, agreed_at) VALUES ('c1', NULL, NULL, ?, ?, 1)`).run(LEGAL_VERSION, LEGAL_VERSION);

  assert.equal(await sweepDormantSaves(db, NOW), 1);
  assert.deepEqual(ids(sqlite), ["edge", "fresh"]);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM cafe_tycoon_save_history WHERE member_id = 'old'").get().n, 0);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM cafe_early_testers").get().n, 1, "베타 참여 명단은 남는다");
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM legal_consents").get().n, 1, "약관 동의 기록은 남는다");
});

test("하루 한 번만 돈다 · 방침 시행일 전에는 아무것도 안 한다", async () => {
  resetDormantMemoryForTest();
  const { sqlite, db } = makeDb();
  await resetTycoonSave(db, "warmup");
  insertShop(sqlite, "a", 1);
  assert.equal(await sweepDormantSaves(db, DORMANT.startAt - 1), 0, "시행일 전");
  assert.deepEqual(ids(sqlite), ["a"]);

  assert.equal(await sweepDormantSaves(db, NOW), 1);
  insertShop(sqlite, "b", 1);
  resetDormantMemoryForTest(); // 다른 인스턴스
  assert.equal(await sweepDormantSaves(db, NOW + 60_000), 0, "같은 날 두 번째 요청은 건너뛴다");
  resetDormantMemoryForTest();
  assert.equal(await sweepDormantSaves(db, NOW + DORMANT.everyMs + 1), 1, "다음 날 다시 돈다");
});

test("한 번에 batch 만큼만 지우고, 꽉 채웠으면 다음 요청이 바로 이어 한다", async () => {
  resetDormantMemoryForTest();
  const { sqlite, db } = makeDb();
  await resetTycoonSave(db, "warmup");
  for (let i = 0; i < DORMANT.batch + 5; i++) insertShop(sqlite, `s${String(i).padStart(3, "0")}`, 1 + i);
  assert.equal(await sweepDormantSaves(db, NOW), DORMANT.batch);
  assert.equal(ids(sqlite).length, 5);
  resetDormantMemoryForTest();
  assert.equal(await sweepDormantSaves(db, NOW + 1000), 5, "하루를 기다리지 않는다");
  assert.equal(ids(sqlite).length, 0);
});

test("서버 초기화 백업 표의 1년 넘은 줄도 지운다", async () => {
  resetDormantMemoryForTest();
  const { sqlite, db } = makeDb();
  await resetTycoonSave(db, "warmup");
  insertShop(sqlite, "x", 1);
  insertShop(sqlite, "y", NOW - DAY);
  for (const t of [LAUNCH_BACKUP_TABLE, OPEN_BACKUP_TABLE]) sqlite.exec(`CREATE TABLE ${t} AS SELECT * FROM cafe_tycoon_saves`);
  await sweepDormantSaves(db, NOW);
  for (const t of [LAUNCH_BACKUP_TABLE, OPEN_BACKUP_TABLE]) {
    assert.deepEqual(sqlite.prepare(`SELECT member_id FROM ${t}`).all().map((r) => r.member_id), ["y"], t);
  }
});

test("관리자 요약: 지금 대상·30일 안 대상·마지막 정리", async () => {
  resetDormantMemoryForTest();
  const { sqlite, db } = makeDb();
  await resetTycoonSave(db, "warmup");
  insertShop(sqlite, "due", NOW - DORMANT.idleMs - DAY, "지금");
  insertShop(sqlite, "soon", NOW - DORMANT.idleMs + 10 * DAY, "곧");
  insertShop(sqlite, "ok", NOW - DAY, "멀쩡");
  let s = await dormantSummary(db, NOW);
  assert.deepEqual([s.due, s.soon, s.lastAt], [1, 1, 0]);
  assert.deepEqual(s.list.map((r) => r.shop_name), ["지금", "곧"]);
  await sweepDormantSaves(db, NOW);
  s = await dormantSummary(db, NOW);
  assert.deepEqual([s.due, s.soon, s.lastAt, s.lastRemoved], [0, 1, NOW, 1]);
});

test("게임 쪽 안내 수치는 서버와 같고, 335일 넘은 가게로 돌아오면 안내한다", () => {
  assert.equal(DORMANT_NOTE.idleDays * DAY, DORMANT.idleMs);
  assert.equal(DORMANT_NOTE.noticeDays * DAY, DORMANT.noticeMs);
  assert.equal(dormantNoticeDue(NOW - 340 * DAY, NOW), true);
  assert.equal(dormantNoticeDue(NOW - 300 * DAY, NOW), false);
  assert.equal(dormantNoticeDue(undefined, NOW), false);
});

test("개인정보처리방침: 1년 파기 기준·개정 시행일이 적혀 있고, 동의 판은 그대로(재동의 없음)", () => {
  assert.match(PRIVACY_MD, /마지막으로 저장된 날부터 1년 동안 이용이 없으면 제6조제2항에 따라 파기한다/);
  assert.match(PRIVACY_MD, /② 운영자는 서버에 저장된 게임 데이터가 마지막으로 저장된 날부터 1년 동안 갱신되지 않은 경우/);
  assert.match(PRIVACY_MD, /개정 방침은 2026년 12월 21일부터 시행한다/);
  assert.equal(new Date(DORMANT.startAt + 9 * 3_600_000).toISOString().slice(0, 10), "2026-12-21", "정리는 방침 시행일부터");
  assert.equal(LEGAL_VERSION, "2026-12-08");
});
