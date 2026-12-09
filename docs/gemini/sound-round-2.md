# 소리 2차: 효과음 18종 (웹 제미나이용)

> 이 파일은 `node scripts/build-sound-workbench.mjs`가 게임 데이터에서 만든다. 직접 고치지 말고 스크립트를 고친다.

**먼저 `docs/gemini/sound-brief.md`(공통 규칙·형식)를 같이 붙여 넣는다.**

> ✅ 12-08 반영 — 「지금 코드」가 제미나이 2차 결과다. 다시 고칠 때만 쓴다.

## 이번 차수 목표

효과음을 조금 더 「맛있게」. 동전은 동전답게, 주문 띵동은 띵동답게. 하지만 **짧게 한 번**, 자주 나는 소리일수록 더 작고 짧게.

## 이번 차수 규칙

- tier·gap 은 바꾸지 않는다. 길이 상한: 일상(light) 0.35초 · 중간(medium) 0.6초 · 큰 사건(strong) 1.6초.
- 선택 칸: notes 셋째 값(그 음 음량 배율), harm(같이 낼 작은 둘째 음 배율 — 1.5 = 5도 위, 2 = 옥타브 위), echo(마지막 음 한 번 작게 되풀이, 0.08~0.3초).
- pad·cheer 는 큰 사건(strong)만. 일상 소리에 echo 를 쓰면 반복될 때 지저분하니 쓰지 않는다.
- miss·release 는 혼내는 느낌 금지 (부드럽게 내려가는 두세 음).
- 자주 나는 tap·coin·serve·order 는 vol 0.1 이하.

## 대상

| id | 등급 | 언제 나나 |
|---|---|---|
| `tap` | light | 버튼·메뉴 누름 (가장 자주, 아주 작게) |
| `coin` | light | 손님 계산·돈 들어옴 (아주 자주) |
| `serve` | light | 음식 내줌 |
| `order` | light | 손님이 주문함 (띵동 느낌) |
| `clean` | light | 자리 청소 (쓱 — noise 0.06이 붓 소리) |
| `cook` | light | 조리 완료 |
| `heart` | light | 손님 만족·하트 |
| `miss` | light | 실수·못 함 (혼내는 느낌 금지, 살짝 아쉬움) |
| `notice` | medium | 알림 도착 |
| `day` | medium | 하루 시작·마감 |
| `hire` | medium | 직원 고용 |
| `release` | light | 직원 내보내기 (부드럽게 내려감, 꾸중 금지) |
| `quest` | medium | 미션 완료 |
| `level` | medium | 레벨 업·작은 성취 (자주 남) |
| `rankup` | strong | PC방 등급 상승 (큰 사건, 드물게) |
| `title` | strong | 칭호 획득 (큰 사건) |
| `win` | strong | 대회 우승 (큰 사건, cheer = 환호 잡음) |
| `fanfare` | strong | 새 층·구역 개방 (큰 사건) |

## 지금 코드

