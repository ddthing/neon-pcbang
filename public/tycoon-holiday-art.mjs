// 쉬는 날 장면 그림 (360×240 SVG). 사장님은 그림 위에 3D 치비(그날 옷차림)를 겹쳐 그린다 — 가운데 아래는 비워 둔다.
// 웹 제미나이 1차 그림(12-13, 의뢰서 docs/gemini/holiday-art-round-1.md). 그림을 바꿀 땐 이 파일만 바꾼다.
// 규칙: 파스텔 로우폴리 느낌의 납작한 면, 회색·검정 없음, 글자 없음, 가운데 아래(x 110~250, y 90~240)는 사장님 자리.
export const HOLIDAY_ART = Object.freeze({
  // 동네 목욕탕 사우나
  bathhouse: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" aria-hidden="true">
    <rect x="0" y="0" width="360" height="166" fill="#E9D2BC"/>
    <rect x="0" y="0" width="45" height="166" fill="#EEDAC6"/>
    <rect x="90" y="0" width="45" height="166" fill="#EEDAC6"/>
    <rect x="180" y="0" width="45" height="166" fill="#EEDAC6"/>
    <rect x="270" y="0" width="45" height="166" fill="#EEDAC6"/>
    <line x1="45" y1="0" x2="45" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <line x1="90" y1="0" x2="90" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <line x1="135" y1="0" x2="135" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <line x1="180" y1="0" x2="180" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <line x1="225" y1="0" x2="225" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <line x1="270" y1="0" x2="270" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <line x1="315" y1="0" x2="315" y2="166" stroke="#D9BC9F" stroke-width="1.5"/>
    <rect x="0" y="158" width="360" height="8" fill="#D4B497"/>
    <rect x="0" y="166" width="360" height="74" fill="#D8EEF3"/>
    <line x1="0" y1="190" x2="360" y2="190" stroke="#C2E0E8" stroke-width="1.5"/>
    <line x1="0" y1="215" x2="360" y2="215" stroke="#C2E0E8" stroke-width="1.5"/>
    <line x1="60" y1="166" x2="60" y2="240" stroke="#C2E0E8" stroke-width="1.5"/>
    <line x1="120" y1="166" x2="120" y2="240" stroke="#C2E0E8" stroke-width="1.5"/>
    <line x1="180" y1="166" x2="180" y2="240" stroke="#C2E0E8" stroke-width="1.5"/>
    <line x1="240" y1="166" x2="240" y2="240" stroke="#C2E0E8" stroke-width="1.5"/>
    <line x1="300" y1="166" x2="300" y2="240" stroke="#C2E0E8" stroke-width="1.5"/>
    <circle cx="180" cy="40" r="18" fill="#C89F7B"/>
    <circle cx="180" cy="40" r="13" fill="#FFFDF9"/>
    <line x1="180" y1="40" x2="180" y2="32" stroke="#C89F7B" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="180" y1="40" x2="186" y2="43" stroke="#E2A15E" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M32 108 C22 92 42 78 32 60 C24 46 38 36 36 26" fill="none" stroke="#FFFDF9" stroke-width="5" stroke-linecap="round" stroke-opacity="0.65"/>
    <path d="M58 100 C50 86 68 74 58 58 C52 48 64 40 62 32" fill="none" stroke="#FFFDF9" stroke-width="4" stroke-linecap="round" stroke-opacity="0.5"/>
    <path d="M302 104 C292 88 312 76 302 58 C294 46 308 36 306 26" fill="none" stroke="#FFFDF9" stroke-width="5" stroke-linecap="round" stroke-opacity="0.65"/>
    <path d="M328 98 C320 84 338 72 328 56 C322 46 334 38 332 30" fill="none" stroke="#FFFDF9" stroke-width="4" stroke-linecap="round" stroke-opacity="0.5"/>
    <rect x="20" y="164" width="10" height="28" rx="3" fill="#B88E6B"/>
    <rect x="86" y="164" width="10" height="28" rx="3" fill="#B88E6B"/>
    <rect x="12" y="152" width="92" height="14" rx="5" fill="#D4B08E"/>
    <rect x="20" y="144" width="76" height="9" rx="4" fill="#C49A74"/>
    <rect x="30" y="122" width="22" height="24" rx="5" fill="#FFFDF9"/>
    <rect x="33" y="127" width="16" height="16" rx="3" fill="#F2D98A"/>
    <line x1="44" y1="126" x2="49" y2="112" stroke="#ED8E96" stroke-width="3" stroke-linecap="round"/>
    <rect x="62" y="122" width="22" height="24" rx="5" fill="#FFFDF9"/>
    <rect x="65" y="127" width="16" height="16" rx="3" fill="#F2D98A"/>
    <line x1="76" y1="126" x2="81" y2="112" stroke="#9BC3E6" stroke-width="3" stroke-linecap="round"/>
    <rect x="262" y="154" width="80" height="38" rx="12" fill="#D6B08C"/>
    <rect x="258" y="150" width="88" height="10" rx="5" fill="#C49A74"/>
    <rect x="270" y="140" width="64" height="12" rx="6" fill="#CFE6F5"/>
    <rect x="274" y="129" width="56" height="12" rx="6" fill="#FFFDF9"/>
    <rect x="278" y="118" width="48" height="12" rx="6" fill="#F6C9A8"/>
  </svg>`,

  // 동네 빵집 안
  bakery: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" aria-hidden="true">
    <rect x="0" y="0" width="360" height="166" fill="#FBEBDD"/>
    <rect x="0" y="126" width="360" height="40" fill="#F3DDC9"/>
    <rect x="0" y="122" width="360" height="6" fill="#E6C8AE"/>
    <rect x="0" y="166" width="360" height="74" fill="#E6CCB2"/>
    <line x1="0" y1="190" x2="360" y2="190" stroke="#D8B99B" stroke-width="1.5"/>
    <line x1="0" y1="214" x2="360" y2="214" stroke="#D8B99B" stroke-width="1.5"/>
    <rect x="0" y="0" width="45" height="36" fill="#ECAC8C"/>
    <rect x="45" y="0" width="45" height="36" fill="#FFFDF9"/>
    <rect x="90" y="0" width="45" height="36" fill="#ECAC8C"/>
    <rect x="135" y="0" width="45" height="36" fill="#FFFDF9"/>
    <rect x="180" y="0" width="45" height="36" fill="#ECAC8C"/>
    <rect x="225" y="0" width="45" height="36" fill="#FFFDF9"/>
    <rect x="270" y="0" width="45" height="36" fill="#ECAC8C"/>
    <rect x="315" y="0" width="45" height="36" fill="#FFFDF9"/>
    <circle cx="22.5" cy="36" r="14" fill="#ECAC8C"/>
    <circle cx="67.5" cy="36" r="14" fill="#FFFDF9"/>
    <circle cx="112.5" cy="36" r="14" fill="#ECAC8C"/>
    <circle cx="157.5" cy="36" r="14" fill="#FFFDF9"/>
    <circle cx="202.5" cy="36" r="14" fill="#ECAC8C"/>
    <circle cx="247.5" cy="36" r="14" fill="#FFFDF9"/>
    <circle cx="292.5" cy="36" r="14" fill="#ECAC8C"/>
    <circle cx="337.5" cy="36" r="14" fill="#FFFDF9"/>
    <line x1="180" y1="48" x2="180" y2="62" stroke="#C89F7B" stroke-width="2.5"/>
    <path d="M164 74 C164 62 196 62 196 74 Z" fill="#F2D98A"/>
    <rect x="12" y="92" width="90" height="104" rx="8" fill="#D6B08C"/>
    <rect x="18" y="98" width="78" height="38" rx="4" fill="#F6E5D4"/>
    <rect x="18" y="142" width="78" height="38" rx="4" fill="#F6E5D4"/>
    <path d="M24 130 C28 116 48 116 52 130 C44 127 32 127 24 130 Z" fill="#E2A15E"/>
    <ellipse cx="38" cy="123" rx="7" ry="5" fill="#EDB97D"/>
    <path d="M60 130 C64 116 84 116 88 130 C80 127 68 127 60 130 Z" fill="#E2A15E"/>
    <ellipse cx="74" cy="123" rx="7" ry="5" fill="#EDB97D"/>
    <ellipse cx="38" cy="168" rx="14" ry="8" fill="#E6B274"/>
    <ellipse cx="38" cy="166" rx="7" ry="4.5" fill="#F2C894"/>
    <circle cx="36" cy="164" r="1.4" fill="#FFFDF9"/>
    <circle cx="41" cy="166" r="1.4" fill="#FFFDF9"/>
    <ellipse cx="74" cy="168" rx="14" ry="8" fill="#E6B274"/>
    <ellipse cx="74" cy="166" rx="7" ry="4.5" fill="#F2C894"/>
    <circle cx="72" cy="164" r="1.4" fill="#FFFDF9"/>
    <circle cx="77" cy="166" r="1.4" fill="#FFFDF9"/>
    <rect x="258" y="92" width="90" height="104" rx="8" fill="#D6B08C"/>
    <rect x="264" y="98" width="78" height="38" rx="4" fill="#F6E5D4"/>
    <rect x="264" y="142" width="78" height="38" rx="4" fill="#F6E5D4"/>
    <rect x="272" y="114" width="26" height="20" rx="5" fill="#E2A15E"/>
    <circle cx="285" cy="114" r="13" fill="#E2A15E"/>
    <rect x="276" y="116" width="18" height="15" rx="3" fill="#F8E7CE"/>
    <rect x="308" y="114" width="26" height="20" rx="5" fill="#E2A15E"/>
    <circle cx="321" cy="114" r="13" fill="#E2A15E"/>
    <rect x="312" y="116" width="18" height="15" rx="3" fill="#F8E7CE"/>
    <circle cx="280" cy="168" r="10" fill="#E2A15E"/>
    <circle cx="280" cy="163" r="5" fill="#FFFDF9"/>
    <circle cx="303" cy="168" r="10" fill="#E2A15E"/>
    <circle cx="303" cy="163" r="5" fill="#FFFDF9"/>
    <circle cx="326" cy="168" r="10" fill="#E2A15E"/>
    <circle cx="326" cy="163" r="5" fill="#FFFDF9"/>
  </svg>`,

  // 크림 카페 창가
  cafe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" aria-hidden="true">
    <rect x="0" y="0" width="360" height="166" fill="#F2E6F2"/>
    <rect x="0" y="128" width="360" height="38" fill="#FAF2F8"/>
    <rect x="0" y="124" width="360" height="5" fill="#DFCDE0"/>
    <rect x="0" y="166" width="360" height="74" fill="#E3C9AE"/>
    <line x1="0" y1="190" x2="360" y2="190" stroke="#D3B596" stroke-width="1.5"/>
    <line x1="0" y1="214" x2="360" y2="214" stroke="#D3B596" stroke-width="1.5"/>
    <rect x="16" y="20" width="90" height="100" rx="12" fill="#FFFDF9"/>
    <rect x="22" y="26" width="78" height="88" rx="8" fill="#DCEFF8"/>
    <rect x="48" y="84" width="8" height="30" fill="#C89F7B"/>
    <circle cx="52" cy="74" r="22" fill="#A8D5B9"/>
    <circle cx="72" cy="82" r="18" fill="#85BE9E"/>
    <rect x="59" y="26" width="4" height="88" fill="#FFFDF9"/>
    <rect x="22" y="68" width="78" height="4" fill="#FFFDF9"/>
    <rect x="254" y="20" width="90" height="100" rx="12" fill="#FFFDF9"/>
    <rect x="260" y="26" width="78" height="88" rx="8" fill="#DCEFF8"/>
    <rect x="304" y="84" width="8" height="30" fill="#C89F7B"/>
    <circle cx="308" cy="74" r="22" fill="#A8D5B9"/>
    <circle cx="286" cy="84" r="17" fill="#85BE9E"/>
    <rect x="297" y="26" width="4" height="88" fill="#FFFDF9"/>
    <rect x="260" y="68" width="78" height="4" fill="#FFFDF9"/>
    <line x1="180" y1="0" x2="180" y2="34" stroke="#C89F7B" stroke-width="2.5"/>
    <path d="M162 48 C162 34 198 34 198 48 Z" fill="#FFFDF9"/>
    <ellipse cx="180" cy="48" rx="10" ry="4" fill="#F7D478"/>
    <rect x="52" y="162" width="12" height="38" rx="4" fill="#B58A68"/>
    <ellipse cx="58" cy="200" rx="22" ry="6" fill="#C89F7B"/>
    <rect x="14" y="152" width="88" height="12" rx="6" fill="#C89F7B"/>
    <rect x="28" y="134" width="22" height="18" rx="5" fill="#FFFDF9"/>
    <circle cx="51" cy="143" r="5" fill="none" stroke="#FFFDF9" stroke-width="3"/>
    <ellipse cx="39" cy="136" rx="8" ry="2.5" fill="#C89F7B"/>
    <ellipse cx="76" cy="150" rx="14" ry="4" fill="#FFFDF9"/>
    <rect x="68" y="140" width="16" height="9" rx="4.5" fill="#F4C2D7"/>
    <rect x="296" y="162" width="12" height="38" rx="4" fill="#B58A68"/>
    <ellipse cx="302" cy="200" rx="22" ry="6" fill="#C89F7B"/>
    <rect x="258" y="152" width="88" height="12" rx="6" fill="#C89F7B"/>
    <ellipse cx="284" cy="151" rx="14" ry="3.5" fill="#FFFDF9"/>
    <rect x="274" y="134" width="20" height="17" rx="5" fill="#FFFDF9"/>
    <circle cx="295" cy="142" r="4.5" fill="none" stroke="#FFFDF9" stroke-width="3"/>
    <ellipse cx="284" cy="136" rx="7" ry="2.2" fill="#B5855A"/>
    <rect x="314" y="138" width="16" height="14" rx="4" fill="#E6A48C"/>
    <circle cx="322" cy="132" r="9" fill="#A8D5B9"/>
    <circle cx="316" cy="134" r="6" fill="#85BE9E"/>
  </svg>`,
});
