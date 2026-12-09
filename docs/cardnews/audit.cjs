// 정렬 검수: node docs/cardnews/audit.cjs <카드 HTML>  (PNG 뽑기 전에 돌려서 모든 장이 "이상 없음"이어야 한다)
// ① 가운데 정렬: .center 안의 글줄과, 가운데 두기로 한 덩어리(.cx 클래스)의 중심이 540에서 3px 넘게 어긋나면 알림
// ② 왼쪽·오른쪽 끝이 바깥 여백(64)에 닿는 요소가 64/1016에서 어긋나면 알림 (40~90px 범위만 검사)
// ③ 글자 줄끼리 겹치거나, 글자가 그림 위에 겹치면 알림
// ④ 모든 장에 머리글(.brand 길모퉁이 PC방, .pg 기간)이 있는지
// ⑤ 내용이 위로 몰려 아래가 200px 넘게 비었는지
// ⑦ 12자 이하 짧은 글이 칸이 좁아 두 줄로 꺾였는지
// ⑥ 마침표로 끝난 문장 뒤에 다음 문장이 같은 줄에 이어지는지 (문장마다 <br>로 줄을 바꾼다)
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  await p.goto('file://' + path.resolve(process.argv[2] || 'index.html'), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const rep = await p.evaluate(() => [...document.querySelectorAll('section.card')].map((card, ci) => {
    const C = card.getBoundingClientRect(); const out = [];
    const rel = (r) => ({ l: r.left - C.left, r: r.right - C.left, t: r.top - C.top, b: r.bottom - C.top });
    const textLines = []; const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) { const n = tw.currentNode; if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) textLines.push({ el: n.parentElement, ...rel(r), txt: n.textContent.trim().slice(0, 14) }); }
    // ① 가운데
    // 가운데 정렬 덩어리(.center) 안의 글자·아이콘을 줄 단위로 묶어 줄 전체의 중심을 본다
    for (const box of card.querySelectorAll('.center')) { const items = [];
      for (const t of textLines) if (box.contains(t.el)) items.push(t);
      for (const e of box.querySelectorAll('.badge, .pts span')) items.push({ ...rel(e.getBoundingClientRect()), txt: e.textContent.trim().slice(0, 14) });
      const lines = []; for (const it of items) { const L = lines.find(x => Math.abs(x.t - it.t) < 30 || (it.t < x.b && it.b > x.t)); if (L) { L.l = Math.min(L.l, it.l); L.r = Math.max(L.r, it.r); L.t = Math.min(L.t, it.t); L.b = Math.max(L.b, it.b); L.txt += ' ' + it.txt; } else lines.push({ ...it }); }
      for (const L of lines) { const c = (L.l + L.r) / 2; if (Math.abs(c - 540) > 3) out.push(`가운데 어긋남 ${(c - 540).toFixed(1)}px: "${L.txt.slice(0, 30)}"`); } }
    for (const e of card.querySelectorAll('.cx')) { const r = rel(e.getBoundingClientRect()); const c = (r.l + r.r) / 2; if (Math.abs(c - 540) > 3) out.push(`가운데 어긋남 ${(c - 540).toFixed(1)}px: .${e.className || e.tagName}`); }
    // ② 바깥 여백
    for (const e of card.querySelectorAll('.brand, .pg, h1, .path, .stages, .tree, .item')) { const r = rel(e.getBoundingClientRect());
      if (r.l > 40 && r.l < 90 && Math.abs(r.l - 64) > 1) out.push(`왼쪽 여백 ${r.l.toFixed(0)}px (64여야): .${e.className}`);
      if (r.r < 1040 && r.r > 990 && Math.abs(r.r - 1016) > 1) out.push(`오른쪽 여백 ${(1080 - r.r).toFixed(0)}px (64여야): .${e.className}`); }
    // ③ 겹침
    const hit = (a, b2) => a.l < b2.r - 1 && b2.l < a.r - 1 && a.t < b2.b - 1 && b2.t < a.b - 1;
    for (let i = 0; i < textLines.length; i++) for (let j = i + 1; j < textLines.length; j++) if (textLines[i].el !== textLines[j].el && !textLines[i].el.contains(textLines[j].el) && !textLines[j].el.contains(textLines[i].el) && hit(textLines[i], textLines[j])) out.push(`글자 겹침: "${textLines[i].txt}" / "${textLines[j].txt}"`);
    for (const im of card.querySelectorAll('img')) { if (im.closest('.circle') || im.closest('.badge')) continue; const r = rel(im.getBoundingClientRect());
      for (const t of textLines) if (hit(r, t) && !im.parentElement.contains(t.el)) out.push(`그림이 글자 덮음: ${im.getAttribute('src').split('/').pop()} / "${t.txt}"`); }
    // ⑥ 마침표 뒤에 다음 문장이 같은 줄에 이어지면 (한국어 카드는 문장마다 줄을 바꾼다)
    for (const t of textLines) if (/[.!?]\s+\S/.test(t.el.textContent) && !/\d\.\d/.test(t.el.textContent.replace(/[.!?]\s+\S/, ''))) out.push(`문장 뒤 줄바꿈 필요: "${t.el.textContent.trim().slice(0, 24)}"`);
    // ⑦ 짧은 글(띄어쓰기 포함 12자 이하)이 칸이 좁아 저절로 두 줄로 꺾였는지
    for (const el of card.querySelectorAll('*')) { if (el.children.length) continue; const tx = el.textContent.trim(); if (!tx || tx.length > 12) continue;
      const rg = document.createRange(); rg.selectNodeContents(el); const tops = new Set([...rg.getClientRects()].map(r => Math.round(r.top))); if (tops.size > 1) out.push(`짧은 글이 두 줄로 꺾임: "${tx}"`); }
    // ④ 머리글(길모퉁이 PC방·기간)이 모든 장에 있는지
    if (!card.querySelector('.brand')) out.push('머리글 없음: .brand(길모퉁이 PC방)');
    if (!card.querySelector('.pg')) out.push('머리글 없음: .pg(기간)');
    // ⑤ 내용이 위로 몰려 아래가 비었는지 (글자·그림의 가장 아래 끝이 카드 바닥에서 200px 넘게 떨어지면)
    const bottoms = [...textLines.map(t => t.b), ...[...card.querySelectorAll('img')].map(im => rel(im.getBoundingClientRect()).b)];
    const low = Math.max(...bottoms); if (1350 - low > 200) out.push(`아래가 ${Math.round(1350 - low)}px 비어 있음 (내용이 위로 몰림)`);
    return `${ci + 1}장: ` + (out.length ? '\n  ' + [...new Set(out)].join('\n  ') : '이상 없음');
  }));
  console.log(rep.join('\n')); await b.close(); })();
