# 소리 2차: 효과음 18종 (웹 제미나이용)

> 이 파일은 `node scripts/build-sound-workbench.mjs`가 게임 데이터에서 만든다. 직접 고치지 말고 스크립트를 고친다.

**먼저 `docs/gemini/sound-brief.md`(공통 규칙·형식)를 같이 붙여 넣는다.**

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
  tap: { tier: "light", wave: "triangle", vol: 0.1, gap: 60, vary: 0, notes: [["G5", 0.04], ["C6", 0.05]] },
  coin: { tier: "light", wave: "triangle", vol: 0.11, gap: 90, vary: 40, notes: [["B5", 0.05], ["E6", 0.09]] },
  serve: { tier: "light", wave: "sine", vol: 0.11, gap: 120, vary: 50, notes: [["E5", 0.04], ["A5", 0.07]] },
  order: { tier: "light", wave: "sine", vol: 0.09, gap: 200, vary: 30, notes: [["A5", 0.05], ["A5", 0.05]] },
  clean: { tier: "light", wave: "triangle", vol: 0.1, gap: 120, vary: 40, noise: 0.06, notes: [["D5", 0.05], ["A5", 0.08]] },
  cook: { tier: "light", wave: "triangle", vol: 0.11, gap: 150, vary: 30, notes: [["C5", 0.05], ["E5", 0.05], ["G5", 0.09]] },
  heart: { tier: "light", wave: "triangle", vol: 0.11, gap: 150, vary: 30, notes: [["E5", 0.05], ["A5", 0.05], ["C6", 0.1]] },
  miss: { tier: "light", wave: "triangle", vol: 0.1, gap: 200, vary: 0, notes: [["D#4", 0.07], ["A#3", 0.11]] },
  notice: { tier: "medium", wave: "triangle", vol: 0.12, gap: 400, vary: 0, notes: [["A5", 0.06], ["D6", 0.1]] },
  day: { tier: "medium", wave: "triangle", vol: 0.12, gap: 400, vary: 0, notes: [["A4", 0.07], ["C#5", 0.07], ["E5", 0.12]] },
  hire: { tier: "medium", wave: "triangle", vol: 0.12, gap: 300, vary: 0, notes: [["G4", 0.06], ["C5", 0.06], ["E5", 0.06], ["G5", 0.12]] },
  release: { tier: "light", wave: "sine", vol: 0.09, gap: 300, vary: 0, notes: [["E5", 0.07], ["C5", 0.12]] },
  quest: { tier: "medium", wave: "triangle", vol: 0.12, gap: 300, vary: 0, notes: [["C5", 0.05], ["G5", 0.05], ["E6", 0.14]] },
  level: { tier: "medium", wave: "triangle", vol: 0.13, gap: 250, vary: 0, notes: [["C5", 0.06], ["E5", 0.06], ["G5", 0.06], ["C6", 0.14]] },
  rankup: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, pad: true, notes: [["C5", 0.08], ["E5", 0.08], ["G5", 0.08], ["C6", 0.1], ["G5", 0.06], ["C6", 0.08], ["E6", 0.3]] },
  title: { tier: "strong", wave: "sine", vol: 0.14, gap: 1500, vary: 0, pad: true, notes: [["G5", 0.07], ["B5", 0.07], ["D6", 0.07], ["G5", 0.05], ["D6", 0.26]] },
  win: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, pad: true, cheer: true, notes: [["G4", 0.07], ["C5", 0.07], ["E5", 0.07], ["G5", 0.1], ["E5", 0.05], ["G5", 0.05], ["C6", 0.32]] },
  fanfare: { tier: "strong", wave: "triangle", vol: 0.13, gap: 1500, vary: 0, pad: true, notes: [["C5", 0.07], ["E5", 0.07], ["G5", 0.07], ["C6", 0.08], ["G5", 0.05], ["C6", 0.18]] },
};
```

## 답 형식

`const SFX = { ... };` 코드 블록 **하나**. 위 id를 빠짐없이. 코드 블록 다음에 id마다 한 줄씩 무엇을 바꿨는지.
