// 12-11 점검(렌더러 4-4·4-5·4-9~4-13·4-15)에서 고친 것이 되돌아가지 않게 지키는 정적 검사
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const src = read("public/tycoon-renderer.js");
const css = read("public/tycoon-v2.css");
const rule = (selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `${selector} 규칙이 있다`);
  return css.slice(at, css.indexOf("}", at) + 1);
};

test("흔들림 줄이기: 계절 입자·말풍선·기분 배지가 비·눈과 같은 조건을 본다", () => {
  assert.match(src, /const motionReduced = \(\) => typeof document !== "undefined"\n {2}&& \(document\.documentElement\.classList\.contains\("tv2-reduce-fx"\) \|\| Boolean\(reducedMotionMq\?\.matches\)\);/);
  assert.match(src, /const calm = motionReduced\(\);/);
  assert.match(src, /for \(let i = 0; i < 24 && !calm; i\+\+\) \{/, "계절 입자는 흔들림 줄이기면 그리지 않는다");
  assert.match(src, /const bob = motionReduced\(\) \? 0 : Math\.sin\(now \/ 260\) \* 3;/, "말풍선 흔들림");
  assert.match(src, /dy: calm \? 0 : Math\.floor\(now \/ 420\) % 2/, "이야기 배지");
  assert.match(src, /dy: calm \? 0 : Math\.floor\(now \/ 320 \+ idx\) % 2/, "땀 배지");
  assert.match(src, /dy: calm \? 0 : Math\.sin\(now \/ 190\) \* 3/, "조리 배지");
  assert.ok(!/const sp = \{ spring:/.test(src), "계절 입자 색 표를 프레임마다 새로 만들지 않는다");
});

test("배지 경고 링: 계속 깜빡이지 않고 한 번 퍼진 뒤 남는다, 흔들림 줄이기면 움직임 없음", () => {
  assert.ok(!/tv3-alert[^;]*infinite/.test(css), "tv3-alert 무한 반복 없음");
  for (const sel of [".tv3-bubble.is-repair,\n.tv3-bubble.is-fusebox", ".tv3-bubble.is-urgent,\n.tv3-edge.is-urgent"]) {
    const r = rule(sel);
    assert.match(r, /animation: tv3-alert 0\.4s ease-out 1 both;/);
    assert.match(r, /box-shadow: 0 0 0 4px rgba\(180, 75, 82, 0\.24\)/, "끝 모양 = 켜진 링");
  }
  assert.match(css, /@keyframes tv3-alert \{ from \{ box-shadow: 0 0 0 0 /);
  assert.match(css, /html\.tv2-reduce-fx :is\(\.tv3-bubble, \.tv3-edge\):is\(\.is-repair, \.is-fusebox, \.is-urgent\) \{ animation: none; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ :is\(\.tv3-bubble, \.tv3-edge\):is\(\.is-repair, \.is-fusebox, \.is-urgent\) \{ animation: none; \} \}/);
});

test("배지: 배경 흐림 없음, will-change 는 움직이는 배지에만", () => {
  const base = rule(".tv3-badge");
  assert.ok(!/backdrop-filter:\s*blur/.test(base), "배지 기본 규칙에 blur 없음");
  assert.ok(!/will-change/.test(base), "모든 배지에 will-change 를 걸지 않는다");
  assert.match(base, /background: rgba\(255, 253, 249, 0\.94\);/);
  assert.match(css, /\n\.tv3-bubble, \.tv3-name, \.tv3-mood, \.tv3-float \{ will-change: transform; \}/);
});

test("배지 크기 캐시·시간 기준 정리·플로팅 숫자 풀", () => {
  // 폭을 읽는 곳은 캐시 함수 한 군데뿐
  assert.equal(src.split(".offsetWidth").length - 1, 1, "offsetWidth 는 sizeBadge 에서만 읽는다");
  assert.match(src, /function sizeBadge\(b, sizeKey\) \{\n {4}const known = badgeSizes\.get\(sizeKey\);\n {4}if \(known !== undefined\)/);
  assert.match(src, /document\.fonts\.addEventListener\?\.\("loadingdone", resetBadgeSizes\)/, "글꼴이 늦게 오면 다시 잰다");
  assert.match(src, /const BADGE_KEEP_MS = 3000;/);
  assert.ok(!src.includes("badgeFrame - b.frame > 600"), "프레임 수 기준 정리 없음");
  assert.match(src, /if \(badgeNow - \(b\.seen \?\? badgeNow\) > BADGE_KEEP_MS\) \{ b\.el\.remove\(\); badges\.delete\(key\); \}/);
  assert.ok(!src.includes("`float:${f.id}`"), "플로팅 숫자마다 새 배지를 만들지 않는다");
  assert.match(src, /const FLOAT_POOL = 40;/);
  assert.match(src, /const b = badge\(slotKey, `tv3-float is-\$\{f\.kind\}`/);
});

test("정적 장면 키: 무인 키오스크 구매가 바로 반영된다", () => {
  assert.match(src, /\|\$\{hasAutoCheckout\(state\) \? 1 : 0\}\|\$\{state\.upgrades\?\.autoKiosk \? 1 : 0\}\|/);
});

test("새해 첫 손님·양 손님 이름표는 특별 단골 이름표에 덮이지 않는다", () => {
  assert.match(src, /else if \(!c\.sheep && !c\.firstGuest && c\.regular && specialRegular\(state, c\.townId\)\) badge\(`name:\$\{c\.id\}`, "tv3-name is-special"/);
});

test("컨텍스트 유실: 유실 여부를 물어볼 수 있고, 유실 중 생성 실패는 복구 신호를 남긴다", () => {
  assert.match(src, /isContextLost: \(\) => !disposed && Boolean\(gl\.getContext\(\)\?\.isContextLost\(\)\),/);
  assert.match(src, /err\.contextLost = true;/);
  assert.match(src, /canvas\.addEventListener\("webglcontextrestored", \(\) => opts\.onRestorable\(\), \{ once: true \}\)/);
});

test("좁은 화면: 그림 버퍼 크기를 300으로 올리지 않는다", () => {
  assert.ok(!/Math\.max\(300, Math\.round\(rect\./.test(src));
  assert.match(src, /const w = Math\.max\(1, Math\.round\(rect\.width \|\| window\.innerWidth\)\);/);
});

test("프레임 안 할당 줄이기: 좌우 쌍 배열·손님 클릭 정보·picks 배열", () => {
  // 소파 방석 한 곳(정적 장면 빌드, tycoon-art-phase1 테스트가 글자 그대로 고정)만 남는다
  assert.equal(src.split("of [-1, 1])").length - 1, 1, "프레임마다 도는 반복문은 [-1, 1] 을 새로 만들지 않는다");
  assert.match(src, /const SIDE_PAIR = Object\.freeze\(\[-1, 1\]\);/);
  assert.match(src, /let pick = npcPicks\.get\(c\);/);
  assert.ok(!src.includes("p.picks.length = 0"), "picks 를 매 프레임 비웠다 다시 키우지 않는다");
  assert.match(src, /if \(p\.picks\.length > p\.count\) p\.picks\.length = p\.count;/);
});
