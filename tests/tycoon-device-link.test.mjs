// 기기 연결 코드(폰·PC 이어하기): 서버 저장 불러오기, 오래된 저장 거절, 1회용 코드. 설계: docs/device-link-plan.md
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { tycoonApi, memberHash, normalizeLinkCode, generateLinkCode, LINK, LINK_ALPHABET } from "../lib/cafe-tycoon.mjs";
import { parseCloudSave, cloudDecision, cleanLinkCode, formatLinkCode, formatRemain, CLOUD_STATE_LIMIT } from "../public/tycoon-cloud.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { serializeSave } from "../public/tycoon-save.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

/** D1 흉내: 이 기능이 쓰는 SQL 만 처리한다 */
function makeDb() {
  const saves = new Map();
  const links = new Map();
  const attempts = new Map();
  const rateLimits = new Map();
  return {
    saves, links, attempts, rateLimits,
    async batch(stmts) { return Promise.all(stmts.map((s) => s.run())); },
    prepare(sql) {
      return {
        bind(...v) {
          return {
            async run() {
              if (/INSERT INTO cafe_tycoon_saves/i.test(sql)) {
                saves.set(v[0], {
                  member_id: v[0], shop_name: v[1], owner_name: v[2], avatar: v[3], level: v[4], gold: v[5],
                  hearts: v[6], day: v[7], season: v[8], reputation: v[9], total_earned: v[10], state_json: v[11],
                  updated_at: v[12], save_version: v[13] ?? 3, equipped_title: v[14] ?? "",
                });
              } else if (/DELETE FROM cafe_tycoon_saves/i.test(sql)) {
                saves.delete(v[0]);
              } else if (/DELETE FROM cafe_device_links/i.test(sql)) {
                for (const [k, row] of links) if (row.member_id === v[0] || row.expires_at < v[1]) links.delete(k);
              } else if (/INSERT INTO cafe_device_links/i.test(sql)) {
                links.set(v[0], { code_hash: v[0], member_id: v[1], sealed_member: v[2], created_at: v[3], expires_at: v[4], used_at: null });
              } else if (/UPDATE cafe_device_links/i.test(sql)) {
                const row = links.get(v[1]);
                if (row && row.used_at == null && row.expires_at > v[2]) { row.used_at = v[0]; return { meta: { changes: 1 } }; }
                return { meta: { changes: 0 } };
              } else if (/DELETE FROM cafe_device_link_attempts/i.test(sql)) {
                for (const [k, row] of attempts) if (row.reset_at < v[0]) attempts.delete(k);
              } else if (/UPDATE cafe_device_link_attempts SET count = count - 1/i.test(sql)) {
                // 맞는 코드였을 때 먼저 센 시도를 되돌린다
                const row = attempts.get(v[0]);
                if (row && row.count > 0) row.count -= 1;
              } else if (/DELETE FROM cafe_tycoon_rate_limits/i.test(sql)) {
                for (const [k, row] of rateLimits) if (row.reset_at < v[0]) rateLimits.delete(k);
              } else if (/INSERT INTO cafe_tycoon_rate_limits/i.test(sql)) {
                const [id, until, now] = v;
                const row = rateLimits.get(id);
                if (!row || row.reset_at < now) rateLimits.set(id, { count: 1, reset_at: until });
                else row.count += 1;
              }
              return { meta: { changes: 1 } };
            },
            async first() {
              // 틀린 입력 제한은 「먼저 세고 돌려받는다」(INSERT … RETURNING count)
              if (/INSERT INTO cafe_device_link_attempts/i.test(sql)) {
                const [id, until, now] = v;
                const row = attempts.get(id);
                if (!row || row.reset_at < now) attempts.set(id, { count: 1, reset_at: until });
                else row.count += 1;
                return { count: attempts.get(id).count };
              }
              if (/FROM cafe_tycoon_rate_limits/i.test(sql)) return rateLimits.get(v[0]) || null;
              if (/FROM cafe_tycoon_meta/i.test(sql)) return null;
              if (/FROM cafe_device_link_attempts/i.test(sql)) return attempts.get(v[0]) || null;
              if (/FROM cafe_device_links/i.test(sql)) return links.get(v[0]) || null;
              return saves.get(v[0]) || null;
            },
            async all() {
              if (/FROM cafe_tycoon_saves/i.test(sql)) {
                return { results: [...saves.values()].filter((r) => (r.save_version ?? 3) >= 3) };
              }
              return { results: [] };
            },
          };
        },
      };
    },
  };
}

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const SECRET = "ab".repeat(32);

