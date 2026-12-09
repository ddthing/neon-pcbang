// 소리 업그레이드 (웹 제미나이 의뢰) 도구
//  1) docs/gemini/sound-round-{1,2,3}.md : 회차별 의뢰서 「지금 코드」를 게임 데이터에서 그대로 뽑아 쓴다 (공통 규칙은 sound-brief.md)
//  2) .workbench/sound/index.html       : 지금 소리 vs 새 소리 비교 작업대 (한 파일, 아티팩트로 올려 폰에서도 들을 수 있음, esbuild 필요)
// 사용: node scripts/build-sound-workbench.mjs [--no-bundle]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BGM_THEMES, SFX } from "../public/tycoon-audio.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** 주파수 → 음이름 (지금 데이터는 평균율 표에서 왔으므로 정확히 맞는다) */
export function freqName(f) {
  if (!f) return ".";
  const midi = Math.round(69 + 12 * Math.log2(f / 440));
  return NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
}
const steps = (arr) => {
  const names = arr.map(freqName);
  const bars = [];
  for (let i = 0; i < names.length; i += 8) bars.push(names.slice(i, i + 8).join(" "));
  return bars.join("   ");
};

const asSteps = (v) => (typeof v === "string" ? v : steps(v));
const asChord = (c) => (typeof c === "string" ? c : c.map(freqName).join(" "));
function themeCode(id, t) {
  const bpm = t.bpm ?? Math.round(30 / t.step);
  const opt = [];
  if (t.chordSteps) opt.push(`    chordSteps: ${t.chordSteps},`);
  if (t.bass) opt.push(`    bass: ${JSON.stringify(asSteps(t.bass))},`, `    bassVol: ${t.bassVol ?? 0.12},`);
  if (t.counter) opt.push(`    counter: ${JSON.stringify(asSteps(t.counter))},`, `    counterVol: ${t.counterVol ?? 0.05},`);
  if (t.arp) opt.push(`    arp: ${JSON.stringify(t.arp)}, arpVol: ${t.arpVol ?? 0.025},`);
  if (t.drums) opt.push(`    drums: ${JSON.stringify(t.drums)},`);
  return [
    `  ${id}: { // ${t.label}`,
    `    label: ${JSON.stringify(t.label)},${t.event ? " event: true," : ""} bpm: ${bpm}, wave: ${JSON.stringify(t.wave)}, lead: ${t.lead}, pad: ${t.pad},${t.drum ? " drum: true," : ""}`,
    `    chords: [${t.chords.map((c) => JSON.stringify(asChord(c))).join(", ")}],`,
    `    melody: ${JSON.stringify(asSteps(t.melody))},`,
    ...opt,
    "  },",
  ].join("\n");
}

function sfxCode(id, d) {
  const extra = [d.harm ? ` harm: ${d.harm},` : "", d.echo ? ` echo: ${d.echo},` : "", d.noise ? ` noise: ${d.noise},` : "", d.pad ? " pad: true," : "", d.cheer ? " cheer: true," : ""].join("");
  const note = ([f, s, v]) => `[${JSON.stringify(typeof f === "string" ? f : freqName(f))}, ${s}${v != null ? `, ${v}` : ""}]`;
  return `  ${id}: { tier: ${JSON.stringify(d.tier)}, wave: ${JSON.stringify(d.wave)}, vol: ${d.vol}, gap: ${d.gap}, vary: ${d.vary},${extra} notes: [${d.notes.map(note).join(", ")}] },`;
}

