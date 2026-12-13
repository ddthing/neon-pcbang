// PC방다운 일거리 (12-13 사용자 「PC방 특징이 약해, 거의 식당 같아」).
// ① 시간 충전·연장: 남은 시간이 얼마 안 남은 손님이 「연장?」을 띄운다. 카운터에서 충전해 주면 더 머문다(요금은 쓴 시간만큼 퇴장 때).
//    사장님이 충전하러 가는 동안은 손님이 기다려 준다. 시간을 멈춰 두고 기다리게 하면 자리가 놀아서 손해였다(12-13 40일 모의 −0.4% vs 지금 방식 +11%).
// ② PC 문제 여러 종류: 예전 「수리」 하나를 다섯 가지로 나눈다. 고치는 곳이 다르다.
//    seat  = 자리에 가서 고침, counter = 카운터 PC에서 원격으로, fetch = 카운터에서 예비품을 들고 자리로.

export const EXTEND = Object.freeze({
  at: 0.65,         // 체류의 65%가 지나면 한 번 묻는다 (남은 시간 안에 충전해 줘야 한다)
  chance: 0.4,      // 그중 연장하고 싶어 하는 손님 비율 (손님층·단골 보정 전)
  addRatio: 0.35,   // 원래 체류의 35%만큼 더 머문다
  kioskSec: 2,      // 키오스크가 있으면 손님이 스스로 충전하는 데 걸리는 시간(실초)
  hearts: 2,
  sat: 3,
  curfewGapMin: 90, // 청소년은 밤 10시 90분 전부터는 연장하지 않는다
  againMult: 0.25,  // 연장한 손님의 두 번째 주문·고장 확률 배율
});

export const PC_ISSUES = Object.freeze([
  { id: "bluescreen", label: "블루스크린", fix: "재부팅 완료", icon: "warn", route: "seat", w: 30 },
  { id: "lag", label: "렉 걸림", fix: "랜선 다시 꽂음", icon: "joystick", route: "seat", w: 22 },
  { id: "patch", label: "패치 대기", fix: "원격 패치 완료", icon: "gear", route: "counter", w: 18 },
  { id: "login", label: "로그인 오류", fix: "원격 로그인 해결", icon: "lock", route: "counter", w: 14 },
  { id: "headset", label: "헤드셋 고장", fix: "새 헤드셋 전달", icon: "hat_headset", route: "fetch", w: 16 },
]);
const ISSUE_BY_ID = Object.fromEntries(PC_ISSUES.map((d) => [d.id, d]));

/** 옛 저장·알 수 없는 값은 블루스크린 (예전 「수리」와 같은 자리 수리) */
export function issueDef(id) {
  return ISSUE_BY_ID[id] || ISSUE_BY_ID.bluescreen;
}

export function pickIssue(r = Math.random()) {
  const total = PC_ISSUES.reduce((s, d) => s + d.w, 0);
  let x = r * total;
  for (const d of PC_ISSUES) { x -= d.w; if (x < 0) return d.id; }
  return PC_ISSUES[0].id;
}

/** 연장하고 싶어 할 확률: 손님층·게임이 오래 머무는 쪽일수록, 단골이면 조금 더 */
export function extendChance({ crowdStay = 1, gameStay = 1, regular = false } = {}) {
  const lean = Math.max(0.6, Math.min(1.5, crowdStay * gameStay));
  return Math.min(0.7, EXTEND.chance * lean * (regular ? 1.25 : 1));
}

// ③ 패치 데이 (12-13 사용자 「패치 데이 만들어」): 가끔 아침에 유행 게임 대규모 업데이트가 나온다.
//    오픈 준비 중에 카운터 PC에서 「전 좌석 패치」를 받아 두면 그 게임 손님이 몰린다(덤).
//    안 받아도 손해는 작게: 그 게임 손님 일부가 앉자마자 「패치 대기」를 띄우고, 오전 중(10:30)엔 저절로 다 받아진다.
//    수리 다람쥐가 있으면 문 열 때 알아서 받는다. 재촉·벌점 없음 (12-13 「숙제처럼 느끼지 않게」).
//    날짜는 난수 대신 날짜 해시로 정한다 — 모두 같은 날 패치가 나오고(진짜 패치처럼), 다른 난수 순서를 흔들지 않는다.
export const PATCH_DAY = Object.freeze({
  firstDay: 4,     // 4일차부터
  minGap: 5,       // 패치 사이 최소 5일
  chance: 0.35,    // 조건이 되는 날 중 패치가 나오는 비율
  weight: 1.35,    // 받아 둔 날 그 게임 손님 가중치
  sitIssue: 0.45,  // 안 받았을 때 그 게임 손님이 「패치 대기」를 띄우는 비율
  autoAt: 10.5 * 60, // 이 시각이면 저절로 다 받아진다 (분)
  hearts: 3,
});

const hash01 = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10007) / 10007;
};

/** 날이 바뀔 때 부른다. gameId = 오늘 패치가 나올 게임(그 주 유행·신작) */
export function rollPatchDay(market, day, gameId) {
  if (!market || !gameId) return null;
  const prev = market.patch;
  if (prev?.day === day) return prev;
  if (day < PATCH_DAY.firstDay || (prev && day - prev.day < PATCH_DAY.minGap)) return null;
  if (hash01(`patch:${day}`) >= PATCH_DAY.chance) return null;
  market.patch = { day, game: gameId, done: false, early: false, by: null };
  return market.patch;
}

export function activePatch(state) {
  const p = state?.market?.patch;
  return p && p.day === (state.day || 1) ? p : null;
}

export const patchPending = (state) => { const p = activePatch(state); return Boolean(p && !p.done); };

/** 받기. by: "boss" | "staff" | "auto" */
export function applyPatch(state, by = "boss") {
  const p = activePatch(state);
  if (!p || p.done) return null;
  p.done = true;
  p.by = by;
  p.early = state.dayPhase === "prep";
  return p;
}

/** 받아 둔 날 그 게임의 인기 배율 */
export function patchWeight(state, gameId) {
  const p = activePatch(state);
  return p && p.done && p.game === gameId ? PATCH_DAY.weight : 1;
}

/** 안 받은 날, 이 손님이 앉자마자 「패치 대기」를 띄울까 (손님 id 해시라 난수 순서를 흔들지 않는다) */
export function patchSitIssue(state, c) {
  const p = activePatch(state);
  return Boolean(p && !p.done && c?.game === p.game && hash01(`sit:${c.id}`) < PATCH_DAY.sitIssue);
}
