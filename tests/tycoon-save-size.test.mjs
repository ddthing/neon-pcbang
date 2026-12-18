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
  assert.ok(STATE_JSON_LIMIT >= 4 * 105_000, "가구를 꽉 채운 가게 4곳 (3, 4호점, 12-18)");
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
  // 가구를 빈칸 없이 채운 가게 크기(약 105KB)도 받는다 (12-14)
  const full = await save(db, 15_000, 110_000, t + 1_800_000);
  assert.equal(full.status, 200, JSON.stringify(full.body));
  assert.equal(full.body.saved.totalEarned, 15_000);
});

test("한도를 넘는 저장은 여전히 멀쩡한 서버 저장을 덮어쓰지 않는다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 10, 3);
  await save(db, 1000, 5_000, t);
  const huge = await save(db, 2000, STATE_JSON_LIMIT + 500, t + 600_000);
  assert.equal(huge.status, 400);
  assert.equal(sanitizeStateJson("x".repeat(STATE_JSON_LIMIT + 1)), "{}");
});

// ── 저장 응답을 못 받은 뒤 (통신 끊김·저장 중 탭 닫기) ─────────────────────────────
const { saveSig, isOwnSave } = await import("../public/tycoon-save-sig.mjs");
async function rawSave(db, state, extra, now) {
  const req = new Request("https://motoongpc.com/api/tycoon", { method: "POST", headers: { "CF-Connecting-IP": "10.0.0.9" }, body: JSON.stringify({
    member: A, action: "save", seenResetAt: 9e15, shopName: "가게", ownerName: "사장님", avatar: "000000", level: 9, day: state.day, totalEarned: state.totalEarned,
    stateJson: JSON.stringify(state), ...extra,
  }) });
  const res = await tycoonApi(req, db, now);
  return { status: res.status, body: await res.json() };
}

test("지문: 같은 내용이면 같고, 한 글자만 달라도 다르다", () => {
  assert.equal(saveSig('{"a":1}'), saveSig('{"a":1}'));
  assert.notEqual(saveSig('{"a":1}'), saveSig('{"a":2}'));
  assert.equal(saveSig(""), "");
  assert.equal(isOwnSave('{"a":1}', [saveSig('{"a":1}')]), true);
  assert.equal(isOwnSave('{"a":1}', []), false);
  assert.equal(isOwnSave('{"a":1}', "x"), false);
});

test("응답을 못 받은 내 저장 뒤에도 다음 저장이 들어간다 (예전엔 「다른 기기」로 계속 거절)", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 10, 3);
  const s1 = { version: 3, day: 5, level: 9, totalEarned: 5000 };
  const s2 = { version: 3, day: 6, level: 9, totalEarned: 6000 };
  const s3 = { version: 3, day: 7, level: 9, totalEarned: 7000 };
  const first = await rawSave(db, s1, { ownSigs: [saveSig(JSON.stringify(s1))] }, t);
  const baseAt = first.body.saved.updatedAt;
  // 두 번째 저장: 서버에는 들어갔지만 기기는 응답을 못 받아 baseAt 이 그대로다
  await rawSave(db, s2, { baseAt, ownSigs: [saveSig(JSON.stringify(s2)), saveSig(JSON.stringify(s1))] }, t + 300_000);
  const third = await rawSave(db, s3, { baseAt, ownSigs: [saveSig(JSON.stringify(s3)), saveSig(JSON.stringify(s2)), saveSig(JSON.stringify(s1))] }, t + 600_000);
  assert.equal(third.status, 200, JSON.stringify(third.body));
  assert.equal(third.body.saved.totalEarned, 7000);
});

test("정말 다른 기기가 저장했으면 여전히 거절한다", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 10, 3);
  const s1 = { version: 3, day: 5, level: 9, totalEarned: 5000 };
  const other = { version: 3, day: 6, level: 9, totalEarned: 6400 };
  const mine = { version: 3, day: 6, level: 9, totalEarned: 6000 };
  const first = await rawSave(db, s1, { ownSigs: [saveSig(JSON.stringify(s1))] }, t);
  const baseAt = first.body.saved.updatedAt;
  await rawSave(db, other, { baseAt, ownSigs: [saveSig(JSON.stringify(other))] }, t + 300_000); // 다른 기기
  const stale = await rawSave(db, mine, { baseAt, ownSigs: [saveSig(JSON.stringify(mine)), saveSig(JSON.stringify(s1))] }, t + 600_000);
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, "stale");
  // 지문을 안 보내는 옛 화면도 예전처럼 거절
  const legacy = await rawSave(db, mine, { baseAt }, t + 700_000);
  assert.equal(legacy.status, 409);
});