// 언제 나는 소리인지 (제미나이가 분위기를 잡도록)
const BGM_MOOD = {
  morning: "아침 6~11시 · 문 열기 전 준비. 밝고 가볍게, 커피 한 잔 느낌",
  day: "낮 11~17시 · 손님이 제일 많은 시간. 활기 있지만 오래 들어도 안 질리게 (가장 오래 듣는 곡)",
  evening: "저녁 17~22시 · 노을, 퇴근한 손님. 차분하고 따뜻하게",
  late: "심야 22~6시 · 밤샘 손님 몇 명, 조용한 가게. 음 적게, 몽글몽글",
  party: "가게 기념일 당일 하루 종일 · 생일 파티처럼 통통 튀게",
  live: "예고된 유명인 방문 당일 영업 중 · 방송 오프닝처럼 설레게",
  arena: "3층 아레나 e스포츠 경기 중 · 응원 박자, 손뼉 치고 싶게",
  finals: "협곡 결승 관람(1년에 몇 번) · 웅장한 행진",
  rival: "길 건너 경쟁 PC방이 가격 전쟁·대회를 여는 기간 · 살짝 긴장, 하지만 무섭지 않게",
  bell: "12월 31일 밤 제야의 종 · 느리고 맑게 (종소리는 게임이 따로 냄)",
};
const SFX_WHEN = {
  tap: "버튼·메뉴 누름 (가장 자주, 아주 작게)",
  coin: "손님 계산·돈 들어옴 (아주 자주)",
  serve: "음식 내줌",
  order: "손님이 주문함 (띵동 느낌)",
  clean: "자리 청소 (쓱 — noise 0.06이 붓 소리)",
  cook: "조리 완료",
  heart: "손님 만족·하트",
  miss: "실수·못 함 (혼내는 느낌 금지, 살짝 아쉬움)",
  notice: "알림 도착",
  day: "하루 시작·마감",
  hire: "직원 고용",
  release: "직원 내보내기 (부드럽게 내려감, 꾸중 금지)",
  quest: "미션 완료",
  level: "레벨 업·작은 성취 (자주 남)",
  rankup: "PC방 등급 상승 (큰 사건, 드물게)",
  title: "칭호 획득 (큰 사건)",
  win: "대회 우승 (큰 사건, cheer = 환호 잡음)",
  fanfare: "새 층·구역 개방 (큰 사건)",
};

const ROUNDS = [
  {
    n: 1, title: "시간대 배경음 4곡", kind: "BGM", ids: ["morning", "day", "evening", "late"], done: "12-08 반영 — 「지금 코드」가 제미나이 1차 결과다. 다시 고칠 때만 쓴다.",
    goal: "가장 오래 듣는 곡들이다. 지금은 화음 4개 + 멜로디 32스텝 반복이라 금방 질린다는 평. 선택 칸(bass·counter·arp·drums, 64스텝, 화음 8개)으로 풍성하게, 그러나 **뒤에 은은하게 깔리는** 코지 로파이 느낌을 유지한다.",
    rules: [
      "멜로디는 64스텝(8마디)으로 늘려 앞 32스텝과 뒤 32스텝이 조금 다르게 (질문 – 대답). 같은 음 연타·큰 도약은 피한다.",
      "bass 는 꼭 넣는다. counter·arp 는 곡마다 하나만 (둘 다 넣으면 시끄러움).",
      "drums 는 낮(day)만 hat 가볍게 + kick 8스텝에 1~2번. 아침은 hat 만 아주 듬성듬성 또는 없음, 저녁·심야는 drums 없음.",
      "bpm 은 지금 ±8 안. 심야(late)는 지금처럼 음 적게.",
      "계절이 바뀌면 게임이 파형·필터·반짝이 층만 바꾼다 — 봄·여름·가을·겨울 네 음색 모두에서 어색하지 않게.",
    ],
  },
  {
    n: 2, title: "효과음 18종", kind: "SFX", ids: Object.keys(SFX), done: "12-08 반영 — 「지금 코드」가 제미나이 2차 결과다. 다시 고칠 때만 쓴다.",
    goal: "효과음을 조금 더 「맛있게」. 동전은 동전답게, 주문 띵동은 띵동답게. 하지만 **짧게 한 번**, 자주 나는 소리일수록 더 작고 짧게.",
    rules: [
      "tier·gap 은 바꾸지 않는다. 길이 상한: 일상(light) 0.35초 · 중간(medium) 0.6초 · 큰 사건(strong) 1.6초.",
      "선택 칸: notes 셋째 값(그 음 음량 배율), harm(같이 낼 작은 둘째 음 배율 — 1.5 = 5도 위, 2 = 옥타브 위), echo(마지막 음 한 번 작게 되풀이, 0.08~0.3초).",
      "pad·cheer 는 큰 사건(strong)만. 일상 소리에 echo 를 쓰면 반복될 때 지저분하니 쓰지 않는다.",
      "miss·release 는 혼내는 느낌 금지 (부드럽게 내려가는 두세 음).",
      "자주 나는 tap·coin·serve·order 는 vol 0.1 이하.",
    ],
  },
  {
    n: 3, title: "이벤트 배경음 6곡", kind: "BGM", ids: ["party", "live", "arena", "finals", "rival", "bell"], done: "12-09 반영 — 「지금 코드」가 제미나이 3차 결과다. 다시 고칠 때만 쓴다.",
    goal: "특별한 날에만 나오는 곡. 시간대 곡보다 개성 있게 해도 되지만 큰 소리·날카로운 소리는 피한다.",
    rules: [
      "멜로디 64스텝, bass 필수. drums 는 arena·finals·rival 만 (snare·hat 써도 됨), party 는 hat 만, live·bell 은 없음.",
      "square·sawtooth 파형은 게임이 lead 를 0.04 로 낮춘다 — 멜로디가 묻히면 triangle 로 바꿔도 된다.",
      "bell 은 종소리를 게임이 따로 내므로 아주 비워 둔다.",
    ],
  },
];

