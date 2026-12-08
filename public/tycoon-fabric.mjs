// 길모퉁이 PC방 — 봉제인형 옷감·바느질 텍스처 (Canvas 2D 순수 그리기 함수, Three.js 없음)
// 원안: 제미나이 (노션 「기존 옷 16벌 옷감 무늬 보완」 · 「캐릭터 디테일 텍스처」, 2026-12-08) → 클로드 연결.
// 규칙: 흰 바탕 회색조(셰이더가 옷 색에 곱한다), 순흑 없음, 반복 주기는 256 의 약수(등 뒤 이음새 끊김 없음).
// 옷 껍질 UV: x 128 = 정면, 64·192 = 옆솔기, 0·256 = 등 뒤 이음새, y 0 = 목선 → 256 = 밑단.

/** 결정론적 해시 (다시 만들어도 같은 결) */
export function hash01(seed, idx) {
  let n = ((seed + 1) * 374761393 + (idx + 1) * 668265263) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** 펠트·원단 보풀 결 (safeBox 안은 scale 만큼 옅게 — 얼굴 표정 보호용) */
export function drawFeltGrain(
  ctx, w, h,
  { step = 4, seed = 17, darkRgba = "rgba(88, 76, 82, 0.04)", lightRgba = "rgba(255, 255, 255, 0.07)", safeBox = null } = {},
) {
  const s = w / 256;
  ctx.save();
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) | 0;
      const r = hash01(seed, i);
      if (r < 0.24) continue;
      let mul = 1;
      if (safeBox && x >= safeBox.x0 && x <= safeBox.x1 && y >= safeBox.y0 && y <= safeBox.y1) mul = safeBox.scale ?? 0.35;
      ctx.globalAlpha = mul;
      ctx.fillStyle = r > 0.62 ? lightRgba : darkRgba;
      const sz = r > 0.84 ? 3 * s : 2 * s;
      const ox = (hash01(seed + 5, i) - 0.5) * 1.4 * s;
      ctx.fillRect(x + ox, y, sz, 1.5 * s);
    }
  }
  ctx.restore();
}

/** 손바느질 솔기: [7,5] 둥근 점선 + 눌린 홈 + 흰 실 하이라이트 (옷·몸·손발·얼굴 공통) */
export function drawPlushSeam(
  ctx, x1, y1, x2, y2,
  {
    lineWidth = 2.6,
    dash = [7, 5],
    grooveColor = "rgba(116, 108, 118, 0.22)",
    threadColor = "#7e7e7e",
    highlightColor = "rgba(255, 255, 255, 0.52)",
    grooveWidth = null,
    curvedCx = null,
    curvedCy = null,
  } = {},
) {
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (curvedCx != null && curvedCy != null) ctx.quadraticCurveTo(curvedCx, curvedCy, x2, y2);
    else ctx.lineTo(x2, y2);
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (grooveColor) {
    ctx.strokeStyle = grooveColor;
    ctx.lineWidth = grooveWidth ?? lineWidth * 2.1;
    ctx.setLineDash([]);
    trace();
    ctx.stroke();
  }
  ctx.strokeStyle = threadColor;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash(dash);
  trace();
  ctx.stroke();
  if (highlightColor) {
    ctx.translate(-0.8, -0.8);
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = Math.max(1, lineWidth * 0.48);
    ctx.setLineDash(dash);
    trace();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrayButton(ctx, cx, cy, r, shade = "#7d7d7d") {
  ctx.save();
  ctx.fillStyle = "#c8c8c8";
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.14, r * 1.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.2, r * 0.22);
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#f4f4f4";
  ctx.lineWidth = Math.max(1.2, r * 0.2);
  ctx.lineCap = "round";
  const d = r * 0.34;
  ctx.beginPath();
  ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d);
  ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d);
  ctx.stroke();
  ctx.restore();
}

function drawFourStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** 옷장 옷 16벌의 style → 옷감 번호 (= 옷장 id). 목록에 없는 옷(직원·앞치마 등)은 옷감 없음(-1) */
export const OUTFIT_FABRIC_STYLES = [
  "overalls", "overalls_daily", "hoodie", "pajama", "fairy", "picnic", "vacation", "raincoat",
  "camping", "winter", "school", "chef", "gardener", "idol", "halloween", "christmas",
];
export const OUTFIT_FABRIC_COUNT = OUTFIT_FABRIC_STYLES.length;
export function outfitFabricIndex(style) {
  return OUTFIT_FABRIC_STYLES.indexOf(style);
}