async function post(db, body, now, { ip = "1.1.1.1", secret = SECRET } = {}) {
  const req = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify(body),
  });
  const res = await tycoonApi(req, db, now, { linkSecret: secret });
  return { status: res.status, body: await res.json() };
}

function shopState(name, gold = 300) {
  const s = createCleanState({ shopName: name, ownerName: "사장" });
  s.gold = gold;
  return s;
}
const savePayload = (member, state, extra = {}) => ({
  member, action: "save", shopName: state.shopName, ownerName: state.ownerName, level: state.level, gold: state.gold,
  day: state.day, totalEarned: 0, stateJson: serializeSave(state), ...extra,
});

test("the device id never travels in the address: GET ignores ?member= and load is a POST", async () => {
  const db = makeDb();
  await post(db, savePayload(A, shopState("가 PC방", 777)), 1000);

  const get = await tycoonApi(new Request(`https://motoongpc.com/api/tycoon?member=${A}`), db, 1001);
  const getBody = await get.json();
  assert.equal(getBody.ok, true);
  assert.equal("save" in getBody, false, "GET no longer returns a save");
  assert.ok(Array.isArray(getBody.rankings));

  const load = await post(db, { member: A, action: "load" }, 1002);
  assert.equal(load.body.save.gold, 777);
  assert.equal(load.body.save.updated_at, 1000);
  assert.equal(parseCloudSave(load.body.save).shopName, "가 PC방");

  const ui = read("public/tycoon-v2.js");
  assert.doesNotMatch(ui, /api\/tycoon\?/, "client builds no query string for /api/tycoon");
  assert.doesNotMatch(ui, /[?&]member=/, "client never puts the member id in a URL");
});

test("link code: create → use hands device B the same shop and the original device id, once", async () => {
  const db = makeDb();
  await post(db, savePayload(A, shopState("가 PC방", 1234)), 1000);
  await post(db, savePayload(B, shopState("나 PC방", 50)), 1000);

  const made = await post(db, { member: A, action: "link-create" }, 2000);
  assert.equal(made.status, 200);
  assert.match(made.body.code, new RegExp(`^[${LINK_ALPHABET}]{6}$`));
  assert.equal(made.body.expiresAt, 2000 + LINK.lifeMs);

  // 서버에는 기기 ID도 코드도 원문으로 남지 않는다
  const stored = JSON.stringify([...db.links.values()]);
  assert.equal(stored.includes(A), false);
  assert.equal(stored.includes(made.body.code), false);

  // 소문자·하이픈·공백을 섞어 입력해도 된다
  const typed = ` ${made.body.code.slice(0, 3).toLowerCase()}-${made.body.code.slice(3)} `;
  const used = await post(db, { member: B, action: "link-use", code: typed, dropOld: true }, 3000, { ip: "2.2.2.2" });
  assert.equal(used.status, 200);
  assert.equal(used.body.member, A);
  assert.equal(parseCloudSave(used.body.save).gold, 1234);
  assert.equal(db.saves.has(await memberHash(B)), false, "device B's old shop no longer lingers in the rankings");
  assert.equal(db.saves.has(await memberHash(A)), true);

  const again = await post(db, { member: C, action: "link-use", code: made.body.code }, 3001, { ip: "3.3.3.3" });
  assert.equal(again.status, 400);
  assert.equal(again.body.error, "code", "a code works once");
});

test("link code: expires after 10 minutes, a new code replaces the old one, and it needs a saved shop", async () => {
  const db = makeDb();
  const none = await post(db, { member: A, action: "link-create" }, 500);
  assert.equal(none.body.error, "nosave");

  await post(db, savePayload(A, shopState("가 PC방")), 1000);
  const first = await post(db, { member: A, action: "link-create" }, 2000);
  const late = await post(db, { member: B, action: "link-use", code: first.body.code }, 2000 + LINK.lifeMs + 1, { ip: "2.2.2.2" });
  assert.equal(late.body.error, "code", "expired");

  const second = await post(db, { member: A, action: "link-create" }, 5000);
  const third = await post(db, { member: A, action: "link-create" }, 6000);
  assert.equal(db.links.size, 1, "only the newest code of a member is kept");
  const old = await post(db, { member: B, action: "link-use", code: second.body.code }, 6500, { ip: "4.4.4.4" });
  assert.equal(old.body.error, "code", "the replaced code is dead");
  const ok = await post(db, { member: B, action: "link-use", code: third.body.code }, 6600, { ip: "4.4.4.4" });
  assert.equal(ok.body.member, A);

  // 다른 서버 시크릿으로는 풀리지 않는다
  const fourth = await post(db, { member: A, action: "link-create" }, 7000);
  const wrongKey = await post(db, { member: B, action: "link-use", code: fourth.body.code }, 7100, { ip: "5.5.5.5", secret: "cd".repeat(32) });
  assert.equal(wrongKey.body.error, "code");
});

