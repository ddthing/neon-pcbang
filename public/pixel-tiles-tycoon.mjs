// 길모퉁이 PC방 16×16 픽셀 타일 (Step 2: 공사 바리케이드 펜스 · 포장 박스 · 도트 접지 그림자).
// 모든 색상은 art/palette/palette.json 16색만 사용한다 (외곽선 #3B2820 통일).

export const TILE_PALETTE = {
  k: "#3B2820", // ink
  o: "#6B5B7B", // outline-b
  c: "#F7EFE5", // cream
  w: "#FFF3E4", // cream-hi
  l: "#ECD9C0", // wood-light
  m: "#E3CCA8", // wood-mid
  d: "#CFA882", // wood-dark
  p: "#F4C2D7", // baby-pink
  P: "#F2A2B8", // pink-shade
  v: "#C8B6E2", // lavender
  V: "#9987BA", // lavender-shade
  y: "#FFD166", // gold
  Y: "#FFE082", // gold-hi
  g: "#C9963A", // gold-dark
  n: "#9ED4B1", // mint
  N: "#7AB885", // mint-dark
};

// prettier-ignore
export const TILES_16 = {
  // 가로 나무 공사 바리케이드 펜스 (3/4 윗면 + 정면 목재 + 노랑 안전 띠)
  fence_h: [
    "................",
    "................",
    "kkkkkkkkkkkkkkkk",
    "llwllllllwllllll",
    "mmyyymmmmyyymmmm",
    "ddgggddddgggdddd",
    "kkkkkkkkkkkkkkkk",
    "..kmdk....kmdk..",
    "..kmdk....kmdk..",
    "kkkkkkkkkkkkkkkk",
    "lllmmllllllmmlll",
    "dddddddddddddddd",
    "kkkkkkkkkkkkkkkk",
    "..kddk....kddk..",
    "..kddk....kddk..",
    "..kkkk....kkkk..",
  ],
  // 세로 나무 공사 바리케이드 펜스 (3/4 기둥 + 측면 가로대)
  fence_v: [
    ".....kkkkkk.....",
    ".....klwwlk.....",
    ".....kmmmmk.....",
    ".....kddddk.....",
    ".....kkkkkk.....",
    "......kmdk......",
    "......kygk......",
    "......kmdk......",
    ".....kkkkkk.....",
    ".....klmmlk.....",
    ".....kddddk.....",
    ".....kkkkkk.....",
    "......kmdk......",
    "......kygk......",
    "......kddk......",
    "......kkkk......",
  ],
  // 모서리 튼튼한 나무 말뚝 (3/4 윗캡 + 안전 띠 + 받침)
  fence_post: [
    "................",
    "....kkkkkkkk....",
    "....kYyyyyYk....",
    "....kggggggk....",
    "....kkkkkkkk....",
    "....klwllmlk....",
    "....kmmmmddk....",
    "....kmmmmddk....",
    "....kmyygddk....",
    "....kmmmmddk....",
    "....kdddddkk....",
    "....kdddddkk....",
    "...kkdddddkkk...",
    "...kllmmmmddk...",
    "...kddddddddk...",
    "...kkkkkkkkkk...",
  ],
  // 포장 박스 2단 쌓기 (3/4 윗면 + 정면 명암 + 테이프)
  crate_stack: [
    "...kkkkkkkkkk...",
    "...klllccmmmk...",
    "...klllccmmmk...",
    "...kkkkkkkkkk...",
    "...kmmmccdddk...",
    "...kmmmggdddk...",
    ".kkkkkkkkkkkkkk.",
    ".klllllcclllllk.",
    ".kmmmmmcmmmmmmk.",
    ".kkkkkkkkkkkkkk.",
    ".kmmmmmcmmddddk.",
    ".kmmmmmgmmddddk.",
    ".kmmmmmmmmddddk.",
    ".kddddddddddddk.",
    ".kddddddddddddk.",
    ".kkkkkkkkkkkkkk.",
  ],
  // 포장 박스 단품 (3/4 뚜껑 + 테이프 + 측명암)
  crate_small: [
    "................",
    "................",
    "................",
    "..kkkkkkkkkkkk..",
    "..kllllccllllk..",
    "..kllllccllllk..",
    "..kmmmmccmmmmk..",
    "..kkkkkkkkkkkk..",
    "..kmmmmccddddk..",
    "..kmmmmggddddk..",
    "..kmmmmmmddddk..",
    "..kmmmmmmddddk..",
    "..kddddddddddk..",
    "..kddddddddddk..",
    "..kkkkkkkkkkkk..",
    "................",
  ],
  // 공사중 미니 고깔(안전콘) — 팔레트 골드/크림 3단 명암
  cone_small: [
    "................",
    "................",
    "................",
    ".......kk.......",
    "......kYYk......",
    "......kygk......",
    ".....kYyygk.....",
    ".....kwwcck.....",
    "....kYyyyygk....",
    "....kggggggk....",
    "...kwwccccddk...",
    "...kyyyyyyggk...",
    "..kggggggggggk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
  ],
};

const runCache = new Map();

/** 16×16 타일을 가로 동일색 런 배열 [{x, y, w, c}]로 압축 캐싱 */
export function tileRuns(id) {
  if (runCache.has(id)) return runCache.get(id);
  const grid = TILES_16[id];
  if (!grid) return [];
  const runs = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || !TILE_PALETTE[ch]) { x++; continue; }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      runs.push({ x, y, w: end - x, c: TILE_PALETTE[ch] });
      x = end;
    }
  });
  runCache.set(id, runs);
  return runs;
}

/** 16×16 타일을 1:1 월드 픽셀 정수 좌표에 그린다 */
export function drawTile16(ctx, id, x, y) {
  const ox = Math.round(x);
  const oy = Math.round(y);
  for (const run of tileRuns(id)) {
    ctx.fillStyle = run.c;
    ctx.fillRect(ox + run.x, oy + run.y, run.w, 1);
  }
}

/**
 * 1px 계단형 도트 접지 그림자 (타원/블러 대신 픽셀아트 표준 계단형 사각).
 * cx, cy = 접지 중심, rx = 반폭(>=3), ry = 반높이(>=1).
 */
export function drawDotShadow(ctx, cx, cy, rx = 8, ry = 2, color = "rgba(59, 40, 32, 0.22)") {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const halfW = Math.max(3, Math.round(rx));
  const halfH = Math.max(1, Math.round(ry));
  ctx.fillStyle = color;
  if (halfH <= 1) {
    ctx.fillRect(ix - halfW + 1, iy - 1, (halfW - 1) * 2, 1);
    ctx.fillRect(ix - halfW, iy, halfW * 2, 1);
    ctx.fillRect(ix - halfW + 1, iy + 1, (halfW - 1) * 2, 1);
    return;
  }
  for (let dy = -halfH; dy <= halfH; dy++) {
    const edge = Math.abs(dy) === halfH ? 2 : Math.abs(dy) === halfH - 1 ? 1 : 0;
    const w = Math.max(2, (halfW - edge) * 2);
    ctx.fillRect(ix - Math.floor(w / 2), iy + dy, w, 1);
  }
}
