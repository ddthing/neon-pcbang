// 길모퉁이 PC방 — 코지 파스텔 로우폴리 UI 아이콘 (3D 디오라마와 같은 면 분할 · 왼쪽 위 햇빛).
// 24×24 벡터 정의 한 벌. 다각형은 중심에서 삼각형 부채꼴로 쪼개고, 각 면이 바라보는 방향과
// 햇빛(왼쪽 위)의 내적으로 밝기를 정해 flat-shaded 로우폴리처럼 보이게 한다.
// 외곽선은 순흑 대신 소프트 플럼 잉크(#4A3A48). 시스템 이모지 대신 이 아이콘만 쓴다.

export const ICON_PALETTE = {
  ink: "#4A3A48",
  inkSoft: "#7A6878",
  ivory: "#FFF8F0",
  cream: "#F7EFE5",
  wood: "#E6CCB2",
  woodDeep: "#C89F7B",
  cocoa: "#9A7058",
  lavender: "#C8B6E2",
  lavenderDeep: "#A895CF",
  pink: "#F4C2D7",
  rose: "#EE9BB5",
  mint: "#B8E0D2",
  mintDeep: "#86C7AE",
  butter: "#F7D478",
  honey: "#E9B949",
  peach: "#F6C9A8",
  apricot: "#F2A477",
  coral: "#EC8E8E",
  sky: "#CFE6F5",
  skyDeep: "#9EC5E4",
  slate: "#A99BC0",
};
const K = ICON_PALETTE;

/** 햇빛 방향 (화면 좌표, 왼쪽 위) — tycoon-renderer.js 의 주광 sun.position(-14, 26, 16) 과 같은 쪽 */
const LIGHT = [-0.7071, -0.7071];

// ── 작은 도형 도우미 ──────────────────────────────────────────────
const pts = (...n) => { const out = []; for (let i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]); return out; };
function ngon(cx, cy, r, n, rot = -Math.PI / 2, ry = r) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]);
  }
  return out;
}
function starPts(cx, cy, ro, ri, n, rot = -Math.PI / 2) {
  const out = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? ri : ro;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}
function gearPts(cx, cy, ro, ri, teeth) {
  const out = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = -Math.PI / 2 + i * step;
    out.push(
      [cx + Math.cos(a - step * 0.36) * ri, cy + Math.sin(a - step * 0.36) * ri],
      [cx + Math.cos(a - step * 0.2) * ro, cy + Math.sin(a - step * 0.2) * ro],
      [cx + Math.cos(a + step * 0.2) * ro, cy + Math.sin(a + step * 0.2) * ro],
      [cx + Math.cos(a + step * 0.36) * ri, cy + Math.sin(a + step * 0.36) * ri],
    );
  }
  return out;
}
/** 원호 위의 점 n개 (도 단위, a0 → a1) */
function arc(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}
const rect = (x, y, w, h) => pts(x, y, x + w, y, x + w, y + h, x, y + h);

/** 면 분할 다각형 (별 모양 = 중심에서 모든 꼭짓점이 보이는 다각형) */
const P = (c, p, o = {}) => ({ t: "poly", c, p, ...o });
/** 단색 면 (등각 큐브 면처럼 이미 면이 나뉜 도형) */
const F = (c, p, o = {}) => ({ t: "flat", c, p, ...o });
/** 선 (김·손잡이·파도) */
const L = (c, p, w = 1.6) => ({ t: "line", c, p, w });
/** 외곽선 없는 작은 점 (눈·씨앗) */
const D = (c, cx, cy, r, n = 6) => ({ t: "flat", c, p: ngon(cx, cy, r, n), o: false });

/** 등각 큐브: 윗면 밝게 · 왼쪽면 기본 · 오른쪽면 그늘 */
function isoCube(cx, top, w, h, base, lightC, darkC) {
  const hw = w / 2, q = w / 4;
  return [
    F(lightC, pts(cx, top, cx + hw, top + q, cx, top + 2 * q, cx - hw, top + q)),
    F(base, pts(cx - hw, top + q, cx, top + 2 * q, cx, top + 2 * q + h, cx - hw, top + q + h)),
    F(darkC, pts(cx, top + 2 * q, cx + hw, top + q, cx + hw, top + q + h, cx, top + 2 * q + h)),
  ];
}

/** 등각 큐브 (얇은 안쪽 선): 면마다 굵은 외곽선을 두르면 안쪽 모서리가 두 겹으로 겹쳐 굵어 보인다 (12-14 사용자 「운영 아이콘 네모만 선이 굵다」).
 *  바깥 육각형 외곽선을 먼저 그리고 면을 덮은 뒤, 안쪽 모서리 셋은 가는 선으로 */
function isoCubeSoft(cx, top, w, h, base, lightC, darkC) {
  const hw = w / 2, q = w / 4;
  const T = [cx, top], R = [cx + hw, top + q], C = [cx, top + 2 * q], Lf = [cx - hw, top + q];
  const RB = [cx + hw, top + q + h], B = [cx, top + 2 * q + h], LB = [cx - hw, top + q + h];
  // 다른 아이콘(망치 머리 등)과 같은 방법: 외곽선을 먼저 그리고 면을 덮어 안쪽 절반을 가린다 → 보이는 테두리 굵기가 같아진다
  return [
    F(lightC, [T, R, RB, B, LB, Lf]),
    F(lightC, [T, R, C, Lf], { o: false }),
    F(base, [Lf, C, B, LB], { o: false }),
    F(darkC, [C, R, RB, B], { o: false }),
    L(K.ink, [Lf, C, R], 0.8),
    L(K.ink, [C, B], 0.8),
  ];
}

const heartShape = pts(12, 21, 3.2, 12.6, 2.3, 8, 4.2, 4.3, 8, 3.2, 12, 6.4, 16, 3.2, 19.8, 4.3, 21.7, 8, 20.8, 12.6);
const speaker = P(K.lavender, pts(3, 9, 7.5, 9, 12.5, 4, 12.5, 20, 7.5, 15, 3, 15), { cx: 8, cy: 12 });
const bowlBody = (c) => P(c, pts(3, 11, 21, 11, 19.5, 16, 15.5, 20.5, 8.5, 20.5, 4.5, 16), { cx: 12, cy: 12.5 });

