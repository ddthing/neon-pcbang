// 타이쿤 카메라 수학 (순수 함수, Node 테스트 대상).
// DESIGN_SYSTEM.md 규격:
// - 모든 월드는 고정 800×560 오프스크린 캔버스에 1:1로 그린 뒤,
//   기기 픽셀 기준 정수 배율 k (1, 2, 3, ...)로 화면에 단 1회 블릿한다.
// - 상하좌우 레터박스 여백 0px 풀블리드 뷰포트(fullBleedK)를 기본으로 사용하며,
//   사장님 캐릭터를 부드럽게 추적(Lerp)하고 맵 4변 경계에 엄격히 클램핑한다.

export const PADS = {
  desktop: { x: 0, top: 0, bottom: 0 },
  mobile: { x: 0, top: 0, bottom: 0 },
  fill: { x: 0, top: 0, bottom: 0 },
};

export const isPortraitMobile = (vw, vh) => vw <= 768 && vh > vw;

export function safePads(vw, vh, mode) {
  if (mode === "fill") return PADS.fill;
  return vw <= 768 ? PADS.mobile : PADS.desktop;
}

/**
 * 풀블리드 기기 픽셀 정수 배율 계산.
 * worldW * fullBleedK >= deviceW && worldH * fullBleedK >= deviceH 를 만족하는 최소 정수 k (>= 1).
 * 데스크톱·레티나·소수 DPR·모바일 어느 해상도에서도 레터박스 여백 없이 꽉 찬 화면을 만든다.
 */
export function cameraFit({ vw, vh, dpr = 1, deviceW = null, deviceH = null, worldW = 800, worldH = 560 }) {
  const safeDpr = Math.max(0.5, Number(dpr) || 1);
  const devW = Math.max(1, Math.round(deviceW ?? vw * safeDpr));
  const devH = Math.max(1, Math.round(deviceH ?? vh * safeDpr));

  const fullBleedK = Math.max(1, Math.ceil(Math.max(devW / worldW, devH / worldH) - 1e-6));
  const minK = fullBleedK;
  const defaultK = fullBleedK;
  const maxK = Math.min(8, Math.max(fullBleedK + 2, 3));

  return {
    fitK: fullBleedK,
    fillK: fullBleedK,
    fullBleedK,
    defaultK,
    minK,
    maxK,
    fitZoom: fullBleedK / safeDpr,
    fillZoom: fullBleedK / safeDpr,
    defaultZoom: defaultK / safeDpr,
    maxZoom: maxK / safeDpr,
    defaultMode: "fill",
    dpr: safeDpr,
    deviceW: devW,
    deviceH: devH,
  };
}

export const TOP_HUD_PAD_WORLD = 40; // 2.5 tiles top HUD clearance so boss at north wall never hides behind top bar / peak badge

/** 한 축의 풀블리드 카메라 중심 범위 (월드 픽셀, 부동소수) */
function axisBounds(worldLen, devViewLen, k, minPadWorld = 0) {
  const halfWorld = devViewLen / (2 * k);
  if (halfWorld * 2 >= worldLen + minPadWorld) return [worldLen / 2 - minPadWorld / 2, worldLen / 2 - minPadWorld / 2];
  return [halfWorld - minPadWorld, worldLen - halfWorld];
}

/** 카메라 중심을 맵 경계 안으로 클램핑 (부동소수 유지, Lerp 추적용) */
export function clampCenterFloat({ x, y, k = null, zoom = null, vw, vh, dpr = 1, deviceW = null, deviceH = null, worldW = 800, worldH = 560, topPadWorld = 0 }) {
  const safeDpr = Math.max(0.5, Number(dpr) || 1);
  const scaleK = Math.max(1, Math.round(k ?? (zoom ? zoom * safeDpr : 1)));
  const devW = Math.max(1, Math.round(deviceW ?? vw * safeDpr));
  const devH = Math.max(1, Math.round(deviceH ?? vh * safeDpr));

  const [x0, x1] = axisBounds(worldW, devW, scaleK, 0);
  const [y0, y1] = axisBounds(worldH, devH, scaleK, Math.max(0, Number(topPadWorld) || 0));
  return {
    x: Math.min(x1, Math.max(x0, x)),
    y: Math.min(y1, Math.max(y0, y)),
  };
}

/** 카메라 중심을 맵 경계 안으로 제한하고 정수 월드 픽셀로 스냅 */
export function clampCenter(opts) {
  const c = clampCenterFloat(opts);
  return { x: Math.round(c.x), y: Math.round(c.y) };
}

/** 지수 보간 기반 부드러운 캐릭터 추적 카메라 스텝 */
export function lerpCamera(curX, curY, targetX, targetY, dtSec, stiffness = 8.5) {
  const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));
  const alpha = 1 - Math.exp(-stiffness * dt);
  const nx = curX + (targetX - curX) * alpha;
  const ny = curY + (targetY - curY) * alpha;
  return {
    x: Math.abs(targetX - nx) < 0.05 ? targetX : nx,
    y: Math.abs(targetY - ny) < 0.05 ? targetY : ny,
  };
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
 * 반환되는 모든 좌표·크기는 엄격 정수이며 dw === sw * k, dh === sh * k 를 보장한다.
 * worldLen * k >= devLen 일 때 origin을 [devLen - worldLen * k, 0]으로 클램핑해
 * 화면 4변 여백 0px 풀블리드와 1기기픽셀 단위 부드러운 Lerp 추적 모두를 만족한다.
 */
export function computeBlit({ worldW = 800, worldH = 560, deviceW, deviceH, cx, cy, k, topPadWorld = 0 }) {
  const scaleK = Math.max(1, Math.round(k));
  const devW = Math.max(1, Math.round(deviceW));
  const devH = Math.max(1, Math.round(deviceH));
  const topPadDev = Math.max(0, Math.round((Number(topPadWorld) || 0) * scaleK));

  let originX = Math.floor(devW / 2) - Math.round(cx * scaleK);
  let originY = Math.floor(devH / 2) - Math.round(cy * scaleK);

  const scaledW = worldW * scaleK;
  const scaledH = worldH * scaleK;
  if (scaledW >= devW) {
    originX = Math.max(devW - scaledW, Math.min(0, originX));
  } else {
    originX = Math.floor((devW - scaledW) / 2);
  }
  if (scaledH + topPadDev >= devH) {
    originY = Math.max(devH - scaledH, Math.min(topPadDev, originY));
  } else {
    originY = Math.floor((devH - scaledH) / 2);
  }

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
 * HUD 픽셀 아이콘 배율은 카메라 줌(k)과 완전히 분리해 항상 일정한 CSS 크기를 유지한다.
 */
export function hudIconScale(_k, dpr = 1) {
  const safeDpr = Math.max(0.5, Number(dpr) || 1);
  const devK = Math.max(2, Math.round(2 * safeDpr));
  return { devK, cssScale: 2 };
}
