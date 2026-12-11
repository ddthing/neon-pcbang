// 트레일러 장면 목록 — 30초판 (노션 「게임 플레이 트레일러 30초」 2026-12-11 사용자 결정).
// 규칙: 게임 속도 1배, 카메라 천천히, 한 번에 움직이는 건 하나만(캐릭터가 움직이면 카메라 고정).
// UI: hud=false 끄기 / hud=true + quiet=true 켜되 말풍선·이름표 끄기. 시간은 초, 좌표는 게임 월드 px (800×560)
const D = (h, m, day = '11') => `2026-12-${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+09:00`;
const HOOK = { x: 496, y: 344, zoom: 1.24 };
module.exports = [
  {
    // 0~7초 훅(비포): 텅 빈 가게, 카메라 고정, 불이 켜짐
    id: 's1_before', state: 'empty', date: D(9, 30), hud: false, dur: 3.2, clock: () => 570,
    sub: { chunks: ['텅 빈 PC방에', '불을 켜면,'], font: 'mabi', in: 0.3, out: 9 },
    cam: [{ t: 0, ...HOOK }],
    dim: (t) => 0.42 * (1 - Math.min(1, Math.max(0, (t - 1.2) / 1.4))),
  },
  {
    // 훅(애프터): 같은 각도, 손님 가득. 손님이 움직이니 카메라 고정
    id: 's2_after', state: 'starterBusy', date: D(18, 30), hud: false, dur: 4.2, auto: 'serve', clock: () => 1110,
    sub: { chunks: ['동네가', '모여들어요'], font: 'mabi', in: 0.35, out: 3.6 },
    cam: [{ t: 0, ...HOOK }],
  },
  {
    // 7~13초 영업: 사장님 서빙, 카메라 고정
    id: 's3_ops', state: 'full', date: D(18, 30), hud: true, quiet: true, dur: 6.4, auto: 'serve', clock: () => 1110,
    sub: { chunks: ['손님에게 음식을 빠르게,', '자리는 깨끗하게'], font: 'pret', in: 0.45, out: 5.8 },
    cam: [{ t: 0, x: 470, y: 330, zoom: 1.55 }],
  },
  {
    // 13~19초 알바: 1단계 알바 셋(서빙 고양이·청소 곰·수리 다람쥐)이 한 화면에 다 보이게, 카메라 고정. 5초 미리 돌려 셋 다 움직일 때부터
    id: 's5_staff', state: 'staff1', date: D(18, 30), hud: true, quiet: true, dur: 6.4, warm: 150, clock: () => 1110,
    sub: { chunks: ['알바를 고용하면', '손이 덜 가요'], font: 'pret', in: 0.45, out: 5.8 },
    cam: [{ t: 0, x: 360, y: 330, zoom: 1.0 }],
  },
  {
    // 19~25초 전경: 천천히 줌아웃 (작게 보이는 손님 말고는 카메라만 움직임)
    id: 's8_national', state: 'full', date: D(18, 30), hud: false, dur: 6.4, clock: () => 1110,
    sub: { chunks: ['골목 가게에서,', '전국구까지'], font: 'mabi', in: 0.45, out: 5.8 },
    cam: [{ t: 0, x: 440, y: 320, zoom: 1.05 }, { t: 6.4, x: 400, y: 290, zoom: 0.52 }],
  },
  {
    // 25~30초 엔딩: 같은 전경을 어둡게 깔고 로고 (0.4초 겹침 포함 5.4초)
    id: 's9_end', state: 'full', date: D(18, 30), hud: false, dur: 5.4, clock: () => 1112,
    cam: [{ t: 0, x: 400, y: 290, zoom: 0.52 }],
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
