// 트레일러 장면 목록 — 30초판 (노션 「게임 플레이 트레일러 30초」 2026-12-11 사용자 결정).
// 규칙(12-11 2차 피드백): 친근한 브이로그 스타일. 게임 시간 0.6배로 차분하게(render.cjs SLOW), 하이앵글↔정면 각도 변화(el: 1.02 위 ~ 0.6 정면 가까이, 렌더러 허용 0.52~1.08), 사장님·알바를 확대해 부드럽게 따라감. 자막은 사장님 말투(마비옛체), 위 가운데 VLOG 표시.
// UI: hud=false 끄기 / hud=true + quiet=true 켜되 말풍선·이름표 끄기. 시간은 초, 좌표는 게임 월드 px (800×560)
const D = (h, m, day = '11') => `2026-12-${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+09:00`;
const HOOK = { x: 496, y: 344 };
module.exports = [
  {
    // 0~7초 훅(비포): 출근. 하이앵글에서 불이 켜지며 천천히 내려오며 다가감
    id: 's1_before', state: 'empty', date: D(9, 30), hud: false, dur: 3.2, clock: () => 570,
    sub: { chunks: ['오늘도 출근 완료!', '불부터 켤게요'], font: 'mabi', in: 0.3, out: 9 },
    cam: [{ t: 0, ...HOOK, zoom: 1.1, el: 1.02 }, { t: 3.2, ...HOOK, zoom: 1.2, el: 0.9 }],
    dim: (t) => 0.42 * (1 - Math.min(1, Math.max(0, (t - 1.2) / 1.4))),
  },
  {
    // 훅(애프터): 같은 각도로 이어서 더 내려오며 다가감, 손님 가득
    id: 's2_after', state: 'starterBusy', date: D(18, 30), hud: false, dur: 4.2, auto: 'serve', clock: () => 1110,
    sub: { chunks: ['저녁이 되면', '동네 손님들이 다 와요'], font: 'mabi', in: 0.35, out: 3.6 },
    cam: [{ t: 0, ...HOOK, zoom: 1.2, el: 0.9 }, { t: 4.2, ...HOOK, zoom: 1.4, el: 0.72 }],
  },
  {
    // 7~13초 영업: 정면에 가까운 낮은 각도로 사장님을 확대해 부드럽게 따라감, 살짝 돌아감
    id: 's3_ops', state: 'full', date: D(18, 30), hud: true, quiet: true, dur: 6.4, auto: 'serve', clock: () => 1110,
    sub: { chunks: ['주문 들어오면', '제가 직접 갖다드려요'], font: 'mabi', in: 0.45, out: 5.8 },
    followBoss: { zoom: 2.35, zoomTo: 2.55, k: 0.06, el: 0.6, az: -0.12, azTo: 0.12 },
    // 사장님이 가게 끝에서 시작해 온 가게를 돌아다니면 카메라가 헤매서, 스타터 구역 가운데서 시작해 그 구역 주문만 받게 한다. 이름표는 사장님 것만 보인다
    setup: async (p) => p.evaluate(() => { const s = window.tycoonV2.getState(); Object.assign(s.boss, { x: 500, y: 300, targetX: 500, targetY: 300, path: [], task: null }); window.__trZone = 'starter'; }),
  },
  {
    // 13~19초 알바: 1단계 서빙 고양이를 낮은 각도로 확대해 따라감 (지나가는 청소 곰·수리 다람쥐도 보임)
    id: 's5_staff', state: 'staff1', date: D(18, 30), hud: true, quiet: true, dur: 6.4, warm: 250, clock: () => 1110,
    sub: { chunks: ['알바 냥이도', '오늘 열일 중이에요'], font: 'mabi', in: 0.45, out: 5.8 },
    follow: [{ t0: 0, t1: 6.5, type: 'cat_server', zoom: 2.1, zoomTo: 2.25, k: 0.06, el: 0.62, az: 0.1, azTo: -0.1 }],
  },
  {
    // 19~25초 전경: 낮은 각도에서 하이앵글로 올라가며 천천히 줌아웃
    id: 's8_national', state: 'full', date: D(18, 30), hud: false, dur: 6.4, clock: () => 1110,
    sub: { chunks: ['골목 가게가', '이만큼 컸어요'], font: 'mabi', in: 0.45, out: 5.8 },
    cam: [{ t: 0, x: 450, y: 330, zoom: 1.5, el: 0.6 }, { t: 6.4, x: 400, y: 290, zoom: 0.52, el: 1.0 }],
  },
  {
    // 25~30초 엔딩: 같은 전경을 어둡게 깔고 로고 (0.4초 겹침 포함 5.4초)
    id: 's9_end', state: 'full', date: D(18, 30), hud: false, dur: 5.4, clock: () => 1112,
    cam: [{ t: 0, x: 400, y: 290, zoom: 0.52, el: 1.0 }],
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
        const img = new Image(); img.src = '/logo.png'; const d = document.createElement('div'); d.className = 'd'; d.textContent = '12월 13일 정식 오픈, 놀러 오세요!';
        const u = document.createElement('div'); u.className = 'u'; u.textContent = 'motoongpc.com';
        o.append(img, d, u); document.body.append(o);
        const back = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
        window.__trOverlay = ({ t }) => { [...o.children].forEach((el, i) => { const k = Math.max(0, Math.min(1, (t - 0.6 - i * 0.14) / 0.5)); el.style.opacity = String(Math.min(1, k * 1.6)); el.style.transform = `translateY(${(1 - back(k)) * 30}px) scale(${0.92 + 0.08 * back(k)})`; }); };
      },
    },
  },
];
