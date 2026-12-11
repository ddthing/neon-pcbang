const PAVER_LOOK = {
  // 큰길 인도: 기존 #EFE6DC 평균 명도 유지 + 은은한 장밋빛 포인트 블록
  walk: {
    blocks: ["#F1E8DF", "#EFE6DC", "#ECE2D8", "#F3EBE2"],
    accent: "#EAD8D3",
    grout: "#DDD2C6",
  },
  // 동네 골목: 기존 #E6DBD0 평균 명도 유지 + 연한 살구 포인트 블록
  alley: {
    blocks: ["#E8DDD2", "#E6DBD0", "#E2D6CA", "#EBE1D6"],
    accent: "#E5D0BD",
    grout: "#D4C7BA",
  },
  // 점자블록: 차분한 파스텔 버터색 바탕 + 한 톤 진한 점·이음매
  tactile: {
    base: "#F0D98E",
    dot: "#E2C46F",
    grout: "#D6BC70",
  },
};

// P-1 보도블록 타일 (4×8 반 칸 엇갈림 벽돌 쌓기, 상하좌우 이음새 없음)
function drawPaverTile(ctx, S, look) {
  const cols = 4;
  const rows = 8;
  const bw = S / cols;
  const bh = S / rows;
  const g = S / 64;
  const halfG = g / 2;

  ctx.fillStyle = look.grout;
  ctx.fillRect(0, 0, S, S);

  for (let row = 0; row < rows; row++) {
    const shift = (row % 2) * (bw / 2);
    const y = row * bh + halfG;
    for (let col = 0; col < cols; col++) {
      const x = col * bw + shift;
      const isAccent = (row === 2 && col === 1) || (row === 6 && col === 3);
      ctx.fillStyle = isAccent
        ? look.accent
        : look.blocks[(row * 3 + col * 5) % look.blocks.length];

      ctx.fillRect(x + halfG, y, bw - g, bh - g);
      // 홀수 줄 오른쪽 경계를 넘는 블록은 왼쪽 끝에도 같은 색으로 이어 그리기
      if (x + bw > S) {
        ctx.fillRect(x - S + halfG, y, bw - g, bh - g);
      }
    }
  }
}

// P-2 노란 점형 점자블록 타일 (2×2 정사각 블록, 블록당 4×4 둥근 점)
function drawTactileTile(ctx, S, look) {
  const cells = 2;
  const dots = 4;
  const cell = S / cells;
  const g = S / 64;
  const halfG = g / 2;
  const inner = cell - g;
  const step = inner / dots;
  const r = step * 0.27;

  ctx.fillStyle = look.grout;
  ctx.fillRect(0, 0, S, S);

  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const bx = cx * cell + halfG;
      const by = cy * cell + halfG;

      ctx.fillStyle = look.base;
      ctx.fillRect(bx, by, inner, inner);

      ctx.fillStyle = look.dot;
      for (let dr = 0; dr < dots; dr++) {
        for (let dc = 0; dc < dots; dc++) {
          ctx.beginPath();
          ctx.arc(bx + (dc + 0.5) * step, by + (dr + 0.5) * step, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}