/** 옷 한 벌(id 0..15)의 옷감 무늬 — size×size, 흰 바탕 회색조 */
export function drawOutfitFabric(ctx, outfitId, size = 256) {
  const w = size, h = size, s = size / 256, P = (v) => v * s;
  const dash = [7 * s, 5 * s];
  const seamOpts = { lineWidth: 2.5 * s, dash, grooveColor: "rgba(130, 130, 130, 0.25)", threadColor: "#8a8a8a", highlightColor: "rgba(255, 255, 255, 0.72)" };
  const lightSeamOpts = { lineWidth: 2.3 * s, dash, grooveColor: "rgba(96, 96, 96, 0.24)", threadColor: "#f8f8f8", highlightColor: "rgba(255, 255, 255, 0.65)" };

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  switch (outfitId) {
    case 0: { // 기본 멜빵: 능직 캔버스 + 가슴 포켓 + X단추 + 밑단 커프
      ctx.fillStyle = "#f2f2f2";
      for (let i = -256; i < 512; i += 16) {
        ctx.beginPath(); ctx.moveTo(P(i), 0); ctx.lineTo(P(i + 7), 0); ctx.lineTo(P(i + 7 - 256), h); ctx.lineTo(P(i - 256), h); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#e6e6e6"; ctx.fillRect(0, P(122), w, P(134));
      ctx.fillStyle = "#d4d4d4";
      ctx.fillRect(P(90), 0, P(16), P(74)); ctx.fillRect(P(150), 0, P(16), P(74));
      ctx.fillRect(P(14), 0, P(16), P(116)); ctx.fillRect(P(226), 0, P(16), P(116));
      ctx.fillStyle = "#d8d8d8"; drawRoundedRect(ctx, P(86), P(52), P(84), P(86), P(8)); ctx.fill();
      ctx.fillStyle = "#cbcbcb"; drawRoundedRect(ctx, P(106), P(74), P(44), P(36), P(6)); ctx.fill();
      drawPlushSeam(ctx, P(108), P(76), P(108), P(108), lightSeamOpts);
      drawPlushSeam(ctx, P(148), P(76), P(148), P(108), lightSeamOpts);
      drawPlushSeam(ctx, P(108), P(108), P(148), P(108), lightSeamOpts);
      ctx.fillStyle = "#efefef"; ctx.fillRect(0, P(220), w, P(36));
      drawPlushSeam(ctx, 0, P(220), w, P(220), seamOpts);
      drawPlushSeam(ctx, P(64), P(20), P(64), P(218), seamOpts);
      drawPlushSeam(ctx, P(192), P(20), P(192), P(218), seamOpts);
      drawPlushSeam(ctx, P(86), P(54), P(170), P(54), lightSeamOpts);
      drawPlushSeam(ctx, P(86), P(54), P(86), P(136), lightSeamOpts);
      drawPlushSeam(ctx, P(170), P(54), P(170), P(136), lightSeamOpts);
      drawGrayButton(ctx, P(98), P(62), P(7.5), "#7a7a7a");
      drawGrayButton(ctx, P(158), P(62), P(7.5), "#7a7a7a");
      break;
    }
    case 1: { // 일상 멜빵: 굵은 코듀로이 세로 골 + 둥근 배 포켓 + 라벨
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = "#e6e6e6"; ctx.fillRect(P(x), 0, P(8), h);
        ctx.fillStyle = "#f9f9f9"; ctx.fillRect(P(x + 8), 0, P(8), h);
      }
      ctx.fillStyle = "#d2d2d2";
      ctx.fillRect(P(92), 0, P(16), P(68)); ctx.fillRect(P(148), 0, P(16), P(68));
      ctx.fillRect(P(20), 0, P(16), P(108)); ctx.fillRect(P(220), 0, P(16), P(108));
      drawRoundedRect(ctx, P(88), P(52), P(80), P(84), P(16)); ctx.fill();
      ctx.fillStyle = "#c4c4c4"; drawRoundedRect(ctx, P(94), P(146), P(68), P(54), P(14)); ctx.fill();
      drawPlushSeam(ctx, P(96), P(150), P(96), P(196), lightSeamOpts);
      drawPlushSeam(ctx, P(160), P(150), P(160), P(196), lightSeamOpts);
      drawPlushSeam(ctx, P(98), P(198), P(158), P(198), lightSeamOpts);
      drawPlushSeam(ctx, P(88), P(56), P(88), P(130), lightSeamOpts);
      drawPlushSeam(ctx, P(168), P(56), P(168), P(130), lightSeamOpts);
      ctx.fillStyle = "#989898"; ctx.fillRect(P(116), P(84), P(24), P(14));
      ctx.fillStyle = "#ffffff"; ctx.fillRect(P(120), P(89), P(16), P(4));
      drawPlushSeam(ctx, P(64), P(18), P(64), P(248), seamOpts);
      drawPlushSeam(ctx, P(192), P(18), P(192), P(248), seamOpts);
      drawGrayButton(ctx, P(100), P(60), P(7), "#7c7c7c");
      drawGrayButton(ctx, P(156), P(60), P(7), "#7c7c7c");
      break;
    }
    case 2: { // 캐주얼 후드: 기모 + 조임끈 + 캥거루 포켓 + 시보리
      drawFeltGrain(ctx, w, h, { step: 4, seed: 22, darkRgba: "rgba(155,155,155,0.16)", lightRgba: "rgba(255,255,255,0.5)" });
      ctx.fillStyle = "#dcdcdc";
      ctx.beginPath(); ctx.moveTo(P(88), 0); ctx.lineTo(P(168), 0); ctx.lineTo(P(128), P(42)); ctx.closePath(); ctx.fill();
      for (const sx of [-1, 1]) {
        const kx = 128 + sx * 13;
        drawPlushSeam(ctx, P(kx), P(18), P(kx + sx * 2), P(96), { lineWidth: 4.5 * s, dash: [], grooveColor: "rgba(120,120,120,0.35)", threadColor: "#f7f7f7", highlightColor: null });
        ctx.fillStyle = "#7e7e7e"; drawRoundedRect(ctx, P(kx + sx * 2 - 3.5), P(92), P(7), P(15), P(3)); ctx.fill();
      }
      ctx.fillStyle = "#dedede";
      ctx.beginPath(); ctx.moveTo(P(86), P(140)); ctx.lineTo(P(170), P(140)); ctx.lineTo(P(182), P(206)); ctx.lineTo(P(74), P(206)); ctx.closePath(); ctx.fill();
      drawPlushSeam(ctx, P(88), P(142), P(168), P(142), seamOpts);
      drawPlushSeam(ctx, P(86), P(142), P(76), P(204), seamOpts);
      drawPlushSeam(ctx, P(170), P(142), P(180), P(204), seamOpts);
      ctx.fillStyle = "#d4d4d4"; ctx.fillRect(0, P(214), w, P(42));
      for (let x = 0; x < 256; x += 8) { ctx.fillStyle = x % 16 === 0 ? "#c0c0c0" : "#efefef"; ctx.fillRect(P(x), P(216), P(4), P(40)); }
      drawPlushSeam(ctx, 0, P(214), w, P(214), seamOpts);
      drawPlushSeam(ctx, P(64), P(24), P(64), P(212), seamOpts);
      drawPlushSeam(ctx, P(192), P(24), P(192), P(212), seamOpts);
      break;
    }
    case 3: { // 포근한 잠옷: 세로 스트라이프 + 라펠 파이핑 + 3단추
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = "#d0d0d0"; ctx.fillRect(P(x), 0, P(16), h);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(P(x + 16), 0, P(16), h);
      }
      ctx.fillStyle = "#f2f2f2"; ctx.fillRect(P(116), P(22), P(24), P(234));
      drawPlushSeam(ctx, P(116), P(24), P(116), P(250), { ...seamOpts, dash: [], lineWidth: 2 * s });
      drawPlushSeam(ctx, P(140), P(24), P(140), P(250), { ...seamOpts, dash: [], lineWidth: 2 * s });
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(P(88), 0); ctx.lineTo(P(128), P(46)); ctx.lineTo(P(168), 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#828282"; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(P(88), 0); ctx.lineTo(P(128), P(46)); ctx.lineTo(P(168), 0); ctx.stroke();
      ctx.fillStyle = "#ffffff"; drawRoundedRect(ctx, P(148), P(74), P(30), P(34), P(6)); ctx.fill();
      ctx.strokeStyle = "#888888"; ctx.lineWidth = 2.4 * s; ctx.stroke();
      drawFourStar(ctx, P(163), P(91), P(6.5), P(2.8), "#929292");
      drawGrayButton(ctx, P(128), P(76), P(7.5), "#7e7e7e");
      drawGrayButton(ctx, P(128), P(126), P(7.5), "#7e7e7e");
      drawGrayButton(ctx, P(128), P(176), P(7.5), "#7e7e7e");
      break;
    }
    case 4: { // 꿈나라 요정: 스캘럽 깃 + 초승달·별 + 허리 보석
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.55, "#d8d8d8"); gr.addColorStop(1, "#f7f7f7");
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      for (let x = 16; x < 256; x += 32) {
        ctx.fillStyle = "#a8a8a8"; ctx.beginPath(); ctx.arc(P(x), P(20), P(18), 0, Math.PI); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(P(x), P(16), P(16), 0, Math.PI); ctx.fill();
      }
      ctx.fillStyle = "#bcbcbc"; ctx.fillRect(0, P(150), w, P(24));
      drawPlushSeam(ctx, 0, P(152), w, P(152), lightSeamOpts);
      drawPlushSeam(ctx, 0, P(172), w, P(172), lightSeamOpts);
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(P(128), P(86), P(17), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#dcdcdc"; ctx.beginPath(); ctx.arc(P(134), P(82), P(13), 0, Math.PI * 2); ctx.fill();
      drawFourStar(ctx, P(128), P(162), P(16), P(7), "#ffffff");
      drawFourStar(ctx, P(128), P(162), P(8.5), P(3.8), "#848484");
      const stars = [[90, 82, 13], [168, 86, 12], [40, 96, 12], [216, 96, 12], [90, 208, 13], [166, 210, 13], [26, 204, 11], [230, 204, 11]];
      for (const [sx, sy, sr] of stars) {
        drawFourStar(ctx, P(sx), P(sy), P(sr), P(sr * 0.42), "#ffffff");
        drawFourStar(ctx, P(sx), P(sy), P(sr * 0.45), P(sr * 0.2), "#929292");
      }
      break;
    }
    case 5: { // 봄·외출 피크닉: 깅엄 체크 + 피터팬 칼라 + 중앙 리본
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          const rx = (x / 32) % 2, ry = (y / 32) % 2;
          ctx.fillStyle = rx && ry ? "#b2b2b2" : rx || ry ? "#dcdcdc" : "#ffffff";
          ctx.fillRect(P(x), P(y), P(32), P(32));
        }
      }
      for (const sx of [-1, 1]) {
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(P(128 + sx * 22), P(16), P(24), P(22), sx * -0.25, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#8a8a8a"; ctx.lineWidth = 2.4 * s; ctx.setLineDash([5 * s, 4 * s]); ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = "#808080";
      ctx.beginPath(); ctx.moveTo(P(112), P(36)); ctx.lineTo(P(128), P(44)); ctx.lineTo(P(112), P(52)); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(P(144), P(36)); ctx.lineTo(P(128), P(44)); ctx.lineTo(P(144), P(52)); ctx.closePath(); ctx.fill();
      drawGrayButton(ctx, P(128), P(86), P(7), "#7e7e7e");
      drawGrayButton(ctx, P(128), P(132), P(7), "#7e7e7e");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, P(230), w, P(26));
      drawPlushSeam(ctx, 0, P(230), w, P(230), seamOpts);
      break;
    }
    case 6: { // 여름 바캉스: 세일러 띠 + 야자잎·히비스커스
      ctx.fillStyle = "#ececec"; ctx.fillRect(0, 0, w, h);
      for (const [lx, ly, rot] of [[156, 96, -0.45], [88, 174, 0.5], [40, 198, -0.3], [216, 198, 0.3]]) {
        ctx.save(); ctx.translate(P(lx), P(ly)); ctx.rotate(rot); ctx.fillStyle = "#c0c0c0";
        for (const a of [-0.55, 0, 0.55]) {
          ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, P(-14), P(6.5), P(18), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
      for (const [bx, by, br] of [[96, 114, 19], [164, 158, 21], [128, 210, 17], [38, 134, 18], [218, 134, 18], [0, 186, 18], [256, 186, 18]]) {
        ctx.fillStyle = "#ffffff";
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(P(bx + Math.cos(a) * br * 0.55), P(by + Math.sin(a) * br * 0.55), P(br * 0.44), 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#929292"; ctx.beginPath(); ctx.arc(P(bx), P(by), P(br * 0.3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#bcbcbc";
      ctx.beginPath(); ctx.moveTo(P(78), 0); ctx.lineTo(P(178), 0); ctx.lineTo(P(128), P(66)); ctx.closePath(); ctx.fill();
      ctx.fillRect(0, 0, P(46), P(58)); ctx.fillRect(P(210), 0, P(46), P(58));
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4.2 * s;
      ctx.beginPath(); ctx.moveTo(P(84), 0); ctx.lineTo(P(128), P(56)); ctx.lineTo(P(172), 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, P(50)); ctx.lineTo(P(42), P(50)); ctx.lineTo(P(42), 0);
      ctx.moveTo(P(214), 0); ctx.lineTo(P(214), P(50)); ctx.lineTo(w, P(50)); ctx.stroke();
      break;
    }
    case 7: { // 우비: 코팅 결 + 앞 플랩 + 스냅 3개 + 포켓
      const coatGr = ctx.createLinearGradient(P(76), 0, P(180), 0);
      coatGr.addColorStop(0, "#dedede"); coatGr.addColorStop(0.32, "#ffffff"); coatGr.addColorStop(0.55, "#ffffff"); coatGr.addColorStop(1, "#dedede");
      ctx.fillStyle = coatGr; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#efefef"; ctx.fillRect(0, 0, P(24), h); ctx.fillRect(P(232), 0, P(24), h);
      ctx.fillStyle = "#cfcfcf"; ctx.fillRect(P(114), 0, P(28), h);
      drawPlushSeam(ctx, P(114), P(8), P(114), P(248), seamOpts);
      drawPlushSeam(ctx, P(142), P(8), P(142), P(248), seamOpts);
      drawGrayButton(ctx, P(128), P(56), P(9), "#747474");
      drawGrayButton(ctx, P(128), P(116), P(9), "#747474");
      drawGrayButton(ctx, P(128), P(176), P(9), "#747474");
      for (const px of [82, 148]) {
        ctx.fillStyle = "#c8c8c8"; drawRoundedRect(ctx, P(px), P(144), P(26), P(44), P(5)); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.fillRect(P(px - 2), P(142), P(30), P(11));
        drawPlushSeam(ctx, P(px), P(153), P(px + 26), P(153), seamOpts);
      }
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(P(162), P(72));
      ctx.quadraticCurveTo(P(172), P(90), P(162), P(96)); ctx.quadraticCurveTo(P(152), P(90), P(162), P(72)); ctx.fill();
      break;
    }
    case 8: { // 캠핑: 다이아 퀼트 + 지퍼 + 카고 포켓 + 산 와펜
      ctx.fillStyle = "#efefef"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#b8b8b8"; ctx.lineWidth = 2.6 * s;
      for (let i = -256; i <= 512; i += 32) {
        ctx.beginPath(); ctx.moveTo(P(i), 0); ctx.lineTo(P(i + 256), h); ctx.moveTo(P(i), h); ctx.lineTo(P(i + 256), 0); ctx.stroke();
      }
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          ctx.fillStyle = "rgba(255,255,255,0.62)"; ctx.beginPath(); ctx.arc(P(x), P(y), P(7.5), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = "#888888"; ctx.fillRect(P(124), 0, P(8), P(248));
      drawPlushSeam(ctx, P(128), P(6), P(128), P(246), { ...lightSeamOpts, dash: [4 * s, 4 * s] });
      for (const px of [80, 148]) {
        ctx.fillStyle = "#c2c2c2"; drawRoundedRect(ctx, P(px), P(140), P(28), P(48), P(4)); ctx.fill();
        drawPlushSeam(ctx, P(px + 2), P(154), P(px + 26), P(154), lightSeamOpts);
        drawGrayButton(ctx, P(px + 14), P(148), P(4), "#767676");
      }
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(P(156), P(78), P(14), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#828282"; ctx.beginPath(); ctx.moveTo(P(146), P(85)); ctx.lineTo(P(156), P(68)); ctx.lineTo(P(166), P(85)); ctx.closePath(); ctx.fill();
      break;
    }
    case 9: { // 겨울 방한복: 4단 패딩 음영 + 양털 깃 + 시보리
      for (const [y0, y1] of [[24, 72], [72, 128], [128, 184], [184, 232]]) {
        const bg = ctx.createLinearGradient(0, P(y0), 0, P(y1));
        bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.6, "#efefef"); bg.addColorStop(1, "#a8a8a8");
        ctx.fillStyle = bg; ctx.fillRect(0, P(y0), w, P(y1 - y0));
        drawPlushSeam(ctx, 0, P(y1), w, P(y1), { ...seamOpts, lineWidth: 2.8 * s });
      }
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, P(24));
      for (let x = 8; x < 256; x += 16) { ctx.beginPath(); ctx.arc(P(x), P(24), P(8), 0, Math.PI); ctx.fill(); }
      for (let x = 0; x < 256; x += 8) { ctx.fillStyle = x % 16 === 0 ? "#b8b8b8" : "#eeeeee"; ctx.fillRect(P(x), P(232), P(4), P(24)); }
      ctx.fillStyle = "#c0c0c0"; ctx.fillRect(P(119), P(18), P(18), P(214));
      drawPlushSeam(ctx, P(128), P(22), P(128), P(226), { ...lightSeamOpts, dash: [4 * s, 4 * s], lineWidth: 3 * s });
      break;
    }
    case 10: { // 학교 교복: 아가일 + 셔츠·넥타이 + V넥 + 문장
      ctx.fillStyle = "#fafafa"; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          ctx.fillStyle = "#dedede";
          ctx.beginPath(); ctx.moveTo(P(x + 16), P(y)); ctx.lineTo(P(x + 32), P(y + 16)); ctx.lineTo(P(x + 16), P(y + 32)); ctx.lineTo(P(x), P(y + 16)); ctx.closePath(); ctx.fill();
        }
      }
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4 * s;
      for (let i = -256; i <= 512; i += 32) {
        ctx.beginPath(); ctx.moveTo(P(i), 0); ctx.lineTo(P(i + 256), h); ctx.moveTo(P(i), h); ctx.lineTo(P(i + 256), 0); ctx.stroke();
      }
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(P(94), 0); ctx.lineTo(P(162), 0); ctx.lineTo(P(128), P(82)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7e7e7e"; ctx.beginPath(); ctx.moveTo(P(121), P(12)); ctx.lineTo(P(135), P(12)); ctx.lineTo(P(132), P(60)); ctx.lineTo(P(128), P(72)); ctx.lineTo(P(124), P(60)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 8 * s;
      ctx.beginPath(); ctx.moveTo(P(92), 0); ctx.lineTo(P(128), P(86)); ctx.lineTo(P(164), 0); ctx.stroke();
      ctx.strokeStyle = "#8a8a8a"; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(P(92), 0); ctx.lineTo(P(128), P(86)); ctx.lineTo(P(164), 0); ctx.stroke();
      ctx.fillStyle = "#ffffff"; drawRoundedRect(ctx, P(150), P(74), P(24), P(28), P(8)); ctx.fill();
      ctx.strokeStyle = "#848484"; ctx.lineWidth = 2.6 * s; ctx.stroke();
      break;
    }
    case 11: { // 꼬마 요리사: 헤링본 린넨 + 2열 6단추 + 스카프 음영
      ctx.fillStyle = "#f4f4f4"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#e4e4e4"; ctx.lineWidth = 2 * s;
      for (let x = 0; x < 256; x += 16) {
        for (let y = 0; y < 256; y += 16) {
          ctx.beginPath(); ctx.moveTo(P(x), P(y)); ctx.lineTo(P(x + 8), P(y + 8)); ctx.lineTo(P(x + 16), P(y)); ctx.stroke();
        }
      }
      ctx.fillStyle = "#ffffff"; ctx.fillRect(P(98), P(18), P(60), P(238));
      drawPlushSeam(ctx, P(98), P(24), P(98), P(248), seamOpts);
      drawPlushSeam(ctx, P(158), P(24), P(158), P(248), seamOpts);
      ctx.fillStyle = "#b8b8b8"; ctx.beginPath(); ctx.moveTo(P(88), 0); ctx.lineTo(P(168), 0); ctx.lineTo(P(128), P(44)); ctx.closePath(); ctx.fill();
      for (const by of [68, 114, 160]) {
        drawGrayButton(ctx, P(112), P(by), P(7.5), "#7a7a7a");
        drawGrayButton(ctx, P(144), P(by), P(7.5), "#7a7a7a");
      }
      ctx.fillStyle = "#dfdfdf"; drawRoundedRect(ctx, P(154), P(76), P(22), P(28), P(4)); ctx.fill();
      break;
    }
    case 12: { // 새싹 가드너: 굵은 린넨 + 앞치마 + 3칸 도구 포켓 + 새싹
      ctx.fillStyle = "#f2f2f2"; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 256; i += 16) {
        ctx.fillStyle = "rgba(216,216,216,0.45)"; ctx.fillRect(P(i), 0, P(5), h); ctx.fillRect(0, P(i), w, P(5));
      }
      ctx.fillStyle = "#d4d4d4"; ctx.fillRect(0, P(130), w, P(20));
      drawRoundedRect(ctx, P(82), P(36), P(92), P(198), P(10)); ctx.fill();
      ctx.fillStyle = "#c8c8c8"; ctx.fillRect(P(92), 0, P(14), P(44)); ctx.fillRect(P(150), 0, P(14), P(44));
      ctx.fillStyle = "#ffffff"; drawRoundedRect(ctx, P(94), P(124), P(12), P(28), P(4)); ctx.fill();
      ctx.fillStyle = "#b8b8b8"; drawRoundedRect(ctx, P(88), P(146), P(80), P(54), P(6)); ctx.fill();
      drawPlushSeam(ctx, P(84), P(38), P(172), P(38), lightSeamOpts);
      drawPlushSeam(ctx, P(114), P(148), P(114), P(198), lightSeamOpts);
      drawPlushSeam(ctx, P(142), P(148), P(142), P(198), lightSeamOpts);
      drawPlushSeam(ctx, P(90), P(146), P(166), P(146), lightSeamOpts);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(P(119), P(82), P(11), P(6), -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(P(137), P(82), P(11), P(6), 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(P(126), P(82), P(4), P(20));
      break;
    }
    case 13: { // K-Pop 아이돌: 사선 벨트 + 별 엠블럼 + 밑단 플리츠
      const gr = ctx.createLinearGradient(0, 0, 0, P(176));
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#cecece");
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, P(178));
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = "#b8b8b8"; ctx.fillRect(P(x), P(176), P(8), P(80));
        ctx.fillStyle = "#ffffff"; ctx.fillRect(P(x + 8), P(176), P(8), P(80));
      }
      drawPlushSeam(ctx, P(90), P(10), P(164), P(164), { lineWidth: 9 * s, dash: [], grooveColor: "rgba(120,120,120,0.4)", threadColor: "#787878", highlightColor: "#ffffff" });
      drawPlushSeam(ctx, P(92), P(12), P(164), P(164), { ...lightSeamOpts, dash: [4 * s, 4 * s] });
      ctx.fillStyle = "#7e7e7e"; ctx.fillRect(0, P(162), w, P(18));
      ctx.fillStyle = "#ffffff"; drawRoundedRect(ctx, P(114), P(158), P(28), P(26), P(5)); ctx.fill();
      ctx.fillStyle = "#888888"; drawRoundedRect(ctx, P(121), P(164), P(14), P(14), P(2)); ctx.fill();
      drawFourStar(ctx, P(152), P(66), P(14), P(6), "#ffffff");
      drawFourStar(ctx, P(104), P(104), P(10), P(4.2), "#ffffff");
      drawFourStar(ctx, P(38), P(88), P(11), P(4.6), "#ffffff");
      drawFourStar(ctx, P(218), P(88), P(11), P(4.6), "#ffffff");
      break;
    }
    case 14: { // 할로윈: 고딕 줄무늬 + 코르셋 X끈 + 지그재그 + 박쥐
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = "#d6d6d6"; ctx.fillRect(P(x), 0, P(16), h);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(P(x + 16), 0, P(16), h);
      }
      ctx.fillStyle = "#a2a2a2"; drawRoundedRect(ctx, P(104), P(44), P(48), P(104), P(8)); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3 * s; ctx.lineCap = "round";
      for (let y = 56; y < 130; y += 22) {
        ctx.beginPath(); ctx.moveTo(P(112), P(y)); ctx.lineTo(P(144), P(y + 18)); ctx.moveTo(P(144), P(y)); ctx.lineTo(P(112), P(y + 18)); ctx.stroke();
      }
      ctx.strokeStyle = "#7a7a7a"; ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) { const y = (x / 16) % 2 === 0 ? 196 : 216; if (x === 0) ctx.moveTo(0, P(y)); else ctx.lineTo(P(x), P(y)); }
      ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(P(164), P(68), P(6.5), 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(P(158), P(68)); ctx.quadraticCurveTo(P(144), P(55), P(140), P(73)); ctx.quadraticCurveTo(P(148), P(68), P(156), P(74)); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(P(170), P(68)); ctx.quadraticCurveTo(P(184), P(55), P(188), P(73)); ctx.quadraticCurveTo(P(180), P(68), P(172), P(74)); ctx.closePath(); ctx.fill();
      break;
    }
    case 15: { // 크리스마스: 노르딕 지그재그·눈꽃 + 벨트 버클 + 흰 퍼 밑단
      ctx.fillStyle = "#dedede"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, P(24));
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4 * s;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) { const y = (x / 16) % 2 === 0 ? 34 : 52; if (x === 0) ctx.moveTo(0, P(y)); else ctx.lineTo(P(x), P(y)); }
      ctx.stroke();
      for (let x = 16; x < 256; x += 32) drawFourStar(ctx, P(x), P(84), P(11), P(3.6), "#ffffff");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(P(116), P(18), P(24), P(192));
      ctx.fillStyle = "#7a7a7a"; ctx.fillRect(0, P(138), w, P(24));
      ctx.fillStyle = "#ffffff"; drawRoundedRect(ctx, P(108), P(130), P(40), P(38), P(7)); ctx.fill();
      ctx.fillStyle = "#848484"; drawRoundedRect(ctx, P(117), P(139), P(22), P(20), P(4)); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, P(210), w, P(46));
      for (let x = 16; x < 256; x += 32) { ctx.beginPath(); ctx.arc(P(x), P(210), P(16), Math.PI, Math.PI * 2); ctx.fill(); }
      drawPlushSeam(ctx, 0, P(214), w, P(214), seamOpts);
      break;
    }
    default: break;
  }

  drawFeltGrain(ctx, w, h, { step: 4, seed: 100 + outfitId, darkRgba: "rgba(110, 110, 110, 0.055)", lightRgba: "rgba(255, 255, 255, 0.08)" });
  ctx.restore();
}

