// 카드뉴스 PNG 뽑기: node docs/cardnews/render.cjs <카드 HTML> [출력 폴더, 기본 = HTML 옆 out/]
// <section class="card">마다 1080×1350 PNG 하나. 카드 밖으로 넘친 요소가 있으면 이름을 알려 준다.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const src = path.resolve(process.argv[2] || 'index.html');
const out = path.resolve(process.argv[3] || path.join(path.dirname(src), 'out'));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  await p.goto('file://' + src, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  const fonts = await p.evaluate(() => [...new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))]);
  if (!fonts.includes('MabinogiClassic')) console.log('경고: 마비옛체가 안 불러와졌어요');
  const cards = p.locator('section.card'); const n = await cards.count();
  for (let i = 0; i < n; i++) await cards.nth(i).screenshot({ path: path.join(out, `card-${String(i + 1).padStart(2, '0')}.png`) });
  const over = await p.evaluate(() => [...document.querySelectorAll('section.card')].map((c, i) => {
    const R = c.getBoundingClientRect();
    const bad = [...c.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.bottom > R.bottom + 1 || r.right > R.right + 1) && !e.closest('.floor') && !e.classList.contains('floor'); });
    return bad.length ? `${i + 1}장: ${bad.map(e => e.className || e.tagName).join(', ')}` : '';
  }).filter(Boolean));
  console.log(`${n}장 저장 → ${out}`); if (over.length) console.log('카드 밖으로 넘침:\n' + over.join('\n'));
  await b.close();
})();
