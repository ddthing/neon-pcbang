import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { lerpCamera, cameraFit, computeBlit } from "../public/tycoon-camera.mjs";
import {
  createCleanState, startBusinessDay, stepSimulation, completeDay,
  moveBossByVector, findNearestInteractable, assignBossMove,
  spawnCustomerAt, getSeatDef, ZONES,
} from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("Phase B: DESIGN_SYSTEM.md exists and codifies 2-font rule, full-bleed camera, and 3-stage loop", () => {
  assert.equal(existsSync(new URL("DESIGN_SYSTEM.md", root)), true);
  const doc = read("DESIGN_SYSTEM.md");
  assert.match(doc, /Mabiyet/);
  assert.match(doc, /Galmuri11/);
  assert.match(doc, /#3B2820/);
  assert.match(doc, /오픈 준비/);
  assert.match(doc, /Auto-Pause/);
  assert.match(doc, /WASD/);
});

test("Phase B: HUD removes speed controls & fit/fill camera toggle, adds 영업 시작 CTA, and widens shop name", () => {
  const html = read("app/cafe.html");
  assert.ok(!html.includes("data-tv2-speed"), "manual pause/speed buttons must be removed");
  assert.ok(!html.includes('id="tv2-cam-btn"'), "manual 전체/확대 toggle must be removed");
  assert.match(html, /id="tv2-open-shop-btn"/);

  const css = read("public/tycoon-v2.css");
  assert.ok(!css.includes("TtukttakGamja"), "no 3rd font TtukttakGamja");
  assert.ok(!css.includes("sans-serif"), "no sans-serif mixing");
  assert.match(css, /\.tv2-page-credits[\s\S]*Galmuri9/);
  assert.match(css, /\.tv2-shop-row strong[\s\S]*max-width:\s*220px/);

  // 간판 네이티브 12px Galmuri11 ('방' ㅏ 획 손실 방지)
  const renderer = read("public/tycoon-renderer.js");
  assert.match(renderer, /drawPixelTag\(c, shopName \|\| "길모퉁이 PC방", 400, 24, CREAM_HI, INK, 12, DISPLAY_FONT_FAMILY\)/);
});

test("Phase B: Lerp follow camera smoothly converges to boss position with zero letterbox margins", () => {
  let cx = 200, cy = 200;
  for (let i = 0; i < 45; i++) {
    const next = lerpCamera(cx, cy, 520, 440, 1 / 60, 8.5);
    assert.ok(next.x > cx && next.y > cy, "camera steps monotonically toward boss");
    cx = next.x;
    cy = next.y;
  }
  assert.ok(Math.abs(cx - 520) < 1 && Math.abs(cy - 440) < 1, "camera converges within ~0.75s");

  // 경계 극단 좌표에서도 레터박스 0px 보장
  const fit = cameraFit({ vw: 1280, vh: 800, dpr: 1, worldW: 800, worldH: 560 });
  const blitCorner = computeBlit({ worldW: 800, worldH: 560, deviceW: 1280, deviceH: 800, cx: 0, cy: 0, k: fit.defaultK });
  assert.equal(blitCorner.originX, 0);
  assert.equal(blitCorner.originY, 0);
  assert.ok(blitCorner.dx <= 0 && blitCorner.dx + blitCorner.dw >= 1280);
  assert.ok(blitCorner.dy <= 0 && blitCorner.dy + blitCorner.dh >= 800);
});

test("Phase B: 3-stage daily loop (prep -> open -> closing -> next day prep)", () => {
  const s = createCleanState({ dayPhase: "prep" });
  assert.equal(s.dayPhase, "prep");
  const startMin = s.minutes;

  // 준비 단계에서는 시계가 멈춰 있고 손님이 스폰되지 않지만, 사장님 이동은 가능
  assignBossMove(s, 400, 350);
  const startY = s.boss.y;
  for (let i = 0; i < 20; i++) stepSimulation(s, 0.1);
  assert.equal(s.minutes, startMin, "clock stays paused in prep phase");
  assert.equal(s.customers.length, 0, "no customers spawn in prep phase");
  assert.ok(s.boss.y < startY, "boss can still walk freely during prep");

  // 세이브 복원 시 dayPhase="prep" 유지
  const restored = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(restored.dayPhase, "prep");

  // 영업 시작 -> 시간 흐름 & 1배속 고정
  assert.equal(startBusinessDay(s).ok, true);
  assert.equal(s.dayPhase, "open");
  assert.equal(s.speed, 1);
  stepSimulation(s, 0.2);
  assert.ok(s.minutes > startMin, "clock advances in open phase");

  // 영업 마감 시 closing 전환, 정산 확정 시 다음 날 prep 으로 전환
  s.minutes = 24 * 60 - 0.1;
  const endRes = stepSimulation(s, 0.2);
  assert.equal(endRes.endOfDay, true);
  assert.equal(s.dayPhase, "closing");

  completeDay(s, { nextPhase: "prep" });
  assert.equal(s.day, 2);
  assert.equal(s.dayPhase, "prep");
  assert.equal(s.minutes, 9 * 60);
});

test("Phase B: WASD vector movement slides along obstacles and Space/E picks nearest interactable", () => {
  const s = createCleanState({ dayPhase: "open" });
  s.boss.x = 400;
  s.boss.y = 460;

  // 오른쪽/위쪽 연속 이동
  const beforeX = s.boss.x;
  assert.equal(moveBossByVector(s, 0, -1, 0.1), true);
  assert.ok(s.boss.y < 460 && s.boss.dir === "up");
  assert.equal(s.boss.x, beforeX);

  // 잠긴 guild 구역 울타리(x=218..378, y=216..376) 우측 복도(x=392, y=300)에서 좌상 대각선 입력 시 울타리 관통 않고 위로 슬라이딩
  s.boss.x = 386;
  s.boss.y = 300;
  moveBossByVector(s, -1, -1, 0.1);
  assert.ok(s.boss.x >= 376, "must not penetrate locked guild fence");
  assert.ok(s.boss.y < 300, "must slide smoothly upward along fence");

  // 주변 상호작용 우선순위: 좌석 작업 > 손님 > 잠긴 구역
  const seat = getSeatDef("st-0");
  const c = spawnCustomerAt(s, seat);
  c.state = "sitting";
  c.x = seat.x;
  c.y = seat.y;
  s.boss.x = seat.x;
  s.boss.y = seat.y + 20;

  // 작업이 없으면 손님 대화 대상 선택
  const npcHit = findNearestInteractable(s);
  assert.equal(npcHit?.kind, "npc");
  assert.equal(npcHit?.data?.id, c.id);

  // 좌석에 주문/수리가 생기면 좌석 작업이 최우선
  s.seatStates[seat.id].need = "order";
  const taskHit = findNearestInteractable(s);
  assert.equal(taskHit?.kind, "seat-task");
  assert.equal(taskHit?.seatId, seat.id);
  assert.equal(taskHit?.taskKind, "order");

  // 잠긴 구역 근처에 서면 잠긴 구역 해금 대상 감지
  const guild = ZONES.find((z) => z.id === "guild");
  s.boss.x = guild.rect.x + guild.rect.w + 16;
  s.boss.y = guild.rect.y + 80;
  const zoneHit = findNearestInteractable(s);
  assert.equal(zoneHit?.kind, "unlock-zone");
  assert.equal(zoneHit?.zoneId, "guild");
});