/** 옷감 16장을 4×4 아틀라스 한 장(cell×4 정사각)에 굽는다 — 옷 id i 는 (i%4, ⌊i/4⌋) 칸 */
export function drawOutfitFabricAtlas(ctx, cell = 256) {
  for (let i = 0; i < OUTFIT_FABRIC_COUNT; i++) {
    ctx.save();
    ctx.translate((i % 4) * cell, Math.floor(i / 4) * cell);
    ctx.beginPath(); ctx.rect(0, 0, cell, cell); ctx.clip();
    drawOutfitFabric(ctx, i, cell);
    ctx.restore();
  }
}

/** 몸통 무늬(drawBodyPattern) 위에 얹는 천 결·접합 음영·바느질 (256×256, 반투명 덧칠) */
export function drawBodyDetailLayer(ctx, w, h, opts = {}) {
  const s = w / 256;
  const P = (v) => v * s;
  const {
    threadColor = "rgba(86, 68, 78, 0.22)",
    highlightColor = "rgba(255, 250, 242, 0.34)",
    grooveColor = "rgba(74, 58, 72, 0.08)",
    shadowRgba = "74, 58, 72",
  } = opts;
  ctx.save();
  drawFeltGrain(ctx, w, h, {
    step: 4, seed: 71,
    darkRgba: `rgba(${shadowRgba}, 0.038)`,
    lightRgba: "rgba(255, 250, 242, 0.05)",
    safeBox: { x0: P(88), x1: P(168), y0: P(110), y1: P(192), scale: 0.4 },
  });
  // 목 아래 한 바퀴 음영 + 겨드랑이 접합 음영
  const neckShade = ctx.createLinearGradient(0, P(24), 0, P(96));
  neckShade.addColorStop(0, `rgba(${shadowRgba}, 0)`);
  neckShade.addColorStop(0.52, `rgba(${shadowRgba}, 0.085)`);
  neckShade.addColorStop(1, `rgba(${shadowRgba}, 0)`);
  ctx.fillStyle = neckShade;
  ctx.fillRect(0, P(24), w, P(72));
  for (const ax of [64, 192]) {
    const armPit = ctx.createRadialGradient(P(ax), P(92), P(4), P(ax), P(92), P(32));
    armPit.addColorStop(0, `rgba(${shadowRgba}, 0.09)`);
    armPit.addColorStop(1, `rgba(${shadowRgba}, 0)`);
    ctx.fillStyle = armPit;
    ctx.beginPath(); ctx.arc(P(ax), P(92), P(32), 0, Math.PI * 2); ctx.fill();
  }
  const seam = { lineWidth: 2.1 * s, dash: [7 * s, 5 * s], grooveColor, threadColor, highlightColor };
  drawPlushSeam(ctx, P(64), P(66), P(64), P(214), { ...seam, curvedCx: P(72), curvedCy: P(130) });
  drawPlushSeam(ctx, P(192), P(66), P(192), P(214), { ...seam, curvedCx: P(184), curvedCy: P(130) });
  drawPlushSeam(ctx, P(2), P(74), P(2), P(210), seam);
  drawPlushSeam(ctx, P(254), P(74), P(254), P(210), seam);
  drawPlushSeam(ctx, 0, P(62), w, P(62), { ...seam, dash: [6 * s, 5 * s] });
  drawPlushSeam(ctx, P(88), P(214), P(168), P(214), { ...seam, lineWidth: 1.7 * s, threadColor: `rgba(${shadowRgba}, 0.17)` });
  ctx.restore();
}

