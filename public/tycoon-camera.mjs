// 타이쿤 카메라 수학 (순수 함수, Node 테스트 대상).
// 모든 렌더링은 고정 800×560 오프스크린 캔버스에 1:1로 그린 뒤,
// 화면 캔버스에 기기 픽셀 기준 정수 배율 k (1, 2, 3, ...)로 단 한 번 복사한다.
//   fit  = 매장 전체가 안전 영역에 들어가는 최대 정수 배율 (fitK)
//   fill = 확대 보기(또는 세로 모바일 기본) 정수 배율 (fillK)
//   defaultK = 지도 높이가 80% 이상 보이는 가장 큰 정수 배율 (세로 모바일은 fillK)

export const PADS = {
  desktop: { x: 16, top: 68, bottom: 74 },
  mobile: { x: 6, top: 64, bottom: 66 },
  // 세로 모바일: 상단 HUD 2줄 + 미션 줄, 하단 독
  fill: { x: 0, top: 104, bottom: 84 },
};

export const isPortraitMobile = (vw, vh) => vw <= 768 && vh > vw;

export function safePads(vw, vh, mode) {
  if (mode === "fill") return PADS.fill;
  return vw <= 768 ? PADS.mobile : PADS.desktop;
}

/**
 * 기기 픽셀 기준 정수 배율 계산.
 * - fitK: 안전 영역 안에 월드 전체가 들어가는 최대 정수 k (>= 1)
 * - fillK: 확대 보기 정수 k (세로 모바일은 높이 맞춤 정수 k, 데스크톱은 max(fitK+1, 80% 높이 규칙))
 * - defaultK: 세로 모바일은 fillK, 그 외는 지도 높이가 80% 이상 보이는 가장 큰 정수 k
 *
 * @returns {{
 *   fitK: number, fillK: number, defaultK: number, minK: number, maxK: number,
 *   fitZoom: number, fillZoom: number, defaultZoom: number, maxZoom: number,
 *   defaultMode: "fit"|"fill", dpr: number, deviceW: number, deviceH: number
 * }}
 */
export function cameraFit({ vw, vh, dpr = 1, deviceW = null, deviceH = null, worldW = 800, worldH = 560 }) {
  const safeDpr = Math.max(0.5, Number(dpr) || 1);
  const devW = Math.max(1, Math.round(deviceW ?? vw * safeDpr));
  const devH = Math.max(1, Math.round(deviceH ?? vh * safeDpr));
  const cssW = vw > 0 ? vw : devW / safeDpr;
  const cssH = vh > 0 ? vh : devH / safeDpr;
  const portrait = isPortraitMobile(cssW, cssH);

  const fp = safePads(cssW, cssH, "fit");
  const devFitW = Math.max(1, devW - Math.round(fp.x * 2 * safeDpr));
  const devFitH = Math.max(1, devH - Math.round((fp.top + fp.bottom) * safeDpr));
  const fitK = Math.max(1, Math.floor(Math.min(devFitW / worldW, devFitH / worldH) + 1e-6));

  let fillK;
  let defaultK;
  if (portrait) {
    const pf = PADS.fill;
    const devBandH = Math.max(1, devH - Math.round((pf.top + pf.bottom) * safeDpr));
    fillK = Math.max(fitK, Math.floor(devBandH / worldH + 1e-6));
    defaultK = fillK;
  } else {
    // 지도 높이가 80% 이상 보이는 가장 큰 정수 배율 (가로도 최소 80% 이상 확보)
    const maxH80 = Math.floor(devFitH / (worldH * 0.8) + 1e-6);
    const maxW80 = Math.floor(devFitW / (worldW * 0.8) + 1e-6);
    const cover80K = Math.max(fitK, Math.min(maxH80, maxW80));
    defaultK = cover80K;
    fillK = Math.max(fitK + 1, cover80K);
  }

  const minK = fitK;
  const maxK = Math.min(8, Math.max(fillK + 2, Math.max(fitK, fillK) * 2));
  const defaultMode = defaultK > fitK ? "fill" : "fit";

  return {
    fitK,
    fillK,
    defaultK,
    minK,
    maxK,
    fitZoom: fitK / safeDpr,
    fillZoom: fillK / safeDpr,
    defaultZoom: defaultK / safeDpr,
    maxZoom: maxK / safeDpr,
    defaultMode,
    dpr: safeDpr,
    deviceW: devW,
    deviceH: devH,
  };
}

/** 한 축의 카메라 중심 범위 (월드 픽셀): 월드 양 끝이 안전 영역 가장자리까지만 오도록 */
function axisRange(worldLen, devViewLen, devPadA, devPadB, k) {
  const min = (devViewLen / 2 - devPadA) / k;
  const max = worldLen - (devViewLen / 2 - devPadB) / k;
  return min > max ? [(min + max) / 2, (min + max) / 2] : [min, max];
}

