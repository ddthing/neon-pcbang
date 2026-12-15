// 길모퉁이 PC방 — 캐릭터 부위 모델 (제미나이 리디자인 결과를 차수별로 여기에 넣는다)
// STYLE_GUIDE.md: NDS Soft Low-Poly Plushie · 1.5~2등신 SD · 순흑/PBR 금지.
// 렌더러 addCharacter 가 부위마다 CHARACTER_MODELS[id] 가 있으면 그것을, 없으면 지금 코드(기본 모델)를 부른다.
//
// 부위 id 와 함수 모양: (b, c, K)
//   char_torso  몸통(털)            c = { look, sb, bodyY, bodyMat, pick, sitting, walking, t }
//   char_feet   두 발               c = { look, sb, pawCol, sitting, walking, stepZ, stepYL, stepYR, toeTilt, hasPawPad }
//   char_arm    한쪽 소매 + 손       c = { look, sb, side, sw, az, tilt, sx, sy, sitting, walking }  → 손 위치 { hx, hy, hz } 를 돌려준다
//   ear_<종>    귀 (머리 기준 좌표)   c = { look, f, inner, hood }  (hood: 우비 후드 위에 우비 색으로 그릴 때 true — 고정 색 대신 f·inner)
//   tail_<종>   꼬리                c = { look, sb, bodyY, f, tz, tailWag }
//   outfit_<스타일> 옷 몸판 + 깃 + 장식  c = { look, sb, bodyY, shape, shell(모양), fz, sub, acc, tie, hasNeckAcc, hasCenterPat, t }
//   hat_<종류>  모자 (머리 기준, 높이는 c.y(v))  c = { look, col, band, y, species, t }
//   hair_<0~13> 사람 머리 (머리 덮개 포함)   c = { look, hc, acc, y, hasHat, headPart, hood, t }  (headPart: 꾸미기 머리 파츠, hood: 머리를 감싸는 후드)
//   acc<n>_face 얼굴 소품 (머리 기준, 높이 c.y(v)) c = { look, y, faceZ, species, t }
//   acc<n>_body 몸 소품                 c = { look, sb, bodyY, fz, sitting, walking, t }
//   acc<n>_hand 손에 든 소품 (좌우 한 번씩)  c = { look, side, hx, hy, hz, sitting, walking, t }
//   (acc<n>_* 가 하나라도 있으면 그 소품은 옛 코드를 통째로 건너뛴다)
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
    // 손 위치: 렌더러가 준 칸(c.out)에 적어 돌려준다 — 팔마다 새 객체를 만들지 않는다 (c.out 이 없으면 새 객체)
    const out = c.out || {};
    out.hx = ex + side * 0.04; out.hy = ey - 0.035 + sitLift; out.hz = ez + 0.11 + sitFwd;
    return out;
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
    b.add("pill", "plush", c.hood ? c.f : "#B88C54", -0.14, 1.6, -0.02, 0.15, 0.32, 0.15, 0, 0, 0.12);
    b.add("pill", "plush", c.hood ? c.f : "#B88C54", 0.14, 1.6, -0.02, 0.15, 0.32, 0.15, 0, 0, -0.12);
  },
  tail_giraffe(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.06, c.tz, 0.58, 0.8, 0.78, c.tailWag * 1.2, -1.05);
    b.add("ball", "plush", "#7C5A3C", 0, c.bodyY - 0.24, c.tz - 0.4, 0.18, 0.22, 0.18, c.tailWag);
  },

  // 여우(내부 키 tiger): 크고 뾰족한 여우 귀 + 흰 끝 굵은 복슬 꼬리
  ear_tiger(b, c, K) {
    b.add("earCat", "plush", c.f, -0.32, 1.58, -0.02, 0.48, 0.72, 0.34, 0, 0, 0.26);
    b.add("earCat", "plush", c.f, 0.32, 1.58, -0.02, 0.48, 0.72, 0.34, 0, 0, -0.26);
    b.add("earCat", "plush", c.hood ? c.inner : K.PALETTE.white, -0.32, 1.55, 0.07, 0.26, 0.46, 0.16, 0, 0, 0.26);
    b.add("earCat", "plush", c.hood ? c.inner : K.PALETTE.white, 0.32, 1.55, 0.07, 0.26, 0.46, 0.16, 0, 0, -0.26);
  },
  tail_tiger(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.1, c.tz, 1.65, 1.15, 1.55, c.tailWag * 1.3, -0.05, c.tailWag * 0.6);
    b.add("ball", "plush", c.f, 0, c.bodyY + 0.08, c.tz - 0.44, 0.36, 0.34, 0.36, c.tailWag * 1.1);
    b.add("ball", "plush", K.PALETTE.white, 0, c.bodyY + 0.28, c.tz - 0.56, 0.28, 0.28, 0.28, c.tailWag * 1.1);
  },

  // 강아지: 볼 옆으로 축 처진 봉제 귀 + 위로 말린 활기찬 꼬리
  ear_dog(b, c, K) {
    // 머리 가로 반지름이 약 0.6이라 x 0.48 귀는 머리 속에 묻혀 끝만 보였다 → 뿌리는 머리 위 옆에 묻고 귀는 머리 밖으로 늘어지게 (클로드, 12-08 사용자 「강아지 귀가 얼굴에 파묻혔어」)
    b.add("pill", "plush", c.hood ? c.f : "#C5A888", -0.6, 1.1, -0.02, 0.32, 0.56, 0.28, 0, 0, -0.5);
    b.add("pill", "plush", c.hood ? c.f : "#C5A888", 0.6, 1.1, -0.02, 0.32, 0.56, 0.28, 0, 0, 0.5);
    b.add("ball", "plush", c.hood ? c.f : "#C5A888", -0.71, 0.87, -0.02, 0.28, 0.24, 0.24);
    b.add("ball", "plush", c.hood ? c.f : "#C5A888", 0.71, 0.87, -0.02, 0.28, 0.24, 0.24);
  },
  tail_dog(b, c, K) {
    b.add("tailCurve", "plush", c.f, 0, c.bodyY - 0.05, c.tz, 1.18, 0.76, 0.94, c.tailWag * 2.2, -0.15, c.tailWag * 1.1);
    const [x, y, z] = curveTip(0, c.bodyY - 0.05, c.tz, 1.18, 0.76, 0.94, c.tailWag * 2.2, -0.15, c.tailWag * 1.1);
    b.add("ball", "plush", K.PALETTE.cream, x, y, z, 0.17, 0.17, 0.17, c.tailWag * 2.2);
  },

  // 다람쥐: 쫑긋 뾰족 귀 + 몸만 한 3단 풍성 꼬리
  ear_squirrel(b, c, K) {
    // 고양이·여우와 같은 뾰족 삼각 귀라 구분이 안 됐다 → 끝이 둥근 세로 타원 귀 (곰의 동그란 귀보다 길게) (클로드, 12-08 사용자 「다람쥐 귀가 왤케 뾰족해」)
    b.add("ball", "plush", c.f, -0.3, 1.5, -0.03, 0.24, 0.36, 0.15, 0, 0, 0.22);
    b.add("ball", "plush", c.f, 0.3, 1.5, -0.03, 0.24, 0.36, 0.15, 0, 0, -0.22);
    b.add("ball", "plush", c.inner, -0.3, 1.49, 0.03, 0.14, 0.24, 0.07, 0, 0, 0.22);
    b.add("ball", "plush", c.inner, 0.3, 1.49, 0.03, 0.14, 0.24, 0.07, 0, 0, -0.22);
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
    b.add("pill", "plush", c.hood ? c.inner : K.PALETTE.sky, 0, 1.52, -0.06, 0.12, 0.28, 0.14, 0, -0.52, 0);
  },
  tail_dolphin(b, c, K) {
    b.add("pill", "plush", c.f, 0, c.bodyY - 0.08, c.tz - 0.08, 0.2, 0.38, 0.2, c.tailWag, -0.95);
    b.add("earCat", "plush", c.f, -0.15, c.bodyY - 0.04, c.tz - 0.3, 0.28, 0.3, 0.14, c.tailWag + 0.55, -1.35);
    b.add("earCat", "plush", c.f, 0.15, c.bodyY - 0.04, c.tz - 0.3, 0.28, 0.3, 0.14, c.tailWag - 0.55, -1.35);
  },

  // ── 기본 옷 16벌 다시 그리기 (웹 제미나이 + 클로드 보정, 2026-12-10). 손님 30명이 입으므로 부품 ≤ 8(껍질 포함),
  //    색은 c.look.outfit·sub·acc·tie 만. 멜빵·가드너 끈은 세운 고리 대신 몸에 붙는 납작한 띠(겉옷 위로 튀어나와서). plainCloth 는 파일 끝에서 ──
  // 기본 옷 1차 일상 (docs/gemini/outfit-approved/base-round-1-daily.js)
  outfit_overalls(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 위 밝은 티셔츠 껍질(어깨·윗가슴 넓게 노출) + 아래 짧은 멜빵바지 껍질 (2겹)
    c.shell({ sx: 0.68, sy: 0.56, sz: 0.68, dy: 0.02 }, acc);
    c.shell({ sx: 0.72, sy: 0.28, sz: 0.72, dy: -0.14 });
    // 작고 낮춘 가슴 앞판
    if (!c.hasCenterPat) {
      b.add("ball", "plush", c.look.outfit, 0, bodyY - 0.04 * sb.sy, fz * 0.96, 0.3 * sb.sx, 0.2 * sb.sy, 0.22 * sb.sz);
    }
    // 멜빵 끈: 고리 대신 몸에 붙는 납작한 띠 — 앞 2줄(앞판 모서리 → 어깨) + 등 1줄(Y자 뒤판) (클로드: 고리가 어깨 앞뒤로 동그랗게 튀어나와서)
    for (let s = -1; s <= 1; s += 2) {
      b.add("pill", "plush", sub, s * 0.13 * sb.sx, bodyY + 0.13 * sb.sy, 0.26 * sb.sz, 0.17, 0.3 * sb.sy, 0.08, 0, -0.55, 0);
      b.add("ball", "plush", tie, s * 0.13 * sb.sx, bodyY + 0.04 * sb.sy, fz * 1.1, 0.13, 0.13, 0.1);
    }
    b.add("pill", "plush", sub, 0, bodyY + 0.06 * sb.sy, -0.31 * sb.sz, 0.2, 0.38 * sb.sy, 0.08, 0, 0.3, 0);
  },

  outfit_overalls_daily(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 위 밝은 이너 껍질 + 아래 퍼지는 청멜빵 원피스 껍질 (2겹)
    c.shell({ sx: 0.66, sy: 0.52, sz: 0.66, dy: 0.04 }, acc);
    c.shell({ sx: 0.76, sy: 0.54, sz: 0.76, dy: -0.08, hem: true });
    // 허리 구분 띠 + 치마 밑단 포인트 띠
    b.add("ring", "plush", sub, 0, bodyY + 0.03 * sb.sy, 0, 0.75 * sb.sx, 0.75 * sb.sz, 0.5, 0, Math.PI / 2);
    b.add("ring", "plush", tie, 0, bodyY - 0.24 * sb.sy, 0, 0.84 * sb.sx, 0.84 * sb.sz, 0.55, 0, Math.PI / 2);
    // 비대칭 한쪽 어깨끈(몸에 붙는 납작한 띠: 앞 1줄 + 등 1줄, 클로드: 고리가 어깨 앞뒤로 튀어나와서) + 큰 단추
    b.add("pill", "plush", sub, 0.16 * sb.sx, bodyY + 0.13 * sb.sy, 0.26 * sb.sz, 0.17, 0.3 * sb.sy, 0.08, 0, -0.55, -0.1);
    b.add("pill", "plush", sub, 0.12 * sb.sx, bodyY + 0.06 * sb.sy, -0.31 * sb.sz, 0.2, 0.38 * sb.sy, 0.08, 0, 0.3, 0.25);
    b.add("ball", "plush", tie, 0.16 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.1, 0.15, 0.15, 0.1);
    // 큰 둥근 주머니 (가슴 중앙 무늬가 있으면 옆으로 비킴)
    const px = c.hasCenterPat ? -0.16 * sb.sx : 0;
    const pz = c.hasCenterPat ? fz * 1.02 : fz * 1.1;
    b.add("ball", "plush", sub, px, bodyY - 0.05 * sb.sy, pz, 0.34 * sb.sx, 0.24 * sb.sy, 0.16 * sb.sz);
  },

  outfit_hoodie(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 넉넉한 후드티 껍질
    c.shell({ sx: 0.76, sy: 0.6, sz: 0.75, dy: 0.01 });
    // 등 뒤 크게 접힌 후드 덩어리 + 안감 롤
    b.add("ball", "plush", sub, 0, bodyY + 0.15 * sb.sy, -0.35 * sb.sz, 0.56 * sb.sx, 0.26 * sb.sy, 0.34 * sb.sz, 0, 0.25);
    b.add("ball", "plush", acc, 0, bodyY + 0.17 * sb.sy, -0.31 * sb.sz, 0.4 * sb.sx, 0.14 * sb.sy, 0.24 * sb.sz, 0, 0.25);
    // 목 깃 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", sub, 0, bodyY + 0.2 * sb.sy, -0.02 * sb.sz, 0.64 * sb.sx, 0.64 * sb.sz, 0.6, 0, Math.PI / 2);
    }
    // 앞 후드 끈 2줄
    for (let s = -1; s <= 1; s += 2) {
      b.add("pill", "plush", tie, s * 0.13 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.12, 0.12, 0.24 * sb.sy, 0.11, 0, -0.14, s * 0.08);
    }
    // 가로로 긴 앞 캥거루 주머니 + 밑단 시보리
    b.add("ball", "plush", sub, 0, bodyY - 0.11 * sb.sy, fz * 1.05, 0.46 * sb.sx, 0.2 * sb.sy, 0.16 * sb.sz);
    b.add("ring", "plush", tie, 0, bodyY - 0.21 * sb.sy, 0, 0.74 * sb.sx, 0.73 * sb.sz, 0.55, 0, Math.PI / 2);
  },

  outfit_pajama(b, c, K) {
    const { sb, bodyY, fz, acc, tie } = c;
    // 길고 통통한 잠옷 껍질
    c.shell({ sx: 0.74, sy: 0.66, sz: 0.73, dy: -0.04 });
    // 과장된 큰 둥근 잠옷 칼라 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", acc, 0, bodyY + 0.2 * sb.sy, -0.02 * sb.sz, 0.66 * sb.sx, 0.66 * sb.sz, 0.55, 0, Math.PI / 2);
      for (let s = -1; s <= 1; s += 2) {
        b.add("ball", "plush", acc, s * 0.18 * sb.sx, bodyY + 0.18 * sb.sy, fz * 0.72, 0.34 * sb.sx, 0.12 * sb.sy, 0.28 * sb.sz, s * 0.3, 0.28, -s * 0.22);
      }
    }
    // 앞 세로 단추 3개 (가슴 중앙 무늬가 있으면 가운데 단추 생략)
    const btns = [
      [bodyY + 0.08 * sb.sy, fz * 1.12],
      [bodyY - 0.03 * sb.sy, fz * 1.16],
      [bodyY - 0.14 * sb.sy, fz * 1.2],
    ];
    for (let i = 0; i < btns.length; i++) {
      if (c.hasCenterPat && i === 1) continue;
      b.add("ball", "plush", tie, 0, btns[i][0], btns[i][1], 0.13, 0.13, 0.11);
    }
    // 옆 가슴 주머니
    b.add("ball", "plush", acc, 0.22 * sb.sx, bodyY - 0.02 * sb.sy, fz * 0.96, 0.2 * sb.sx, 0.18 * sb.sy, 0.12 * sb.sz);
  },

  // 기본 옷 2차 외출 (docs/gemini/outfit-approved/base-round-2-outing.js)
  outfit_picnic(b, c, K) {
    const { sb, bodyY, fz, acc, tie } = c;
    // 치마형 원피스 껍질 + 큰 흰 앞치마 판
    c.shell({ sx: 0.72, sy: 0.58, sz: 0.72, dy: -0.02, hem: true });
    b.add("ball", "plush", acc, 0, bodyY - 0.1 * sb.sy, fz * 0.96, 0.44 * sb.sx, 0.34 * sb.sy, 0.22 * sb.sz);
    // 허리띠 + 등 뒤 큰 리본(날개 2장 + 매듭)
    b.add("ring", "plush", tie, 0, bodyY + 0.01 * sb.sy, 0, 0.74 * sb.sx, 0.73 * sb.sz, 0.5, 0, Math.PI / 2);
    for (let s = -1; s <= 1; s += 2) {
      b.add("earCat", "plush", tie, s * 0.14 * sb.sx, bodyY + 0.01 * sb.sy, -fz * 1.18, 0.18 * sb.sx, 0.24 * sb.sy, 0.12, Math.PI, 0, s * 1.25);
    }
    b.add("ball", "plush", tie, 0, bodyY + 0.01 * sb.sy, -fz * 1.2, 0.12, 0.12, 0.11);
    // 가슴 큰 꽃 장식 1송이 (가슴 중앙 무늬가 있으면 옆으로 비킴)
    const fx = c.hasCenterPat ? 0.18 * sb.sx : 0;
    const fzFl = c.hasCenterPat ? fz * 1.06 : fz * 1.16;
    const fry = c.hasCenterPat ? 0.35 : 0;
    b.add("star", "plush", acc, fx, bodyY + 0.12 * sb.sy, fzFl, 0.22, 0.22, 0.1, fry, -0.15);
    b.add("ball", "plush", K.PALETTE.butter, fx, bodyY + 0.12 * sb.sy, fzFl + 0.04 * sb.sz, 0.11, 0.11, 0.1);
  },

  outfit_vacation(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 하와이안 반팔 셔츠 껍질 + 밑단 띠
    c.shell({ sx: 0.7, sy: 0.56, sz: 0.7, dy: 0 });
    b.add("ring", "plush", acc, 0, bodyY - 0.2 * sb.sy, 0, 0.72 * sb.sx, 0.72 * sb.sz, 0.48, 0, Math.PI / 2);
    // 벌어진 큰 V 깃 2장 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      for (let s = -1; s <= 1; s += 2) {
        b.add("earCat", "plush", acc, s * 0.15 * sb.sx, bodyY + 0.16 * sb.sy, fz * 1.06, 0.2 * sb.sx, 0.24 * sb.sy, 0.1, s * 0.35, -0.15, -s * 2.35);
      }
    }
    // 앞 세로 여밈선 (가슴 중앙 무늬 없을 때만)
    if (!c.hasCenterPat) {
      b.add("pill", "plush", sub, 0, bodyY - 0.03 * sb.sy, fz * 1.05, 0.1, 0.34 * sb.sy, 0.1, 0, -0.14);
    }
    // 앞뒤 큰 꽃 무늬 3개 (좌우·등에 배치해 중앙 무늬 회피)
    b.add("star", "plush", tie, 0.2 * sb.sx, bodyY - 0.08 * sb.sy, fz * 1.04, 0.24, 0.24, 0.1, 0.42, -0.14);
    b.add("star", "plush", tie, -0.22 * sb.sx, bodyY + 0.02 * sb.sy, fz * 1.0, 0.22, 0.22, 0.1, -0.48, -0.14);
    b.add("star", "plush", tie, 0.12 * sb.sx, bodyY - 0.02 * sb.sy, -fz * 1.08, 0.26, 0.26, 0.1, Math.PI - 0.25, -0.14);
  },

  outfit_raincoat(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 퍼지는 우비 코트 껍질 + 밑단 방수 띠
    c.shell({ sx: 0.74, sy: 0.62, sz: 0.73, dy: -0.02, hem: true });
    b.add("ring", "plush", acc, 0, bodyY - 0.23 * sb.sy, 0, 0.82 * sb.sx, 0.81 * sb.sz, 0.5, 0, Math.PI / 2);
    // 등 뒤로 넘긴 후드 덩어리 (머리를 덮지 않음)
    b.add("dome", "plush", sub, 0, bodyY + 0.15 * sb.sy, -0.34 * sb.sz, 0.52 * sb.sx, 0.28 * sb.sy, 0.34 * sb.sz, 0, -1.05);
    // 방수 목 깃 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", acc, 0, bodyY + 0.2 * sb.sy, -0.01 * sb.sz, 0.64 * sb.sx, 0.64 * sb.sz, 0.55, 0, Math.PI / 2);
    }
    // 앞 굵은 세로 여밈 띠 + 큰 단추 2개 (중앙 무늬 시 여밈 생략·단추 옆 이동)
    if (!c.hasCenterPat) {
      b.add("pill", "plush", sub, 0, bodyY - 0.03 * sb.sy, fz * 1.07, 0.16 * sb.sx, 0.44 * sb.sy, 0.12, 0, -0.15);
    }
    const bx = c.hasCenterPat ? 0.14 * sb.sx : 0;
    b.add("ball", "plush", tie, bx, bodyY + 0.07 * sb.sy, fz * 1.18, 0.14, 0.14, 0.11);
    b.add("ball", "plush", tie, bx, bodyY - 0.1 * sb.sy, fz * 1.24, 0.14, 0.14, 0.11);
  },

  outfit_camping(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 탐험 조끼 껍질
    c.shell({ sx: 0.72, sy: 0.58, sz: 0.71, dy: 0 });
    // 탐험 목 스카프 링 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", tie, 0, bodyY + 0.19 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.55, 0, Math.PI / 2);
    }
    // 좌우 큰 카고 주머니 2개 (중앙 비켜 배치)
    for (let s = -1; s <= 1; s += 2) {
      b.add("ball", "plush", acc, s * 0.21 * sb.sx, bodyY - 0.04 * sb.sy, fz * 1.0, 0.24 * sb.sx, 0.22 * sb.sy, 0.16 * sb.sz, s * 0.35);
    }
    // 허리 벨트 + 버클
    b.add("ring", "plush", sub, 0, bodyY - 0.15 * sb.sy, 0, 0.76 * sb.sx, 0.75 * sb.sz, 0.58, 0, Math.PI / 2);
    b.add("ball", "plush", K.PALETTE.butter, 0, bodyY - 0.15 * sb.sy, fz * 1.2, 0.14, 0.12, 0.1);
    // 등 뒤 가로 침낭 말이 + 묶음 띠(cyl)
    b.add("pill", "plush", acc, 0, bodyY - 0.02 * sb.sy, -fz * 1.24, 0.26 * sb.sy, 0.5 * sb.sx, 0.26 * sb.sz, 0, 0, Math.PI / 2);
    b.add("cyl", "plush", tie, 0, bodyY - 0.02 * sb.sy, -fz * 1.24, 0.19 * sb.sy, 0.12 * sb.sx, 0.19 * sb.sz, 0, 0, Math.PI / 2);
  },

  // 기본 옷 3차 생활 (docs/gemini/outfit-approved/base-round-3-life.js)
  outfit_winter(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 빵빵한 패딩 껍질
    c.shell({ sx: 0.78, sy: 0.62, sz: 0.77, dy: 0 });
    // 두꺼운 털 칼라 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", acc, 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.72, 0, Math.PI / 2);
    }
    // 가로 퀼팅 띠 2줄 + 두꺼운 털 밑단
    b.add("ring", "plush", sub, 0, bodyY + 0.04 * sb.sy, 0, 0.76 * sb.sx, 0.75 * sb.sz, 0.45, 0, Math.PI / 2);
    b.add("ring", "plush", sub, 0, bodyY - 0.1 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.45, 0, Math.PI / 2);
    b.add("ring", "plush", acc, 0, bodyY - 0.21 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.68, 0, Math.PI / 2);
    // 앞 지퍼 띠 + 지퍼 손잡이 (가슴 중앙 무늬 없을 때만)
    if (!c.hasCenterPat) {
      b.add("pill", "plush", tie, 0, bodyY - 0.02 * sb.sy, fz * 1.16, 0.11, 0.4 * sb.sy, 0.1, 0, -0.14);
      b.add("ball", "plush", acc, 0, bodyY + 0.12 * sb.sy, fz * 1.18, 0.11, 0.11, 0.1);
    }
  },

  outfit_school(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 세일러 치마 교복 껍질
    c.shell({ sx: 0.7, sy: 0.58, sz: 0.7, dy: -0.01, hem: true });
    // 등 뒤 넓은 세일러 사각 깃 + 앞 V 깃 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ball", "plush", acc, 0, bodyY + 0.11 * sb.sy, -fz * 0.96, 0.56 * sb.sx, 0.28 * sb.sy, 0.18 * sb.sz, 0, 0.24);
      for (let s = -1; s <= 1; s += 2) {
        b.add("earCat", "plush", acc, s * 0.14 * sb.sx, bodyY + 0.15 * sb.sy, fz * 1.05, 0.18 * sb.sx, 0.22 * sb.sy, 0.1, s * 0.3, -0.15, -s * 2.25);
      }
      // 가슴 큰 세일러 리본 (가슴 중앙 무늬 없을 때만)
      if (!c.hasCenterPat) {
        for (let s = -1; s <= 1; s += 2) {
          b.add("earCat", "plush", tie, s * 0.11 * sb.sx, bodyY + 0.08 * sb.sy, fz * 1.15, 0.14 * sb.sx, 0.2 * sb.sy, 0.1, s * 0.18, -0.14, s * 1.25);
        }
      }
    }
    // 치마 밑단 띠 + 세일러 흰 줄
    b.add("ring", "plush", sub, 0, bodyY - 0.22 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.52, 0, Math.PI / 2);
    b.add("ring", "plush", acc, 0, bodyY - 0.17 * sb.sy, 0, 0.77 * sb.sx, 0.76 * sb.sz, 0.36, 0, Math.PI / 2);
  },

  outfit_chef(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 하얀 조리복 껍질
    c.shell({ sx: 0.7, sy: 0.6, sz: 0.69, dy: -0.02 });
    // 목 스카프 + 앞 매듭 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", acc, 0, bodyY + 0.19 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.56, 0, Math.PI / 2);
      b.add("earCat", "plush", acc, 0, bodyY + 0.13 * sb.sy, fz * 1.12, 0.16 * sb.sx, 0.18 * sb.sy, 0.11, 0, -0.15, Math.PI);
    }
    // 이중 여밈 큰 단추 2줄 4개 (중앙 무늬 시 양옆으로 벌림)
    const bx = (c.hasCenterPat ? 0.19 : 0.13) * sb.sx;
    for (let s = -1; s <= 1; s += 2) {
      b.add("ball", "plush", sub, s * bx, bodyY + 0.06 * sb.sy, fz * 1.08, 0.12, 0.12, 0.1);
      b.add("ball", "plush", sub, s * bx, bodyY - 0.05 * sb.sy, fz * 1.12, 0.12, 0.12, 0.1);
    }
    // 허리 앞치마 띠
    b.add("ring", "plush", tie, 0, bodyY - 0.16 * sb.sy, 0, 0.74 * sb.sx, 0.68 * sb.sz, 0.52, 0, Math.PI / 2);
  },

  outfit_gardener(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 가드너 작업 멜빵 껍질
    c.shell({ sx: 0.7, sy: 0.56, sz: 0.69, dy: -0.02 });
    // 몸 표면에 붙는 멜빵 끈 (앞 2줄 + 등 대각 1줄, 세로 ring 미사용; 클로드: 끈이 막대처럼 비스듬히 튀어나와 몸에 붙게 각도·깊이 고침)
    for (let s = -1; s <= 1; s += 2) {
      b.add("pill", "plush", sub, s * 0.15 * sb.sx, bodyY + 0.13 * sb.sy, 0.26 * sb.sz, 0.17, 0.3 * sb.sy, 0.08, 0, -0.55, 0);
    }
    b.add("pill", "plush", sub, 0, bodyY + 0.06 * sb.sy, -0.31 * sb.sz, 0.2, 0.38 * sb.sy, 0.08, 0, 0.3, 0.4);
    // 큰 캥거루 앞주머니 + 삐죽 나온 삽 손잡이 (중앙 무늬 시 옆으로 비킴)
    const px = c.hasCenterPat ? 0.14 * sb.sx : 0;
    b.add("ball", "plush", acc, px, bodyY - 0.06 * sb.sy, fz * 1.04, 0.38 * sb.sx, 0.22 * sb.sy, 0.16 * sb.sz);
    b.add("pill", "plush", tie, px + 0.1 * sb.sx, bodyY + 0.04 * sb.sy, fz * 1.12, 0.11, 0.22 * sb.sy, 0.11, 0, -0.14, -0.45);
    // 무릎·밑단 흙 패치 + 밑단 띠
    b.add("ball", "plush", acc, -0.2 * sb.sx, bodyY - 0.17 * sb.sy, fz * 1.06, 0.2 * sb.sx, 0.15 * sb.sy, 0.12, -0.35);
    b.add("ring", "plush", tie, 0, bodyY - 0.22 * sb.sy, 0, 0.74 * sb.sx, 0.73 * sb.sz, 0.45, 0, Math.PI / 2);
  },

  // 기본 옷 4차 축제 (docs/gemini/outfit-approved/base-round-4-festival.js)
  outfit_fairy(b, c, K) {
    const { sb, bodyY, fz, acc, tie } = c;
    // 요정 원피스 껍질
    c.shell({ sx: 0.7, sy: 0.54, sz: 0.7, dy: 0.01, hem: true });
    // 등 가운데에 붙어 크게 펼쳐진 파스텔 날개 2장
    for (let s = -1; s <= 1; s += 2) {
      b.add("earCat", "plush", acc, s * 0.24 * sb.sx, bodyY + 0.06 * sb.sy, -fz * 1.02, 0.34 * sb.sx, 0.46 * sb.sy, 0.12, -s * 0.32, -0.18, -s * 0.85);
    }
    // 허리 띠 + 좌우 허리 꽃 2개 + 밑단 띠
    b.add("ring", "plush", tie, 0, bodyY - 0.04 * sb.sy, 0, 0.72 * sb.sx, 0.71 * sb.sz, 0.46, 0, Math.PI / 2);
    for (let s = -1; s <= 1; s += 2) {
      b.add("star", "plush", acc, s * 0.2 * sb.sx, bodyY - 0.04 * sb.sy, fz * 1.06, 0.16, 0.16, 0.1, s * 0.42);
    }
    b.add("ring", "plush", acc, 0, bodyY - 0.2 * sb.sy, 0, 0.78 * sb.sx, 0.77 * sb.sz, 0.44, 0, Math.PI / 2);
    // 가슴 별 브로치 (가슴 중앙 무늬 없을 때만)
    if (!c.hasCenterPat) {
      b.add("star", "plush", tie, 0, bodyY + 0.11 * sb.sy, fz * 1.12, 0.2, 0.2, 0.1, 0, -0.14);
    }
  },

  outfit_idol(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 아이돌 무대 치마 껍질
    c.shell({ sx: 0.7, sy: 0.56, sz: 0.7, dy: 0, hem: true });
    // 양쪽 큰 금빛 어깨 견장 2개
    for (let s = -1; s <= 1; s += 2) {
      b.add("ball", "plush", acc, s * 0.3 * sb.sx, bodyY + 0.18 * sb.sy, 0, 0.24 * sb.sx, 0.14 * sb.sy, 0.22 * sb.sz, 0, 0, -s * 0.2);
    }
    // 가슴 큰 별 장식 (중앙 무늬 없을 때만) + 등 별 장식
    if (!c.hasCenterPat) {
      b.add("star", "plush", tie, 0, bodyY + 0.08 * sb.sy, fz * 1.14, 0.26, 0.26, 0.11, 0, -0.14);
    }
    b.add("star", "plush", acc, 0, bodyY + 0.05 * sb.sy, -fz * 1.1, 0.24, 0.24, 0.11, Math.PI, -0.14);
    // 허리 띠 + 치마 밑단 2겹 프릴 띠
    b.add("ring", "plush", sub, 0, bodyY - 0.02 * sb.sy, 0, 0.72 * sb.sx, 0.71 * sb.sz, 0.44, 0, Math.PI / 2);
    b.add("ring", "plush", tie, 0, bodyY - 0.15 * sb.sy, 0, 0.77 * sb.sx, 0.76 * sb.sz, 0.56, 0, Math.PI / 2);
    b.add("ring", "plush", acc, 0, bodyY - 0.22 * sb.sy, 0, 0.83 * sb.sx, 0.82 * sb.sz, 0.58, 0, Math.PI / 2);
  },

  outfit_halloween(b, c, K) {
    const { sb, bodyY, fz, sub, acc, tie } = c;
    // 보라 마녀 원피스 껍질 (등은 뱀파이어 망토 자리로 비움)
    c.shell({ sx: 0.7, sy: 0.58, sz: 0.7, dy: -0.01, hem: true });
    // 목 양옆 뒤로 높이 선 마녀 칼라 2장 (목 장식 없을 때만)
    if (!c.hasNeckAcc) {
      for (let s = -1; s <= 1; s += 2) {
        b.add("earCat", "plush", acc, s * 0.22 * sb.sx, bodyY + 0.2 * sb.sy, -0.16 * sb.sz, 0.22 * sb.sx, 0.26 * sb.sy, 0.11, -s * 0.45, -0.25, -s * 0.35);
      }
    }
    // 가슴 큰 호박 브로치 (주황 공 + 초록 꼭지, 중앙 무늬 시 옆으로 비킴)
    const px = c.hasCenterPat ? 0.16 * sb.sx : 0;
    const pz = c.hasCenterPat ? fz * 1.06 : fz * 1.15;
    b.add("ball", "plush", acc, px, bodyY + 0.07 * sb.sy, pz, 0.22, 0.17, 0.13);
    b.add("pill", "plush", K.PALETTE.leafDeep, px, bodyY + 0.16 * sb.sy, pz, 0.1, 0.11, 0.1, 0, 0, -0.2);
    // 허리 띠 + 밑단 금빛 띠
    b.add("ring", "plush", sub, 0, bodyY - 0.06 * sb.sy, 0, 0.73 * sb.sx, 0.72 * sb.sz, 0.45, 0, Math.PI / 2);
    b.add("ring", "plush", tie, 0, bodyY - 0.22 * sb.sy, 0, 0.8 * sb.sx, 0.79 * sb.sz, 0.5, 0, Math.PI / 2);
  },

  outfit_christmas(b, c, K) {
    const { sb, bodyY, fz, acc, tie } = c;
    // 산타 코트 껍질
    c.shell({ sx: 0.75, sy: 0.62, sz: 0.74, dy: -0.01, hem: true });
    // 두꺼운 흰 털 목 깃 (목 장식 없을 때만) + 굵은 흰 털 밑단 띠
    if (!c.hasNeckAcc) {
      b.add("ring", "plush", tie, 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.7, 0, Math.PI / 2);
    }
    b.add("ring", "plush", tie, 0, bodyY - 0.22 * sb.sy, 0, 0.84 * sb.sx, 0.83 * sb.sz, 0.75, 0, Math.PI / 2);
    // 흰 털 앞 여밈 세로 띠 (가슴 중앙 무늬 없을 때만)
    if (!c.hasCenterPat) {
      b.add("pill", "plush", tie, 0, bodyY - 0.02 * sb.sy, fz * 1.12, 0.16 * sb.sx, 0.44 * sb.sy, 0.12, 0, -0.15);
    }
    // 초록 허리 벨트 + 큰 금빛 버클
    b.add("ring", "plush", acc, 0, bodyY - 0.06 * sb.sy, 0, 0.78 * sb.sx, 0.77 * sb.sz, 0.56, 0, Math.PI / 2);
    b.add("ball", "plush", K.PALETTE.butter, 0, bodyY - 0.06 * sb.sy, fz * 1.24, 0.2, 0.16, 0.12);
  },

  // ── 20차: 모자 15종 + 사람 머리 7종 (제미나이 결과, 2026-12-08) ──
  // 게이밍 헤드셋: 밴드 + 각진 이어컵 2개 + 뺨으로 뻗은 붐 마이크 (4개)
  hat_headset(b, c, K) {
    b.add("band", "plush", c.band, 0, c.y(1.16), 0, 1.22, 1.16, 1.12);
    b.add("box", "plush", c.col, -0.62, c.y(1.08), 0, 0.2, 0.34, 0.32);
    b.add("box", "plush", c.col, 0.62, c.y(1.08), 0, 0.2, 0.34, 0.32);
    b.add("pill", "plush", c.band, -0.46, c.y(0.96), 0.34, 0.1, 0.42, 0.1, 0.55, Math.PI / 2, 0);
  },

  // 고양이귀 헤드폰: 밴드 + 관통형 양쪽 이어컵(1개) + 발광 RGB 고양이 귀 2개 (4개)
  hat_catphone(b, c, K) {
    const rgb = ["#F4A9C4", "#9ED9C5", "#B8C7F5"][Math.floor(Math.max(0, c.t || 0) * 1.6) % 3];
    b.add("band", "plush", c.band, 0, c.y(1.18), 0, 1.22, 1.18, 1.12);
    b.add("pill", "plush", c.col, 0, c.y(1.08), 0, 0.32, 1.38, 0.32, 0, 0, Math.PI / 2);
    b.add("earCat", "glow", rgb, -0.32, c.y(1.68), 0, 0.3, 0.34, 0.18, 0, 0, 0.3);
    b.add("earCat", "glow", rgb, 0.32, c.y(1.68), 0, 0.3, 0.34, 0.18, 0, 0, -0.3);
  },

  // 겨울 방한 귀마개: 얇은 밴드 + 크고 복슬한 양쪽 귀마개 + 윗면 털 띠 (4개)
  hat_earmuffs(b, c, K) {
    b.add("band", "plush", c.band, 0, c.y(1.18), 0, 1.24, 1.16, 1.06);
    b.add("ball", "plush", c.col, -0.64, c.y(1.08), 0, 0.32, 0.4, 0.4);
    b.add("ball", "plush", c.col, 0.64, c.y(1.08), 0, 0.32, 0.4, 0.4);
    b.add("ball", "plush", K.PALETTE.cream, 0, c.y(1.64), 0, 0.42, 0.14, 0.22);
  },

  // 아기자기 베레모: 옆으로 비스듬히 쓴 넓은 베레모 + 테두리 띠 + 꼭지 (3개)
  hat_beret(b, c, K) {
    // 테두리 띠를 몸통(ball)과 같은 기울기로 (12-09 사용자 「위만 대각선, 아래 선도 대각선으로」). 고리는 rz 가 자기 평면 안 회전이라
    // 기울지 않았다 → 고리 면의 법선을 몸통 윗면 법선(0.238, 0.966, -0.097)에 맞춘 ry·rx (클로드)
    b.add("ring", "plush", c.band, 0.03, c.y(1.45), -0.03, 0.95, 0.95, 0.38, 1.959, -1.31);
    b.add("ball", "plush", c.col, 0.06, c.y(1.58), -0.04, 1.18, 0.34, 1.1, 0, -0.1, -0.24);
    b.add("pill", "plush", c.band, 0.11, c.y(1.76), -0.06, 0.11, 0.16, 0.11, 0, -0.1, -0.24);
  },

  // 가을 털 비니: 도톰한 접힘 니트 띠 + 높은 돔 + 큼직한 크림 폼폼 (3개)
  hat_beanie(b, c, K) {
    b.add("ring", "plush", c.band, 0, c.y(1.44), -0.03, 1.12, 1.04, 0.64, 0, Math.PI / 2 - 0.08);
    b.add("dome", "plush", c.col, 0, c.y(1.44), -0.04, 1.06, 0.56, 1.0, 0, -0.08);
    // 폼폼이 돔 꼭대기(약 1.72) 위로 떠 있어서 돔에 붙임 (클로드)
    b.add("ball", "plush", K.PALETTE.cream, 0, c.y(1.8), -0.08, 0.3, 0.28, 0.3);
  },

  // 우비 후드: 머리 뒤·위를 감싸는 노란 후드 + 앞으로 툭 튀어나온 투명감 챙 + 라벤더 테두리 (3개)
  hat_rainhood(b, c, K) {
    // 12-09 사용자 「우비 후드 개박살」: 공 + 옆판 + 고리를 겹치니 울퉁불퉁하고 옆머리가 뚫고 나왔다 → 다시 만듦 (클로드)
    // 후드 = 뒤로 볼록한 반구(dome 을 rx -π/2 로 눕힘, 여는 면이 얼굴 쪽) 하나로 머리 뒤·위·옆을 감싸고, 얼굴은 여는 면으로 나온다
    b.add("dome", "plush", c.col, 0, c.y(1.13), 0.15, 1.52, 1.76, 1.34, 0, -Math.PI / 2);
    // 얼굴 둘레 테두리 (여는 면 가장자리에 붙임) + 턱 아래 끈 방울 두 개
    b.add("ring", "plush", c.band, 0, c.y(1.13), 0.17, 1.42, 1.24, 0.9);
    for (const s of [-1, 1]) b.add("ball", "plush", c.band, s * 0.15, c.y(0.62), 0.3, 0.12, 0.12, 0.12);
  },


  // 할로윈 마녀모자: 아주 넓은 챙 + 삐딱한 높은 고깔 + 주황 리본 띠 + 버클 (4개)
  hat_witch(b, c, K) {
    b.add("disc", "plush", c.col, 0, c.y(1.5), -0.02, 1.48, 0.11, 1.44, 0, -0.1);
    b.add("cone", "plush", c.col, -0.04, c.y(1.94), -0.08, 0.82, 0.96, 0.82, 0, -0.22, 0.14);
    b.add("ring", "plush", c.band, 0, c.y(1.57), -0.02, 0.84, 0.82, 0.42, 0, Math.PI / 2 - 0.1);
    b.add("box", "plush", K.PALETTE.butter, 0, c.y(1.58), 0.38, 0.18, 0.16, 0.12);
  },

  // 산타 모자: 두꺼운 흰 털 띠 + 옆으로 꺾인 빨간 모자 + 큰 흰 폼폼 (4개)
  hat_santa(b, c, K) {
    b.add("ring", "plush", c.band, 0, c.y(1.48), -0.02, 1.08, 1.04, 0.68, 0, Math.PI / 2 - 0.08);
    // 고깔 밑면이 털 띠와 각도가 달라 비스듬히 떠 보여서(12-09 사용자) 밑면은 띠와 같은 기울기로 세우고,
    // 옆으로 꺾이는 건 고깔 70% 높이에서 나오는 작은 고깔로 (클로드)
    b.add("cone", "plush", c.col, 0, c.y(1.8), -0.044, 0.9, 0.6, 0.86, 0, -0.08);
    b.add("ball", "plush", c.col, 0, c.y(1.92), -0.054, 0.27, 0.27, 0.27);
    b.add("cone", "plush", c.col, 0.225, c.y(1.811), -0.054, 0.28, 0.5, 0.28, 0, 0, -2.017);
    b.add("ball", "plush", c.band, 0.47, c.y(1.69), -0.054, 0.28, 0.26, 0.28);
  },

  // 수면 나이트캡: 민트 띠 + 뒤로 축 늘어진 긴 고깔 + 등 뒤 폼폼 + 이마 별 (4개)
  hat_sleepcap(b, c, K) {
    // 12-09 사용자 「나이트캡 개박살」: 작은 고깔이 정수리에만 얹히고 띠는 머리에 묻히고 꺾인 끝·폼폼이 따로 놀았다 → 다시 만듦 (클로드)
    // 머리 윗부분을 덮는 말랑한 덮개(비니처럼) + 덮개에서 뒤로 비스듬히 뻗는 고깔 하나 + 고깔 끝 폼폼 + 크림 띠 + 이마 별
    b.add("dome", "plush", c.col, 0, c.y(1.32), -0.05, 1.26, 0.84, 1.16);
    b.add("ring", "plush", c.band, 0, c.y(1.33), -0.05, 1.22, 1.12, 0.9, 0, Math.PI / 2 - 0.06);
    b.add("cone", "plush", c.col, 0, c.y(1.649), -0.45, 0.52, 0.85, 0.52, 0, -1.214);
    b.add("ball", "plush", c.band, 0, c.y(1.79), -0.87, 0.26, 0.26, 0.26);
    b.add("star", "plush", K.PALETTE.butter, 0, c.y(1.37), 0.56, 0.2, 0.2, 0.11);
  },


  // 새싹 밀짚모자: 넓은 둥근 챙 + 둥근 돔 크라운 + 초록 띠 + 옆 꽃 장식 (4개)
  hat_strawhat(b, c, K) {
    b.add("disc", "plush", c.col, 0, c.y(1.5), -0.02, 1.48, 0.11, 1.44, 0, -0.08);
    b.add("dome", "plush", c.col, 0, c.y(1.52), -0.02, 0.84, 0.38, 0.82, 0, -0.08);
    b.add("ring", "plush", c.band, 0, c.y(1.58), -0.02, 0.86, 0.84, 0.4, 0, Math.PI / 2 - 0.08);
    b.add("ball", "plush", K.PALETTE.pink, 0.42, c.y(1.62), 0.18, 0.22, 0.2, 0.2);
  },

  // 사파리 탐험모: 양옆이 살짝 들린 타원 챙 + 각진 크라운 + 가죽 띠 + 나뭇잎 깃털 (4개)
  hat_safari(b, c, K) {
    b.add("disc", "plush", c.col, 0, c.y(1.5), 0, 1.32, 0.11, 1.44, 0, -0.06);
    b.add("box", "plush", c.col, 0, c.y(1.66), -0.02, 0.74, 0.32, 0.82, 0, -0.06);
    b.add("ring", "plush", c.band, 0, c.y(1.57), -0.02, 0.86, 0.9, 0.42, 0, Math.PI / 2 - 0.06);
    b.add("earCat", "plush", K.PALETTE.leaf, -0.44, c.y(1.74), 0.04, 0.18, 0.34, 0.12, 0, 0, 0.42);
  },

  // 바캉스 버킷햇: 아래로 푹 내려온 종 모양 챙 + 평평한 원통 위판 + 하늘색 띠 (3개)
  hat_bucket(b, c, K) {
    b.add("cone", "plush", c.col, 0, c.y(1.52), 0, 1.32, 0.38, 1.28);
    b.add("cyl", "plush", c.col, 0, c.y(1.68), 0, 0.82, 0.24, 0.8);
    b.add("ring", "plush", c.band, 0, c.y(1.6), 0, 0.88, 0.86, 0.44, 0, Math.PI / 2);
  },

  // 봄날 꽃 화관: 초록 잎 화관 띠 + 이마 위 큼직한 파스텔 꽃 3송이 (4개)
  hat_flower(b, c, K) {
    // 화관 띠가 머리보다 커서 후광처럼 떠 보여 머리 둘레에 맞추고 꽃도 이마에 붙임 (클로드)
    b.add("ring", "plush", c.band, 0, c.y(1.4), 0, 0.88, 0.76, 0.42, 0, Math.PI / 2 - 0.08);
    b.add("ball", "plush", c.col, -0.3, c.y(1.45), 0.3, 0.28, 0.24, 0.24);
    b.add("ball", "plush", K.PALETTE.butter, 0, c.y(1.47), 0.37, 0.3, 0.26, 0.26);
    b.add("ball", "plush", c.col, 0.3, c.y(1.45), 0.3, 0.28, 0.24, 0.24);
  },

  // 꼬마 셰프 모자: 높은 원통 밴드 + 테두리 띠 + 뭉게구름 2단 토크 (4개)
  hat_chefhat(b, c, K) {
    b.add("cyl", "plush", c.col, 0, c.y(1.62), 0, 0.74, 0.36, 0.74);
    // 띠가 모자보다 넓은 얇은 고리라 후광처럼 떠 보여서(12-09 요리사옷 점검) 모자 밑동을 감싸는 도톰한 띠로
    b.add("cyl", "plush", c.band, 0, c.y(1.5), 0, 0.79, 0.14, 0.79);
    b.add("ball", "plush", c.col, 0, c.y(1.88), -0.02, 0.98, 0.48, 0.92);
    b.add("ball", "plush", c.col, 0, c.y(2.06), -0.02, 0.62, 0.32, 0.58);
  },

  // 아이돌 미니 왕관: 크기를 키운 오각 금관 + 벨벳 쿠션 + 앞면 별 보석 + 꼭대기 구슬 (4개)
  hat_crown(b, c, K) {
    // 뾰족한 데가 없어 노란 상자처럼 보여서 낮은 금관 띠 + 앞쪽 뿔 3개로 (클로드)
    b.add("cyl5", "plush", c.col, 0, c.y(1.56), 0, 0.74, 0.22, 0.72);
    b.add("cone", "plush", c.col, -0.26, c.y(1.76), 0.16, 0.2, 0.28, 0.2, 0, 0.2, 0.32);
    b.add("cone", "plush", c.col, 0, c.y(1.82), 0.22, 0.24, 0.36, 0.24, 0, 0.2);
    b.add("cone", "plush", c.col, 0.26, c.y(1.76), 0.16, 0.2, 0.28, 0.2, 0, 0.2, -0.32);
  },

  // 0: 내추럴 숏컷 (5개)
  hair_0(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, -0.18, c.y(1.42), 0.35, 0.38, 0.22, 0.24, 0, 0, 0.18);
    b.add("ball", "plush", c.hc, 0.2, c.y(1.41), 0.35, 0.34, 0.22, 0.24, 0, 0, -0.18);
    b.add("pill", "plush", c.hc, -0.44, c.y(1.16), 0.08, 0.16, 0.3, 0.18, 0, 0, 0.1);
    b.add("pill", "plush", c.hc, 0.44, c.y(1.16), 0.08, 0.16, 0.3, 0.18, 0, 0, -0.1);
  },

  // 1: 포근 단발뱅 (5개)
  hair_1(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.41), 0.38, 0.64, 0.22, 0.24);
    b.add("pill", "plush", c.hc, -0.46, c.y(1.06), -0.04, 0.26, 0.48, 0.32, 0, 0, -0.12);
    b.add("pill", "plush", c.hc, 0.46, c.y(1.06), -0.04, 0.26, 0.48, 0.32, 0, 0, 0.12);
    b.add("ball", "plush", c.hc, 0, c.y(0.96), -0.34, 0.64, 0.38, 0.28);
  },

  // 2: 롱 웨이브 (5개)
  hair_2(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.36, 0.58, 0.22, 0.24);
    b.add("pill", "plush", c.hc, -0.49, c.y(0.88), -0.1, 0.3, 0.72, 0.3);
    b.add("pill", "plush", c.hc, 0.49, c.y(0.88), -0.1, 0.3, 0.72, 0.3);
    b.add("ball", "plush", c.hc, 0, c.y(0.82), -0.36, 0.74, 0.7, 0.34);
  },

  // 3: 트윈 만두머리 (5개, 모자 쓰면 번 위치를 낮춤)
  hair_3(b, c, K) {
    const by = c.hasHat ? 1.24 : 1.54;
    const bx = c.hasHat ? 0.56 : 0.48;
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.41), 0.36, 0.56, 0.22, 0.24);
    b.add("ball", "plush", c.hc, -bx, c.y(by), -0.04, 0.36, 0.34, 0.34);
    b.add("ball", "plush", c.hc, bx, c.y(by), -0.04, 0.36, 0.34, 0.34);
    b.add("ring", "plush", c.acc, -bx * 0.86, c.y(by - 0.08), -0.04, 0.24, 0.24, 0.24, 0, Math.PI / 2 + 0.4);
  },

  // 4: 삐죽 숏컷 (5개, 모자 쓰면 정수리 뿔 생략)
  hair_4(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("earCat", "plush", c.hc, -0.2, c.y(1.41), 0.35, 0.28, 0.28, 0.18, 0, 0, -2.5);
    b.add("earCat", "plush", c.hc, 0.18, c.y(1.4), 0.35, 0.28, 0.28, 0.18, 0, 0, 2.4);
    if (!c.hasHat) {
      b.add("earCat", "plush", c.hc, -0.16, c.y(1.64), -0.04, 0.28, 0.36, 0.22, 0, 0, 0.35);
      b.add("earCat", "plush", c.hc, 0.18, c.y(1.66), -0.06, 0.28, 0.38, 0.22, 0, -0.1, -0.3);
    }
  },

  // 5: 코지 비니 (5개, 모자 쓰면 폼폼 생략)
  hair_5(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    // 비니 돔 꼭대기(1.56)가 머리 덮개 꼭대기(약 1.65)보다 낮아 갈색 머리가 비니를 뚫고 나왔다(12-09 사용자 「모자가 머리 때문에 다 안 나와」).
    // 모자를 안 쓸 땐 돔을 머리 위(약 1.72)까지 올려 덮고, 위에 모자를 쓰면 예전 크기 그대로 둔다 (모자와 겹치지 않게)
    b.add("dome", "plush", "#EDE2D5", 0, c.y(1.32), -0.05, c.hasHat ? 1.24 : 1.28, c.hasHat ? 0.48 : 0.8, c.hasHat ? 1.12 : 1.14);
    b.add("ring", "plush", "#D8C6B4", 0, c.y(1.31), -0.04, 1.24, 1.08, 1.2, 0, Math.PI / 2);
    b.add("ball", "plush", c.hc, 0, c.y(1.29), 0.36, 0.56, 0.18, 0.2);
    if (!c.hasHat) {
      b.add("ball", "plush", K.PALETTE.cream, 0, c.y(1.78), -0.06, 0.26, 0.24, 0.26);
    }
  },

  // 6: 리본 반묶음 (5개)
  hair_6(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.4), 0.35, 0.56, 0.22, 0.24);
    b.add("ball", "plush", c.hc, 0, c.y(0.88), -0.34, 0.66, 0.58, 0.3);
    b.add("ball", "plush", c.hc, 0, c.y(1.38), -0.48, 0.3, 0.26, 0.26);
    b.add("heart", "plush", c.acc, 0, c.y(1.4), -0.58, 0.3, 0.24, 0.14, Math.PI);
  },

  // ── 23차: 사람 헤어 7종 (제미나이 결과, 2026-12-10 · 투블럭 댄디는 보류) ──
  // 7: 하이 포니테일 (6개, 모자 쓰면 묶은 위치 낮춤)
  hair_7(b, c, K) {
    const ty = c.hasHat ? 1.22 : 1.54;
    const tz = c.hasHat ? -0.44 : -0.36;
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.36, 0.56, 0.22, 0.24);
    b.add("ring", "plush", c.acc, 0, c.y(ty), tz, 0.26, 0.26, 0.32, 0, Math.PI / 2 - 0.55);
    b.add("ball", "plush", c.hc, 0, c.y(ty - 0.04), tz - 0.14, 0.34, 0.34, 0.34);
    b.add("pill", "plush", c.hc, 0, c.y(c.hasHat ? 0.88 : 1.12), c.hasHat ? -0.52 : -0.5, 0.34, c.hasHat ? 0.56 : 0.68, 0.34, 0, -0.18);
    b.add("earCat", "plush", c.hc, 0, c.y(c.hasHat ? 0.58 : 0.74), c.hasHat ? -0.54 : -0.53, 0.24, 0.26, 0.2, 0, 0.15, Math.PI);
  },

  // 8: 히메 롱 스트레이트 (7개, 모서리 없는 둥근 pill로 일자 앞머리·턱선 옆머리·곧은 뒷머리)
  hair_8(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("pill", "plush", c.hc, 0, c.y(1.41), 0.36, 0.28, 0.62, 0.24, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      b.add("pill", "plush", c.hc, s * 0.46, c.y(1.1), 0.16, 0.28, 0.42, 0.26);
      b.add("pill", "plush", c.hc, s * 0.46, c.y(0.84), -0.14, 0.28, 0.64, 0.24);
    }
    b.add("pill", "plush", c.hc, 0, c.y(0.84), -0.35, 1.12, 0.64, 0.26);
  },

  // 9: 똥머리 (6개, 모자 쓰면 뒷목 낮은 번으로 이동)
  hair_9(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.35, 0.54, 0.2, 0.22);
    for (const s of [-1, 1]) {
      b.add("pill", "plush", c.hc, s * 0.46, c.y(1.14), 0.12, 0.14, 0.26, 0.14);
    }
    if (c.hasHat) {
      b.add("ball", "plush", c.hc, 0, c.y(1.18), -0.46, 0.42, 0.36, 0.38);
      b.add("ring", "plush", c.acc, 0, c.y(1.18), -0.34, 0.32, 0.32, 0.32);
    } else {
      b.add("ball", "plush", c.hc, 0, c.y(1.74), -0.06, 0.48, 0.42, 0.46);
      b.add("ring", "plush", c.acc, 0, c.y(1.58), -0.06, 0.34, 0.34, 0.34, 0, Math.PI / 2);
    }
  },

  // 10: 양갈래 땋기 (10개, 귀 뒤에서 어깨 앞으로 내려오는 굵은 3단 공 + 둘째와 끝 사이 얇은 c.acc 머리끈)
  // 12-15 사용자: 끝 공이 머리끈 색(c.acc)이라 머리 색을 바꿔도 맨 아래만 색이 고정돼 보였다 → 끝은 머리 색, 끈은 작은 고리로
  hair_10(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.35, 0.56, 0.22, 0.24);
    for (const s of [-1, 1]) {
      b.add("ball", "plush", c.hc, s * 0.54, c.y(1.04), -0.02, 0.28, 0.28, 0.28);
      b.add("ball", "plush", c.hc, s * 0.5, c.y(0.84), 0.12, 0.25, 0.26, 0.25);
      b.add("ring", "plush", c.acc, s * 0.47, c.y(0.725), 0.18, 0.21, 0.21, 0.75, 0, Math.PI / 2);
      b.add("ball", "plush", c.hc, s * 0.45, c.y(0.64), 0.22, 0.2, 0.21, 0.2);
    }
  },

  // 11: 뽀글 아프로 (8개 · 모자·캡이면 정수리 구름 빼고 낮춤 7개 · 후드면 이마·볼 곱슬만 4개)
  hair_11(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    // 12-10 뮤즈 검수: 우비 후드 밖으로 곱슬이 삐져나오고, 프로펠러 캡(꾸미기 파츠)은 hasHat 에 안 잡혀 정수리 구름 위에 떠 보였다 (클로드)
    if (c.hood) {
      // 후드 안: 이마 곱슬 + 얼굴 옆으로 살짝 보이는 볼 곱슬만
      b.add("ball", "plush", c.hc, 0, c.y(1.36), 0.36, 0.62, 0.24, 0.26);
      for (const s of [-1, 1]) b.add("ball", "plush", c.hc, s * 0.36, c.y(1.0), 0.3, 0.24, 0.26, 0.22);
      return;
    }
    if (c.hasHat || c.headPart) {
      // 모자·캡 아래: 정수리 구름을 빼고 옆·뒤 곱슬을 모자 챙 아래로 낮춰 모자가 머리에 앉게
      b.add("ball", "plush", c.hc, 0, c.y(1.42), 0.3, 0.7, 0.3, 0.36);
      for (const s of [-1, 1]) {
        b.add("ball", "plush", c.hc, s * 0.5, c.y(1.3), -0.02, 0.42, 0.42, 0.44);
        b.add("ball", "plush", c.hc, s * 0.52, c.y(1.0), -0.08, 0.46, 0.44, 0.46);
      }
      b.add("ball", "plush", c.hc, 0, c.y(1.12), -0.34, 0.8, 0.66, 0.46);
      return;
    }
    b.add("ball", "plush", c.hc, 0, c.y(1.48), 0.26, 0.72, 0.34, 0.42);
    for (const s of [-1, 1]) {
      b.add("ball", "plush", c.hc, s * 0.54, c.y(1.44), -0.02, 0.54, 0.54, 0.54);
      b.add("ball", "plush", c.hc, s * 0.56, c.y(1.06), -0.08, 0.52, 0.5, 0.52);
    }
    b.add("ball", "plush", c.hc, 0, c.y(1.24), -0.34, 0.86, 0.76, 0.5);
    b.add("ball", "plush", c.hc, 0, c.y(1.62), -0.06, 0.76, 0.46, 0.66);
  },

  // 12: 트윈테일 (8개, 모자 쓰면 묶은 위치 낮추고 바깥으로, 꼬리는 짧게)
  hair_12(b, c, K) {
    const ty = c.hasHat ? 1.2 : 1.48;
    const tx = c.hasHat ? 0.58 : 0.54;
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("ball", "plush", c.hc, 0, c.y(1.41), 0.36, 0.58, 0.22, 0.24);
    for (const s of [-1, 1]) {
      b.add("ring", "plush", c.acc, s * (tx + 0.04), c.y(ty), -0.07, 0.22, 0.22, 0.4, 0, Math.PI / 2, s * 0.35);
      // 12-15 사용자: 동그라미 아래 원통처럼 보였다 → 묶은 자리에서 부풀었다가 끝이 뾰족하게 모이는 물방울 꼬리
      const len = c.hasHat ? 0.8 : 1;
      b.add("ball", "plush", c.hc, s * (tx + 0.14), c.y(ty - 0.27 * len), -0.08, 0.32, 0.5 * len, 0.3, 0, 0, s * 0.18);
      b.add("earCat", "plush", c.hc, s * (tx + 0.2), c.y(ty - 0.6 * len), -0.08, 0.26, 0.36 * len, 0.24, 0, 0, s * 2.9);
    }
  },

  // 13: 울프 레이어드 (8개, 모자 간섭 없음)
  hair_13(b, c, K) {
    b.add("head", "plush", c.hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655);
    b.add("earCat", "plush", c.hc, -0.2, c.y(1.41), 0.36, 0.28, 0.24, 0.18, 0, 0, -2.45);
    b.add("earCat", "plush", c.hc, 0.2, c.y(1.41), 0.36, 0.28, 0.24, 0.18, 0, 0, 2.45);
    b.add("ball", "plush", c.hc, 0, c.y(0.94), -0.34, 0.68, 0.48, 0.3);
    for (const s of [-1, 1]) {
      b.add("earCat", "plush", c.hc, s * 0.5, c.y(0.84), -0.02, 0.26, 0.34, 0.2, 0, 0, -s * 2.3);
      b.add("earCat", "plush", c.hc, s * 0.3, c.y(0.76), -0.38, 0.28, 0.34, 0.22, s * 0.5, -0.45, -s * 2.5);
    }
  },
  // ── 21차: 소품 15종 (제미나이 결과, 2026-12-08) ──
  // 1. 동글 안경 (5부품) — 얼굴 반을 덮는 큰 둥근 테 + 귀까지 닿는 안경다리
  acc1_face(b, c, K) {
    const col = "#5A4F6B";
    for (const s of [-1, 1]) {
      // 검수: 안경다리가 얼굴 옆으로 수염처럼 튀어나와 머리 안쪽 귀 방향으로, 테 두께 0.34 → 0.24 (옆에서 판처럼 보이던 것)
      b.add("ring", "plush", col, s * 0.21, c.y(1.07), c.faceZ + 0.02, 0.38, 0.38, 0.24);
      b.add("pill", "plush", col, s * 0.44, c.y(1.08), c.faceZ - 0.24, 0.1, 0.44, 0.1, -s * 0.3, Math.PI / 2, 0);
    }
    b.add("pill", "plush", col, 0, c.y(1.09), c.faceZ + 0.03, 0.1, 0.14, 0.1, 0, 0, Math.PI / 2);
  },
  // 2. 바캉스 선글라스·튜브 (얼굴 4 + 몸 1 = 5부품)
  acc2_face(b, c, K) {
    for (const s of [-1, 1]) {
      b.add("ring", "plush", K.PALETTE.peach, s * 0.21, c.y(1.07), c.faceZ + 0.02, 0.38, 0.31, 0.34);
      b.add("disc", "plush", "#4A3E59", s * 0.21, c.y(1.07), c.faceZ + 0.025, 0.33, 0.1, 0.26, 0, Math.PI / 2, 0);
    }
  },
  acc2_body(b, c, K) {
    b.add("ring", "plush", K.PALETTE.sky, 0, c.bodyY - 0.04 * c.sb.sy, 0, 0.94 * c.sb.sx, 0.94 * c.sb.sz, 0.72, 0, Math.PI / 2, 0);
  },
  // 3. 포근 겨울 목도리 (4부품)
  acc3_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    b.add("ring", "plush", "#C9705F", 0, bodyY + 0.21 * sb.sy, 0, 0.78 * sb.sx, 0.78 * sb.sz, 0.85, 0, Math.PI / 2, 0);
    b.add("ring", "plush", K.PALETTE.cream, 0, bodyY + 0.22 * sb.sy, 0, 0.8 * sb.sx, 0.8 * sb.sz, 0.28, 0, Math.PI / 2, 0);
    b.add("pill", "plush", "#C9705F", 0.18 * sb.sx, bodyY - 0.02 * sb.sy, fz + 0.03, 0.24, 0.44, 0.14, 0, -0.14, 0.14);
    b.add("ball", "plush", K.PALETTE.cream, 0.21 * sb.sx, bodyY - 0.2 * sb.sy, fz + 0.05, 0.22, 0.12, 0.14, 0, -0.14, 0.14);
  },
  // 4. 나비넥타이·리본 (4부품)
  acc4_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    const bow = c.look.tie || K.PALETTE.butter;
    b.add("ring", "plush", "#5A4F6B", 0, bodyY + 0.2 * sb.sy, 0, 0.66 * sb.sx, 0.66 * sb.sz, 0.3, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]) {
      b.add("ball", "plush", bow, s * 0.16 * sb.sx, bodyY + 0.18 * sb.sy, fz + 0.02, 0.26, 0.2, 0.13, 0, 0, -s * 0.22);
    }
    b.add("ball", "plush", "#5A4F6B", 0, bodyY + 0.18 * sb.sy, fz + 0.05, 0.14, 0.14, 0.12);
  },
  // 5. 피크닉 가방·카메라 (5차 제미나이 다시: 가슴 큰 카메라 2 + 왼손 바구니 3 = 5부품)
  acc5_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    // 가슴 큰 파스텔 카메라 본체 + 앞으로 튀어나온 큰 렌즈 (2개, 끈 생략)
    b.add("ball", "plush", K.PALETTE.wall, 0.04 * sb.sx, bodyY + 0.01 * sb.sy, fz + 0.05, 0.46, 0.3, 0.18, 0, -0.14, 0);
    b.add("cyl", "plush", K.PALETTE.plum, 0.04 * sb.sx, bodyY, fz + 0.15, 0.25, 0.14, 0.25, 0, Math.PI / 2 - 0.14, 0);
  },
  acc5_hand(b, c, K) {
    if (c.side > 0) return;
    const { hx, hy, hz } = c;
    // 왼손에 든 피크닉 바구니: 버들색 몸통 + 아치 손잡이 + 위로 살짝 보이는 체크 천 (3개)
    b.add("ball", "plush", "#DFB88C", hx, hy - 0.19, hz + 0.04, 0.28, 0.22, 0.24);
    b.add("band", "plush", K.PALETTE.woodDeep, hx, hy - 0.1, hz + 0.04, 0.26, 0.22, 0.22);
    b.add("ball", "plush", "#ED8E96", hx, hy - 0.1, hz + 0.04, 0.22, 0.11, 0.18);
  },
  // 6. 모험가 배낭 (5부품)
  acc6_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    b.add("ball", "plush", "#C8936E", 0, bodyY + 0.02 * sb.sy, -fz - 0.12, 0.56 * sb.sx, 0.56 * sb.sy, 0.34);
    b.add("dome", "plush", "#A87654", 0, bodyY + 0.14 * sb.sy, -fz - 0.13, 0.54 * sb.sx, 0.26 * sb.sy, 0.34, 0, -0.15, 0);
    b.add("cyl", "plush", K.PALETTE.leaf, 0, bodyY + 0.3 * sb.sy, -fz - 0.11, 0.16, 0.54 * sb.sx, 0.16, 0, 0, Math.PI / 2);
    b.add("ball", "plush", K.PALETTE.butter, 0, bodyY - 0.08 * sb.sy, -fz - 0.26, 0.34 * sb.sx, 0.22 * sb.sy, 0.14);
    b.add("ring", "plush", "#7A5E4E", 0, bodyY + 0.1 * sb.sy, -0.02, 0.72 * sb.sx, 0.72 * sb.sz, 0.18, 0, Math.PI / 2, 0);
  },
  // 7. K-Pop 마이크 (4부품, 오른손)
  acc7_hand(b, c, K) {
    if (c.side <= 0) return;
    const { hx, hy, hz } = c;
    b.add("pill", "plush", "#4A3E59", hx, hy + 0.1, hz, 0.13, 0.46, 0.13, 0, 0.28, 0);
    b.add("ring", "plush", "#F29BB5", hx, hy + 0.32, hz + 0.07, 0.26, 0.26, 0.42, 0, Math.PI / 2 + 0.28, 0);
    b.add("ball", "plush", "#DCD6E6", hx, hy + 0.44, hz + 0.11, 0.34, 0.34, 0.34);
    b.add("star", "glow", K.PALETTE.butter, hx + 0.12, hy + 0.54, hz + 0.22, 0.18, 0.18, 0.1, 0, 0, -0.25);
  },
  // 8. 뱀파이어 망토·호박 (21-2차 다시, 몸 4 + 왼손 2 = 6부품)
  acc8_body(b, c, K) {
    const { sb, bodyY, fz, sitting } = c;
    const capeH = (sitting ? 0.4 : 0.52) * sb.sy;
    const capeY = bodyY + (sitting ? 0.06 : 0) * sb.sy;
    // 어깨를 감싸는 상단 망토 + 아래로 넓게 퍼지는 종 모양 치마(발 위에서 종료)
    b.add("ball", "plush", "#4A3E59", 0, bodyY + 0.14 * sb.sy, -fz + 0.04, 0.74 * sb.sx, 0.28 * sb.sy, 0.3);
    b.add("cone", "plush", "#4A3E59", 0, capeY, -fz + 0.01, 0.98 * sb.sx, capeH, 0.34, 0, 0.12, 0);
    // 목 뒤에서 머리 아래까지 크게 펼쳐지는 붉은 세운 깃 (거꾸로 세운 cone)
    // 검수: 깃이 머리 높이에 있어 뒷머리를 붉은 초승달처럼 가로질러 목 높이로 내리고 뒤로 눕힘
    b.add("cone", "plush", "#9C4257", 0, bodyY + 0.25 * sb.sy, -fz - 0.06, 0.94 * sb.sx, 0.28 * sb.sy, 0.24, 0, -0.35, Math.PI);
    // 목 앞 금색 망토 잠금 장식
    b.add("ball", "plush", "#E6C265", 0, bodyY + 0.21 * sb.sy, fz + 0.01, 0.16, 0.16, 0.12);
  },

  acc8_hand(b, c, K) {
    if (c.side >= 0) return;
    const { hx, hy, hz } = c;
    b.add("ball", "plush", "#EDA672", hx, hy - 0.14, hz + 0.04, 0.4, 0.32, 0.4);
    b.add("arch", "plush", "#5A4F6B", hx, hy + 0.02, hz + 0.04, 0.32, 0.22, 0.12);
  },
  // 9. 가을 따뜻한 텀블러 (4부품, 왼손)
  acc9_hand(b, c, K) {
    if (c.side >= 0) return;
    const { hx, hy, hz } = c;
    b.add("cyl", "plush", "#E39A72", hx, hy + 0.14, hz + 0.05, 0.3, 0.48, 0.3);
    b.add("cyl", "plush", K.PALETTE.cream, hx, hy + 0.1, hz + 0.05, 0.32, 0.17, 0.32);
    b.add("cyl", "plush", "#7A5E4E", hx, hy + 0.41, hz + 0.05, 0.27, 0.11, 0.27);
    b.add("ball", "glow", K.PALETTE.white, hx, hy + 0.56, hz + 0.05, 0.14, 0.18, 0.14);
  },
  // 10. 꿈나라 요정 날개 (5차 제미나이 다시: 나비 날개 4 + 매듭 = 5부품)
  acc10_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    // 어깨 밖으로 크게 펼친 하늘·라벤더 나비 날개 4장 + 등 가운데 버터 매듭 (5개)
    for (const s of [-1, 1]) {
      b.add("earCat", "plush", K.PALETTE.sky, s * 0.46 * sb.sx, bodyY + 0.2 * sb.sy, -fz - 0.06, 0.44 * sb.sx, 0.62 * sb.sy, 0.1, -s * 0.25, -0.15, -s * 1.05);
      b.add("earCat", "plush", K.PALETTE.lavender, s * 0.36 * sb.sx, bodyY - 0.04 * sb.sy, -fz - 0.07, 0.32 * sb.sx, 0.44 * sb.sy, 0.1, -s * 0.22, -0.1, -s * 2.15);
    }
    b.add("ball", "plush", K.PALETTE.butter, 0, bodyY + 0.08 * sb.sy, -fz - 0.06, 0.2 * sb.sx, 0.22 * sb.sy, 0.14);
  },
  // 11. 사탕 홍조 스파클 (4부품)
  acc11_face(b, c, K) {
    for (const s of [-1, 1]) {
      b.add("ball", "plush", "#F59BB4", s * 0.34, c.y(0.95), c.faceZ - 0.09, 0.22, 0.13, 0.08); // 검수: 옆에서 볼 밖으로 혹처럼 튀어나와 안으로
    }
    b.add("star", "glow", "#FFE6A3", 0.48, c.y(1.24), c.faceZ - 0.04, 0.24, 0.24, 0.1, 0, 0, -0.25);
    b.add("star", "plush", "#FFF3C4", -0.48, c.y(1.2), c.faceZ - 0.04, 0.18, 0.18, 0.1, 0, 0, 0.3);
  },
  // 12. 하트 선글라스 (5부품)
  acc12_face(b, c, K) {
    for (const s of [-1, 1]) {
      b.add("heart", "plush", "#F29BB5", s * 0.22, c.y(1.07), c.faceZ + 0.02, 0.38, 0.36, 0.12);
      b.add("heart", "plush", "#694158", s * 0.22, c.y(1.07), c.faceZ + 0.045, 0.28, 0.26, 0.1);
    }
    b.add("pill", "plush", "#E6C265", 0, c.y(1.1), c.faceZ + 0.04, 0.1, 0.16, 0.1, 0, 0, Math.PI / 2);
  },
  // 13. PC방 알바 앞치마 (5차, 옛 이름 골드 앞치마 조끼, 5부품)
  acc13_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    // PC방 알바 앞치마: 버터 앞치마 판 + 목 끈 2줄 + 배 큰 금색 주머니 + 가슴 큰 별 배지 (5개)
    b.add("ball", "plush", "#F7E3A8", 0, bodyY - 0.04 * sb.sy, fz * 0.58, 0.52 * sb.sx, 0.56 * sb.sy, 0.46 * sb.sz, 0, -0.1, 0);
    for (const s of [-1, 1]) {
      b.add("pill", "plush", "#E6C265", s * 0.15 * sb.sx, bodyY + 0.16 * sb.sy, fz * 0.98, 0.11, 0.22 * sb.sy, 0.08, s * 0.2, -0.22, s * 0.22);
    }
    b.add("ball", "plush", "#E6C265", 0, bodyY - 0.15 * sb.sy, fz * 1.18, 0.36 * sb.sx, 0.18 * sb.sy, 0.14 * sb.sz, 0, -0.1, 0);
    b.add("star", "plush", "#E5A54B", 0, bodyY + 0.06 * sb.sy, fz * 1.3, 0.22, 0.22, 0.1, 0, -0.12, 0);
  },
  // 14. 고양이귀 게이밍 바이저 (옛 이름 RGB 고양이귀 바이저, 5차 제미나이 원안 그대로 — 사용자 「눈 가리는 게 멋있다」, 색 고정 7부품)
  acc14_face(b, c, K) {
    // 머리에 밀착한 라벤더 머리띠 + 바깥 라벤더·안쪽 분홍 2겹 고양이 귀 + 눈을 덮는 네모 바이저 (7개)
    b.add("band", "plush", K.PALETTE.lavender, 0, c.y(1.08), 0.04, 1.18, 0.94, 0.85);
    for (const s of [-1, 1]) {
      b.add("earCat", "plush", K.PALETTE.lavender, s * 0.38, c.y(1.58), 0.04, 0.36, 0.36, 0.16, 0, 0, -s * 0.34);
      b.add("earCat", "plush", K.PALETTE.pink, s * 0.38, c.y(1.56), 0.1, 0.2, 0.21, 0.1, 0, 0, -s * 0.34);
    }
    b.add("box", "plush", K.PALETTE.lavender, 0, c.y(1.12), c.faceZ - 0.03, 0.92, 0.28, 0.22);
    b.add("box", "glow", K.PALETTE.mint, 0, c.y(1.12), c.faceZ + 0.01, 0.82, 0.19, 0.18);
  },
  // 15. VIP 사장님 제복 (12-08 사용자 「앞판만 있어? 뒤도 없고 디테일도 떨어져, VIP 건데」 → 클로드가 다시 짬, 11부품. 옷 장식은 렌더러가 숨기고 소매는 재킷 색)
  // 옷 위에 몸 전체를 감싸는 짙은 보라 재킷 껍질 + 흰 셔츠 V + 금단추 + 금 견장·깃·밑단 + 앞뒤로 감기는 분홍 띠 + 별 훈장
  acc15_body(b, c, K) {
    const { sb, bodyY, fz } = c;
    const navy = "#4A3E59", gold = "#E6C265";
    b.add("outfitShell", "plush", navy, 0, bodyY - 0.015 * sb.sy, 0, 0.77 * sb.sx, 0.6 * sb.sy, 0.77 * sb.sz);
    b.add("ring", "plush", gold, 0, bodyY - 0.2 * sb.sy, 0, 0.83 * sb.sx, 0.83 * sb.sz, 0.12, 0, Math.PI / 2, 0);
    b.add("ring", "plush", gold, 0, bodyY + 0.2 * sb.sy, 0, 0.58 * sb.sx, 0.58 * sb.sz, 0.22, 0, Math.PI / 2, 0);
    b.add("earCat", "plush", K.PALETTE.cream, 0, bodyY + 0.1 * sb.sy, fz + 0.01, 0.22, 0.24, 0.1, 0, -0.1, Math.PI);
    for (const s of [-1, 1]) {
      b.add("pill", "plush", gold, s * 0.36 * sb.sx, bodyY + 0.2 * sb.sy, 0, 0.16, 0.28 * sb.sx, 0.18, 0, 0, s * 1.45);
      b.add("ball", "plush", gold, s * 0.07 * sb.sx, bodyY - 0.08 * sb.sy, fz + 0.04, 0.1, 0.1, 0.08);
    }
    // 어깨띠: 곧은 막대 2개는 둥근 몸을 못 따라가 밑단·옆구리로 뚫고 나와(사용자 12-08) 몸을 비스듬히 한 바퀴 감는 고리 하나로
    b.add("ring", "plush", "#DB7A8C", 0, bodyY + 0.02 * sb.sy, 0, 0.73 * sb.sz, 0.7 * sb.sx, 0.36, Math.PI / 2, Math.PI / 2 - 0.6, 0); // ry 90° 후 rx 로 기울여 고리 면이 앞뒤로 비스듬히
    b.add("star", "plush", K.PALETTE.butter, -0.16 * sb.sx, bodyY + 0.05 * sb.sy, fz + 0.06, 0.17, 0.17, 0.1);
  },



};

// 다시 그린 기본 옷 16벌은 옷감 무늬를 끈다(렌더러 addCharacter 가 plainCloth 를 보고 b.fabric = -1)
export const PLAIN_CLOTH_OUTFITS = ["outfit_overalls", "outfit_overalls_daily", "outfit_hoodie", "outfit_pajama", "outfit_picnic", "outfit_vacation", "outfit_raincoat", "outfit_camping", "outfit_winter", "outfit_school", "outfit_chef", "outfit_gardener", "outfit_fairy", "outfit_idol", "outfit_halloween", "outfit_christmas"];
for (const id of PLAIN_CLOTH_OUTFITS) CHARACTER_MODELS[id].plainCloth = true;