/** 손·발 박음선 텍스처 위에 얹는 천 결·소맷부리 음영·바느질 (128×128) */
export function drawPawDetailLayer(ctx, w = 128, h = 128) {
  const s = w / 128, P = (v) => v * s;
  ctx.save();
  drawFeltGrain(ctx, w, h, { step: 3, seed: 33, darkRgba: "rgba(74, 58, 72, 0.045)", lightRgba: "rgba(255, 250, 242, 0.065)" });
  const cuff = ctx.createLinearGradient(0, P(14), 0, P(38));
  cuff.addColorStop(0, "rgba(74, 58, 72, 0)");
  cuff.addColorStop(0.5, "rgba(74, 58, 72, 0.10)");
  cuff.addColorStop(1, "rgba(74, 58, 72, 0)");
  ctx.fillStyle = cuff;
  ctx.fillRect(0, P(14), w, P(24));
  const pawSeam = { lineWidth: 2 * s, dash: [5 * s, 4 * s], grooveColor: "rgba(74, 58, 72, 0.11)", threadColor: "rgba(74, 58, 72, 0.30)", highlightColor: "rgba(255, 250, 242, 0.34)" };
  drawPlushSeam(ctx, P(12), P(26), P(116), P(26), pawSeam);
  drawPlushSeam(ctx, P(50), P(48), P(78), P(48), { ...pawSeam, dash: [4 * s, 3 * s] });
  drawPlushSeam(ctx, P(50), P(86), P(78), P(86), { ...pawSeam, dash: [4 * s, 3 * s] });
  ctx.restore();
}

