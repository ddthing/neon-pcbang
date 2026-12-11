// QA5G 후속 4건: 좌석 증설 2단 확인 · 가구 칩 10초 자동 닫힘 보강 · 매점·주방 설비 문구 통일 · 완전 초기화 시 초대 인증 해제
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import { tycoonApi } from "../lib/cafe-tycoon.mjs";
import { clearUserInviteSession, gate, invalidateGateCache } from "../lib/invite-gate.ts";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { serializeSave } from "../public/tycoon-save.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  const files = readdirSync(new URL("../drizzle/", import.meta.url))
    .filter((f) => /^\d{4}_.*\.sql$/.test(f))
    .sort();
  for (const f of files) sqlite.exec(read(`drizzle/${f}`));
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      const bound = (...values) => ({
        async first() { return statement.get(...values) ?? null; },
        async all() { return { results: statement.all(...values) }; },
        async run() {
          const info = statement.run(...values);
          return { success: true, meta: { changes: Number(info.changes) } };
        },
      });
      return { ...bound(), bind: (...values) => bound(...values) };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return { sqlite, db };
}

test("3D 바닥 좌석 증설 배지와 건설 시트 버튼 모두 영업 준비 중 밀어서 확인을 거친다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function confirmSeatExpand\(zoneId, x, y, run\)/);
  assert.match(ui, /function confirmSeatExpand[\s\S]{0,260}state\.dayPhase === "open"/);
  assert.match(ui, /function confirmSeatExpand[\s\S]{0,800}return slideToSpend\(guard, [^\n]*"밀어서 늘리기", run\)/);
  assert.match(ui, /if \(hit\?\.kind === "seat-expand"\) \{\s*confirmSeatExpand\(hit\.zoneId, wx, wy, \(\) => tryExpandSeats\(hit\.zoneId, wx, wy\)\);/);
  // 건설 시트 버튼도 같은 길을 탄다 (12-11 검수 5-1: 영업 중 한 번 탭에 골드가 나가던 문제). 구역 해금 버튼도 마찬가지
  assert.match(ui, /sb\.addEventListener\("click", \(\) => \{\s*if \(state\.dayPhase === "open"\) \{ spawnToast\("좌석 증설은 영업 준비 시간에 할 수 있어요", "warn"\); return; \}\s*confirmSeatExpand\(z\.id, [^\n]*\(\) => \{ if \(tryExpandSeats\(z\.id\)\) renderSheet\(\); \}\);/);
  assert.match(ui, /if \(state\.dayPhase === "open"\) \{ spawnToast\("구역 구매는 영업 준비 시간에 할 수 있어요", "warn"\); return; \}\s*confirmZoneBuy\(z\.id, /);
  assert.doesNotMatch(ui, /btn\.addEventListener\("click", \(\) => \{\s*if \(unlockZone\(state, z\.id\)\.ok\)/);
});

test("카운터와 매점·주방 설비 겹침 문구가 '매점·주방 설비와 겹침'으로 통일돼 있다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /counter:\s*"매점·주방 설비와 겹침"/);
  assert.match(ui, /fixture:\s*"매점·주방 설비와 겹침"/);
});

test("가구 옮기기 칩은 타이머 정리·시트/꾸미기 진입 닫기·벽시계(Date.now) 만료 확인을 모두 갖춘다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /let furnChipWallAt = 0;/);
  assert.match(ui, /function openSheet\(tabId\) \{\s*furnChipClose\?\.\(\);/);
  assert.match(ui, /function enterBuildMode\(itemId = null\) \{[\s\S]{0,120}furnChipClose\?\.\(\);/);
  assert.match(ui, /furnChipWallAt = Date\.now\(\);/);
  assert.match(ui, /if \(timer\) \{ clearTimeout\(timer\); timer = 0; \}/);
  assert.match(ui, /timer = setTimeout\(close, 10000\);/);
  assert.match(ui, /document\.addEventListener\("visibilitychange",[\s\S]{0,200}Date\.now\(\) - furnChipWallAt > 10000\) furnChipClose\?\.\(\)/);
  assert.match(ui, /if \(furnChip && Date\.now\(\) - furnChipWallAt > 10000\) furnChipClose\?\.\(\);/);
});

test("저장 데이터 완전 초기화(action: reset)는 일반 베타 사용자의 초대 세션과 쿠키만 지우고 1회용 코드 재사용과 관리자 세션은 막는다·유지한다", async () => {
  const origin = "https://pcbang.example.test";
  const password = "local-test-admin-password-do-not-use";
  const { sqlite, db } = makeDb();
  const env = { DB: db, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "5a".repeat(32) };

  const get = (path, cookie) => new Request(origin + path, { headers: cookie ? { Cookie: cookie } : {} });
  const getCsrf = async (path, cookie) => {
    const res = await gate(get(path, cookie), env);
    assert.equal(res.status, 200);
    const html = await res.text();
    const csrf = html.match(/name="csrf" value="([a-f0-9]{64})"/)?.[1];
    assert.ok(csrf);
    return { csrf, html };
  };
  const submit = (path, values, cookie, csrf) => new Request(origin + path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...(cookie ? { Cookie: cookie } : {}) },
    body: new URLSearchParams({ csrf, ...(path === "/auth/redeem" ? { agree: "yes" } : {}), ...values }).toString(),
  });
  const cookiePair = (res) => res.headers.get("Set-Cookie")?.split(";")[0];

  // 1) 관리자 로그인 후 1회용 초대코드 발급 및 일반 사용자 입장
  const loginForm = await getCsrf("/admin/login");
  const adminRes = await gate(submit("/auth/admin-login", { password }, null, loginForm.csrf), env);
  assert.equal(adminRes.headers.get("Location"), "/admin");
  const adminCookie = cookiePair(adminRes);

  const adminPanelForm = await getCsrf("/admin", adminCookie);
  const madeRes = await gate(submit("/auth/invite-create", { label: "뮤즈 베타", count: "1", days: "14", sheets: "1" }, adminCookie, adminPanelForm.csrf), env);
  const reveal = await getCsrf(madeRes.headers.get("Location"), adminCookie);
  const code = reveal.html.match(/value="([2-9A-HJKMNP-Z]{4}(?:-[2-9A-HJKMNP-Z]{4}){2})"/)?.[1];
  assert.ok(code);

  const inviteForm = await getCsrf("/invite");
  const redeemRes = await gate(submit("/auth/redeem", { code }, null, inviteForm.csrf), env);
  assert.equal(redeemRes.headers.get("Location"), "/");
  const userCookie = cookiePair(redeemRes);
  assert.match(userCookie, /^cafe_access=u_/);
  assert.equal(await gate(get("/", userCookie), env), null);

  // 2) 일반 저장은 초대 세션을 건드리지 않는다
  const member = randomUUID();
  const state = createCleanState();
  state.shopName = "테스트PC";
  const saveRes = await tycoonApi(new Request(origin + "/api/tycoon", {
    method: "POST",
    headers: { "content-type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      member,
      action: "save",
      shopName: state.shopName,
      ownerName: state.ownerName,
      avatar: state.avatar,
      level: state.level,
      gold: state.gold,
      hearts: state.hearts,
      day: state.day,
      season: "spring",
      reputation: 3.0,
      totalEarned: 0,
      stateJson: serializeSave(state),
      newShop: true,
    }),
  }), db, Date.now(), { onReset: (req) => clearUserInviteSession(db, req) });
  assert.equal(saveRes.status, 200);
  assert.equal(saveRes.headers.get("Set-Cookie"), null);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_saves").get().n, 1);

  // 3) 설정의 완전 초기화(action: "reset") 시 저장 + 일반 사용자 초대 세션이 함께 지워진다
  const resetReq = new Request(origin + "/api/tycoon", {
    method: "POST",
    headers: { "content-type": "application/json", Cookie: userCookie },
    body: JSON.stringify({ member, action: "reset" }),
  });
  const resetRes = await tycoonApi(resetReq, db, Date.now(), { onReset: (req) => clearUserInviteSession(db, req) });
  assert.equal(resetRes.status, 200);
  const resetJson = await resetRes.json();
  assert.equal(resetJson.ok, true);
  assert.equal(resetJson.inviteCleared, true);
  assert.match(resetRes.headers.get("Set-Cookie") || "", /^cafe_access=;.*Max-Age=0/);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_saves").get().n, 0);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM invite_sessions WHERE role = 'user'").get().n, 0);
  assert.equal(sqlite.prepare("SELECT uses FROM invite_codes").get().uses, 1);

  // 지워진 사용자 쿠키는 /invite로 쫓겨나고, 같은 1회용 코드는 다시 쓸 수 없다
  assert.equal((await gate(get("/", userCookie), env)).headers.get("Location"), "/invite");
  const retryForm = await getCsrf("/invite");
  assert.equal((await gate(submit("/auth/redeem", { code }, null, retryForm.csrf), env)).headers.get("Location"), "/invite?error=1");

  // 4) 관리자 세션으로 reset을 호출해도 관리자 세션은 절대 지우지 않는다
  const adminResetReq = new Request(origin + "/api/tycoon", {
    method: "POST",
    headers: { "content-type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({ member: randomUUID(), action: "reset" }),
  });
  const adminResetRes = await tycoonApi(adminResetReq, db, Date.now(), { onReset: (req) => clearUserInviteSession(db, req) });
  assert.equal(adminResetRes.status, 200);
  const adminResetJson = await adminResetRes.json();
  assert.equal(adminResetJson.inviteCleared, false);
  assert.equal(adminResetRes.headers.get("Set-Cookie"), null);
  assert.equal((await gate(get("/admin", adminCookie), env)).status, 200);

  // 5) 정식 공개(public) 모드 전환 시 게이트 없이 통과되고, route.ts에 clearUserInviteSession이 연결돼 있다
  sqlite.prepare("UPDATE invite_settings SET value = 'public' WHERE key = 'site_access'").run();
  // DB 를 직접 바꿨으므로 기억해 둔 접속 모드(15초)를 비운다 (관리자 화면 전환은 스스로 비운다)
  invalidateGateCache(db);
  assert.equal(await gate(get("/"), env), null);
  const routeTs = read("app/api/tycoon/route.ts");
  assert.match(routeTs, /clearUserInviteSession/);
  assert.match(routeTs, /onReset:\s*\(\)\s*=>\s*clearUserInviteSession\(env\.DB,\s*request\)/);
});
