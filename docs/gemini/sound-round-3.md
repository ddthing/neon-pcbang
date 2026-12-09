# 소리 3차: 이벤트 배경음 6곡 (웹 제미나이용)

> 이 파일은 `node scripts/build-sound-workbench.mjs`가 게임 데이터에서 만든다. 직접 고치지 말고 스크립트를 고친다.

**먼저 `docs/gemini/sound-brief.md`(공통 규칙·형식)를 같이 붙여 넣는다.**

> ✅ 12-09 반영 — 「지금 코드」가 제미나이 3차 결과다. 다시 고칠 때만 쓴다.

## 이번 차수 목표

특별한 날에만 나오는 곡. 시간대 곡보다 개성 있게 해도 되지만 큰 소리·날카로운 소리는 피한다.

## 이번 차수 규칙

- 멜로디 64스텝, bass 필수. drums 는 arena·finals·rival 만 (snare·hat 써도 됨), party 는 hat 만, live·bell 은 없음.
- square·sawtooth 파형은 게임이 lead 를 0.04 로 낮춘다 — 멜로디가 묻히면 triangle 로 바꿔도 된다.
- bell 은 종소리를 게임이 따로 내므로 아주 비워 둔다.

## 대상

| id | 이름 | 언제 나오나 |
|---|---|---|
| `party` | 가게 기념일 | 가게 기념일 당일 하루 종일 · 생일 파티처럼 통통 튀게 |
| `live` | 예고형 방문 | 예고된 유명인 방문 당일 영업 중 · 방송 오프닝처럼 설레게 |
| `arena` | 아레나 경기 | 3층 아레나 e스포츠 경기 중 · 응원 박자, 손뼉 치고 싶게 |
| `finals` | 결승 관람 | 협곡 결승 관람(1년에 몇 번) · 웅장한 행진 |
| `rival` | 라이벌 결전 | 길 건너 경쟁 PC방이 가격 전쟁·대회를 여는 기간 · 살짝 긴장, 하지만 무섭지 않게 |
| `bell` | 제야의 종 | 12월 31일 밤 제야의 종 · 느리고 맑게 (종소리는 게임이 따로 냄) |

## 지금 코드

