// 트레일러 장면 렌더: node render.cjs <sceneId> [preview]
// 실제 게임(로컬 정적 미리보기)을 가짜 시계로 1/30초씩 돌리며 1920×1080 프레임 저장. 자막은 게임 페이지 위 HTML 한 겹.
const fs = require('fs'); const path = require('path');
const { openGame, launch } = require('./lib.cjs');
const SCENES = require('./scenes.cjs');
const FPS = 30;
const SLOW = 0.6; // 게임 시간 0.6배 (12-11 사용자: 손님·시간이 너무 빨리 흘러 정신없음)
const [,, id, mode] = process.argv;
const sc = SCENES.find((s) => s.id === id); if (!sc) throw new Error('no scene ' + id);
const outDir = path.join(process.cwd(), 'frames', id); fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });

// ── 이징 (GSAP 같은 식) ──
const back = (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
const p3o = (x) => 1 - Math.pow(1 - x, 3);
const p3io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x) => Math.max(0, Math.min(1, x));
function camAt(keys, t) {
  if (!keys) return null;
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) { const k = p3io((t - a.t) / (b.t - a.t)); const o = {}; for (const f of ['x', 'y', 'zoom', 'az', 'el']) if (a[f] != null && b[f] != null) o[f] = a[f] + (b[f] - a[f]) * k; else if (a[f] != null) o[f] = a[f]; return o; }
  }
  return keys[keys.length - 1];
}
// 자막 상태: 덩어리마다 등장(back.out 0.45초, 0.12초 시차), 퇴장(power3.inOut 0.35초)
function subAt(sub, t) {
  if (!sub) return null;
  const chunks = sub.chunks.map((c, i) => { const k = clamp((t - sub.in - i * 0.12) / 0.45); return { o: clamp(k * 1.6), y: (1 - back(k)) * 26, s: 0.94 + 0.06 * back(k) }; });
  const ko = clamp((t - sub.out) / 0.35); const out = p3io(ko);
  return { chunks, outO: 1 - out, outY: -10 * out };
}

