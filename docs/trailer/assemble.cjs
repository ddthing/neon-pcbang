// 장면 프레임 → 장면 사이 0.4초 크로스페이드(power3.inOut) → H.264 + AAC 48kHz 마스터
const { execFileSync } = require('child_process'); const fs = require('fs');
const SCENES = require('./scenes.cjs'); const X = 0.4;
const out = process.argv[2] || 'trailer.mp4';
const args = ['-y', '-loglevel', 'error'];
SCENES.forEach((s) => args.push('-framerate', '30', '-i', `frames/${s.id}/%05d.jpg`));
args.push('-i', 'bgm.wav');
const ease = "if(lt(1-P\\,0.5)\\,4*pow(1-P\\,3)\\,1-pow(2*P\\,3)/2)";
let fc = ''; let prev = '[0:v]'; let acc = SCENES[0].dur;
SCENES.forEach((s, i) => { fc += `[${i}:v]settb=AVTB,fps=30,format=yuv420p[s${i}];`; });
prev = '[s0]';
for (let i = 1; i < SCENES.length; i++) {
  const off = (acc - X).toFixed(4);
  const lab = i === SCENES.length - 1 ? '[vout]' : `[x${i}]`;
  fc += `${prev}[s${i}]xfade=transition=custom:duration=${X}:offset=${off}:expr='A*(1-${ease})+B*${ease}'${lab};`;
  prev = lab; acc += SCENES[i].dur - X;
}
fc = fc.replace(/;$/, '');
args.push('-filter_complex', fc, '-map', '[vout]', '-map', `${SCENES.length}:a`,
  '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '30',
  '-b:v', '12M', '-minrate', '8M', '-maxrate', '16M', '-bufsize', '24M',
  '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2', '-t', acc.toFixed(3), '-movflags', '+faststart', out);
console.log('total', acc.toFixed(2));
execFileSync('ffmpeg', args, { stdio: 'inherit' });
