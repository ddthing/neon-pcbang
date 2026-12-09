// 뮤즈 재검수 12-06 + 사용자 제보 12-05~06 반영분
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, assignBossTask, staffHandlingSeat, bossHoldsSeat, stepSimulation, hireOrUpgradeStaff } from "../public/tycoon-engine.mjs";
import { rollQuests, questDef } from "../public/tycoon-quests.mjs";
import { keepTodayQuests } from "../public/tycoon-save.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("심야 영업을 열지 않았으면 심야 매출 미션이 나오지 않고, 남아 있던 것도 바뀐다", () => {
  for (let day = 1; day <= 40; day += 1) {
    assert.ok(!rollQuests(12, day).some(({ id }) => id === "g_night500"));
  }
  assert.ok([...Array(40).keys()].some((d) => rollQuests(12, d + 1, null, { night: true }).some(({ id }) => id === "g_night500")));
  const s = createCleanState();
  s.level = 12;
  s.quests = [{ id: "g_night500", claimed: false }, { id: "g_net1200", claimed: false }, { id: "g_hot_game", claimed: false }];
  const next = keepTodayQuests(s);
  assert.equal(next.length, 3);
  assert.ok(!next.some((q) => q.id === "g_night500"));
  assert.ok(next.every((q) => questDef(q.id)));
});

test("알바가 맡은 주문·청소는 사장이 잡지 못하고, 사장이 조리 중인 주문은 알바가 가로채지 않는다", () => {
  const s = createCleanState();
  s.gold = 5000;
  hireOrUpgradeStaff(s, "cat_server");
  s.customers = [{ id: "c1", seatId: "st-0", state: "sitting", sat: 80, elapsed: 1, stayDuration: 40, game: "aos" }];
  s.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false, orderWaitSec: 3 };
  // 사장님이 조리 미니게임 중이면 알바는 다른 일을 찾는다
  s.boss.cookingSeatId = "st-0";
  assert.ok(bossHoldsSeat(s, "st-0"));
  stepSimulation(s, 0.1, 1000);
  assert.notEqual(s.staffEntities[0].targetSeatId, "st-0");
  // 조리가 끝나면 알바가 맡고, 이제 사장님은 그 주문을 잡을 수 없다
  delete s.boss.cookingSeatId;
  stepSimulation(s, 0.1, 1100);
  assert.equal(s.staffEntities[0].targetSeatId, "st-0");
  assert.equal(staffHandlingSeat(s, "st-0", "order"), "cat_server");
  const res = assignBossTask(s, { kind: "cook_order", seatId: "st-0" });
  assert.equal(res.ok, false);
  assert.equal(res.reason, "staff");
});