test("link code: guessing is cut off after 10 misses per address for 15 minutes", async () => {
  const db = makeDb();
  await post(db, savePayload(A, shopState("가 PC방")), 1000);
  const made = await post(db, { member: A, action: "link-create" }, 2000);
  const wrong = made.body.code === "222222" ? "333333" : "222222";

  for (let i = 0; i < LINK.maxFails; i++) {
    const miss = await post(db, { member: B, action: "link-use", code: wrong }, 3000 + i, { ip: "9.9.9.9" });
    assert.equal(miss.status, 400);
  }
  const blocked = await post(db, { member: B, action: "link-use", code: made.body.code }, 4000, { ip: "9.9.9.9" });
  assert.equal(blocked.status, 429, "even the right code is refused while blocked");
  assert.equal(blocked.body.error, "blocked");

  const other = await post(db, { member: B, action: "link-use", code: made.body.code }, 4001, { ip: "8.8.8.8" });
  assert.equal(other.body.member, A, "another address is unaffected and the code was not burned by the blocked try");

  const fresh = await post(db, { member: A, action: "link-create" }, 4100);
  const after = await post(db, { member: B, action: "link-use", code: fresh.body.code }, 3000 + LINK.failWindowMs + 5000, { ip: "9.9.9.9" });
  assert.equal(after.body.error, "code", "the block lifts after the window (this code has expired by then)");
  assert.equal(after.status, 400);
});

test("stale save: a device that has not seen the other device's progress cannot overwrite it", async () => {
  const db = makeDb();
  const first = await post(db, savePayload(A, shopState("가 PC방", 100)), 1000);
  assert.equal(first.body.saved.updatedAt, 1000);

  // 폰이 같은 가게를 더 진행해서 저장
  const phone = await post(db, savePayload(A, shopState("가 PC방", 900), { baseAt: 1000 }), 2000);
  assert.equal(phone.body.saved.updatedAt, 2000);

  // PC는 아직 1000 시점만 알고 있다 → 거절
  const pc = await post(db, savePayload(A, shopState("가 PC방", 150), { baseAt: 1000 }), 3000);
  assert.equal(pc.status, 409);
  assert.equal(pc.body.error, "stale");
  assert.equal(pc.body.updatedAt, 2000);
  assert.equal(db.saves.get(await memberHash(A)).gold, 900, "the phone's progress is intact");

  const peek = await post(db, { member: A, action: "peek" }, 3001);
  assert.equal(peek.body.updatedAt, 2000);

  // 사용자가 「이 기기 걸로 계속」을 고르면 덮어쓴다
  const forced = await post(db, savePayload(A, shopState("가 PC방", 150), { baseAt: 1000, force: true }), 4000);
  assert.equal(forced.body.saved.updatedAt, 4000);
  assert.equal(db.saves.get(await memberHash(A)).gold, 150);

  // baseAt 을 모르는 예전 클라이언트는 지금처럼 그대로 저장된다
  const legacy = await post(db, savePayload(A, shopState("가 PC방", 160)), 5000);
  assert.equal(legacy.body.ok, true);
});

