// 카드뉴스용 게임 그림 뽑기: node docs/cardnews/assets.cjs <목록.json> <출력 폴더>
// 먼저 로컬 화면을 띄워 둔다: node scripts/dev/static-preview.mjs "$(pwd)" 8791
// 실제 게임 렌더러(createChibiPreview·createFurniturePreview)와 UI 아이콘(iconSVG)을 그대로 쓰므로 게임에 보이는 모습과 같다.
// 투명 여백은 잘라서 저장한다.
//
// 목록.json 예시 (2026-xmas/assets.json 참고):
// {
//   "chars": [ { "name": "rud_bunny", "code": "30000000", "parts": ["cp_xmas_antler_band"], "dir": "down", "framing": "bust", "canvas": [600, 600] } ],
//   (canvas 생략 = 600×720, bust면 600×600. 캔버스가 작을수록 그림이 크게 잡힌다)
//   "furniture": [ { "name": "xmas_tree", "itemId": "xmas_tree" } ],
//   "icons": [ "gift", "heart", "food_xmas_cake" ]
// }
// "team": "mint" 를 주면 e스포츠 선수 모습(팀 색 후드·헤드셋, TEAM_COLORS id), "pattern": 우승 무늬 번호.
// 아바타 코드 8자리: 종족·머리·머리색·의상·모자·악세사리·무늬·표정 (public/tycoon-wardrobe.mjs normalizeAvatarCode).
// 이벤트 파츠를 입힐 땐 모자(5번째)·악세사리(6번째)를 0으로 둬야 기본 모자·안경이 겹치지 않는다.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = path.resolve(process.argv[3] || 'img'); fs.mkdirSync(out, { recursive: true });
const PORT = process.env.PORT || 8791;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${PORT}/__blank`).catch(() => {});
  const r = await p.evaluate(async (list) => {
    const R = await import('/tycoon-renderer.js'); const I = await import('/ui-icons.mjs'); const o = {};
    const trim = (c) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0);
      const d = g.getImageData(0, 0, t.width, t.height).data; let l = t.width, r = 0, tp = t.height, bt = 0;
      for (let y = 0; y < t.height; y++) for (let x2 = 0; x2 < t.width; x2++) if (d[(y * t.width + x2) * 4 + 3] > 8) { if (x2 < l) l = x2; if (x2 > r) r = x2; if (y < tp) tp = y; if (y > bt) bt = y; }
      if (r < l) return t.toDataURL(); const z = document.createElement('canvas'); z.width = r - l + 1; z.height = bt - tp + 1; z.getContext('2d').drawImage(t, -l, -tp); return z.toDataURL(); };
    for (const c of list.chars || []) { const cv = document.createElement('canvas'); cv.width = c.canvas?.[0] || 600; cv.height = c.canvas?.[1] || (c.framing === 'bust' ? 600 : 720);
      R.createChibiPreview(cv).render(c.code, { role: 'boss', dir: c.dir || 'down', framing: c.framing, cosmeticParts: c.parts || [], look: c.team ? R.lookForPlayer(c.code, c.team, c.pattern || 0) : null }); o[c.name + '.png'] = trim(cv); }
    for (const f of list.furniture || []) { const cv = document.createElement('canvas'); cv.width = 800; cv.height = 800;
      R.createFurniturePreview(cv).render({ itemId: f.itemId, withBoss: !!f.withBoss, bossCode: f.bossCode }); o[(f.name || f.itemId) + '.png'] = trim(cv); }
    for (const id of list.icons || []) o['svg_' + id + '.svg'] = I.iconSVG(id, 12);
    return o;
  }, list);
  for (const [k, v] of Object.entries(r)) fs.writeFileSync(path.join(out, k), k.endsWith('.svg') ? v : Buffer.from(v.split(',')[1], 'base64'));
  console.log(`${Object.keys(r).length}개 저장 → ${out}`); await b.close();
})();
