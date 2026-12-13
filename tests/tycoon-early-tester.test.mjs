// 얼리 테스터: 초대 코드 기간에 들어온 사장님만 칭호를 받고, 공개 전환·데이터 초기화 뒤에도 유지된다
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import { tycoonApi, LAUNCH_AT } from "../lib/cafe-tycoon.mjs";
import { earlyTesterInvite } from "../lib/invite-gate.ts";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { grantEarlyTester, ensureMeta, OFFICIAL_LAUNCH_MS } from "../public/tycoon-achievements.mjs";
/** 정식 오픈 전 시각에서 돌린다 (얼리 테스터 칭호는 오픈 뒤에는 생기지 않는다) */
function beforeLaunch(fn) {
  const real = Date.now;
  Date.now = () => OFFICIAL_LAUNCH_MS - 60_000;
  try { return fn(); } finally { Date.now = real; }
}


const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const sha = (v) => createHash("sha256").update(v).digest("hex");

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      const bound = (...values) => ({
        async first() { return statement.get(...values) ?? null; },
        async all() { return { results: statement.all(...values) }; },
        async run() { const info = statement.run(...values); return { success: true, meta: { changes: Number(info.changes) } }; },
      });
      return { ...bound(), bind: (...values) => bound(...values) };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const s of statements) out.push(await s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    },
  };
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()) {
    sqlite.exec(read(`drizzle/${f}`));
  }
  return { sqlite, db };
}

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const PROOF = "44444444-4444-4444-8444-444444444444";
const TOKEN = "u_" + "c".repeat(64);

