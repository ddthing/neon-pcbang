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
//   outfit_<스타일> 옷 몸판 + 깃 + 장식  c = { look, sb, bodyY, shape, shell(모양), fz, sub, acc, tie, hasNeckAcc, hasCenterPat, t }
// K = { PALETTE }. b.add(geo, mat, hex, x, y, z, sx, sy, sz, ry, rx, rz, pick) 는 가구 모델과 같다 (회전 순서 YXZ).
// 휜 꼬리(tailCurve) 끝 위치: 꼬리와 같은 크기·회전(YXZ)을 걸어 끝 장식 공이 꼬리에 붙게 한다 (클로드, 18차 반영 때 공이 떠 보여서)
function curveTip(x0, y0, z0, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  const vy = 0.409 * sy, vz = -0.505 * sz; // 꼬리 길이의 92% 지점
  const x1 = -vy * Math.sin(rz), y1 = vy * Math.cos(rz);
  const y2 = y1 * Math.cos(rx) - vz * Math.sin(rx), z2 = y1 * Math.sin(rx) + vz * Math.cos(rx);
  return [x0 + x1 * Math.cos(ry) + z2 * Math.sin(ry), y0 + y2, z0 - x1 * Math.sin(ry) + z2 * Math.cos(ry)];
}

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

  // ── 18차: 종별 귀·꼬리 (제미나이 결과, 2026-12-08) ──
  // 고양이: 통통한 둥근 삼각 귀 + 긴 휜 꼬리
  ear_cat(b, c, K) {
    b.add("earCat", "plush", c.f, -0.31, 1.5, -0.02, 0.48, 0.5, 0.36, 0, 0, 0.32);
    b.add("earCat", "plush", c.f, 0.31, 1.5, -0.02, 0.48, 0.5, 0.36, 0, 0, -0.32);
    b.add("earCat", "plush", c.inner, -0.31, 1.48, 0.07, 0.26, 0.3, 0.16, 0, 0, 0.32);
    b.add("earCat", "plush", c.inner, 0.31, 1.48, 0.07, 0.26, 0.3, 0.16, 0, 0, -0.32);
  },
  tail_cat(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.1, c.tz, 1.08, 1.12, 1.08, c.tailWag * 1.4, -0.06, c.tailWag * 0.7);
    const [x, y, z] = curveTip(0, c.bodyY - 0.1, c.tz, 1.08, 1.12, 1.08, c.tailWag * 1.4, -0.06, c.tailWag * 0.7);
    b.add("ball", "plush", K.PALETTE.white, x, y, z, 0.17, 0.17, 0.17, c.tailWag * 1.4);
  },

  // 곰: 동그랗고 통통한 테디 귀 + 짧은 폼폼 꼬리
  ear_bear(b, c, K) {
    b.add("ball", "plush", c.f, -0.37, 1.46, -0.02, 0.38, 0.36, 0.24);
    b.add("ball", "plush", c.f, 0.37, 1.46, -0.02, 0.38, 0.36, 0.24);
    b.add("ball", "plush", c.inner, -0.37, 1.46, 0.06, 0.22, 0.21, 0.14);
    b.add("ball", "plush", c.inner, 0.37, 1.46, 0.06, 0.22, 0.21, 0.14);
  },
  tail_bear(b, c, K) {
    b.add("ball", "plush", c.f, 0, c.bodyY - 0.09, c.tz - 0.02, 0.28, 0.26, 0.28, c.tailWag);
  },

  // 토끼: 길게 선 짝짝이 매력 봉제 귀 + 풍성한 흰 솜뭉치 꼬리
  ear_bunny(b, c, K) {
    b.add("pill", "plush", c.f, -0.22, 1.72, -0.03, 0.34, 0.72, 0.24, 0, 0, 0.15);
    b.add("pill", "plush", c.f, 0.23, 1.7, -0.03, 0.34, 0.72, 0.24, 0, 0, -0.24);
    b.add("pill", "plush", c.inner, -0.22, 1.7, 0.06, 0.17, 0.48, 0.12, 0, 0, 0.15);
    b.add("pill", "plush", c.inner, 0.23, 1.68, 0.06, 0.17, 0.48, 0.12, 0, 0, -0.24);
  },
  tail_bunny(b, c, K) {
    b.add("ball", "plush", K.PALETTE.white, 0, c.bodyY - 0.08, c.tz - 0.03, 0.32, 0.3, 0.3, c.tailWag);
    b.add("ball", "plush", "#FFF5F7", 0, c.bodyY + 0.02, c.tz - 0.1, 0.22, 0.2, 0.2, c.tailWag);
  },

  // 쥐: 커다란 원형 접시 귀 + 가늘고 긴 분홍 꼬리
  ear_mouse(b, c, K) {
    b.add("ball", "plush", c.f, -0.4, 1.48, -0.02, 0.5, 0.5, 0.22);
    b.add("ball", "plush", c.f, 0.4, 1.48, -0.02, 0.5, 0.5, 0.22);
    b.add("ball", "plush", c.inner, -0.4, 1.48, 0.06, 0.32, 0.32, 0.14);
    b.add("ball", "plush", c.inner, 0.4, 1.48, 0.06, 0.32, 0.32, 0.14);
  },
  tail_mouse(b, c, K) {
    b.add("tailCurve", "plush", "#F0B8C8", 0, c.bodyY - 0.12, c.tz, 0.56, 1.04, 1.04, c.tailWag * 1.6, -0.3, c.tailWag * 0.6);
    const [x, y, z] = curveTip(0, c.bodyY - 0.12, c.tz, 0.56, 1.04, 1.04, c.tailWag * 1.6, -0.3, c.tailWag * 0.6);
    b.add("ball", "plush", "#F0B8C8", x, y, z, 0.11, 0.11, 0.11, c.tailWag * 1.6);
  },

  // 기린: 옆으로 뻗은 작은 귀 + 정수리 뿔 2개 + 끝 술 달린 꼬리
  ear_giraffe(b, c, K) {
    b.add("pill", "plush", c.f, -0.4, 1.42, -0.02, 0.18, 0.3, 0.14, 0, 0, 1.05);
    b.add("pill", "plush", c.f, 0.4, 1.42, -0.02, 0.18, 0.3, 0.14, 0, 0, -1.05);
    b.add("pill", "plush", "#B88C54", -0.14, 1.6, -0.02, 0.15, 0.32, 0.15, 0, 0, 0.12);
    b.add("pill", "plush", "#B88C54", 0.14, 1.6, -0.02, 0.15, 0.32, 0.15, 0, 0, -0.12);
  },
  tail_giraffe(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.06, c.tz, 0.58, 0.8, 0.78, c.tailWag * 1.2, -1.05);
    b.add("ball", "plush", "#7C5A3C", 0, c.bodyY - 0.24, c.tz - 0.4, 0.18, 0.22, 0.18, c.tailWag);
  },

  // 여우(내부 키 tiger): 크고 뾰족한 여우 귀 + 흰 끝 굵은 복슬 꼬리
  ear_tiger(b, c, K) {
    b.add("earCat", "plush", c.f, -0.32, 1.58, -0.02, 0.48, 0.72, 0.34, 0, 0, 0.26);
    b.add("earCat", "plush", c.f, 0.32, 1.58, -0.02, 0.48, 0.72, 0.34, 0, 0, -0.26);
    b.add("earCat", "plush", K.PALETTE.white, -0.32, 1.55, 0.07, 0.26, 0.46, 0.16, 0, 0, 0.26);
    b.add("earCat", "plush", K.PALETTE.white, 0.32, 1.55, 0.07, 0.26, 0.46, 0.16, 0, 0, -0.26);
  },
  tail_tiger(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.1, c.tz, 1.65, 1.15, 1.55, c.tailWag * 1.3, -0.05, c.tailWag * 0.6);
    b.add("ball", "plush", c.f, 0, c.bodyY + 0.08, c.tz - 0.44, 0.36, 0.34, 0.36, c.tailWag * 1.1);
    b.add("ball", "plush", K.PALETTE.white, 0, c.bodyY + 0.28, c.tz - 0.56, 0.28, 0.28, 0.28, c.tailWag * 1.1);
  },

  // 강아지: 볼 옆으로 축 처진 봉제 귀 + 위로 말린 활기찬 꼬리
  ear_dog(b, c, K) {
    b.add("pill", "plush", "#C5A888", -0.48, 1.1, -0.02, 0.32, 0.56, 0.28, 0, 0, -0.26);
    b.add("pill", "plush", "#C5A888", 0.48, 1.1, -0.02, 0.32, 0.56, 0.28, 0, 0, 0.26);
    b.add("ball", "plush", "#C5A888", -0.55, 0.88, -0.02, 0.28, 0.24, 0.24);
    b.add("ball", "plush", "#C5A888", 0.55, 0.88, -0.02, 0.28, 0.24, 0.24);
  },
  tail_dog(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.05, c.tz, 1.18, 0.76, 0.94, c.tailWag * 2.2, -0.15, c.tailWag * 1.1);
    const [x, y, z] = curveTip(0, c.bodyY - 0.05, c.tz, 1.18, 0.76, 0.94, c.tailWag * 2.2, -0.15, c.tailWag * 1.1);
    b.add("ball", "plush", K.PALETTE.cream, x, y, z, 0.17, 0.17, 0.17, c.tailWag * 2.2);
  },

  // 다람쥐: 쫑긋 뾰족 귀 + 몸만 한 3단 풍성 꼬리
  ear_squirrel(b, c, K) {
    b.add("earCat", "plush", c.f, -0.31, 1.54, -0.02, 0.38, 0.54, 0.3, 0, 0, 0.24);
    b.add("earCat", "plush", c.f, 0.31, 1.54, -0.02, 0.38, 0.54, 0.3, 0, 0, -0.24);
    b.add("earCat", "plush", c.inner, -0.31, 1.52, 0.06, 0.2, 0.32, 0.14, 0, 0, 0.24);
    b.add("earCat", "plush", c.inner, 0.31, 1.52, 0.06, 0.2, 0.32, 0.14, 0, 0, -0.24);
  },
  tail_squirrel(b, c, K) {
    b.add("ball", "plush", c.f, 0, c.bodyY + 0.16, c.tz - 0.14, 0.46, 0.68, 0.42, c.tailWag, -0.28);
    b.add("ball", "plush", "#EDD0B2", 0, c.bodyY + 0.56, c.tz - 0.22, 0.42, 0.48, 0.38, c.tailWag);
    b.add("ball", "plush", c.f, 0, c.bodyY + 0.76, c.tz - 0.12, 0.28, 0.26, 0.28, c.tailWag);
  },

  // 펭귄: 귀 없음 + 작은 꽁지 꼬리
  ear_penguin(b, c, K) {},
  tail_penguin(b, c, K) {
    b.add("earCat", "plush", c.f, 0, c.bodyY - 0.12, c.tz - 0.02, 0.32, 0.32, 0.24, c.tailWag, -1.15);
    b.add("ball", "plush", K.PALETTE.white, 0, c.bodyY - 0.15, c.tz - 0.04, 0.2, 0.14, 0.18, c.tailWag);
  },

  // 돌고래: 머리 위 등지느러미 + 넓은 꼬리지느러미
  ear_dolphin(b, c, K) {
    b.add("earCat", "plush", c.f, 0, 1.56, -0.14, 0.28, 0.46, 0.36, 0, -0.52, 0);
    b.add("pill", "plush", K.PALETTE.sky, 0, 1.52, -0.06, 0.12, 0.28, 0.14, 0, -0.52, 0);
  },
  tail_dolphin(b, c, K) {
    b.add("pill", "plush", c.f, 0, c.bodyY - 0.08, c.tz - 0.08, 0.2, 0.38, 0.2, c.tailWag, -0.95);
    b.add("earCat", "plush", c.f, -0.15, c.bodyY - 0.04, c.tz - 0.3, 0.28, 0.3, 0.14, c.tailWag + 0.55, -1.35);
    b.add("earCat", "plush", c.f, 0.15, c.bodyY - 0.04, c.tz - 0.3, 0.28, 0.3, 0.14, c.tailWag - 0.55, -1.35);
  },
};
