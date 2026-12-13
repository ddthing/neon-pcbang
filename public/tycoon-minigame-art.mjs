// 미니게임 그림 (12-13 웹 제미나이 1차, 의뢰서 docs/gemini/minigame-art-round-1.md).
// 정지 SVG 문자열만 있다. 닭다리 살 색은 var(--fry-c) 로 코드가 익은 정도에 따라 바꾼다.
export const MINIGAME_ART = {
  // A-1 기름 냄비 (배경)
  fryPan: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 120">
    <rect x="6" y="44" width="26" height="28" rx="8" fill="#4b4641"/>
    <rect x="10" y="48" width="18" height="8" rx="4" fill="#635d57"/>
    <rect x="328" y="44" width="26" height="28" rx="8" fill="#4b4641"/>
    <rect x="332" y="48" width="18" height="8" rx="4" fill="#635d57"/>
    <rect x="24" y="10" width="312" height="100" rx="28" fill="#4b4641"/>
    <rect x="32" y="16" width="296" height="88" rx="22" fill="#635d57"/>
    <rect x="36" y="20" width="288" height="80" rx="19" fill="#3a3632"/>
    <rect x="40" y="26" width="280" height="70" rx="16" fill="#c99a45"/>
    <rect x="44" y="28" width="272" height="62" rx="14" fill="#dfb962"/>
    <rect x="52" y="32" width="256" height="46" rx="11" fill="#e9c878"/>
    <circle cx="64" cy="42" r="4" fill="#fffdf9" fill-opacity="0.45"/>
    <circle cx="74" cy="48" r="2.2" fill="#fffdf9" fill-opacity="0.38"/>
    <circle cx="294" cy="40" r="3.5" fill="#fffdf9" fill-opacity="0.42"/>
    <circle cx="284" cy="47" r="2" fill="#fffdf9" fill-opacity="0.35"/>
    <circle cx="88" cy="82" r="3" fill="#c99a45" fill-opacity="0.5"/>
    <circle cx="182" cy="84" r="2.5" fill="#fffdf9" fill-opacity="0.35"/>
    <circle cx="272" cy="81" r="3.2" fill="#c99a45" fill-opacity="0.45"/>
  </svg>`,

  // A-2 닭다리 한 조각 (살은 var(--fry-c), 그림자·결은 반투명 차콜)
  fryPiece: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M12 46 L26 34 L31 40 L17 52 Z" fill="#fbf6ec"/>
    <circle cx="11" cy="46" r="4.5" fill="#fbf6ec"/>
    <circle cx="16" cy="52" r="4.5" fill="#fbf6ec"/>
    <path d="M14 48 L27 37 L30 40 L17 51 Z" fill="#23211f" fill-opacity="0.08"/>
    <path d="M23 33 C25 22 36 11 47 13 C55 15 57 24 52 33 C47 41 37 46 28 43 C24 41 22 37 23 33 Z" fill="var(--fry-c)"/>
    <path d="M53 20 C56 26 53 35 45 40 C38 45 30 45 25 41 C32 42 42 38 48 30 C51 26 52 23 53 20 Z" fill="#23211f" fill-opacity="0.14"/>
    <circle cx="38" cy="25" r="3.2" fill="#23211f" fill-opacity="0.12"/>
    <circle cx="46" cy="24" r="2.4" fill="#23211f" fill-opacity="0.12"/>
    <circle cx="33" cy="34" r="2.6" fill="#23211f" fill-opacity="0.12"/>
    <circle cx="43" cy="33" r="2.2" fill="#23211f" fill-opacity="0.1"/>
    <path d="M31 21 C35 16 42 15 46 17" fill="none" stroke="#fffdf9" stroke-width="2.6" stroke-linecap="round" stroke-opacity="0.24"/>
  </svg>`,

  // B-1 두꺼비집 함 (배경, 스위치 6칸 자리 비움)
  fuseBox: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200">
    <rect x="6" y="6" width="348" height="188" rx="14" fill="#4b4641"/>
    <rect x="14" y="14" width="332" height="172" rx="10" fill="#3a3632"/>
    <rect x="24" y="24" width="312" height="152" rx="8" fill="#2c2926"/>
    <path d="M110 14 C110 26 122 28 122 36" fill="none" stroke="#f4efe8" stroke-width="6" stroke-linecap="round"/>
    <path d="M126 14 C126 24 134 28 134 36" fill="none" stroke="#8a817a" stroke-width="5" stroke-linecap="round"/>
    <path d="M236 14 C236 26 226 28 226 36" fill="none" stroke="#f4efe8" stroke-width="6" stroke-linecap="round"/>
    <path d="M250 14 C250 24 240 28 240 36" fill="none" stroke="#8a817a" stroke-width="5" stroke-linecap="round"/>
    <rect x="44" y="34" width="272" height="10" rx="4" fill="#4b4641"/>
    <rect x="40" y="96" width="280" height="4" rx="2" fill="#23211f" fill-opacity="0.5"/>
    <rect x="40" y="162" width="280" height="4" rx="2" fill="#23211f" fill-opacity="0.5"/>
    <circle cx="22" cy="22" r="4.5" fill="#635d57"/>
    <line x1="19.5" y1="19.5" x2="24.5" y2="24.5" stroke="#23211f" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="338" cy="22" r="4.5" fill="#635d57"/>
    <line x1="335.5" y1="24.5" x2="340.5" y2="19.5" stroke="#23211f" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="22" cy="178" r="4.5" fill="#635d57"/>
    <line x1="19.5" y1="180.5" x2="24.5" y2="175.5" stroke="#23211f" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="338" cy="178" r="4.5" fill="#635d57"/>
    <line x1="335.5" y1="175.5" x2="340.5" y2="180.5" stroke="#23211f" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`,

  // B-2 올라간 스위치 (손잡이 위쪽·연녹)
  fuseSwitchUp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 72">
    <rect x="4" y="4" width="40" height="64" rx="8" fill="#4b4641"/>
    <rect x="11" y="11" width="26" height="50" rx="5" fill="#23211f"/>
    <rect x="15" y="25" width="18" height="16" rx="3" fill="#635d57"/>
    <rect x="9" y="12" width="30" height="17" rx="5" fill="#8fc7a8"/>
    <rect x="13" y="15" width="22" height="3.5" rx="1.8" fill="#fffdf9" fill-opacity="0.38"/>
    <rect x="14" y="47" width="20" height="10" rx="3" fill="#2c2926"/>
  </svg>`,

  // B-3 내려간 스위치 (손잡이 아래쪽·코럴)
  fuseSwitchDown: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 72">
    <rect x="4" y="4" width="40" height="64" rx="8" fill="#4b4641"/>
    <rect x="11" y="11" width="26" height="50" rx="5" fill="#23211f"/>
    <rect x="14" y="15" width="20" height="10" rx="3" fill="#2c2926"/>
    <rect x="15" y="31" width="18" height="16" rx="3" fill="#635d57"/>
    <rect x="9" y="43" width="30" height="17" rx="5" fill="#C0645A"/>
    <rect x="13" y="46" width="22" height="3.5" rx="1.8" fill="#fffdf9" fill-opacity="0.3"/>
  </svg>`,
};
