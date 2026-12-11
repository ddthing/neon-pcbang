// 공통: 게임 페이지 열기 (가짜 시계 · 상태 주입 · 렌더러 핸들 노출 · 팝업 막기)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const REPO = path.resolve(__dirname, '../..');
const VER = JSON.parse(fs.readFileSync(REPO + '/public/version.json', 'utf8'));
const STATES = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'states.json'), 'utf8'));
// slow: 게임 시간 배속 (0.6 = 영상 1초에 게임 0.6초, 손님·시간 흐름을 차분하게)
async function openGame(browser, { state, date, hud = true, quiet = false, slow = 1 }) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.route('**/tycoon-v2.js', async (route) => {
    let src = fs.readFileSync(REPO + '/public/tycoon-v2.js', 'utf8');
    src = src.replace('ready: () => true,', 'ready: () => true, R: renderer, showBell: (ev) => showBell(ev), nyTick: (n) => newYearTick(n),');
    route.fulfill({ body: src, contentType: 'text/javascript' });
  });
  // 캡처 때만: window.__trCamLock 이면 사장님 따라가기를 끈다 (카메라 고정 샷)
  await p.route('**/tycoon-renderer.js', async (route) => {
    const src = fs.readFileSync(REPO + '/public/tycoon-renderer.js', 'utf8');
    const hook = '} else if (!decorate && (camera.followBoss || bossMoving)) {';
    if (!src.includes(hook)) throw new Error('renderer camera hook not found');
    route.fulfill({ body: src.replace(hook, '} else if (!window.__trCamLock && !decorate && (camera.followBoss || bossMoving)) {'), contentType: 'text/javascript' });
  });
  await p.route('**/__tr/**', (route) => route.fulfill({ path: path.join(process.cwd(), path.basename(new URL(route.request().url()).pathname)) }));
  await p.clock.install({ time: new Date(date) });
  await p.addInitScript(({ save, ver, note, slow }) => {
    window.__trCamLock = true;
    // 렌더 1회 = 1/30초 (가짜 시계 위 setTimeout)
    window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 1000 / 30 * slow);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
    if (!sessionStorage.getItem('seeded')) {
      localStorage.clear();
      localStorage.setItem('gilmotungi-tycoon-v2-clean', '1');
      localStorage.setItem('gilmotungi-tycoon-v2-save', save);
      localStorage.setItem('gilmotungi-tycoon-v2-ver', ver);
      localStorage.setItem('gilmotungi-tycoon-v2-notes-seen', note);
      localStorage.setItem('gilmotungi-tycoon-v2-bgm', '0'); localStorage.setItem('gilmotungi-tycoon-v2-sfx', '0');
      sessionStorage.setItem('seeded', '1');
    }
  }, { save: STATES[state], ver: VER.version, note: VER.notes?.[0]?.version || '', slow });
  await p.goto('http://127.0.0.1:8791/');
  await p.addStyleTag({ content: `
    @font-face{font-family:TrPret;src:url(/__tr/Pretendard-Bold.woff2)format('woff2');font-weight:700}
    @font-face{font-family:TrPret;src:url(/__tr/Pretendard-Black.woff2)format('woff2');font-weight:900}
    @font-face{font-family:TrMabi;src:url(/fonts/MabinogiClassicR.woff2)format('woff2')}
    body.tr-nohud #tycoon-v2-root > *:not(#tycoon-v2-canvas):not(.tv3-overlay):not(.tv2-fx-layer), body.tr-nohud > *:not(#tycoon-v2-root):not(#tr-sub):not(#tr-dim):not(#tr-ov):not(#tr-vlog):not(script):not(style) { visibility:hidden !important; }
    body.tr-nohud .tv3-badge:not(.tv3-sign) { visibility:hidden !important; }
    body.tr-quiet .tv3-bubble, body.tr-quiet .tv3-name:not(.is-boss), body.tr-quiet .tv3-mood, body.tr-quiet .tv3-label.is-game-pop { visibility:hidden !important; }
    body.tr-nohud .tv2-fx-layer, .tv2-levelup { visibility:hidden !important; }
    .tv2-coach { display:none !important; }
    .tv2-modal, .tv2-legend, [class*="tv2-notice"], [class*="tv2-patch"] { }
  ` });
  if (!hud) await p.evaluate(() => document.body.classList.add('tr-nohud'));
  if (quiet) await p.evaluate(() => document.body.classList.add('tr-quiet'));
  for (let i = 0; i < 20; i++) { await p.clock.runFor(1000 / 30); if (await p.evaluate(() => !!window.tycoonV2?.R)) break; }
  await p.evaluate(async () => { window.__E = await import('/tycoon-engine.mjs'); });
  return { ctx, p };
}
const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
module.exports = { openGame, launch };
