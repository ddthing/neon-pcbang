// 저장 내용의 짧은 지문 (서버·기기 공용). 「서버에 있는 저장이 이 기기가 보낸 것인가」를 가리는 데만 쓴다.
// 저장 응답을 못 받고 끊기면(통신 끊김·탭 닫기) 기기는 서버에 저장된 줄 모르고, 다음 저장이
// 「다른 기기에서 더 진행했어요」로 막혔다 (12-10 랭킹 멈춤 조사).

/** 길이 + FNV-1a 32비트. 보안용이 아니다 */
export function saveSig(str) {
  if (typeof str !== "string" || !str) return "";
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${str.length}.${(h >>> 0).toString(36)}`;
}

/** 기기가 보낸 지문 목록(최근 몇 개)에 서버 저장의 지문이 있으면 내 저장이다 */
export function isOwnSave(stateJson, ownSigs) {
  if (!Array.isArray(ownSigs) || !ownSigs.length) return false;
  const sig = saveSig(stateJson);
  return Boolean(sig) && ownSigs.slice(0, 8).includes(sig);
}
