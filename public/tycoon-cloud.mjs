// 서버 저장 불러오기·기기 연결 코드의 순수 판단 로직 (DOM·localStorage 없음). 설계: docs/device-link-plan.md
import { migrateSave } from "./tycoon-save.mjs";

/** 서버 state_json 한도. 넘으면 서버가 저장을 받지 않으므로 보내지 않는다 */
export const CLOUD_STATE_LIMIT = 24_000;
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

/** 입력한 글자에서 코드만 추려 대문자로 (공백·하이픈 무시) */
export function cleanLinkCode(raw) {
  return String(raw ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, LINK_CODE_LENGTH);
}

/** K7Q4MZ → K7Q-4MZ */
export function formatLinkCode(code) {
  const c = cleanLinkCode(code);
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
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
