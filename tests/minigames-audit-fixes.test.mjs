// 2026-12-11 점검에서 나온 미니게임 버그 수정 회귀 테스트
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cafeDeviceToken, cafePlayerName } from "../public/arcade-leaderboard.js";
import { cafeReduceMotion, createPlayClock } from "../public/cafe-game-result.js";
import { chooseAlkkagiAiShot, chooseOmokAiMove } from "../public/pvp-ai.mjs";
import { stepLocalAlkkagi } from "../public/pvp.js";
import { omokForbiddenMove } from "../public/omok-rules.mjs";
import { moveCards } from "../public/solitaire-engine.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const memoryStorage = (init = {}) => {
  const map = new Map(Object.entries(init));
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); }, map };
};
const serverName = /^[\p{L}\p{N} _·-]{1,12}$/u; // lib/cafe-pvp.mjs·cafe-arcade.mjs 가 받는 이름
const serverToken = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

test("대국 토큰은 기기에 하나만 만들고 계속 같은 값을 쓴다", () => {
  const storage = memoryStorage();
  const first = cafeDeviceToken("gilmotungi-pvp-token", storage);
  assert.match(first, serverToken);
  assert.equal(cafeDeviceToken("gilmotungi-pvp-token", storage), first);
  assert.equal(storage.map.get("gilmotungi-pvp-token"), first);

  // 저장소가 막혀도(사파리 비공개 모드 등) 페이지가 열려 있는 동안은 같은 토큰
  const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  const mem = cafeDeviceToken("test-broken-key", broken);
  assert.match(mem, serverToken);
  assert.equal(cafeDeviceToken("test-broken-key", broken), mem);

  // 서버가 거절할 모양의 값이 저장돼 있으면 새로 만든다
  const dirty = memoryStorage({ "test-dirty-key": "not-a-uuid" });
  assert.match(cafeDeviceToken("test-dirty-key", dirty), serverToken);

  const pvpJs = read("public/pvp.js");
  assert.doesNotMatch(pvpJs, /token: crypto\.randomUUID\(\)/, "요청마다 새 토큰을 만들면 방 주인이 관전자가 된다");
  assert.match(pvpJs, /cafeDeviceToken\("gilmotungi-pvp-token"\)/);
});

test("순위·대국 이름은 타이쿤 저장의 사장님 이름에서 서버가 받는 글자만 가져온다", () => {
  const save = (ownerName) => memoryStorage({ "gilmotungi-tycoon-v2-save": JSON.stringify({ ownerName }) });
  assert.equal(cafePlayerName(save("모퉁이 사장")), "모퉁이 사장");
  assert.equal(cafePlayerName(save("<b>냥이</b>!🐱")), "b냥이b");
  assert.match(cafePlayerName(save("가나다라마바사아자차카타파하 긴 이름")), serverName);
  assert.equal(cafePlayerName(save("가나다라마바사아자차카타파하")).length, 12);
  assert.equal(cafePlayerName(save("🐱🐱")), "");
  assert.equal(cafePlayerName(save(1234)), "");
  assert.equal(cafePlayerName(memoryStorage()), "");
  assert.equal(cafePlayerName(memoryStorage({ "gilmotungi-tycoon-v2-save": "{깨진 저장" })), "");
  assert.doesNotMatch(read("public/arcade-leaderboard.js"), /neon-cafe-nickname/);
});

