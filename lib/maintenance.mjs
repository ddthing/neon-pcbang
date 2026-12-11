// 서버 점검 모드 (2026-12-11 노션 「서버 점검 모드」).
// 관리자 화면에서 점검을 예약(지금 / N분 뒤)하면 invite_settings 의 'maintenance' 줄에 {startAt, endAt, message} 를 적는다.
//   - 시작 전(예고): 입장은 그대로, 게임 안에 「HH:MM부터 점검」 띠가 뜨고 저장을 한 번 더 해 둔다.
//   - 시작 후(점검 중): 관리자 말고는 첫 화면이 점검 안내 페이지로 바뀌고, API 는 503 {error:"maintenance"} — 저장은
//     요청 단위로 통째로 거절되므로 반쯤 써진 저장은 생기지 않는다.
//   - 끝내기: 줄을 지우면 바로 정상 입장 (워커마다 15초 기억이라 늦어도 15초).
// 시각은 모두 ms(UTC). 화면 표시만 한국 시간.

export const MAINT_KEY = "maintenance";
export const MAINT_CACHE_MS = 15_000;
export const MAINT_MESSAGE_MAX = 200;
export const MAINT_DEFAULT_MESSAGE = "더 좋은 가게를 위해 잠시 문을 닫고 손보는 중이에요. 저장된 가게는 그대로 있어요.";
const KST_MS = 9 * 3600_000;

const cache = new WeakMap();

/** 저장된 문자열 → {startAt, endAt, message} 또는 null (꺼짐·깨진 값) */
export function parseMaintenance(raw) {
  if (typeof raw !== "string" || !raw) return null;
  let v;
  try { v = JSON.parse(raw); } catch { return null; }
  const startAt = Number(v?.startAt);
  if (!Number.isFinite(startAt) || startAt <= 0) return null;
  const endAt = Number(v?.endAt);
  return {
    startAt,
    endAt: Number.isFinite(endAt) && endAt > startAt ? endAt : null,
    message: cleanMessage(v?.message),
  };
}

export function cleanMessage(raw) {
  const s = String(raw ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAINT_MESSAGE_MAX);
  return s || MAINT_DEFAULT_MESSAGE;
}

/** "off" | "notice"(예고) | "on"(점검 중) */
export function maintenancePhase(m, now = Date.now()) {
  if (!m) return "off";
  return now >= m.startAt ? "on" : "notice";
}

/** 게임이 1분마다 묻는 /api/status 답 */
export function maintenanceStatus(m, now = Date.now()) {
  const phase = maintenancePhase(m, now);
  if (phase === "off") return { phase };
  return { phase, startAt: m.startAt, endAt: m.endAt, message: m.message, now };
}

export async function readMaintenance(db, now = Date.now()) {
  if (!db) return null;
  const hit = cache.get(db);
  if (hit && hit.expiresAt > now) return hit.value;
  let value = null;
  try {
    const row = await db.prepare("SELECT value FROM invite_settings WHERE key = ?").bind(MAINT_KEY).first();
    value = parseMaintenance(row?.value);
  } catch (err) {
    // 읽기가 실패하면 직전 값을 그대로 쓴다 (점검 중에 D1 이 흔들려 문이 열리거나, 평소에 닫히지 않게)
    if (hit) return hit.value;
    if (!/no such table/i.test(String(err?.message || err))) console.error("maintenance read failed", err?.message || err);
  }
  cache.set(db, { value, expiresAt: now + MAINT_CACHE_MS });
  return value;
}

export function invalidateMaintenance(db) {
  cache.delete(db);
}

/** m 이 null 이면 점검을 끈다 */
export async function writeMaintenance(db, m) {
  if (!m) {
    await db.prepare("DELETE FROM invite_settings WHERE key = ?").bind(MAINT_KEY).run();
  } else {
    const value = JSON.stringify({ startAt: m.startAt, endAt: m.endAt ?? null, message: cleanMessage(m.message) });
    await db.prepare("INSERT INTO invite_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .bind(MAINT_KEY, value).run();
  }
  invalidateMaintenance(db);
}

/** 관리자 양식: startIn(분, 0~180) · endAt(datetime-local, 한국 시간) · message → 저장할 값. 잘못된 입력은 null */
export function maintenanceFromForm(params, now = Date.now()) {
  const startIn = Number(params.get("startIn"));
  if (!Number.isInteger(startIn) || startIn < 0 || startIn > 180) return null;
  const startAt = now + startIn * 60_000;
  const endAt = parseKstLocal(params.get("endAt"));
  return { startAt, endAt: endAt && endAt > startAt ? endAt : null, message: cleanMessage(params.get("message")) };
}

/** "2026-12-18T03:00" (한국 시간) → ms. 빈 값·잘못된 값은 null */
export function parseKstLocal(raw) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(raw || ""));
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - KST_MS;
  return Number.isFinite(ms) ? ms : null;
}

/** ms → "12월 18일 03:00" (한국 시간) */
export function formatKst(ms) {
  const d = new Date(ms + KST_MS);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${hh}:${mm}`;
}

/** ms → datetime-local 기본값 "2026-12-18T03:00" (한국 시간) */
export function kstLocalValue(ms) {
  const d = new Date(ms + KST_MS);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** 점검 중 첫 화면 본문 (entryDocument 안에 들어간다) */
export function maintenancePageBody(m) {
  const end = m?.endAt ? `<p class="entry-description"><strong>예상 종료 ${escHtml(formatKst(m.endAt))}</strong> (한국 시간)</p>` : "";
  return `
    <section class="entry-card" aria-labelledby="maint-title">
      <img class="entry-logo" src="/logo.webp" width="600" height="448" alt="길모퉁이 PC방">
      <p class="entry-eyebrow">SERVER CHECK</p>
      <h1 id="maint-title">지금은 점검 중이에요</h1>
      <p class="entry-description">${escHtml(m?.message || MAINT_DEFAULT_MESSAGE)}</p>
      ${end}
      <p class="entry-note">점검이 끝나면 이 화면을 새로고침해 주세요. 1분마다 자동으로 다시 확인해요.</p>
    </section>`;
}
