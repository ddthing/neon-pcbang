// 구역 청소 (빗자루 ×N 말풍선): 한 번 누르면 그 구역을 끝까지 치우고, 준비·마감 중에도 동작하며,
// 새 주문이 와도 사장님 작업이 멋대로 바뀌지 않는다. 직접 다른 지시를 하면 그때 풀린다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ZONES, createCleanState, activeZoneSeats, stepSimulation, assignZoneClean, assignBossTask,
} from "../public/tycoon-engine.mjs";

const zone = (id) => ZONES.find((z) => z.id === id);

function setup(phase = "open") {
  const s = createCleanState();
  s.unlockedZones = ["starter", "guild"];
  s.dayPhase = phase;
  s.speed = phase === "open" ? 1 : 0;
  s.econ.openDay = 1;
  s.spawnCooldown = 1e9; // 새 손님 없음
  const guild = activeZoneSeats(s, zone("guild"));
  const starter = activeZoneSeats(s, zone("starter"));
  const dirty = (seat) => { s.seatStates[seat.id] = { ...(s.seatStates[seat.id] || {}), dirty: true, occupantId: null, need: null }; };
  guild.slice(0, 3).forEach(dirty);
  dirty(starter[0]); // 옆 구역 1자리
  return { s, guild, starter };
}

const run = (s, steps, hook) => {
  let now = 0;
  for (let i = 0; i < steps; i++) {
    now += 100;
    hook?.(i);
    stepSimulation(s, 0.1, now);
    if (!s.boss.task && !s.boss.path?.length && !hook) break;
  }
};
const dirtyCount = (s, seats) => seats.filter((st) => s.seatStates[st.id]?.dirty).length;

for (const phase of ["open", "prep", "closing"]) {
  test(`zone clean (${phase}): one tap cleans the whole zone 3→0 and leaves the other zone alone`, () => {
    const { s, guild, starter } = setup(phase);
    const cleaned0 = s.ledger.cleaned || 0;
    assert.ok(assignZoneClean(s, "guild").ok);
    assert.equal(s.boss.task.zoneId, "guild");
    const seen = [];
    run(s, 400, () => { if (s.boss.task) seen.push(dirtyCount(s, guild)); });
    assert.equal(dirtyCount(s, guild), 0, "guild fully cleaned");
    assert.equal(dirtyCount(s, starter), 1, "the other zone is untouched");
    assert.equal(s.boss.task, null, "task ends when nothing is left");
    assert.deepEqual([...new Set(seen)], [3, 2, 1], "counts down 3 → 2 → 1");
    assert.equal((s.ledger.cleaned || 0) - cleaned0, 3, "exactly one reward per seat");
  });
}

test("zone clean skips seats a staff member cleaned or a guest sat in, without double rewards", () => {
  const { s, guild } = setup("open");
  const cleaned0 = s.ledger.cleaned || 0;
  assignZoneClean(s, "guild");
  const first = s.boss.task.seatId;
  const others = guild.slice(0, 3).map((x) => x.id).filter((id) => id !== first);
  s.seatStates[others[0]].dirty = false; // 직원이 먼저 치움
  Object.assign(s.seatStates[others[1]], { occupantId: "c-guest" }); // 손님이 앉음
  run(s, 400);
  assert.equal(s.seatStates[first].dirty, false);
  assert.equal(s.boss.task, null);
  assert.equal((s.ledger.cleaned || 0) - cleaned0, 1, "only the seat the boss actually cleaned pays");
});

test("a new order mid-walk does not hijack the clean; an explicit order command does, and cleaning does not resume", () => {
  const { s, guild, starter } = setup("open");
  assignZoneClean(s, "guild");
  const kinds = new Set();
  run(s, 400, (i) => {
    if (i === 3) Object.assign(s.seatStates[starter[1].id] ||= {}, { occupantId: "c-x", need: "order", recipeId: "cup_ramen" });
    if (s.boss.task) kinds.add(s.boss.task.kind);
  });
  assert.deepEqual([...kinds], ["clean"], "only cleaning while the order waits");
  assert.equal(dirtyCount(s, guild), 0);

  const b = setup("open");
  assignZoneClean(b.s, "guild");
  run(b.s, 3);
  Object.assign(b.s.seatStates[b.starter[1].id] ||= {}, { occupantId: "c-y", need: "order", recipeId: "cup_ramen" });
  assert.ok(assignBossTask(b.s, { kind: "cook_order", seatId: b.starter[1].id }).ok, "player taps the order");
  assert.equal(b.s.boss.task.kind, "cook_order");
  assert.equal(b.s.boss.task.zoneId, undefined, "zone clean released");
  run(b.s, 400);
  assert.ok(dirtyCount(b.s, b.guild) > 0, "cleaning is not resumed on its own");
});

test("UI: the broom bubble starts a zone clean in the engine", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /hit\?\.kind === "zone-clean"\) \{\s*\/\/[^\n]*\n\s*const act = assignZoneClean\(state, hit\.zoneId\);\s*if \(act\.ok\)[^\n]*\n\s*else if \(act\.reason === "staff" \|\| hit\.staff\) staffBusyNotice/);
});

test("UI: clicking a staff-claimed bubble or busy staff name always shows the busy toast (뮤즈 재검수 12-07)", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const r3 = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  // 말풍선 클릭 정보에 맡은 알바를 싣는다
  assert.match(r3, /const busy = bb\.muted && bb\.staff \? \{ staff: bb\.staff \} : null;/);
  assert.match(r3, /kind: "zone-clean", zoneId: bb\.zoneId, \.\.\.busy/);
  // 일하러 가는 알바 이름표도 눌린다
  assert.match(r3, /kind: "staff-busy", staff: stf\.type/);
  assert.match(ui, /hit\?\.kind === "staff-busy"\) \{\s*staffBusyNotice\(hit\.staff, null\)/);
  // 자리 위 글씨만이 아니라 토스트도 항상 띄운다
  const fn = ui.slice(ui.indexOf("function staffBusyNotice"), ui.indexOf("function bossTaskOrNotice"));
  assert.match(fn, /spawnToast\(`\$\{text\} · 사장님은 다른 일을 보셔도 돼요`/);
  assert.doesNotMatch(fn, /else spawnToast/);
});

test("muted (staff-handled) seat bubble always answers with the busy toast before trying a boss task", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const seatTask = src.slice(src.indexOf('if (hit?.kind === "seat-task")'));
  assert.ok(seatTask.indexOf("if (hit.staff) { staffBusyNotice(hit.staff, hit.seatId); return; }") < seatTask.indexOf("triggerOrderFlow(hit.seatId)"));
  assert.match(src, /const res = bossTaskOrNotice\(\{ kind: "cook_order", seatId \}\);/);
});
