// 정식 오픈(2026-12-13 00:00 한국 시간): 베타 플레이 기록을 한 번만 비우고 「개업 공신」을 켠다 (12-09 사용자 지시)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { LAUNCH_AT, LAUNCH_RESET_RETRY_MS, applyLaunchReset, loadLaunched, loadServerResetAt, BETA_GRADUATE_TITLE, launchResetPending, resetTycoonSave, resolveEarlyTester, tycoonApi } from "../lib/cafe-tycoon.mjs";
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
    async batch(list) { // D1 처럼 한 트랜잭션: 하나라도 실패하면 전부 되돌린다
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const s of list) out.push(s._isSelect ? await s.all() : await s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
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
  // 오픈 뒤 새 노트가 위에 쌓여도 정식 오픈 안내는 목록에 남아 있다
  const n = RELEASE_NOTES.find((x) => x.version === "launch");
  assert.ok(n);
  const text = n.items.join("\n");
  for (const re of [/12월 13일 0시/, /처음부터 다시/, /개업 공신/, /X\(트위터\) @motoong_pc/, /많이 즐겨/]) assert.match(text, re);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /a\.href = `https:\/\/x\.com\/\$\{h\[3\]\}`/);
  assert.match(ui, /a\.rel = "noopener noreferrer"/);
  assert.match(ui, /version: "launch"/, "오프라인 대비 목록에도 같은 안내");
});

// 12-10 정식 오픈 전 보안·초기화 확인 (노션 작업 보드)
test("초대 코드를 한 번이라도 쓴 사람은 모두 「개업 공신」 명단에 오른다 (12-07 명단 도입 전 참여자 포함)", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  const code = (id, uses) => sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, created_at, expires_at, max_uses, uses) VALUES (?, ?, 1, 9, 5, ?)`).run(id, `h-${id}`, uses);
  code("used-old", 1);
  code("unused", 0);
  assert.equal(await applyLaunchReset(db, LAUNCH_AT + 5_000, LAUNCH_AT + 0.25), true);
  const keys = sqlite.prepare("SELECT key FROM cafe_early_testers ORDER BY key").all().map((r) => r.key);
  assert.deepEqual(keys, ["i:used-old", "m:abc"]);
  // 초기화 뒤 기기 ID 가 새로 바뀌어도, 그 초대 세션으로 들어오면 명단에서 찾는다 (공개 전환 뒤 open: false)
  assert.equal(await resolveEarlyTester(db, "new-device", null, { inviteId: "used-old", open: false }), true);
  assert.equal(await resolveEarlyTester(db, "new-device", null, { inviteId: "unused", open: false }), false);
});

test("다른 요청이 초기화하는 동안 들어온 저장은 받지 않는다 (지운 뒤에 베타 저장이 다시 써지지 않게)", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  const launchAt = LAUNCH_AT + 0.75;
  const t = LAUNCH_AT + 5_000;
  assert.equal(await launchResetPending(db, LAUNCH_AT - 1, launchAt), false, "오픈 전");
  // 다른 요청이 표시만 잡고 아직 지우는 중
  sqlite.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('launch_reset_done', ?)`).run(String(t));
  assert.equal(await launchResetPending(db, t, launchAt), true);
  const save = () => tycoonApi(new Request("https://x.test/api/tycoon", {
    method: "POST",
    headers: { "content-type": "application/json", "CF-Connecting-IP": "203.0.113.9" },
    body: JSON.stringify({ member: "11111111-2222-4333-8444-555555555555", action: "save", shopName: "가게", ownerName: "사장", stateJson: "{}", seenResetAt: 1 }),
  }), db, t, { launchAt });
  const res = await save();
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, "busy");
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1, "베타 저장을 새로 쓰지 않음");
  // 초기화가 끝나면(launched_at) 더는 막지 않고, 옛 기기의 저장은 초기화 시각으로 거절된다
  sqlite.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('launched_at', ?)`).run(String(launchAt));
  assert.equal(await launchResetPending(db, t, launchAt), false);
  sqlite.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('play_reset_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(String(t));
  assert.equal((await save()).status, 409);
});

test("「저장 데이터 완전 초기화」는 정식 오픈 때 남긴 베타 백업에서도 그 유저 저장을 지운다", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  await resetTycoonSave(db, "m0"); // 백업 표가 아직 없어도 오류 없음
  assert.equal(await applyLaunchReset(db, LAUNCH_AT + 5_000, LAUNCH_AT + 0.125), true);
  assert.equal(count(sqlite, "cafe_beta_backup_saves"), 1);
  await resetTycoonSave(db, "m1");
  assert.equal(count(sqlite, "cafe_beta_backup_saves"), 0);
});

// 12-11 전체 검수: 초기화를 잡은 요청이 중간에 죽으면 표시만 남아 모든 저장이 영영 503 이던 것
test("초기화를 잡은 요청이 중간에 죽어도, 잠시 뒤 다른 요청이 이어받아 끝낸다", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  const launchAt = LAUNCH_AT + 0.0625;
  const t = LAUNCH_AT + 5_000;
  // 첫 요청이 표시만 잡고 죽었다 (지우지도, launched_at 을 넣지도 못함)
  sqlite.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('launch_reset_done', ?)`).run(String(t));
  assert.equal(await applyLaunchReset(db, t + LAUNCH_RESET_RETRY_MS - 1, launchAt), false, "아직은 진행 중일 수 있어 기다린다");
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1);
  assert.equal(await launchResetPending(db, t + LAUNCH_RESET_RETRY_MS - 1, launchAt), true);
  const later = t + LAUNCH_RESET_RETRY_MS;
  assert.equal(await applyLaunchReset(db, later, launchAt), true, "오래된 표시는 이어받는다");
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 0);
  assert.equal(count(sqlite, "cafe_beta_backup_saves"), 1);
  assert.equal(await loadLaunched(db), true);
  assert.equal(await launchResetPending(db, later, launchAt), false, "저장이 다시 열린다");
  assert.equal(await applyLaunchReset(db, later + LAUNCH_RESET_RETRY_MS * 5, launchAt), false, "끝난 뒤에는 다시 지우지 않는다");
});

