// 길모퉁이 PC방 — 캐릭터 부위 모델 (제미나이 리디자인 결과를 차수별로 여기에 넣는다)
// STYLE_GUIDE.md: NDS Soft Low-Poly Plushie · 1.5~2등신 SD · 순흑/PBR 금지.
// 렌더러 addCharacter 가 부위마다 CHARACTER_MODELS[id] 가 있으면 그것을, 없으면 지금 코드(기본 모델)를 부른다.
//
// 부위 id 와 함수 모양: (b, c, K)
//   char_torso  몸통(털)            c = { look, sb, bodyY, bodyMat, pick, sitting, walking, t }
//   char_feet   두 발               c = { look, sb, pawCol, sitting, walking, stepZ, stepYL, stepYR, toeTilt, hasPawPad }
//   char_arm    한쪽 소매 + 손       c = { look, sb, side, sw, az, tilt, sx, sy, sitting, walking }  → 손 위치 { hx, hy, hz } 를 돌려준다
//   ear_<종>    귀 (머리 기준 좌표)   c = { look, f, inner }
//   tail_<종>   꼬리                c = { look, sb, bodyY, f, tz, tailWag }
// K = { PALETTE }. b.add(geo, mat, hex, x, y, z, sx, sy, sz, ry, rx, rz, pick) 는 가구 모델과 같다 (회전 순서 YXZ).
export const CHARACTER_MODELS = {
  // ── 17차: 몸통·팔·발 (제미나이 결과, 2026-12-08) ──
  char_torso(b, c, K) {
    const { sb } = c;
    // 공유 몸통을 살짝 더 통통하게(+3.5% 이내). 제미나이의 엉덩이 볼·목 쿠션은 옷에 완전히 가려 뺐다 (클로드, 화면 차이 0.03%)
    b.add("body", c.bodyMat, c.look.fur, 0, c.bodyY, 0, 0.58 * sb.sx, 0.63 * sb.sy, 0.58 * sb.sz, 0, 0, 0, c.pick);
  },

  char_feet(b, c, K) {
    const { sb, pawCol } = c;
    if (c.sitting) {
      // 앉은 자세: 앞으로 뻗은 통통한 봉제 발 + 발바닥 젤리 무늬 (최대 4개)
      const sitRx = -1.32;
      const fz = 0.32 * sb.sz;
      for (let s = -1; s <= 1; s += 2) {
        const fx = s * sb.footX;
        b.add("foot", "paw", pawCol, fx, 0.24, fz, 0.28, 0.27, 0.33, s * 0.14, sitRx, 0);
        if (c.hasPawPad) {
          b.add("sole", "paw_pad", pawCol, fx + s * 0.008, 0.223, fz + 0.066, 0.23, 0.27, 1, s * 0.14, Math.PI / 2 + sitRx, 0);
        }
      }
    } else {
      // 서기·걷기: 바닥에 닿는 통통한 발(살짝 바깥쪽 팔자). 발목 볼 2개는 옷 껍질에 가려 뺐다 (클로드)
      b.add("foot", "paw", pawCol, -sb.footX, 0.075 + c.stepYL, c.stepZ + 0.05, 0.28, 0.27, 0.34, -0.14, -c.toeTilt, 0);
      b.add("foot", "paw", pawCol, sb.footX, 0.075 + c.stepYR, -c.stepZ + 0.05, 0.28, 0.27, 0.34, 0.14, c.toeTilt, 0);
    }
  },

  char_arm(b, c, K) {
    const { side, sw, az, tilt, sx, sy, sitting } = c;
    const half = 0.155;
    // 통통한 소매 + 손목 크림 커프스 링 + 크기를 키운 벙어리장갑 손 (한쪽 3개)
    b.add("pill", "plush", c.look.outfit, sx, sy, az, 0.22, 0.29, 0.22, 0, sw, tilt);
    const ex = sx + Math.sin(tilt) * half;
    const ey = sy - Math.cos(tilt) * half * Math.cos(sw);
    const ez = az + Math.sin(sw) * half;
    const sitLift = sitting ? 0.06 : 0;
    const sitFwd = sitting ? 0.1 : 0;
    b.add("ring", "plush", K.PALETTE.cream, ex, ey + sitLift * 0.35, ez + sitFwd * 0.35, 0.17, 0.17, 0.22, 0, Math.PI / 2 + sw, tilt);
    b.add("hand", "paw", c.look.fur, ex + side * 0.015, ey - 0.035 + sitLift, ez + 0.025 + sitFwd, 0.235, 0.235, 0.235, 0, sw * 0.6, tilt * 0.5);
    return { hx: ex + side * 0.04, hy: ey - 0.035 + sitLift, hz: ez + 0.11 + sitFwd };
  },
};
