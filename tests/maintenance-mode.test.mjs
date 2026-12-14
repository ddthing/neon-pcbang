// 서버 점검 모드 (12-11 노션): 관리자 예약 → 예고 → 점검 중 입장·API 차단(관리자 통과) → 끝내기 → 정상
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { gate } from "../lib/invite-gate.ts";
import {
  parseMaintenance, maintenancePhase, maintenanceFromForm, parseKstLocal, formatKst, cleanMessage,
  writeMaintenance, readMaintenance, invalidateMaintenance, maintenanceStatus,
} from "../lib/maintenance.mjs";

const origin = "https://pcbang.example.test";
const password = "local-test-admin-password-do-not-use";
const sqlite = new DatabaseSync(":memory:");
for (const f of ["0002_invitation_access", "0003_invite_form_tokens", "0004_invite_code_vault", "0022_legal_consents"]) {
  sqlite.exec(readFileSync(new URL(`../drizzle/${f}.sql`, import.meta.url), "utf8"));
}
sqlite.exec("UPDATE invite_settings SET value = 'public' WHERE key = 'site_access'");
const db = {
  prepare(sql) {
    const st = sqlite.prepare(sql);
    const bound = (...v) => ({
      async first() { return st.get(...v) ?? null; },
      async all() { return { results: st.all(...v) }; },
      async run() { const i = st.run(...v); return { success: true, meta: { changes: Number(i.changes) } }; },
    });
    return { ...bound(), bind: (...v) => bound(...v) };
  },
  async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; },
};
const env = { DB: db, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "7d".repeat(32) };
const get = (path, cookie) => new Request(origin + path, { headers: cookie ? { Cookie: cookie } : {} });
let csrf = "";
async function form(path, cookie) {
  const res = await gate(get(path, cookie), env);
  const html = await res.text();
  csrf = (html.match(/name="csrf" value="([a-f0-9]{64})"/) || [])[1] || "";
  return html;
}
const post = (path, values, cookie) => new Request(origin + path, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded", ...(cookie ? { Cookie: cookie } : {}) },
  body: new URLSearchParams({ csrf, ...values }).toString(),
});

test("점검 값 읽기·쓰기·단계 판정·한국 시간", () => {
  assert.equal(parseMaintenance(""), null);
  assert.equal(parseMaintenance("{bad"), null);
  assert.equal(parseMaintenance('{"startAt":0}'), null);
  const m = parseMaintenance('{"startAt":1000,"endAt":500,"message":"<b>hi</b>"}');
  assert.equal(m.endAt, null, "종료가 시작보다 이르면 버린다");
  assert.equal(m.message, "b hi /b", "꺾쇠는 지운다");
  assert.equal(maintenancePhase(null, 5), "off");
  assert.equal(maintenancePhase(m, 999), "notice");
  assert.equal(maintenancePhase(m, 1000), "on");
  assert.equal(cleanMessage("   "), cleanMessage(""));
  const kst = parseKstLocal("2026-12-18T03:00");
  assert.equal(kst, Date.UTC(2026, 11, 17, 18, 0));
  assert.equal(formatKst(kst), "12월 18일 03:00");
  assert.equal(parseKstLocal("2026-12-18 03:00"), null);
  const now = Date.UTC(2026, 11, 17, 17, 0);
  const f = maintenanceFromForm(new URLSearchParams({ startIn: "10", endAt: "2026-12-18T03:00", message: "점검" }), now);
  assert.deepEqual(f, { startAt: now + 600_000, endAt: kst, message: "점검" });
  assert.equal(maintenanceFromForm(new URLSearchParams({ startIn: "999" }), now), null);
  assert.equal(maintenanceFromForm(new URLSearchParams({ startIn: "x" }), now), null);
  assert.deepEqual(maintenanceStatus(null), { phase: "off" });
});

