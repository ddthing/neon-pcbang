// 2D 라이팅 & 대기감 레이어.
//   1) 시간대 색온도: 아침 자연광 → 오후 → 노을(피크) → 저녁 → 심야 네온. 키프레임 사이를 부드럽게 보간
//   2) 광원: 월드 크기 오프스크린 캔버스에 "계단식 픽셀 글로우"를 'lighter'로 쌓고 본 화면에 'lighter'로 합성
//      (부드러운 그라데이션 대신 3단 밴드 → 도트 격자에서 벗어나지 않음)
//   3) 파티클: 낮엔 창가 먼지, 밤엔 네온 빛방울 (1px, 결정적 움직임)
// 순수 계산(ambientAt, glowBands)은 Node 테스트 대상.

/** minutes(게임 분, 24:00 이후 심야 포함) 키프레임 */
export const AMBIENT_KEYS = [
  { at: 9 * 60, phase: "morning", tint: [255, 236, 206], mode: "warm", strength: 0.10, gain: 0.15 },
  { at: 12 * 60, phase: "afternoon", tint: [255, 250, 240], mode: "warm", strength: 0.0, gain: 0.10 },
  { at: 16 * 60, phase: "afternoon", tint: [255, 230, 200], mode: "warm", strength: 0.04, gain: 0.20 },
  { at: 18 * 60, phase: "dusk", tint: [255, 170, 125], mode: "multiply", strength: 0.20, gain: 0.50 },
  { at: 20 * 60, phase: "evening", tint: [110, 96, 170], mode: "multiply", strength: 0.30, gain: 0.85 },
  { at: 23 * 60, phase: "night", tint: [64, 62, 135], mode: "multiply", strength: 0.40, gain: 1.0 },
  { at: 26 * 60, phase: "night", tint: [52, 54, 125], mode: "multiply", strength: 0.44, gain: 1.0 },
];

const lerp = (a, b, t) => a + (b - a) * t;

/** 시간대 분위기: { phase, tint:[r,g,b], mode, strength, gain } */
export function ambientAt(minutes) {
  const keys = AMBIENT_KEYS;
  if (minutes <= keys[0].at) return { ...keys[0] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (minutes <= b.at) {
      const t = (minutes - a.at) / (b.at - a.at);
      return {
        phase: t < 0.5 ? a.phase : b.phase,
        tint: a.tint.map((v, k) => Math.round(lerp(v, b.tint[k], t))),
        mode: t < 0.5 ? a.mode : b.mode,
        strength: lerp(a.strength, b.strength, t),
        gain: lerp(a.gain, b.gain, t),
      };
    }
  }
  return { ...keys[keys.length - 1] };
}

/** 계단식 글로우 밴드: 중심에서의 거리 비율 → 알파 (0 / 0.12 / 0.3 / 0.55) */
export function glowBands(dist, radius) {
  const r = dist / radius;
  if (r >= 1) return 0;
  if (r < 0.35) return 0.55;
  if (r < 0.65) return 0.3;
  return 0.12;
}

export function createLightingLayer({ width, height } = {}) {
  let off = null, offCtx = null;
  const glowCache = new Map();

  function ensureOffscreen() {
    if (off || typeof document === "undefined") return;
    off = document.createElement("canvas");
    off.width = width;
    off.height = height;
    offCtx = off.getContext("2d");
    offCtx.imageSmoothingEnabled = false;
  }

  function glowSprite(radius, color) {
    const key = `${radius}|${color.join(",")}`;
    let c = glowCache.get(key);
    if (c) return c;
    const size = radius * 2 + 1;
    c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const x = c.getContext("2d");
    const img = x.createImageData(size, size);
    for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
      // 체비쇼프·유클리드 혼합 거리 → 둥글지만 도트 느낌의 계단
      const dx = px - radius, dy = py - radius;
      const d = Math.hypot(dx, dy) * 0.8 + Math.max(Math.abs(dx), Math.abs(dy)) * 0.2;
      const a = glowBands(d, radius);
      if (!a) continue;
      const o = (py * size + px) * 4;
      img.data[o] = color[0]; img.data[o + 1] = color[1]; img.data[o + 2] = color[2]; img.data[o + 3] = Math.round(a * 255);
    }
    x.putImageData(img, 0, 0);
    glowCache.set(key, c);
    return c;
  }

  /**
   * ctx: 월드 좌표계가 이미 걸린 컨텍스트. lights: [{ x, y, radius, color:[r,g,b], intensity, flicker? }]
   */
  function render(ctx, { minutes, lights = [], now = 0, particles = true } = {}) {
    const amb = ambientAt(minutes);
    // 1) 색온도
    if (amb.strength > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = amb.mode === "multiply" ? "multiply" : "source-over";
      ctx.globalAlpha = amb.mode === "multiply" ? Math.min(1, amb.strength * 2.2) : amb.strength;
      ctx.fillStyle = `rgb(${amb.tint.join(",")})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    // 2) 광원 (밝을수록 약하게)
    ensureOffscreen();
    if (offCtx && amb.gain > 0.05 && lights.length) {
      offCtx.globalCompositeOperation = "source-over";
      offCtx.clearRect(0, 0, width, height);
      offCtx.globalCompositeOperation = "lighter";
      const t = now / 1000;
      for (const l of lights) {
        const fl = l.flicker ? 0.85 + 0.15 * Math.sin(t * (2 + (l.x % 5)) + l.y) : 1;
        offCtx.globalAlpha = Math.max(0, Math.min(1, l.intensity * amb.gain * fl));
        offCtx.drawImage(glowSprite(l.radius, l.color), Math.round(l.x - l.radius), Math.round(l.y - l.radius));
      }
      offCtx.globalAlpha = 1;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(off, 0, 0);
      ctx.restore();
    }
    // 3) 파티클
    if (particles) drawMotes(ctx, amb, now);
    return amb;
  }

  function drawMotes(ctx, amb, now) {
    const t = now / 1000;
    const night = amb.gain > 0.6;
    const count = night ? 26 : 14;
    const colors = night ? ["#9ee8ff", "#f4c2d7", "#c8b6e2", "#ffe082"] : ["#fff3e4", "#ffe9c4"];
    ctx.save();
    if (night) ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < count; i++) {
      const seed = i * 97.13;
      const x = (seed * 7.1 + t * (4 + (i % 5))) % width;
      const baseY = night ? 60 + ((seed * 13.7) % (height - 80)) : 48 + ((seed * 5.3) % 90);
      const y = baseY + Math.sin(t * 0.7 + i) * 6;
      const tw = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1);
      ctx.globalAlpha = (night ? 0.55 : 0.35) * tw;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (night && tw > 0.8) {
        ctx.globalAlpha = 0.18;
        ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1);
        ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3);
      }
    }
    ctx.restore();
  }

  return { render, ambientAt };
}
