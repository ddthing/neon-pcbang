# 소리 1차: 시간대 배경음 4곡 (웹 제미나이용)

> 이 파일은 `node scripts/build-sound-workbench.mjs`가 게임 데이터에서 만든다. 직접 고치지 말고 스크립트를 고친다.

**먼저 `docs/gemini/sound-brief.md`(공통 규칙·형식)를 같이 붙여 넣는다.**

## 이번 차수 목표

가장 오래 듣는 곡들이다. 지금은 화음 4개 + 멜로디 32스텝 반복이라 금방 질린다는 평. 선택 칸(bass·counter·arp·drums, 64스텝, 화음 8개)으로 풍성하게, 그러나 **뒤에 은은하게 깔리는** 코지 로파이 느낌을 유지한다.

## 이번 차수 규칙

- 멜로디는 64스텝(8마디)으로 늘려 앞 32스텝과 뒤 32스텝이 조금 다르게 (질문 – 대답). 같은 음 연타·큰 도약은 피한다.
- bass 는 꼭 넣는다. counter·arp 는 곡마다 하나만 (둘 다 넣으면 시끄러움).
- drums 는 낮(day)만 hat 가볍게 + kick 8스텝에 1~2번. 아침은 hat 만 아주 듬성듬성 또는 없음, 저녁·심야는 drums 없음.
- bpm 은 지금 ±8 안. 심야(late)는 지금처럼 음 적게.
- 계절이 바뀌면 게임이 파형·필터·반짝이 층만 바꾼다 — 봄·여름·가을·겨울 네 음색 모두에서 어색하지 않게.

## 대상

| id | 이름 | 언제 나오나 |
|---|---|---|
| `morning` | 아침 | 아침 6~11시 · 문 열기 전 준비. 밝고 가볍게, 커피 한 잔 느낌 |
| `day` | 낮 | 낮 11~17시 · 손님이 제일 많은 시간. 활기 있지만 오래 들어도 안 질리게 (가장 오래 듣는 곡) |
| `evening` | 저녁 | 저녁 17~22시 · 노을, 퇴근한 손님. 차분하고 따뜻하게 |
| `late` | 심야 | 심야 22~6시 · 밤샘 손님 몇 명, 조용한 가게. 음 적게, 몽글몽글 |

## 지금 코드

```js
const BGM = {
  morning: { // 아침
    label: "아침", bpm: 92, wave: "triangle", lead: 0.085, pad: 0.06,
    chords: ["C3 G3 C4 E4", "G3 D4 G4 B4", "A2 E3 C4 E4", "F3 C4 F4 A4"],
    melody: "E5 . G5 . C6 . G5 E5   D5 . G5 . B5 . A5 G5   E5 . . C5 E5 . A5 .   F5 . A5 . C6 . A5 .",
  },
  day: { // 낮
    label: "낮", bpm: 86, wave: "triangle", lead: 0.09, pad: 0.07,
    chords: ["C3 G3 C4 E4", "A2 E3 C4 E4", "F3 F3 A3 C4", "G3 D3 B3 D4"],
    melody: "E5 . D5 C5 . D5 E5 .   C5 . A4 . G4 A4 . .   A4 . C5 D5 . C5 A4 .   G4 . A4 . B4 . D5 .",
  },
  evening: { // 저녁
    label: "저녁", bpm: 72, wave: "sine", lead: 0.1, pad: 0.075,
    chords: ["A2 E3 C4 E4", "F3 C4 F4 A4", "C3 G3 C4 E4", "G3 D4 G4 B4"],
    melody: "A4 . . C5 . E5 . .   F5 . E5 . C5 . . .   E5 . . G5 . E5 D5 .   D5 . . B4 . . . .",
  },
  late: { // 심야
    label: "심야", bpm: 62, wave: "sine", lead: 0.075, pad: 0.07,
    chords: ["F3 A3 C4 E4", "E3 G3 B3 D4", "D3 F3 A3 C4", "C3 E3 G3 B3"],
    melody: ". . E5 . . . C5 .   . . D5 . . B4 . .   . . A4 . C5 . . .   . . G4 . . . . .",
  },
};
```

## 답 형식

`const BGM = { ... };` 코드 블록 **하나**. 위 id를 빠짐없이. 코드 블록 다음에 id마다 한 줄씩 무엇을 바꿨는지.