test("점검: 예고 중엔 입장 그대로 → 점검 중엔 첫 화면·API 차단(관리자 통과) → 끝내면 바로 정상", async () => {
  // 평소
  assert.equal(await gate(get("/"), env), null);
  assert.deepEqual(await (await gate(get("/api/status"), env)).json(), { phase: "off" });

  // 관리자 로그인 → 관리 화면에 「서버 점검」
  await form("/admin/login");
  const login = await gate(post("/auth/admin-login", { password }), env);
  const admin = login.headers.get("Set-Cookie").split(";")[0];
  const panel = await form("/admin?tab=server", admin);
  assert.match(panel, /<section id="maintenance"><h2>서버 점검<\/h2>/);
  assert.match(panel, /지금은 정상 운영 중이에요/);

  // 비관리자는 점검을 못 켠다
  assert.equal((await gate(post("/auth/maintenance", { action: "start", startIn: "0" }), env)).status, 403);

  // 10분 뒤 예약 = 예고
  await form("/admin?tab=server", admin);
  const r1 = await gate(post("/auth/maintenance", { action: "start", startIn: "10", endAt: "", message: "새 기능 넣는 중" }, admin), env);
  assert.equal(r1.headers.get("Location"), "/admin?tab=server#maintenance");
  const notice = await (await gate(get("/api/status"), env)).json();
  assert.equal(notice.phase, "notice");
  assert.equal(notice.message, "새 기능 넣는 중");
  assert.equal(await gate(get("/"), env), null, "예고 중엔 그대로 들어온다");
  assert.match(await form("/admin?tab=server", admin), /점검 예고 중/);

  // 지금 바로 = 점검 중
  const r2 = await gate(post("/auth/maintenance", { action: "start", startIn: "0", endAt: "2099-01-01T09:00", message: "새 기능 넣는 중" }, admin), env);
  assert.equal(r2.status, 303);
  const page = await gate(get("/"), env);
  assert.equal(page.status, 503);
  assert.equal(page.headers.get("Retry-After"), "60");
  const html = await page.text();
  assert.match(html, /지금은 점검 중이에요/);
  assert.match(html, /새 기능 넣는 중/);
  assert.match(html, /예상 종료 1월 1일 09:00/);
  assert.match(html, /http-equiv="refresh" content="60"/);
  const api = await gate(new Request(origin + "/api/tycoon", { method: "POST", body: "{}" }), env);
  assert.equal(api.status, 503);
  assert.equal((await api.json()).error, "maintenance", "저장은 통째로 거절 (반쯤 써진 저장 없음)");
  assert.equal((await (await gate(get("/api/status"), env)).json()).phase, "on");
  assert.equal(await gate(get("/app.js"), env), null, "게임 파일은 그대로 (캐시 깨짐 방지)");
  assert.equal(await gate(get("/terms"), env).then((r) => r.status), 200, "약관은 점검 중에도 열린다");
  assert.equal(await gate(get("/", admin), env), null, "관리자는 점검 중에도 들어가 확인할 수 있다");
  assert.match(await form("/admin?tab=server", admin), /<strong>점검 중<\/strong>/);

  // 끝내기
  const r3 = await gate(post("/auth/maintenance", { action: "end" }, admin), env);
  assert.equal(r3.headers.get("Location"), "/admin?tab=server#maintenance");
  assert.equal(await gate(get("/"), env), null, "끄면 바로 정상 입장");
  assert.deepEqual(await (await gate(get("/api/status"), env)).json(), { phase: "off" });
});

test("점검 값 저장 캐시: 쓰면 바로 반영, D1 읽기가 실패하면 직전 값 유지", async () => {
  await writeMaintenance(db, { startAt: 1, endAt: null, message: "a" });
  assert.equal((await readMaintenance(db)).message, "a");
  const broken = { prepare() { throw new Error("D1 down"); } };
  assert.equal(await readMaintenance(broken), null);
  await writeMaintenance(db, null);
  assert.equal(await readMaintenance(db), null);
  invalidateMaintenance(db);
});

test("게임: 1분마다 /api/status, 예고 띠·저장 한 번 더·점검 중 덮개 (움직임 없음)", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /fetch\("\/api\/status", \{ cache: "no-store"/);
  assert.match(src, /setInterval\(\(\) => \{ if \(!document\.hidden\) checkMaintenance\(\); \}, 60_000\)/);
  assert.match(src, /부터 서버 점검이 있어요/);
  assert.match(src, /syncCloud\("save"\);/);
  assert.doesNotMatch(src.slice(src.indexOf("function checkMaintenance")), /^\s*syncCloud\("save", \{ force: true \}\);\s*$/m);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  const block = css.slice(css.indexOf("서버 점검 안내 (12-11)"));
  assert.doesNotMatch(block, /animation|transition/);
});