test("UI: 주문 순번·잠금 표시, 구역 구매 2단 확인, 키오스크 중복 제거, 팝업 대기열, 모바일 오디오 복구", () => {
  const ui = read("public/tycoon-v2.js");
  const r = read("public/tycoon-renderer.js");
  const css = read("public/tycoon-v2.css");
  assert.match(r, /tv3-order-no/);
  assert.match(r, /곰돌이 청소 중/);
  assert.match(r, /알바냥 서빙 중/);
  assert.match(r, /state\.dayPhase === "open" \? \[\] : ZONES/, "영업 중에는 구역 구매 카드 숨김");
  assert.match(ui, /function confirmZoneBuy\(/);
  assert.match(ui, /state\.boss\.cookingSeatId = seatId/);
  assert.match(ui, /function staffBusyNotice\(/);
  assert.match(ui, /pendingLevelUp/);
  // 토스트 읽을 시간 2.8~6초는 유지 (12-08 Lucian #070 이식으로 CSS 타임라인 → JS 타이머)
  assert.match(ui, /const toastMs = \(text\) => Math\.min\(6000, Math\.max\(2800,/);
  assert.match(ui, /function ensureAudio\(\)/);
  assert.match(ui, /audioCtx\.state !== "running"/);
  assert.match(r, /const OUTFIT_SHAPE = \{/);
  assert.match(r, /if \(!valid\) b\.add\("box", "ghost", "#EB7680"/);
  assert.match(css, /\.tv2-build-actions \{ display: grid; grid-auto-flow: column/);
  assert.match(ui, /const isNew = \(i\) => i === 0/);
});

test("하단 5탭(가게·매점·직원·꾸미기·게시판)과 묶음 칩, 보기 버튼은 상단", () => {
  const html = read("app/cafe.html");
  const ui = read("public/tycoon-v2.js");
  const dock = html.slice(html.indexOf('class="tv2-card tv2-dock"'), html.indexOf("</nav>", html.indexOf('class="tv2-card tv2-dock"')));
  assert.deepEqual([...dock.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => m[1]), ["가게", "매점", "직원", "꾸미기", "게시판"]);
  assert.match(dock, /data-tab="build" data-group="build stats"/);
  assert.match(dock, /data-tab="board" data-group="board achv"/);
  assert.ok(!dock.includes("tv2-view-btn"));
  assert.match(html, /tv2-ctrl-row[\s\S]*id="tv2-view-btn"/);
  assert.match(ui, /function renderSubtabs\(body\)/);
  assert.match(ui, /if \(activeTab === "board"\) body\.replaceChildren\(vTitle, vWrap, rTitle, rBox\)/);
});

test("달력 명명 이벤트: 계절별 이름, 7일 달력, 시작일 표시", async () => {
  const { calendarAhead, calendarEventName } = await import("../public/tycoon-events.mjs");
  assert.equal(calendarEventName("vacation", "summer"), "여름방학");
  assert.equal(calendarEventName("vacation", "winter"), "겨울방학");
  assert.equal(calendarEventName("esports_season", "spring"), "봄 길모퉁이 리그");
  // 1일차(봄)부터 7일: 5일차(dayInSeason 4)부터 봄 리그 시작
  const week = calendarAhead({ day: 1, seasonIndex: 0 }, 7);
  assert.equal(week.length, 7);
  assert.deepEqual(week[4].starts, ["esports_season"]);
  assert.equal(week[3].events.length, 0);
  // 7일차 → 8일차는 여름으로 넘어가며 여름방학 시작
  const next = calendarAhead({ day: 7, seasonIndex: 0 }, 2);
  assert.equal(next[1].seasonId, "summer");
  assert.equal(next[1].events[0].name, "여름방학");
  assert.deepEqual(next[1].starts, ["vacation"]);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /tv2-cal-week/);
  assert.match(ui, /오늘부터 \$\{ev\.name\}/);
});

test("명예의 전당: 0G 제외·상위 3 시상대·4위 아래 접기·내 순위·동명 가게 구분", () => {
  const ui = read("public/tycoon-v2.js");
  // 12-07 시즌제: 이번 시즌/누적 중 고른 목록에서 매출 0G를 뺀다
  assert.match(ui, /const ranked = \(seasonMode \? cloudSeason\.rankings : cloudRankings\)\.filter\(\(rk\) => earnedOf\(rk\) > 0\)/);
  assert.match(ui, /const earnedOf = \(rk\) => Number\(seasonMode \? rk\.season_earned : rk\.total_earned\) \|\| 0;/);
  assert.match(ui, /nameCount\[rk\.shop_name\] > 1 \?/);
  assert.match(ui, /tv2-rank-more/);
  assert.match(ui, /if \(myIdx >= 3\) rBox\.append\(mk\("p", "tv2-rank-mine-head", "내 순위"\)/);
});

test("모바일 상단 HUD: 두 줄 같은 폭, 이름 말줄임, 짧은 영업 버튼, 하단 5칸", () => {
  const css = read("public/tycoon-v2.css");
  const ui = read("public/tycoon-v2.js");
  assert.match(css, /모바일 상단 HUD 정리[\s\S]*\.tv2-topbar \{ display: grid; grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(css, /#tv2-open-shop-btn::after \{ content: attr\(data-short\); \}/);
  assert.match(ui, /openBtn\.dataset\.short = isPrep \? \(due > 0 \? `오픈 −\$\{fmtG\(due\)\}` : "오픈"\)/); // 12-09: 버튼에 오늘 운영비를 가격으로
  assert.ok(!/repeat\(7, minmax\((44|64)px/.test(css), "하단 탭은 5칸");
});

test("명예의 전당 1위 캐릭터는 무한 반복 움직임 없이 한 번만 올라온다 (덜덜 떨림 제보 12-06)", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  const rule = css.match(/\.tv2-podium-col\.is-rank1 \.tv2-podium-av \{[^}]*\}/)?.[0] || "";
  assert.match(rule, /animation: tv2-podium-rise/);
  assert.ok(!/infinite/.test(rule));
  assert.ok(!css.includes("tv2-podium-bob"));
});