/** 카메라 중심을 안전 영역 안으로 제한하고 정수 월드 픽셀로 스냅한다. */
export function clampCenter({ x, y, k = null, zoom = null, vw, vh, dpr = 1, deviceW = null, deviceH = null, worldW = 800, worldH = 560, mode = "fit" }) {
  const safeDpr = Math.max(0.5, Number(dpr) || 1);
  const scaleK = Math.max(1, Math.round(k ?? (zoom ? zoom * safeDpr : 1)));
  const devW = Math.max(1, Math.round(deviceW ?? vw * safeDpr));
  const devH = Math.max(1, Math.round(deviceH ?? vh * safeDpr));
  const cssW = vw > 0 ? vw : devW / safeDpr;
  const cssH = vh > 0 ? vh : devH / safeDpr;
  const p = safePads(cssW, cssH, mode);

  const [x0, x1] = axisRange(worldW, devW, Math.round(p.x * safeDpr), Math.round(p.x * safeDpr), scaleK);
  const [y0, y1] = axisRange(worldH, devH, Math.round(p.top * safeDpr), Math.round(p.bottom * safeDpr), scaleK);
  const cx = Math.min(x1, Math.max(x0, x));
  const cy = Math.min(y1, Math.max(y0, y));
  return { x: Math.round(cx), y: Math.round(cy) };
}

/** 정수 k를 delta(+1 / -1)만큼 단계 이동 */
export function stepScaleK(currentK, delta, { minK = 1, maxK = 6 } = {}) {
  const step = delta > 0 ? 1 : delta < 0 ? -1 : 0;
  return Math.max(minK, Math.min(maxK, Math.round(currentK) + step));
}

/** 실수 후보 배율을 가장 가까운 허용 정수 k로 스냅 */
export function snapScaleK(rawK, { minK = 1, maxK = 6 } = {}) {
  return Math.max(minK, Math.min(maxK, Math.round(rawK)));
}

/**
 * 800×560 오프스크린 월드 → 기기 픽셀 백버퍼 단일 정수 배율 복사 사각형 계산.
 * 반환되는 모든 좌표·크기는 정수이며, dw === sw * k, dh === sh * k 를 보장한다.
 */
export function computeBlit({ worldW = 800, worldH = 560, deviceW, deviceH, cx, cy, k }) {
  const scaleK = Math.max(1, Math.round(k));
  const devW = Math.max(1, Math.round(deviceW));
  const devH = Math.max(1, Math.round(deviceH));
  const icx = Math.round(cx);
  const icy = Math.round(cy);

  const originX = Math.floor(devW / 2) - icx * scaleK;
  const originY = Math.floor(devH / 2) - icy * scaleK;

  const sx = Math.max(0, Math.floor(-originX / scaleK));
  const sy = Math.max(0, Math.floor(-originY / scaleK));
  const sxEnd = Math.min(worldW, Math.ceil((devW - originX) / scaleK));
  const syEnd = Math.min(worldH, Math.ceil((devH - originY) / scaleK));
  const sw = Math.max(0, sxEnd - sx);
  const sh = Math.max(0, syEnd - sy);

  const dx = originX + sx * scaleK;
  const dy = originY + sy * scaleK;
  const dw = sw * scaleK;
  const dh = sh * scaleK;

  return { originX, originY, sx, sy, sw, sh, dx, dy, dw, dh, k: scaleK };
}

/** 월드 좌표 → 캔버스 내부 CSS 좌표 */
export function worldToCss({ wx, wy, blit, cssW, cssH, deviceW, deviceH }) {
  const sx = (blit.originX + wx * blit.k) * (cssW / deviceW);
  const sy = (blit.originY + wy * blit.k) * (cssH / deviceH);
  return { sx, sy };
}

/** 캔버스 내부 CSS 좌표 → 월드 좌표 */
export function cssToWorld({ cssX, cssY, blit, cssW, cssH, deviceW, deviceH }) {
  const devX = cssX * (deviceW / cssW);
  const devY = cssY * (deviceH / cssH);
  return {
    wx: (devX - blit.originX) / blit.k,
    wy: (devY - blit.originY) / blit.k,
  };
}

/**
 * HUD 픽셀 아이콘(12×12 / 16×16) 배율을 월드 정수 k에 정렬 (최소 2 기기 픽셀, 읽기 좋은 CSS 크기 유지).
 * devK는 항상 월드 k의 배수(또는 최소 2)인 정수 기기 픽셀이다.
 */
export function hudIconScale(k, dpr = 1) {
  const safeK = Math.max(1, Math.round(k));
  const safeDpr = Math.max(0.5, Number(dpr) || 1);
  let devK = Math.max(2, safeK);
  while (devK / safeDpr < 1.5) devK += safeK;
  while (devK > safeK && devK / safeDpr > 3.0) devK -= safeK;
  return { devK, cssScale: Number((devK / safeDpr).toFixed(4)) };
}