```js
const BGM = {
  party: { // 가게 기념일
    label: "가게 기념일", event: true, bpm: 98, wave: "triangle", lead: 0.085, pad: 0.065,
    chords: ["C3 G3 C4 E4", "F2 C3 F3 A3", "G2 D3 G3 B3", "C3 G3 C4 E4", "A2 E3 A3 C4", "D2 A2 D3 F3", "G2 D3 F3 B3", "C3 G3 C4 E4"],
    melody: "C5 E5 G5 . E5 G5 C6 .   A5 . F5 A5 . G5 F5 .   D5 G5 B5 . A5 . G5 F5   E5 . G5 . C6 . . .   E5 A5 C6 . B5 A5 G5 .   F5 . A5 . D6 . C6 A5   B5 . G5 D5 . G5 B5 .   C6 . G5 E5 . G5 . .",
    bass: "C2 . G2 . C2 . G2 .   F2 . C2 . F2 . C2 .   G2 . D2 . G2 . D2 .   C2 . G2 . C2 . B1 .   A1 . E2 . A1 . E2 .   D2 . A2 . D2 . A2 .   G2 . D2 . G2 . B1 .   C2 . G2 . C2 . . .",
    bassVol: 0.12,
    arp: "up", arpVol: 0.025,
    drums: {"hat":"..x...x...x...x."},
  },
  live: { // 예고형 방문
    label: "예고형 방문", event: true, bpm: 104, wave: "triangle", lead: 0.088, pad: 0.065,
    chords: ["A2 E3 A3 C4", "F2 C3 F3 A3", "C3 G3 C4 E4", "G2 D3 G3 B3", "F2 C3 E3 A3", "G2 D3 G3 B3", "E2 B2 D3 G3", "G2 D3 F3 B3"],
    melody: "E5 . G5 . A5 . G5 E5   C5 . D5 E5 . . A4 C5   E5 . G5 . A5 G5 E5 .   D5 . B4 D5 . G5 . .   A5 . G5 E5 . F5 A5 .   B5 . A5 G5 . D5 G5 .   G5 . E5 D5 . B4 D5 E5   D5 . G5 . B5 . G5 .",
    bass: "A1 . . A1 E2 . A1 .   F2 . . F2 C2 . F2 .   C2 . . C2 G2 . C2 .   G2 . . G2 D2 . G2 .   F2 . . F2 C3 . F2 .   G2 . . G2 D2 . G2 .   E2 . . E2 B2 . E2 .   G2 . D2 . G2 . B1 .",
    bassVol: 0.125,
    arp: "updown", arpVol: 0.028,
  },
  arena: { // 아레나 경기
    label: "아레나 경기", event: true, bpm: 120, wave: "square", lead: 0.04, pad: 0.068,
    chords: ["A2 E3 A3 C4", "G2 D3 G3 B3", "F2 C3 F3 A3", "E2 B2 E3 G3", "F2 C3 F3 A3", "G2 D3 G3 B3", "A2 E3 A3 C4", "E2 B2 D3 G3"],
    melody: "A4 . C5 . E5 . G5 A5   G5 . E5 . D5 . B4 .   C5 . F5 . A5 . G5 F5   E5 . . B4 . E5 . .   F5 . A5 . C6 . A5 G5   B5 . G5 . D5 . G5 .   A5 . G5 E5 . C5 E5 .   G5 . E5 . B4 . E5 .",
    bass: "A1 . A2 . E2 . A1 .   G1 . G2 . D2 . G1 .   F1 . F2 . C2 . F1 .   E1 . E2 . B1 . E1 .   F1 . F2 . C2 . F1 .   G1 . G2 . D2 . G1 .   A1 . A2 . E2 . A1 .   E1 . B1 . E2 . G1 .",
    bassVol: 0.14,
    counter: ". . . . C5 . . .   . . . . . G4 B4 .   . . . . C5 . . .   . . . . G4 . B4 .   . . . . A4 . . .   . . . . . B4 D5 .   . . . . C5 . . .   . . . . . G4 B4 .",
    counterVol: 0.048,
    drums: {"kick":"x...x...x...x...","snare":"....x.......x...","hat":"x.x.x.x.x.x.x.x."},
  },
  finals: { // 결승 관람
    label: "결승 관람", event: true, bpm: 112, wave: "triangle", lead: 0.09, pad: 0.075,
    chords: ["C3 G3 C4 E4", "A2 E3 A3 C4", "F2 C3 F3 A3", "G2 D3 G3 B3", "E2 B2 E3 G3", "A2 E3 A3 C4", "F2 C3 F3 A3", "G2 D3 G3 B3"],
    melody: "C5 . . G4 C5 . E5 .   E5 . . C5 A4 . C5 .   F5 . E5 . D5 . C5 .   D5 . . . G5 . . .   G5 . . E5 B4 . E5 .   A5 . . G5 E5 . C5 .   F5 . G5 A5 . G5 F5 .   G5 . . D5 G5 . B5 .",
    bass: "C2 . . . G2 . C2 .   A1 . . . E2 . A1 .   F1 . . . C2 . F1 .   G1 . . . D2 . G1 .   E1 . . . B1 . E1 .   A1 . . . E2 . A1 .   F1 . . . C2 . F1 .   G1 . D2 . G2 . D2 .",
    bassVol: 0.14,
    counter: ". . . . G4 . C5 .   . . . . E4 . A4 .   A4 . . . F4 . A4 .   . . B4 . D5 . B4 .   . . . . G4 . B4 .   . . . . C5 . A4 .   A4 . . . C5 . A4 .   . . B4 . D5 . G5 .",
    counterVol: 0.052,
    drums: {"kick":"x...x...x...x...","snare":"....x.....x.x...","hat":"x.x.x.x.x.x.x.x."},
  },
  rival: { // 라이벌 결전
    label: "라이벌 결전", event: true, bpm: 108, wave: "triangle", lead: 0.088, pad: 0.065,
    chords: ["D3 A3 D4 F4", "Bb2 F3 Bb3 D4", "C3 G3 C4 E4", "A2 E3 A3 C4", "G2 D3 G3 Bb3", "A2 E3 A3 C4", "Bb2 F3 Bb3 D4", "C3 G3 C4 E4"],
    melody: "D5 . F5 . A5 . F5 D5   . . D5 . F5 . G5 F5   E5 . G5 . C6 . G5 E5   . . E5 . C5 . A4 .   G5 . F5 D5 . Bb4 D5 .   E5 . D5 C5 . A4 C5 .   D5 . F5 G5 . A5 F5 .   G5 . E5 C5 . E5 . .",
    bass: "D2 . . D2 A2 . F2 .   Bb1 . . Bb1 F2 . D2 .   C2 . . C2 G2 . E2 .   A1 . . A1 E2 . C2 .   G1 . . G1 D2 . Bb1 .   A1 . . A1 E2 . C2 .   Bb1 . . Bb1 F2 . D2 .   C2 . G2 . C2 . E2 .",
    bassVol: 0.13,
    arp: "down", arpVol: 0.024,
    drums: {"kick":"x.....x.x.....x.","snare":"....x.......x...","hat":"x.x.x.x.x.x.x.x."},
  },
  bell: { // 제야의 종
    label: "제야의 종", event: true, bpm: 56, wave: "sine", lead: 0.075, pad: 0.075,
    chords: ["C3 G3 C4 E4", "F3 C4 F4 A4", "A2 E3 A3 C4", "G2 D3 G3 B3", "F2 C3 F3 A3", "E2 B2 E3 G3", "D2 A2 D3 F3", "G2 D3 G3 B3"],
    melody: "G5 . . . E5 . . .   F5 . . . C5 . . .   E5 . . . C5 . . .   D5 . . . . . . .   A5 . . . F5 . . .   G5 . . . E5 . . .   F5 . . . D5 . . .   D5 . . . . . . .",
    bass: "C2 . . . . . . .   F2 . . . . . . .   A1 . . . . . . .   G1 . . . . . . .   F1 . . . . . . .   E1 . . . . . . .   D2 . . . . . . .   G1 . . . . . . .",
    bassVol: 0.085,
  },
};
```

## 답 형식

`const BGM = { ... };` 코드 블록 **하나**. 위 id를 빠짐없이. 코드 블록 다음에 id마다 한 줄씩 무엇을 바꿨는지.