// prettier-ignore
export const ICONS = {
  gold: [P(K.butter, ngon(12, 12, 10, 8, -Math.PI / 8)), P(K.honey, ngon(12, 12, 5.2, 4)), D(K.ivory, 10.4, 10.2, 1.1, 4)],
  heart: [P(K.rose, heartShape, { cx: 12, cy: 10.5 }), D(K.ivory, 7.4, 7.6, 1.3, 5)],
  heart_empty: [P(K.cream, heartShape, { cx: 12, cy: 10.5 })],
  star: [P(K.butter, starPts(12, 12.8, 10.6, 4.7, 5))],
  spring: [P(K.pink, starPts(12, 12, 10, 6.2, 5)), P(K.butter, ngon(12, 12, 3.2, 6))],
  summer: [P(K.apricot, starPts(12, 12, 10.8, 7.4, 8)), P(K.butter, ngon(12, 12, 5.4, 8))],
  autumn: [P(K.apricot, pts(12, 2, 16.5, 7, 21, 8, 18, 13, 19, 18, 12, 16.5, 5, 18, 6, 13, 3, 8, 7.5, 7), { cx: 12, cy: 10.5 }), L(K.cocoa, pts(12, 16.5, 12, 22), 1.8)],
  winter: [P(K.skyDeep, starPts(12, 12, 10.6, 4.2, 6)), D(K.ivory, 12, 12, 2, 6)],
  pause: [P(K.lavender, rect(5.5, 4.5, 4.5, 15)), P(K.lavender, rect(14, 4.5, 4.5, 15))],
  play: [P(K.mintDeep, pts(7, 3.8, 19.5, 12, 7, 20.2))],
  ff: [P(K.mintDeep, pts(3, 5, 12, 12, 3, 19)), P(K.mintDeep, pts(11.5, 5, 20.5, 12, 11.5, 19))],
  pin: [P(K.coral, pts(12, 22, 6.4, 13.6, 5, 9, 6.5, 4.8, 10, 2.5, 14, 2.5, 17.5, 4.8, 19, 9, 17.6, 13.6), { cx: 12, cy: 9 }), F(K.ivory, ngon(12, 9, 2.6, 6))],
  search: [L(K.slate, pts(14.6, 14.6, 20.6, 20.6), 3.2), P(K.sky, ngon(10, 10, 6.8, 10)), F(K.ivory, ngon(8, 8, 2.1, 6), { o: false })],
  eye: [P(K.ivory, pts(2, 12, 6, 8, 12, 6, 18, 8, 22, 12, 18, 16, 12, 18, 6, 16)), D(K.ink, 12, 12, 3.4, 8)],
  fire: [P(K.apricot, pts(12, 2, 16, 7, 19, 11, 18.5, 16, 15.5, 20.5, 12, 21.6, 8.5, 20.5, 5.5, 16, 5, 11.5, 8, 8.8, 9.6, 5.4), { cx: 12, cy: 13.5 }), P(K.butter, pts(12, 10.5, 15, 14.3, 14.5, 18, 12, 20, 9.5, 18, 9, 14.6), { o: false })],
  hammer: [P(K.wood, pts(10, 10, 13, 10, 13, 21.5, 10, 21.5)), P(K.slate, pts(4.5, 4, 15, 4, 17.5, 6.5, 17.5, 8.5, 15, 11, 4.5, 11, 3, 9.5, 3, 5.5))],
  chat: [P(K.mint, pts(3, 5, 5, 3, 19, 3, 21, 5, 21, 14, 19, 16, 11, 16, 6, 20.5, 7, 16, 5, 16, 3, 14), { cx: 12, cy: 9.5 }), D(K.ink, 8, 9.6, 1.3), D(K.ink, 12, 9.6, 1.3), D(K.ink, 16, 9.6, 1.3)],
  gift: [P(K.pink, rect(4.5, 10.5, 15, 10.5)), P(K.rose, rect(3, 7, 18, 4)), F(K.butter, rect(10.5, 7, 3, 14)), P(K.butter, pts(12, 7, 6.5, 2.6, 7.5, 7)), P(K.butter, pts(12, 7, 17.5, 2.6, 16.5, 7))],
  dice: [...isoCube(12, 2.5, 17, 9, "#F1E6F6", K.ivory, "#DCCDEA"), D(K.ink, 12, 6.8, 1.3), D(K.ink, 7, 12.6, 1.1), D(K.ink, 9, 16.6, 1.1), D(K.ink, 15, 16.6, 1.1), D(K.ink, 17, 12.6, 1.1)],
  cat: [P(K.peach, pts(4, 9, 5, 2.8, 9.5, 6.8, 14.5, 6.8, 19, 2.8, 20, 9, 20.6, 14, 17, 19, 12, 20.6, 7, 19, 3.4, 14), { cx: 12, cy: 12.5 }), D(K.ink, 8.8, 12.4, 1.2), D(K.ink, 15.2, 12.4, 1.2), F(K.rose, pts(10.8, 15, 13.2, 15, 12, 16.4), { o: false })],
  sound: [speaker, L(K.ink, pts(15.5, 8.5, 17.2, 10.5, 17.2, 13.5, 15.5, 15.5)), L(K.ink, pts(18.3, 5.5, 21, 9, 21, 15, 18.3, 18.5))],
  mute: [speaker, L(K.coral, pts(15.5, 8.5, 21.5, 15.5), 2.2), L(K.coral, pts(21.5, 8.5, 15.5, 15.5), 2.2)],
  joystick: [P(K.lavender, pts(3.5, 16, 20.5, 16, 21.5, 19, 19.5, 21.5, 4.5, 21.5, 2.5, 19)), F(K.slate, rect(11, 8, 2.2, 8.5)), P(K.coral, ngon(12.1, 6.5, 3.8, 7)), D(K.butter, 17.5, 18.6, 1.3)],
  trash: [P(K.lavender, pts(5.8, 8.5, 18.2, 8.5, 17, 21.5, 7, 21.5)), P(K.lavenderDeep, rect(3.5, 5.2, 17, 3.3)), F(K.lavenderDeep, rect(9.5, 2.8, 5, 2.4)), L(K.inkSoft, pts(10, 11.5, 10.3, 18.5), 1.3), L(K.inkSoft, pts(14, 11.5, 13.7, 18.5), 1.3)],
  bowl: [L(K.woodDeep, pts(13.5, 9.5, 20.5, 2.2), 1.6), L(K.woodDeep, pts(16, 9.5, 22, 3.6), 1.6), P(K.butter, pts(4.2, 11, 7, 8.6, 17, 8.6, 19.8, 11), { o: false }), bowlBody(K.coral)],
  tea: [P(K.mint, pts(4.5, 9, 16.5, 9, 15.5, 20.5, 5.5, 20.5)), L(K.ink, pts(16.4, 11, 19.5, 11.6, 19.5, 15, 16, 16.8), 1.6), L(K.inkSoft, pts(8.5, 7, 9.5, 5, 8.5, 3), 1.3), L(K.inkSoft, pts(12.5, 7, 13.5, 5, 12.5, 3), 1.3)],
  pan: [P(K.woodDeep, pts(15.5, 11.5, 22, 9.4, 22.8, 11.6, 16.5, 14.6)), P(K.slate, ngon(9.5, 13, 7, 8)), P(K.ivory, ngon(9.5, 13, 3.8, 7), { o: false }), D(K.butter, 9.5, 13, 1.8, 6)],
  fish: [P(K.skyDeep, pts(17.5, 12, 22, 7, 22, 17)), P(K.sky, pts(2.5, 12, 7, 7.2, 13.5, 6.4, 18, 9.5, 18, 14.5, 13.5, 17.6, 7, 16.8), { cx: 10.5, cy: 12 }), D(K.ink, 7, 11, 1.2)],
  drumstick: [F(K.ivory, pts(12.5, 13.6, 14.6, 11.4, 19.6, 16.4, 17.6, 18.4)), P(K.ivory, ngon(19.6, 18.6, 2.4, 6)), P(K.apricot, pts(5, 6, 9, 2.8, 14, 3.8, 16.3, 8, 15.2, 12.2, 11, 15.2, 6.8, 14, 3.8, 10), { cx: 9.8, cy: 8.8 })],
  bolt: [P(K.butter, pts(13.5, 1.8, 4.5, 13.2, 11, 13.2, 9, 22.2, 19.5, 10, 13, 10, 15.5, 1.8), { cx: 12, cy: 11.5 })],
  coffee: [L(K.woodDeep, pts(16, 10.5, 19.4, 11.2, 19.4, 15.2, 15.6, 17.2), 1.8), P(K.woodDeep, pts(4, 8, 16.5, 8, 15.4, 20.5, 5.1, 20.5)), F(K.cocoa, pts(4.6, 8.2, 15.9, 8.2, 15.6, 10.2, 4.9, 10.2), { o: false }), L(K.inkSoft, pts(8.5, 6, 9.5, 4, 8.5, 2), 1.3), L(K.inkSoft, pts(12.5, 6, 13.5, 4, 12.5, 2), 1.3)],
  sparkle: [P(K.butter, starPts(11, 13, 10, 3, 4)), P(K.butter, starPts(19, 5, 4, 1.3, 4))],
  berry: [P(K.coral, pts(4, 8.5, 20, 8.5, 18.5, 15, 12, 22, 5.5, 15), { cx: 12, cy: 12.5 }), D(K.butter, 9, 12, 0.9), D(K.butter, 15, 12, 0.9), D(K.butter, 12, 15.5, 0.9), P(K.mintDeep, pts(6.5, 8.6, 8.5, 4, 12, 6.2, 15.5, 4, 17.5, 8.6), { cx: 12, cy: 7.6 })],
  plate: [P(K.ivory, ngon(12, 14, 10.5, 12, 0, 5.8)), P(K.cream, ngon(12, 14, 6, 10, 0, 3.2), { o: false })],
  mix: [L(K.woodDeep, pts(13.5, 11, 19.5, 2.2), 1.8), P(K.butter, pts(4, 11, 7, 9, 17, 9, 20, 11), { o: false }), P(K.lavender, pts(3, 11, 21, 11, 18.5, 18, 15, 20.8, 9, 20.8, 5.5, 18), { cx: 12, cy: 13 })],
  pudding: [P(K.butter, pts(6.2, 9, 17.8, 9, 20.5, 20, 3.5, 20)), P("#C98B5E", pts(7.2, 5, 16.8, 5, 17.8, 9.2, 6.2, 9.2)), P(K.coral, ngon(12, 3.4, 2.1, 6)), L(K.inkSoft, pts(2, 21.4, 22, 21.4), 1.4)],
  drop: [P(K.skyDeep, pts(12, 2, 16.8, 9.8, 18.2, 14, 16.4, 18.8, 12, 21.4, 7.6, 18.8, 5.8, 14, 7.2, 9.8), { cx: 12, cy: 13.5 }), D(K.ivory, 9.6, 13.4, 1.3, 5)],
  poof: [P("#E5DDF2", pts(3.6, 15, 3.2, 11.4, 6.4, 8.6, 9, 9, 10.6, 5.4, 14.6, 5, 16.6, 8, 19.6, 8.6, 21.2, 12, 19.6, 16, 14, 17.2, 8, 17.2), { cx: 12, cy: 12 }), P("#E5DDF2", ngon(5, 19.6, 1.8, 6)), P("#E5DDF2", ngon(19.4, 19.8, 1.4, 6))],
  alarm: [P(K.coral, pts(3, 6.6, 6.6, 3, 8, 5.2, 5.2, 8)), P(K.coral, pts(21, 6.6, 17.4, 3, 16, 5.2, 18.8, 8)), P(K.coral, ngon(12, 13, 8.4, 8, -Math.PI / 8)), P(K.ivory, ngon(12, 13, 5.8, 8, -Math.PI / 8), { o: false }), L(K.ink, pts(12, 9.6, 12, 13, 14.6, 14.6), 1.5)],
  crown: [P(K.butter, pts(3, 7.6, 7.6, 12, 12, 3.6, 16.4, 12, 21, 7.6, 19, 19.5, 5, 19.5), { cx: 12, cy: 13 }), F(K.honey, rect(5.2, 16, 13.6, 3.5)), D(K.rose, 12, 17.7, 1.2), D(K.mintDeep, 8, 17.7, 1), D(K.mintDeep, 16, 17.7, 1)],
  lock: [L(K.slate, pts(7.6, 11, 7.6, 7.2, 9.6, 4, 14.4, 4, 16.4, 7.2, 16.4, 11), 2.4), P(K.butter, rect(4.8, 10, 14.4, 11.5)), D(K.ink, 12, 14.4, 1.6), F(K.ink, rect(11.3, 14.6, 1.4, 3.6), { o: false })],
  check: [P(K.mintDeep, pts(2.8, 12.6, 6, 9.4, 10, 13.4, 18, 4.4, 21.2, 7.4, 10, 19.8), { cx: 10, cy: 14 })],
  warn: [P(K.butter, pts(12, 2.4, 22.2, 20.6, 1.8, 20.6), { cx: 12, cy: 14 }), F(K.ink, pts(10.9, 8.4, 13.1, 8.4, 12.7, 14.6, 11.3, 14.6), { o: false }), D(K.ink, 12, 17.4, 1.3)],
  arrow_l: [P(K.lavenderDeep, pts(16, 3.5, 16, 20.5, 5, 12))],
  arrow_r: [P(K.lavenderDeep, pts(8, 3.5, 19, 12, 8, 20.5))],
  ice: [...isoCube(12, 3, 16, 9, "#DCEEF8", K.ivory, K.skyDeep), L(K.ivory, pts(6.5, 11, 6.5, 15), 1.2)],
  wrench: [P(K.slate, pts(14, 7.6, 16.6, 10.2, 6.6, 20.2, 4, 17.6)), P(K.slate, pts(15, 3, 19, 2, 22, 5, 21, 9, 17, 10.6, 13.4, 7.2), { cx: 17.6, cy: 6.2 }), F(K.cream, ngon(19, 5, 1.8, 6), { o: false }), P(K.slate, ngon(4.6, 19, 2.3, 6))],
  broom: [L(K.woodDeep, pts(19, 2, 10.5, 12.5), 2.2), P(K.butter, pts(6, 12.5, 13.5, 12.5, 16.5, 21.5, 3, 21.5)), F(K.woodDeep, pts(6, 12.5, 13.5, 12.5, 14, 14.4, 5.5, 14.4))],
  moon: [F(K.butter, [...arc(12, 12, 9.5, 50, 310, 10), ...arc(16, 12, 7.6, 286, 74, 7)]), F(K.ivory, pts(5, 10, 7.8, 5.6, 6.8, 12.4), { o: false })],
  paw: [P(K.rose, ngon(12, 15.6, 5.6, 7, -Math.PI / 2, 4.6)), P(K.rose, ngon(5.6, 10, 2.3, 6)), P(K.rose, ngon(9.4, 6, 2.4, 6)), P(K.rose, ngon(14.6, 6, 2.4, 6)), P(K.rose, ngon(18.4, 10, 2.3, 6))],
  quest: [P(K.wood, rect(4.5, 4, 15, 17.5)), F(K.ivory, rect(6.8, 6.4, 10.4, 12.8)), L(K.inkSoft, pts(8.6, 10, 15.4, 10), 1.3), L(K.inkSoft, pts(8.6, 13, 15.4, 13), 1.3), L(K.inkSoft, pts(8.6, 16, 13, 16), 1.3), F(K.lavender, rect(9.3, 2.4, 5.4, 3.2))],
  party: [P(K.pink, pts(3.5, 21, 9.5, 5, 19, 14.5), { cx: 10.5, cy: 13.5 }), L(K.butter, pts(6.6, 13, 12.6, 18.2), 1.6), D(K.butter, 14, 4, 1.4), D(K.mintDeep, 19, 7.5, 1.4), D(K.lavenderDeep, 17.5, 2.6, 1.1), D(K.coral, 21, 12, 1.1)],
  // ── 독바 · 시트 제목용 (크게 쓰는 아이콘) ──
  build: [...isoCubeSoft(10, 7, 14, 7, K.mint, "#E4F4EC", K.mintDeep), F(K.wood, pts(15.2, 7.6, 17.2, 6.6, 22, 16.6, 20, 17.6)), P(K.lavenderDeep, pts(12.4, 4.6, 18.6, 1.6, 20.4, 5.2, 14.2, 8.2))],
  menu: [L(K.inkSoft, pts(8.5, 6.8, 9.5, 4.6, 8.5, 2.4), 1.3), L(K.inkSoft, pts(12.5, 6.8, 13.5, 4.6, 12.5, 2.4), 1.3), L(K.inkSoft, pts(16.5, 6.8, 17.5, 4.6, 16.5, 2.4), 1.3), P(K.butter, pts(4.2, 11, 7, 8.6, 17, 8.6, 19.8, 11), { o: false }), bowlBody(K.pink)],
  staff: [P(K.lavender, pts(4.5, 21.5, 5.6, 15.4, 9, 12.6, 15, 12.6, 18.4, 15.4, 19.5, 21.5), { cx: 12, cy: 17 }), P(K.peach, ngon(7.8, 3.8, 2.2, 6)), P(K.peach, ngon(16.2, 3.8, 2.2, 6)), P(K.peach, ngon(12, 7.6, 4.8, 8, -Math.PI / 8)), D(K.ink, 10.3, 7.8, 0.9), D(K.ink, 13.7, 7.8, 0.9)],
  wardrobe: [P(K.sky, pts(7, 4, 3, 7, 5, 11.8, 7, 10.8)), P(K.sky, pts(17, 4, 21, 7, 19, 11.8, 17, 10.8)), P(K.sky, rect(7, 4, 10, 17.5)), F(K.ivory, pts(10, 4, 14, 4, 12, 7.4)), D(K.lavenderDeep, 12, 11.5, 1), D(K.lavenderDeep, 12, 15, 1)],
  stats: [P(K.pink, rect(3, 13, 5, 8)), P(K.butter, rect(9.5, 8.5, 5, 12.5)), P(K.mintDeep, rect(16, 3.5, 5, 17.5)), L(K.ink, pts(1.5, 21.6, 22.5, 21.6), 1.4)],
  achv: [L(K.honey, pts(6, 5.5, 2.8, 5.5, 3.4, 9.5, 6.8, 11), 1.6), L(K.honey, pts(18, 5.5, 21.2, 5.5, 20.6, 9.5, 17.2, 11), 1.6), P(K.butter, pts(5, 3, 19, 3, 18, 9, 15, 13, 9, 13, 6, 9), { cx: 12, cy: 7.5 }), F(K.honey, rect(10.4, 13, 3.2, 4)), P(K.woodDeep, pts(7, 17, 17, 17, 18, 21.2, 6, 21.2))],
  gear: [P(K.lavender, gearPts(12, 12, 10.6, 7.8, 8)), F(K.ivory, ngon(12, 12, 3.2, 6))],
  store: [P(K.pink, pts(3, 9, 4.8, 3.5, 19.2, 3.5, 21, 9), { cx: 12, cy: 6.5 }), P(K.cream, rect(4.5, 9, 15, 12)), F(K.mint, rect(9.5, 13.5, 5, 7.5)), F(K.sky, rect(6.2, 11.2, 2.6, 2.8)), F(K.sky, rect(15.2, 11.2, 2.6, 2.8))],
  owner: [P(K.lavender, pts(4.5, 21.5, 5.8, 15.2, 9.2, 12.6, 14.8, 12.6, 18.2, 15.2, 19.5, 21.5), { cx: 12, cy: 17 }), P(K.peach, ngon(12, 7.6, 4.6, 8, -Math.PI / 8)), D(K.ink, 10.4, 7.8, 0.9), D(K.ink, 13.6, 7.8, 0.9)],
  // ── 옷장 · 생성창 악세사리·모자 견본 아이콘 ──
  none_slot: [P(K.cream, ngon(12, 12, 8.6, 8, Math.PI / 8)), L(K.inkSoft, pts(7, 17, 17, 7), 1.8)],
  acc_glasses: [F(K.sky, ngon(7.2, 12.2, 4.2, 8)), F(K.sky, ngon(16.8, 12.2, 4.2, 8)), L(K.ink, pts(11.4, 12, 12.6, 12), 1.8)],
  acc_shades: [F(K.slate, ngon(7, 12.2, 4.5, 8)), F(K.slate, ngon(17, 12.2, 4.5, 8)), D(K.ivory, 5.8, 10.6, 1.1, 4), D(K.ivory, 15.8, 10.6, 1.1, 4), L(K.ink, pts(11.2, 11.4, 12.8, 11.4), 2)],
  acc_scarf: [P(K.rose, pts(13, 12, 17.5, 13, 18.5, 21, 13.5, 20), { cx: 15.5, cy: 16.5 }), P(K.pink, rect(4.5, 5.5, 15, 7))],
  acc_bow: [P(K.rose, pts(3.2, 6.4, 11, 12, 3.2, 17.6), { cx: 6.5, cy: 12 }), P(K.rose, pts(20.8, 6.4, 13, 12, 20.8, 17.6), { cx: 17.5, cy: 12 }), P(K.cream, ngon(12, 12, 2.8, 6))],
  acc_bag: [L(K.cocoa, pts(7, 8, 9, 3.5, 15, 3.5, 17, 8), 1.8), P(K.peach, rect(4.2, 7.5, 15.6, 12.5)), F(K.ivory, ngon(12, 13.8, 3.6, 8)), D(K.slate, 12, 13.8, 1.8, 6), D(K.coral, 17, 10, 1.0, 5)],
  acc_pack: [P(K.woodDeep, pts(5.5, 7, 18.5, 7, 19.8, 20.5, 4.2, 20.5), { cx: 12, cy: 14 }), P(K.wood, pts(5.8, 6, 18.2, 6, 17, 11.5, 7, 11.5), { cx: 12, cy: 8.5 }), F(K.mint, rect(8, 13.5, 8, 5)), L(K.cocoa, pts(9.5, 6, 10.5, 3.5, 13.5, 3.5, 14.5, 6), 1.6)],
  acc_mic: [P(K.slate, pts(10, 12, 14, 12, 13.2, 21.5, 10.8, 21.5)), P(K.lavender, ngon(12, 8.2, 5.2, 8)), L(K.ivory, pts(8, 8.2, 16, 8.2), 1.3), D(K.pink, 12, 15.5, 1.2, 4)],
  acc_cape: [P(K.lavenderDeep, pts(8, 4.5, 16, 4.5, 20.5, 20.5, 3.5, 20.5), { cx: 12, cy: 13 }), P(K.pink, pts(9.2, 4.5, 14.8, 4.5, 16.5, 11, 7.5, 11), { cx: 12, cy: 7.5 }), P(K.butter, ngon(12, 6, 2.2, 6))],
  acc_wings: [P(K.sky, pts(11.4, 12.5, 3.2, 4.8, 2.5, 11.2, 6.2, 18.5), { cx: 6.8, cy: 11.8 }), P(K.sky, pts(12.6, 12.5, 20.8, 4.8, 21.5, 11.2, 17.8, 18.5), { cx: 17.2, cy: 11.8 }), D(K.ivory, 7, 10, 1.6, 5), D(K.ivory, 17, 10, 1.6, 5)],
  hat_headset: [L(K.slate, arc(12, 14, 8, 185, 355, 8), 2.4), P(K.mint, rect(2.8, 12.5, 4.4, 7.2)), P(K.mint, rect(16.8, 12.5, 4.4, 7.2))],
  hat_catphone: [L(K.cocoa, arc(12, 15, 7.5, 190, 350, 8), 2.2), P(K.pink, pts(5.4, 9.2, 6.2, 3.5, 9.6, 7.4)), P(K.pink, pts(18.6, 9.2, 17.8, 3.5, 14.4, 7.4)), P(K.rose, rect(3, 13, 4.4, 7)), P(K.rose, rect(16.6, 13, 4.4, 7))],
  hat_beret: [L(K.cocoa, pts(12, 5.5, 12.8, 3.2), 1.8), P(K.rose, pts(3.2, 13.5, 5.5, 7.2, 12, 5.5, 18.5, 7.2, 20.8, 13.5, 18.5, 16.5, 5.5, 16.5), { cx: 12, cy: 11.5 }), F(K.cocoa, rect(5.8, 16.2, 12.4, 2.2))],
  hat_chef: [P(K.ivory, pts(4.5, 13, 4, 8, 8, 4.5, 12, 3.8, 16, 4.5, 20, 8, 19.5, 13), { cx: 12, cy: 9 }), P(K.cream, rect(6.2, 13, 11.6, 6.8)), L(K.inkSoft, pts(9.5, 14.5, 9.5, 18.2), 1.2), L(K.inkSoft, pts(14.5, 14.5, 14.5, 18.2), 1.2)],
  hat_straw: [P(K.butter, pts(2, 16.5, 5.5, 14, 18.5, 14, 22, 16.5, 18, 18.5, 6, 18.5), { cx: 12, cy: 16.2 }), P(K.butter, rect(6.8, 7, 10.4, 7.5)), F(K.mintDeep, rect(6.6, 12.2, 10.8, 2.4))],
  hat_beanie: [P(K.ivory, ngon(12, 4.8, 2.5, 6)), P(K.apricot, pts(5, 15, 6, 8.5, 12, 6.2, 18, 8.5, 19, 15), { cx: 12, cy: 11 }), P(K.peach, rect(4.2, 14.8, 15.6, 4.8))],
  hat_witch: [P(K.lavenderDeep, pts(2.5, 18, 7, 15.8, 17, 15.8, 21.5, 18, 17, 19.8, 7, 19.8), { cx: 12, cy: 17.8 }), P(K.lavenderDeep, pts(6.5, 16, 12.8, 3.5, 17.5, 16), { cx: 12, cy: 12 }), F(K.apricot, rect(7, 13.6, 10, 2.2))],
  hat_santa: [P(K.coral, pts(5.5, 15, 10.5, 5.2, 18, 7.5, 18.5, 15), { cx: 12.5, cy: 11.5 }), P(K.ivory, ngon(19, 9.5, 2.5, 6)), P(K.ivory, rect(4.5, 14.8, 15, 4.6))],
  // 매점 메뉴 전용 그림 (food_<메뉴 id>) — 웹 제미나이 작화 12-08, 매점 카드·한정 메뉴 칩·조리 창이 menuIcon() 으로 쓴다
  food_cup_ramen: [P(K.cream, pts(5.5, 9, 18.5, 9, 16.5, 21.5, 7.5, 21.5)), F(K.coral, pts(6.2, 13.5, 17.8, 13.5, 17.2, 17.5, 6.8, 17.5)), P(K.coral, ngon(12, 9, 6.4, 10, 0, 2.2)), L(K.butter, pts(7.5, 9.2, 9.5, 8.2, 11.5, 9.6, 13.8, 8.2, 16, 9.2), 1.6), P(K.apricot, pts(9.5, 7.2, 13.5, 6.8, 14.2, 8.6, 10, 8.8)), L(K.woodDeep, pts(14.5, 7.5, 20.5, 2.5), 1.5)],
  food_iced_tea: [L(K.rose, pts(14, 7.5, 16.5, 2), 1.6), P(K.sky, pts(6, 7, 18, 7, 16.5, 21.5, 7.5, 21.5)), P(K.peach, pts(6.8, 10.5, 17.2, 10.5, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.ivory, rect(8.2, 11.5, 3.2, 3.2)), P(K.ivory, rect(12.4, 13.2, 3.2, 3.2)), P(K.apricot, ngon(15.5, 7, 2.8, 8))],
  food_jjagyechi: [bowlBody(K.slate), P(K.cocoa, pts(4.4, 11, 7, 8.2, 17, 8.2, 19.6, 11), { o: false }), P(K.butter, pts(6, 10.2, 12.5, 9.2, 18, 10.8, 15.5, 13.5, 9, 13), { cx: 12, cy: 11 }), P(K.ivory, ngon(11.5, 8.8, 3.4, 8, 0, 2.4)), D(K.honey, 11.5, 8.6, 1.5), D(K.mintDeep, 15.5, 9.5, 0.8)],
  food_bungeoppang: [P(K.honey, pts(16.8, 12, 22, 7.2, 20.5, 12, 22, 16.8)), P(K.butter, pts(2.2, 12.2, 6, 7.4, 13.2, 6.8, 17.5, 9.6, 17.5, 14.4, 13.2, 17.2, 6, 16.6), { cx: 10.5, cy: 12 }), L(K.woodDeep, pts(10, 9.5, 11.8, 12, 10, 14.5), 1.4), L(K.woodDeep, pts(13.2, 9.5, 15, 12, 13.2, 14.5), 1.4), D(K.ink, 6.8, 11, 1.1)],
  food_chicken_mayo: [bowlBody(K.wood), P(K.ivory, pts(4.5, 11, 7.2, 8.4, 16.8, 8.4, 19.5, 11), { o: false }), P(K.apricot, ngon(8.5, 9.6, 2.2, 7, 0, 1.6)), P(K.honey, ngon(12.2, 8.8, 2.3, 7, 0, 1.7)), P(K.apricot, ngon(15.5, 9.8, 2.1, 7, 0, 1.6)), L(K.cream, pts(6.2, 10.2, 8.8, 8.2, 11.2, 10.5, 13.8, 8.2, 16.8, 10.2), 1.6)],
  food_eolbaksa: [L(K.mintDeep, pts(14.5, 7, 17.2, 2), 1.6), P(K.sky, pts(6, 7, 18, 7, 16.5, 21.5, 7.5, 21.5)), P(K.mint, pts(6.8, 10.2, 17.2, 10.2, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.ivory, rect(8, 11, 2.8, 2.8)), P(K.ivory, rect(13.2, 11.4, 2.8, 2.8)), P(K.honey, pts(13.2, 11.2, 9.6, 15.8, 12.2, 15.8, 10.8, 20, 14.8, 14.8, 12.2, 14.8), { cx: 12.2, cy: 15.4 })],
  food_ashatchu: [L(K.inkSoft, pts(14, 7, 16.5, 2), 1.6), P(K.sky, pts(6, 7, 18, 7, 16.5, 21.5, 7.5, 21.5)), P(K.peach, pts(7.2, 14.5, 16.8, 14.5, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.cocoa, pts(6.6, 9.6, 17.4, 9.6, 16.8, 14.5, 7.2, 14.5), { o: false }), P(K.ivory, rect(8.4, 10.4, 2.6, 2.6)), P(K.ivory, rect(12.6, 10.8, 2.6, 2.6))],
  food_seasonal_special: [P(K.ivory, ngon(12, 15.5, 9.5, 10, 0, 4.6)), P(K.cream, ngon(12, 15.5, 6.8, 10, 0, 3.2), { o: false }), P(K.pink, pts(6.5, 15, 8.5, 9.5, 15.5, 9.5, 17.5, 15)), P(K.rose, pts(8, 8.2, 11.5, 10, 8, 11.2)), P(K.rose, pts(16, 8.2, 12.5, 10, 16, 11.2)), P(K.butter, starPts(12, 5.2, 3.2, 1.4, 5))],
  food_night_ramen: [P(K.honey, pts(2.2, 12.5, 5.2, 12.5, 5.2, 14.5, 2.2, 14.5)), P(K.honey, pts(18.8, 12.5, 21.8, 12.5, 21.8, 14.5, 18.8, 14.5)), P(K.butter, pts(4.8, 11.5, 19.2, 11.5, 18.2, 20.5, 5.8, 20.5)), P(K.coral, pts(5.4, 11.5, 7.5, 9.2, 16.5, 9.2, 18.6, 11.5), { o: false }), L(K.ivory, pts(7.2, 10.4, 9.6, 9.2, 12, 10.6, 14.4, 9.2, 16.8, 10.4), 1.5), P(K.butter, pts(18.5, 2.5, 15.8, 3.8, 15.4, 6.8, 17.8, 8.4, 20.2, 7.4, 17.8, 6.4, 17.8, 4.4), { cx: 17, cy: 5.5 })],
  food_winter_hotteok: [P(K.wood, ngon(9.2, 14.5, 6.8, 10, 0, 5.6)), P(K.honey, ngon(9.2, 14.5, 4.2, 8, 0, 3.4), { o: false }), L(K.cocoa, pts(6.2, 14.5, 9.2, 13.2, 12.2, 14.8), 1.5), P(K.butter, pts(18.5, 8.5, 22, 5.5, 22, 11.5)), P(K.honey, pts(11.8, 8.5, 14.5, 5.6, 18.8, 6.8, 18.8, 10.2, 14.5, 11.4)), D(K.ink, 14.2, 8, 0.9)],
  food_energy_drink: [P(K.skyDeep, pts(7.5, 4.5, 16.5, 4.5, 16.5, 20.5, 7.5, 20.5)), P(K.cream, pts(8, 3, 16, 3, 16.5, 4.5, 7.5, 4.5)), F(K.mint, pts(7.8, 8.5, 16.2, 6.5, 16.2, 10, 7.8, 12)), P(K.butter, pts(13.2, 8.2, 9.5, 13.4, 12.2, 13.4, 10.6, 18.4, 14.8, 12.6, 12.2, 12.6), { cx: 12.2, cy: 13.2 }), L(K.inkSoft, pts(10.5, 3.8, 13.5, 3.8), 1.4)],
  food_iced_americano: [L(K.ink, pts(14, 7, 16.5, 2), 1.6), P(K.sky, pts(6, 7, 18, 7, 16.5, 21.5, 7.5, 21.5)), P(K.cocoa, pts(6.8, 10, 17.2, 10, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.cream, rect(8.2, 11, 3.2, 3.2)), P(K.cream, rect(12.6, 12.8, 3.2, 3.2)), L(K.ivory, pts(7.2, 9.8, 16.8, 9.8), 1.4)],
  food_hot_americano: [L(K.inkSoft, pts(9, 8, 10.2, 5.6, 9, 3.2), 1.4), L(K.inkSoft, pts(13.4, 8, 14.6, 5.6, 13.4, 3.2), 1.4), P(K.cream, pts(16.4, 11.4, 20.4, 11.6, 21.4, 12.8, 21.4, 16.2, 20.4, 17.6, 16.4, 18.2, 16.4, 16.2, 19.2, 15.8, 19.4, 13.6, 16.4, 13.4)), P(K.cream, pts(5, 9.5, 17.4, 9.5, 16.6, 20.5, 5.8, 20.5)), P(K.cocoa, pts(5.8, 10.2, 16.6, 10.2, 16.4, 12.2, 6, 12.2), { o: false }), L(K.sky, pts(6.2, 16.5, 16.2, 16.5), 1.4)],
  food_summer_bingsu: [bowlBody(K.sky), P(K.ivory, pts(4.5, 11.2, 7.2, 6.2, 12, 3.4, 16.8, 6.2, 19.5, 11.2), { cx: 12, cy: 8.2 }), P(K.cocoa, pts(8, 8.5, 12, 5.2, 16, 8.5, 14.5, 11, 9.5, 11), { cx: 12, cy: 8.6 }), P(K.pink, rect(9.5, 4.2, 2.4, 2)), P(K.ivory, rect(12.2, 4.4, 2.4, 2)), D(K.mintDeep, 12, 3.4, 1)],
  food_winter_odeng: [bowlBody(K.mintDeep), P(K.butter, pts(4.6, 11, 7.2, 9.2, 16.8, 9.2, 19.4, 11), { o: false }), L(K.woodDeep, pts(7, 13.5, 19.5, 3), 1.8), P(K.wood, pts(9, 10.8, 12.2, 7.4, 14.2, 9.2, 11, 12.6)), P(K.peach, pts(12.2, 7.8, 15.4, 4.6, 17.4, 6.4, 14.2, 9.6)), L(K.inkSoft, pts(6.2, 7.2, 7.2, 5.2, 6.2, 3.2), 1.3)],
  food_cheer_chicken: [L(K.woodDeep, pts(17.5, 9.5, 17.5, 2.5), 1.5), P(K.coral, pts(17.5, 2.5, 22, 4.2, 17.5, 6)), P(K.apricot, ngon(8.5, 9.5, 2.8, 7)), P(K.honey, ngon(13.5, 9.2, 2.8, 7)), P(K.coral, pts(4.2, 10.5, 19.8, 10.5, 18.2, 21, 5.8, 21)), F(K.ivory, pts(9.5, 10.5, 14.5, 10.5, 14, 21, 10, 21))],
  food_cheer_ade: [L(K.butter, pts(13.5, 6, 16.2, 1.8), 1.6), P(K.sky, pts(6, 8.5, 18, 8.5, 16.5, 21.5, 7.5, 21.5)), P(K.ivory, pts(5.5, 8.5, 7.2, 4.6, 16.8, 4.6, 18.5, 8.5)), P(K.lavender, pts(6.5, 12.2, 17.5, 12.2, 16.9, 18.2, 7.1, 18.2)), P(K.butter, starPts(12, 15.2, 2.6, 1.2, 5))],
  food_spring_strawberry_latte: [L(K.rose, pts(14.2, 7, 16.8, 2.2), 1.6), P(K.ivory, pts(6, 7.5, 18, 7.5, 16.5, 21.5, 7.5, 21.5)), P(K.pink, pts(6.6, 12, 17.4, 12, 16.6, 17.5, 7.4, 17.5), { o: false }), P(K.rose, pts(7.2, 17.2, 16.8, 17.2, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.coral, pts(10, 5.5, 14, 5.5, 13.5, 9.2, 12, 10.4, 10.5, 9.2)), P(K.mintDeep, pts(9.8, 5.5, 12, 4, 14.2, 5.5, 12, 6.2))],
  food_spring_egg_sandwich: [P(K.wood, pts(3, 18.5, 12.5, 4.5, 21, 18.5)), P(K.ivory, pts(4.5, 17.5, 12.5, 6.2, 19.5, 17.5), { o: false }), P(K.butter, pts(6.2, 16.8, 12.5, 8.8, 17.8, 16.8)), P(K.ivory, ngon(12.2, 14.2, 2.4, 8, 0, 1.7)), D(K.honey, 12.2, 14.2, 1.2), D(K.mintDeep, 9.2, 15.2, 0.9)],
  food_summer_bibim_ramen: [P(K.ivory, ngon(12, 15.5, 9.4, 10, 0, 5.2)), P(K.coral, pts(5.2, 15.2, 7.8, 9.5, 16.2, 9.5, 18.8, 15.2, 15.5, 18.2, 8.5, 18.2), { cx: 12, cy: 13.8 }), L(K.apricot, pts(7.2, 13.8, 10, 12, 12.5, 14.5, 15.2, 12.2, 17, 14), 1.6), P(K.mintDeep, pts(7.5, 9.2, 12, 7.2, 13.2, 9.5, 8.8, 11.2)), P(K.ivory, ngon(14.8, 10.2, 2.4, 8, 0, 1.8)), D(K.butter, 14.8, 10.2, 1.1)],
  food_autumn_goguma: [P(K.cocoa, pts(2.5, 14.5, 5.5, 8.5, 13, 6.5, 19.5, 9, 21.5, 14.5, 17.5, 18.5, 7, 18.5), { cx: 12, cy: 13 }), P(K.butter, pts(9.5, 8.2, 16.5, 9.2, 19.2, 13.8, 15.5, 17.4, 9.5, 16.5, 8.2, 12.2), { cx: 13.5, cy: 13 }), P(K.honey, ngon(13.8, 13, 2.8, 8, 0, 2.2), { o: false }), L(K.inkSoft, pts(11, 5.8, 12, 3.8, 11, 2.2), 1.4), L(K.inkSoft, pts(15.2, 6.2, 16.2, 4.2, 15.2, 2.6), 1.4)],
  food_autumn_hoppang: [P(K.wood, rect(2.6, 16.2, 18.8, 4.8)), L(K.woodDeep, pts(2.8, 18.6, 21.2, 18.6), 1.2), P(K.ivory, arc(9.6, 16.4, 7, 180, 360, 11), { cx: 9.6, cy: 13.2 }), L(K.wood, pts(8.2, 10.6, 9.6, 9.6, 11, 10.6), 1.3), P(K.ivory, arc(16.6, 16.4, 4.8, 180, 360, 9), { cx: 16.6, cy: 14.2 }), P(K.cocoa, arc(16.6, 16.4, 3, 180, 360, 7), { cx: 16.6, cy: 15.2, o: false }), L(K.inkSoft, pts(7.4, 7, 8.4, 5, 7.4, 3), 1.3), L(K.inkSoft, pts(11.4, 7, 12.4, 5, 11.4, 3), 1.3)],
  food_heat_naengmyeon: [P(K.sky, pts(5.2, 9.5, 18.8, 9.5, 16.8, 21.5, 7.2, 21.5)), P(K.skyDeep, ngon(12, 9.5, 6.6, 10, 0, 2.4)), L(K.cocoa, pts(7.2, 10, 9.6, 8.8, 12, 10.2, 14.4, 8.8, 16.6, 10), 1.5), P(K.ivory, rect(7.2, 6.8, 2.8, 2.8)), P(K.ivory, ngon(14.4, 7.8, 2.6, 8, 0, 2)), D(K.butter, 14.4, 7.8, 1.2)],
  food_heat_sikhye: [L(K.woodDeep, pts(14.2, 7.5, 16.5, 2.5), 1.5), P(K.sky, pts(6, 7.5, 18, 7.5, 16.5, 21.5, 7.5, 21.5)), P(K.cream, pts(6.8, 10.5, 17.2, 10.5, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.ivory, ngon(9.2, 11.2, 1.3, 6, 0.3, 0.8), { o: false }), P(K.ivory, ngon(12.2, 10.6, 1.3, 6, -0.3, 0.8), { o: false }), P(K.ivory, ngon(14.8, 11.4, 1.3, 6, 0.2, 0.8), { o: false }), D(K.butter, 12, 15.2, 1.1)],
  food_exam_toast: [P(K.woodDeep, pts(5.2, 8.5, 7.5, 5, 16.5, 5, 18.8, 8.5, 18.4, 20.5, 5.6, 20.5), { cx: 12, cy: 13 }), P(K.cream, pts(6.8, 9.2, 8.5, 6.6, 15.5, 6.6, 17.2, 9.2, 16.8, 19, 7.2, 19), { cx: 12, cy: 13, o: false }), P(K.butter, rect(9.5, 10.5, 5, 5), { o: false }), L(K.coral, arc(12, 13.2, 4.4, 0, 360, 12), 2)],
  food_monsoon_jeon: [P(K.ivory, ngon(12, 14.5, 8.8, 10, 0, 6.2)), P(K.apricot, ngon(12, 14.5, 7.2, 10, 0, 5)), P(K.coral, rect(8.2, 12.2, 2.6, 1.8)), P(K.coral, rect(13.2, 14.8, 2.8, 1.8)), D(K.mintDeep, 13.6, 12.2, 1), P(K.skyDeep, pts(18.5, 2.2, 20.6, 6.2, 18.5, 8, 16.4, 6.2))],
  food_heat_hwachae: [bowlBody(K.pink), P(K.ivory, pts(4.5, 11, 7.2, 8.6, 16.8, 8.6, 19.5, 11), { o: false }), P(K.mintDeep, pts(6.2, 10.6, 12.2, 3.6, 17.8, 10.6)), P(K.coral, pts(7.6, 10.2, 12.2, 4.8, 16.4, 10.2), { o: false }), D(K.ink, 11.2, 8.2, 0.7), D(K.ink, 13.2, 8.6, 0.7), D(K.butter, 8.2, 10.2, 1.1)],
  food_yearend_platter: [P(K.ivory, ngon(12, 14.2, 10.2, 12, 0, 6.4)), P(K.cream, ngon(12, 14.2, 8.2, 10, 0, 4.8), { o: false }), P(K.apricot, ngon(8.8, 14, 3.4, 8, 0, 2.6)), P(K.butter, pts(12.2, 11.2, 18, 12.6, 15.2, 16.4)), P(K.mint, ngon(14.8, 15.8, 2.2, 7)), P(K.coral, ngon(12, 16.8, 1.8, 7)), P(K.butter, starPts(12, 5.2, 3, 1.3, 5))],
  food_boreum_ogokbap: [P(K.butter, ngon(18.2, 5.5, 3.2, 10)), bowlBody(K.woodDeep), P(K.cream, pts(4.5, 11, 7.5, 7.4, 16.5, 7.4, 19.5, 11), { o: false }), D(K.cocoa, 8.8, 9.6, 1.1), D(K.honey, 12, 8.6, 1.1), D(K.coral, 14.8, 9.8, 1.1), D(K.inkSoft, 10.6, 10.6, 0.9)],
  food_dongji_patjuk: [bowlBody(K.wood), P(K.cocoa, pts(4.5, 11, 7.2, 8.4, 16.8, 8.4, 19.5, 11), { o: false }), P(K.ivory, ngon(8.6, 9.8, 1.8, 8)), P(K.ivory, ngon(12.2, 8.8, 1.9, 8)), P(K.ivory, ngon(15.6, 10, 1.8, 8)), L(K.inkSoft, pts(10, 6.2, 11, 4.2, 10, 2.5), 1.3)],
  food_xmas_cake: [P(K.ivory, ngon(12, 15.5, 9.5, 10, 0, 4.6)), P(K.cream, ngon(12, 15.5, 6.8, 10, 0, 3.2), { o: false }), P(K.rose, ngon(8.2, 10.4, 2, 8)), P(K.rose, ngon(12, 9.4, 2.2, 8)), P(K.rose, ngon(15.8, 10.4, 2, 8)), P(K.mintDeep, pts(11, 7.2, 12, 5.4, 13, 7.2)), P(K.butter, starPts(12, 4.2, 2.4, 1.1, 5))],
  food_newyear_tteokguk: [bowlBody(K.skyDeep), P(K.cream, pts(4.5, 11, 7.2, 8.6, 16.8, 8.6, 19.5, 11), { o: false }), P(K.ivory, ngon(8.4, 9.8, 2.1, 8, -0.3, 1.3)), P(K.ivory, ngon(15.4, 9.8, 2.1, 8, 0.3, 1.3)), P(K.butter, pts(10, 8.2, 14, 8.2, 12, 10.6)), D(K.mintDeep, 12, 10.6, 0.9)],
  food_hidden_jjapaguri: [bowlBody(K.lavender), P(K.cocoa, pts(4.4, 11, 6.5, 7.8, 12, 6.6, 17.5, 7.8, 19.6, 11), { cx: 12, cy: 9.6 }), L(K.wood, pts(5.6, 10.4, 8, 9.2, 10.4, 10.6, 12.8, 9.2, 15.2, 10.6, 18, 9.6), 1.2), L(K.coral, pts(6.4, 8.8, 8.8, 7.6, 11, 9, 13.4, 7.6, 16.6, 8.8), 1.6), P(K.apricot, ngon(9, 5.4, 2.8, 6)), F(K.peach, pts(9, 3.1, 10.92, 4.2, 9, 5.3, 7.08, 4.2), { o: false }), P(K.apricot, ngon(15.2, 6, 2.8, 6)), F(K.peach, pts(15.2, 3.7, 17.12, 4.8, 15.2, 5.9, 13.28, 4.8), { o: false })],
  food_hidden_cheese_bomb: [bowlBody(K.coral), P(K.butter, pts(4, 11, 7, 7.4, 17, 7.4, 20, 11, 18.8, 15.2, 15.2, 13.5, 12, 16.6, 8.8, 13.5, 5.2, 15.2), { cx: 12, cy: 11 }), P(K.honey, pts(7.5, 9.5, 12, 8, 16.5, 9.5, 12, 12), { o: false }), D(K.coral, 12, 9.6, 1.1), L(K.woodDeep, pts(15, 6.8, 20.5, 2.4), 1.5)],
  food_hidden_buldak_coolpis: [P(K.coral, pts(3, 12.5, 15, 12.5, 13.6, 20.5, 4.4, 20.5)), P(K.apricot, pts(5.2, 12.5, 7.5, 7.2, 9.2, 9.6, 11.2, 6, 13, 12.5), { cx: 9, cy: 10.5 }), P(K.butter, pts(7.4, 12.5, 9, 9.2, 10.8, 12.5), { o: false }), P(K.peach, rect(15.2, 9.5, 6.2, 11)), P(K.ivory, pts(15.2, 9.5, 16.6, 6.8, 20, 6.8, 21.4, 9.5)), F(K.butter, rect(15.6, 13.5, 5.4, 3.2))],
  food_hidden_egg_ramen: [P(K.coral, pts(2.5, 11.5, 15.5, 11.5, 14, 20.2, 4, 20.2)), P(K.apricot, pts(3.2, 11.5, 5.5, 8.8, 12.5, 8.8, 14.8, 11.5), { o: false }), P(K.ivory, ngon(9, 9.4, 3.2, 8, 0, 2.2)), D(K.honey, 9, 9.2, 1.4), P(K.ivory, ngon(18.5, 17.2, 4, 8, 0, 2.6)), P(K.butter, rect(16.6, 16, 3.6, 2)), L(K.woodDeep, pts(11.5, 7.5, 17.5, 2.5), 1.5)],

  // 오락기 미니게임 「알바냥의 매점 러시」 재료·메뉴 (2026-12-10, 옛 16px 픽셀 음식 그림·이모지 대체)
  mg_jjajang: [L(K.woodDeep, pts(13.5, 9.5, 20.5, 2.2), 1.6), bowlBody(K.ivory), P("#6E4B3A", pts(4.4, 11, 7, 8.4, 17, 8.4, 19.6, 11), { o: false }), L(K.butter, pts(7, 10.4, 9.5, 9.4, 12, 10.4, 14.5, 9.4, 17, 10.4), 1.1), D(K.mintDeep, 13.8, 9.2, 0.8)],
  mg_tteok: [P(K.cream, ngon(12, 15.5, 10, 10, 0, 5.2)), P(K.coral, ngon(12, 14.8, 7.6, 10, 0, 3.6), { o: false }), P(K.ivory, ngon(8, 13.6, 2.9, 8, 0, 1.4)), P(K.ivory, ngon(13.2, 12.6, 2.9, 8, 0.3, 1.4)), P(K.ivory, ngon(12.6, 16.4, 2.9, 8, -0.2, 1.4)), D(K.mintDeep, 16.6, 15, 0.8)],
  mg_skewer: [L(K.woodDeep, pts(4, 20, 20.5, 3.5), 1.5), P(K.ivory, ngon(7.8, 16.2, 2.8, 8, 0.8, 2)), P(K.coral, ngon(11.4, 12.6, 3, 8, 0.8, 2.1)), P(K.ivory, ngon(15, 9, 2.8, 8, 0.8, 2)), D(K.apricot, 11.8, 11.8, 0.9)],
  mg_cheese: [P(K.butter, pts(3, 17.5, 20, 7, 21, 17.5), { cx: 15, cy: 14 }), F(K.honey, pts(3, 17.5, 21, 17.5, 21, 20.5, 3, 20.5)), D(K.honey, 13.5, 14.5, 1.3), D(K.honey, 17.8, 12.2, 1), D(K.honey, 18, 16, 0.8)],
  mg_cider: [P(K.mint, pts(8, 5.5, 16, 5.5, 16.5, 20.5, 7.5, 20.5)), P(K.mintDeep, rect(9.6, 2.6, 4.8, 3)), F(K.ivory, pts(8.1, 10, 15.9, 10, 16.1, 14, 7.9, 14)), D(K.sky, 10.5, 17, 0.9), D(K.sky, 13.2, 18.2, 0.7), D(K.sky, 12.6, 16, 0.6)],
  mg_peachtea: [L(K.inkSoft, pts(14, 7, 16.5, 2), 1.6), P(K.sky, pts(6, 7, 18, 7, 16.5, 21.5, 7.5, 21.5)), P(K.peach, pts(6.8, 10, 17.2, 10, 16.2, 20.8, 7.8, 20.8), { o: false }), P(K.apricot, ngon(18.4, 8, 3.2, 8)), L(K.mintDeep, pts(18.4, 4.8, 19.6, 3.4), 1.3)],
  mg_cheese_tteok: [bowlBody(K.coral), P(K.apricot, pts(4.4, 11, 7, 8.4, 17, 8.4, 19.6, 11), { o: false }), P(K.ivory, ngon(8.8, 9.8, 2.6, 8, 0, 1.3)), P(K.ivory, ngon(14.6, 9.6, 2.6, 8, 0.3, 1.3)), P(K.butter, pts(9, 8.2, 13, 7.4, 16, 8.6, 13.4, 11.4, 11.6, 10, 10, 11.2), { cx: 12.4, cy: 9.2 })],
  mg_redbean: [bowlBody(K.cream), P("#8C4A44", pts(4.4, 11, 7, 7.6, 17, 7.6, 19.6, 11), { o: false }), D("#B4655C", 8.6, 9.6, 1.3), D("#B4655C", 12, 8.6, 1.3), D("#B4655C", 15.4, 9.6, 1.3), D(K.ivory, 11.4, 8.2, 0.5, 4)],
  mg_flip: [L(K.lavenderDeep, arc(12, 12, 7.5, 200, 340, 7), 2.4), P(K.lavenderDeep, pts(19.8, 7.2, 20.6, 13.4, 15.2, 10.6)), L(K.mintDeep, arc(12, 12, 7.5, 20, 160, 7), 2.4), P(K.mintDeep, pts(4.2, 16.8, 3.4, 10.6, 8.8, 13.4))],
  mg_cheese_skewer: [L(K.woodDeep, pts(4, 20, 20.5, 3.5), 1.5), P(K.ivory, ngon(7.8, 16.2, 2.8, 8, 0.8, 2)), P(K.coral, ngon(11.4, 12.6, 3, 8, 0.8, 2.1)), P(K.ivory, ngon(15, 9, 2.8, 8, 0.8, 2)), P(K.butter, pts(9, 10.6, 16.8, 6.4, 15.8, 11.4, 13.6, 10.4, 12.8, 14.6, 11.4, 12), { cx: 13, cy: 10.4 })],
};

/** 큰 아이콘(독바·시트 제목) — 기본 크기 차이만 있고 그리는 방식은 같다 */
export const LARGE_ICONS = new Set(["build", "menu", "staff", "wardrobe", "stats", "achv", "gear"]);
export const ICON_IDS = Object.freeze(Object.keys(ICONS));

export function hasIcon(id) {
  return Object.prototype.hasOwnProperty.call(ICONS, id);
}

/** 기본 표시 크기(px). 실제 크기는 배율 × 기본 크기, 문맥별 CSS 가 덮어쓸 수 있다 */
export function iconSize(id) {
  return LARGE_ICONS.has(id) ? 18 : 14;
}

/** 배율: 벡터라 정수일 필요는 없다 (0.5–4) */
export function iconScale(scale) {
  const s = Number(scale);
  return Math.max(0.5, Math.min(4, Number.isFinite(s) && s > 0 ? s : 1));
}

// ── 색 계산 ─────────────────────────────────────────────────────
const hex2rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgb2hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
function mix(a, b, t) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/** 면 밝기: k ∈ [-1, 1] (1 = 햇빛을 정면으로) → 밝은 면은 아이보리 쪽, 그늘 면은 플럼 쪽 */
export function facetShade(base, k) {
  return k >= 0 ? mix(base, K.ivory, 0.42 * k) : mix(base, K.ink, 0.2 * -k);
}

const f = (n) => String(Math.round(n * 100) / 100);
const d = (p) => `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;

function centroid(p) {
  let x = 0, y = 0;
  for (const q of p) { x += q[0]; y += q[1]; }
  return [x / p.length, y / p.length];
}

/** 한 아이콘의 면 목록: [{ d, fill, stroke? }] — 테스트·SVG 공용 */
export function iconFacets(id) {
  const parts = ICONS[id];
  if (!parts) return [];
  const out = [];
  for (const part of parts) {
    if (part.t === "line") {
      out.push({ kind: "line", d: `M${part.p.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}`, stroke: part.c, w: part.w });
      continue;
    }
    const outline = part.o !== false;
    if (outline) out.push({ kind: "outline", d: d(part.p), fill: part.c });
    if (part.t === "flat") {
      // 외곽선 위를 같은 면으로 덮는다: 면 분할 다각형(P)처럼 테두리 안쪽 절반이 가려져 모든 아이콘의 테두리 굵기가 같아진다
      // (12-14 사용자 「운영 아이콘 네모만 선이 굵다」: 덮지 않으면 같은 2.1 이 두 배로 보였다)
      out.push({ kind: "facet", d: d(part.p), fill: part.c });
      continue;
    }
    const [cx, cy] = part.cx != null ? [part.cx, part.cy] : centroid(part.p);
    const n = part.p.length;
    for (let i = 0; i < n; i++) {
      const a = part.p[i], b = part.p[(i + 1) % n];
      const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
      const len = Math.hypot(mx, my) || 1;
      const k = (mx / len) * LIGHT[0] + (my / len) * LIGHT[1];
      out.push({ kind: "facet", d: d([[cx, cy], a, b]), fill: facetShade(part.c, k) });
    }
  }
  return out;
}

const svgCache = new Map();
/** SVG 마크업 (24×24 뷰박스, 크기 = 기본 크기 × 배율) */
export function iconSVG(id, scale = 1) {
  const s = iconScale(scale);
  const key = `${id}@${s}`;
  if (svgCache.has(key)) return svgCache.get(key);
  const px = Math.round(iconSize(id) * s);
  const body = iconFacets(id).map((x) => {
    if (x.kind === "line") return `<path d="${x.d}" fill="none" stroke="${x.stroke}" stroke-width="${x.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (x.kind === "outline") return `<path d="${x.d}" fill="${x.fill}" stroke="${K.ink}" stroke-width="2.1" stroke-linejoin="round"/>`;
    return `<path d="${x.d}" fill="${x.fill}" stroke="${x.fill}" stroke-width=".35" stroke-linejoin="round"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-1 -1 26 26" aria-hidden="true" focusable="false">${body}</svg>`;
  svgCache.set(key, svg);
  return svg;
}

/** DOM 아이콘 요소 */
export function iconEl(id, scale = 1, extraClass = "") {
  const s = iconScale(scale);
  const el = document.createElement("i");
  el.className = `lp-icon ${extraClass}`.trim();
  el.dataset.icon = id;
  el.dataset.s = String(s);
  if (LARGE_ICONS.has(id)) el.classList.add("is-large");
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = hasIcon(id) ? iconSVG(id, s) : "";
  return el;
}

/** 버튼·라벨 내용 = 아이콘 + 텍스트 */
export function setIconLabel(el, id, text, scale = 1) {
  if (!el) return el;
  if (id && hasIcon(id)) {
    const label = document.createElement("span");
    label.className = "lp-label";
    label.textContent = text || "";
    el.replaceChildren(iconEl(id, scale), ...(text ? [label] : []));
  } else el.textContent = text;
  return el;
}

/** HTML 안의 <i class="lp-icon" data-icon="..." data-s="1"> 를 채운다 */
export function hydrateIcons(root = document) {
  for (const el of root.querySelectorAll("i.lp-icon[data-icon]")) {
    if (el.firstChild) continue;
    const s = iconScale(el.dataset.s || 1);
    el.dataset.s = String(s);
    if (LARGE_ICONS.has(el.dataset.icon)) el.classList.add("is-large");
    el.innerHTML = iconSVG(el.dataset.icon, s);
    el.setAttribute("aria-hidden", "true");
  }
}