test("순위 상자는 모드가 바뀌면 다시 불러온다", () => {
  const js = read("public/arcade-leaderboard.js");
  assert.match(js, /addEventListener\("arcade-leaderboard-mode-changed"/);
  assert.match(js, /dialogEl\.addEventListener\("change", refreshIfModeChanged\)/);
});

test("플레이 시계는 멈춘 동안의 시간을 세지 않는다", () => {
  let now = 1000;
  const clock = createPlayClock(() => now);
  assert.equal(clock.running, false);
  clock.resume();
  now += 5000;
  assert.equal(clock.ms(), 5000);
  clock.pause();
  now += 60_000; // 창을 닫아 둔 1분
  assert.equal(clock.ms(), 5000);
  clock.resume();
  clock.resume(); // 겹쳐 불러도 시작점이 밀리지 않는다
  now += 2000;
  assert.equal(clock.ms(), 7000);
  clock.reset();
  assert.equal(clock.ms(), 0);
  assert.equal(clock.running, false);

  assert.match(read("public/sudoku.js"), /clock\.ms\(\)/);
  assert.match(read("public/solitaire.js"), /if \(document\.hidden\) pauseClock\(\)/);
});

test("움직임 줄이기: 기기 설정이나 타이쿤 설정(html.tv2-reduce-fx) 어느 쪽이든 따른다", () => {
  const saved = { document: globalThis.document, matchMedia: globalThis.matchMedia };
  let classOn = false, osOn = false;
  try {
    assert.equal(cafeReduceMotion(), false, "DOM 이 없으면 false");
    globalThis.document = { documentElement: { classList: { contains: (name) => name === "tv2-reduce-fx" && classOn } } };
    const query = { get matches() { return osOn; } };
    globalThis.matchMedia = () => query;
    assert.equal(cafeReduceMotion(), false);
    classOn = true;
    assert.equal(cafeReduceMotion(), true);
    classOn = false;
    osOn = true;
    assert.equal(cafeReduceMotion(), true);
  } finally {
    globalThis.document = saved.document;
    globalThis.matchMedia = saved.matchMedia;
  }
  for (const file of ["public/merge.js", "public/game.js", "public/pvp.js", "public/cafe-game-result.js"]) {
    assert.match(read(file), /cafeReduceMotion\(\)/, `${file} 가 공용 검사를 쓴다`);
  }
});

test("솔리테어: 완성 칸 ↔ 줄 왕복으로 점수가 불어나지 않는다", () => {
  const card = (suit, rank) => ({ id: `${suit}-${rank}`, suit, rank, faceUp: true });
  const game = {
    drawCount: 1,
    stock: [],
    waste: [],
    foundations: [[card("spades", 1)], [], [], []],
    tableau: [[card("spades", 2)], [card("hearts", 3)], [], [], [], [], []],
    moves: 0,
    score: 15,
    history: [],
  };
  const up = () => moveCards(game, { kind: "tableau", index: 1, cardIndex: 1 }, { kind: "foundation", index: 0 });
  const down = () => moveCards(game, { kind: "foundation", index: 0 }, { kind: "tableau", index: 1 });
  // 스페이드 2를 하트 3 위로 옮겨 둔 뒤 왕복한다
  assert.equal(moveCards(game, { kind: "tableau", index: 0, cardIndex: 0 }, { kind: "tableau", index: 1 }), true);
  assert.equal(up(), true);
  assert.equal(game.score, 30);
  const afterFirstUp = game.score;
  for (let i = 0; i < 100; i++) {
    assert.equal(down(), true);
    assert.equal(game.score, afterFirstUp - 15, "내리면 올릴 때 받은 15점을 돌려준다");
    assert.equal(up(), true);
  }
  assert.equal(game.score, afterFirstUp);

  // 점수는 0 아래로 내려가지 않는다
  game.score = 5;
  assert.equal(down(), true);
  assert.equal(game.score, 0);
});

test("오목 AI: 둘 곳이 하나뿐일 때 금수인 정중앙을 두지 않는다", () => {
  // 점검 퍼즈에서 잡힌 판: 백(AI)에게 정중앙(112)은 금수이고 둘 수 있는 후보는 한 곳뿐
  const board = [..."111212121221111121212212211112211112121222221221122112211112212111212222111211122222112211221211222221220122111101112222211122222112211222121212212122211122222022112202211121212111212112111211221121112221121111211211222221112"].map(Number);
  assert.equal(board.length, 225);
  assert.equal(board[112], 0);
  assert.ok(omokForbiddenMove(board, 112, 2, true), "이 판에서 정중앙은 백 금수");
  for (const level of ["easy", "medium", "hard"]) {
    const idx = chooseOmokAiMove(board, level, 2, true);
    assert.equal(board[idx], 0);
    assert.equal(omokForbiddenMove(board, idx, 2, true), null, `${level}: 둘 수 있는 자리`);
  }
  assert.equal(chooseOmokAiMove(new Array(225).fill(0), "hard", 2, true), 112, "빈 판 첫 수는 그대로 정중앙");
});

test("알까기 AI: 탐색은 프레임 없이, 고른 한 발만 프레임을 붙여 다시 계산한다", () => {
  const stones = [
    ...[18, 34, 50, 66, 82].map((x, i) => ({ id: "h" + i, owner: "host", x, y: i % 2 ? 78 : 82, alive: true })),
    ...[18, 34, 50, 66, 82].map((x, i) => ({ id: "g" + i, owner: "guest", x, y: i % 2 ? 22 : 18, alive: true })),
  ];
  const flags = [];
  const spy = (list, id, vx, vy, withFrames) => {
    flags.push(withFrames);
    return stepLocalAlkkagi(list, id, vx, vy, withFrames);
  };
  const shot = chooseAlkkagiAiShot(stones, spy, "hard", "guest");
  assert.equal(flags.length, 5 * 5 * 3 * 3 + 1);
  assert.ok(flags.slice(0, -1).every((flag) => flag === false), "탐색 중에는 프레임을 만들지 않는다");
  assert.equal(flags.at(-1), true);
  assert.ok(shot.sim.frames.length > 0, "고른 한 발에는 연출 프레임이 있다");

  // 예전 방식(전부 프레임 포함)으로 고른 수와 완전히 같다
  const scoreOf = (sim) => {
    const ai = sim.stones.filter((s) => s.owner === "guest" && s.alive);
    const player = sim.stones.filter((s) => s.owner === "host" && s.alive);
    return { ai: ai.length, player: player.length };
  };
  const full = stepLocalAlkkagi(stones, shot.stoneId, shot.vx, shot.vy);
  assert.deepEqual(shot.sim, full);
  assert.deepEqual(scoreOf(stepLocalAlkkagi(stones, shot.stoneId, shot.vx, shot.vy, false)), scoreOf(full));
  assert.deepEqual(stepLocalAlkkagi(stones, shot.stoneId, shot.vx, shot.vy, false).stones, full.stones, "프레임 유무가 물리 결과를 바꾸지 않는다");
  assert.equal(stepLocalAlkkagi(stones, shot.stoneId, shot.vx, shot.vy, false).frames.length, 0);
});

test("대국장: 판 번호·폴링 수명 관리가 들어 있다", () => {
  const js = read("public/pvp.js");
  assert.match(js, /if \(serial !== roundSerial\) return;/, "AI 수·알까기 연출은 판이 바뀌면 버린다");
  assert.match(js, /if \(dialog\.open\) onOpen\(\);\n\}/, "처음 열 때도 방 목록을 받는다");
  assert.match(js, /Math\.min\(10_000, base \* 2 \*\* pollFails\)/, "오류 때 간격을 늘린다");
  assert.match(js, /addEventListener\("visibilitychange"/);
  assert.match(js, /방이 닫혔어요/);
  const onClose = js.slice(js.indexOf("function onClose()"), js.indexOf("new MutationObserver"));
  assert.match(onClose, /api\("leave", \{ matchId \}\)/, "앉은 채 창을 닫으면 나간다고 알린다");
});

test("그 밖의 미니게임 수정이 남아 있다", () => {
  const tetris = read("public/tetris.js");
  const hold = tetris.slice(tetris.indexOf("function holdPiece()"), tetris.indexOf("function ghostY()"));
  assert.match(hold, /active = makePiece\(swap\);\s*\/\/[^\n]*\n\s*if \(collides\(active\)\) finishGame\(\);/);
  assert.match(tetris, /\["pointerup", "pointercancel", "pointerleave", "contextmenu"\]/);

  const acid = read("public/acidrain.js");
  assert.doesNotMatch(acid, /slowUntil = performance\.now\(\)/, "슬로우는 플레이 시간 기준");
  assert.match(acid, /elapsedActiveMs < slowUntil/);
  assert.match(acid, /addEventListener\("input", \(\) => \{\s*playSwitchSound\(\);/);

  assert.match(read("public/tycoons.js"), /timeEl\.textContent = Math\.ceil\(remaining\) \+ "초";\n\s*comboEl/);

  const knit = read("public/knit-unravel.js");
  const undo = knit.slice(knit.indexOf('undoBtn.addEventListener("click"'), knit.indexOf('hintBtn.addEventListener("click"'));
  assert.match(undo, /startLoop\(\);/);
  assert.match(knit, /now - lastProgressAt < IDLE_STOP_MS/);

  const audio = read("public/audio-engine.js");
  assert.match(audio, /gilmotungi-tycoon-v2-sfx/);
  assert.match(audio, /gilmotungi-tycoon-v2-audio/);
  assert.doesNotMatch(audio, /neon-pcbang-sfx-enabled|sfx-toggle/);
  assert.match(audio, /if \(ctx\.state !== "running"\) ctx\.resume\(\)/);
  assert.doesNotMatch(audio, /localStorage\.setItem/, "타이쿤 설정은 읽기만 한다");
});