function seedInvite(sqlite) {
  sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run("inv-beta", "ch-beta", "베타", 1000, 9_999_999_999_999, 1, 1);
  sqlite.prepare(`INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("sess-beta", sha(TOKEN), "user", "inv-beta", 1000, 9_999_999_999_999);
}

async function post(db, body, cookie = "") {
  const req = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    headers: cookie ? { Cookie: `cafe_access=${cookie}` } : {},
    body: JSON.stringify(body),
  });
  const res = await tycoonApi(req, db, Date.now(), { earlyInvite: (r) => earlyTesterInvite(db, r) });
  return res.json();
}

test("새 매장은 얼리 테스터 칭호가 없고, 예전 저장의 기본 지급분은 정리된다", () => {
  const s = createCleanState();
  assert.ok(!s.meta.unlocks.titles.includes("얼리 테스터"));
  const old = createCleanState();
  old.meta.unlocks.titles.push("얼리 테스터");
  old.equippedTitle = "얼리 테스터";
  ensureMeta(old);
  assert.ok(!old.meta.unlocks.titles.includes("얼리 테스터"));
  assert.equal(old.equippedTitle, "초보 사장님");
});

test("grantEarlyTester: 오픈 전에는 처음 한 번만 새로 받고, 저장·불러오기에도 남는다", () => beforeLaunch(() => {
  const s = createCleanState();
  assert.equal(grantEarlyTester(s), true);
  assert.equal(grantEarlyTester(s), false);
  assert.equal(s.equippedTitle, "얼리 테스터");
  const { state } = migrateSave(JSON.parse(serializeSave(s)));
  assert.ok(state.meta.unlocks.titles.includes("얼리 테스터"));
  assert.equal(state.equippedTitle, "얼리 테스터");
}));

// 12-13 사용자: 오픈 뒤 새로 만든 가게에 「얼리 테스터」가 붙으면 안 된다
test("정식 오픈 뒤에는 얼리 테스터를 새로 받지 못하고, 갖고 있던 것도 빠진다", () => {
  assert.equal(new Date(OFFICIAL_LAUNCH_MS).toISOString(), new Date(LAUNCH_AT).toISOString());
  const real = Date.now;
  try {
    Date.now = () => OFFICIAL_LAUNCH_MS + 3_600_000;
    const fresh = createCleanState();
    assert.equal(grantEarlyTester(fresh), false);
    assert.ok(!fresh.meta.unlocks.titles.includes("얼리 테스터"));
    Date.now = () => OFFICIAL_LAUNCH_MS - 60_000;
    const had = createCleanState();
    grantEarlyTester(had);
    const json = serializeSave(had);
    Date.now = () => OFFICIAL_LAUNCH_MS + 3_600_000;
    const { state } = migrateSave(JSON.parse(json));
    assert.ok(!state.meta.unlocks.titles.includes("얼리 테스터"));
    assert.equal(state.equippedTitle, "초보 사장님");
  } finally {
    Date.now = real;
  }
});

test("초대 기간에 들어온 기기는 명단에 오르고, 공개 전환·플레이 데이터 초기화 뒤에도 확인된다", async () => {
  const { sqlite, db } = makeDb();
  seedInvite(sqlite);

  // 초대 세션 없는 요청은 얼리 테스터가 아니다
  assert.equal((await post(db, { member: C, action: "load" })).earlyTester, false);

  const first = await post(db, { member: A, earlyProof: PROOF, action: "load" }, TOKEN);
  assert.equal(first.earlyTester, true);
  const keys = sqlite.prepare("SELECT key FROM cafe_early_testers").all().map((r) => r.key);
  assert.equal(keys.length, 3);
  assert.ok(keys.every((k) => !k.includes(A) && !k.includes(PROOF)), "기기 ID·증표 원문은 저장하지 않는다");

  // 공개 전환 + 플레이 데이터 초기화 (기기 ID도 새로 받은 상황)
  sqlite.exec("UPDATE invite_settings SET value = 'public' WHERE key = 'site_access'");
  sqlite.exec(read("drizzle/0013_beta_play_reset.sql"));
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_early_testers").get().n, 3, "초기화가 명단을 지우지 않는다");

  assert.equal((await post(db, { member: B, earlyProof: PROOF, action: "load" })).earlyTester, true, "남아 있는 증표로 확인");
  assert.equal((await post(db, { member: A, action: "load" })).earlyTester, true, "같은 기기 ID로 확인");
  assert.equal((await post(db, { member: C, action: "load" }, TOKEN)).earlyTester, true, "초대 쿠키가 남은 다른 기기도 확인");

  // 공개 뒤 새로 온 사람은 명단에 오르지 않는다
  const newcomer = "55555555-5555-4555-8555-555555555555";
  assert.equal((await post(db, { member: newcomer, earlyProof: "66666666-6666-4666-8666-666666666666", action: "load" })).earlyTester, false);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_early_testers").get().n, 3);
});

test("명단에 없는 매장이 얼리 테스터 칭호를 달고 저장해도 랭킹 칭호에는 실리지 않는다", async () => {
  const { sqlite, db } = makeDb();
  sqlite.exec("UPDATE invite_settings SET value = 'public' WHERE key = 'site_access'");
  const s = createCleanState({ shopName: "가짜 가게" });
  beforeLaunch(() => grantEarlyTester(s)); // 기기에서 임의로 받아 둔 경우
  assert.equal(s.equippedTitle, "얼리 테스터");
  const res = await post(db, {
    member: C, action: "save", newShop: true, shopName: s.shopName, ownerName: s.ownerName, avatar: "000000",
    level: 1, gold: 500, hearts: 30, day: 1, season: "spring", reputation: 3, totalEarned: 0, stateJson: serializeSave(s),
  });
  assert.equal(res.ok, true);
  assert.equal(sqlite.prepare("SELECT equipped_title FROM cafe_tycoon_saves").get().equipped_title, "");
});

test("클라이언트: 증표는 데이터 초기화에도 지우지 않고, 불러오기 응답으로 칭호를 받는다", () => {
  const src = read("public/tycoon-v2.js");
  const clear = src.slice(src.indexOf("function clearAllPlayRecords"), src.indexOf("function resetLegacyClientStorage"));
  assert.ok(!/EARLY_PROOF_KEY|EARLY_FLAG_KEY/.test(clear));
  assert.match(src, /earlyProof \? \{ earlyProof \}/);
  assert.match(src, /data\.earlyTester === true/);
});
