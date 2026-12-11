// 트레일러 장면 목록 (계획서 3장 표 순서). 시간은 초, 좌표는 게임 월드 px (800×560)
const D = (h, m, day = '11') => `2026-12-${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+09:00`;
const ev = (fn, arg) => async (p) => p.evaluate(fn, arg);
const floor = (f) => ev((f) => { window.tycoonV2.switchFloor(f); }, f);
const unlock = (z) => ev((z) => { const s = window.tycoonV2.getState(); const E = window.__E; s.gold += (E.ZONES.find((q) => q.id === z)?.cost || 0); E.unlockZone(s, z); }, z);
module.exports = [
  {
    id: 's1_before', state: 'empty', date: D(9, 30), hud: false, dur: 3.4, clock: (t) => 570 + (572 - 570) * t / 3.4,
    sub: { chunks: ['텅 빈 PC방에', '불을 켜면,'], font: 'mabi', in: 0.25, out: 9 },
    cam: [{ t: 0, x: 492, y: 352, zoom: 1.12 }, { t: 3.4, x: 496, y: 344, zoom: 1.24 }],
    dim: (t) => 0.42 * (1 - Math.min(1, Math.max(0, (t - 1.6) / 1.2))),
  },
  {
    id: 's2_after', state: 'starterBusy', date: D(18, 30), hud: false, dur: 5.4, auto: 'serve', clock: (t) => 1080 + (1090 - 1080) * t / 5.4,
    sub: { chunks: ['동네가', '모여들어요'], font: 'mabi', in: 0.35, out: 4.75 },
    cam: [{ t: 0, x: 496, y: 344, zoom: 1.24 }, { t: 5.4, x: 500, y: 340, zoom: 1.34 }],
  },
  {
    id: 's3_ops', state: 'full', date: D(18, 30), hud: true, dur: 7.4, auto: 'serve', clock: (t) => 1080 + (1095 - 1080) * t / 7.4,
    sub: { chunks: ['손님에게 음식을 빠르게,', '자리는 깨끗하게'], font: 'pret', in: 0.5, out: 6.75 },
    cam: [{ t: 0, x: 470, y: 330, zoom: 1.7 }, { t: 7.4, x: 440, y: 360, zoom: 1.85 }],
  },
  {
    id: 's4_grow', state: 'mid', date: D(14, 0), hud: true, dur: 9.4,
    sub: { chunks: ['층을 올리고,', '구역을 넓혀요'], font: 'pret', in: 0.5, out: 8.75 },
    cam: [{ t: 0, x: 400, y: 260, zoom: 0.62 }, { t: 5.2, x: 400, y: 270, zoom: 0.66 }],
    actions: [{ at: 0.9, fn: unlock('guild') }, { at: 2.0, fn: unlock('couple') }, { at: 3.1, fn: unlock('island') }, { at: 4.2, fn: unlock('vip') },
      { at: 5.5, fn: floor(2) }, { at: 7.5, fn: floor(3) }],
    camUntil: 5.45,
  },
  {
    id: 's5_staff', state: 'full', date: D(18, 30), hud: true, dur: 9.4, clock: (t) => 1070 + (1090 - 1070) * t / 9.4,
    sub: { chunks: ['알바를 고용하면', '손이 덜 가요'], font: 'pret', in: 0.5, out: 8.75 },
    follow: [{ t0: 0, t1: 3.15, type: 'cat_server', zoom: 2.7, zoomTo: 2.95 }, { t0: 3.15, t1: 6.3, type: 'bear_cleaner', zoom: 2.7, zoomTo: 2.95 }, { t0: 6.3, t1: 9.5, type: 'tech_squirrel', zoom: 2.7, zoomTo: 2.95 }],
    dim: (t) => { const d = Math.min(Math.abs(t - 3.15), Math.abs(t - 6.3)); return d < 0.12 ? 0.35 * (1 - d / 0.12) : 0; },
  },
  {
    id: 's6_decor', state: 'full', date: D(15, 0), hud: true, dur: 9.4,
    sub: { chunks: ['옷을 갈아입히고,', '가게를 꾸며요'], font: 'pret', in: 0.5, out: 8.75, pos: 'top' }, previewAt: [1.2, 3.6, 5.2, 6.3, 7.4, 8.9],
    cam: [{ t: 0, x: 420, y: 430, zoom: 1.5 }, { t: 9.4, x: 430, y: 440, zoom: 1.75 }],
    actions: [
      { at: 0.0, fn: ev(() => window.tycoonV2.openTab('wardrobe')) },
      ...[0, 1, 2, 3, 4].map((i) => ({ at: 0.75 + i * 0.7, fn: ev(() => [...document.querySelectorAll('#tv2-sheet button')].find((b) => b.textContent.trim() === '랜덤 코디')?.click()) })),
      { at: 4.6, fn: ev(() => { window.tycoonV2.openTab('wardrobe'); window.tycoonV2.enterBuild('cat_tower'); }) },
      ...[['cat_tower', 21, 25], ['floor_lamp', 25, 24], ['plant_pot', 20, 28], ['bookshelf', 27, 25]].map(([id, tx, ty], i) => ({ at: 5.3 + i * 0.75, fn: ev(([id, tx, ty]) => {
        const s = window.tycoonV2.getState(); const E = window.__E; s.gold += 5000;
        for (let r = 0; r < 5; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { const c = E.canPlaceFurniture(s, id, tx + dx, ty + dy); if (c && c.ok !== false && c !== false) { const res = E.placeFurniture(s, id, tx + dx, ty + dy); if (res?.ok !== false) { s.events.push({ id: 'trp' + Math.random(), kind: 'level', icon: 'party', x: (tx + dx) * 16 + 8, y: (ty + dy) * 16 + 8, text: '', fx: 'unlock' }); return; } } }
      }, [id, tx, ty]) })),
      { at: 8.4, fn: ev(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '완료')?.click()) },
    ],
  },
  {
    id: 's7_events', state: 'xmas', date: D(17, 40, '24'), hud: true, dur: 10.4, clock: (t) => (t < 3.6 ? 1060 + t * 2 : t < 6.9 ? 1250 + (t - 3.6) * 2 : 1150 + (t - 6.9) * 2), previewAt: [1.5, 3.5, 3.75, 4.4, 5.0, 5.6, 6.2, 8.5],
    sub: { chunks: ['계절마다 이벤트,', '나만의 팀으로 아레나까지'], font: 'pret', in: 0.5, out: 9.75 },
    setup: async (p) => p.evaluate(() => {
      const s = window.tycoonV2.getState(); const E = window.__E; s.day = 42;
      const want = [['xmas_tree', 22, 27], ['xmas_garland_arch', 25, 31], ['xmas_snowman', 19, 29], ['xmas_gift_pile', 21, 30], ['xmas_wreath_stand', 18, 27]];
      for (const [id, tx, ty] of want) { let done = false; for (let r = 0; r < 6 && !done; r++) for (let dx = -r; dx <= r && !done; dx++) for (let dy = -r; dy <= r && !done; dy++) if (E.canPlaceFurniture(s, id, tx + dx, ty + dy).ok !== false && E.placeFurniture(s, id, tx + dx, ty + dy)?.ok !== false) done = true; }
    }),
    cam: [{ t: 0, x: 360, y: 440, zoom: 1.6 }, { t: 3.6, x: 375, y: 450, zoom: 1.85 }, { t: 3.61, x: 470, y: 330, zoom: 1.1 }, { t: 6.9, x: 470, y: 330, zoom: 1.2 }],
    camUntil: 6.9, cam2: [{ t: 6.9, x: 400, y: 300, zoom: 0.95 }, { t: 10.4, x: 400, y: 300, zoom: 1.05 }],
    actions: [
      { at: 3.6, fn: ev(() => { const s = window.tycoonV2.getState(); s.minutes = 20 * 60 + 50; window.tycoonV2.showBell({ kind: 'bell', year: 2027, count: 108, short: false, hearts: 0 }); const el = document.querySelector('.tv2-bell'); if (el) { el.__rm = el.remove.bind(el); el.remove = () => {}; el.style.animation = 'none'; el.style.opacity = '1'; } }) },
      { at: 6.9, fn: async (p) => { await p.evaluate(() => { const bl = document.querySelector('.tv2-bell'); if (bl) (bl.__rm || bl.remove.bind(bl))(); document.querySelectorAll('.tv2-toast, [class*="tv2-toast"]').forEach((t) => t.remove()); const s = window.tycoonV2.getState(); s.minutes = 19 * 60 + 10; window.tycoonV2.switchFloor(3); }); } },
    ],
    dim: (t) => { const d = Math.min(Math.abs(t - 3.6), Math.abs(t - 6.9)); return d < 0.14 ? 0.4 * (1 - d / 0.14) : 0; },
  },
  {
    id: 's8_national', state: 'full', date: D(18, 30), hud: false, dur: 10.4, auto: 'serve', clock: (t) => 1100 + (1230 - 1100) * t / 10.4,
    sub: { chunks: ['골목 가게에서,', '전국구까지'], font: 'mabi', in: 0.6, out: 9.75 },
    cam: [{ t: 0, x: 470, y: 340, zoom: 1.6 }, { t: 9.6, x: 400, y: 290, zoom: 0.47 }],
  },
  {
    id: 's9_end', state: 'full', date: D(21, 0), hud: false, dur: 8.0, clock: (t) => 1250 + (1255 - 1250) * t / 8,
    cam: [{ t: 0, x: 400, y: 290, zoom: 0.47 }, { t: 8, x: 400, y: 290, zoom: 0.52 }],
    dim: (t) => 0.5 * Math.min(1, t / 0.8),
    overlay: {
      html: () => {
        const st = document.createElement('style');
        st.textContent = `#tr-ov{position:fixed;inset:0;z-index:2147483100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;pointer-events:none}
          #tr-ov img{width:430px;height:auto;filter:drop-shadow(0 16px 36px rgba(0,0,0,.28))}
          #tr-ov .d{font-family:TrMabi;font-size:78px;color:#fffdf8;text-shadow:0 4px 24px rgba(0,0,0,.35)}
          #tr-ov .u{font-family:TrPret;font-weight:700;font-size:40px;color:#fffdf8;opacity:.92;letter-spacing:.02em;padding:10px 30px;border:2px solid rgba(255,253,248,.55);border-radius:999px}
          #tr-ov > *{will-change:transform,opacity}`;
        document.head.append(st);
        const o = document.createElement('div'); o.id = 'tr-ov';
        const img = new Image(); img.src = '/logo.png'; const d = document.createElement('div'); d.className = 'd'; d.textContent = '12월 13일 정식 오픈';
        const u = document.createElement('div'); u.className = 'u'; u.textContent = 'motoongpc.com';
        o.append(img, d, u); document.body.append(o);
        const back = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
        window.__trOverlay = ({ t }) => { [...o.children].forEach((el, i) => { const k = Math.max(0, Math.min(1, (t - 0.6 - i * 0.14) / 0.5)); el.style.opacity = String(Math.min(1, k * 1.6)); el.style.transform = `translateY(${(1 - back(k)) * 30}px) scale(${0.92 + 0.08 * back(k)})`; }); };
      },
    },
  },
];