/** 얼굴 텍스처 위에 얹는 천 결·뒤통수 봉제선·턱 봉제선 (256×256, 가운데 표정 영역은 옅게) */
export function drawFaceDetailLayer(ctx, w = 256, h = 256, { shadowRgba = "74, 58, 72" } = {}) {
  const s = w / 256, P = (v) => v * s;
  ctx.save();
  drawFeltGrain(ctx, w, h, {
    step: 4, seed: 91,
    darkRgba: `rgba(${shadowRgba}, 0.036)`,
    lightRgba: "rgba(255, 250, 242, 0.05)",
    safeBox: { x0: P(56), x1: P(200), y0: P(74), y1: P(186), scale: 0.28 },
  });
  const faceSeam = { lineWidth: 1.8 * s, dash: [6 * s, 5 * s], grooveColor: `rgba(${shadowRgba}, 0.055)`, threadColor: `rgba(${shadowRgba}, 0.15)`, highlightColor: "rgba(255, 250, 242, 0.24)" };
  // 옆볼 다트(x 28·228)는 머리 UV 에선 뒤통수에 몰려 빼고, 등 뒤 가운데 한 줄(x 2·254)만 남긴다 (클로드 12-08)
  drawPlushSeam(ctx, P(114), P(206), P(128), P(232), { ...faceSeam, lineWidth: 1.6 * s });
  drawPlushSeam(ctx, P(142), P(206), P(128), P(232), { ...faceSeam, lineWidth: 1.6 * s });
  drawPlushSeam(ctx, P(2), P(46), P(2), P(212), { ...faceSeam, threadColor: `rgba(${shadowRgba}, 0.18)` });
  drawPlushSeam(ctx, P(254), P(46), P(254), P(212), { ...faceSeam, threadColor: `rgba(${shadowRgba}, 0.18)` });
  ctx.restore();
}