test("기기: 보내기 직전에 지문을 적고, 새로 보이는 서버 저장이 내 것이면 조용히 맞춘다", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /const sig = action === "save" \? saveSig\(payload\.stateJson\) : "";\s*if \(action === "save"\) payload\.ownSigs = noteOwnSig\(sig\);[\s\S]{0,500}res = await fetch\("\.\/api\/tycoon"/);
  assert.match(ui, /isOwnSave\(save\?\.state_json, readOwnSigs\(\)\)\) \{\s*cloudAt = save\.updated_at;/);
});

test("알림은 상단 HUD 밑에 띄운다 (12-10 모바일에서 시계·속도 버튼을 덮던 문제)", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /function placeToastStack\(stack\)/);
  assert.match(ui, /\.tv2-topbar, #tv2-quests\.is-collapsed, #tv2-peak, #tv2-occasion/);
  assert.match(ui, /placeToastStack\(stack\);\s*const ms = toastMs\(text\);/);
});

test("같은 IP 저장 한도: 정상 유저 여러 명이 몰려도 안 걸리게", async () => {
  const { RATE_LIMITS } = await import("../lib/cafe-tycoon.mjs");
  assert.equal(RATE_LIMITS.writeMax, 120);
  assert.equal(RATE_LIMITS.newStoreMax, 30);
});

test("가구를 빈칸 없이 채운 가게도 서버 한도 안에 든다 (12-14: 가구 969개면 가구만 77KB라 예전 80KB 한도를 넘었다)", async () => {
  const eng = await import("../public/tycoon-engine.mjs");
  const { serializeSave } = await import("../public/tycoon-save.mjs");
  const st = eng.createCleanState({ dayPhase: "prep" });
  st.unlockedZones = eng.ZONES.map((z) => z.id);
  const small = eng.FURNITURE_CATALOG.filter((f) => (f.w || 1) * (f.h || 1) === 1);
  for (let ty = 0; ty < eng.WORLD_H; ty++) for (let tx = 0; tx < eng.WORLD_W; tx++) {
    for (const f of small) { st.gold = 1e8; if (eng.placeFurniture(st, f.id, tx, ty, { rot: 0 }).ok) break; }
  }
  const raw = serializeSave(st);
  assert.ok(st.placedFurniture.length > 500, `가구 ${st.placedFurniture.length}개`);
  // e스포츠·휴일 사진 등 다른 기록을 꽉 채워도 30KB 안쪽이다. 그만큼 남겨 둔다
  assert.ok(raw.length + 40_000 < STATE_JSON_LIMIT, `${raw.length}자`);
});

test("2호점 저장은 2호점을 아는 기기만 덮어쓴다 (옛 버전 기기는 force 여도 409 update)", async () => {
  const db = makeDb();
  const t = Date.UTC(2026, 11, 14, 3);
  const withBranch = { version: 3, day: 20, totalEarned: 5000, branches: [{ id: "b2", openedDay: 18, shop: { totalEarned: 800 } }] };
  // 새 기기: 2호점 저장을 올린다
  const first = await rawSave(db, withBranch, { caps: ["branches"], newShop: true, totalEarned: 5800 }, t);
  assert.equal(first.status, 200);
  assert.equal(first.body.saved.totalEarned, 5800, "랭킹은 두 가게 합");
  // 옛 기기: 2호점이 없는 저장으로 덮으려 하면 거절 (force 여도)
  const old = await rawSave(db, { version: 3, day: 21, totalEarned: 5100 }, { force: true, ownSigs: [] }, t + 600_000);
  assert.equal(old.status, 409);
  assert.equal(old.body.error, "update");
  // 옛 기기가 2호점 저장을 그대로 들고 와도 거절 (한 가게 매출만 보내 랭킹이 새 매장으로 보이는 것을 막음)
  const oldKeep = await rawSave(db, { ...withBranch, day: 21 }, { force: true }, t + 700_000);
  assert.equal(oldKeep.body.error, "update");
  // 새 기기는 2호점을 닫은 저장(branches 빈 목록)도 올릴 수 있다
  const closed = await rawSave(db, { version: 3, day: 21, totalEarned: 5200, branches: [] }, { caps: ["branches"], force: true }, t + 800_000);
  assert.equal(closed.status, 200);
  // 2호점이 없는 가게는 옛 기기도 지금처럼 저장된다
  const plain = await rawSave(db, { version: 3, day: 22, totalEarned: 5300 }, { force: true }, t + 900_000);
  assert.equal(plain.status, 200);
});

test("2호점 하나를 닫은 저장도 옛 기기 저장을 막는다 (검수 1)", async () => {
  const { hasBranches } = await import("../lib/cafe-tycoon.mjs");
  assert.equal(hasBranches('{"branches":[],"activeBranch":"b2","meta":{"closedEarned":5000}}'), true);
  assert.equal(hasBranches('{"meta":{"closedEarned":120}}'), true);
  assert.equal(hasBranches('{"meta":{"closedEarned":0},"shopName":"\\"activeBranch\\":\\""}'), false);
  assert.equal(hasBranches('{"day":3,"gold":100}'), false);
});
