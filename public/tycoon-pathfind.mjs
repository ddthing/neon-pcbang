// 16px 타일 그리드 기반 A* 길찾기 (50×35) — 울타리·카운터·가구 자동 우회
// 순수 ESM (브라우저 런타임 & Node 단위 테스트 공용)

const WORLD_W = 800;
const WORLD_H = 560;
const TILE = 16;
const COLS = WORLD_W / TILE; // 50
const ROWS = WORLD_H / TILE; // 35

const DIRS = [
  [1, 0, 10],
  [-1, 0, 10],
  [0, 1, 10],
  [0, -1, 10],
  [1, 1, 14],
  [1, -1, 14],
  [-1, 1, 14],
  [-1, -1, 14],
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const furnitureRotation = (rot) => Number.isInteger(rot) && rot >= 0 && rot < 4 ? rot : 0;

export function furnitureFootprint(def, rot) {
  const w = def?.w || 1, h = def?.h || 1;
  return furnitureRotation(rot) % 2 ? { w: h, h: w } : { w, h };
}

export const blocksFurnitureWalk = (def) => def && def.category !== "rug" && def.id !== "partition" && def.id !== "partition2";

export function worldToTile(x, y) {
  return {
    tx: clamp(Math.floor(x / TILE), 0, COLS - 1),
    ty: clamp(Math.floor(y / TILE), 0, ROWS - 1),
  };
}

export function tileToWorld(tx, ty) {
  return {
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  };
}

function tileIdx(tx, ty) {
  return ty * COLS + tx;
}

/** 타일 중심이 사각형 내부(엄격 interior)에 포함되면 차단 처리 -> 인접 복도 16px 통로 보존 */
function blockRectInterior(cells, rect, pad = 0) {
  const x0 = rect.x + pad;
  const y0 = rect.y + pad;
  const x1 = rect.x + rect.w - pad;
  const y1 = rect.y + rect.h - pad;
  const minTx = clamp(Math.floor(x0 / TILE), 0, COLS - 1);
  const maxTx = clamp(Math.floor(x1 / TILE), 0, COLS - 1);
  const minTy = clamp(Math.floor(y0 / TILE), 0, ROWS - 1);
  const maxTy = clamp(Math.floor(y1 / TILE), 0, ROWS - 1);
  for (let ty = minTy; ty <= maxTy; ty++) {
    const cy = ty * TILE + TILE / 2;
    if (cy <= y0 || cy >= y1) continue;
    for (let tx = minTx; tx <= maxTx; tx++) {
      const cx = tx * TILE + TILE / 2;
      if (cx > x0 && cx < x1) {
        cells[tileIdx(tx, ty)] = 1;
      }
    }
  }
}

/** 책상 판정 여유 (px): 칸 중심이 책상에서 이만큼 안에 들면 막는다 */
const DESK_PAD = 6;

/** 좌석 목록 → 책상 판 사각형 (월드 px). 길드 좌석(gd-)은 원형 테이블 하나 */
export function deskRects(seats) {
  const out = [];
  let guild = false;
  for (const s of seats || []) {
    if (!Number.isFinite(s?.deskX) || !Number.isFinite(s?.deskY)) continue;
    if (String(s.id).startsWith("gd-")) { guild = true; continue; }
    const vertical = s.dir === "left" || s.dir === "right";
    out.push({ x: s.deskX, y: s.deskY, w: vertical ? 20 : 32, h: vertical ? 32 : 24 });
  }
  // 렌더러 GUILD_TABLE (중심 304,306 · 반지름 2.5칸=40px) 안쪽 사각형
  if (guild) out.push({ x: 304 - 28, y: 306 - 28, w: 56, h: 56 });
  return out;
}

/**
 * 현재 매장 상태의 이동 가능 타일 그리드를 생성한다. (0 = 통행 가능, 1 = 장애물)
 * @param {object} state
 * @param {{ zones: Array, counterBox: object, entrance: object, kitchenAnchor: object, furnitureCatalog: Array }} layout
 */
export function buildNavGrid(state, layout) {
  const { zones, counterBox, fixedObstacles, entrance, kitchenAnchor, furnitureCatalog, activeSeats } = layout;
  const cells = new Uint8Array(COLS * ROWS);

  // 1. 외벽 (상단 벽 ty<=2, 하단 벽 ty>=34, 좌우 벽 tx=0 / tx=49)
  for (let tx = 0; tx < COLS; tx++) {
    cells[tileIdx(tx, 0)] = 1;
    cells[tileIdx(tx, 1)] = 1;
    cells[tileIdx(tx, 2)] = 1;
    cells[tileIdx(tx, ROWS - 1)] = 1;
  }
  for (let ty = 0; ty < ROWS; ty++) {
    cells[tileIdx(0, ty)] = 1;
    cells[tileIdx(COLS - 1, ty)] = 1;
  }

  // 2. 잠긴 구역 공사 울타리
  const unlocked = new Set(state?.unlockedZones || ["starter"]);
  for (const z of zones || []) {
    if (!unlocked.has(z.id)) {
      blockRectInterior(cells, z.rect, 0);
    }
  }

  // 3. 매점(카운터·주방): 통째로 막고 서쪽 입구 한 줄만 연다. 계산대(COUNTER_CHECKOUT_POINT, 상자 바로 서쪽)
  //    → 입구 → 조리 위치(KITCHEN_ANCHOR)가 한 줄로 이어져 정산·조리 사이를 몇 걸음에 오간다.
  //    북쪽은 손님 픽업 카운터(막힘)라 손님이 주방을 가로지르지 않는다.
  if (counterBox) {
    blockRectInterior(cells, counterBox, 0);
    const laneTy = clamp(Math.floor((counterBox.y + 24) / TILE), 3, ROWS - 2);
    const laneMinTx = clamp(Math.floor(counterBox.x / TILE), 1, COLS - 2);
    const laneMaxTx = clamp(Math.floor((counterBox.x + 47) / TILE), 1, COLS - 2);
    for (let tx = laneMinTx; tx <= laneMaxTx; tx++) {
      cells[tileIdx(tx, laneTy)] = 0;
    }
  }
  // 3.5 고정 소품 충돌 (오락기 열·주방 뒤 작업대·먹자리 바/테이블/셀프 코너). 목록은 엔진 FIXED_OBSTACLES 가 원본.
  const staticObstacles = fixedObstacles || [];
  for (const ob of staticObstacles) {
    blockRectInterior(cells, ob, 0);
  }

  // 3.6 PC 책상 (12-11 노션 「캐릭터가 책상 뚫고 지나감」): 지금 쓰는 좌석의 책상 판을 막는다.
  //     크기는 렌더러 seatLayout 과 같다(가로 32×24 · 세로 20×32). 좌석(의자) 칸은 5번에서 다시 연다.
  //     길드 원형 테이블(gd-)은 책상 사각형이 서로 겹쳐 원으로 다시 그리므로 테이블 원을 덮는 사각형으로 막는다.
  //     책상 가장자리가 칸에 반쯤 걸친 경우도 막도록 사방 DESK_PAD 만큼 넓혀 판정한다.
  const desks = [];
  for (const z of zones || []) {
    if (!unlocked.has(z.id)) continue;
    const seats = activeSeats ? activeSeats(state, z) : z.seats || [];
    for (const desk of deskRects(seats)) {
      desks.push(desk);
      blockRectInterior(cells, desk, -DESK_PAD);
    }
  }
  const onDesk = (px, py) => desks.some((d) => px >= d.x && px < d.x + d.w && py >= d.y && py < d.y + d.h);

  // 4. 배치된 입체 가구 (rug 와 통로용 방음 파티션은 통과 가능, 일반 prop 만 차단)
  const furnMap = new Map((furnitureCatalog || []).map((f) => [f.id, f]));
  for (const p of state?.placedFurniture || []) {
    const def = furnMap.get(p.itemId);
    if (!blocksFurnitureWalk(def)) continue;
    const { w, h } = furnitureFootprint(def, p.rot);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const tx = p.tx + dx;
        const ty = p.ty + dy;
        if (tx > 0 && tx < COLS - 1 && ty > 2 && ty < ROWS - 1) {
          cells[tileIdx(tx, ty)] = 1;
        }
      }
    }
  }

  // 5. 핵심 앵커(출입구·키친·해금 좌석 위치)는 항상 통행 가능하도록 보장
  const openPixel = (px, py) => {
    const { tx, ty } = worldToTile(px, py);
    cells[tileIdx(tx, ty)] = 0;
  };
  if (entrance) {
    openPixel(entrance.x, entrance.y);
    openPixel(entrance.x - 16, entrance.y);
    openPixel(entrance.x + 16, entrance.y);
    const et = worldToTile(entrance.x, entrance.y);
    if (et.ty < ROWS) cells[tileIdx(et.tx, ROWS - 1)] = 0;
  }
  if (kitchenAnchor) {
    openPixel(kitchenAnchor.x, kitchenAnchor.y);
  }
  for (const z of zones || []) {
    if (!unlocked.has(z.id)) continue;
    for (const seat of [...(z.seats || []), ...(z.extraSeats || [])]) {
      openPixel(seat.x, seat.y);
      // 의자 아래 한 칸도 연다. 단 그 칸이 책상 판이면(아래를 보는 좌석) 열지 않는다 — 책상에 구멍이 나던 것
      const below = Math.min(WORLD_H - 24, seat.y + 12);
      if (!onDesk(seat.x, below)) openPixel(seat.x, below);
    }
  }

  return { cols: COLS, rows: ROWS, tile: TILE, cells };
}