test("지우기와 정식 전환 기록은 한 묶음: 중간에 실패하면 아무것도 지워지지 않고 다음 요청이 다시 한다", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  const launchAt = LAUNCH_AT + 0.03125;
  const t = LAUNCH_AT + 5_000;
  const realPrepare = db.prepare.bind(db);
  let broken = true;
  db.prepare = (sql) => {
    const st = realPrepare(sql);
    if (!broken || !/^DELETE FROM cafe_season_results/.test(sql)) return st;
    const fail = { ...st, async run() { throw new Error("D1_ERROR: boom"); } };
    return { ...fail, bind: () => fail };
  };
  await assert.rejects(() => applyLaunchReset(db, t, launchAt), /boom/);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1, "앞에서 지운 표도 되돌아온다");
  assert.equal(await loadLaunched(db), false);
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS n FROM cafe_tycoon_meta WHERE key = 'launch_reset_done'`).get().n, 0, "표시를 내려 바로 다시 시도할 수 있다");
  broken = false;
  assert.equal(await applyLaunchReset(db, t + 1, launchAt), true);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 0);
  assert.equal(await loadLaunched(db), true);
});

test("아직 만들어지지 않은 표가 있어도 초기화는 끝난다", async () => {
  const { sqlite, db } = makeDb();
  seed(sqlite);
  sqlite.exec("DROP TABLE cafe_pvp_matches");
  assert.equal(await applyLaunchReset(db, LAUNCH_AT + 5_000, LAUNCH_AT + 0.015625), true);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 0);
  assert.equal(await loadLaunched(db), true);
});

// 12-13 사용자 「다 지워」: 0시 초기화 뒤 「조금 열린」 동안 만든 가게를 완전 공개(10시)에 한 번 더 비운다
test("완전 공개(10시) 2차 초기화: 0시~10시 가게를 백업 후 비우고, 명단은 그대로 두며, 한 번만 한다", async () => {
  const { OPEN_RESET_AT, OPEN_BACKUP_TABLE, applyOpenReset } = await import("../lib/cafe-tycoon.mjs");
  assert.equal(new Date(OPEN_RESET_AT).toISOString(), "2026-12-13T01:00:00.000Z");
  const { sqlite, db } = makeDb();
  seed(sqlite);
  const code = (id, uses) => sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, created_at, expires_at, max_uses, uses) VALUES (?, ?, 1, 9, 5, ?)`).run(id, `h-${id}`, uses);
  const openAt = OPEN_RESET_AT + 0.5; // 이 인스턴스의 「끝남」 기억에 걸리지 않게 운영 시각과 살짝 다르게
  // 0시 초기화 전이면 10시 초기화도 하지 않는다
  assert.equal(await applyOpenReset(db, openAt + 1, openAt), false);
  assert.equal(await applyLaunchReset(db, LAUNCH_AT + 5_000, LAUNCH_AT + 0.5), true);
  // 0시~10시: SSO 같은 새 가게, 그 사이 초대 코드를 쓴 사람
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, state_json, updated_at, total_earned) VALUES ('sso', 'SSO', '사장', '{}', ?, 2849)`).run(LAUNCH_AT + 5 * 3_600_000);
  code("late", 1);
  const testers = count(sqlite, "cafe_early_testers");
  assert.equal(await applyOpenReset(db, openAt - 1, openAt), false, "10시 전");
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1);
  assert.equal(await launchResetPending(db, openAt + 10, LAUNCH_AT + 0.5, openAt), true, "10시가 지났는데 아직 안 비웠으면 저장을 받지 않는다");
  assert.equal(await applyOpenReset(db, openAt + 10, openAt), true);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 0, "랭킹이 읽는 표가 비었다");
  assert.equal(count(sqlite, OPEN_BACKUP_TABLE), 1, "지우기 전에 백업");
  assert.equal(count(sqlite, "cafe_early_testers"), testers, "베타 명단은 늘지도 줄지도 않는다 (오픈 뒤 초대 코드는 개업 공신이 아님)");
  assert.equal(await loadServerResetAt(db), openAt + 10, "기기들이 로컬 저장을 비우도록 초기화 시각이 바뀐다");
  assert.equal(await loadLaunched(db), true);
  assert.equal(await launchResetPending(db, openAt + 20, LAUNCH_AT + 0.5, openAt), false);
  // 두 번 하지 않는다: 10시 뒤 새로 만든 가게는 남는다
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, state_json, updated_at) VALUES ('after', '새 가게', '사장', '{}', ?)`).run(openAt + 100);
  assert.equal(await applyOpenReset(db, openAt + 200_000, openAt), false);
  assert.equal(count(sqlite, "cafe_tycoon_saves"), 1);
  // 운영 경로는 두 시각을 모두 넘긴다
  const route = readFileSync(new URL("../app/api/tycoon/route.ts", import.meta.url), "utf8");
  assert.equal(route.match(/openAt: OPEN_RESET_AT/g)?.length, 2);
});

