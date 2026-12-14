// 서버 저장 불러오기·기기 연결 코드의 순수 판단 로직 (DOM·localStorage 없음). 설계: docs/device-link-plan.md
import { migrateSave } from "./tycoon-save.mjs";

/** 서버 state_json 한도. 넘으면 서버가 저장을 받지 않으므로 보내지 않는다 */
export const CLOUD_STATE_LIMIT = 200_000; // lib/cafe-tycoon.mjs STATE_JSON_LIMIT 과 같아야 한다
export const LINK_CODE_LENGTH = 6;

/**
 * 서버 저장 행 → 화면에 띄울 수 있는 상태. 쓸 수 없으면 null.
 * 서버가 크기 초과·깨진 저장을 "{}" 로 바꿔 둔 경우가 있어, null 이면 절대 로컬을 덮어쓰지 않는다.
 */
export function parseCloudSave(save) {
  if (!save || typeof save.state_json !== "string") return null;
  try {
    const raw = JSON.parse(save.state_json);
    if (!raw || typeof raw !== "object" || !Object.keys(raw).length) return null;
    return migrateSave(raw)?.state || null;
  } catch {
    return null;
  }
}

/**
 * 시작할 때·탭으로 돌아올 때 서버 저장을 어떻게 다룰지.
 * - "adopt": 이 기기에 가게가 없고 서버에 있다 → 서버 가게로 시작
 * - "newer": 다른 기기가 더 진행했다 → 알림만 띄우고 사용자가 고른다 (자동으로 덮어쓰지 않는다)
 * - "mark":  이 기기가 서버 시각을 처음 본다 → 기준 시각만 기억
 * - "none":  할 일 없음
 * cloudAt = 이 기기가 마지막으로 확인한 서버 저장 시각(서버 시계). 기기 시계를 쓰지 않아 시계가 틀려도 안전하다.
 */
export function cloudDecision({ hasLocal, cloudAt, save, resetAt = null }) {
  if (!parseCloudSave(save)) return "none";
  if (Number.isFinite(resetAt) && Number.isFinite(save.updated_at) && save.updated_at <= resetAt) return "none";
  if (!hasLocal) return "adopt";
  if (!Number.isFinite(cloudAt)) return "mark";
  return save.updated_at > cloudAt ? "newer" : "none";
}

/**
 * 서버 전체 초기화 시각(serverResetAt)보다 오래된 로컬 저장을 지워야 하는지 판단한다.
 * - 로컬 저장이 없으면 지울 게 없다 (호출자가 serverResetAt 만 기록하고 개업 화면을 유지한다).
 * - 이미 serverResetAt 이상을 처리(seenServerResetAt >= serverResetAt)했거나
 *   서버 시계 기준으로 그 이후에 동기화(cloudAt > serverResetAt)한 저장이면 새 저장이므로 유지한다.
 */
export function shouldResetLocalForServer({ hasLocal, serverResetAt, seenServerResetAt = null, cloudAt = null }) {
  if (!hasLocal) return false;
  if (!Number.isFinite(serverResetAt) || serverResetAt <= 0) return false;
  if (Number.isFinite(seenServerResetAt) && seenServerResetAt >= serverResetAt) return false;
  if (Number.isFinite(cloudAt) && cloudAt > serverResetAt) return false;
  return true;
}

/** 로컬 수동 초기화 시각과 서버 전체 초기화 시각 중 더 최신 기준을 고른다 */
export function effectiveResetAt(localResetAt, serverResetAt) {
  const a = Number.isFinite(localResetAt) && localResetAt > 0 ? localResetAt : 0;
  const b = Number.isFinite(serverResetAt) && serverResetAt > 0 ? serverResetAt : 0;
  const max = Math.max(a, b);
  return max > 0 ? max : null;
}

/** 입력한 글자에서 코드만 추려 대문자로 (공백·하이픈 무시) */
export function cleanLinkCode(raw) {
  return String(raw ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, LINK_CODE_LENGTH);
}

/** K7Q4MZ → K7Q-4MZ */
export function formatLinkCode(code) {
  const c = cleanLinkCode(code);
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
}

/** 연결 코드 수명. lib/cafe-tycoon.mjs LINK.lifeMs 와 같아야 한다 */
export const LINK_CODE_LIFE_MS = 10 * 60_000;

