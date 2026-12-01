// 타이쿤 카메라 수학 (순수 함수, Node 테스트 대상).
//   fit  = 매장 전체가 HUD·독 사이 안전 영역에 들어가는 배율 (데스크톱·가로 화면 기본)
//   fill = 세로 모바일 기본. 매장 높이를 안전 영역에 맞춘 "기기 픽셀 정수 배율" → 가로는 드래그로 이동
// 기기 픽셀 기준 배율(zoom × dpr)이 2 이상이면 정수로 내림해 도트가 고르게 보이게 한다.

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

/** 기기 픽셀 배율이 2 이상이면 정수 기기 픽셀로 내림 */
export function integerize(zoom, dpr) {
  const k = Math.floor(zoom * dpr + 1e-6);
  return k >= 2 ? k / dpr : zoom;
}

/**
 * @returns {{ fitZoom, fillZoom, maxZoom, defaultMode }}
 */
export function cameraFit({ vw, vh, dpr = 1, worldW, worldH }) {
  const fp = safePads(vw, vh, "fit");
  const availW = Math.max(180, vw - fp.x * 2);
  const availH = Math.max(180, vh - fp.top - fp.bottom);
  const rawFit = Math.max(0.32, Math.min(availW / worldW, availH / worldH));
  const fitZoom = integerize(rawFit, dpr) >= rawFit * 0.85 ? integerize(rawFit, dpr) : rawFit;

  const pf = PADS.fill;
  const bandH = Math.max(180, vh - pf.top - pf.bottom);
  const k = Math.max(1, Math.floor((bandH * dpr) / worldH));
  let fillZoom = k / dpr;
  if (fillZoom < fitZoom || worldW * fillZoom <= vw) fillZoom = fitZoom; // 채울 필요 없음
  const maxZoom = Math.max(fillZoom, fitZoom) * 2.5;
  return { fitZoom, fillZoom, maxZoom, defaultMode: isPortraitMobile(vw, vh) ? "fill" : "fit" };
}

/** 한 축의 카메라 중심 범위: 월드 양 끝이 안전 영역 가장자리까지만 오도록 */
function axisRange(worldLen, viewLen, padA, padB, zoom) {
  const min = (viewLen / 2 - padA) / zoom;
  const max = worldLen - (viewLen / 2 - padB) / zoom;
  return min > max ? [(min + max) / 2, (min + max) / 2] : [min, max];
}

export function clampCenter({ x, y, zoom, vw, vh, worldW, worldH, mode }) {
  const p = safePads(vw, vh, mode);
  const [x0, x1] = axisRange(worldW, vw, p.x, p.x, zoom);
  const [y0, y1] = axisRange(worldH, vh, p.top, p.bottom, zoom);
  return { x: Math.min(x1, Math.max(x0, x)), y: Math.min(y1, Math.max(y0, y)) };
}

/** 핀치가 끝나면 가까운 '정수 기기 픽셀' 배율 또는 전체 보기 배율로 */
export function snapZoom(zoom, { fitZoom, maxZoom, dpr = 1 }) {
  const cands = [fitZoom];
  for (let k = 1; k / dpr <= maxZoom + 1e-6; k++) if (k / dpr > fitZoom) cands.push(k / dpr);
  return cands.reduce((best, c) => (Math.abs(c - zoom) < Math.abs(best - zoom) ? c : best), cands[0]);
}