test("정식 오픈 뒤 불러오기: 베타 참여자에게 얼리 테스터는 주지 않고 개업 공신만, 저장해도 랭킹 칭호에 얼리 테스터가 실리지 않는다", async () => {
  const { sqlite, db } = makeDb();
  const member = "11111111-2222-4333-8444-555555555555";
  sqlite.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('launched_at', ?)`).run(String(LAUNCH_AT));
  const call = (body) => tycoonApi(new Request("https://x.test/api/tycoon", {
    method: "POST",
    headers: { "content-type": "application/json", "CF-Connecting-IP": "203.0.113.7" },
    body: JSON.stringify({ member, ...body }),
  }), db, LAUNCH_AT + 5 * 3_600_000, { earlyInvite: () => ({ inviteId: "inv-1", open: false }) });
  sqlite.prepare(`INSERT INTO cafe_early_testers (key, created_at) VALUES ('i:inv-1', 1)`).run();
  const load = await (await call({ action: "load" })).json();
  assert.equal(load.earlyTester, false);
  assert.equal(load.betaGraduate, true);
  const res = await call({ action: "save", newShop: true, shopName: "SSO", ownerName: "사장", stateJson: JSON.stringify({ v: 3, equippedTitle: "얼리 테스터" }) });
  assert.ok(res.status === 200, `save ${res.status} ${await res.clone().text()}`);
  const row = sqlite.prepare(`SELECT equipped_title FROM cafe_tycoon_saves`).get();
  assert.ok(row, "저장이 써졌다");
  assert.notEqual(row.equipped_title, "얼리 테스터");
});
