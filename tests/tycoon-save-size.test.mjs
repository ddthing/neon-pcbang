// 랭킹·누적 매출이 멈춰 보이던 문제 (12-10 사용자 제보): 가게가 커지면 저장이 서버 한도를 넘어 통째로 건너뛰어졌다
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tycoonApi, STATE_JSON_LIMIT, sanitizeStateJson } from "../lib/cafe-tycoon.mjs";
import { CLOUD_STATE_LIMIT } from "../public/tycoon-cloud.mjs";
import { SAVE_SOFT_LIMIT } from "../public/tycoon-save.mjs";

const A = "11111111-1111-4111-8111-111111111111";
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
  sqlite.exec("DELETE FROM cafe_tycoon_meta WHERE key = 'play_reset_at'");
  return db;
}
async function save(db, earned, chars, now) {
  // 실제 저장처럼 따옴표가 많은 내용 (요청 본문에서는 따옴표마다 \ 가 붙어 더 길어진다)
  const pad = [];
  let state = "";
  do {
    pad.push({ id: "c" + pad.length, why: { "자리": 1, "소음": -1 } });
    state = JSON.stringify({ version: 3, totalEarned: earned, level: 9, day: 5, customers: pad });
  } while (state.length < chars);
  const req = new Request("https://motoongpc.com/api/tycoon", { method: "POST", headers: { "CF-Connecting-IP": "10.0.0.9" }, body: JSON.stringify({
    member: A, action: "save", seenResetAt: 9e15, shopName: "큰 가게", ownerName: "사장님", avatar: "000000", level: 9, day: 5, totalEarned: earned, stateJson: state,
  }) });
  const res = await tycoonApi(req, db, now);
  return { status: res.status, body: await res.json(), chars: state.length };
}

test("한도는 서버와 기기가 같고, 줄이기 시작하는 크기는 그보다 작다", () => {
  assert.equal(STATE_JSON_LIMIT, CLOUD_STATE_LIMIT);
  assert.ok(SAVE_SOFT_LIMIT < CLOUD_STATE_LIMIT);
  assert.ok(STATE_JSON_LIMIT >= 80_000);
});

test("손님이 앉아 3만 자가 넘는 저장도 받아서 랭킹 매출이 올라간다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 10, 3);
  const first = await save(db, 1000, 5_000, t);
  assert.equal(first.status, 200);
  const big = await save(db, 9000, 31_000, t + 600_000);
  assert.ok(big.chars > 30_000);
  assert.equal(big.status, 200, JSON.stringify(big.body));
  assert.equal(big.body.saved.totalEarned, 9000);
  const mid = await save(db, 12_000, 60_000, t + 1_200_000);
  assert.equal(mid.status, 200);
  assert.equal(mid.body.saved.totalEarned, 12_000);
});

test("한도를 넘는 저장은 여전히 멀쩡한 서버 저장을 덮어쓰지 않는다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 10, 3);
  await save(db, 1000, 5_000, t);
  const huge = await save(db, 2000, STATE_JSON_LIMIT + 500, t + 600_000);
  assert.equal(huge.status, 400);
  assert.equal(sanitizeStateJson("x".repeat(STATE_JSON_LIMIT + 1)), "{}");
});
