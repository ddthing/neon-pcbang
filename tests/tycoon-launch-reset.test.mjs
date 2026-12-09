// 정식 오픈(2026-12-13 00:00 한국 시간): 베타 플레이 기록을 한 번만 비우고 「개업 공신」을 켠다 (12-09 사용자 지시)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { LAUNCH_AT, applyLaunchReset, loadLaunched, loadServerResetAt, BETA_GRADUATE_TITLE } from "../lib/cafe-tycoon.mjs";
import { TITLES } from "../public/tycoon-achievements.mjs";

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const st = sqlite.prepare(sql);
      const isSelect = /^\s*(?:SELECT|WITH)\b/i.test(sql);
      const bound = (...v) => ({
        _isSelect: isSelect,
        async first() { return st.get(...v) ?? null; },
        async all() { return { results: st.all(...v) }; },
        async run() { const i = st.run(...v); return { success: true, meta: { changes: Number(i.changes) } }; },
      });
      return { ...bound(), bind: (...v) => bound(...v) };
    },
    async batch(list) {
      const out = [];
      for (const s of list) out.push(s._isSelect ? await s.all() : await s.run());
      return out;
    },
  };
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}`, import.meta.url), "utf8"));
  }
  return { sqlite, db };
}
const count = (sqlite, t) => sqlite.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
function seed(sqlite) {
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, state_json, updated_at) VALUES ('m1', '가게', '사장', '{}', 1)`).run();
  sqlite.prepare(`INSERT INTO cafe_early_testers (key, created_at) VALUES ('m:abc', 1)`).run();
  sqlite.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('coop_reached:2026-xmas', '2') ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run();
}

test("정식 오픈 시각은 2026-12-13 00:00 한국 시간", () => {
  assert.equal(new Date(LAUNCH_AT).toISOString(), "2026-12-12T15:00:00.000Z");
});

test("오픈 전에는 아무것도 지우지 않는다", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  assert.equal(await applyLaunchReset(db, LAUNCH_AT - 1, LAUNCH_AT - 0), false);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1);
  assert.equal(await loadLaunched(db), false);
});

test("오픈 뒤 첫 요청에서 한 번만 비우고, 베타 참여 명단은 남긴다", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  const t = LAUNCH_AT + 5_000;
  assert.equal(await applyLaunchReset(db, t, LAUNCH_AT + 0.5), true);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 0);
  assert.equal(count(sqlite, "cafe_early_testers"), 1, "개업 공신을 받을 명단");
  assert.equal(count(sqlite, "cafe_beta_backup_saves"), 1, "지우기 전 가게 저장 백업");
  assert.equal(sqlite.prepare("SELECT shop_name FROM cafe_beta_backup_saves WHERE member_id = 'm1'").get().shop_name, "가게");
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS n FROM cafe_tycoon_meta WHERE key LIKE 'coop_reached:%'`).get().n, 0);
  assert.equal(await loadServerResetAt(db), t, "기기에 남은 베타 저장이 다시 올라오지 못한다");
  assert.equal(await loadLaunched(db), true);
  // 오픈 뒤 만든 새 가게는 다음 요청에서 지워지지 않는다
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, state_json, updated_at) VALUES ('m2', '새 가게', '사장', '{}', ?)`).run(t + 1);
  assert.equal(await applyLaunchReset(db, t + 60_000, LAUNCH_AT + 0.5), false);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1);
  assert.equal(count(sqlite, "cafe_beta_backup_saves"), 1, "백업은 처음 것 그대로");
});

test("정식 오픈 칭호 이름은 「개업 공신」, 운영 경로만 예약 초기화를 켠다", () => {
  assert.equal(BETA_GRADUATE_TITLE, "개업 공신");
  assert.equal(TITLES.find((t) => t.id === "개업 공신")?.tier, "rare");
  assert.ok(!TITLES.some((t) => t.id === "베타 졸업생"));
  const route = readFileSync(new URL("../app/api/tycoon/route.ts", import.meta.url), "utf8");
  assert.equal(route.match(/launchAt: LAUNCH_AT/g)?.length, 2);
});

test("정식 오픈 안내 팝업: 초기화·칭호·공식 계정(누르면 열림)·인사", async () => {
  const { RELEASE_NOTES } = await import("../scripts/write-version.mjs");
  const n = RELEASE_NOTES[0];
  assert.equal(n.version, "launch");
  const text = n.items.join("\n");
  for (const re of [/12월 13일 0시/, /처음부터 다시/, /개업 공신/, /X\(트위터\) @motoong_pc/, /많이 즐겨/]) assert.match(text, re);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /a\.href = `https:\/\/x\.com\/\$\{h\[3\]\}`/);
  assert.match(ui, /a\.rel = "noopener noreferrer"/);
  assert.match(ui, /version: "launch"/, "오프라인 대비 목록에도 같은 안내");
});