test("an oversized or broken save never wipes a good server save, and a wiped one never replaces the local shop", async () => {
  const db = makeDb();
  await post(db, savePayload(A, shopState("가 PC방", 640)), 1000);
  const key = await memberHash(A);

  const huge = await post(db, { ...savePayload(A, shopState("가 PC방", 1)), stateJson: JSON.stringify({ pad: "x".repeat(CLOUD_STATE_LIMIT) }) }, 2000);
  assert.equal(huge.status, 400);
  assert.equal(huge.body.error, "state");
  assert.equal(parseCloudSave(db.saves.get(key)).gold, 640);

  const broken = await post(db, { ...savePayload(A, shopState("가 PC방", 1)), stateJson: "{not json" }, 2001);
  assert.equal(broken.status, 400);
  assert.equal(parseCloudSave(db.saves.get(key)).gold, 640);

  // 예전에 "{}" 로 덮였던 행: 불러오지도, 코드로 넘기지도 않는다
  db.saves.get(key).state_json = "{}";
  assert.equal(parseCloudSave(db.saves.get(key)), null);
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save: db.saves.get(key) }), "none");
  assert.equal(cloudDecision({ hasLocal: true, cloudAt: 1, save: db.saves.get(key) }), "none");
  const made = await post(db, { member: A, action: "link-create" }, 3000);
  assert.equal(made.body.error, "nosave");
  // 그리고 멀쩡한 저장을 올리면 다시 살아난다
  const heal = await post(db, savePayload(A, shopState("가 PC방", 700)), 4000);
  assert.equal(heal.body.ok, true);

  assert.equal(parseCloudSave(null), null);
  assert.equal(parseCloudSave({ state_json: JSON.stringify({ version: 99 }) }), null, "unknown version");
});

test("cloudDecision: adopt only on an empty device, never overwrite silently", () => {
  const save = { state_json: serializeSave(shopState("가 PC방")), updated_at: 5000 };
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save }), "adopt");
  assert.equal(cloudDecision({ hasLocal: true, cloudAt: null, save }), "mark");
  assert.equal(cloudDecision({ hasLocal: true, cloudAt: 5000, save }), "none");
  assert.equal(cloudDecision({ hasLocal: true, cloudAt: 4000, save }), "newer");
  assert.equal(cloudDecision({ hasLocal: true, cloudAt: 6000, save }), "none");
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save: null }), "none");
});

test("code helpers: unbiased alphabet without look-alikes, forgiving input, readable display", () => {
  assert.equal(LINK_ALPHABET.length, 31);
  assert.doesNotMatch(LINK_ALPHABET, /[01OIL]/);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const code = generateLinkCode();
    assert.equal(normalizeLinkCode(code), code);
    for (const ch of code) seen.add(ch);
  }
  assert.equal(seen.size, 31, "every character shows up");
  assert.equal(normalizeLinkCode("k7q-4mz"), "K7Q4MZ");
  assert.equal(normalizeLinkCode("K7Q4M"), "", "too short");
  assert.equal(normalizeLinkCode("K7Q4M0"), "", "0 is not in the alphabet");
  assert.equal(normalizeLinkCode(123456), "");
  assert.equal(cleanLinkCode(" k7q 4mz99"), "K7Q4MZ");
  assert.equal(formatLinkCode("k7q4mz"), "K7Q-4MZ");
  assert.equal(formatLinkCode("k7"), "K7");
  assert.equal(formatRemain(9 * 60_000 + 4200), "9:05");
  assert.equal(formatRemain(-5), "0:00");
});

test("UI wiring: settings section, onboarding entry, overwrite confirm, frozen save while switching shops", () => {
  const ui = read("public/tycoon-v2.js");
  const html = read("app/cafe.html");
  const css = read("public/tycoon-v2.css");
  assert.match(ui, /renderLinkSection\(\)/);
  assert.match(ui, /action: "link-create"/);
  assert.match(ui, /action: "link-use", code, dropOld/);
  assert.match(ui, /사라지고 코드의 가게로 바뀌어요/, "overwrite is confirmed before the code is spent");
  assert.match(ui, /CLOUD_AT_KEY, OWN_SIGS_KEY, PRELINK_KEY/, "full reset clears the link bookkeeping too");
  assert.match(ui, /if \(TEST_SERVER_NO_SAVE \|\| localSaveFrozen\) return;/, "the old shop cannot be re-saved during the reload");
  assert.match(ui, /localStorage\.setItem\(PRELINK_KEY, prev\)/, "the replaced shop is backed up once");
  assert.match(ui, /visibilitychange[\s\S]{0,120}peekCloud/);
  assert.match(ui, /payload\.stateJson\.length > CLOUD_STATE_LIMIT/);
  for (const id of ["tv2-ob-link", "tv2-ob-link-box", "tv2-ob-link-code", "tv2-ob-link-go", "tv2-ob-link-msg"]) {
    assert.ok(html.includes(`id="${id}"`), `${id} exists in cafe.html`);
    assert.ok(ui.includes(`"${id}"`), `${id} is wired in tycoon-v2.js`);
  }
  for (const cls of [".tv2-link-code-text", ".tv2-link-row", ".tv2-cloud-chip", ".tv2-ob-link-box"]) {
    assert.ok(css.includes(cls), `${cls} is styled`);
  }
});
