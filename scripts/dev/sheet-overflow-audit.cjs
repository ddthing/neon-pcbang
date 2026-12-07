// 시트 넘침 검사: 모든 탭·하위 탭을 여러 화면 폭에서 열어 시트·카드 밖으로 삐져나오거나 잘린 글을 찾는다.
// 사용: node scripts/dev/static-preview.mjs "$(pwd)" 8791 & 띄운 뒤 node scripts/dev/sheet-overflow-audit.cjs (SIZES=390x844,1280x800 로 폭 지정)
const { chromium } = require('playwright');
const SIZES = (process.env.SIZES || '360x740,390x844,768x1024,1280x800,1600x900').split(',').map(s => s.split('x').map(Number));
const SHOT = process.env.SHOT === '1';
(async () => {
  const b = await chromium.launch();
  const all = {};
  for (const [w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => console.log('PAGEERR', w, e.message));
    await p.goto('http://localhost:8791/', { waitUntil: 'load' }); await p.waitForTimeout(2200);
    for (let i=0;i<4;i++){ if (await p.locator('[data-tab="wardrobe"]').isVisible()) break; const btn = p.locator('button:visible', { hasText: /다음|개업/ }).last(); if (await btn.count()) await btn.click().catch(()=>{}); await p.waitForTimeout(800); }
    await p.evaluate(() => { const s = window.tycoonV2.getState(); s.gold = 99999; s.level = 25; s.hearts = 5000; s.unlockedZones = ["starter","guild","couple","solo","island","vip"]; s.meta.shopRank = { id: "hotspot", reached: { alley: 1, town: 5, hotspot: 20 } }; s.meta.stats.earned = 19070; s.licenses = { ...(s.licenses||{}), night: true }; });
    // 알바 채용 (각 직군 2명까지)
    await p.click('[data-tab="staff"]', { force: true }); await p.waitForTimeout(500);
    for (let k = 0; k < 8; k++) { const btn = p.locator('#tv2-sheet-body button:not([disabled])', { hasText: /고용하기|추가 고용/ }).first(); if (!(await btn.count())) break; await btn.click().catch(()=>{}); await p.waitForTimeout(250); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const check = async (name) => {
      await p.waitForTimeout(350);
      const body = p.locator('#tv2-sheet-body');
      if (!(await body.count())) return;
      const H = await body.evaluate(e => e.scrollHeight);
      const found = new Map();
      for (let y = 0, i = 0; y < H && i < 10; y += 500, i++) {
        await body.evaluate((e, y) => e.scrollTop = y, y); await p.waitForTimeout(120);
        const res = await body.evaluate((root) => {
          const R = root.getBoundingClientRect(); const out = [];
          const desc = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}「${(el.innerText||'').trim().slice(0,24).replace(/\n/g,' ')}」`;
          for (const el of root.querySelectorAll('*')) {
            const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
            const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
            if (r.bottom < R.top || r.top > R.bottom) continue;
            if (r.right > R.right + 1.5 || r.left < R.left - 1.5) out.push('OUT ' + desc(el) + ` ${Math.round(r.right - R.right)}px`);
            else if (el.parentElement && cs.position !== 'absolute' && cs.position !== 'fixed') {
              const P = el.parentElement.getBoundingClientRect(); const pcs = getComputedStyle(el.parentElement);
              const pr = P.right - parseFloat(pcs.borderRightWidth || 0);
              if (pcs.overflowX !== 'auto' && pcs.overflowX !== 'scroll' && r.right > pr + 1.5) out.push('SPILL ' + desc(el) + ' in ' + desc(el.parentElement) + ` ${Math.round(r.right - pr)}px`);
              else if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && el.children.length < 3 && (el.innerText||'').trim()) out.push('CLIP ' + desc(el) + ` ${el.scrollWidth - el.clientWidth}px`);
            }
            else if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && el.children.length < 3 && (el.innerText||'').trim()) out.push('CLIP ' + desc(el) + ` ${el.scrollWidth - el.clientWidth}px`);
          }
          return out;
        });
        for (const r of res) found.set(r.replace(/ -?\d+px$/, ''), r);
        if (SHOT) await p.screenshot({ path: `au-${w}-${name}-${i}.png` });
      }
      const key = `${w}x${h} ${name}`; all[key] = [...found.values()];
    };
    const tabs = ['build','menu','staff','wardrobe','board'];
    for (const t of tabs) {
      await p.click(`[data-tab="${t}"]`, { force: true }); await p.waitForTimeout(500);
      await check(t);
      // 하위 탭 버튼들
      const subs = await p.locator('#tv2-sheet :is(.tv2-subtabs, .tv2-seg, .tv2-dr-tabs, .tv2-board-tabs) button').allInnerTexts().catch(() => []);
      for (const sname of subs.slice(0, 12)) {
        const sb = p.locator('#tv2-sheet :is(.tv2-subtabs, .tv2-seg, .tv2-dr-tabs, .tv2-board-tabs) button', { hasText: sname }).first();
        if (await sb.count()) { await sb.click().catch(()=>{}); await check(`${t}/${sname.trim()}`); }
      }
      await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    }
    await p.close();
  }
  for (const [k, v] of Object.entries(all)) if (v.length) { console.log('## ' + k); for (const x of v.slice(0, 15)) console.log('  ' + x); if (v.length > 15) console.log('  ... +' + (v.length - 15)); }
  await b.close();
})();