export function isWalkableTile(grid, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= grid.cols || ty >= grid.rows) return false;
  return grid.cells[tileIdx(tx, ty)] === 0;
}

export function isWalkablePixel(grid, x, y) {
  const { tx, ty } = worldToTile(x, y);
  return isWalkableTile(grid, tx, ty);
}

/** 목표/시작 타일이 장애물 위일 때 가장 가까운 통행 가능 타일을 찾는다. */
export function nearestWalkableTile(grid, tx, ty, maxRadius = 10) {
  const sx = clamp(tx, 0, grid.cols - 1);
  const sy = clamp(ty, 0, grid.rows - 1);
  if (isWalkableTile(grid, sx, sy)) return { tx: sx, ty: sy };
  let best = null;
  let bestDist2 = Infinity;
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = sx + dx;
        const ny = sy + dy;
        if (!isWalkableTile(grid, nx, ny)) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          best = { tx: nx, ty: ny };
        }
      }
    }
    if (best) return best;
  }
  return { tx: sx, ty: sy };
}

/** 일직선 중복 웨이포인트 제거로 자연스러운 이동 경로 생성 */
function simplifyPath(points) {
  if (points.length <= 2) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = out[out.length - 1];
    const b = points[i];
    const c = points[i + 1];
    const dx1 = b.x - a.x;
    const dy1 = b.y - a.y;
    const dx2 = c.x - b.x;
    const dy2 = c.y - b.y;
    if (dx1 * dy2 !== dy1 * dx2) {
      out.push(b);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

let scratch = null;

/** 한 지점에서 걸어서 닿는 타일 표시 (1 = 닿음). findPath 와 같은 규칙(대각선은 양옆이 뚫려야 함)이라 상하좌우만 봐도 같다 */
export function reachableTiles(grid, x, y) {
  const seen = new Uint8Array(grid.cols * grid.rows);
  const raw = worldToTile(x, y);
  const start = nearestWalkableTile(grid, raw.tx, raw.ty);
  if (!isWalkableTile(grid, start.tx, start.ty)) return seen;
  const stack = [tileIdx(start.tx, start.ty)];
  seen[stack[0]] = 1;
  while (stack.length) {
    const cur = stack.pop();
    const cx = cur % grid.cols;
    const cy = (cur - cx) / grid.cols;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DIRS[d][0];
      const ny = cy + DIRS[d][1];
      if (!isWalkableTile(grid, nx, ny)) continue;
      const nid = tileIdx(nx, ny);
      if (seen[nid]) continue;
      seen[nid] = 1;
      stack.push(nid);
    }
  }
  return seen;
}

/**
 * A* 경로 탐색. 월드 픽셀 좌표 배열 `[{ x, y }, ...]` 를 반환한다.
 * 출발점은 제외하고 다음 이동 지점부터 최종 목적지까지 반환.
 */
export function findPath(grid, sx, sy, tx, ty) {
  const startRaw = worldToTile(sx, sy);
  const goalRaw = worldToTile(tx, ty);
  const start = nearestWalkableTile(grid, startRaw.tx, startRaw.ty);
  const goalExactWalkable = isWalkableTile(grid, goalRaw.tx, goalRaw.ty);
  const goal = goalExactWalkable ? goalRaw : nearestWalkableTile(grid, goalRaw.tx, goalRaw.ty);

  const startId = tileIdx(start.tx, start.ty);
  const goalId = tileIdx(goal.tx, goal.ty);
  const finalPt = goalExactWalkable
    ? { x: clamp(Math.round(tx), TILE, WORLD_W - TILE), y: clamp(Math.round(ty), TILE * 3, WORLD_H - TILE) }
    : tileToWorld(goal.tx, goal.ty);

  if (startId === goalId) {
    return [finalPt];
  }

  const size = grid.cols * grid.rows;
  // 탐색용 배열은 한 벌을 돌려 쓴다 (호출마다 새로 만들면 틱마다 쓰레기가 쌓인다). findPath 는 동기라 겹쳐 불리지 않는다
  if (!scratch || scratch.size !== size) {
    scratch = { size, gScore: new Int32Array(size), fScore: new Int32Array(size), cameFrom: new Int32Array(size), closed: new Uint8Array(size), inOpen: new Uint8Array(size), heap: [] };
  }
  const { gScore, fScore, cameFrom, closed, inOpen, heap } = scratch;
  gScore.fill(0x3fffffff);
  fScore.fill(0x3fffffff);
  cameFrom.fill(-1);
  closed.fill(0);
  inOpen.fill(0);
  heap.length = 0;

  // 최소 힙 (fScore 기준)
  const pushHeap = (id) => {
    heap.push(id);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fScore[heap[p]] <= fScore[heap[i]]) break;
      const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp;
      i = p;
    }
  };
  const popHeap = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      const n = heap.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = i * 2 + 2;
        if (l < n && fScore[heap[l]] < fScore[heap[best]]) best = l;
        if (r < n && fScore[heap[r]] < fScore[heap[best]]) best = r;
        if (best === i) break;
        const tmp = heap[i]; heap[i] = heap[best]; heap[best] = tmp;
        i = best;
      }
    }
    return top;
  };

  const heuristic = (ax, ay) => {
    const dx = Math.abs(ax - goal.tx);
    const dy = Math.abs(ay - goal.ty);
    return 10 * (dx + dy) - 6 * Math.min(dx, dy); // Octile distance
  };

  gScore[startId] = 0;
  fScore[startId] = heuristic(start.tx, start.ty);
  inOpen[startId] = 1;
  pushHeap(startId);

  let found = false;
  while (heap.length > 0) {
    const cur = popHeap();
    if (closed[cur]) continue;
    if (cur === goalId) {
      found = true;
      break;
    }
    closed[cur] = 1;
    const cx = cur % grid.cols;
    const cy = (cur - cx) / grid.cols;

    for (let d = 0; d < DIRS.length; d++) {
      const [dx, dy, cost] = DIRS[d];
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isWalkableTile(grid, nx, ny)) continue;
      // 대각선 이동 시 모서리 관통 금지
      if (dx !== 0 && dy !== 0) {
        if (!isWalkableTile(grid, cx + dx, cy) || !isWalkableTile(grid, cx, cy + dy)) continue;
      }
      const nid = tileIdx(nx, ny);
      if (closed[nid]) continue;
      const ng = gScore[cur] + cost;
      if (ng < gScore[nid]) {
        cameFrom[nid] = cur;
        gScore[nid] = ng;
        fScore[nid] = ng + heuristic(nx, ny);
        inOpen[nid] = 1;
        pushHeap(nid);
      }
    }
  }

  if (!found) {
    return [finalPt];
  }

  const tiles = [];
  let cur = goalId;
  while (cur !== -1 && cur !== startId) {
    const cx = cur % grid.cols;
    const cy = (cur - cx) / grid.cols;
    tiles.push(tileToWorld(cx, cy));
    cur = cameFrom[cur];
  }
  tiles.reverse();
  if (tiles.length > 0) {
    tiles[tiles.length - 1] = finalPt;
  } else {
    tiles.push(finalPt);
  }
  return simplifyPath(tiles);
}

/** 상태별 네비게이션 그리드 캐시 (직렬화에 영향을 주지 않도록 WeakMap 사용) */
const GRID_CACHE = new WeakMap();

export function navGridKey(state) {
  const zones = (state?.unlockedZones || ["starter"]).join(",");
  const props = (state?.placedFurniture || [])
    .map((f) => `${f.itemId}:${f.tx},${f.ty},${furnitureRotation(f.rot)}`)
    .join("|");
  const exp = Object.entries(state?.seatExpansions || {}).map(([k, v]) => `${k}${v}`).sort().join(",");
  return `${zones}#${props}#${exp}`;
}

export function getNavGrid(state, layout) {
  if (!state || typeof state !== "object") return buildNavGrid(state, layout);
  const key = navGridKey(state);
  const cached = GRID_CACHE.get(state);
  if (cached && cached.key === key) return cached.grid;
  const grid = buildNavGrid(state, layout);
  GRID_CACHE.set(state, { key, grid });
  return grid;
}