function followAt(list, t) {
  if (!list) return null;
  const i = list.findIndex((e) => t >= e.t0 && t < e.t1); if (i < 0) return null;
  const e = list[i]; const u = (t - e.t0) / (e.t1 - e.t0); return { type: e.type, k: e.k, el: e.el ?? null, az: e.az != null ? e.az + ((e.azTo ?? e.az) - e.az) * u : null, zoom: e.zoom + (e.zoomTo != null ? (e.zoomTo - e.zoom) * ((t - e.t0) / (e.t1 - e.t0)) : 0), snap: t - e.t0 < 1 / FPS };
}
(async () => {
  const b = await launch();
  const { p } = await openGame(b, { state: sc.state, date: sc.date, hud: sc.hud !== false, quiet: !!sc.quiet, slow: sc.slow ?? SLOW });
  const STEP = 1000 / FPS * (sc.slow ?? SLOW);
  await p.evaluate(({ sub, big, top, vlog }) => {
    // 자막 한 겹
    const st = document.createElement('style');
    st.textContent = `#tr-sub{position:fixed;left:0;right:0;${top ? 'top:124px' : `bottom:${big ? 118 : 132}px`};display:flex;justify-content:center;z-index:2147483000;pointer-events:none}
      #tr-sub .pill{display:flex;gap:.32em;align-items:baseline;padding:${big ? '20px 46px 22px' : '16px 38px 18px'};border-radius:999px;background:rgba(35,33,31,.84);box-shadow:0 10px 30px rgba(35,33,31,.22);color:#fffdf8;white-space:nowrap}
      #tr-sub .pill.mabi{font-family:TrMabi;font-size:${big ? 68 : 60}px;letter-spacing:.01em}
      #tr-sub .pill.pret{font-family:TrPret;font-weight:700;font-size:52px;letter-spacing:-.01em}
      #tr-sub span{display:inline-block;will-change:transform}
      #tr-dim{position:fixed;inset:0;background:#1d1b19;pointer-events:none;z-index:2147482000;opacity:0}`;
    document.head.append(st);
    const dim = document.createElement('div'); dim.id = 'tr-dim'; document.body.append(dim);
    if (vlog) {
      const v = document.createElement('div'); v.id = 'tr-vlog'; v.innerHTML = '<b>VLOG</b><span>길모퉁이 사장님의 하루</span>';
      const vs = document.createElement('style'); vs.textContent = `#tr-vlog{position:fixed;left:50%;transform:translateX(-50%);top:40px;z-index:2147483000;display:flex;align-items:center;gap:14px;padding:12px 26px 12px 14px;border-radius:999px;background:rgba(255,253,248,.92);box-shadow:0 8px 24px rgba(35,33,31,.14);font-family:TrMabi;font-size:34px;color:#23211f;pointer-events:none}
        #tr-vlog b{font-family:TrPret;font-weight:900;font-size:24px;letter-spacing:.08em;color:#fffdf8;background:#23211f;border-radius:999px;padding:6px 14px}`;
      document.head.append(vs); document.body.append(v);
    }
    if (!sub) return;
    const w = document.createElement('div'); w.id = 'tr-sub';
    const pill = document.createElement('div'); pill.className = 'pill ' + (sub.font || 'pret');
    for (const c of sub.chunks) { const s = document.createElement('span'); s.textContent = c; pill.append(s); }
    w.append(pill); document.body.append(w);
  }, { sub: sc.sub || null, big: sc.sub?.font === 'mabi', top: sc.sub?.pos === 'top', vlog: !sc.overlay });
  // 화면 위 다른 오버레이(엔딩 로고 등)
  if (sc.overlay) await p.evaluate(sc.overlay.html);
  if (sc.setup) await sc.setup(p);
  // 미리 돌리기: 첫 카메라 위치를 이때부터 고정해 녹화 시작 때 카메라가 미끄러져 들어오지 않게 한다
  const cam0 = camAt(sc.cam, 0);
  for (let i = 0; i < Math.max(60, sc.warm ?? 60); i++) {
    if (sc.followBoss || sc.follow) await p.evaluate(({ fb, ft }) => { const V = window.tycoonV2; const C = V.R.camera; const s = V.getState(); const en = fb ? s.boss : (s.staffEntities || []).find((e) => e.type === ft.type); if (!en) return; Object.assign(C, { userZoom: true, centered: true, followBoss: false, zoomInit: true }); C.target.x = (en.x - 400) / 16; C.target.z = (en.y - 8 - 280) / 16; C.zoom = C.zoomGoal = fb ? fb.zoom : ft.zoom; const el = fb ? fb.el : ft.el; if (el != null) C.el = el; }, { fb: sc.followBoss || null, ft: sc.follow?.[0] || null });
    else if (cam0) await p.evaluate((cam) => { const C = window.tycoonV2.R.camera; Object.assign(C, { userZoom: true, centered: true, followBoss: false, zoomInit: true }); C.target.x = (cam.x - 400) / 16; C.target.z = (cam.y - 280) / 16; C.zoom = C.zoomGoal = cam.zoom; if (cam.el != null) C.el = cam.el; if (cam.az != null) C.az = (window.__trAz0 ??= C.az) + cam.az; }, cam0);
    await p.clock.runFor(STEP);
  }

  const N = Math.round(sc.dur * FPS);
  const acts = [...(sc.actions || [])].sort((a, b) => a.at - b.at); let ai = 0;
  const shotAt = mode === 'preview' ? new Set((sc.previewAt || [0.5, sc.dur / 2, sc.dur - 0.6]).map((x) => Math.round(x * FPS))) : null;
  const t0 = Date.now();
  for (let f = 0; f < N; f++) {
    const t = f / FPS;
    while (ai < acts.length && acts[ai].at <= t) { await acts[ai].fn(p); ai++; }
    await p.evaluate(({ cam, sub, dim, ov, auto, follow, clk, fboss }) => {
      const V = window.tycoonV2; const C = V.R.camera;
      if (clk != null) { const st = V.getState(); st.minutes = clk; }
      if (cam) {
        Object.assign(C, { userZoom: true, centered: true, followBoss: false, zoomInit: true });
        if (cam.x != null) { C.target.x = (cam.x - 400) / 16; C.target.z = (cam.y - 280) / 16; }
        if (cam.zoom != null) { C.zoom = C.zoomGoal = cam.zoom; }
        if (cam.az != null) C.az = (window.__trAz0 ??= C.az) + cam.az;
        if (cam.el != null) C.el = cam.el;
      }
      const el = document.getElementById('tr-sub');
      if (el && sub) {
        el.style.opacity = String(sub.outO); el.style.transform = `translateY(${sub.outY}px)`;
        const pill = el.firstChild; const spans = pill.children;
        const first = sub.chunks[0]; pill.style.opacity = String(Math.min(1, first.o * 1.2)); pill.style.transform = `translateY(${first.y * 0.6}px) scale(${first.s})`;
        sub.chunks.forEach((c, i) => { spans[i].style.opacity = String(c.o); spans[i].style.transform = `translateY(${c.y}px)`; });
      }
      document.getElementById('tr-dim').style.opacity = String(dim || 0);
      if (ov) window.__trOverlay?.(ov);
      // 사장님 자동 플레이: 일이 없으면 가까운 주문 서빙 → 더러운 자리 청소 → 수리
      if (auto && window.__E) {
        const s = V.getState(); const E = window.__E;
        if (!s.boss.task && !(s.boss.path?.length)) {
          const kinds = auto === 'clean' ? ['clean', 'deliver_order', 'repair'] : ['deliver_order', 'clean', 'repair'];
          const seats = Object.entries(s.seatStates);
          const dist = (id) => { const d = E.getSeatDef(id); return d ? Math.hypot(d.x - s.boss.x, d.y - s.boss.y) : 1e9; };
          const want = window.__trZone;
          outer: for (const k of kinds) {
            const cand = seats.filter(([id, ss]) => (k === 'clean' ? ss.dirty && !ss.occupantId : k === 'repair' ? ss.need === 'repair' : ss.need === 'order') && (!want || E.getSeatDef(id)?.zoneId === want)).sort((a, b2) => dist(a[0]) - dist(b2[0]));
            for (const [id] of cand) { const r = E.assignBossTask(s, { kind: k, seatId: id, cookQuality: 'perfect' }); if (r.ok) break outer; }
          }
        }
      }
      if (fboss) {
        const s = V.getState(); Object.assign(C, { userZoom: true, centered: true, followBoss: false, zoomInit: true });
        const tx = (s.boss.x - 400) / 16, tz = (s.boss.y - 8 - 280) / 16; C.target.x += (tx - C.target.x) * fboss.k; C.target.z += (tz - C.target.z) * fboss.k; C.zoom = C.zoomGoal = fboss.zoom; if (fboss.el != null) C.el = fboss.el; if (fboss.az != null) C.az = (window.__trAz0 ??= C.az) + fboss.az;
      }
          if (follow) {
        const s = V.getState(); const en = (s.staffEntities || []).find((e) => e.type === follow.type);
        if (en) { Object.assign(C, { userZoom: true, centered: true, followBoss: false, zoomInit: true }); const tx = (en.x - 400) / 16, tz = (en.y - 8 - 280) / 16; const k = follow.snap ? 1 : (follow.k ?? 0.06); C.target.x += (tx - C.target.x) * k; C.target.z += (tz - C.target.z) * k; C.zoom = C.zoomGoal = follow.zoom; if (follow.el != null) C.el = follow.el; if (follow.az != null) C.az = (window.__trAz0 ??= C.az) + follow.az; }
      }
    }, { clk: sc.clock ? sc.clock(t) : null, follow: followAt(sc.follow, t), cam: (sc.camUntil == null || t < sc.camUntil) ? camAt(sc.cam, t) : (sc.cam2 ? camAt(sc.cam2, t) : null), sub: subAt(sc.sub, t), dim: sc.dim ? sc.dim(t) : 0, ov: sc.overlay ? { t, ...(sc.overlay.at ? sc.overlay.at(t) : {}) } : null, auto: sc.auto || null, fboss: sc.followBoss ? { k: sc.followBoss.k ?? 0.06, zoom: sc.followBoss.zoom + ((sc.followBoss.zoomTo ?? sc.followBoss.zoom) - sc.followBoss.zoom) * (t / sc.dur), el: sc.followBoss.el ?? null, az: sc.followBoss.az != null ? sc.followBoss.az + ((sc.followBoss.azTo ?? sc.followBoss.az) - sc.followBoss.az) * (t / sc.dur) : null } : null });
    await p.clock.runFor(STEP);
    await p.evaluate(() => { const now = performance.now(); for (const a of document.getAnimations()) { if (a.__s == null) { a.__s = now - (a.currentTime || 0); a.pause(); } try { a.currentTime = now - a.__s; } catch {} } });
    if (process.env.DBG && shotAt?.has(f)) console.log('t', t.toFixed(2), await p.evaluate(() => { const e = document.querySelector('.tv2-bell'); return (e ? 'bell ' + getComputedStyle(e).opacity : 'nobell') + ' min=' + Math.round(window.tycoonV2.getState().minutes) + ' phase=' + window.tycoonV2.getState().dayPhase + ' speed=' + window.tycoonV2.getState().speed; }));
    if (!shotAt || shotAt.has(f)) await p.screenshot({ path: path.join(outDir, `${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
    if (f % 60 === 0) console.log(id, f, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  await b.close();
  console.log('done', id);
})().catch((e) => { console.error(e); process.exit(1); });
