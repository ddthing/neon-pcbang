// 저장 거절 이유별 횟수 (12-14 사용자 「저장 상한선에 막혀서 저장 안 되는 사람 있어? 순위가 안 바뀌는 것 같아」 → 관리자 화면에서 확인)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tycoonApi, STATE_JSON_LIMIT, SAVE_REJECT, saveRejectSummary, recordSaveReject } from "../lib/cafe-tycoon.mjs";

const A = "11111111-1111-4111-8111-111111111111";
const DAY = 86_400_000;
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
const post = (body, ip = "10.0.0.9") => new Request("https://motoongpc.com/api/tycoon", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify(body) });
function saveBody(extra = {}, chars = 200) {
  const stateJson = JSON.stringify({ version: 3, totalEarned: 100, level: 3, day: 2, pad: "x".repeat(chars) });
  return { member: A, action: "save", seenResetAt: 9e15, shopName: "가게", ownerName: "사장님", avatar: "000000", level: 3, day: 2, totalEarned: 100, stateJson, ...extra };
}
const today = (days) => days[0].counts;

test("다른 기기 충돌과 크기 초과를 이유별로 센다, 정상 저장은 세지 않는다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 14, 3);
  assert.equal((await tycoonApi(post(saveBody()), db, t)).status, 200);
  assert.equal((await tycoonApi(post(saveBody()), db, t + 60_000)).status, 200);
  assert.deepEqual(today(await saveRejectSummary(db, t + 60_000)), {});
  // 다른 기기가 더 최근에 저장했는데 옛 기준으로 보낸다
  assert.equal((await tycoonApi(post(saveBody({ baseAt: t - DAY, ownSigs: [] })), db, t + 120_000)).status, 409);
  // 서버 한도를 넘는 저장
  assert.equal((await tycoonApi(post(saveBody({}, STATE_JSON_LIMIT + 10)), db, t + 180_000)).status, 400);
  const days = await saveRejectSummary(db, t + 180_000);
  assert.equal(days.length, SAVE_REJECT.keepDays);
  assert.equal(days[0].date, "2026-12-14");
  assert.deepEqual(today(days), { stale: 1, size: 1 });
  assert.ok(days[0].maxChars > STATE_JSON_LIMIT);
});

test("기기가 건너뛴 큰 저장(save-skip)은 「크기 초과 (기기)」로, 가장 큰 크기도 남긴다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 14, 3);
  assert.equal((await tycoonApi(post({ member: A, action: "save-skip", reason: "size", chars: 210_000 }), db, t)).status, 200);
  assert.equal((await tycoonApi(post({ member: A, action: "save-skip", reason: "size", chars: 90_000 }), db, t)).status, 200);
  const days = await saveRejectSummary(db, t);
  assert.deepEqual(today(days), { client_size: 2 });
  assert.equal(days[0].maxChars, 210_000);
  // 저장 표에는 아무것도 안 생긴다
  assert.equal((await tycoonApi(post({ member: A, action: "load" }), db, t)).status, 200);
});

test("한국 날짜로 나누고, 7일 지난 기록은 지운다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 13, 16); // 12-14 01:00 KST
  await recordSaveReject(db, "stale", t);
  await recordSaveReject(db, "unknown_reason", t); // 모르는 이유는 세지 않는다
  assert.equal((await saveRejectSummary(db, t))[0].date, "2026-12-14");
  await recordSaveReject(db, "rate_limit", t + 9 * DAY);
  const all = await db.prepare("SELECT key FROM cafe_tycoon_meta WHERE key LIKE 'save_reject%'").bind().all();
  assert.deepEqual(all.results.map((r) => r.key), ["save_reject:2026-12-23:rate_limit"]);
});

test("관리자 화면에 「저장 거절」 칸이 있다", () => {
  const src = readFileSync(new URL("../lib/invite-gate.ts", import.meta.url), "utf8");
  assert.match(src, /\$\{await renderSaveRejectSection\(db\)\}/);
  assert.match(src, /<section id="save-rejects"><h2>저장 거절<\/h2>/);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /action: "save-skip", reason: "size", chars: payload\.stateJson\.length/);
});

test("관리자 화면은 탭으로 나눠 한 묶음씩 보인다 (12-14 사용자 「아래로만 줄줄 길어져서 관리가 힘듦」)", () => {
  const src = readFileSync(new URL("../lib/invite-gate.ts", import.meta.url), "utf8");
  assert.match(src, /\{ id: "feedback", label: "건의함" \},\n  \{ id: "save", label: "게임 저장" \},\n  \{ id: "server", label: "서버" \},\n  \{ id: "invite", label: "초대와 공개" \},/);
  assert.match(src, /\$\{tab === "save" \? `\$\{await renderSaveRejectSection\(db\)\}/);
  assert.match(src, /\$\{tab === "server" \? `\$\{await renderMaintenanceSection\(db\)\}/);
  assert.match(src, /return go\("\/admin\?tab=server#maintenance"\);/);
});
