// 게임 자체 합성 배경음·효과음을 오프라인 렌더 → bgm.wav (48kHz 스테레오)
const { chromium } = require('playwright'); const fs = require('fs');
const SCENES = require('./scenes.cjs');
const X = 0.4; let acc = 0; const cues = [];
SCENES.forEach((s, i) => { const st = acc; if (s.sub) s.sub.chunks.forEach((c, k) => cues.push({ t: st + s.sub.in + k * 0.12 + 0.05, kind: 'tap' })); acc += s.dur - (i < SCENES.length - 1 ? X : 0); });
const total = acc; const endStart = total - SCENES[SCENES.length - 1].dur;
cues.push({ t: endStart + 0.62, kind: 'level' });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://127.0.0.1:8791/__blank').catch(() => {});
  const b64 = await p.evaluate(async ({ total, cues, theme, tone }) => {
    const A = await import('/tycoon-audio.mjs'); const S = await import('/tycoon-synth.mjs');
    const SR = 48000, len = Math.ceil((total + 0.5) * SR);
    const ctx = new OfflineAudioContext(2, len, SR);
    const bus = ctx.createGain(); bus.connect(ctx.destination);
    const bgm = ctx.createGain(); bgm.connect(bus); const sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(bus);
    // 시작 0.4초 페이드 인, 끝 2.6초 페이드 아웃
    bgm.gain.setValueAtTime(0.0001, 0); bgm.gain.linearRampToValueAtTime(1, 0.4); bgm.gain.setValueAtTime(1, total - 2.6); bgm.gain.linearRampToValueAtTime(0.0001, total);
    const pick = { theme: A.BGM_THEMES[theme], tone: A.SEASON_TONES[tone] };
    let t = 0.02, step = 0; while (t < total) { t += S.scheduleBgmStep(ctx, bgm, pick, step++, t); }
    for (const c of cues) S.playSfxDef(ctx, sfx, A.SFX[c.kind], 1, c.t);
    const buf = await ctx.startRendering();
    // WAV 16bit
    const ch = [buf.getChannelData(0), buf.getChannelData(1)]; const n = buf.length;
    const ab = new ArrayBuffer(44 + n * 4); const v = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const x = Math.max(-1, Math.min(1, ch[c][i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
    let s = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }, { total, cues, theme: process.argv[2] || 'day', tone: process.argv[3] || 'winter' });
  fs.writeFileSync('bgm_raw.wav', Buffer.from(b64, 'base64'));
  console.log('total', total.toFixed(2), 'cues', cues.length);
  await b.close();
})();