function roundDoc(r) {
  const current = r.kind === "BGM"
    ? `const BGM = {\n${r.ids.map((id) => themeCode(id, BGM_THEMES[id])).join("\n")}\n};`
    : `const SFX = {\n${r.ids.map((id) => sfxCode(id, SFX[id])).join("\n")}\n};`;
  const table = r.kind === "BGM"
    ? r.ids.map((id) => `| \`${id}\` | ${BGM_THEMES[id].label} | ${BGM_MOOD[id]} |`).join("\n")
    : r.ids.map((id) => `| \`${id}\` | ${SFX[id].tier} | ${SFX_WHEN[id] || ""} |`).join("\n");
  return `# 소리 ${r.n}차: ${r.title} (웹 제미나이용)

> 이 파일은 \`node scripts/build-sound-workbench.mjs\`가 게임 데이터에서 만든다. 직접 고치지 말고 스크립트를 고친다.

**먼저 \`docs/gemini/sound-brief.md\`(공통 규칙·형식)를 같이 붙여 넣는다.**${r.done ? `\n\n> ✅ ${r.done}` : ""}

## 이번 차수 목표

${r.goal}

## 이번 차수 규칙

${r.rules.map((x) => `- ${x}`).join("\n")}

## 대상

| id | ${r.kind === "BGM" ? "이름" : "등급"} | ${r.kind === "BGM" ? "언제 나오나" : "언제 나나"} |
|---|---|---|
${table}

## 지금 코드

\`\`\`js
${current}
\`\`\`

## 답 형식

\`${r.kind === "BGM" ? "const BGM = { ... };" : "const SFX = { ... };"}\` 코드 블록 **하나**. 위 id를 빠짐없이. 코드 블록 다음에 id마다 한 줄씩 무엇을 바꿨는지.
`;
}

for (const r of ROUNDS) writeFileSync(new URL(`docs/gemini/sound-round-${r.n}.md`, root), roundDoc(r));
console.log(`docs/gemini/sound-round-{${ROUNDS.map((r) => r.n).join(",")}}.md`);

if (!process.argv.includes("--no-bundle")) {
  const out = new URL(".workbench/sound/", root);
  mkdirSync(out, { recursive: true });
  const js = execFileSync("npx", ["--yes", "esbuild@0.28.2", "scripts/workbench/sound-workbench.mjs", "--bundle", "--format=esm", "--minify"],
    { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  const briefData = JSON.stringify({
    brief: read("docs/gemini/sound-brief.md"),
    rounds: ROUNDS.map((r) => ({ n: r.n, title: r.title, text: roundDoc(r) })),
  }).replace(/</g, "\\u003c");
  const html = read("scripts/workbench/sound-workbench.html")
    .replace("<!--BRIEFS-->", () => `<script type="application/json" id="brief-data">${briefData}</script>`)
    .replace("<!--APP-->", () => `<script type="module">\n${js.replace(/<\/script/gi, "<\\/script")}\n</script>`);
  writeFileSync(new URL("index.html", out), html);
  console.log(".workbench/sound/index.html (한 파일)");
}
