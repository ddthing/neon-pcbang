// PC방 건의함 클라이언트 공용 상수·입력 검증·안내 문구 (이모지·렌더러 의존 금지)

export const FEEDBACK_MIN_LENGTH = 5;
export const FEEDBACK_MAX_LENGTH = 1000;

export const FEEDBACK_CATEGORIES = Object.freeze([
  { id: "bug", label: "버그", hint: "화면 오류·멈춤·이상 동작", icon: "warn" },
  { id: "suggestion", label: "건의", hint: "불편한 점·새 기능 바람", icon: "sparkle" },
  { id: "other", label: "기타", hint: "응원·자유로운 한마디", icon: "chat" },
]);

export const FEEDBACK_STATUSES = Object.freeze([
  { id: "received", label: "접수" },
  { id: "checked", label: "확인" },
  { id: "applied", label: "반영" },
  { id: "rejected", label: "반려" },
]);

const CATEGORY_SET = new Set(FEEDBACK_CATEGORIES.map((c) => c.id));
const STATUS_MAP = Object.fromEntries(FEEDBACK_STATUSES.map((s) => [s.id, s.label]));
const CATEGORY_MAP = Object.fromEntries(FEEDBACK_CATEGORIES.map((c) => [c.id, c.label]));

export const FEEDBACK_ERROR_TEXT = Object.freeze({
  invite_required: "기기 정보를 읽지 못해서 못 보냈어요. 새로고침하고 다시 보내 주세요.",
  invitation_required: "기기 정보를 읽지 못해서 못 보냈어요. 새로고침하고 다시 보내 주세요.",
  invalid_category: "분류(버그/건의/기타)를 골라 주세요.",
  empty_content: "건의 내용을 5자 이상 적어 주세요.",
  too_short: "5자 이상, 조금만 더 자세히 적어 주세요.",
  too_long: "건의 내용은 1,000자 이하로 적어 주세요.",
  rate_limited: "너무 자주 보냈어요. 잠시 후 다시 보내 주세요.",
  db_unavailable: "서버가 아직 준비 중이에요. 잠시 후 다시 시도해 주세요.",
  network_error: "인터넷 연결이 불안정해서 못 보냈어요. 잠시 후 다시 시도해 주세요.",
  unknown: "건의를 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
});

export function feedbackCategoryLabel(category) {
  return CATEGORY_MAP[category] || "기타";
}

export function feedbackStatusLabel(status) {
  return STATUS_MAP[status] || "접수";
}

export function cleanFeedbackContent(raw) {
  return String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
}

export function validateFeedbackDraft(draft) {
  const category = String(draft?.category || "").trim();
  if (!CATEGORY_SET.has(category)) {
    return { ok: false, error: "invalid_category" };
  }
  const content = cleanFeedbackContent(draft?.content);
  if (!content) {
    return { ok: false, error: "empty_content" };
  }
  if (content.length < FEEDBACK_MIN_LENGTH) {
    return { ok: false, error: "too_short" };
  }
  if (content.length > FEEDBACK_MAX_LENGTH) {
    return { ok: false, error: "too_long" };
  }
  return { ok: true, category, content };
}

export function feedbackErrorText(code, retryAfterSec = 0) {
  const key = String(code || "");
  if (key === "rate_limited") {
    const wait = Number(retryAfterSec);
    if (Number.isFinite(wait) && wait > 0) {
      return `너무 자주 보냈어요. 약 ${Math.ceil(wait)}초 뒤에 다시 보낼 수 있어요.`;
    }
  }
  return FEEDBACK_ERROR_TEXT[key] || FEEDBACK_ERROR_TEXT.unknown;
}