```js
const SFX = {
  tap: { tier: "light", wave: "triangle", vol: 0.075, gap: 60, vary: 25, notes: [["G5", 0.025, 0.85], ["C6", 0.035, 1]] },
  coin: { tier: "light", wave: "triangle", vol: 0.095, gap: 90, vary: 45, harm: 2, notes: [["B5", 0.045, 0.9], ["E6", 0.11, 1.05]] },
  serve: { tier: "light", wave: "sine", vol: 0.09, gap: 120, vary: 45, harm: 1.5, notes: [["E5", 0.04, 0.85], ["G5", 0.04, 0.95], ["C6", 0.08, 1.05]] },
  order: { tier: "light", wave: "sine", vol: 0.085, gap: 200, vary: 20, harm: 2, notes: [["E6", 0.065, 1], ["C6", 0.13, 0.85]] },
  clean: { tier: "light", wave: "triangle", vol: 0.095, gap: 120, vary: 40, harm: 1.5, noise: 0.06, notes: [["D5", 0.04, 0.75], ["G5", 0.04, 0.9], ["B5", 0.07, 1]] },
  cook: { tier: "light", wave: "triangle", vol: 0.1, gap: 150, vary: 30, harm: 1.5, notes: [["C5", 0.04, 0.8], ["E5", 0.04, 0.9], ["G5", 0.045, 1], ["C6", 0.09, 1.1]] },
  heart: { tier: "light", wave: "sine", vol: 0.1, gap: 150, vary: 30, harm: 1.26, notes: [["G5", 0.045, 0.85], ["B5", 0.05, 0.95], ["D6", 0.11, 1.05]] },
  miss: { tier: "light", wave: "sine", vol: 0.085, gap: 200, vary: 15, notes: [["F4", 0.06, 0.9], ["E4", 0.06, 0.8], ["D4", 0.11, 0.65]] },
  notice: { tier: "medium", wave: "sine", vol: 0.11, gap: 400, vary: 0, harm: 1.5, echo: 0.12, notes: [["G5", 0.055, 0.9], ["D6", 0.12, 1.05]] },
  day: { tier: "medium", wave: "triangle", vol: 0.11, gap: 400, vary: 0, harm: 1.5, echo: 0.14, notes: [["A4", 0.065, 0.85], ["C#5", 0.065, 0.95], ["E5", 0.07, 1], ["A5", 0.14, 1.05]] },
  hire: { tier: "medium", wave: "triangle", vol: 0.115, gap: 300, vary: 0, harm: 1.26, echo: 0.12, notes: [["G4", 0.055, 0.85], ["B4", 0.055, 0.95], ["D5", 0.06, 1], ["G5", 0.13, 1.1]] },
  release: { tier: "light", wave: "sine", vol: 0.085, gap: 300, vary: 0, notes: [["G5", 0.065, 0.9], ["E5", 0.065, 0.8], ["C5", 0.12, 0.65]] },
  quest: { tier: "medium", wave: "triangle", vol: 0.12, gap: 300, vary: 0, harm: 1.5, echo: 0.14, notes: [["C5", 0.05, 0.85], ["E5", 0.05, 0.95], ["G5", 0.055, 1], ["E6", 0.15, 1.15]] },
  level: { tier: "medium", wave: "triangle", vol: 0.115, gap: 250, vary: 0, harm: 1.5, echo: 0.11, notes: [["C5", 0.05, 0.85], ["E5", 0.05, 0.95], ["G5", 0.05, 1], ["C6", 0.13, 1.1]] },
  rankup: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, harm: 1.5, echo: 0.18, pad: true, notes: [["C5", 0.075, 0.85], ["E5", 0.075, 0.9], ["G5", 0.075, 0.95], ["C6", 0.1, 1.05], ["G5", 0.06, 0.9], ["C6", 0.08, 1.05], ["E6", 0.32, 1.2]] },
  title: { tier: "strong", wave: "sine", vol: 0.135, gap: 1500, vary: 0, harm: 2, echo: 0.2, pad: true, notes: [["G5", 0.07, 0.85], ["B5", 0.07, 0.95], ["D6", 0.07, 1], ["G6", 0.1, 1.1], ["D6", 0.06, 0.9], ["G6", 0.28, 1.2]] },
  win: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, harm: 1.5, echo: 0.18, pad: true, cheer: true, notes: [["G4", 0.07, 0.85], ["C5", 0.07, 0.9], ["E5", 0.07, 0.95], ["G5", 0.1, 1.05], ["E5", 0.055, 0.9], ["G5", 0.065, 1.05], ["C6", 0.34, 1.2]] },
  fanfare: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, harm: 1.26, echo: 0.2, pad: true, notes: [["C5", 0.07, 0.85], ["F5", 0.07, 0.9], ["A5", 0.07, 0.95], ["C6", 0.1, 1.05], ["G5", 0.06, 0.9], ["C6", 0.075, 1.05], ["F6", 0.3, 1.2]] },
};
```

## 답 형식

`const SFX = { ... };` 코드 블록 **하나**. 위 id를 빠짐없이. 코드 블록 다음에 id마다 한 줄씩 무엇을 바꿨는지.
