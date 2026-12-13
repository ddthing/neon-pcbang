// 쉬는 날 장면 그림 (360×240 SVG). 사장님은 그림 위에 3D 치비(그날 옷차림)를 겹쳐 그린다 — 가운데 아래는 비워 둔다.
// 임시 그림(클로드 12-13). 웹 제미나이 그림이 오면 이 파일만 바꾼다 (의뢰서 docs/gemini/holiday-art-round-1.md).
// 규칙: 파스텔 로우폴리 느낌의 납작한 면, 회색·검정 없음, 글자 없음, 가운데 아래(x 120~240, y 110~240)는 사장님 자리.
export const HOLIDAY_ART = Object.freeze({
  bathhouse: `<svg viewBox="0 0 360 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="360" height="240" fill="#F6E9DC"/>
  <rect x="0" y="0" width="360" height="150" fill="#E9D2BC"/>
  <g fill="#DDBFA3">${Array.from({ length: 9 }, (_, i) => `<rect x="${i * 40 + 4}" y="6" width="32" height="138" rx="3"/>`).join("")}</g>
  <rect x="0" y="146" width="360" height="94" fill="#D8EEF3"/>
  <g fill="#C3E3EC">${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 30}" y="${146 + (i % 2) * 47}" width="30" height="47"/>`).join("")}</g>
  <rect x="18" y="96" width="70" height="56" rx="8" fill="#F3C9A6"/>
  <rect x="24" y="102" width="58" height="12" rx="4" fill="#FBE3CF"/>
  <rect x="24" y="120" width="58" height="12" rx="4" fill="#FBE3CF"/>
  <path d="M290 150 q-6 -24 6 -40 q10 -14 0 -30" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".75"/>
  <path d="M318 150 q-8 -20 4 -34 q10 -12 2 -26" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".6"/>
  <ellipse cx="300" cy="190" rx="44" ry="16" fill="#9FD3E2"/>
  <rect x="38" y="176" width="40" height="30" rx="6" fill="#F7B9A3"/>
  <ellipse cx="58" cy="176" rx="20" ry="6" fill="#FBD8C8"/>
  <ellipse cx="58" cy="176" rx="14" ry="3.5" fill="#F3E2B8"/>
</svg>`,
  bakery: `<svg viewBox="0 0 360 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="360" height="240" fill="#FBEBDD"/>
  <rect x="0" y="0" width="360" height="24" fill="#F4A98F"/>
  <g fill="#FBD3C2">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40} 24 h40 l-20 18z"/>`).join("")}</g>
  <rect x="14" y="56" width="96" height="104" rx="6" fill="#E8C29C"/>
  <rect x="250" y="56" width="96" height="104" rx="6" fill="#E8C29C"/>
  <g fill="#D9A877"><rect x="14" y="88" width="96" height="5"/><rect x="14" y="122" width="96" height="5"/><rect x="250" y="88" width="96" height="5"/><rect x="250" y="122" width="96" height="5"/></g>
  <g fill="#E2A15E">${[[30, 80], [56, 80], [82, 80], [266, 80], [292, 80], [318, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="7"/>`).join("")}</g>
  <g fill="#F2C27E">${[[34, 114], [64, 114], [94, 114], [270, 114], [300, 114], [330, 114]].map(([x, y]) => `<rect x="${x - 12}" y="${y - 8}" width="24" height="12" rx="6"/>`).join("")}</g>
  <g fill="#D88C4E">${[[40, 150], [80, 150], [280, 150], [320, 150]].map(([x, y]) => `<path d="M${x - 14} ${y} q14 -18 28 0z"/>`).join("")}</g>
  <rect x="0" y="170" width="360" height="70" fill="#F3D6BE"/>
  <rect x="0" y="170" width="360" height="8" fill="#E6BE9C"/>
</svg>`,
  cafe: `<svg viewBox="0 0 360 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="360" height="240" fill="#F2E6F2"/>
  <rect x="20" y="20" width="140" height="110" rx="8" fill="#CFE6F5"/>
  <rect x="200" y="20" width="140" height="110" rx="8" fill="#CFE6F5"/>
  <g fill="#B8D8EE"><rect x="86" y="20" width="8" height="110"/><rect x="20" y="70" width="140" height="8"/><rect x="266" y="20" width="8" height="110"/><rect x="200" y="70" width="140" height="8"/></g>
  <ellipse cx="60" cy="112" rx="22" ry="10" fill="#B8E0C8"/><ellipse cx="300" cy="108" rx="26" ry="12" fill="#B8E0C8"/>
  <rect x="0" y="150" width="360" height="90" fill="#E4D0C0"/>
  <rect x="0" y="150" width="360" height="6" fill="#D2B8A3"/>
  <rect x="22" y="168" width="84" height="10" rx="4" fill="#C89F7B"/>
  <rect x="58" y="176" width="10" height="44" fill="#B58A68"/>
  <rect x="40" y="154" width="18" height="16" rx="4" fill="#FFFFFF"/>
  <rect x="44" y="157" width="10" height="5" rx="2" fill="#C89F7B"/>
  <rect x="268" y="168" width="70" height="10" rx="4" fill="#C89F7B"/>
  <rect x="298" y="176" width="10" height="44" fill="#B58A68"/>
  <path d="M284 154 h20 l-3 16 h-14z" fill="#F7C9D4"/>
</svg>`,
});
