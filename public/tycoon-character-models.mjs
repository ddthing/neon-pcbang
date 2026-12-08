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
};