/**
 * 연결 코드가 얼마나 남았는지. 기기 시계(Date.now)가 틀려도 맞도록, 응답을 받은 순간부터 흐른 시간
 * (performance.now 같은 단조 시계)만으로 센다. 서버 응답에는 서버 현재 시각이 없어 수명 상수를 쓴다.
 */
export function linkRemainMs(receivedAt, now, lifeMs = LINK_CODE_LIFE_MS) {
  if (!Number.isFinite(receivedAt) || !Number.isFinite(now)) return 0;
  return Math.max(0, lifeMs - Math.max(0, now - receivedAt));
}

/**
 * 같은 브라우저의 다른 창이 저장을 건드렸을 때 이 창이 물러나야 하는지 (storage 이벤트용).
 * storage 이벤트는 「다른 창」이 쓴 것만 오므로, 저장 키가 바뀌었거나 주인 표시가 남의 것이면 물러난다.
 * 물러난 창은 저장·서버 올리기를 멈추고 「여기서 이어하기」(새로고침)만 받는다.
 */
export function shouldYieldTab({ key, newValue = null, saveKeys = [], ownerKey = "", tabId = "" }) {
  if (key === null || key === undefined) return true; // localStorage.clear()
  if (saveKeys.includes(key)) return true;
  if (key === ownerKey) return tabOwner(newValue) !== tabId;
  return false;
}

/** 주인 표시 문자열에서 창 ID만 꺼낸다. 없거나 깨졌으면 "" */
export function tabOwner(raw) {
  if (typeof raw !== "string" || !raw) return "";
  try {
    const v = JSON.parse(raw);
    return v && typeof v.id === "string" ? v.id : "";
  } catch {
    return "";
  }
}

/**
 * 뒤로·앞으로 캐시에서 되살아난 창이 그사이 낡았는지. 주인 표시가 남의 것이거나,
 * 저장된 내용이 이 창이 마지막으로 읽거나 쓴 것과 다르면 낡은 것이다.
 */
export function isTabStale({ ownerRaw, tabId, storedRaw = null, knownRaw = null }) {
  const owner = tabOwner(ownerRaw);
  if (owner && owner !== tabId) return true;
  return typeof knownRaw === "string" && typeof storedRaw === "string" && storedRaw !== knownRaw;
}

/** 서버 저장을 한 번에 하나만 보내기 위한 대기 칸 합치기: 뒤에 온 요청이 앞 요청의 force·newShop 을 잃지 않게 */
export function mergeSaveOpts(a = {}, b = {}) {
  return { force: Boolean(a.force || b.force), newShop: Boolean(a.newShop || b.newShop) };
}

/** 남은 시간 「9:05」 */
export function formatRemain(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export const LINK_ERROR_TEXT = {
  code: "코드가 맞지 않거나 시간이 지났어요. 새 코드를 받아 다시 입력해 주세요.",
  blocked: "여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해 주세요.",
  nosave: "아직 서버에 올라간 가게가 없어요. 영업을 한 번 시작한 뒤 다시 해 주세요.",
  stale: "다른 기기에서 더 진행한 가게가 있어요. 먼저 불러오거나 이 기기 걸로 정해 주세요.",
  network: "연결하지 못했어요. 인터넷을 확인하고 다시 해 주세요.",
};
export const linkErrorText = (code) => LINK_ERROR_TEXT[code] || LINK_ERROR_TEXT.network;

/**
 * 휴면 가게 정리 안내 (개인정보처리방침 제6조, 서버 lib/cafe-tycoon.mjs DORMANT 와 같은 수치 — 테스트가 지킨다).
 * 서버 저장이 마지막 저장 뒤 (1년 − 30일)을 넘겼으면 「곧 정리될 뻔했다」는 안내를 띄운다.
 */
export const DORMANT_NOTE = Object.freeze({ idleDays: 365, noticeDays: 30 });
export function dormantNoticeDue(updatedAt, now) {
  if (!Number.isFinite(updatedAt) || updatedAt <= 0 || !Number.isFinite(now)) return false;
  return now - updatedAt >= (DORMANT_NOTE.idleDays - DORMANT_NOTE.noticeDays) * 86_400_000;
}
